import * as path from 'path';

import { DEFAULT_GEMINI_DEEP_MODEL } from '../interactions/index.js';
import { decodeHtmlEntities, normalizeIsoTimestamp, parseValidIsoTimestamp } from './timestamps.js';
import { type OKFActorEvent, type OKFDocument, type OKFFrontmatter, type OKFSource, type OkfAdjudicationItem, type OkfAdjudicationOption, normalizeOkfActor, normalizeOkfTags, parseOkfDocument, sanitizeDominantScriptBpeOutliers, serializeOkfDocument, stripFootnoteFromMarkdownFence, transliterateNordicAscii, truncateSlugAtWordBoundary, unwrapFencedOkfFrontmatter, withProtectedMarkdownFences } from './document.js';
import { type CleanGroundingOptions, collectExistingBundleSources, enrichBareDomainSourceTitle, extractSourceMatchTokens, findTrailingRelatedConceptsHeadingIndex, generateSourceSlugId, getCanonicalSourceDedupeKeys, healOrphanOkfFootnotes, inferSourceMimeTypeFromUrl, inspectSourceDomainProvenance, isAutoDomainSlugTitle, isBareDomainTitle, isInternalConceptLinkBullet, isLowSignalGroundingUrl, isMultiRecordArchiveUrl, isVertexRedirectUrl, matchOrphanFootnoteToSource, normalizeHttpMimeType, normalizeSourceMatchKey, removeSpecificFootnotePreservingBoundary, resolveRedirect, shouldUpgradeSourceTitle, stripTrailingEmptyCitationSection, stripTrailingPortalViewChrome } from './provenance.js';

export interface CurateOkfSourcesOptions {
  rejectSourceIds?: string[];
  replaceSourceMap?: Record<string, string>;
  addSources?: Array<{
    url: string;
    title?: string;
    id?: string;
    mimeType?: string;
    mime_type?: string;
    retrievedAt?: string;
    retrieved_at?: string;
    lastModified?: string;
    last_modified?: string;
  }>;
}

/**
 * Deterministically curates an OKF v0.3 Markdown document by:
 * 1. Re-anchoring inline citations from rejected sources to existing or newly added sources (`replaceSourceMap`),
 *    so `[^old-id]` becomes `[^new-id]` across the entire document at zero LLM token cost.
 * 2. Rejecting specified source IDs (`rejectSourceIds`), detecting any prose lines or sentences/table cells
 *    whose only remaining citation was an un-replaced rejected source (`orphanClaimLines`), removing the rejected
 *    sources from `frontmatter.sources`, and stripping `[^rejected-id]` inline tags and bottom definitions
 *    while preserving word boundaries and sentence punctuation.
 * 3. Adding human-supplied sources (`addSources`), deduplicating by canonical URL, generating
 *    clean Nordic-transliterated slug IDs, enriching titles, and weaving `[^id]` inline + bottom
 *    definitions so 3-way OKF v0.3 footnote parity (`frontmatter.sources == inline [^id] == bottom definitions`)
 *    is guaranteed.
 */
export function curateOkfSources(
  rawMarkdown: string,
  options: CurateOkfSourcesOptions
): {
  markdown: string;
  rejectedIds: string[];
  replacedMap: Record<string, string>;
  addedSources: OKFSource[];
  orphanClaimLines: string[];
} {
  const doc = parseOkfDocument(rawMarkdown);
  if (!doc.frontmatter) {
    doc.frontmatter = { type: 'Research Concept', status: 'draft' };
  }
  const initialSources: OKFSource[] = Array.isArray(doc.frontmatter.sources)
    ? doc.frontmatter.sources.map((s) => ({ ...s }))
    : [];

  const cleanFnId = (val: string) =>
    String(val || '')
      .trim()
      .replace(/^\[\^/, '')
      .replace(/\]$/, '')
      .trim();

  const rawReplaceEntries: Array<[string, string]> = [];
  if (options?.replaceSourceMap && typeof options.replaceSourceMap === 'object') {
    for (const [rawOld, rawTarget] of Object.entries(options.replaceSourceMap)) {
      const oldId = cleanFnId(rawOld);
      const targetSpec = String(rawTarget || '')
        .trim()
        .replace(/^\[\^/, '')
        .replace(/\]$/, '')
        .trim();
      if (oldId && targetSpec && oldId !== targetSpec) {
        rawReplaceEntries.push([oldId, targetSpec]);
      }
    }
  }

  const normalizedRejectIds = Array.from(
    new Set([
      ...(options?.rejectSourceIds || []).map(cleanFnId).filter(Boolean),
      ...rawReplaceEntries.map(([oldId]) => oldId),
    ])
  );
  const rejectSet = new Set(normalizedRejectIds);

  const rawBody = String(doc.body || '');
  const existingDefs = new Map<string, string>();
  const proseLines: string[] = [];
  for (const rawLine of rawBody.split(/\r?\n/)) {
    const defMatch = rawLine.trim().match(/^\[\^([A-Za-z0-9_\-]+)\]:\s*(.+)$/);
    if (defMatch) {
      if (!rejectSet.has(defMatch[1])) {
        existingDefs.set(defMatch[1], decodeHtmlEntities(defMatch[2].trim()));
      }
    } else {
      // Pre-normalize malformed `^[^id]` or `.^id` so rejected inline markers are caught cleanly
      const cleanedLine = rawLine
        .replace(/\^\[\^([A-Za-z0-9_\-]+)\]/g, '[^$1]')
        .replace(/([\p{L}\p{N}.)”"»])\^([a-z][a-z0-9_\-]{2,})(?=[\s.,;!?)\]]|$)/gu, '$1[^$2]');
      proseLines.push(cleanedLine);
    }
  }

  // Track actually rejected IDs (present in initial frontmatter.sources or initial inline body)
  const existingSourceIds = new Set(
    initialSources.map((s) => String(s?.id || '').trim()).filter(Boolean)
  );
  const initialInlineBodyIds = new Set(
    Array.from(proseLines.join('\n').matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)).map((m) => m[1])
  );
  const rejectedIds = normalizedRejectIds.filter(
    (id) => existingSourceIds.has(id) || initialInlineBodyIds.has(id)
  );

  // Filter out rejected sources from frontmatter.sources
  const remainingSources: OKFSource[] = initialSources.filter(
    (s) => s && !rejectSet.has(String(s.id || '').trim())
  );

  const parseInlineReplaceUrlSpec = (
    specRaw: string
  ): { url: string; title?: string; id?: string } | undefined => {
    let rest = String(specRaw || '').trim();
    let customId: string | undefined;
    const idPrefix = rest.match(/^id=([A-Za-z0-9_\-]+)\|([\s\S]+)$/i);
    if (idPrefix) {
      customId = idPrefix[1].trim();
      rest = idPrefix[2].trim();
    }
    if (!/^https?:\/\//i.test(rest)) return undefined;
    const pipeIdx = rest.indexOf('|');
    const url = (pipeIdx !== -1 ? rest.slice(0, pipeIdx) : rest).trim();
    const title = pipeIdx !== -1 ? rest.slice(pipeIdx + 1).trim() : '';
    if (!url) return undefined;
    return {
      url,
      ...(title ? { title } : {}),
      ...(customId ? { id: customId } : {}),
    };
  };

  // Register human-added sources (plus any standalone `https://...` targets in `replaceSourceMap`)
  // BEFORE resolving `replaceSourceMap` so `--replace-source oldId=https://...` works standalone without `--add-source`
  const addedSources: OKFSource[] = [];
  const existingMatchIdsToWeave: string[] = [];
  const baseAddList = Array.isArray(options?.addSources) ? options.addSources : [];
  const existingByCanonKey = new Map<string, OKFSource>();
  for (const s of remainingSources) {
    for (const k of getCanonicalSourceDedupeKeys(String(s.resource || s.url || ''), s.id, s.title)) {
      existingByCanonKey.set(k, s);
    }
  }

  const effectiveAddList = [...baseAddList];
  const queuedCanonKeys = new Set<string>();
  for (const item of effectiveAddList) {
    const u = String(item?.url || '').trim();
    if (!u) continue;
    for (const k of getCanonicalSourceDedupeKeys(u, item?.id, item?.title)) {
      queuedCanonKeys.add(k);
    }
  }
  for (const [, targetSpec] of rawReplaceEntries) {
    const parsedUrlTarget = parseInlineReplaceUrlSpec(targetSpec);
    if (!parsedUrlTarget) continue;
    const targetKeys = getCanonicalSourceDedupeKeys(
      parsedUrlTarget.url,
      parsedUrlTarget.id,
      parsedUrlTarget.title
    );
    if (
      targetKeys.length > 0 &&
      !targetKeys.some((k) => existingByCanonKey.has(k) || queuedCanonKeys.has(k))
    ) {
      effectiveAddList.push(parsedUrlTarget);
      for (const k of targetKeys) queuedCanonKeys.add(k);
    }
  }

  if (effectiveAddList.length > 0) {
    const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    const usedIds = new Set<string>([
      ...remainingSources.map((s) => String(s?.id || '').trim()).filter(Boolean),
      ...normalizedRejectIds,
    ]);
    for (const m of proseLines.join('\n').matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
      usedIds.add(m[1]);
    }

    for (const item of effectiveAddList) {
      const rawUrl = String(item?.url || '').trim();
      if (!rawUrl) continue;
      const rawLastMod = item.lastModified || item.last_modified;
      const rawRetAt = item.retrievedAt || item.retrieved_at;
      const rawMime = normalizeHttpMimeType(item.mimeType || item.mime_type) || inferSourceMimeTypeFromUrl(rawUrl);
      const itemKeys = getCanonicalSourceDedupeKeys(rawUrl, item.id, item.title);
      const existingMatch = itemKeys.map((k) => existingByCanonKey.get(k)).find(Boolean);
      if (existingMatch && existingMatch.id) {
        if (item.title && shouldUpgradeSourceTitle(existingMatch.title, item.title, rawUrl)) {
          existingMatch.title = enrichBareDomainSourceTitle(item.title, rawUrl);
          existingDefs.set(existingMatch.id, existingMatch.title);
        }
        if (rawLastMod && !existingMatch.last_modified) {
          const validLm = parseValidIsoTimestamp(rawLastMod);
          if (validLm) existingMatch.last_modified = validLm;
        }
        if (rawMime && !existingMatch.mime_type) {
          existingMatch.mime_type = rawMime;
        }
        for (const k of itemKeys) existingByCanonKey.set(k, existingMatch);
        existingMatchIdsToWeave.push(existingMatch.id);
        continue;
      }

      const rawCustomId = item.id
        ? transliterateNordicAscii(String(item.id))
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, '-')
            .replace(/^-+|-+$/g, '')
        : '';
      let slugId = '';
      if (rawCustomId && !usedIds.has(rawCustomId)) {
        slugId = rawCustomId;
        usedIds.add(slugId);
      } else {
        slugId = generateSourceSlugId(item.title || rawUrl, rawUrl, usedIds);
      }

      const enrichedTitle = enrichBareDomainSourceTitle(item.title || rawUrl, rawUrl);
      const retrievedAt = parseValidIsoTimestamp(rawRetAt) || nowIso;
      const lastModified = parseValidIsoTimestamp(rawLastMod);
      const newSrc: OKFSource = {
        id: slugId,
        resource: rawUrl,
        title: enrichedTitle,
        ...(rawMime ? { mime_type: rawMime } : {}),
        retrieved_at: retrievedAt,
        ...(lastModified ? { last_modified: lastModified } : {}),
      };
      remainingSources.push(newSrc);
      addedSources.push(newSrc);
      for (const k of [
        ...itemKeys,
        ...getCanonicalSourceDedupeKeys(rawUrl, slugId, enrichedTitle),
      ]) {
        existingByCanonKey.set(k, newSrc);
      }
      existingDefs.set(slugId, enrichedTitle);
    }
  }

  // Apply `replaceSourceMap` re-anchoring (`[^oldId]` -> `[^newId]`) before orphan-claim detection
  const replacedMap: Record<string, string> = {};
  if (rawReplaceEntries.length > 0) {
    const activeById = new Map<string, OKFSource>();
    for (const s of remainingSources) {
      if (s && s.id) activeById.set(String(s.id).trim(), s);
    }
    for (const [oldId, targetSpec] of rawReplaceEntries) {
      let resolvedTarget: OKFSource | undefined = activeById.get(targetSpec);
      if (!resolvedTarget) {
        const parsedUrlTarget = parseInlineReplaceUrlSpec(targetSpec);
        if (parsedUrlTarget) {
          const targetKeys = getCanonicalSourceDedupeKeys(
            parsedUrlTarget.url,
            parsedUrlTarget.id,
            parsedUrlTarget.title
          );
          resolvedTarget =
            targetKeys.map((k) => existingByCanonKey.get(k)).find(Boolean) ||
            (parsedUrlTarget.id ? activeById.get(parsedUrlTarget.id) : undefined);
        }
      }
      if (resolvedTarget && resolvedTarget.id && resolvedTarget.id !== oldId) {
        const newId = resolvedTarget.id;
        replacedMap[oldId] = newId;
        const escapedOld = oldId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const escapedNew = newId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const oldFnRe = new RegExp(`\\[\\^${escapedOld}\\]`, 'g');
        const dupNewRe = new RegExp(`(\\[\\^${escapedNew}\\])(?:\\s*\\[\\^${escapedNew}\\])+`, 'g');
        for (let idx = 0; idx < proseLines.length; idx++) {
          if (proseLines[idx].includes(`[^${oldId}]`)) {
            proseLines[idx] = proseLines[idx]
              .replace(oldFnRe, `[^${newId}]`)
              .replace(dupNewRe, '$1');
          }
        }
        const adjItems = doc.frontmatter['x-okstudio-adjudications'];
        if (Array.isArray(adjItems)) {
          for (const adj of adjItems as Array<Record<string, any>>) {
            if (!adj || typeof adj !== 'object') continue;
            for (const field of ['summary', 'note', 'selected'] as const) {
              if (typeof adj[field] === 'string' && adj[field].includes(`[^${oldId}]`)) {
                adj[field] = adj[field].replace(oldFnRe, `[^${newId}]`).replace(dupNewRe, '$1');
              }
            }
            if (Array.isArray(adj.options)) {
              for (const opt of adj.options) {
                if (!opt || typeof opt !== 'object') continue;
                if (typeof opt.label === 'string' && opt.label.includes(`[^${oldId}]`)) {
                  opt.label = opt.label.replace(oldFnRe, `[^${newId}]`).replace(dupNewRe, '$1');
                }
                if (Array.isArray(opt.sourceIds)) {
                  const mapped = opt.sourceIds.map((sid: string) => (sid === oldId ? newId : sid));
                  opt.sourceIds = Array.from(new Set(mapped));
                }
              }
            }
          }
        }
      }
    }
  }

  // Detect prose lines (or individual sentences / table cells on multi-citation lines) that cite an un-replaced
  // rejected source and have no other non-rejected citation backing that claim.
  const orphanClaimLines: string[] = [];
  if (rejectSet.size > 0) {
    for (const line of proseLines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const citedOnLine = Array.from(trimmed.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)).map((m) => m[1]);
      if (citedOnLine.length === 0) continue;
      const citesRejected = citedOnLine.some((id) => rejectSet.has(id));
      const citesNonRejected = citedOnLine.some((id) => !rejectSet.has(id));
      if (citesRejected && !citesNonRejected) {
        orphanClaimLines.push(trimmed);
      } else if (citesRejected && citesNonRejected) {
        const subSegments =
          trimmed.startsWith('|') && trimmed.endsWith('|')
            ? trimmed
                .split('|')
                .map((s) => s.trim())
                .filter(Boolean)
            : trimmed
                .split(/(?<=[.?!](?:\s*\[\^[A-Za-z0-9_\-]+\])*)\s+/)
                .map((s) => s.trim())
                .filter(Boolean);
        if (subSegments.length > 1) {
          for (const seg of subSegments) {
            const segCited = Array.from(seg.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)).map((m) => m[1]);
            if (segCited.length === 0) continue;
            const segRej = segCited.some((id) => rejectSet.has(id));
            const segKeep = segCited.some((id) => !rejectSet.has(id));
            if (segRej && !segKeep) {
              orphanClaimLines.push(seg);
            }
          }
        }
      }
    }
  }

  // Strip any remaining rejected [^id] citations from prose while preserving fenced code blocks, word boundaries, table cells, and punctuation
  let proseText = withProtectedMarkdownFences(
    proseLines.join('\n'),
    (stashedProse) => {
      let p = stashedProse;
      for (const rejId of normalizedRejectIds) {
        p = removeSpecificFootnotePreservingBoundary(p, rejId);
        p = p.replace(
          /(?<=[\p{L}\p{N})*_`”"»'])[ \t]+(\[\^[A-Za-z0-9_\-]+\])/gu,
          '$1'
        );
        p = p.replace(
          /(?<=[\p{L}\p{N})*_`\]”"»'])[ \t]+([.,;!?]|:(?!-))/gu,
          '$1'
        );
        p = p.replace(/(?<=\S)[ \t]{2,}/g, ' ');
        p = p.replace(/[ \t]+$/gm, '');
      }
      return p;
    },
    (fence) => {
      let f = fence;
      for (const rejId of normalizedRejectIds) {
        f = stripFootnoteFromMarkdownFence(f, rejId);
      }
      return f;
    }
  );

  // Also strip un-replaced rejected [^id] footnotes and option.sourceIds from frontmatter x-okstudio-adjudications
  if (normalizedRejectIds.length > 0 && Array.isArray(doc.frontmatter['x-okstudio-adjudications'])) {
    for (const adj of doc.frontmatter['x-okstudio-adjudications'] as Array<Record<string, any>>) {
      if (!adj || typeof adj !== 'object') continue;
      for (const field of ['summary', 'note', 'selected'] as const) {
        if (typeof adj[field] === 'string') {
          let val = adj[field];
          for (const rejId of normalizedRejectIds) {
            val = removeSpecificFootnotePreservingBoundary(val, rejId);
          }
          adj[field] = val
            .replace(/(?<=[\p{L}\p{N})*_`”"»'])[ \t]+(\[\^[A-Za-z0-9_\-]+\])/gu, '$1')
            .replace(/(?<=[\p{L}\p{N})*_`\]”"»'])[ \t]+([.,;!?]|:(?!-))/gu, '$1')
            .replace(/(?<=\S)[ \t]{2,}/g, ' ')
            .trim();
        }
      }
      if (Array.isArray(adj.options)) {
        for (const opt of adj.options) {
          if (!opt || typeof opt !== 'object') continue;
          if (typeof opt.label === 'string') {
            let lbl = opt.label;
            for (const rejId of normalizedRejectIds) {
              lbl = removeSpecificFootnotePreservingBoundary(lbl, rejId);
            }
            opt.label = lbl.replace(/(?<=\S)[ \t]{2,}/g, ' ').trim();
          }
          if (Array.isArray(opt.sourceIds)) {
            opt.sourceIds = opt.sourceIds.filter((sid: string) => !rejectSet.has(sid));
          }
        }
      }
    }
  }

  // Ensure any newly added sources that weren't already cited inline (e.g. via `replaceSourceMap`) are weaved for 3-way parity
  if (addedSources.length > 0 || existingMatchIdsToWeave.length > 0) {
    const ensureInlineCitationWeaved = (fnId: string) => {
      const escaped = fnId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\[\\^${escaped}\\]`).test(proseText)) {
        return;
      }
      const lines = proseText.split(/\r?\n/);
      const trailingRelatedHeadingIdx = findTrailingRelatedConceptsHeadingIndex(lines);
      let firstProseIdx = -1;
      let firstListIdx = -1;
      const candidateIndices: number[] = [];
      let inFence = false;
      let inAdjBlock = false;
      for (let i = 0; i < lines.length; i++) {
        if (trailingRelatedHeadingIdx >= 0 && i >= trailingRelatedHeadingIdx) {
          break;
        }
        const t = lines[i].trim();
        if (t.startsWith('```')) {
          inFence = !inFence;
          continue;
        }
        if (t === '<!-- okf:adjudications-start -->') {
          inAdjBlock = true;
          continue;
        }
        if (t === '<!-- okf:adjudications-end -->') {
          inAdjBlock = false;
          continue;
        }
        if (inFence || inAdjBlock || !t || t === '<!-- okf:related-concepts -->') continue;
        if (
          t.startsWith('#') ||
          /^---+\s*$/.test(t) ||
          t.startsWith('|') ||
          t.startsWith('>') ||
          /^\[\^[A-Za-z0-9_\-]+\]:/.test(t) ||
          /^(?:[-*+]|\d+[.)])\s+\[[ xX]\]\s+/.test(t) ||
          isInternalConceptLinkBullet(t)
        ) {
          continue;
        }
        candidateIndices.push(i);
        if (/^(?:[-*+]|\d+[.)])\s+/.test(t)) {
          if (firstListIdx < 0) firstListIdx = i;
        } else if (firstProseIdx < 0) {
          firstProseIdx = i;
        }
      }

      let targetIdx = -1;
      const srcMeta = remainingSources.find((s) => s && s.id === fnId);
      if (srcMeta && candidateIndices.length > 1) {
        const cleanQueryBasis = `${String(srcMeta.title || '').replace(/\s*\(via\s+[^)]+\)\s*$/i, '')} ${fnId.replace(/-/g, ' ')}`;
        const rawWords = cleanQueryBasis.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || [];
        const rawSections = (cleanQueryBasis.match(/§+\s*\d+(?:-\d+)?/g) || []).map((sec) =>
          sec.replace(/\s+/g, '').toLowerCase()
        );
        const uniqueWords = Array.from(new Set(rawWords));
        const uniqueSections = Array.from(new Set(rawSections));
        if (uniqueWords.length > 0 || uniqueSections.length > 0) {
          const lineEntries = candidateIndices.map((lineIdx) => {
            const stripped = lines[lineIdx]
              .replace(/\[\^[A-Za-z0-9_\-]+\]/g, ' ')
              .toLowerCase();
            const wordSet = new Set(stripped.match(/[\p{L}\p{N}]{4,}/gu) || []);
            const compactSec = stripped.replace(/\s+/g, '');
            return { lineIdx, stripped, wordSet, compactSec };
          });
          const nCand = lineEntries.length;
          const scores = new Array<number>(nCand).fill(0);
          for (const qt of uniqueWords) {
            let df = 0;
            for (const entry of lineEntries) {
              if (entry.wordSet.has(qt) || (qt.length >= 6 && entry.stripped.includes(qt))) {
                df++;
              }
            }
            if (df === 0 || (nCand >= 4 && df > nCand * 0.6)) continue;
            const idf = Math.log((nCand + 1) / (df + 0.5));
            for (let k = 0; k < nCand; k++) {
              if (lineEntries[k].wordSet.has(qt)) {
                scores[k] += 1.5 * idf;
              } else if (qt.length >= 6 && lineEntries[k].stripped.includes(qt)) {
                scores[k] += 0.75 * idf;
              }
            }
          }
          for (const sec of uniqueSections) {
            let df = 0;
            for (const entry of lineEntries) {
              if (entry.compactSec.includes(sec)) df++;
            }
            if (df === 0) continue;
            const idf = Math.log((nCand + 1) / (df + 0.5));
            for (let k = 0; k < nCand; k++) {
              if (lineEntries[k].compactSec.includes(sec)) {
                scores[k] += 3.0 * idf;
              }
            }
          }
          let bestScore = 0;
          let bestLineIdx = -1;
          for (let k = 0; k < nCand; k++) {
            if (scores[k] > bestScore) {
              bestScore = scores[k];
              bestLineIdx = lineEntries[k].lineIdx;
            }
          }
          if (bestScore >= 1.0 && bestLineIdx >= 0) {
            targetIdx = bestLineIdx;
          }
        }
      }

      if (targetIdx < 0) {
        targetIdx = firstProseIdx >= 0 ? firstProseIdx : firstListIdx;
      }
      if (targetIdx >= 0) {
        lines[targetIdx] = lines[targetIdx].replace(
          /([.?!])?(\s*)$/,
          (_m, punct: string | undefined, ws: string) => `[^${fnId}]${punct || ''}${ws || ''}`
        );
        proseText = lines.join('\n');
      } else {
        proseText = proseText.trim()
          ? `${proseText.trim()}\n\nSource[^${fnId}].`
          : `Source[^${fnId}].`;
      }
    };

    for (const idToWeave of existingMatchIdsToWeave) {
      ensureInlineCitationWeaved(idToWeave);
    }
    for (const addedSrc of addedSources) {
      if (addedSrc.id) ensureInlineCitationWeaved(addedSrc.id);
    }
  }

  // Rebuild body with bottom definitions and run healOrphanOkfFootnotes for 100% 3-way parity
  const defLines: string[] = [];
  for (const s of remainingSources) {
    if (!s || !s.id) continue;
    const normalizedMime =
      normalizeHttpMimeType(s.mime_type) ||
      inferSourceMimeTypeFromUrl(String(s.resource || s.url || ''));
    if (normalizedMime) {
      s.mime_type = normalizedMime;
    } else if ('mime_type' in s) {
      delete s.mime_type;
    }
    const label = decodeHtmlEntities(s.title || existingDefs.get(s.id) || s.resource || s.id);
    defLines.push(`[^${s.id}]: ${label}`);
  }
  doc.frontmatter.sources = remainingSources;
  doc.body =
    defLines.length > 0 ? `${proseText.trimEnd()}\n\n${defLines.join('\n')}\n` : `${proseText.trimEnd()}\n`;

  healOrphanOkfFootnotes(doc);

  return {
    markdown: serializeOkfDocument(doc),
    rejectedIds,
    replacedMap,
    addedSources,
    orphanClaimLines,
  };
}



/**
 * Parses markdown text and Interactions API grounding steps, resolves Vertex redirect URLs,
 * weaves inline `url_citation` annotations at their UTF-8 byte offsets as OKF v0.3 `[^id]` footnotes,
 * lifts all external sources into YAML frontmatter (`sources: [{ id, resource, title, retrieved_at }]`),
 * and formats a complete OKF v0.3 Concept Document (`SPEC.md` §4 & §5).
 */
export async function cleanGroundingLinks(
  text: string,
  steps?: any[],
  options?: CleanGroundingOptions
): Promise<string> {
  const nowIso =
    parseValidIsoTimestamp(options?.generatedAt) ||
    new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const redirectRegex =
    /https:\/\/vertexaisearch\.cloud\.google\.com\/grounding-api-redirect\/[a-zA-Z0-9_\-\+=%]+/g;
  const textMatches = text.match(redirectRegex) || [];

  const groundedSources: Array<{ title?: string; url: string }> = [];
  const inlineAnnotations: Array<{
    start_index?: number;
    end_index: number;
    title?: string;
    url: string;
  }> = [];

  if (Array.isArray(steps)) {
    const isModelTextStep = (s: any): boolean => {
      if (s?.type === 'model_output' && Array.isArray(s.content)) {
        return s.content.some((cp: any) => typeof cp?.text === 'string' && cp.text.trim().length > 0);
      }
      if (s?.type === 'text' && typeof s.text === 'string' && s.text.trim().length > 0) {
        return true;
      }
      return false;
    };

    let finalModelOutputIdx = -1;
    for (let i = steps.length - 1; i >= 0; i--) {
      if (isModelTextStep(steps[i])) {
        finalModelOutputIdx = i;
        break;
      }
    }
    if (finalModelOutputIdx === -1) {
      for (let i = steps.length - 1; i >= 0; i--) {
        if (
          (steps[i]?.type === 'model_output' && Array.isArray(steps[i].content)) ||
          (steps[i]?.type === 'text' && Array.isArray(steps[i].annotations))
        ) {
          finalModelOutputIdx = i;
          break;
        }
      }
    }

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (step?.type === 'google_search_result' && Array.isArray(step.result)) {
        for (const resItem of step.result) {
          if (resItem?.url && typeof resItem.url === 'string') {
            groundedSources.push({ title: resItem.title, url: resItem.url });
          }
        }
      }

      const contentParts =
        step?.type === 'model_output' && Array.isArray(step.content)
          ? step.content
          : step?.type === 'text' && Array.isArray(step.annotations)
            ? [step]
            : null;

      if (contentParts) {
        const isFinalStep =
          finalModelOutputIdx !== -1 ? i === finalModelOutputIdx : i === steps.length - 1;
        for (const contentPart of contentParts) {
          if (Array.isArray(contentPart?.annotations)) {
            for (const ann of contentPart.annotations) {
              if (ann?.url && typeof ann.url === 'string') {
                if (isFinalStep) {
                  groundedSources.push({ title: ann.title, url: ann.url });
                  if (typeof ann.end_index === 'number' && ann.end_index > 0) {
                    inlineAnnotations.push({
                      start_index: ann.start_index,
                      end_index: ann.end_index,
                      title: ann.title,
                      url: ann.url,
                    });
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  const allRedirectUrls = Array.from(
    new Set([
      ...textMatches,
      ...groundedSources
        .map((s) => s.url)
        .filter((u) => isVertexRedirectUrl(u)),
    ])
  );

  const urlMap = new Map<string, string>();
  const lastModifiedMap = new Map<string, string>();
  const pageTitleMap = new Map<string, string>();
  const mimeTypeMap = new Map<string, string>();
  const cspBlockedUrls = new Set<string>();
  const deadHttpStatusMap = new Map<string, number>();
  const freshlyGroundedUrls = new Set<string>();
  for (const gs of groundedSources) {
    if (gs.url) freshlyGroundedUrls.add(gs.url.trim());
  }
  for (const ann of inlineAnnotations) {
    if (ann.url) freshlyGroundedUrls.add(ann.url.trim());
  }
  for (const rUrl of allRedirectUrls) {
    if (rUrl) freshlyGroundedUrls.add(rUrl.trim());
  }

  if (allRedirectUrls.length > 0) {
    console.log(
      `Found ${allRedirectUrls.length} Vertex grounding redirects. Resolving to raw URLs...`
    );
    const resolutions = await Promise.all(
      allRedirectUrls.map(async (url) => {
        const resolved = await resolveRedirect(url);
        return { original: url, resolved };
      })
    );
    for (const { original, resolved } of resolutions) {
      const finalUrl = (resolved?.url || original).trim();
      urlMap.set(original, finalUrl);
      if (!isVertexRedirectUrl(finalUrl)) {
        freshlyGroundedUrls.add(finalUrl);
      }
      if (resolved?.lastModified) {
        lastModifiedMap.set(original, resolved.lastModified);
        lastModifiedMap.set(finalUrl, resolved.lastModified);
      }
      if (resolved?.pageTitle) {
        pageTitleMap.set(original, resolved.pageTitle);
        pageTitleMap.set(finalUrl, resolved.pageTitle);
      }
      if (resolved?.mimeType) {
        mimeTypeMap.set(original, resolved.mimeType);
        mimeTypeMap.set(finalUrl, resolved.mimeType);
      }
      if (resolved?.browserBlockedPdf) {
        cspBlockedUrls.add(original);
        cspBlockedUrls.add(finalUrl);
        console.log(
          `[Provenance CSP Warning]: PDF blocked in Chromium inline viewer (CSP object-src 'none'): ${finalUrl}`
        );
      }
      if (resolved?.httpStatus === 404 || resolved?.httpStatus === 410) {
        deadHttpStatusMap.set(original, resolved.httpStatus);
        deadHttpStatusMap.set(finalUrl, resolved.httpStatus);
        console.log(
          `[Provenance Dead-Link Warning]: Grounded URL returned HTTP ${resolved.httpStatus}: ${finalUrl}`
        );
      }
    }
  }

  // Build candidate pool from groundedSources + existing workspace/bundle/ concepts to heal any
  // frontmatter/body redirect URLs whose base64 token was corrupted or truncated by the LLM
  const extractRedirectToken = (url?: string): string => {
    if (!url) return '';
    const marker = 'vertexaisearch.cloud.google.com/grounding-api-redirect/';
    const idx = url.indexOf(marker);
    return idx !== -1 ? url.slice(idx + marker.length).trim() : '';
  };

  interface HealingCandidate {
    id: string;
    slug: string;
    title: string;
    normTitle: string;
    resource: string;
    tokens: Set<string>;
    searchableText: string;
    originalRedirect?: string;
    redirectToken: string;
  }
  const healingCandidates: HealingCandidate[] = [];
  const seenCandidateKeys = new Set<string>();

  const addHealingCandidate = (
    resourceUrl: string,
    rawTitle?: string,
    rawId?: string,
    originalRedirect?: string
  ) => {
    const cleanUrl = (resourceUrl || '').trim();
    if (!/^https?:\/\//i.test(cleanUrl) || isVertexRedirectUrl(cleanUrl)) return;
    const key = `${(rawId || '').toLowerCase()}::${(rawTitle || '').toLowerCase()}::${cleanUrl}`;
    if (seenCandidateKeys.has(key)) return;
    seenCandidateKeys.add(key);

    let urlTokensText = '';
    try {
      const parsed = new URL(cleanUrl);
      urlTokensText = `${parsed.hostname.replace(/^www\./, '')} ${parsed.pathname}`;
    } catch {
      urlTokensText = cleanUrl;
    }
    const slug = generateSourceSlugId(rawTitle || rawId || '', cleanUrl, new Set());
    const normTitle = normalizeSourceMatchKey(rawTitle);
    const allTokens = extractSourceMatchTokens(`${rawId || ''} ${rawTitle || ''} ${urlTokensText}`);
    healingCandidates.push({
      id: (rawId || '').trim().toLowerCase(),
      slug: slug.toLowerCase(),
      title: (rawTitle || '').trim(),
      normTitle,
      resource: cleanUrl,
      tokens: new Set(allTokens),
      searchableText: `${normalizeSourceMatchKey(rawId)} ${normTitle} ${normalizeSourceMatchKey(urlTokensText)}`.trim(),
      originalRedirect,
      redirectToken: extractRedirectToken(originalRedirect),
    });
  };

  for (const gs of groundedSources) {
    const resolved = (urlMap.get(gs.url) || gs.url).trim();
    if (!isVertexRedirectUrl(resolved)) {
      addHealingCandidate(
        resolved,
        gs.title,
        undefined,
        isVertexRedirectUrl(gs.url) ? gs.url : undefined
      );
    }
  }

  for (const [origRedirect, resolvedUrl] of urlMap.entries()) {
    if (resolvedUrl && resolvedUrl !== origRedirect && !isVertexRedirectUrl(resolvedUrl)) {
      addHealingCandidate(resolvedUrl, undefined, undefined, origRedirect);
    }
  }

  const bundleRootDir =
    options?.bundleRoot || path.join(options?.workspaceRoot || './workspace', 'bundle');
  const existingBundleSourceByDedupeKey = new Map<string, OKFSource>();
  for (const bs of collectExistingBundleSources(bundleRootDir)) {
    addHealingCandidate(bs.resource, bs.title, bs.id);
    const bsKeys = getCanonicalSourceDedupeKeys(bs.resource, bs.id, bs.title);
    if (bsKeys.length > 0) {
      const prev = bsKeys.map((k) => existingBundleSourceByDedupeKey.get(k)).find(Boolean);
      if (!prev) {
        const cloned = { ...bs };
        for (const k of bsKeys) existingBundleSourceByDedupeKey.set(k, cloned);
      } else {
        if (!prev.id && bs.id) prev.id = bs.id;
        if (shouldUpgradeSourceTitle(prev.title, bs.title, bs.resource)) {
          prev.title = bs.title;
        }
        for (const k of bsKeys) existingBundleSourceByDedupeKey.set(k, prev);
      }
    }
    const isSharedBareArchive = isMultiRecordArchiveUrl(bs.resource) && !bs.resource.includes('#');
    if (!isSharedBareArchive) {
      if (bs.last_modified && !lastModifiedMap.has(bs.resource)) {
        lastModifiedMap.set(bs.resource, bs.last_modified);
      }
      if (bs.mime_type && !mimeTypeMap.has(bs.resource)) {
        mimeTypeMap.set(bs.resource, bs.mime_type);
      }
    }
  }

  const healRedirectUrl = (rawUrl: string, rawTitle?: string, preferredId?: string): string => {
    const mapped = (urlMap.get(rawUrl) || rawUrl).trim();
    if (!isVertexRedirectUrl(mapped)) return mapped;
    if (healingCandidates.length === 0) return mapped;

    const slugId = String(preferredId || '').trim().toLowerCase();
    const normId = normalizeSourceMatchKey(preferredId);
    const normTitle = normalizeSourceMatchKey(rawTitle);
    const titleSlug = rawTitle
      ? generateSourceSlugId(rawTitle, 'https://example.com', new Set()).toLowerCase()
      : '';
    const queryTokens = extractSourceMatchTokens(`${preferredId || ''} ${rawTitle || ''}`);
    const rawRedirectToken = extractRedirectToken(mapped);

    let bestCandidate: HealingCandidate | null = null;
    let bestScore = 0;

    for (const c of healingCandidates) {
      let score = 0;

      // 1. Exact or substring ID / slug match
      if (slugId && (c.id === slugId || c.slug === slugId)) {
        score += 100;
      } else if (
        titleSlug &&
        titleSlug !== 'source' &&
        (c.slug === titleSlug || c.id === titleSlug)
      ) {
        score += 90;
      } else if (slugId.length >= 5) {
        if (
          (c.id.length >= 5 && (c.id.includes(slugId) || slugId.includes(c.id))) ||
          (c.slug.length >= 5 && (c.slug.includes(slugId) || slugId.includes(c.slug)))
        ) {
          score += 45;
        }
      }

      // 2. Normalized title match (weighted by title specificity so generic 1-word portal titles don't trump specific compound matches)
      if (normTitle && c.normTitle) {
        if (c.normTitle === normTitle) {
          const wordCount = normTitle.split(/\s+/).length;
          score += wordCount >= 2 || normTitle.length >= 12 ? 85 : 25;
        } else if (
          normTitle.length >= 5 &&
          c.normTitle.length >= 5 &&
          (c.normTitle.includes(normTitle) || normTitle.includes(c.normTitle))
        ) {
          const overlapLen = Math.min(normTitle.length, c.normTitle.length);
          const overlapWords = Math.min(
            normTitle.split(/\s+/).length,
            c.normTitle.split(/\s+/).length
          );
          score += overlapWords >= 2 || overlapLen >= 12 ? Math.min(55, overlapLen * 2) : 6;
        }
      }

      if (
        normId.length >= 5 &&
        c.normTitle.length >= 5 &&
        (c.normTitle.includes(normId) || normId.includes(c.normTitle))
      ) {
        const overlapLen = Math.min(normId.length, c.normTitle.length);
        score += overlapLen >= 8 ? Math.min(40, overlapLen * 2) : 8;
      }

      // 3. Token overlap scoring across id, title, and URL domain/path (supporting compound words)
      for (const qt of queryTokens) {
        if (c.tokens.has(qt)) {
          score += qt.length >= 10 ? 18 : qt.length >= 6 ? 10 : 5;
        } else if (qt.length >= 5) {
          let matchedCompound = false;
          for (const ct of c.tokens) {
            if (ct.length >= 4 && (qt.includes(ct) || ct.includes(qt))) {
              score += Math.min(qt.length, ct.length) >= 8 ? 14 : 8;
              matchedCompound = true;
              break;
            }
          }
          if (!matchedCompound && c.searchableText.includes(qt)) {
            score += 4;
          }
        } else if (qt.length >= 4 && c.searchableText.includes(qt)) {
          score += 3;
        }
      }

      // 4. Base64 redirect token prefix similarity (when LLM truncated or slightly corrupted the redirect token)
      if (rawRedirectToken.length >= 16 && c.redirectToken.length >= 16) {
        let prefixLen = 0;
        const maxLen = Math.min(rawRedirectToken.length, c.redirectToken.length);
        while (prefixLen < maxLen && rawRedirectToken[prefixLen] === c.redirectToken[prefixLen]) {
          prefixLen++;
        }
        if (prefixLen >= 18) {
          score += Math.min(60, prefixLen);
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestCandidate = c;
      }
    }

    if (bestCandidate && bestScore >= 6) {
      return bestCandidate.resource;
    }

    // 5. Fallback if there is only a single unique resolved grounded URL
    const uniqueUrls = Array.from(new Set(healingCandidates.map((c) => c.resource)));
    if (uniqueUrls.length === 1) {
      return uniqueUrls[0];
    }

    return mapped;
  };

  // Pre-register any existing frontmatter sources so their IDs are preserved during byte-offset weaving
  const usedIds = new Set<string>();
  const sourcesByUrl = new Map<string, OKFSource>();
  const sourcesById = new Map<string, OKFSource>();
  const sourceIdAliases = new Map<string, string>();
  const orderedSources: OKFSource[] = [];
  const authorExplicitUrls = new Set<string>();

  const getSourceUrlKeys = (urlStr: string, idStr?: string, titleStr?: string): string[] => {
    const trimmed = String(urlStr || '').trim();
    if (!trimmed) return [];
    if (isVertexRedirectUrl(trimmed)) return [trimmed];
    const dedupeKeys = getCanonicalSourceDedupeKeys(trimmed, idStr, titleStr);
    if (isMultiRecordArchiveUrl(trimmed) && !trimmed.includes('#')) {
      return dedupeKeys;
    }
    return Array.from(new Set([trimmed, ...dedupeKeys]));
  };

  const registerSource = (
    rawUrl: string,
    rawTitle?: string,
    preferredId?: string,
    extra?: Partial<OKFSource>,
    freshlyGrounded: boolean = false
  ): OKFSource => {
    const initialResolved = (urlMap.get(rawUrl) || rawUrl).trim();
    const resolvedUrl = isVertexRedirectUrl(initialResolved)
      ? healRedirectUrl(initialResolved, rawTitle, preferredId)
      : initialResolved;
    if (!isVertexRedirectUrl(resolvedUrl)) {
      if (resolvedUrl !== rawUrl) {
        urlMap.set(rawUrl, resolvedUrl);
      }
      addHealingCandidate(
        resolvedUrl,
        rawTitle,
        preferredId,
        isVertexRedirectUrl(rawUrl) ? rawUrl : undefined
      );
    }

    const effectiveRawTitle =
      rawTitle && !isBareDomainTitle(rawTitle, resolvedUrl)
        ? rawTitle
        : pageTitleMap.get(resolvedUrl) || pageTitleMap.get(rawUrl) || rawTitle;

    let cleanTitle = stripTrailingPortalViewChrome(decodeHtmlEntities(effectiveRawTitle || ''))
      .replace(/^\*\*|\*\*$/g, '')
      .trim();

    const bundleLookupKeys = getCanonicalSourceDedupeKeys(resolvedUrl, preferredId, cleanTitle);
    const matchingBundleSrc = bundleLookupKeys
      .map((k) => existingBundleSourceByDedupeKey.get(k))
      .find(Boolean);

    if (
      matchingBundleSrc?.title &&
      (!cleanTitle ||
        isBareDomainTitle(cleanTitle, resolvedUrl) ||
        isAutoDomainSlugTitle(cleanTitle) ||
        shouldUpgradeSourceTitle(cleanTitle, matchingBundleSrc.title, resolvedUrl))
    ) {
      cleanTitle = decodeHtmlEntities(matchingBundleSrc.title).trim();
    }

    const detectedLastModified =
      lastModifiedMap.get(resolvedUrl) ||
      lastModifiedMap.get(rawUrl) ||
      parseValidIsoTimestamp(extra?.last_modified) ||
      parseValidIsoTimestamp(matchingBundleSrc?.last_modified);
    const detectedMimeType =
      mimeTypeMap.get(resolvedUrl) ||
      mimeTypeMap.get(rawUrl) ||
      normalizeHttpMimeType(extra?.mime_type) ||
      normalizeHttpMimeType(matchingBundleSrc?.mime_type) ||
      inferSourceMimeTypeFromUrl(resolvedUrl);
    const extraRetrievedAt = parseValidIsoTimestamp(extra?.retrieved_at);
    const wasHealedFromRedirect = isVertexRedirectUrl(rawUrl) && !isVertexRedirectUrl(resolvedUrl);
    const isFresh =
      freshlyGrounded ||
      wasHealedFromRedirect ||
      freshlyGroundedUrls.has(rawUrl.trim()) ||
      freshlyGroundedUrls.has(resolvedUrl);

    if (preferredId && sourcesById.has(preferredId)) {
      const existingById = sourcesById.get(preferredId)!;
      if (
        isVertexRedirectUrl(existingById.resource) &&
        resolvedUrl &&
        !isVertexRedirectUrl(resolvedUrl)
      ) {
        sourcesByUrl.delete(existingById.resource);
        existingById.resource = resolvedUrl;
        for (const k of getSourceUrlKeys(
          resolvedUrl,
          existingById.id,
          cleanTitle || existingById.title
        )) {
          sourcesByUrl.set(k, existingById);
        }
        existingById.retrieved_at = nowIso;
      }
      if (shouldUpgradeSourceTitle(existingById.title, cleanTitle, existingById.resource)) {
        existingById.title = enrichBareDomainSourceTitle(cleanTitle, existingById.resource);
      } else if (isBareDomainTitle(existingById.title, existingById.resource)) {
        existingById.title = enrichBareDomainSourceTitle(existingById.title, existingById.resource);
      }
      if (isFresh) {
        existingById.retrieved_at = nowIso;
      } else if (extraRetrievedAt && !existingById.retrieved_at) {
        existingById.retrieved_at = extraRetrievedAt;
      } else if (!existingById.retrieved_at) {
        existingById.retrieved_at = nowIso;
      }
      if (detectedLastModified && !existingById.last_modified) {
        existingById.last_modified = detectedLastModified;
      }
      if (detectedMimeType && !existingById.mime_type) {
        existingById.mime_type = detectedMimeType;
      }
      return existingById;
    }

    const candidateUrlKeys = getSourceUrlKeys(resolvedUrl, preferredId, cleanTitle);
    const existingUrlMatch = candidateUrlKeys.map((k) => sourcesByUrl.get(k)).find(Boolean);
    if (existingUrlMatch) {
      const existing = existingUrlMatch;
      const prefId = preferredId?.trim();
      if (prefId && existing.id && prefId !== existing.id) {
        sourceIdAliases.set(prefId, existing.id);
        sourcesById.set(prefId, existing);
        usedIds.add(prefId);
      }
      if (shouldUpgradeSourceTitle(existing.title, cleanTitle, existing.resource)) {
        existing.title = enrichBareDomainSourceTitle(cleanTitle, existing.resource);
      } else if (isBareDomainTitle(existing.title, existing.resource)) {
        existing.title = enrichBareDomainSourceTitle(existing.title, existing.resource);
      }
      for (const k of candidateUrlKeys) {
        sourcesByUrl.set(k, existing);
      }
      if (isFresh) {
        existing.retrieved_at = nowIso;
      } else if (extraRetrievedAt && !existing.retrieved_at) {
        existing.retrieved_at = extraRetrievedAt;
      } else if (!existing.retrieved_at) {
        existing.retrieved_at = nowIso;
      }
      if (detectedLastModified && !existing.last_modified) {
        existing.last_modified = detectedLastModified;
      }
      if (detectedMimeType && !existing.mime_type) {
        existing.mime_type = detectedMimeType;
      }
      return existing;
    }

    // If this newly resolved URL heals an already-registered unhealed frontmatter source, update it in place
    if (!preferredId && !isVertexRedirectUrl(resolvedUrl)) {
      for (const existing of orderedSources) {
        if (isVertexRedirectUrl(existing.resource)) {
          const healed = healRedirectUrl(existing.resource, existing.title, existing.id);
          if (healed === resolvedUrl) {
            sourcesByUrl.delete(existing.resource);
            existing.resource = resolvedUrl;
            for (const k of getSourceUrlKeys(
              resolvedUrl,
              existing.id,
              cleanTitle || existing.title
            )) {
              sourcesByUrl.set(k, existing);
            }
            if (shouldUpgradeSourceTitle(existing.title, cleanTitle, resolvedUrl)) {
              existing.title = enrichBareDomainSourceTitle(cleanTitle, resolvedUrl);
            } else if (isBareDomainTitle(existing.title, resolvedUrl)) {
              existing.title = enrichBareDomainSourceTitle(existing.title, resolvedUrl);
            }
            existing.retrieved_at = nowIso;
            if (detectedLastModified && !existing.last_modified) {
              existing.last_modified = detectedLastModified;
            }
            if (detectedMimeType && !existing.mime_type) {
              existing.mime_type = detectedMimeType;
            }
            return existing;
          }
        }
      }
    }

    let fallbackLabel = cleanTitle;
    if (!fallbackLabel) {
      try {
        fallbackLabel = new URL(resolvedUrl).hostname.replace(/^www\./, '');
      } catch {
        fallbackLabel = 'source';
      }
    }

    const prefId = preferredId?.trim() || '';
    const bundleCanonicalId = matchingBundleSrc?.id?.trim() || '';
    let id = '';
    if (bundleCanonicalId && !usedIds.has(bundleCanonicalId)) {
      id = bundleCanonicalId;
      usedIds.add(id);
      if (prefId && prefId !== id) {
        sourceIdAliases.set(prefId, id);
        usedIds.add(prefId);
      }
    } else if (prefId) {
      id = prefId;
      usedIds.add(id);
    } else {
      id = generateSourceSlugId(fallbackLabel, resolvedUrl, usedIds);
    }

    const validExtraLm = parseValidIsoTimestamp(extra?.last_modified);
    const finalLm = detectedLastModified || validExtraLm;
    const enrichedTitle = enrichBareDomainSourceTitle(cleanTitle || fallbackLabel, resolvedUrl);
    const entry: OKFSource = {
      id,
      resource: resolvedUrl,
      title: enrichedTitle,
      ...extra,
      ...(detectedMimeType ? { mime_type: detectedMimeType } : {}),
      retrieved_at: isFresh ? nowIso : extraRetrievedAt || nowIso,
      ...(finalLm ? { last_modified: finalLm } : {}),
    };
    if (!detectedMimeType && 'mime_type' in entry) {
      delete entry.mime_type;
    }
    if (!finalLm && 'last_modified' in entry) {
      delete entry.last_modified;
    }
    for (const k of getSourceUrlKeys(resolvedUrl, id, enrichedTitle)) {
      sourcesByUrl.set(k, entry);
    }
    sourcesById.set(id, entry);
    if (prefId && prefId !== id) {
      sourcesById.set(prefId, entry);
    }
    orderedSources.push(entry);
    return entry;
  };

  // Check if raw text already begins with YAML frontmatter (bare `---` or ` ```yaml ... ``` `) so we don't weave inline footnotes inside frontmatter
  let frontmatterEndByteOffset = 0;
  const fmMatch =
    text.match(/^(?:\uFEFF)?---\r?\n([\s\S]*?)\r?\n---\r?\n/) ||
    text.match(/^(?:\uFEFF)?\s*```(?:yaml|yml)[ \t]*\r?\n([\s\S]*?)\r?\n```[ \t]*\r?\n/i);
  if (fmMatch) {
    frontmatterEndByteOffset = Buffer.byteLength(fmMatch[0], 'utf8');
    try {
      const initialDoc = parseOkfDocument(text);
      const initialSources = initialDoc.frontmatter?.sources;
      if (Array.isArray(initialSources)) {
        for (const s of initialSources) {
          const rawRes = s && typeof s === 'object' ? String(s.resource || (s as any).url || '').trim() : '';
          if (rawRes) {
            const { id, resource, url, title, ...rest } = s as any;
            authorExplicitUrls.add(rawRes);
            const entry = registerSource(rawRes, title ? String(title) : undefined, id ? String(id) : undefined, rest);
            if (entry?.resource) authorExplicitUrls.add(entry.resource);
          }
        }
      }
    } catch {
      // Ignore partial frontmatter errors before full cleanup
    }
  }

  // 1. Weave inline url_citation annotations into the UTF-8 buffer as OKF v0.3 [^id] footnotes before byte offsets change
  let workingText = text;
  if (inlineAnnotations.length > 0) {
    const buf = Buffer.from(workingText, 'utf8');
    const snapSafeEndIndex = (rawIdx: number): number | null => {
      let idx = rawIdx;
      // Never split a multi-byte UTF-8 character sequence (continuation bytes 10xxxxxx)
      while (idx < buf.length && (buf[idx] & 0b11000000) === 0b10000000) {
        idx++;
      }
      if (idx > buf.length || idx <= frontmatterEndByteOffset) return null;

      // Inspect surrounding text on the current line
      let lineStart = idx;
      while (lineStart > frontmatterEndByteOffset && buf[lineStart - 1] !== 0x0a) {
        lineStart--;
      }
      let lineEnd = idx;
      while (lineEnd < buf.length && buf[lineEnd] !== 0x0a && buf[lineEnd] !== 0x0d) {
        lineEnd++;
      }
      const lineStr = buf.subarray(lineStart, lineEnd).toString('utf8');
      // Never weave byte-offset footnotes inside Markdown headings (`## ...`), table rows (`| ... |`),
      // or standalone bold list-group headers (`1. **Section Title**:` with no prose after `:`)
      if (
        /^\s*#{1,6}\s/.test(lineStr) ||
        /^\s*\|/.test(lineStr) ||
        /^\s*(?:[-*+]|\d+\.)\s+\*\*[^*\r\n]+\*\*\s*:?\s*$/.test(lineStr)
      ) {
        return null;
      }

      let beforeStr = buf.subarray(lineStart, idx).toString('utf8');
      let afterStr = buf.subarray(idx, lineEnd).toString('utf8');

      // Advance to the end of the current word/token (including slash-joined word pairs like `input/output` or `audit/review`)
      const wordMatch = afterStr.match(/^[\p{L}\p{N}_\-]+(?:\/[\p{L}\p{N}_\-]+)*/u);
      if (wordMatch) {
        idx += Buffer.byteLength(wordMatch[0], 'utf8');
        beforeStr = buf.subarray(lineStart, idx).toString('utf8');
        afterStr = buf.subarray(idx, lineEnd).toString('utf8');
      }
      if (/[\p{L}\p{N}_\-]$/u.test(beforeStr)) {
        const slashTailMatch = afterStr.match(/^(?:\/[\p{L}\p{N}_\-]+)+/u);
        if (slashTailMatch) {
          idx += Buffer.byteLength(slashTailMatch[0], 'utf8');
          beforeStr = buf.subarray(lineStart, idx).toString('utf8');
          afterStr = buf.subarray(idx, lineEnd).toString('utf8');
        }
      }

      // If immediately after `§` or inside a short designator/parenthetical token like `<symbol> <N>-<M>` / `(<Label> <N>)`,
      // advance past any trailing designator number without consuming subsequent prose words
      if (/(?:§|\([*_`]*[\p{L}\p{N}_\-]{1,15})\s*$/u.test(beforeStr)) {
        const secNumMatch = afterStr.match(/^(?:\s*(?:§\s*)?\d[\p{L}\p{N}_\-]*)+/u);
        if (secNumMatch) {
          idx += Buffer.byteLength(secNumMatch[0], 'utf8');
          afterStr = buf.subarray(idx, lineEnd).toString('utf8');
        }
      }

      // Advance past any immediately following closing emphasis or bracket characters (`*`, `_`, `` ` ``, `)`, `]`)
      const closingMatch = afterStr.match(/^[*_`)\]]+/);
      if (closingMatch) {
        idx += Buffer.byteLength(closingMatch[0], 'utf8');
        beforeStr = buf.subarray(lineStart, idx).toString('utf8');
        afterStr = buf.subarray(idx, lineEnd).toString('utf8');
      }

      // If `idx` landed inside an unclosed footnote bracket (`[^id1, ^id2]`), advance to its closing `]`
      if (/\[\^[^\]]*$/.test(beforeStr)) {
        const bracketRest = afterStr.match(/^[^\]]*\]/);
        if (bracketRest) {
          idx += Buffer.byteLength(bracketRest[0], 'utf8');
        }
      }

      // Never split an inline code span (`` `code` ``), Markdown link (`[label](url)`), or `**bold**` span:
      // snap in order `code` -> `[label](url)` -> `**bold**` so nested forms (`**[\`ID\`](/ref.md)**`) exit cleanly.
      let charOffsetInLine = buf.subarray(lineStart, idx).toString('utf8').length;
      const inlineCodeRe = /`[^`\r\n]+`/g;
      let codeMatch: RegExpExecArray | null;
      while ((codeMatch = inlineCodeRe.exec(lineStr)) !== null) {
        const cStart = codeMatch.index;
        const cEnd = codeMatch.index + codeMatch[0].length;
        if (charOffsetInLine > cStart && charOffsetInLine < cEnd) {
          idx = lineStart + Buffer.byteLength(lineStr.slice(0, cEnd), 'utf8');
          charOffsetInLine = cEnd;
          break;
        }
      }

      const mdLinkRe = /\[(?![\^])[^\]]+\]\([^)\r\n]+\)/g;
      let mdMatch: RegExpExecArray | null;
      while ((mdMatch = mdLinkRe.exec(lineStr)) !== null) {
        const linkStart = mdMatch.index;
        const linkEnd = mdMatch.index + mdMatch[0].length;
        if (charOffsetInLine > linkStart && charOffsetInLine < linkEnd) {
          idx = lineStart + Buffer.byteLength(lineStr.slice(0, linkEnd), 'utf8');
          charOffsetInLine = linkEnd;
          break;
        }
      }

      const boldSpanRe = /\*\*[^*\r\n]+\*\*/g;
      let boldMatch: RegExpExecArray | null;
      while ((boldMatch = boldSpanRe.exec(lineStr)) !== null) {
        const bStart = boldMatch.index;
        const bEnd = boldMatch.index + boldMatch[0].length;
        if (charOffsetInLine > bStart && charOffsetInLine < bEnd) {
          idx = lineStart + Buffer.byteLength(lineStr.slice(0, bEnd), 'utf8');
          charOffsetInLine = bEnd;
          break;
        }
      }

      return idx;
    };

    const byEndIndex = new Map<number, OKFSource[]>();
    for (const ann of inlineAnnotations) {
      if (ann.end_index > buf.length || ann.end_index <= frontmatterEndByteOffset) continue;
      const resolvedAnnUrl = (urlMap.get(ann.url) || ann.url).trim();
      if (
        isLowSignalGroundingUrl(resolvedAnnUrl) &&
        !authorExplicitUrls.has(resolvedAnnUrl) &&
        !authorExplicitUrls.has(ann.url.trim())
      ) {
        continue;
      }
      const safeIdx = snapSafeEndIndex(ann.end_index);
      if (safeIdx === null) continue;
      const srcEntry = registerSource(ann.url, ann.title, undefined, undefined, true);
      if (!byEndIndex.has(safeIdx)) {
        byEndIndex.set(safeIdx, []);
      }
      const group = byEndIndex.get(safeIdx)!;
      if (!group.some((item) => item.id === srcEntry.id)) {
        group.push(srcEntry);
      }
    }

    const sortedEnds = Array.from(byEndIndex.keys()).sort((a, b) => b - a);
    const chunks: Buffer[] = [];
    let cursor = buf.length;

    for (const endIdx of sortedEnds) {
      const sourcesAtSpan = byEndIndex.get(endIdx)!;
      const precedingSlice = buf.subarray(Math.max(0, endIdx - 64), endIdx).toString('utf8');
      const followingSlice = buf
        .subarray(endIdx, Math.min(buf.length, endIdx + 64))
        .toString('utf8');
      const neededFootnotes = sourcesAtSpan
        .filter((s) => {
          const escapedId = String(s.id || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const alreadyFollowsWithCaretOrPunct = new RegExp(
            `^[\\s.?!:;]*\\^*\\[\\^${escapedId}\\]`
          ).test(followingSlice);
          return (
            !precedingSlice.endsWith(`[^${s.id}]`) &&
            !followingSlice.startsWith(`[^${s.id}]`) &&
            !followingSlice.startsWith(`.^${s.id}`) &&
            !followingSlice.startsWith(`?^${s.id}`) &&
            !alreadyFollowsWithCaretOrPunct
          );
        })
        .map((s) => `[^${s.id}]`)
        .join('');
      chunks.unshift(buf.subarray(endIdx, cursor));
      if (neededFootnotes) {
        chunks.unshift(Buffer.from(neededFootnotes, 'utf8'));
      }
      cursor = endIdx;
    }
    chunks.unshift(buf.subarray(0, cursor));
    workingText = Buffer.concat(chunks).toString('utf8');
  }

  // 2. Replace any remaining raw redirect URLs in the text
  for (const [original, resolved] of urlMap.entries()) {
    if (resolved && resolved !== original) {
      console.log(`Resolved: ${original.substring(0, 60)}... -> ${resolved}`);
      workingText = workingText.replaceAll(original, resolved);
    }
  }

  // Unwrap leading ```yaml frontmatter fence or outer ```markdown wrapper without swallowing trailing ```mermaid blocks
  workingText = unwrapFencedOkfFrontmatter(workingText).trim();

  // 3. Parse existing frontmatter + body (if present)
  let parsedDoc: OKFDocument;
  try {
    parsedDoc = parseOkfDocument(workingText);
  } catch {
    parsedDoc = { frontmatter: {}, body: workingText };
  }

  if (Array.isArray(parsedDoc.frontmatter.sources)) {
    for (const s of parsedDoc.frontmatter.sources) {
      const rawRes = s && typeof s === 'object' ? String(s.resource || (s as any).url || '').trim() : '';
      if (rawRes) {
        const { id, resource, url, title, ...rest } = s as any;
        registerSource(rawRes, title ? String(title) : undefined, id ? String(id) : undefined, rest);
      }
    }
  }

  let bodyText = parsedDoc.body;

  // 4. Extract legacy "* **Title**: https://..." or "- [Title](https://...)" citation lines and convert to OKF sources
  const bareSourceLineRegex = /^(\s*[\*\-]\s+)\*\*(.+?)\*\*:\s+(https?:\/\/\S+)\s*$/;
  const bulletLinkSourceLineRegex = /^(\s*[\*\-]\s+)\[\*\*?(.+?)\*\*?\]\((https?:\/\/[^\s)]+)\)\s*$/;
  const footnoteDefLineRegex = /^\[\^([A-Za-z0-9_\-]+)\]:\s*(.+)$/;
  const existingFootnoteDefs = new Map<string, string>();

  const rawBodyLines = bodyText.split(/\r?\n/);
  const cleanedBodyLines: string[] = [];
  let inLegacyCitationsSection = false;

  for (const line of rawBodyLines) {
    if (/^#{1,3}\s+(Sources\s*&\s*Citations|Citations|Grounded\s+Search\s+References)\s*$/i.test(line.trim())) {
      inLegacyCitationsSection = true;
      continue;
    }
    if (inLegacyCitationsSection && /^#{1,3}\s+/.test(line.trim())) {
      inLegacyCitationsSection = false;
    }

    const fnMatch = line.trim().match(footnoteDefLineRegex);
    if (fnMatch) {
      const [, fnId, fnRest] = fnMatch;
      const urlInFn = fnRest.match(/(https?:\/\/[^\s)]+)/);
      if (urlInFn) {
        const titlePart = fnRest
          .replace(/\[([^\]]+)\]\(https?:\/\/[^\s)]+\)/, '$1')
          .replace(urlInFn[1], '')
          .replace(/^[\s:\-–—]+|[\s:\-–—]+$/g, '')
          .trim();
        const src = registerSource(urlInFn[1], titlePart || fnId, fnId);
        existingFootnoteDefs.set(src.id!, src.title || src.resource);
      } else {
        existingFootnoteDefs.set(fnId, decodeHtmlEntities(fnRest.trim()));
      }
      continue;
    }

    const bareMatch = line.match(bareSourceLineRegex);
    if (bareMatch) {
      const [, , rawTitle, url] = bareMatch;
      const src = registerSource(url, rawTitle);
      existingFootnoteDefs.set(src.id!, src.title || src.resource);
      continue;
    }

    if (inLegacyCitationsSection) {
      const bulletMatch = line.match(bulletLinkSourceLineRegex);
      if (bulletMatch) {
        const src = registerSource(bulletMatch[3], bulletMatch[2]);
        existingFootnoteDefs.set(src.id!, src.title || src.resource);
        continue;
      }
      const plainUrlBullet = line.match(/^\s*[\*\-]\s+(https?:\/\/\S+)\s*$/);
      if (plainUrlBullet) {
        const src = registerSource(plainUrlBullet[1]);
        existingFootnoteDefs.set(src.id!, src.title || src.resource);
        continue;
      }
      if (!line.trim()) continue;
    }

    cleanedBodyLines.push(line);
  }

  bodyText = cleanedBodyLines.join('\n');

  // 5. Convert inline external markdown links in prose (`([Title](https://...))` or `[Title](https://...)`)
  // into OKF v0.3 `[^id]` footnote references while leaving Markdown images (`![Alt](https://...)`)
  // and internal bundle links (`/foo.md`, `./bar.md`) intact.
  bodyText = bodyText.replace(
    /\s*\(\s*(?<!\!)\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\s*\)/g,
    (_full, label: string, url: string) => {
      const src = registerSource(url, label);
      return `[^${src.id}]`;
    }
  );

  bodyText = bodyText.replace(
    /(?<!\!)\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_full, label: string, url: string) => {
      const cleanLabel = label.replace(/^\*\*|\*\*$/g, '').trim();
      const src = registerSource(url, cleanLabel);
      // If the link text was just a domain/URL citation marker, emit footnote directly; otherwise keep anchor text + footnote
      if (/^https?:\/\//i.test(cleanLabel) || cleanLabel.toLowerCase() === 'source' || cleanLabel.toLowerCase() === 'link') {
        return `[^${src.id}]`;
      }
      return `${label}[^${src.id}]`;
    }
  );

  // Deduplicate adjacent identical footnote markers like `[^id][^id]`
  bodyText = bodyText.replace(/(\[\^[A-Za-z0-9_\-]+\])\1+/g, '$1');

  // Normalize stray BPE space immediately after list-item opening bold marker (e.g. `2. ** label**:` -> `2. **label**:`) outside code fences
  bodyText = bodyText
    .split(/(^```[\s\S]*?^```)/gm)
    .map((segment, idx) =>
      idx % 2 === 1
        ? segment
        : segment.replace(
            /^(\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)\*\*[ \t]+([^\s*\r\n][^*\r\n]*?\*\*)/gm,
            '$1**$2'
          )
    )
    .join('');

  // 6. Register any remaining groundedSources from the Interactions API steps
  for (const src of groundedSources) {
    const candidateResolved = (urlMap.get(src.url) || src.url).trim();
    if (
      isLowSignalGroundingUrl(candidateResolved) &&
      !authorExplicitUrls.has(candidateResolved) &&
      !authorExplicitUrls.has(src.url.trim())
    ) {
      continue;
    }
    if (!isVertexRedirectUrl(candidateResolved) || orderedSources.length === 0) {
      registerSource(src.url, src.title, undefined, undefined, true);
    }
  }

  // Final healing and deduplication pass on orderedSources in case body links introduced new candidate URLs
  for (let i = 0; i < orderedSources.length; i++) {
    const entry = orderedSources[i];
    if (isVertexRedirectUrl(entry.resource)) {
      const healed = healRedirectUrl(entry.resource, entry.title, entry.id);
      if (healed && !isVertexRedirectUrl(healed)) {
        sourcesByUrl.delete(entry.resource);
        entry.resource = healed;
        entry.retrieved_at = nowIso;
        const healedLm = lastModifiedMap.get(healed);
        if (healedLm && !entry.last_modified) {
          entry.last_modified = healedLm;
        }
        const healedMime = mimeTypeMap.get(healed) || inferSourceMimeTypeFromUrl(healed);
        if (healedMime && !entry.mime_type) {
          entry.mime_type = healedMime;
        }
      }
    }
  }

  const dedupedSources: OKFSource[] = [];
  const canonicalByResource = new Map<string, OKFSource>();
  for (const entry of orderedSources) {
    const entryBundleKeys = getCanonicalSourceDedupeKeys(entry.resource, entry.id, entry.title);
    const matchingBundleSrc = entryBundleKeys
      .map((k) => existingBundleSourceByDedupeKey.get(k))
      .find(Boolean);
    if (
      matchingBundleSrc?.title &&
      (!entry.title ||
        isBareDomainTitle(entry.title, entry.resource) ||
        isAutoDomainSlugTitle(entry.title) ||
        shouldUpgradeSourceTitle(entry.title, matchingBundleSrc.title, entry.resource))
    ) {
      entry.title = decodeHtmlEntities(matchingBundleSrc.title).trim();
    }
    if (
      matchingBundleSrc?.id &&
      entry.id &&
      entry.id !== matchingBundleSrc.id &&
      !usedIds.has(matchingBundleSrc.id)
    ) {
      const oldId = entry.id;
      entry.id = matchingBundleSrc.id;
      usedIds.add(entry.id);
      sourceIdAliases.set(oldId, entry.id);
      sourcesById.set(entry.id, entry);
      sourcesById.set(oldId, entry);
    }
    const rawEntryTitle = entry.title;
    entry.title = enrichBareDomainSourceTitle(entry.title, entry.resource);
    const resourceKeys = getCanonicalSourceDedupeKeys(entry.resource, entry.id, entry.title);
    const existingCanonical = resourceKeys
      .map((k) => canonicalByResource.get(k))
      .find(Boolean);
    if (existingCanonical && existingCanonical !== entry) {
      const candidateForUpgrade =
        rawEntryTitle && !isBareDomainTitle(rawEntryTitle, entry.resource)
          ? rawEntryTitle
          : entry.title;
      if (shouldUpgradeSourceTitle(existingCanonical.title, candidateForUpgrade, entry.resource)) {
        existingCanonical.title = enrichBareDomainSourceTitle(candidateForUpgrade, entry.resource);
      }
      if (entry.retrieved_at === nowIso || !existingCanonical.retrieved_at) {
        existingCanonical.retrieved_at = entry.retrieved_at || nowIso;
      }
      if (entry.last_modified && !existingCanonical.last_modified) {
        existingCanonical.last_modified = entry.last_modified;
      }
      if (entry.mime_type && !existingCanonical.mime_type) {
        existingCanonical.mime_type = entry.mime_type;
      }
      if (entry.id && existingCanonical.id && entry.id !== existingCanonical.id) {
        sourceIdAliases.set(entry.id, existingCanonical.id);
        bodyText = bodyText.replaceAll(`[^${entry.id}]`, `[^${existingCanonical.id}]`);
        sourcesById.set(entry.id, existingCanonical);
      }
      for (const k of resourceKeys) {
        canonicalByResource.set(k, existingCanonical);
      }
    } else {
      for (const k of resourceKeys) {
        canonicalByResource.set(k, entry);
      }
      for (const k of getSourceUrlKeys(entry.resource, entry.id, entry.title)) {
        sourcesByUrl.set(k, entry);
      }
      dedupedSources.push(entry);
    }
  }
  orderedSources.length = 0;
  orderedSources.push(...dedupedSources);

  // Domain-neutral provenance check: annotate masquerading publisher titles on third-party mirrors (`(via <hostname>)`)
  for (const entry of orderedSources) {
    const prov = inspectSourceDomainProvenance(entry);
    if (prov.domainMismatch && prov.hostname && prov.claimedPublisher) {
      const viaSuffix = `(via ${prov.hostname})`;
      if (entry.title && !entry.title.toLowerCase().includes(prov.hostname.toLowerCase())) {
        entry.title = `${entry.title} ${viaSuffix}`;
        if (entry.id) {
          existingFootnoteDefs.set(entry.id, entry.title);
        }
      }
      console.log(
        `[OKF Source Provenance Notice] Source [^${entry.id}] claims "${prov.claimedPublisher}" in title, but resolved to "${prov.hostname}" (${entry.resource}).`
      );
    }
  }

  // Expand comma/semicolon-separated multi-footnote brackets (`[^id1, ^id2]` or `[^id1,[^id1] 4]`) into separate `[^id1] [^id2]` tags before bare-caret and alias rewriting
  bodyText = bodyText.replace(
    /\[\^([A-Za-z0-9_\-]+)\s*,\s*\[\^([A-Za-z0-9_\-]+)\]\s*([0-9A-Za-z_\-]+)\]/g,
    (_m, id1: string, id2: string, tail: string) => {
      const reconstructed = /^\d+$/.test(tail) ? `${id2.replace(/\d+$/, '')}${tail}` : `${id2}${tail}`;
      return `[^${id1}] [^${reconstructed}]`;
    }
  );
  bodyText = bodyText.replace(
    /\[\^([A-Za-z0-9_\-]+(?:\s*[,;]\s*(?:\[\^|\^)?[A-Za-z0-9_\-]+\]?)+)\]/g,
    (_m, inner: string) =>
      inner
        .split(/\s*[,;]\s*/)
        .map((part) => part.replace(/^\[?\^?/, '').replace(/\]$/, '').trim())
        .filter(Boolean)
        .map((id) => `[^${id}]`)
        .join(' ')
  );

  // Strip redundant carets before `[^id]` (`^[^id]` -> `[^id]`) and convert bare `.^id` typos (`/\.\^([a-z0-9]+(?:-[a-z0-9]+)+)/g`) to `.[^$1]` before alias rewriting
  bodyText = bodyText.replace(/\^+(\[\^[A-Za-z0-9_\-]+\])/g, '$1');
  bodyText = bodyText.replace(/\.\^([a-z0-9]+(?:-[a-z0-9]+)+)/gi, '.[^$1]');
  bodyText = bodyText.replace(
    /([.?!:;]?)(?<!\[)\^([A-Za-z0-9_\-]+)(?!\])/g,
    (fullMatch, punct: string, rawId: string) => {
      const mapped = sourcesById.get(rawId);
      if (!mapped) return fullMatch;
      const canonicalId = mapped.id || rawId;
      return `[^${canonicalId}]${punct || ''}`;
    }
  );

  // Rewrite all duplicate-URL source aliases recorded in registerSource() or deduplication
  for (const [aliasId, rawCanonicalId] of sourceIdAliases.entries()) {
    let canonicalId = rawCanonicalId;
    const seen = new Set<string>([aliasId]);
    while (sourceIdAliases.has(canonicalId) && !seen.has(canonicalId)) {
      seen.add(canonicalId);
      canonicalId = sourceIdAliases.get(canonicalId)!;
    }
    bodyText = bodyText.replaceAll(`[^${aliasId}]`, `[^${canonicalId}]`);
    existingFootnoteDefs.delete(aliasId);
    const canonicalEntry = sourcesById.get(canonicalId);
    if (canonicalEntry) {
      sourcesById.set(aliasId, canonicalEntry);
    }
  }

  // Resolve or strip any orphan `[^id]` citations in bodyText that do not exist in orderedSources
  const canonicalSourceById = new Map<string, OKFSource>();
  for (const s of orderedSources) {
    if (s.id) canonicalSourceById.set(s.id, s);
  }
  const rawCitedFnIds = Array.from(
    new Set(Array.from(bodyText.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)).map((m) => m[1]))
  );
  for (const fnId of rawCitedFnIds) {
    if (!canonicalSourceById.has(fnId)) {
      const matched = matchOrphanFootnoteToSource(
        fnId,
        existingFootnoteDefs.get(fnId),
        orderedSources
      );
      if (matched && matched.id) {
        bodyText = bodyText.replaceAll(`[^${fnId}]`, `[^${matched.id}]`);
      } else {
        bodyText = removeSpecificFootnotePreservingBoundary(bodyText, fnId);
      }
      existingFootnoteDefs.delete(fnId);
    }
  }

  // Normalize trailing sentence & clause punctuation (`word.[^id]` -> `word[^id].`, `word:[^id]` -> `word[^id]:`, and `[^a].[^b]` -> `[^a] [^b].`)
  bodyText = withProtectedMarkdownFences(bodyText, (stashedBody) => {
    let b = sanitizeDominantScriptBpeOutliers(stashedBody);
    let prevB = '';
    while (prevB !== b) {
      prevB = b;
      b = b.replace(
        /((?:\[\^[A-Za-z0-9_\-]+\][ \t]*)+)([.?!:;]+)((?:[ \t]*\[\^[A-Za-z0-9_\-]+\])+)/g,
        (fullMatch, leftFns: string, punctCluster: string, rightFns: string, offset: number, str: string) => {
          if (
            punctCluster === ':' &&
            /^\[\^[A-Za-z0-9_\-]+\]$/.test(leftFns.trim()) &&
            /(?:^|\r?\n)[\t ]*$/.test(str.slice(0, offset))
          ) {
            return fullMatch;
          }
          const finalPunct = punctCluster[punctCluster.length - 1];
          return `${leftFns.trimEnd()} ${rightFns.trimStart()}${finalPunct}`;
        }
      );
    }
    b = b.replace(
      /([^\s.?!:;])([.?!:;])((?:[ \t]*\[\^[A-Za-z0-9_\-]+\])+)([.?!:;]+)?/g,
      (
        fullMatch,
        before: string,
        punct: string,
        fns: string,
        trailingPunct: string | undefined,
        offset: number,
        str: string
      ) => {
        if (
          punct === ':' &&
          before === ']' &&
          /(?:^|\r?\n)[\t ]*\[\^[A-Za-z0-9_\-]+\]$/.test(str.slice(0, offset + 1))
        ) {
          return fullMatch;
        }
        const finalPunct = trailingPunct ? trailingPunct[trailingPunct.length - 1] : punct;
        return `${before}${fns.trimStart()}${finalPunct}`;
      }
    );
    b = b.replace(
      /([\p{L}\p{N}_\-]+)(\[\^[A-Za-z0-9_\-]+\](?:[ \t]*\[\^[A-Za-z0-9_\-]+\])*)((?:\/[\p{L}\p{N}_\-]+)+)/gu,
      '$1$3$2'
    );
    b = b.replace(/(?:\[\^[A-Za-z0-9_\-]+\][ \t]*){2,}/g, (cluster) => {
      const trailingSpace = /[ \t]+$/.exec(cluster)?.[0] || '';
      const seenFn = new Set<string>();
      const uniqueRefs: string[] = [];
      for (const m of cluster.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
        if (!seenFn.has(m[1])) {
          seenFn.add(m[1]);
          uniqueRefs.push(`[^${m[1]}]`);
        }
      }
      return uniqueRefs.join(' ') + trailingSpace;
    });
    b = b.replace(
      /[ \t]+(\[\^[A-Za-z0-9_\-]+\])/g,
      (_m, fn: string, offset: number, str: string) =>
        /\][ \t]*$/.test(str.slice(0, offset)) ? ` ${fn}` : fn
    );
    b = b.replace(/[ \t]+([.,;!?])/g, '$1');
    b = b.replace(/(\[\^[A-Za-z0-9_\-]+\])(?=[\p{L}\p{N}])/gu, '$1 ');
    // Strip internal multi-dot Google Search grounding chunk index brackets (`[2.3.1, 2.3.2]` or truncated EOF `[2.3.1, 2.3.2, 2.`)
    b = b.replace(/[ \t]*\[\d+\.\d+\.\d+(?:,\s*\d+(?:\.\d+)*)*\.?(?:\]|[ \t]*(?=\r?\n|$))/g, '');
    return b;
  });

  // 7. Append OKF v0.3 footnote definitions (`[^id]: Title`) at the bottom of the body (SPEC.md §5.1)
  // Only emit definitions for footnote IDs actually cited (`[^id]`) in the body (`citedFootnoteIds`).
  const citedFootnoteIds = Array.from(
    new Set(Array.from(bodyText.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)).map((m) => m[1]))
  );
  const citedFootnoteIdSet = new Set(citedFootnoteIds);

  const footnoteLines: string[] = [];
  for (const fnId of citedFootnoteIds) {
    const src = canonicalSourceById.get(fnId) || sourcesById.get(fnId);
    const label = src?.title || existingFootnoteDefs.get(fnId) || src?.resource || fnId;
    footnoteLines.push(`[^${fnId}]: ${label}`);
  }

  bodyText = stripTrailingEmptyCitationSection(bodyText);
  if (footnoteLines.length > 0) {
    bodyText = `${bodyText}\n\n${footnoteLines.join('\n')}\n`;
  } else {
    bodyText = `${bodyText}\n`;
  }

  // 8. Build complete OKF v0.3 Frontmatter (SPEC.md §4.1 & §5)
  const fm: OKFFrontmatter = { ...parsedDoc.frontmatter };
  if ('okf_version' in fm) {
    delete fm.okf_version;
  }
  if (!fm.type || !String(fm.type).trim()) {
    fm.type = options?.type || 'Research Concept';
  }

  if (!fm.title || !String(fm.title).trim()) {
    const headingMatch = bodyText.match(/^#\s+(.+)$/m);
    fm.title =
      headingMatch?.[1]?.replace(/[*_`]/g, '').trim() ||
      options?.topic ||
      'Grounded Research Concept';
  }

  if (!fm.description || !String(fm.description).trim()) {
    const firstPara = bodyText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(
        (l) =>
          l.length > 25 &&
          !l.startsWith('#') &&
          !l.startsWith('[^') &&
          !l.startsWith('|') &&
          !l.startsWith('```')
      );
    const cleanSummary = firstPara
      ? firstPara
          .replace(/\[\^[A-Za-z0-9_\-]+\]/g, '')
          .replace(/^[\*\-\d.]+\s+/, '')
          .replace(/\*\*/g, '')
          .split(/(?<=[.!?])\s+/)[0]
          .slice(0, 200)
          .trim()
      : `Grounded research synthesis on ${fm.title}.`;
    fm.description = cleanSummary || `Grounded research synthesis on ${fm.title}.`;
  }

  const normalizedExistingTags = normalizeOkfTags(fm.tags);
  if (normalizedExistingTags.length > 0) {
    fm.tags = normalizedExistingTags;
  } else if (options?.tags && options.tags.length > 0) {
    fm.tags = options.tags;
  } else {
    const topicWords = transliterateNordicAscii(
      String(options?.topic || fm.title || 'research')
    )
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'that', 'this'].includes(w))
      .slice(0, 5);
    fm.tags = topicWords.length > 0 ? Array.from(new Set(topicWords)) : ['research', 'icm'];
  }

  if (!fm.status) {
    fm.status = options?.status || 'draft';
  }

  const existingGen =
    fm.generated && typeof fm.generated === 'object' ? fm.generated : ({} as OKFActorEvent);
  const rawGenAt = String(existingGen.at || nowIso).trim();
  const finalGenAt = parseValidIsoTimestamp(rawGenAt) || nowIso;
  const rawGenBy = String(
    existingGen.by ||
      options?.generatedBy ||
      `icm-stage1/${options?.model || DEFAULT_GEMINI_DEEP_MODEL}`
  ).trim();
  fm.generated = {
    by: /[/:]/.test(rawGenBy)
      ? normalizeOkfActor(rawGenBy, 'icm-stage1')
      : `icm-stage1/${rawGenBy.replace(/\s+/g, '-') || DEFAULT_GEMINI_DEEP_MODEL}`,
    at: finalGenAt,
  };

  if (!fm.stale_after) {
    if (options?.staleAfter) {
      fm.stale_after = options.staleAfter;
    } else {
      const days = options?.staleAfterDays ?? 30;
      const baseMs = Date.parse(fm.generated.at || nowIso) || Date.now();
      const staleDate = new Date(baseMs + days * 24 * 60 * 60 * 1000);
      fm.stale_after = staleDate.toISOString().replace(/\.\d{3}Z$/, 'Z');
    }
  }
  if (typeof fm.stale_after === 'string') {
    fm.stale_after = normalizeIsoTimestamp(fm.stale_after);
  }

  const finalSources =
    citedFootnoteIdSet.size > 0
      ? orderedSources.filter((s) => s.id && citedFootnoteIdSet.has(s.id))
      : orderedSources;

  for (const s of finalSources) {
    s.retrieved_at = parseValidIsoTimestamp(s.retrieved_at) || finalGenAt;
    const validLm = parseValidIsoTimestamp(s.last_modified);
    if (validLm) {
      s.last_modified = validLm;
    } else {
      delete s.last_modified;
    }
    const validMime =
      normalizeHttpMimeType(s.mime_type) || inferSourceMimeTypeFromUrl(s.resource);
    if (validMime) {
      s.mime_type = validMime;
    } else if ('mime_type' in s) {
      delete s.mime_type;
    }
    const deadSt = s.resource ? deadHttpStatusMap.get(s.resource) : undefined;
    if (deadSt === 404 || deadSt === 410) {
      s['x-okstudio-http-status'] = deadSt;
    }
    if (s.resource && cspBlockedUrls.has(s.resource)) {
      s['x-okstudio-inline-pdf-blocked'] = true;
    }
  }
  fm.sources = finalSources;
  if (options?.onCspBlockedPdf && cspBlockedUrls.size > 0) {
    for (const s of finalSources) {
      if (s.id && s.resource && cspBlockedUrls.has(s.resource)) {
        options.onCspBlockedPdf({ id: s.id, resource: s.resource, title: s.title });
      }
    }
  }
  if (options?.onDeadLink && deadHttpStatusMap.size > 0) {
    for (const s of finalSources) {
      const deadSt = s.resource ? deadHttpStatusMap.get(s.resource) : undefined;
      if (s.id && s.resource && (deadSt === 404 || deadSt === 410)) {
        options.onDeadLink({
          id: s.id,
          resource: s.resource,
          httpStatus: deadSt,
          title: s.title,
        });
      }
    }
  }

  return serializeOkfDocument({
    frontmatter: fm,
    body: bodyText,
  });
}

export interface ApplyIntermissionAdjudicationsOptions {
  resolveMap?: Record<string, string>;
  deferIds?: string[];
  noteMap?: Record<string, string>;
  actor?: string;
  nowIso?: string;
}

const ADJUDICATION_COMPOUND_GAP_SRC =
  '(?:kunnskaps|verifiserings?|verifikasjons?|informasjons|dokumentasjons|data|kilde|evidens|fakta)hull\\b|\\bhull\\b';
const ADJUDICATION_UNCONFIRMED_OPEN_SOURCES_SRC =
  'ikke\\s+(?:[\\p{L}\\-]+\\s+){0,2}(?:bekreft\\w*|verifiser\\w*|tilgjengelig\\w*)\\s+(?:fra|i)\\s+[aå]pne\\s+kilder|ikke\\s+offentlig\\s+tilgjengelig\\w*|not\\s+(?:[\\p{L}\\-]+\\s+){0,2}(?:confirm\\w*|verifi\\w*|available)\\s+(?:from|in)\\s+(?:open|public)\\s+sources|not\\s+publicly\\s+(?:available|accessible)';
const ADJUDICATION_LOCAL_GAP_HEADING_SRC =
  'lokale\\s+[\\p{L}\\-]*(?:avklaring|verifisering|verifikasjon|punkt|hull)';
const ADJUDICATION_OPEN_ITEMS_HEADING_SRC =
  '[aå]pne\\s+(?:[\\p{L}\\-/,]+\\s+){0,4}[\\p{L}\\-]*(?:punkt|avklaring|sp[oø]rsm[aå]l|hull|mangl|forhold|krav)|open\\s+(?:[\\p{L}\\-/,]+\\s+){0,4}[\\p{L}\\-]*(?:point|item|question|gap|issue|verif|check)|offene\\s+(?:[\\p{L}\\-/,]+\\s+){0,4}[\\p{L}\\-]*(?:punkt|frag|l[uü]cke|kl[aä]rung)';

const ADJUDICATION_SECTION_HEADING_RE = new RegExp(
  `intermission|cli:verify|discrepanc|conflict|konflikt|avvik|uavklart|${ADJUDICATION_COMPOUND_GAP_SRC}|mangl|mangel|lakun|lacun|l[uü]cke|${ADJUDICATION_OPEN_ITEMS_HEADING_SRC}|evidence\\s+gap|knowledge\\s+gap|unconfirmed|unverifi|ikke[\\s-]+verifiser|verifiserings?\\w*punkt|verifikasjons?\\w*punkt|${ADJUDICATION_UNCONFIRMED_OPEN_SOURCES_SRC}|${ADJUDICATION_LOCAL_GAP_HEADING_SRC}|widerspr|abweichung|contradiction|[eé]cart|discrepanz`,
  'iu'
);

const ADJUDICATION_CONFLICT_HEADING_RE =
  /discrepanc|conflict|konflikt|avvik|motstrid|widerspr|abweichung|contradiction|[eé]cart|discrepanz/iu;
const ADJUDICATION_CONFLICT_CUE_RE =
  /\b(?:motstrid\w*|motsetning\w*|konflikt\w*|kildeavvik\w*|uoverensstemmels\w*|discrepanc\w*|conflict\w*|contradict\w*|inconsisten\w*|widerspr\w*|abweichung\w*)\b/iu;
const ADJUDICATION_OPENGAP_ONLY_HEADING_RE = new RegExp(
  `${ADJUDICATION_COMPOUND_GAP_SRC}|mangl|mangel|lakun|lacun|l[uü]cke|${ADJUDICATION_OPEN_ITEMS_HEADING_SRC}|evidence\\s+gap|knowledge\\s+gap|unconfirmed|unverifi|ikke[\\s-]+verifiser|verifiserings?\\w*punkt|verifikasjons?\\w*punkt|${ADJUDICATION_UNCONFIRMED_OPEN_SOURCES_SRC}|${ADJUDICATION_LOCAL_GAP_HEADING_SRC}`,
  'iu'
);

const ADJUDICATION_VS_UNAMBIGUOUS_RE = /\b(?:vs\.(?!\w)|vs\b|versus\b|kontra\b)/iu;
const ADJUDICATION_VS_SEP_SRC =
  '\\b(?:vs\\.(?!\\w)|vs\\b|versus\\b|kontra\\b|mot\\b|oder\\b|ou\\b|contre\\b)';
const ADJUDICATION_VS_WORD_RE = new RegExp(ADJUDICATION_VS_SEP_SRC, 'iu');

function normalizeExistingAdjudicationItem(raw: any): OkfAdjudicationItem | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = String(raw.id || '').trim();
  if (!id) return null;
  const rawKind = String(raw.kind || '').trim();
  const kind: OkfAdjudicationItem['kind'] =
    rawKind === 'source-switch' || rawKind === 'select-value' || rawKind === 'open-gap'
      ? rawKind
      : 'open-gap';
  const rawStatus = String(raw.status || '').trim();
  const status: OkfAdjudicationItem['status'] =
    rawStatus === 'resolved' || rawStatus === 'check-later' || rawStatus === 'open'
      ? rawStatus
      : 'open';
  const num =
    typeof raw.number === 'number' && Number.isFinite(raw.number)
      ? raw.number
      : typeof raw.number === 'string' && /^\d+$/.test(raw.number.trim())
        ? parseInt(raw.number.trim(), 10)
        : undefined;

  let options: OkfAdjudicationOption[] | undefined;
  if (Array.isArray(raw.options)) {
    options = raw.options
      .filter((o: any) => o && typeof o === 'object' && !Array.isArray(o))
      .map((o: any): OkfAdjudicationOption => {
        const opt: OkfAdjudicationOption = {
          label: String(o.label ?? o.value ?? '').trim(),
          value: String(o.value ?? o.label ?? '').trim(),
        };
        if (Array.isArray(o.sourceIds) && o.sourceIds.length > 0) {
          opt.sourceIds = o.sourceIds.map((s: any) => String(s || '').trim()).filter(Boolean);
        }
        if (
          o.replaceSource &&
          typeof o.replaceSource === 'object' &&
          !Array.isArray(o.replaceSource) &&
          o.replaceSource.oldId &&
          o.replaceSource.newTarget
        ) {
          opt.replaceSource = {
            oldId: String(o.replaceSource.oldId).trim(),
            newTarget: String(o.replaceSource.newTarget).trim(),
          };
        }
        return opt;
      })
      .filter((o: OkfAdjudicationOption) => o.label !== '' || o.value !== '');
  }

  const item: OkfAdjudicationItem = {
    id,
    ...(num !== undefined ? { number: num } : {}),
    kind,
    title: String(raw.title || id).trim(),
    ...(raw.summary !== undefined && raw.summary !== null && String(raw.summary).trim() !== ''
      ? { summary: String(raw.summary).trim() }
      : {}),
    ...(options !== undefined ? { options } : {}),
    status,
    ...(raw.selected !== undefined && raw.selected !== null && String(raw.selected) !== ''
      ? { selected: String(raw.selected) }
      : {}),
    ...(raw.note !== undefined && raw.note !== null && String(raw.note) !== ''
      ? { note: String(raw.note) }
      : {}),
    ...(raw.decided_by ? { decided_by: String(raw.decided_by).trim() } : {}),
    ...(raw.decided_at ? { decided_at: String(raw.decided_at).trim() } : {}),
  };
  return item;
}

function normalizeOptionCompareText(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[–—−]/g, '-')
    .replace(/(\d)\s*-\s*(\d)/g, '$1-$2')
    .replace(/[`*_"'«»“”„]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSelectValueCandidates(rawText: string, subClauses: string[] = []): string[] {
  const text = String(rawText || '').trim();
  if (!text) return [];
  const hasExplicitVs = ADJUDICATION_VS_WORD_RE.test(text);

  if (hasExplicitVs) {
    // 1. Backticked alternatives (`Opt A` vs. `Opt B` [vs. `Opt C`])
    const tickChainRe = new RegExp(
      `\`([^\`\\r\\n]+)\`(?:\\s*(?:,|\\/|${ADJUDICATION_VS_SEP_SRC})\\s*\`([^\`\\r\\n]+)\`)+`,
      'giu'
    );
    for (const m of text.matchAll(tickChainRe)) {
      const chain = m[0];
      if (!ADJUDICATION_VS_WORD_RE.test(chain)) continue;
      const vals = Array.from(chain.matchAll(/`([^`\r\n]+)`/g))
        .map((x) => x[1].trim())
        .filter(Boolean);
      const deduped = Array.from(new Set(vals));
      if (deduped.length >= 2) return deduped;
    }

    // 2. Quoted alternatives ("Opt A" vs. "Opt B", «Opt A» vs. «Opt B», etc.)
    const quotedTokenSrc = `(?:"([^"\\r\\n]+)"|'([^'\\r\\n]+)'|«([^»\\r\\n]+)»|“([^”\\r\\n]+)”|„([^“”\\r\\n]+)[“”])`;
    const quotedChainRe = new RegExp(
      `${quotedTokenSrc}(?:\\s*(?:,|\\/|${ADJUDICATION_VS_SEP_SRC})\\s*${quotedTokenSrc})+`,
      'giu'
    );
    const singleQuotedRe = new RegExp(quotedTokenSrc, 'gu');
    for (const m of text.matchAll(quotedChainRe)) {
      const chain = m[0];
      if (!ADJUDICATION_VS_WORD_RE.test(chain)) continue;
      const vals: string[] = [];
      for (const qm of chain.matchAll(singleQuotedRe)) {
        const val = (qm[1] ?? qm[2] ?? qm[3] ?? qm[4] ?? qm[5] ?? '').trim();
        if (val) vals.push(val);
      }
      const deduped = Array.from(new Set(vals));
      if (deduped.length >= 2) return deduped;
    }

    // 3. Unquoted parenthetical alternatives: `(Opt A vs. Opt B [vs. Opt C])`
    const parenSplitRe = new RegExp(`\\s+${ADJUDICATION_VS_SEP_SRC}\\s+`, 'iu');
    const isShortLowerModifier = (s: string): boolean =>
      s.length <= 4 && !/\s/.test(s) && !/[\d\p{Lu}/\-]/u.test(s);
    for (const pm of text.matchAll(/\(([^()\r\n]+)\)/g)) {
      const inner = pm[1].trim();
      if (!ADJUDICATION_VS_WORD_RE.test(inner)) continue;
      const isUnambiguousVs = ADJUDICATION_VS_UNAMBIGUOUS_RE.test(inner);
      const rawParts = inner.split(parenSplitRe);
      const partMeta = rawParts
        .map((rawPart) => {
          const trimmedRaw = rawPart
            .replace(/^\[\^[A-Za-z0-9_\-]+\]|\[\^[A-Za-z0-9_\-]+\]$/g, '')
            .trim();
          const wasDelimited = /[`"«»“”„']/.test(trimmedRaw);
          const clean = trimmedRaw
            .replace(/`/g, '')
            .replace(/^[*_"'«»“”„\s]+|[*_"'«»“”„\s]+$/g, '')
            .trim();
          return {
            clean,
            wasDelimited,
            hasConcreteToken: /[\d\p{Lu}]/u.test(clean),
          };
        })
        .filter((entry) => entry.clean.length > 0);
      const parts = partMeta.map((entry) => entry.clean);
      if (parts.length >= 2 && parts.every((p) => p.length <= 60)) {
        // Guard polysemous prepositions/conjunctions (`mot`, `contre`, `oder`, `ou`) against asymmetric
        // directional modifier phrases like `(<short-particle> <prep> <long measurement phrase>)`.
        if (
          !isUnambiguousVs &&
          parts.length === 2 &&
          ((isShortLowerModifier(parts[0]) && /\s/.test(parts[1]) && parts[1].length >= 10) ||
            (isShortLowerModifier(parts[1]) && /\s/.test(parts[0]) && parts[0].length >= 10))
        ) {
          continue;
        }
        // Guard `(<quoted/concrete value> vs. <unquoted lowercase gap placeholder>)` such as
        // `(reported capacity vs. actual enrollment)` where one side is an unquoted, uncited lowercase
        // meta-descriptor of an unmeasured local quantity rather than a concrete competing source value.
        const hasDelimitedOrConcrete = partMeta.some((e) => e.wasDelimited || e.hasConcreteToken);
        const hasUndelimitedLowerDescriptor = partMeta.some(
          (e) => !e.wasDelimited && !e.hasConcreteToken
        );
        if (hasDelimitedOrConcrete && hasUndelimitedLowerDescriptor) {
          if (partMeta.some((e) => e.wasDelimited)) {
            continue;
          }
          const attached =
            subClauses.length > 0 ? attachCitationsToSelectOptions(parts, subClauses) : [];
          const sigs = attached.map((o) =>
            o.sourceIds && o.sourceIds.length > 0 ? o.sourceIds.join(',') : ''
          );
          const allDistinctlyCited =
            sigs.length === parts.length &&
            sigs.every(Boolean) &&
            new Set(sigs).size === parts.length;
          if (!allDistinctlyCited) {
            continue;
          }
        }
        const deduped = Array.from(new Set(parts));
        if (deduped.length >= 2) return deduped;
      }
    }
  }

  // 4. Language-neutral citation-topology contrast: 2–4 backticked values in a conflict item where
  // `attachCitationsToSelectOptions` anchors each candidate to a distinct `[^source-id]` set.
  if (subClauses.length > 0) {
    const tickTokens = Array.from(text.matchAll(/`([^`\r\n]{1,50})`/g))
      .map((m) => m[1].trim())
      .filter(
        (t) =>
          t.length > 0 &&
          !t.includes('@') &&
          !/^\/|https?:\/\//i.test(t) &&
          !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(t) &&
          !/^[a-z0-9]+-[a-z0-9-]+$/i.test(t)
      );
    const dedupedTicks: string[] = [];
    const seenNorm = new Set<string>();
    for (const tok of tickTokens) {
      const norm = normalizeOptionCompareText(tok);
      if (norm && !seenNorm.has(norm)) {
        seenNorm.add(norm);
        dedupedTicks.push(tok);
      }
    }
    if (dedupedTicks.length >= 2 && dedupedTicks.length <= 4) {
      const attached = attachCitationsToSelectOptions(dedupedTicks, subClauses);
      const sigs = attached.map((o) => (o.sourceIds && o.sourceIds.length > 0 ? o.sourceIds.join(',') : ''));
      if (sigs.every(Boolean) && new Set(sigs).size === attached.length) {
        return dedupedTicks;
      }
    }
  }

  return [];
}

function hasParentheticalPlaceholderVsGap(rawTitle: string, subClauses: string[] = []): boolean {
  const text = String(rawTitle || '').trim();
  if (!text || !ADJUDICATION_VS_WORD_RE.test(text)) return false;
  const parenSplitRe = new RegExp(`\\s+${ADJUDICATION_VS_SEP_SRC}\\s+`, 'iu');
  for (const pm of text.matchAll(/\(([^()\r\n]+)\)/g)) {
    const inner = pm[1].trim();
    if (!ADJUDICATION_VS_WORD_RE.test(inner)) continue;
    const partMeta = inner
      .split(parenSplitRe)
      .map((rawPart) => {
        const trimmedRaw = rawPart
          .replace(/^\[\^[A-Za-z0-9_\-]+\]|\[\^[A-Za-z0-9_\-]+\]$/g, '')
          .trim();
        const wasDelimited = /[`"«»“”„']/.test(trimmedRaw);
        const clean = trimmedRaw
          .replace(/`/g, '')
          .replace(/^[*_"'«»“”„\s]+|[*_"'«»“”„\s]+$/g, '')
          .trim();
        return {
          clean,
          wasDelimited,
          hasConcreteToken: /[\d\p{Lu}]/u.test(clean),
        };
      })
      .filter((e) => e.clean.length > 0);
    if (partMeta.length < 2) continue;
    const hasDelimitedOrConcrete = partMeta.some((e) => e.wasDelimited || e.hasConcreteToken);
    const hasUndelimitedLower = partMeta.some((e) => !e.wasDelimited && !e.hasConcreteToken);
    if (!hasDelimitedOrConcrete || !hasUndelimitedLower) continue;
    if (partMeta.some((e) => e.wasDelimited)) return true;
    const parts = partMeta.map((e) => e.clean);
    const attached = subClauses.length > 0 ? attachCitationsToSelectOptions(parts, subClauses) : [];
    const sigs = attached.map((o) =>
      o.sourceIds && o.sourceIds.length > 0 ? o.sourceIds.join(',') : ''
    );
    const allDistinctlyCited =
      sigs.length === parts.length && sigs.every(Boolean) && new Set(sigs).size === parts.length;
    if (!allDistinctlyCited) return true;
  }
  return false;
}

function containsNormalizedOptionToken(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const leadGuard = /^[\p{L}\p{N}]/u.test(needle) ? '(?<![\\p{L}\\p{N}:-])' : '';
  const tailGuard = /[\p{L}\p{N}]$/u.test(needle) ? '(?![\\p{L}\\p{N}:-])' : '';
  return new RegExp(`${leadGuard}${escaped}${tailGuard}`, 'u').test(haystack);
}

function attachCitationsToSelectOptions(
  optionStrings: string[],
  subBullets: string[]
): OkfAdjudicationOption[] {
  const normOpts = optionStrings.map((opt) => normalizeOptionCompareText(opt));
  const rangeEndpoints = normOpts.map((no): [string, string] | null => {
    if (!no || /^\d{4}-\d{2}-\d{2}$/.test(no)) return null;
    const rm = no.match(/^(\d[\d:.,]*)-(\d[\d:.,]*)(?:\s+\S.*)?$/u);
    return rm ? [rm[1], rm[2]] : null;
  });
  const perOptionIds: Array<Set<string>> = optionStrings.map(() => new Set<string>());

  const extractOrderedFnIds = (str: string): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const m of str.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        out.push(m[1]);
      }
    }
    return out;
  };

  const bulletMatchedOptIndices: number[][] = [];
  const citedSubBullets: Array<{ bullet: string; matchedOptIndices: number[] }> = [];

  for (const bullet of subBullets) {
    // Split each sub-bullet into citation-anchored segments (`...text...[^id1] [^id2]`)
    const segRe = /([\s\S]*?)((?:\[\^[A-Za-z0-9_\-]+\][ \t]*)+)/g;
    const segments: Array<{ normSeg: string; fnIds: string[] }> = [];
    for (const sm of bullet.matchAll(segRe)) {
      const segText = sm[1] || '';
      const fnIds = extractOrderedFnIds(sm[2] || '');
      if (fnIds.length > 0) {
        segments.push({ normSeg: normalizeOptionCompareText(segText), fnIds });
      }
    }

    const matchedInBullet = new Set<number>();
    for (const seg of segments) {
      const segMatches: number[] = [];
      normOpts.forEach((no, idx) => {
        if (no && containsNormalizedOptionToken(seg.normSeg, no)) {
          segMatches.push(idx);
          matchedInBullet.add(idx);
        }
      });
      // Split-endpoint composite range match (e.g. option `07:00–16:30` matched against
      // `opens at 07:00 and closes at 16:30[^src-a]` when no competing range option matches both endpoints)
      if (segMatches.length === 0) {
        const rangeCandidateIndices: number[] = [];
        rangeEndpoints.forEach((ep, idx) => {
          if (
            ep &&
            containsNormalizedOptionToken(seg.normSeg, ep[0]) &&
            containsNormalizedOptionToken(seg.normSeg, ep[1])
          ) {
            rangeCandidateIndices.push(idx);
          }
        });
        if (rangeCandidateIndices.length === 1) {
          const soleRangeIdx = rangeCandidateIndices[0];
          segMatches.push(soleRangeIdx);
          matchedInBullet.add(soleRangeIdx);
        }
      }
      if (segMatches.length > 0) {
        for (const idx of segMatches) {
          for (const fnId of seg.fnIds) perOptionIds[idx].add(fnId);
        }
      } else if (matchedInBullet.size === 1) {
        // Continuation citation in the same bullet when earlier clause named a single option
        const soleIdx = Array.from(matchedInBullet)[0];
        for (const fnId of seg.fnIds) perOptionIds[soleIdx].add(fnId);
      }
    }
    const matchedArr = Array.from(matchedInBullet);
    bulletMatchedOptIndices.push(matchedArr);
    if (segments.length > 0) {
      citedSubBullets.push({ bullet, matchedOptIndices: matchedArr });
    }
  }

  // Positional fallback when N options correspond to N sub-bullets (or N cited sub-bullets followed by an
  // uncited action/clarification note) and one sub-bullet paraphrased or spelled a number in words
  if (subBullets.length === optionStrings.length) {
    for (let i = 0; i < optionStrings.length; i++) {
      if (perOptionIds[i].size === 0 && bulletMatchedOptIndices[i].length === 0) {
        for (const fnId of extractOrderedFnIds(subBullets[i])) {
          perOptionIds[i].add(fnId);
        }
      }
    }
  } else if (citedSubBullets.length === optionStrings.length) {
    for (let i = 0; i < optionStrings.length; i++) {
      if (perOptionIds[i].size === 0 && citedSubBullets[i].matchedOptIndices.length === 0) {
        for (const fnId of extractOrderedFnIds(citedSubBullets[i].bullet)) {
          perOptionIds[i].add(fnId);
        }
      }
    }
  }

  return optionStrings.map((optStr, idx) => {
    const ids = Array.from(perOptionIds[idx]);
    return {
      label: optStr,
      value: optStr,
      ...(ids.length > 0 ? { sourceIds: ids } : {}),
    };
  });
}

function extractCitedClauseLeadOptions(clauses: string[]): OkfAdjudicationOption[] {
  const extractFnIds = (str: string): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const m of str.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        out.push(m[1]);
      }
    }
    return out;
  };

  const citedClauses = clauses
    .map((c) => ({ raw: c, fnIds: extractFnIds(c) }))
    .filter((entry) => entry.fnIds.length > 0 && !ADJUDICATION_VS_UNAMBIGUOUS_RE.test(entry.raw));

  if (citedClauses.length < 2 || citedClauses.length > 4) return [];
  const sigs = citedClauses.map((entry) => entry.fnIds.join(','));
  if (new Set(sigs).size !== citedClauses.length) return [];

  const extractedValues: string[] = [];
  const seenNormVals = new Set<string>();

  const MISSING_VALUE_CLAUSE_RE =
    /\b(?:fremg[aå]r\s+ikke|ikke\s+oppgitt|ikke\s+tilgjengelig|ikke\s+bekreft\w*|ukjent|mangler|not\s+(?:stated|listed|available|specified|confirmed)|unknown)\b/iu;
  const isRejectedClauseCandidate = (v: string): boolean =>
    !v ||
    v.includes('@') ||
    /^\/|https?:\/\//i.test(v) ||
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(v) ||
    /^[a-z0-9]+-[a-z0-9-]+$/i.test(v) ||
    /^\d{4}-\d{2}-\d{2}$/.test(v);

  for (const entry of citedClauses) {
    const rawWithoutRefs = entry.raw
      .replace(/\[\^[A-Za-z0-9_\-]+\]/g, ' ')
      .replace(/^\*\*[^*\r\n]{1,50}:\*\*\s*/, '')
      .trim();
    if (MISSING_VALUE_CLAUSE_RE.test(rawWithoutRefs)) {
      return [];
    }
    const clean = rawWithoutRefs
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    let candidate = '';
    const leadTick = clean.match(/^`([^`\r\n]{1,45})`/);
    if (leadTick) {
      candidate = leadTick[1].trim();
    }
    if (!candidate) {
      const leadQuote = clean.match(
        /^(?:"([^"\r\n]{1,45})"|'([^'\r\n]{1,45})'|«([^»\r\n]{1,45})»|“([^”\r\n]{1,45})”|„([^“”\r\n]{1,45})[“”])/u
      );
      if (leadQuote) {
        candidate = (
          leadQuote[1] ??
          leadQuote[2] ??
          leadQuote[3] ??
          leadQuote[4] ??
          leadQuote[5] ??
          ''
        ).trim();
      }
    }
    if (!candidate) {
      const leadNumeric = clean.match(
        /^((?:[~≈±<>≤≥]\s*)?\d[\d.,/–—:\-]*(?:\s*(?:%|°[CF]?|[\p{L}]{1,18}(?:\s+[\p{L}]{1,18}){0,1}))?)(?=$|[\s,;:().[\]])/u
      );
      if (leadNumeric) {
        candidate = leadNumeric[1].trim();
      }
    }
    // Interior highlighted value span when the cited sub-bullet begins with source-attribution prose
    // (e.g. `Facility service portal lists operating hours **07:00–16:30**[^facility-portal].`):
    // accept only when the clause highlights a single unambiguous non-parenthetical numeric/code value.
    if (!candidate) {
      const interiorSpanRe =
        /\*\*([^*\r\n]{1,45})\*\*|`([^`\r\n]{1,45})`|"([^"\r\n]{1,45})"|«([^»\r\n]{1,45})»|“([^”\r\n]{1,45})”|„([^“”\r\n]{1,45})[“”]/gu;
      const qualifyingSpans: string[] = [];
      for (const sm of rawWithoutRefs.matchAll(interiorSpanRe)) {
        const spanVal = (sm[1] ?? sm[2] ?? sm[3] ?? sm[4] ?? sm[5] ?? sm[6] ?? '')
          .replace(/\s+/g, ' ')
          .trim();
        if (!spanVal || spanVal.endsWith(':') || isRejectedClauseCandidate(spanVal)) continue;
        if (!/\d/.test(spanVal)) continue;
        const matchIdx = sm.index ?? 0;
        let parenDepth = 0;
        for (let k = 0; k < matchIdx; k++) {
          if (rawWithoutRefs[k] === '(') parenDepth++;
          else if (rawWithoutRefs[k] === ')' && parenDepth > 0) parenDepth--;
        }
        if (parenDepth > 0) continue;
        qualifyingSpans.push(spanVal);
      }
      const uniqueNormSpans = new Set(qualifyingSpans.map((s) => normalizeOptionCompareText(s)).filter(Boolean));
      if (uniqueNormSpans.size === 1 && qualifyingSpans.length >= 1) {
        candidate = qualifyingSpans[0];
      }
    }

    if (isRejectedClauseCandidate(candidate)) {
      return [];
    }
    const norm = normalizeOptionCompareText(candidate);
    if (!norm || seenNormVals.has(norm)) {
      return [];
    }
    seenNormVals.add(norm);
    extractedValues.push(candidate);
  }

  return citedClauses.map((entry, idx) => ({
    label: extractedValues[idx],
    value: extractedValues[idx],
    sourceIds: entry.fnIds,
  }));
}

function pickPrimaryCellValueSpan(cleanCell: string): string {
  const isRejectedValueToken = (v: string): boolean =>
    !v ||
    v.includes('@') ||
    /^\/|https?:\/\//i.test(v) ||
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(v) ||
    /^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$/i.test(v) ||
    /^\d{4}-\d{2}-\d{2}$/.test(v);

  // 1. Cell-leading value token at offset 0 (`leadTick`, `leadQuote`, or `leadNumeric`) takes precedence
  // over secondary attributes mentioned later in the same cell (e.g., `79 active units (ages 1–5) and \`5.5 m²\``).
  const leadTick = cleanCell.match(/^`([^`\r\n]{1,60})`/);
  if (leadTick && !isRejectedValueToken(leadTick[1].trim())) {
    return leadTick[1].trim();
  }
  const leadQuote = cleanCell.match(
    /^(?:"([^"\r\n]{1,60})"|'([^'\r\n]{1,60})'|«([^»\r\n]{1,60})»|“([^”\r\n]{1,60})”|„([^“”\r\n]{1,60})[“”])/u
  );
  if (leadQuote) {
    const qVal = (
      leadQuote[1] ??
      leadQuote[2] ??
      leadQuote[3] ??
      leadQuote[4] ??
      leadQuote[5] ??
      ''
    ).trim();
    if (!isRejectedValueToken(qVal)) return qVal;
  }
  const leadNumeric = cleanCell.match(
    /^((?:[~≈±<>≤≥]\s*)?\d[\d.,/–—:\-]*(?:\s*(?:%|°[CF]?|[\p{L}]{1,18}(?:\s+[\p{L}]{1,18}){0,1}))?)(?=$|[\s,;:().[\]])/u
  );
  if (leadNumeric && !isRejectedValueToken(leadNumeric[1].trim())) {
    return leadNumeric[1].trim();
  }

  // 2. Interior delimited value spans when the cell begins with source/attribution prose
  interface CellValueSpan {
    val: string;
    norm: string;
    inParens: boolean;
    isCompositeRange: boolean;
    rangeLeftNorm?: string;
    rangeRightNorm?: string;
  }
  const spans: CellValueSpan[] = [];
  const spanRe =
    /`([^`\r\n]{1,60})`|"([^"\r\n]{1,60})"|'([^'\r\n]{1,60})'|«([^»\r\n]{1,60})»|“([^”\r\n]{1,60})”|„([^“”\r\n]{1,60})[“”]/gu;
  for (const m of cleanCell.matchAll(spanRe)) {
    const val = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? m[5] ?? m[6] ?? '').trim();
    if (isRejectedValueToken(val)) {
      continue;
    }
    const norm = normalizeOptionCompareText(val);
    if (!norm) continue;
    const idx = m.index ?? 0;
    let parenDepth = 0;
    for (let k = 0; k < idx; k++) {
      if (cleanCell[k] === '(') parenDepth++;
      else if (cleanCell[k] === ')' && parenDepth > 0) parenDepth--;
    }
    const rangeMatch = val.match(/^(\d[\d:.,]*)\s*[–—-]\s*(\d[\d:.,]*)(?:\s+\S.*)?$/u);
    const isCompositeRange = Boolean(rangeMatch) && !/^\d{4}-\d{2}-\d{2}$/.test(val);
    spans.push({
      val,
      norm,
      inParens: parenDepth > 0,
      isCompositeRange,
      ...(rangeMatch
        ? {
            rangeLeftNorm: normalizeOptionCompareText(rangeMatch[1]),
            rangeRightNorm: normalizeOptionCompareText(rangeMatch[2]),
          }
        : {}),
    });
  }

  if (spans.length > 0) {
    const normSet = new Set(spans.map((s) => s.norm));
    const subsumingRange = spans.find(
      (s) =>
        s.isCompositeRange &&
        Boolean(s.rangeLeftNorm && normSet.has(s.rangeLeftNorm)) &&
        Boolean(s.rangeRightNorm && normSet.has(s.rangeRightNorm))
    );
    if (subsumingRange) return subsumingRange.val;

    const mainSpans = spans.filter((s) => !s.inParens);
    const pool = mainSpans.length > 0 ? mainSpans : spans;
    const rangeInPool = pool.find((s) => s.isCompositeRange);
    if (rangeInPool) return rangeInPool.val;
    const clockEndpoints = pool.filter((s) => /^(?:[01]?\d|2[0-3])[:.][0-5]\d$/.test(s.val));
    if (clockEndpoints.length === 2 && clockEndpoints[0].norm !== clockEndpoints[1].norm) {
      return `${clockEndpoints[0].val.replace('.', ':')}–${clockEndpoints[1].val.replace('.', ':')}`;
    }
    const numericInPool = pool.find((s) => /\d/.test(s.val));
    if (numericInPool) return numericInPool.val;
    return pool[0].val;
  }

  return '';
}

function extractSideBySideTableOptions(cells: string[]): OkfAdjudicationOption[] {
  const extractFnIds = (str: string): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const m of str.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        out.push(m[1]);
      }
    }
    return out;
  };

  const citedCells = cells
    .map((raw) => ({ raw, fnIds: extractFnIds(raw) }))
    .filter((entry) => entry.fnIds.length > 0);
  if (citedCells.length < 2 || citedCells.length > 4) return [];

  const sigs = citedCells.map((entry) => entry.fnIds.join(','));
  if (new Set(sigs).size !== citedCells.length) return [];

  const values: string[] = [];
  const seenNorm = new Set<string>();
  for (const entry of citedCells) {
    const clean = entry.raw
      .replace(/\[\^[A-Za-z0-9_\-]+\]/g, ' ')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const candidate = pickPrimaryCellValueSpan(clean);
    if (!candidate) return [];
    const norm = normalizeOptionCompareText(candidate);
    if (!norm || seenNorm.has(norm)) return [];
    seenNorm.add(norm);
    values.push(candidate);
  }

  return citedCells.map((entry, idx) => ({
    label: values[idx],
    value: values[idx],
    sourceIds: entry.fnIds,
  }));
}

/**
 * Extracts structured Stage 1 Intermission adjudication items (`source-switch`, `select-value`, `open-gap`)
 * from `doc.frontmatter['x-okstudio-adjudications']` and any trailing Discrepancies / Source Conflicts / Open Points
 * H2/H3 section in `doc.body` (outside fenced code blocks), preserving previously saved decisions.
 */
export function extractIntermissionAdjudications(doc: OKFDocument): OkfAdjudicationItem[] {
  const existingList: OkfAdjudicationItem[] = [];
  const existingById = new Map<string, OkfAdjudicationItem>();
  const existingByNumber = new Map<number, OkfAdjudicationItem>();
  const duplicateExistingNumbers = new Set<number>();
  const existingByNormTitle = new Map<string, OkfAdjudicationItem>();
  const duplicateExistingTitles = new Set<string>();

  const normalizeAdjudicationTitleKey = (t: string): string =>
    String(t || '')
      .replace(/\[\^[A-Za-z0-9_\-]+\]/g, '')
      .replace(/[*`]/g, '')
      .replace(/\s+/g, ' ')
      .replace(/[:–—-]+\s*$/, '')
      .trim()
      .toLowerCase();

  const rawExisting = doc?.frontmatter?.['x-okstudio-adjudications'];
  if (Array.isArray(rawExisting)) {
    for (const entry of rawExisting) {
      const norm = normalizeExistingAdjudicationItem(entry);
      if (!norm) continue;
      existingList.push(norm);
      existingById.set(norm.id, norm);
      if (norm.number !== undefined) {
        if (existingByNumber.has(norm.number)) {
          duplicateExistingNumbers.add(norm.number);
        } else {
          existingByNumber.set(norm.number, norm);
        }
      }
      const normTitleKey = normalizeAdjudicationTitleKey(norm.title);
      if (normTitleKey) {
        if (existingByNormTitle.has(normTitleKey)) {
          duplicateExistingTitles.add(normTitleKey);
        } else {
          existingByNormTitle.set(normTitleKey, norm);
        }
      }
    }
  }

  const frontmatterSourceMap = new Map<string, Record<string, any>>();
  if (Array.isArray(doc?.frontmatter?.sources)) {
    for (const src of doc.frontmatter.sources) {
      if (src && typeof src === 'object' && typeof (src as any).id === 'string') {
        const sid = String((src as any).id).trim();
        if (sid) frontmatterSourceMap.set(sid, src as Record<string, any>);
      }
    }
  }
  const SOURCE_SWITCH_CUE_RE =
    /\/references\/|\b(?:supersed\w*|outdated|obsolet\w*|deprecat\w*|dead[- ]?link\w*|broken[- ]?link\w*|404|410|redirect\w*|mismatch\w*|wrong\s+(?:file|source|extract)|utgått\w*|opphevet\w*|foreldet\w*|erstatt\w*|feilkobl\w*|arkivavvik\w*|arkivutdrag\w*|archive[- ]?(?:snapshot|extract|mismatch|drift))\b/iu;
  const isDeprecatedOrBrokenSource = (srcId: string): boolean => {
    const meta = frontmatterSourceMap.get(srcId);
    if (!meta) return false;
    const httpStatus = Number(meta['x-okstudio-http-status']);
    if (Number.isFinite(httpStatus) && httpStatus >= 400) return true;
    const hay = `${meta.id || ''} ${meta.title || ''} ${meta.resource || ''}`;
    return /\b(?:archive|snapshot|wayback|supersed\w*|outdated|obsolet\w*|deprecated)\b|web\.archive\.org/i.test(
      hay
    );
  };

  const rawBodyWithoutSummary = String(doc?.body || '').replace(
    /<!-- okf:adjudications-start -->[\s\S]*?<!-- okf:adjudications-end -->/g,
    ''
  );
  const rawLines = rawBodyWithoutSummary.split(/\r?\n/);

  // Strip bottom `[^id]:` footnote definitions (outside fenced code blocks)
  const nonFnLines: string[] = [];
  const nonFnInFence: boolean[] = [];
  let fenceMarker: string | null = null;
  for (const line of rawLines) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const ch = fenceMatch[1][0];
      if (!fenceMarker) {
        fenceMarker = ch;
      } else if (fenceMarker === ch) {
        fenceMarker = null;
      }
      nonFnLines.push(line);
      nonFnInFence.push(true);
      continue;
    }
    if (fenceMarker) {
      nonFnLines.push(line);
      nonFnInFence.push(true);
      continue;
    }
    if (/^\[\^[A-Za-z0-9_\-]+\]:\s*.+$/.test(line.trim())) {
      continue;
    }
    nonFnLines.push(line);
    nonFnInFence.push(false);
  }

  const trailingRelIdx = findTrailingRelatedConceptsHeadingIndex(nonFnLines);
  const proseLimit = trailingRelIdx >= 0 ? trailingRelIdx : nonFnLines.length;

  interface HeadingEntry {
    lineIdx: number;
    level: number;
    text: string;
  }
  const headings: HeadingEntry[] = [];
  for (let i = 0; i < proseLimit; i++) {
    if (nonFnInFence[i]) continue;
    const hm = nonFnLines[i].match(/^ {0,3}(#{1,6})\s+(.+)$/);
    if (hm) {
      headings.push({ lineIdx: i, level: hm[1].length, text: hm[2].trim() });
    }
  }

  const findSectionEnd = (startHeadingIdx: number, level: number): number => {
    for (let k = startHeadingIdx + 1; k < headings.length; k++) {
      if (headings[k].level <= level) {
        return headings[k].lineIdx;
      }
    }
    return proseLimit;
  };

  const extractOrderedFnIds = (str: string): string[] => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const m of str.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g)) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        out.push(m[1]);
      }
    }
    return out;
  };

  const parseItemsInRange = (
    startLine: number,
    endLine: number,
    parentHeadingMatched: boolean = true
  ): OkfAdjudicationItem[] => {
    interface RawParsedItem {
      num: number;
      indent: number;
      rawTitleWithTicks: string;
      inlineLeadText: string;
      subBullets: string[];
      fromTable?: boolean;
      subHeadingText?: string;
    }
    const rawItems: RawParsedItem[] = [];
    let current: RawParsedItem | null = null;
    let nextSeqNum = 1;

    const isTableSeparatorRow = (s: string): boolean =>
      /^\|\s*:?-{2,}:?(?:\s*\|\s*:?-{2,}:?)+\s*\|?$/.test(s.trim());

    const splitGfmTableCells = (s: string): string[] => {
      const stripped = s.trim().replace(/^\|/, '').replace(/\|$/, '');
      return stripped
        .split(/(?<!\\)\|/)
        .map((c) => c.replace(/\\\|/g, '|').trim());
    };

    let hasMatchingChildHeadings = false;
    for (let i = startLine; i < endLine; i++) {
      if (nonFnInFence[i]) continue;
      const subHm = nonFnLines[i].match(/^ {0,3}#{1,6}\s+(.+)$/);
      if (subHm && ADJUDICATION_SECTION_HEADING_RE.test(subHm[1].trim())) {
        hasMatchingChildHeadings = true;
        break;
      }
    }

    let activeSubHeadingText = '';
    let skipCurrentSubSection = hasMatchingChildHeadings && !parentHeadingMatched;

    for (let i = startLine; i < endLine; i++) {
      if (nonFnInFence[i]) continue;
      const line = nonFnLines[i];
      const trimmed = line.trim();
      if (!trimmed) continue;

      const subHeadingMatch = line.match(/^ {0,3}#{1,6}\s+(.+)$/);
      if (subHeadingMatch || /^ {0,3}(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
        if (current) {
          rawItems.push(current);
          current = null;
        }
        if (subHeadingMatch) {
          activeSubHeadingText = subHeadingMatch[1].trim();
          skipCurrentSubSection =
            hasMatchingChildHeadings && !ADJUDICATION_SECTION_HEADING_RE.test(activeSubHeadingText);
        }
        continue;
      }

      if (skipCurrentSubSection) continue;

      // Support GFM Markdown tables inside Intermission sections (`| **Topic** | Discrepancy | Action |`)
      if (trimmed.startsWith('|') && trimmed.includes('|', 1)) {
        if (current) {
          rawItems.push(current);
          current = null;
        }
        if (isTableSeparatorRow(trimmed)) {
          continue;
        }
        const nextLineTrimmed =
          i + 1 < endLine && !nonFnInFence[i + 1] ? nonFnLines[i + 1].trim() : '';
        if (nextLineTrimmed && isTableSeparatorRow(nextLineTrimmed)) {
          // Header row immediately preceding `| --- | --- |`
          continue;
        }
        const cells = splitGfmTableCells(trimmed);
        if (cells.length >= 2 && cells[0]) {
          const rawCellTitle = cells[0].replace(/^\*\*(.+)\*\*$/, '$1').replace(/[:–—-]+\s*$/, '').trim();
          const leadCell = cells[1] || '';
          const extraCells = cells.slice(2).filter(Boolean);
          if (rawCellTitle) {
            rawItems.push({
              num: nextSeqNum++,
              indent: 0,
              rawTitleWithTicks: rawCellTitle,
              inlineLeadText: leadCell,
              subBullets: extraCells,
              fromTable: true,
              subHeadingText: activeSubHeadingText,
            });
          }
        }
        continue;
      }

      const lineIndent = line.match(/^ */)?.[0].length ?? 0;
      const currentIndent: number | null = current ? current.indent : null;
      const isNestedUnderCurrent: boolean =
        currentIndent !== null && lineIndent >= currentIndent + 2;
      const topNumMatch: RegExpMatchArray | null = !isNestedUnderCurrent
        ? line.match(/^ {0,3}(\d+)[.)]\s+\*\*(.+?)\*\*(.*)$/)
        : null;
      const topBulletMatch: RegExpMatchArray | null =
        !isNestedUnderCurrent && !topNumMatch
          ? line.match(/^ {0,3}[-*+]\s+\*\*(.+?)\*\*(.*)$/)
          : null;
      if (topNumMatch || topBulletMatch) {
        if (current) rawItems.push(current);
        const explicitNum = topNumMatch ? parseInt(topNumMatch[1], 10) : nextSeqNum;
        const assignedNum = Math.max(nextSeqNum, explicitNum);
        nextSeqNum = assignedNum + 1;
        const boldPart: string = (topNumMatch ? topNumMatch[2] : topBulletMatch![1]).trim();
        const tailPart: string = ((topNumMatch ? topNumMatch[3] : topBulletMatch![2]) || '').trim();
        let rawTitleWithTicks: string = boldPart.replace(/[:–—-]+\s*$/, '').trim();
        let remTail: string = tailPart;

        const leadParen = remTail.match(/^\s*(\([^)\r\n]+\))\s*(.*)$/);
        if (leadParen && !rawTitleWithTicks.endsWith(')')) {
          rawTitleWithTicks = `${rawTitleWithTicks} ${leadParen[1].trim()}`;
          remTail = (leadParen[2] || '').trim();
        }
        remTail = remTail.replace(/^[:–—-]+\s*/, '').trim();

        current = {
          num: assignedNum,
          indent: lineIndent,
          rawTitleWithTicks,
          inlineLeadText: remTail,
          subBullets: [],
          subHeadingText: activeSubHeadingText,
        };
        continue;
      }

      if (!current) continue;

      const subBulletMatch = line.match(/^\s+(?:[-*+]|\d+[.)])\s+(.+)$/);
      if (subBulletMatch) {
        current.subBullets.push(subBulletMatch[1].trim());
      } else if (/^\s{2,}\S/.test(line)) {
        if (current.subBullets.length > 0) {
          current.subBullets[current.subBullets.length - 1] += ` ${trimmed}`;
        } else if (current.inlineLeadText) {
          current.inlineLeadText += ` ${trimmed}`;
        } else {
          current.inlineLeadText = trimmed;
        }
      }
    }
    if (current) rawItems.push(current);

    const usedIds = new Set<string>();
    const parsedOut: OkfAdjudicationItem[] = [];

    for (const raw of rawItems) {
      const effectiveBullets =
        raw.subBullets.length > 0
          ? raw.inlineLeadText
            ? [raw.inlineLeadText, ...raw.subBullets]
            : raw.subBullets
          : raw.inlineLeadText
            ? [raw.inlineLeadText]
            : [];

      const cleanTitle = raw.rawTitleWithTicks
        .replace(/\[\^[A-Za-z0-9_\-]+\]/g, '')
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/`/g, '')
        .replace(/\s+/g, ' ')
        .replace(/[:–—-]+\s*$/, '')
        .trim();

      const prefix = `item-${raw.num}-`;
      const rawSlug = transliterateNordicAscii(cleanTitle)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      const slugPart = truncateSlugAtWordBoundary(rawSlug, Math.max(12, 40 - prefix.length), 8);
      let candidateId = slugPart ? `${prefix}${slugPart}` : `item-${raw.num}`;
      if (candidateId.length > 40) {
        candidateId = candidateId.slice(0, 40).replace(/-+$/g, '');
      }
      let finalId = candidateId;
      let dupCounter = 2;
      while (usedIds.has(finalId)) {
        finalId = `${candidateId.slice(0, 37)}-${dupCounter++}`;
      }

      const normCleanTitle = normalizeAdjudicationTitleKey(cleanTitle);
      const existingByUniqueTitle =
        normCleanTitle && !duplicateExistingTitles.has(normCleanTitle)
          ? existingByNormTitle.get(normCleanTitle)
          : undefined;
      const existingByUniqueNumber = !duplicateExistingNumbers.has(raw.num)
        ? existingByNumber.get(raw.num)
        : undefined;
      const existing =
        existingById.get(finalId) ?? existingByUniqueTitle ?? existingByUniqueNumber;
      if (existing && !usedIds.has(existing.id)) {
        finalId = existing.id;
      }
      usedIds.add(finalId);

      // 1. Check `select-value`
      const citedEffectiveCount = effectiveBullets.filter((b) =>
        /\[\^[A-Za-z0-9_\-]+\]/.test(b)
      ).length;
      const sideBySideTableOptions =
        raw.fromTable && citedEffectiveCount >= 2
          ? extractSideBySideTableOptions(effectiveBullets)
          : [];

      let kind: OkfAdjudicationItem['kind'] = 'open-gap';
      let options: OkfAdjudicationOption[] = [];
      let vsValues: string[] = [];

      const titleDeclaresPlaceholderGap = hasParentheticalPlaceholderVsGap(
        raw.rawTitleWithTicks,
        effectiveBullets
      );

      const inConflictSubSection =
        Boolean(raw.subHeadingText) &&
        ADJUDICATION_CONFLICT_HEADING_RE.test(raw.subHeadingText!) &&
        !ADJUDICATION_OPENGAP_ONLY_HEADING_RE.test(raw.subHeadingText!);
      const inOpenGapOnlySubSection =
        Boolean(raw.subHeadingText) &&
        ADJUDICATION_OPENGAP_ONLY_HEADING_RE.test(raw.subHeadingText!) &&
        !ADJUDICATION_CONFLICT_HEADING_RE.test(raw.subHeadingText!);

      const allowSubBulletVsPromotion = !(inOpenGapOnlySubSection && citedEffectiveCount < 2);

      if (sideBySideTableOptions.length >= 2) {
        kind = 'select-value';
        options = sideBySideTableOptions;
        vsValues = sideBySideTableOptions.map((o) => o.value);
      } else if (!titleDeclaresPlaceholderGap) {
        vsValues = extractSelectValueCandidates(raw.rawTitleWithTicks, effectiveBullets);
        if (vsValues.length < 2 && raw.inlineLeadText && !(raw.fromTable && citedEffectiveCount >= 2)) {
          vsValues = extractSelectValueCandidates(raw.inlineLeadText, effectiveBullets);
        }
        if (
          vsValues.length < 2 &&
          allowSubBulletVsPromotion &&
          raw.subBullets.length > 0 &&
          !(raw.fromTable && citedEffectiveCount >= 2)
        ) {
          vsValues = extractSelectValueCandidates(raw.subBullets.join(' '), effectiveBullets);
        }
        if (vsValues.length < 2 && allowSubBulletVsPromotion && effectiveBullets.length >= 2) {
          vsValues = extractSelectValueCandidates(effectiveBullets.join(' '), effectiveBullets);
        }
        if (vsValues.length >= 2) {
          kind = 'select-value';
          options = attachCitationsToSelectOptions(vsValues, effectiveBullets);
        }
      }

      const b0SwitchIds = effectiveBullets.length > 0 ? extractOrderedFnIds(effectiveBullets[0]) : [];
      const prefersSourceSwitchOverInteriorCue =
        !ADJUDICATION_VS_WORD_RE.test(raw.rawTitleWithTicks) &&
        ((b0SwitchIds.length === 1 && isDeprecatedOrBrokenSource(b0SwitchIds[0])) ||
          SOURCE_SWITCH_CUE_RE.test(`${cleanTitle} ${effectiveBullets.join(' ')}`));

      const hasConflictCue =
        !titleDeclaresPlaceholderGap &&
        !(inOpenGapOnlySubSection && !ADJUDICATION_CONFLICT_CUE_RE.test(raw.rawTitleWithTicks)) &&
        !prefersSourceSwitchOverInteriorCue &&
        (Boolean(raw.fromTable) ||
          inConflictSubSection ||
          ADJUDICATION_CONFLICT_CUE_RE.test(raw.rawTitleWithTicks) ||
          ADJUDICATION_VS_WORD_RE.test(`${raw.rawTitleWithTicks} ${effectiveBullets.join(' ')}`));
      if (
        hasConflictCue &&
        effectiveBullets.length >= 2 &&
        (options.length < 2 ||
          (!vsValues.some((v) => /\d/.test(v)) &&
            (Boolean(raw.fromTable) ||
              options.some((o) => !o.sourceIds || o.sourceIds.length === 0))))
      ) {
        const clauseLeadOptions = extractCitedClauseLeadOptions(effectiveBullets);
        if (
          clauseLeadOptions.length >= 2 &&
          (options.length < 2 ||
            options.some((o) => !o.sourceIds || o.sourceIds.length === 0) ||
            clauseLeadOptions.some((o) => /\d/.test(o.value)))
        ) {
          kind = 'select-value';
          options = clauseLeadOptions;
        }
      }

      if (kind === 'select-value' && raw.fromTable && inOpenGapOnlySubSection) {
        const optSigs = options.map((o) =>
          o.sourceIds && o.sourceIds.length > 0 ? o.sourceIds.join(',') : ''
        );
        if (
          citedEffectiveCount < 2 ||
          !optSigs.every(Boolean) ||
          new Set(optSigs).size !== options.length
        ) {
          kind = 'open-gap';
          options = [];
        }
      }

      if (kind === 'open-gap' && !inOpenGapOnlySubSection) {
        // 2. Check `source-switch` (requires explicit obsolescence/replacement/archive-mismatch cue or dead/deprecated old source)
        const bulletsForSwitch = raw.subBullets.length > 0 ? raw.subBullets : effectiveBullets;
        const switchHaystack = `${cleanTitle} ${bulletsForSwitch.join(' ')}`;
        if (bulletsForSwitch.length >= 2) {
          const b0 = bulletsForSwitch[0];
          const b0Ids = extractOrderedFnIds(b0);
          let oldId = '';
          if (b0Ids.length === 1) {
            oldId = b0Ids[0];
          } else if (b0Ids.length > 1 && /\/references\//.test(b0)) {
            const refAfter = b0.slice(b0.indexOf('/references/'));
            const nearRefIds = extractOrderedFnIds(refAfter);
            oldId = nearRefIds[0] || b0Ids[0];
          }
          if (
            oldId &&
            (isDeprecatedOrBrokenSource(oldId) || SOURCE_SWITCH_CUE_RE.test(switchHaystack))
          ) {
            const restIds: string[] = [];
            const seenRest = new Set<string>([oldId]);
            for (const sub of bulletsForSwitch.slice(1)) {
              for (const fnId of extractOrderedFnIds(sub)) {
                if (!seenRest.has(fnId)) {
                  seenRest.add(fnId);
                  restIds.push(fnId);
                }
              }
            }
            if (restIds.length > 0) {
              kind = 'source-switch';
              options = restIds.map((newId) => ({
                label: `${oldId} -> ${newId}`,
                value: `replace:${oldId}=${newId}`,
                sourceIds: [newId],
                replaceSource: { oldId, newTarget: newId },
              }));
            }
          }
        } else if (bulletsForSwitch.length === 1) {
          const singleIds = extractOrderedFnIds(bulletsForSwitch[0]);
          if (singleIds.length >= 2) {
            const oldId = singleIds[0];
            if (
              isDeprecatedOrBrokenSource(oldId) ||
              SOURCE_SWITCH_CUE_RE.test(switchHaystack)
            ) {
              const restIds = singleIds.slice(1).filter((x) => x !== oldId);
              if (restIds.length > 0) {
                kind = 'source-switch';
                options = restIds.map((newId) => ({
                  label: `${oldId} -> ${newId}`,
                  value: `replace:${oldId}=${newId}`,
                  sourceIds: [newId],
                  replaceSource: { oldId, newTarget: newId },
                }));
              }
            }
          }
        }
      }

      // Preserve saved kind/options when frontmatter already captured structured options (e.g. before curateOkfSources rewrote [^oldId] -> [^newId])
      if (
        existing &&
        existing.kind !== 'open-gap' &&
        existing.options &&
        existing.options.length > 0 &&
        (kind === 'open-gap' || existing.kind === 'source-switch')
      ) {
        kind = existing.kind;
        options = existing.options.map((o) => ({
          ...o,
          ...(o.sourceIds ? { sourceIds: [...o.sourceIds] } : {}),
          ...(o.replaceSource ? { replaceSource: { ...o.replaceSource } } : {}),
        }));
      }

      const summary = effectiveBullets
        .map((b) =>
          b
            .replace(/\*\*/g, '')
            .replace(/\s+/g, ' ')
            .trim()
        )
        .filter(Boolean)
        .join(' ');

      const defaultStatus: OkfAdjudicationItem['status'] =
        kind === 'open-gap' ? 'check-later' : 'open';

      const item: OkfAdjudicationItem = {
        id: finalId,
        number: raw.num,
        kind,
        title: cleanTitle || finalId,
        ...(summary ? { summary } : existing?.summary ? { summary: existing.summary } : {}),
        options,
        status: existing?.status ?? defaultStatus,
        ...(existing?.selected !== undefined ? { selected: existing.selected } : {}),
        ...(existing?.note !== undefined ? { note: existing.note } : {}),
        ...(existing?.decided_by ? { decided_by: existing.decided_by } : {}),
        ...(existing?.decided_at ? { decided_at: existing.decided_at } : {}),
      };
      parsedOut.push(item);
    }

    return parsedOut;
  };

  let bodyItems: OkfAdjudicationItem[] = [];
  let matchedHeadingIdx = -1;
  for (let hIdx = headings.length - 1; hIdx >= 0; hIdx--) {
    const h = headings[hIdx];
    if (h.level !== 2 && h.level !== 3) continue;
    if (ADJUDICATION_SECTION_HEADING_RE.test(h.text)) {
      matchedHeadingIdx = hIdx;
      if (h.level === 3) {
        for (let p = hIdx - 1; p >= 0; p--) {
          if (headings[p].level === 2) {
            const parentMatches = ADJUDICATION_SECTION_HEADING_RE.test(headings[p].text);
            let hasEarlierMatchingSiblingH3 = false;
            for (let s = p + 1; s < hIdx; s++) {
              if (
                headings[s].level === 3 &&
                ADJUDICATION_SECTION_HEADING_RE.test(headings[s].text)
              ) {
                hasEarlierMatchingSiblingH3 = true;
                break;
              }
            }
            if (parentMatches || hasEarlierMatchingSiblingH3) {
              matchedHeadingIdx = p;
            }
            break;
          }
          if (headings[p].level < 2) break;
        }
      }
      break;
    }
  }

  if (matchedHeadingIdx >= 0) {
    const targetH = headings[matchedHeadingIdx];
    const secEnd = findSectionEnd(matchedHeadingIdx, targetH.level);
    bodyItems = parseItemsInRange(
      targetH.lineIdx + 1,
      secEnd,
      ADJUDICATION_SECTION_HEADING_RE.test(targetH.text)
    );
  } else {
    // Fallback: last H2 section if it contains >= 2 numbered `1. **...**` items with `vs.` or contrasting `[^id]` citations
    let lastH2Idx = -1;
    for (let hIdx = headings.length - 1; hIdx >= 0; hIdx--) {
      if (headings[hIdx].level === 2) {
        lastH2Idx = hIdx;
        break;
      }
    }
    if (lastH2Idx >= 0) {
      const secStart = headings[lastH2Idx].lineIdx + 1;
      const secEnd = findSectionEnd(lastH2Idx, 2);
      const candidates = parseItemsInRange(secStart, secEnd);
      if (
        candidates.length >= 2 &&
        candidates.some((it) => it.kind === 'select-value' || it.kind === 'source-switch')
      ) {
        bodyItems = candidates;
      }
    }
  }

  if (bodyItems.length === 0) {
    return existingList;
  }

  const emittedIds = new Set(bodyItems.map((it) => it.id));
  const emittedNums = new Set(
    bodyItems.map((it) => it.number).filter((n): n is number => n !== undefined)
  );
  const emittedTitles = new Set(
    bodyItems.map((it) => normalizeAdjudicationTitleKey(it.title)).filter(Boolean)
  );
  for (const prev of existingList) {
    if (emittedIds.has(prev.id)) continue;
    const prevTitleKey = normalizeAdjudicationTitleKey(prev.title);
    if (prevTitleKey && emittedTitles.has(prevTitleKey)) continue;
    if (prev.number !== undefined && emittedNums.has(prev.number)) continue;
    bodyItems.push(prev);
  }

  return bodyItems;
}

function matchesAdjudicationItemKey(item: OkfAdjudicationItem, rawKey: string): boolean {
  const key = String(rawKey || '').trim();
  if (!key) return false;
  if (key === item.id) return true;
  if (item.number !== undefined) {
    const numStr = String(item.number);
    if (key === numStr || key === `item-${numStr}`) return true;
    if (key.startsWith(`item-${numStr}-`) && item.id.startsWith(key)) return true;
  }
  return false;
}

function tokenizeAdjudicationFuzzyKey(raw: string): string[] {
  return transliterateNordicAscii(String(raw || ''))
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3 && t !== 'item');
}

function hasSharedCompoundMorpheme(a: string, b: string, minLen = 4): boolean {
  if (a.length < minLen || b.length < minLen) return false;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  if (longer.includes(shorter)) return true;
  if (shorter.length < 5) return false;
  for (let len = Math.min(6, shorter.length); len >= 5; len--) {
    for (let i = 0; i <= shorter.length - len; i++) {
      if (longer.includes(shorter.slice(i, i + len))) return true;
    }
  }
  return false;
}

function resolveMatchingAdjudicationItems(
  items: OkfAdjudicationItem[],
  rawKey: string
): OkfAdjudicationItem[] {
  const exact = items.filter((it) => matchesAdjudicationItemKey(it, rawKey));
  if (exact.length > 0) return exact;

  const keyTokens = tokenizeAdjudicationFuzzyKey(rawKey);
  if (keyTokens.length === 0 || items.length === 0) {
    if (items.length > 0 && String(rawKey || '').trim()) {
      console.warn(
        `[OKF Adjudication Warning]: Unmatched adjudication key "${rawKey}" (valid IDs: ${items.map((x) => x.id).join(', ')})`
      );
    }
    return [];
  }

  const itemTokenSets = items.map((item) => ({
    item,
    idTokens: tokenizeAdjudicationFuzzyKey(item.id),
    headTokens: tokenizeAdjudicationFuzzyKey(`${item.id} ${item.title || ''}`),
    summaryAscii: transliterateNordicAscii(String(item.summary || '').slice(0, 260)).toLowerCase(),
  }));

  const docFreq = new Map<string, number>();
  for (const kt of keyTokens) {
    let df = 0;
    for (const entry of itemTokenSets) {
      if (
        entry.headTokens.some((ht) => ht === kt || hasSharedCompoundMorpheme(kt, ht, 4)) ||
        (kt.length >= 5 && entry.summaryAscii.includes(kt.slice(0, 5)))
      ) {
        df++;
      }
    }
    docFreq.set(kt, Math.max(1, df));
  }

  const scored = itemTokenSets.map((entry) => {
    let score = 0;
    for (const kt of keyTokens) {
      const idfBoost = 1 + items.length / (docFreq.get(kt) || 1);
      if (entry.idTokens.some((itTok) => itTok === kt)) {
        score += 5 * idfBoost;
      } else if (entry.headTokens.some((ht) => ht === kt)) {
        score += 4 * idfBoost;
      } else if (entry.headTokens.some((ht) => hasSharedCompoundMorpheme(kt, ht, 4))) {
        score += 2.5 * idfBoost;
      } else if (kt.length >= 5 && entry.summaryAscii.includes(kt.slice(0, 5))) {
        score += 1 * idfBoost;
      }
    }
    return { item: entry.item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored[0];
  const runnerUpScore = scored.length > 1 ? scored[1].score : 0;
  if (top && top.score >= 4 && top.score > runnerUpScore) {
    console.log(
      `[OKF Adjudication Notice]: Matched slug "${rawKey}" -> "${top.item.id}"`
    );
    return [top.item];
  }

  console.warn(
    `[OKF Adjudication Warning]: Unmatched adjudication key "${rawKey}" (valid IDs: ${items.map((x) => x.id).join(', ')})`
  );
  return [];
}

function sanitizeAdjudicationSummaryText(raw: string): string {
  return String(raw || '')
    .replace(/\[\^([A-Za-z0-9_\-]+)\]/g, '`$1`')
    .replace(/(?<!!)\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildAdjudicationSummaryBlock(items: OkfAdjudicationItem[]): string[] {
  const decided = items.filter((it) => it.status === 'resolved' || it.status === 'check-later');
  if (decided.length === 0) return [];
  const lines: string[] = ['<!-- okf:adjudications-start -->', '> **Intermission Adjudications**'];
  for (const item of decided) {
    const title = sanitizeAdjudicationSummaryText(item.title || item.id);
    const note = item.note ? sanitizeAdjudicationSummaryText(item.note) : '';
    if (item.status === 'resolved') {
      const sel = item.selected ? sanitizeAdjudicationSummaryText(item.selected) : '';
      const replaceMatch = sel.match(/^replace:([^=\s]+)=(.+)$/i);
      const valDisplay = replaceMatch
        ? `Source switch \`${replaceMatch[1]}\` -> \`${replaceMatch[2]}\``
        : sel
          ? `\`${sel.replace(/`/g, '')}\``
          : note || 'Confirmed';
      const noteSuffix = sel && note ? ` — ${note}` : '';
      lines.push(`> - **[RESOLVED]** ${title}: ${valDisplay}${noteSuffix}`);
    } else {
      const noteSuffix = note ? ` — ${note}` : '';
      lines.push(`> - **[CHECK LATER]** ${title}${noteSuffix}`);
    }
  }
  lines.push('<!-- okf:adjudications-end -->');
  return lines;
}

/**
 * Applies human or automated Intermission adjudication decisions (`resolveMap`, `deferIds`, `noteMap`)
 * to an OKF v0.3 Markdown concept document, persisting `x-okstudio-adjudications` in YAML frontmatter,
 * updating the idempotent `<!-- okf:adjudications-start --> ... <!-- okf:adjudications-end -->` block
 * without disturbing 3-way `[^id]` footnote parity, and returning any `autoReplaceSources` mappings.
 */
export function applyIntermissionAdjudications(
  markdown: string,
  opts: ApplyIntermissionAdjudicationsOptions = {}
): {
  markdown: string;
  items: OkfAdjudicationItem[];
  autoReplaceSources: Record<string, string>;
} {
  const doc = parseOkfDocument(markdown);
  if (!doc.frontmatter) {
    doc.frontmatter = { type: 'Research Concept', status: 'draft' };
  }

  const items: OkfAdjudicationItem[] = extractIntermissionAdjudications(doc).map((it) => ({
    ...it,
    ...(it.options
      ? {
          options: it.options.map((o) => ({
            ...o,
            ...(o.sourceIds ? { sourceIds: [...o.sourceIds] } : {}),
            ...(o.replaceSource ? { replaceSource: { ...o.replaceSource } } : {}),
          })),
        }
      : {}),
  }));

  const autoReplaceSources: Record<string, string> = {};
  const decidedBy = normalizeOkfActor(opts?.actor);
  const decidedAt =
    parseValidIsoTimestamp(opts?.nowIso) || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  const resolveEntries =
    opts?.resolveMap && typeof opts.resolveMap === 'object'
      ? Object.entries(opts.resolveMap).filter(([k]) => String(k || '').trim() !== '')
      : [];
  const deferList = Array.isArray(opts?.deferIds)
    ? opts.deferIds.map((d) => String(d || '').trim()).filter(Boolean)
    : [];
  const noteEntries =
    opts?.noteMap && typeof opts.noteMap === 'object'
      ? Object.entries(opts.noteMap).filter(([k]) => String(k || '').trim() !== '')
      : [];

  const anyOptionPassed =
    resolveEntries.length > 0 ||
    deferList.length > 0 ||
    noteEntries.length > 0 ||
    (/^human:/i.test(decidedBy) &&
      items.some((it) => it.status === 'check-later' || it.status === 'resolved'));
  const hadExistingFrontmatterAdj = Array.isArray(doc.frontmatter['x-okstudio-adjudications']);

  const deferredItemIds = new Set<string>();

  for (const deferKey of deferList) {
    for (const item of resolveMatchingAdjudicationItems(items, deferKey)) {
      item.status = 'check-later';
      delete item.selected;
      item.decided_by = decidedBy;
      item.decided_at = decidedAt;
      deferredItemIds.add(item.id);
    }
  }

  const cleanFnRef = (s: string) =>
    String(s || '')
      .trim()
      .replace(/^\[\^/, '')
      .replace(/\]$/, '')
      .trim();

  for (const [resKey, rawVal] of resolveEntries) {
    const val = String(rawVal ?? '').trim();
    const directReplaceMatch = val.match(/^replace:([^=\s]+)=(.+)$/i);
    if (directReplaceMatch) {
      const oldId = cleanFnRef(directReplaceMatch[1]);
      const newTarget = cleanFnRef(directReplaceMatch[2]);
      if (oldId && newTarget && oldId !== newTarget) {
        autoReplaceSources[oldId] = newTarget;
      }
    }

    for (const item of resolveMatchingAdjudicationItems(items, resKey)) {
      item.status = 'resolved';
      if (val !== '') {
        item.selected = val;
      }
      item.decided_by = decidedBy;
      item.decided_at = decidedAt;
      deferredItemIds.delete(item.id);

      if (!directReplaceMatch && val !== '') {
        const matchedOpt = item.options?.find(
          (o) => o.value === val || o.label === val
        );
        if (matchedOpt?.replaceSource) {
          const oldId = cleanFnRef(matchedOpt.replaceSource.oldId);
          const newTarget = cleanFnRef(matchedOpt.replaceSource.newTarget);
          if (oldId && newTarget && oldId !== newTarget) {
            autoReplaceSources[oldId] = newTarget;
          }
        } else if (
          item.kind === 'source-switch' &&
          item.options?.[0]?.replaceSource?.oldId
        ) {
          const oldId = cleanFnRef(item.options[0].replaceSource.oldId);
          const newTarget = cleanFnRef(val);
          const isValidSingleSourceTarget =
            !/\s/.test(newTarget) &&
            (/^https?:\/\/\S+$/i.test(newTarget) || /^[A-Za-z0-9_.\-]+$/.test(newTarget));
          if (
            oldId &&
            newTarget &&
            oldId !== newTarget &&
            isValidSingleSourceTarget &&
            !/^(?:true|ok|yes|resolved|keep|retain|skip|defer)$/i.test(newTarget)
          ) {
            autoReplaceSources[oldId] = newTarget;
          }
        }
      }
    }
  }

  for (const [noteKey, rawNote] of noteEntries) {
    const text = String(rawNote ?? '').trim();
    if (!text) continue;
    for (const item of resolveMatchingAdjudicationItems(items, noteKey)) {
      item.note = text;
      if ((item.status === 'open' || !item.decided_by) && !deferredItemIds.has(item.id)) {
        item.status = 'resolved';
        item.decided_by = decidedBy;
        item.decided_at = decidedAt;
      }
    }
  }

  if (items.length > 0 && (anyOptionPassed || hadExistingFrontmatterAdj)) {
    doc.frontmatter['x-okstudio-adjudications'] = items.map((it) => {
      const cleaned: OkfAdjudicationItem = {
        id: it.id,
        ...(it.number !== undefined ? { number: it.number } : {}),
        kind: it.kind,
        title: it.title,
        ...(it.summary ? { summary: it.summary } : {}),
        ...(it.options !== undefined ? { options: it.options } : {}),
        status: it.status,
        ...(it.selected !== undefined && it.selected !== '' ? { selected: it.selected } : {}),
        ...(it.note !== undefined && it.note !== '' ? { note: it.note } : {}),
        ...(it.decided_by ? { decided_by: it.decided_by } : {}),
        ...(it.decided_at ? { decided_at: it.decided_at } : {}),
      };
      return cleaned;
    });
  }

  const hadExistingBodyBlock = /<!-- okf:adjudications-start -->/.test(String(doc.body || ''));
  const summaryLines = buildAdjudicationSummaryBlock(items);
  if (summaryLines.length > 0 || hadExistingBodyBlock) {
    const strippedBody = String(doc.body || '').replace(
      /\r?\n*<!-- okf:adjudications-start -->[\s\S]*?<!-- okf:adjudications-end -->\r?\n*/g,
      '\n\n'
    );
    const bodyLines = strippedBody.split(/\r?\n/);
    const proseLines: string[] = [];
    const footnoteLines: string[] = [];
    let fence: string | null = null;
    for (const ln of bodyLines) {
      const fm = ln.match(/^\s*(`{3,}|~{3,})/);
      if (fm) {
        const ch = fm[1][0];
        if (!fence) fence = ch;
        else if (fence === ch) fence = null;
        proseLines.push(ln);
        continue;
      }
      if (!fence && /^\[\^[A-Za-z0-9_\-]+\]:\s*.+$/.test(ln.trim())) {
        footnoteLines.push(ln.trim());
      } else {
        proseLines.push(ln);
      }
    }

    if (summaryLines.length > 0) {
      const relHeadingIdx = findTrailingRelatedConceptsHeadingIndex(proseLines);
      if (relHeadingIdx >= 0) {
        let insertAt = relHeadingIdx;
        while (insertAt > 0 && proseLines[insertAt - 1].trim() === '') {
          insertAt--;
        }
        proseLines.splice(insertAt, relHeadingIdx - insertAt, '', ...summaryLines, '');
      } else {
        while (proseLines.length > 0 && proseLines[proseLines.length - 1].trim() === '') {
          proseLines.pop();
        }
        if (proseLines.length > 0) {
          proseLines.push('', ...summaryLines);
        } else {
          proseLines.push(...summaryLines);
        }
      }
    }

    const cleanProse = proseLines.join('\n').trimEnd();
    doc.body =
      footnoteLines.length > 0
        ? `${cleanProse}\n\n${footnoteLines.join('\n')}\n`
        : cleanProse
          ? `${cleanProse}\n`
          : '';
  }

  return {
    markdown: serializeOkfDocument(doc),
    items,
    autoReplaceSources,
  };
}

/**
 * Surgically merges a Stage 1 Turn-2 `system_input` Public Gap-Resolution addendum (`[GAP:<id>] ...[^src]`)
 * into the primary Stage 1 OKF v0.3 document without rewriting Turn 1 prose, preserving 3-way footnote parity
 * and stamping auto-resolved `x-okstudio-adjudications` entries (`status: 'resolved'`).
 */
export function mergeStage1PublicGapAddendum(
  baseMarkdown: string,
  addendumMarkdown: string,
  candidateGaps: OkfAdjudicationItem[],
  actorModel: string,
  nowIso?: string,
  preVerifiedSources?: OKFSource[]
): {
  markdown: string;
  resolvedGapIds: string[];
  deepFindingsCount: number;
  addedSourcesCount: number;
} {
  const baseDoc = parseOkfDocument(baseMarkdown);
  const addDoc = parseOkfDocument(addendumMarkdown);
  const originalBaseSources: OKFSource[] = Array.isArray(baseDoc.frontmatter?.sources)
    ? baseDoc.frontmatter.sources.map((s) => ({ ...s }))
    : [];
  const baseSources: OKFSource[] = [...originalBaseSources];
  const originalBaseIds = new Set<string>(
    originalBaseSources.map((s) => String(s.id || '')).filter(Boolean)
  );
  const addSources: OKFSource[] = [
    ...(Array.isArray(preVerifiedSources) ? preVerifiedSources : []),
    ...(Array.isArray(addDoc.frontmatter?.sources) ? addDoc.frontmatter.sources : []),
  ];

  const usedIds = new Set<string>(baseSources.map((s) => String(s.id || '')).filter(Boolean));
  const baseByDedupeKey = new Map<string, OKFSource>();
  for (const s of baseSources) {
    for (const k of getCanonicalSourceDedupeKeys(s.resource, s.id, s.title)) {
      if (!baseByDedupeKey.has(k)) baseByDedupeKey.set(k, s);
    }
  }

  const idRemap = new Map<string, string>();
  let addedSourcesCount = 0;

  for (const addSrc of addSources) {
    const rawId = String(addSrc?.id || '').trim();
    const rawRes = String(addSrc?.resource || '').trim();
    if (!rawId || !rawRes) continue;
    const dedupeKeys = getCanonicalSourceDedupeKeys(rawRes, rawId, addSrc.title);
    const existing = dedupeKeys.map((k) => baseByDedupeKey.get(k)).find(Boolean);
    if (existing && existing.id) {
      idRemap.set(rawId, existing.id);
      continue;
    }
    let finalId = rawId;
    let suffix = 2;
    while (usedIds.has(finalId)) {
      finalId = `${rawId}-${suffix++}`;
    }
    usedIds.add(finalId);
    const cloned: OKFSource = { ...addSrc, id: finalId };
    baseSources.push(cloned);
    for (const k of dedupeKeys) {
      if (!baseByDedupeKey.has(k)) baseByDedupeKey.set(k, cloned);
    }
    idRemap.set(rawId, finalId);
    addedSourcesCount++;
  }

  let rewrittenAddBody = String(addDoc.body || '');
  for (const [oldId, newId] of idRemap.entries()) {
    if (oldId !== newId) {
      rewrittenAddBody = rewrittenAddBody.replaceAll(`[^${oldId}]`, `[^${newId}]`);
    }
  }

  const validSourceIdSet = new Set<string>(
    baseSources.map((s) => String(s.id || '')).filter(Boolean)
  );
  const sourceById = new Map<string, OKFSource>();
  for (const s of baseSources) {
    if (s.id) sourceById.set(s.id, s);
  }

  const verifiedGapEntries: Array<{
    gap: OkfAdjudicationItem;
    bulletLine: string;
    plainNote: string;
    selectedOptionValue?: string;
    citedIds: string[];
  }> = [];
  const seenGapIds = new Set<string>();

  const normOptionCompare = (v: string): string =>
    String(v || '')
      .trim()
      .replace(/^["'`«“]+|["'`»”]+$/g, '')
      .replace(/[\u2012\u2013\u2014\u2212]/g, '-')
      .replace(/\s+/g, ' ')
      .toLowerCase();

  const verifiedDeepEntries: Array<{
    bulletLine: string;
    citedIds: string[];
  }> = [];

  for (const rawLine of rewrittenAddBody.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^\[\^[A-Za-z0-9_\-]+\]:/.test(trimmed)) continue;
    const deepMatch = trimmed.match(/^(?:[-*+]|\d+[.)])?\s*\[DEEP:([^\]]+)\]\s*(.+)$/i);
    if (deepMatch) {
      const restDeep = deepMatch[2].trim();
      const citedIds = Array.from(
        new Set(
          Array.from(restDeep.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g))
            .map((m) => m[1])
            .filter((id) => validSourceIdSet.has(id))
        )
      );
      if (citedIds.length > 0 && verifiedDeepEntries.length < 4) {
        const cleanDeep = restDeep
          .replace(/\[\^([A-Za-z0-9_\-]+)\]/g, (m, id) =>
            validSourceIdSet.has(id) ? m : ''
          )
          .replace(/[ \t]*\[\d+\.\d+\.\d+(?:,\s*\d+(?:\.\d+)*)*\.?(?:\]|[ \t]*$)/g, '')
          .trim();
        verifiedDeepEntries.push({
          bulletLine: `> - ${cleanDeep}`,
          citedIds,
        });
      }
      continue;
    }
    const gapMatch = trimmed.match(/^(?:[-*+]|\d+[.)])?\s*\[GAP:([^\]]+)\]\s*(.+)$/i);
    if (!gapMatch) continue;
    const rawKey = gapMatch[1].trim();
    let restText = gapMatch[2].trim();
    let explicitSelectRaw = '';
    const selectTagMatch = restText.match(/^\[SELECT:([^\]]+)\]\s*(.+)$/i);
    if (selectTagMatch) {
      explicitSelectRaw = selectTagMatch[1]
        .trim()
        .replace(/^["'`«“]+|["'`»”]+$/g, '')
        .trim();
      restText = selectTagMatch[2].trim();
    }
    const matchedGap = candidateGaps.find((g) => matchesAdjudicationItemKey(g, rawKey));
    if (!matchedGap || seenGapIds.has(matchedGap.id)) continue;

    const citedIds = Array.from(
      new Set(
        Array.from(restText.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g))
          .map((m) => m[1])
          .filter((id) => validSourceIdSet.has(id))
      )
    );
    if (citedIds.length === 0) continue;

    // Strip any unverified footnote token that did not resolve to baseSources, internal multi-dot search-grounding brackets, and duplicate inline [SELECT:...] tags
    const cleanRest = restText
      .replace(/^\[SELECT:[^\]]+\]\s*/i, '')
      .replace(/\[\^([A-Za-z0-9_\-]+)\]/g, (m, id) => (validSourceIdSet.has(id) ? m : ''))
      .replace(/[ \t]*\[\d+\.\d+\.\d+(?:,\s*\d+(?:\.\d+)*)*\.?(?:\]|[ \t]*$)/g, '')
      .trim();
    let rawPlain = cleanRest
      .replace(/\[\^[A-Za-z0-9_\-]+\]/g, '')
      .replace(/\*\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const escapedGapTitle = matchedGap.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    rawPlain = rawPlain
      .replace(new RegExp(`^${escapedGapTitle}\\s*[:\\u2013\\u2014\\-]\\s*`, 'iu'), '')
      .trim();
    let plainNote = rawPlain;
    const maxNoteLen = 650;
    const minNoteCut = 240;
    if (plainNote.length > maxNoteLen) {
      const abbrBeforeDotRe =
        /(?:[\p{L}]*nr|(?:^|[\s([«"“'/])(?:\d+|\p{L}|\p{L}+\.\p{L}+|jf|cf|vs|ca|pkt|kap|art|fig|sec|vol|no|approx|dept|est|inc|ltd|mfl|osv|dvs|evt))$/iu;
      let sentenceCut = -1;
      for (let i = Math.min(plainNote.length - 2, maxNoteLen - 1); i >= minNoteCut; i--) {
        const ch = plainNote[i];
        if (ch !== '.' && ch !== '!' && ch !== '?') continue;
        const after = plainNote.slice(i + 1);
        if (!/^\s+["'«“(\[`]*\p{Lu}/u.test(after)) continue;
        if (ch === '.') {
          const before = plainNote.slice(Math.max(0, i - 24), i);
          if (abbrBeforeDotRe.test(before)) continue;
        }
        sentenceCut = i;
        break;
      }
      const wordCut = plainNote.lastIndexOf(' ', maxNoteLen - 2);
      plainNote =
        sentenceCut >= minNoteCut
          ? plainNote.slice(0, sentenceCut + 1).trim()
          : wordCut >= minNoteCut
            ? `${plainNote.slice(0, wordCut).trim()}…`
            : `${plainNote.slice(0, maxNoteLen - 2).trim()}…`;
    }

    let selectedOptionValue: string | undefined;
    if (
      matchedGap.kind === 'select-value' &&
      Array.isArray(matchedGap.options) &&
      matchedGap.options.length > 0
    ) {
      const normExplicit = normOptionCompare(explicitSelectRaw);
      const isNoSingleOption = /^(?:none|both|dual|n\/a)$/i.test(normExplicit);
      if (normExplicit && !isNoSingleOption) {
        const exactOpt = matchedGap.options.find(
          (o) =>
            normOptionCompare(o.value) === normExplicit ||
            normOptionCompare(o.label) === normExplicit
        );
        if (exactOpt) {
          selectedOptionValue = exactOpt.value;
        } else {
          const partialMatches = matchedGap.options.filter((o) => {
            const nv = normOptionCompare(o.value);
            return (
              nv.length >= 2 &&
              (nv.includes(normExplicit) || normExplicit.includes(nv))
            );
          });
          if (partialMatches.length === 1) {
            selectedOptionValue = partialMatches[0].value;
          }
        }
      } else if (!normExplicit) {
        const normNote = normOptionCompare(plainNote);
        const mentionedOpts = matchedGap.options.filter((o) => {
          const nv = normOptionCompare(o.value);
          return nv.length >= 3 && normNote.includes(nv);
        });
        if (mentionedOpts.length === 1) {
          selectedOptionValue = mentionedOpts[0].value;
        }
      }
    }

    seenGapIds.add(matchedGap.id);
    verifiedGapEntries.push({
      gap: matchedGap,
      bulletLine: `> - ${cleanRest}`,
      plainNote,
      ...(selectedOptionValue ? { selectedOptionValue } : {}),
      citedIds,
    });
  }

  if (verifiedGapEntries.length === 0 && verifiedDeepEntries.length === 0) {
    return {
      markdown: baseMarkdown,
      resolvedGapIds: [],
      deepFindingsCount: 0,
      addedSourcesCount: 0,
    };
  }

  // Prune any candidate addSources that were never cited in accepted [GAP:...] or [DEEP:...] bullets
  const acceptedCitedIds = new Set<string>();
  for (const e of verifiedGapEntries) for (const cid of e.citedIds) acceptedCitedIds.add(cid);
  for (const d of verifiedDeepEntries) for (const cid of d.citedIds) acceptedCitedIds.add(cid);
  const prunedBaseSources = baseSources.filter(
    (s) => originalBaseIds.has(String(s.id || '')) || acceptedCitedIds.has(String(s.id || ''))
  );
  const finalAddedSourcesCount = prunedBaseSources.length - originalBaseSources.length;

  // Preserve any previously auto-resolved gap addendum bullets across incremental `--resolve-gaps` re-runs,
  // replacing in-place only bullets whose item title matches a newly resolved entry.
  const normGapTitleKey = (s: string): string =>
    String(s || '')
      .toLowerCase()
      .replace(/[`*_~[\]()]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const replacedTitleKeys = new Set<string>(
    verifiedGapEntries
      .map((e) => normGapTitleKey(e.gap.title))
      .filter(Boolean)
  );
  const preservedPriorBullets: string[] = [];
  const existingAddendumRe =
    /<!-- okf:gap-addendum-start -->([\s\S]*?)<!-- okf:gap-addendum-end -->/g;
  let existingMatch: RegExpExecArray | null;
  while ((existingMatch = existingAddendumRe.exec(String(baseDoc.body || ''))) !== null) {
    for (const prevLn of existingMatch[1].split(/\r?\n/)) {
      const trimPrev = prevLn.trim();
      if (!/^>\s*-\s+/.test(trimPrev)) continue;
      const boldLead = trimPrev.match(/^>\s*-\s*\*\*([^*]+?)(?::)?\*\*/);
      const prevTitleKey = boldLead ? normGapTitleKey(boldLead[1]) : '';
      if (prevTitleKey && replacedTitleKeys.has(prevTitleKey)) continue;
      preservedPriorBullets.push(trimPrev);
    }
  }

  const strippedBaseBody = String(baseDoc.body || '').replace(
    /\r?\n*<!-- okf:gap-addendum-start -->[\s\S]*?<!-- okf:gap-addendum-end -->\r?\n*/g,
    '\n\n'
  );
  const bodyLines = strippedBaseBody.split(/\r?\n/);
  const proseLines: string[] = [];
  const footnoteMap = new Map<string, string>();
  const footnoteOrder: string[] = [];
  let inFence: string | null = null;

  for (const ln of bodyLines) {
    const fm = ln.match(/^\s*(`{3,}|~{3,})/);
    if (fm) {
      const ch = fm[1][0];
      if (!inFence) inFence = ch;
      else if (inFence === ch) inFence = null;
      proseLines.push(ln);
      continue;
    }
    const fnDef = !inFence ? ln.trim().match(/^\[\^([A-Za-z0-9_\-]+)\]:\s*(.+)$/) : null;
    if (fnDef) {
      if (!footnoteMap.has(fnDef[1])) {
        footnoteMap.set(fnDef[1], fnDef[2]);
        footnoteOrder.push(fnDef[1]);
      }
    } else {
      proseLines.push(ln);
    }
  }

  const addendumBlock = [
    '',
    '<!-- okf:gap-addendum-start -->',
    ...preservedPriorBullets,
    ...verifiedGapEntries.map((e) => e.bulletLine),
    ...verifiedDeepEntries.map((d) => d.bulletLine),
    '<!-- okf:gap-addendum-end -->',
    '',
  ];
  const adjMarkerIdx = proseLines.findIndex((ln) => /<!-- okf:adjudications-start -->/.test(ln));
  if (adjMarkerIdx >= 0) {
    proseLines.splice(adjMarkerIdx, 0, ...addendumBlock);
  } else {
    const relIdx = findTrailingRelatedConceptsHeadingIndex(proseLines);
    if (relIdx >= 0) {
      proseLines.splice(relIdx, 0, ...addendumBlock);
    } else {
      proseLines.push(...addendumBlock);
    }
  }

  for (const entry of [...verifiedGapEntries, ...verifiedDeepEntries]) {
    for (const cid of entry.citedIds) {
      if (!footnoteMap.has(cid)) {
        const src = sourceById.get(cid);
        footnoteMap.set(cid, src?.title || src?.resource || cid);
        footnoteOrder.push(cid);
      }
    }
  }

  const finalFnLines = footnoteOrder.map((id) => `[^${id}]: ${footnoteMap.get(id)}`);
  baseDoc.frontmatter.sources = prunedBaseSources;
  baseDoc.body =
    finalFnLines.length > 0
      ? `${proseLines.join('\n').trimEnd()}\n\n${finalFnLines.join('\n')}\n`
      : `${proseLines.join('\n').trimEnd()}\n`;

  healOrphanOkfFootnotes(baseDoc);

  const effectiveNow =
    parseValidIsoTimestamp(nowIso) || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const actorTag = normalizeOkfActor(`icm-stage1-gap-resolver/${actorModel}`, 'icm-stage1');
  const resolveMap: Record<string, string> = {};
  const noteMap: Record<string, string> = {};
  for (const entry of verifiedGapEntries) {
    if (entry.selectedOptionValue) {
      resolveMap[entry.gap.id] = entry.selectedOptionValue;
      if (entry.plainNote) {
        noteMap[entry.gap.id] = entry.plainNote;
      }
    } else {
      resolveMap[entry.gap.id] = entry.plainNote || 'Verified via public sources';
    }
  }

  const applied = applyIntermissionAdjudications(serializeOkfDocument(baseDoc), {
    resolveMap,
    ...(Object.keys(noteMap).length > 0 ? { noteMap } : {}),
    actor: actorTag,
    nowIso: effectiveNow,
  });

  return {
    markdown: applied.markdown,
    resolvedGapIds: verifiedGapEntries.map((e) => e.gap.id),
    deepFindingsCount: verifiedDeepEntries.length,
    addedSourcesCount: finalAddedSourcesCount,
  };
}
