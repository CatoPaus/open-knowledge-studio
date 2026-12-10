import * as fs from 'fs';
import * as path from 'path';

import { getOkfTrustTier, isOkfBlank, isOkfStale, normalizeCanonicalSourceUrl, normalizeOkfTags, parseOkfDocument } from '../okf/index.js';
import { extractConceptLinks } from '../viz/index.js';

export interface OkfInventoryConceptEntry {
  id: string;
  title: string;
  type: string;
  status: string;
  trustTier: 'unverified' | 'machine-confirmed' | 'human-reviewed';
  isStale: boolean;
  tags: string[];
  sourceCount: number;
  inboundLinks: number;
  outboundLinks: number;
}

export interface OkfBundleInventoryReport {
  bundle: string;
  okfVersion: string | null;
  totalConcepts: number;
  byType: Record<string, number>;
  byStatus: Record<string, number>;
  byTrustTier: Record<'unverified' | 'machine-confirmed' | 'human-reviewed', number>;
  staleConcepts: string[];
  tagHistogram: Array<{ tag: string; count: number }>;
  frontmatterKeyUsage: Array<{ key: string; count: number; isExtension: boolean }>;
  sourceAuthorityDomains: Array<{ host: string; sourceCount: number; conceptCount: number }>;
  sharedSources: Array<{ canonicalUrl: string; conceptIds: string[] }>;
  orphanReferences: string[];
  nearDuplicatePairs: Array<{
    conceptA: string;
    conceptB: string;
    titleA: string;
    titleB: string;
    similarity: number;
  }>;
  concepts: OkfInventoryConceptEntry[];
}

const OKF_STANDARD_KEYS = new Set([
  'type',
  'title',
  'description',
  'resource',
  'tags',
  'sources',
  'usage_window',
  'generated',
  'verified',
  'status',
  'superseded_by',
  'stale_after',
  'runtime',
  'parameters',
  'computation',
  'executor',
  'attester',
  'timestamp',
]);

function tokenizeTitleForSimilarity(title: string): Set<string> {
  const words = (
    title
      .toLowerCase()
      .normalize('NFKC')
      .match(/[\p{L}\p{N}]{2,}/gu) || []
  ).map((w) => (w.length >= 5 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
  return new Set(words);
}

function computeJaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const tok of a) {
    if (b.has(tok)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union > 0 ? intersection / union : 0;
}

/**
 * Generates a zero-token structural inventory of an OKF v0.3 bundle:
 * concept counts by `type`, `status`, and `trust_tier`, tag & frontmatter key histograms,
 * source-authority host distribution, cross-concept source overlap, unreferenced `references/*` concepts,
 * and near-duplicate concept title detection.
 */
export function getOkfBundleInventory(
  bundleRoot: string = './workspace/bundle',
  options?: { duplicateThreshold?: number; now?: Date }
): OkfBundleInventoryReport {
  const resolvedBundle = path.resolve(bundleRoot);
  if (!fs.existsSync(resolvedBundle) || !fs.statSync(resolvedBundle).isDirectory()) {
    throw new Error(`OKF bundle directory not found: ${resolvedBundle}`);
  }

  const duplicateThreshold = options?.duplicateThreshold ?? 0.6;
  let okfVersion: string | null = null;
  const rootIndex = path.join(resolvedBundle, 'index.md');
  if (fs.existsSync(rootIndex) && fs.statSync(rootIndex).isFile()) {
    try {
      const idxDoc = parseOkfDocument(fs.readFileSync(rootIndex, 'utf-8'));
      if (idxDoc.hasFrontmatter && idxDoc.frontmatter?.okf_version !== undefined) {
        okfVersion = String(idxDoc.frontmatter.okf_version);
      }
    } catch {
      okfVersion = null;
    }
  }

  const mdFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name.endsWith('.md')) {
        const lower = entry.name.toLowerCase();
        if (lower === 'index.md' || lower === 'log.md') continue;
        mdFiles.push(full);
      }
    }
  };
  walk(resolvedBundle);
  mdFiles.sort((a, b) => a.localeCompare(b));

  const byType: Record<string, number> = {};
  const byStatus: Record<string, number> = {};
  const byTrustTier: Record<'unverified' | 'machine-confirmed' | 'human-reviewed', number> = {
    unverified: 0,
    'machine-confirmed': 0,
    'human-reviewed': 0,
  };
  const staleConcepts: string[] = [];
  const tagCounts = new Map<string, number>();
  const keyCounts = new Map<string, number>();
  const domainStats = new Map<string, { sourceCount: number; concepts: Set<string> }>();
  const sourceOverlap = new Map<string, Set<string>>();

  interface ParsedConceptInternal {
    id: string;
    filePath: string;
    title: string;
    type: string;
    status: string;
    trustTier: 'unverified' | 'machine-confirmed' | 'human-reviewed';
    isStale: boolean;
    tags: string[];
    sourceCount: number;
    outboundTargets: Set<string>;
  }

  const parsedConcepts: ParsedConceptInternal[] = [];
  const conceptIdSet = new Set<string>();

  for (const filePath of mdFiles) {
    let doc;
    try {
      doc = parseOkfDocument(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      continue;
    }
    if (!doc.hasFrontmatter || isOkfBlank(doc.frontmatter?.type)) continue;
    const meta = doc.frontmatter;
    const id = path
      .relative(resolvedBundle, filePath)
      .replace(/\\/g, '/')
      .replace(/\.md$/i, '');
    conceptIdSet.add(id);

    const type = String(meta.type).trim();
    const status = !isOkfBlank(meta.status) ? String(meta.status).trim() : 'unspecified';
    const trustTier = getOkfTrustTier(meta);
    const stale = isOkfStale(meta, options?.now);
    const title = !isOkfBlank(meta.title) ? String(meta.title).trim() : path.basename(id);
    const tags = normalizeOkfTags(meta.tags);

    byType[type] = (byType[type] || 0) + 1;
    byStatus[status] = (byStatus[status] || 0) + 1;
    byTrustTier[trustTier]++;
    if (stale) staleConcepts.push(id);

    for (const tag of tags) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
    for (const k of Object.keys(meta)) {
      keyCounts.set(k, (keyCounts.get(k) || 0) + 1);
    }

    const rawSources = isOkfBlank(meta.sources)
      ? []
      : Array.isArray(meta.sources)
        ? meta.sources
        : [meta.sources];
    let validSourceCount = 0;
    const outboundTargets = new Set<string>(
      extractConceptLinks(doc.body || '', meta, path.dirname(filePath), resolvedBundle)
    );

    const resolveLocalBundleConceptId = (targetRaw: string): string | undefined => {
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(targetRaw) || targetRaw.startsWith('//')) return undefined;
      const clean = targetRaw.split('#')[0].split('?')[0].trim();
      if (!clean.endsWith('.md')) return undefined;
      const abs = clean.startsWith('/')
        ? path.resolve(resolvedBundle, clean.replace(/^\/+/, ''))
        : path.resolve(path.dirname(filePath), clean);
      const rel = path.relative(resolvedBundle, abs).replace(/\\/g, '/');
      if (rel.startsWith('..') || path.isAbsolute(rel)) return undefined;
      return rel.replace(/\.md$/i, '');
    };

    for (const pathFieldVal of [meta.resource, meta.superseded_by]) {
      if (typeof pathFieldVal === 'string') {
        const linkedId = resolveLocalBundleConceptId(pathFieldVal);
        if (linkedId && linkedId !== id) outboundTargets.add(linkedId);
      }
    }

    for (const src of rawSources) {
      if (!src || typeof src !== 'object' || isOkfBlank(src.resource)) continue;
      validSourceCount++;
      const resStr = String(src.resource).trim();
      const localTarget = resolveLocalBundleConceptId(resStr);
      if (localTarget && localTarget !== id) {
        outboundTargets.add(localTarget);
      }
      if (/^https?:\/\//i.test(resStr)) {
        try {
          const parsedUrl = new URL(resStr);
          const host = parsedUrl.hostname.toLowerCase().replace(/^www\./, '');
          const stat = domainStats.get(host) || { sourceCount: 0, concepts: new Set<string>() };
          stat.sourceCount++;
          stat.concepts.add(id);
          domainStats.set(host, stat);
        } catch {
          // Ignore malformed URLs
        }
        const canon = normalizeCanonicalSourceUrl(resStr) || resStr;
        const set = sourceOverlap.get(canon) || new Set<string>();
        set.add(id);
        sourceOverlap.set(canon, set);
      }
    }

    parsedConcepts.push({
      id,
      filePath,
      title,
      type,
      status,
      trustTier,
      isStale: stale,
      tags,
      sourceCount: validSourceCount,
      outboundTargets,
    });
  }

  const inboundCounts = new Map<string, number>();
  const inboundFromNonRef = new Map<string, number>();
  for (const c of parsedConcepts) {
    const isRefConcept = c.id.startsWith('references/') || /^reference$/i.test(c.type);
    for (const targetId of c.outboundTargets) {
      if (!conceptIdSet.has(targetId) || targetId === c.id) continue;
      inboundCounts.set(targetId, (inboundCounts.get(targetId) || 0) + 1);
      if (!isRefConcept) {
        inboundFromNonRef.set(targetId, (inboundFromNonRef.get(targetId) || 0) + 1);
      }
    }
  }

  // Also treat a reference concept as utilized if a non-reference concept shares any canonical external source URL with it
  const nonRefSourceUrls = new Set<string>();
  for (const [canonUrl, holders] of sourceOverlap.entries()) {
    for (const hid of holders) {
      if (!hid.startsWith('references/')) {
        nonRefSourceUrls.add(canonUrl);
        break;
      }
    }
  }

  const orphanReferences: string[] = [];
  for (const c of parsedConcepts) {
    if (!c.id.startsWith('references/')) continue;
    if ((inboundCounts.get(c.id) || 0) > 0 || (inboundFromNonRef.get(c.id) || 0) > 0) continue;
    let sharesSourceWithResearch = false;
    for (const [, holders] of sourceOverlap.entries()) {
      if (holders.has(c.id) && Array.from(holders).some((h) => !h.startsWith('references/'))) {
        sharesSourceWithResearch = true;
        break;
      }
    }
    if (!sharesSourceWithResearch && parsedConcepts.some((o) => !o.id.startsWith('references/'))) {
      orphanReferences.push(c.id);
    }
  }

  const nearDuplicatePairs: OkfBundleInventoryReport['nearDuplicatePairs'] = [];
  const tokenSets = parsedConcepts.map((c) => tokenizeTitleForSimilarity(c.title));
  for (let i = 0; i < parsedConcepts.length; i++) {
    for (let j = i + 1; j < parsedConcepts.length; j++) {
      if (tokenSets[i].size < 2 || tokenSets[j].size < 2) continue;
      const sim = computeJaccardSimilarity(tokenSets[i], tokenSets[j]);
      if (sim >= duplicateThreshold) {
        nearDuplicatePairs.push({
          conceptA: parsedConcepts[i].id,
          conceptB: parsedConcepts[j].id,
          titleA: parsedConcepts[i].title,
          titleB: parsedConcepts[j].title,
          similarity: Math.round(sim * 1000) / 1000,
        });
      }
    }
  }
  nearDuplicatePairs.sort((a, b) => b.similarity - a.similarity || a.conceptA.localeCompare(b.conceptA));

  const tagHistogram = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));

  const frontmatterKeyUsage = Array.from(keyCounts.entries())
    .map(([key, count]) => ({
      key,
      count,
      isExtension: !OKF_STANDARD_KEYS.has(key),
    }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));

  const sourceAuthorityDomains = Array.from(domainStats.entries())
    .map(([host, stat]) => ({
      host,
      sourceCount: stat.sourceCount,
      conceptCount: stat.concepts.size,
    }))
    .sort((a, b) => b.sourceCount - a.sourceCount || a.host.localeCompare(b.host));

  const sharedSources = Array.from(sourceOverlap.entries())
    .filter(([, set]) => set.size >= 2)
    .map(([canonicalUrl, set]) => ({
      canonicalUrl,
      conceptIds: Array.from(set).sort(),
    }))
    .sort((a, b) => b.conceptIds.length - a.conceptIds.length || a.canonicalUrl.localeCompare(b.canonicalUrl));

  const concepts: OkfInventoryConceptEntry[] = parsedConcepts.map((c) => ({
    id: c.id,
    title: c.title,
    type: c.type,
    status: c.status,
    trustTier: c.trustTier,
    isStale: c.isStale,
    tags: c.tags,
    sourceCount: c.sourceCount,
    inboundLinks: inboundCounts.get(c.id) || 0,
    outboundLinks: Array.from(c.outboundTargets).filter((t) => conceptIdSet.has(t) && t !== c.id).length,
  }));

  return {
    bundle: resolvedBundle,
    okfVersion,
    totalConcepts: concepts.length,
    byType,
    byStatus,
    byTrustTier,
    staleConcepts,
    tagHistogram,
    frontmatterKeyUsage,
    sourceAuthorityDomains,
    sharedSources,
    orphanReferences,
    nearDuplicatePairs,
    concepts,
  };
}

export function formatOkfBundleInventory(report: OkfBundleInventoryReport): string {
  const lines: string[] = [];
  lines.push(
    `=== OKF v${report.okfVersion || '0.3'} Bundle Inventory (${report.bundle}) — ${report.totalConcepts} concept(s) ===`
  );
  const fmtRecord = (rec: Record<string, number>) =>
    Object.entries(rec)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ') || 'none';
  lines.push(`Types:       ${fmtRecord(report.byType)}`);
  lines.push(`Statuses:    ${fmtRecord(report.byStatus)}`);
  lines.push(`Trust tiers: ${fmtRecord(report.byTrustTier)}`);
  if (report.tagHistogram.length > 0) {
    lines.push(
      `Top tags:    ${report.tagHistogram
        .slice(0, 10)
        .map((t) => `${t.tag} (${t.count})`)
        .join(', ')}`
    );
  }
  if (report.sourceAuthorityDomains.length > 0) {
    lines.push(
      `Top domains: ${report.sourceAuthorityDomains
        .slice(0, 8)
        .map((d) => `${d.host} (${d.sourceCount})`)
        .join(', ')}`
    );
  }
  if (report.sharedSources.length > 0) {
    lines.push(`Shared external sources across concepts: ${report.sharedSources.length}`);
  }
  if (report.orphanReferences.length > 0) {
    lines.push(`Unreferenced references/* concepts: ${report.orphanReferences.join(', ')}`);
  }
  if (report.nearDuplicatePairs.length > 0) {
    lines.push(
      `Near-duplicate titles: ${report.nearDuplicatePairs
        .map((p) => `${p.conceptA} <-> ${p.conceptB} (${Math.round(p.similarity * 100)}%)`)
        .join('; ')}`
    );
  }
  return lines.join('\n');
}
