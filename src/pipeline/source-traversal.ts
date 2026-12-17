import * as fs from 'fs';
import * as path from 'path';

import {
  type DecisionQuestionSpec,
  evaluateDecisions,
  getApiKey,
  resolveOksModelStack,
} from '../interactions/index.js';
import {
  type OKFSource,
  decodeHtmlEntities,
  extractHtmlModifiedFromSnippet,
  extractHtmlTitleFromSnippet,
  extractPdfModifiedFromLatin1,
  extractPdfVerificationPreview,
  generateSourceSlugId,
  inferSourceMimeTypeFromUrl,
  isMultiRecordArchiveUrl,
  isOkfStatusCurrent,
  isVertexRedirectUrl,
  normalizeCanonicalSourceUrl,
  normalizeHttpMimeType,
  parseOkfDocument,
} from '../okf/index.js';
import {
  type OpenMediaCandidate,
  normalizeOpenMediaLicense,
  stripHtmlAndCleanCredit,
} from './open-media.js';
import { resolveDownstreamRunId } from './prosody.js';

const OKS_TRAVERSAL_USER_AGENT =
  'OpenKnowledgeStudio/2.0 (+https://github.com/CatoPaus/open-knowledge-studio)';

const IGNORED_SCHEMA_HOST_RE =
  /(?:^|\.)(?:w3\.org|schema\.org|json-schema\.org|creativecommons\.org|rightsstatements\.org|opengis\.net|purl\.org|xmlns\.com|dublincore\.org|ogc\.org|iana\.org)$/i;

const IGNORED_SOCIAL_OR_CHROME_URL_RE =
  /(?:^|\.)(?:facebook\.com|twitter\.com|x\.com|linkedin\.com|instagram\.com|youtube\.com|tiktok\.com|pinterest\.com)(?:\/|$)|\/(?:sharer|share|login|signin|sign-in|logout|cookie|privacy-policy|personvern|feed|comments\/feed|wp-login|xmlrpc\.php|wp-json\/oembed)(?:\/|\?|$)/i;

const STATIC_ASSET_EXT_RE =
  /\.(?:css|m?js|ts|map|woff2?|ttf|eot|otf|ico|svg|mp3|wav|ogg|mp4|webm|avi|mov)(?:[?#]|$)/i;

const RASTER_IMAGE_EXT_RE = /\.(?:jpe?g|png|webp)(?:[?#]|$)/i;

const BLOCKED_MEDIA_NAME_RE =
  /\b(?:logo|wordmark|icon|pictogram|coat[\s_-]*of[\s_-]*arms|flag[\s_-]*of|seal[\s_-]*of|signature|autograph|qr[\s_-]*code|barcode|avatar|favicon|emoji|smiley)\b/i;

export interface RobotsRuleEntry {
  allow: boolean;
  pattern: string;
}

export interface ParsedRobotsPolicy {
  allowedAll: boolean;
  blockedAll: boolean;
  rules: RobotsRuleEntry[];
}

export interface CandidateChildLink {
  url: string;
  canonicalUrl: string;
  parentUrl: string;
  parentTitle: string;
  contextLabel: string;
  relation: string;
  mimeHint: string;
  structuralPriority: number;
  decisionScore?: number;
}

export interface TraversedChildRecord {
  source: OKFSource;
  parentUrl: string;
  parentTitle: string;
  contextLabel: string;
  decisionScore: number;
  contentType: string;
  excerpt: string;
  charCount: number;
}

export interface UnrenderedSpaChildTarget {
  url: string;
  parentUrl: string;
  contextLabel: string;
}

export interface SourceGraphTraversalReport {
  mode: 'facts' | 'media';
  parentsInspected: number;
  candidateChildLinksFound: number;
  decisionEvaluatedCount: number;
  robotsBlockedUrls: string[];
  traversedRecords: TraversedChildRecord[];
  unrenderedSpaTargets: UnrenderedSpaChildTarget[];
  mediaCandidates: OpenMediaCandidate[];
  decisionTokens: number;
}

/**
 * Parses an RFC 9309 `robots.txt` document (supporting both standard multi-line stanzas
 * and compact single-line `User-agent: * Disallow: /` declarations).
 */
export function parseRobotsTxtPolicy(
  rawText: string,
  botToken = 'openknowledgestudio'
): ParsedRobotsPolicy {
  const normalizedLines: string[] = [];
  for (const rawLn of String(rawText || '').split(/\r?\n/)) {
    const noComment = rawLn.replace(/#.*$/, '').trim();
    if (!noComment) continue;
    // Split inline directives on compact single-line robots.txt files (e.g. `User-agent: * Disallow: /`)
    const splitInline = noComment.replace(
      /\s+(?=(?:User-agent|Allow|Disallow|Crawl-delay|Sitemap)\s*:)/gi,
      '\n'
    );
    for (const sub of splitInline.split('\n')) {
      const clean = sub.trim();
      if (clean) normalizedLines.push(clean);
    }
  }

  interface Group {
    agents: string[];
    rules: RobotsRuleEntry[];
  }
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;

  for (const ln of normalizedLines) {
    const idx = ln.indexOf(':');
    if (idx === -1) continue;
    const field = ln.slice(0, idx).trim().toLowerCase();
    const val = ln.slice(idx + 1).trim();
    if (field === 'user-agent') {
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else if (field === 'allow' || field === 'disallow') {
      if (!current) {
        current = { agents: ['*'], rules: [] };
        groups.push(current);
      }
      lastWasAgent = false;
      if (!val) {
        if (field === 'disallow') {
          current.rules.push({ allow: true, pattern: '/' });
        }
      } else {
        current.rules.push({ allow: field === 'allow', pattern: val });
      }
    } else {
      lastWasAgent = false;
    }
  }

  const lowerBot = botToken.toLowerCase();
  const specificRules: RobotsRuleEntry[] = [];
  const wildcardRules: RobotsRuleEntry[] = [];
  for (const g of groups) {
    if (g.agents.some((a) => a === lowerBot || (a !== '*' && lowerBot.startsWith(a)))) {
      specificRules.push(...g.rules);
    } else if (g.agents.includes('*')) {
      wildcardRules.push(...g.rules);
    }
  }
  const activeRules = specificRules.length > 0 ? specificRules : wildcardRules;
  if (activeRules.length === 0) {
    return { allowedAll: true, blockedAll: false, rules: [] };
  }
  return { allowedAll: false, blockedAll: false, rules: activeRules };
}

function matchesRobotsPattern(pathAndQuery: string, pattern: string): number {
  if (!pattern) return -1;
  const mustEnd = pattern.endsWith('$');
  const rawPat = mustEnd ? pattern.slice(0, -1) : pattern;
  const escaped = rawPat
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const re = new RegExp(`^${escaped}${mustEnd ? '$' : ''}`);
  return re.test(pathAndQuery) ? rawPat.length : -1;
}

export function evaluateRobotsPolicyForPath(
  policy: ParsedRobotsPolicy,
  pathAndQuery: string
): boolean {
  if (policy.blockedAll) return false;
  if (policy.allowedAll || policy.rules.length === 0) return true;
  const target = pathAndQuery.startsWith('/') ? pathAndQuery : `/${pathAndQuery}`;
  let bestLen = -1;
  let bestAllow = true;
  for (const r of policy.rules) {
    const matchLen = matchesRobotsPattern(target, r.pattern);
    if (matchLen > bestLen || (matchLen === bestLen && matchLen >= 0 && r.allow)) {
      bestLen = matchLen;
      bestAllow = r.allow;
    }
  }
  return bestLen === -1 ? true : bestAllow;
}

export async function checkRobotsTxtAllowance(
  rawUrl: string,
  cache: Map<string, ParsedRobotsPolicy>,
  timeoutMs = 3500
): Promise<boolean> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
  const origin = parsed.origin;
  let policy = cache.get(origin);
  if (!policy) {
    try {
      const res = await fetch(`${origin}/robots.txt`, {
        headers: { 'User-Agent': OKS_TRAVERSAL_USER_AGENT, Accept: 'text/plain,*/*;q=0.8' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      const wafHeader = String(
        res.headers.get('x-amzn-waf-action') || res.headers.get('cf-mitigated') || ''
      ).trim();
      if (res.status === 202 || res.status === 503 || Boolean(wafHeader)) {
        policy = { allowedAll: false, blockedAll: true, rules: [] };
      } else if (res.status >= 400 && res.status < 500) {
        // Per RFC 9309 §2.3.1.3, any standard HTTP 4xx (including 401/403/404/410 without a WAF challenge) means no robots restrictions
        policy = { allowedAll: true, blockedAll: false, rules: [] };
      } else if (!res.ok) {
        policy = { allowedAll: false, blockedAll: true, rules: [] };
      } else {
        const txt = await res.text();
        policy = parseRobotsTxtPolicy(txt);
      }
    } catch {
      policy = { allowedAll: true, blockedAll: false, rules: [] };
    }
    cache.set(origin, policy);
  }
  return evaluateRobotsPolicyForPath(policy, `${parsed.pathname || '/'}${parsed.search || ''}`);
}

function cleanPlainSnippet(rawHtmlOrText: string, maxLen = 220): string {
  const plain = decodeHtmlEntities(
    String(rawHtmlOrText || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > maxLen ? `${plain.slice(0, maxLen - 1).trim()}…` : plain;
}

function resolveCandidateHttpUrl(rawHref: string, baseUrl: string): URL | null {
  const trimmed = decodeHtmlEntities(String(rawHref || '').trim());
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    /^(?:mailto:|tel:|javascript:|data:|blob:)/i.test(trimmed)
  ) {
    return null;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return null;
    if (IGNORED_SCHEMA_HOST_RE.test(resolved.hostname)) return null;
    if (IGNORED_SOCIAL_OR_CHROME_URL_RE.test(resolved.href)) return null;
    if (STATIC_ASSET_EXT_RE.test(resolved.pathname)) return null;
    resolved.hash = '';
    return resolved;
  } catch {
    return null;
  }
}

function unwrapScalarStrings(val: unknown, out: Array<{ key: string; text: string }>, key = ''): void {
  if (typeof val === 'string') {
    const t = val.trim();
    if (t) out.push({ key, text: t });
    return;
  }
  if (Array.isArray(val)) {
    for (const item of val.slice(0, 12)) unwrapScalarStrings(item, out, key);
    return;
  }
  if (val && typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if ('value' in obj && (typeof obj.value === 'string' || Array.isArray(obj.value))) {
      const innerKey = typeof obj.field === 'string' ? obj.field : key;
      unwrapScalarStrings(obj.value, out, innerKey);
      return;
    }
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string' || Array.isArray(v)) {
        unwrapScalarStrings(v, out, k);
      } else if (v && typeof v === 'object' && 'value' in (v as Record<string, unknown>)) {
        unwrapScalarStrings((v as Record<string, unknown>).value, out, k);
      }
    }
  }
}

/**
 * Domain-agnostic structural extractor over any JSON / GeoJSON / JSON-LD / IIIF document:
 * 1. Collects outbound HTTP(S) child record links with their nearest sibling human label.
 * 2. Collects open-licensed raster media objects whenever an object node (or manifest root)
 *    pairs an image URL/preview with an explicit license string passing `normalizeOpenMediaLicense`.
 */
export function extractLinksAndMediaFromJsonAst(input: {
  root: unknown;
  baseUrl: string;
  parentTitle: string;
  allowShareAlike: boolean;
  existingCanonicalUrls: Set<string>;
}): {
  childLinks: CandidateChildLink[];
  mediaCandidates: OpenMediaCandidate[];
} {
  const childLinks: CandidateChildLink[] = [];
  const mediaCandidates: OpenMediaCandidate[] = [];
  const seenChildCanon = new Set<string>();
  const seenMediaDownload = new Set<string>();
  let visited = 0;

  let rootDefaultLicense = '';
  let rootDefaultAuthor = '';
  if (input.root && typeof input.root === 'object' && !Array.isArray(input.root)) {
    const rObj = input.root as Record<string, any>;
    const rawRootLic = String(rObj.license || rObj.rights || rObj.usageTerms || '').trim();
    if (rawRootLic) {
      const check = normalizeOpenMediaLicense({
        rawLicense: rawRootLic,
        allowShareAlike: input.allowShareAlike,
      });
      if (check.allowed) rootDefaultLicense = rawRootLic;
    }
    const reqStmt = rObj.requiredStatement?.value || rObj.attribution;
    if (typeof reqStmt === 'string') {
      rootDefaultAuthor = stripHtmlAndCleanCredit(reqStmt);
    }
  }

  const pickObjectLabel = (obj: Record<string, unknown>, fallback: string): string => {
    for (const k of ['title', 'name', 'navn', 'label', 'headline', 'caption', 'id', '@id']) {
      const v = obj[k];
      if (typeof v === 'string' && v.trim().length >= 2 && v.trim().length <= 120 && !/^https?:\/\//i.test(v)) {
        return cleanPlainSnippet(v, 90);
      }
    }
    return fallback;
  };

  const inspectPotentialMediaObject = (obj: Record<string, any>, inheritedLabel: string) => {
    const flatFields: Array<{ key: string; text: string }> = [];
    for (const [k, v] of Object.entries(obj)) {
      if (
        k === 'metadata' ||
        k === 'fields' ||
        k === 'properties' ||
        k === 'attributes' ||
        k === 'extmetadata' ||
        k === 'builtinFields'
      ) {
        unwrapScalarStrings(v, flatFields, k);
      } else if (typeof v === 'string') {
        flatFields.push({ key: k, text: v.trim() });
      }
    }

    let matchedLicense: ReturnType<typeof normalizeOpenMediaLicense> | null = null;
    for (const f of flatFields) {
      if (f.text.length < 3 || f.text.length > 240) continue;
      const isExplicitLicenseKey =
        /\b(?:licen[cs]e|lisens|rights|usage|copyright|terms)\b/i.test(f.key);
      const hasExplicitLicensePhrase =
        /\b(?:cc0|cc[\s-]*by|pdm|public[\s-]*domain|falt\s+i\s+det\s+fri|fritt\s+gjengis|gemeinfrei|domaine\s+public|allm[äa]n\s+egendom|dominio\s+p[úu]blico|creativecommons\.org|rightsstatements\.org|nlod|open[\s-]*government[\s-]*licen[cs]e)\b/i.test(
          f.text
        );
      if (!isExplicitLicenseKey && !hasExplicitLicensePhrase) continue;
      const check = normalizeOpenMediaLicense({
        rawLicense: f.text,
        allowShareAlike: input.allowShareAlike,
      });
      if (check.allowed) {
        matchedLicense = check;
        break;
      }
    }
    if (!matchedLicense && rootDefaultLicense) {
      const check = normalizeOpenMediaLicense({
        rawLicense: rootDefaultLicense,
        allowShareAlike: input.allowShareAlike,
      });
      if (check.allowed) matchedLicense = check;
    }
    if (!matchedLicense) return;

    let downloadUrl = '';
    let width = Number(obj.width || obj.exif?.ImageWidth || 0);
    let height = Number(obj.height || obj.exif?.ImageLength || 0);

    if (Array.isArray(obj.previews)) {
      const goodPreviews = obj.previews
        .filter(
          (p: any) =>
            p &&
            !p.square &&
            typeof p.href === 'string' &&
            Number(p.width || 0) >= 420 &&
            Number(p.height || 0) >= 260 &&
            Number(p.width || 0) <= 2400
        )
        .sort(
          (a: any, b: any) =>
            Math.abs(1400 - Number(a.width || 0)) - Math.abs(1400 - Number(b.width || 0))
        );
      if (goodPreviews.length > 0) {
        const chosen = goodPreviews[0];
        const resolved = resolveCandidateHttpUrl(chosen.href, input.baseUrl);
        if (resolved) {
          downloadUrl = resolved.href;
          width = Number(chosen.width || 0);
          height = Number(chosen.height || 0);
        }
      }
    }

    if (!downloadUrl) {
      for (const directKey of ['contentUrl', 'downloadUrl', 'imageUrl', 'thumburl', 'image', 'url', '@id', 'id']) {
        const rawV = obj[directKey];
        const strV =
          typeof rawV === 'string'
            ? rawV
            : rawV && typeof rawV === 'object' && typeof rawV.url === 'string'
              ? rawV.url
              : '';
        if (strV && RASTER_IMAGE_EXT_RE.test(strV)) {
          const resolved = resolveCandidateHttpUrl(strV, input.baseUrl);
          if (resolved) {
            downloadUrl = resolved.href;
            break;
          }
        }
      }
    }

    if (!downloadUrl) {
      const imgStrings = flatFields
        .map((f) => f.text)
        .filter((t) => /^https?:\/\//i.test(t) && RASTER_IMAGE_EXT_RE.test(t));
      imgStrings.sort((a, b) => {
        const aBig = /1600|1280|1920|1200|large/i.test(a) ? 1 : 0;
        const bBig = /1600|1280|1920|1200|large/i.test(b) ? 1 : 0;
        return bBig - aBig;
      });
      if (imgStrings.length > 0) {
        const resolved = resolveCandidateHttpUrl(imgStrings[0], input.baseUrl);
        if (resolved) downloadUrl = resolved.href;
      }
    }

    if (!downloadUrl || seenMediaDownload.has(downloadUrl)) return;
    if (BLOCKED_MEDIA_NAME_RE.test(downloadUrl)) return;
    if ((width > 0 && width < 420) || (height > 0 && height < 260)) return;
    if (width > 0 && height > 0 && height > width * 1.18) return;

    let author = '';
    for (const k of ['author', 'creator', 'artist', 'creditText', 'credit', 'photographer', 'attribution']) {
      const v = obj[k];
      const str =
        typeof v === 'string'
          ? v
          : v && typeof v === 'object' && typeof v.name === 'string'
            ? v.name
            : '';
      const cleaned = stripHtmlAndCleanCredit(str);
      if (cleaned) {
        author = cleaned;
        break;
      }
    }
    if (!author) {
      const creditLike = flatFields.find(
        (f) =>
          /\b(?:author|creator|artist|credit|fotograf|photographer|byline)\b/i.test(f.key) &&
          f.text.length >= 2 &&
          f.text.length <= 120
      );
      if (creditLike) author = stripHtmlAndCleanCredit(creditLike.text);
    }
    if (!author && rootDefaultAuthor) author = rootDefaultAuthor;
    if (!matchedLicense.isPublicDomain && !author) return;

    const titleFromFields =
      flatFields.find((f) => /^(?:title|name|headline|objectname)$/i.test(f.key))?.text || '';
    const cleanTitle =
      stripHtmlAndCleanCredit(titleFromFields) ||
      inheritedLabel ||
      input.parentTitle ||
      'Primary Source Visual Reference';
    if (BLOCKED_MEDIA_NAME_RE.test(cleanTitle)) return;

    let sourceUrl = input.baseUrl;
    for (const sk of ['acquireLicensePage', 'mainEntityOfPage', 'descriptionurl', 'infoUrl', 'href']) {
      if (typeof obj[sk] === 'string') {
        const resolved = resolveCandidateHttpUrl(obj[sk], input.baseUrl);
        if (resolved && !RASTER_IMAGE_EXT_RE.test(resolved.pathname)) {
          sourceUrl = resolved.href;
          break;
        }
      }
    }

    seenMediaDownload.add(downloadUrl);
    const landscapeBonus = width > 0 && height > 0 && width >= height ? 12 : 0;
    const pdBonus = matchedLicense.isPublicDomain ? 15 : 0;
    mediaCandidates.push({
      provider: 'source-graph',
      title: cleanTitle,
      downloadUrl,
      sourceUrl,
      license: matchedLicense.canonicalLicense,
      ...(author ? { author } : {}),
      ...(width > 0 ? { width } : {}),
      ...(height > 0 ? { height } : {}),
      mimeHint: /\.png(?:[?#]|$)/i.test(downloadUrl) ? 'image/png' : 'image/jpeg',
      isPublicDomain: matchedLicense.isPublicDomain,
      isShareAlike: matchedLicense.isShareAlike,
      score: 78 + pdBonus + landscapeBonus,
    });
  };

  const recordChildUrl = (rawHref: string, propKey: string, label: string) => {
    const resolved = resolveCandidateHttpUrl(rawHref, input.baseUrl);
    if (!resolved) return;
    if (RASTER_IMAGE_EXT_RE.test(resolved.pathname)) return;
    const canon = normalizeCanonicalSourceUrl(resolved.href);
    if (!canon || input.existingCanonicalUrls.has(canon) || seenChildCanon.has(canon)) return;
    seenChildCanon.add(canon);
    const mimeHint = inferSourceMimeTypeFromUrl(resolved.href) || 'text/html';
    let prio = 55;
    if (/\.pdf(?:[?#]|$)/i.test(resolved.pathname)) prio += 25;
    else if (/(?:\.geo)?json(?:[?#]|$)|[?&]f=json\b/i.test(resolved.href)) prio += 22;
    if (/\b(?:link|detail|document|report|record|item|entity|archive|media|gallery)\b/i.test(propKey)) {
      prio += 12;
    }
    childLinks.push({
      url: resolved.href,
      canonicalUrl: canon,
      parentUrl: input.baseUrl,
      parentTitle: input.parentTitle,
      contextLabel: label ? `${label} [${propKey}]` : propKey,
      relation: propKey,
      mimeHint,
      structuralPriority: prio,
    });
  };

  const walk = (node: unknown, depth: number, currentLabel: string) => {
    if (depth > 7 || visited > 450 || node == null) return;
    visited++;
    if (Array.isArray(node)) {
      for (const item of node.slice(0, 40)) {
        walk(item, depth + 1, currentLabel);
      }
      return;
    }
    if (typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    const linkRel = typeof obj.rel === 'string' ? obj.rel.trim().toLowerCase() : '';
    if (
      linkRel === 'self' ||
      linkRel === 'next' ||
      linkRel === 'prev' ||
      linkRel === 'previous' ||
      linkRel === 'first' ||
      linkRel === 'last' ||
      linkRel === 'service-desc' ||
      linkRel === 'service-doc' ||
      linkRel === 'conformance' ||
      linkRel === 'root'
    ) {
      return;
    }
    const nextLabel = pickObjectLabel(obj, currentLabel);
    inspectPotentialMediaObject(obj, nextLabel);

    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'string') {
        const trimmed = v.trim();
        if (/^https?:\/\/\S+$/i.test(trimmed)) {
          recordChildUrl(trimmed, k, nextLabel);
        } else if (
          (k === 'href' || k === 'data' || k === 'searchURL') &&
          trimmed.startsWith('/') &&
          !trimmed.includes('{')
        ) {
          recordChildUrl(trimmed, k, nextLabel);
        }
      } else if (v && typeof v === 'object') {
        walk(v, depth + 1, nextLabel);
      }
    }
  };

  walk(input.root, 0, input.parentTitle);
  return { childLinks, mediaCandidates };
}

function extractMainHtmlRegion(rawHtml: string): string {
  const mainMatch =
    rawHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) ||
    rawHtml.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i);
  const region = mainMatch ? mainMatch[1] : rawHtml;
  return region
    .replace(/<(?:header|nav|footer|aside|form|script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/(?:header|nav|footer|aside|form|script|style|noscript|svg)>/gi, ' ');
}

function pickBestImgUrlFromTag(imgTag: string, baseUrl: string): { url: string; width: number; height: number } | null {
  const wMatch = imgTag.match(/\bwidth=["']?(\d{2,5})["']?/i);
  const hMatch = imgTag.match(/\bheight=["']?(\d{2,5})["']?/i);
  let width = wMatch ? Number(wMatch[1]) : 0;
  let height = hMatch ? Number(hMatch[1]) : 0;

  const srcsetMatch = imgTag.match(/\bsrcset=["']([^"']+)["']/i);
  if (srcsetMatch) {
    const entries = srcsetMatch[1]
      .split(',')
      .map((part) => {
        const tokens = part.trim().split(/\s+/);
        const rawU = tokens[0] || '';
        const wDesc = tokens[1]?.match(/^(\d+)w$/i);
        return { rawU, w: wDesc ? Number(wDesc[1]) : 0 };
      })
      .filter((e) => e.rawU && (e.w === 0 || (e.w >= 640 && e.w <= 2200)));
    entries.sort((a, b) => Math.abs(1400 - a.w) - Math.abs(1400 - b.w));
    if (entries.length > 0) {
      const resolved = resolveCandidateHttpUrl(entries[0].rawU, baseUrl);
      if (resolved) {
        if (entries[0].w > 0 && width > 0 && height > 0) {
          height = Math.round((height * entries[0].w) / width);
          width = entries[0].w;
        }
        return { url: resolved.href, width, height };
      }
    }
  }

  const srcMatch =
    imgTag.match(/\bdata-src=["']([^"']+)["']/i) || imgTag.match(/\bsrc=["']([^"']+)["']/i);
  if (!srcMatch) return null;
  const resolved = resolveCandidateHttpUrl(srcMatch[1], baseUrl);
  return resolved ? { url: resolved.href, width, height } : null;
}

/**
 * Extracts outbound child links, JSON-LD entities/media, `<link rel="alternate">` feeds,
 * and explicitly open-licensed `<figure>` images from an HTML document (`0` hardcoded domains).
 */
export function extractLinksAndMediaFromHtml(input: {
  rawHtml: string;
  baseUrl: string;
  parentTitle: string;
  allowShareAlike: boolean;
  existingCanonicalUrls: Set<string>;
}): {
  pageTitle: string;
  mainTextExcerpt: string;
  childLinks: CandidateChildLink[];
  mediaCandidates: OpenMediaCandidate[];
} {
  const html = String(input.rawHtml || '');
  const pageTitle = extractHtmlTitleFromSnippet(html.slice(0, 24576)) || input.parentTitle;
  const childLinks: CandidateChildLink[] = [];
  const mediaCandidates: OpenMediaCandidate[] = [];
  const seenChildCanon = new Set<string>();
  const seenMediaDownload = new Set<string>();

  const addChild = (cand: CandidateChildLink) => {
    if (input.existingCanonicalUrls.has(cand.canonicalUrl) || seenChildCanon.has(cand.canonicalUrl)) {
      return;
    }
    seenChildCanon.add(cand.canonicalUrl);
    childLinks.push(cand);
  };

  // 1. Embedded W3C JSON-LD (<script type="application/ld+json">)
  for (const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const astOut = extractLinksAndMediaFromJsonAst({
        root: parsed,
        baseUrl: input.baseUrl,
        parentTitle: pageTitle,
        allowShareAlike: input.allowShareAlike,
        existingCanonicalUrls: input.existingCanonicalUrls,
      });
      for (const cl of astOut.childLinks) addChild(cl);
      for (const mc of astOut.mediaCandidates) {
        if (!seenMediaDownload.has(mc.downloadUrl)) {
          seenMediaDownload.add(mc.downloadUrl);
          mediaCandidates.push(mc);
        }
      }
    } catch {
      // Ignore malformed JSON-LD block
    }
  }

  // 2. Machine-readable <link rel="alternate" type="application/*json*"> discovery
  for (const lm of html.slice(0, 32768).matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi)) {
    const tag = lm[0];
    const typeMatch = tag.match(/\btype=["']([^"']+)["']/i);
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    if (!typeMatch || !hrefMatch) continue;
    const mime = typeMatch[1].toLowerCase();
    if (!mime.includes('json')) continue;
    if (/\/wp-json\/(?:$|oembed\/)/i.test(hrefMatch[1])) continue;
    const resolved = resolveCandidateHttpUrl(hrefMatch[1], input.baseUrl);
    if (!resolved) continue;
    addChild({
      url: resolved.href,
      canonicalUrl: normalizeCanonicalSourceUrl(resolved.href),
      parentUrl: input.baseUrl,
      parentTitle: pageTitle,
      contextLabel: `${pageTitle} [alternate ${mime}]`,
      relation: 'alternate-json',
      mimeHint: 'application/json',
      structuralPriority: 82,
    });
  }

  const mainHtml = extractMainHtmlRegion(html);

  // 3. Semantic <figure> blocks carrying an explicit open license caption or license link
  for (const fm of mainHtml.matchAll(/<figure\b[^>]*>([\s\S]{1,4000}?)<\/figure>/gi)) {
    const figBlock = fm[1];
    const imgTagMatch = figBlock.match(/<img\b[^>]+>/i);
    if (!imgTagMatch) continue;
    const bestImg = pickBestImgUrlFromTag(imgTagMatch[0], input.baseUrl);
    if (!bestImg || seenMediaDownload.has(bestImg.url)) continue;
    if (BLOCKED_MEDIA_NAME_RE.test(bestImg.url)) continue;
    if ((bestImg.width > 0 && bestImg.width < 420) || (bestImg.height > 0 && bestImg.height < 260)) {
      continue;
    }
    if (bestImg.width > 0 && bestImg.height > 0 && bestImg.height > bestImg.width * 1.18) continue;

    const capMatch = figBlock.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i);
    const licenseHrefMatch = figBlock.match(
      /<a\b[^>]*href=["'](https?:\/\/(?:creativecommons\.org|rightsstatements\.org)\/[^"']+)["'][^>]*>/i
    );
    const capPlain = capMatch ? cleanPlainSnippet(capMatch[1], 320) : '';
    const hasExplicitLicenseSignal =
      Boolean(licenseHrefMatch) ||
      /\b(?:cc0|cc[\s-]*by|pdm|public[\s-]*domain|falt\s+i\s+det\s+fri|fritt\s+gjengis|gemeinfrei|domaine\s+public|allm[äa]n\s+egendom|dominio\s+p[úu]blico|nlod|open[\s-]*government[\s-]*licen[cs]e)\b/i.test(
        capPlain
      );
    if (!hasExplicitLicenseSignal) continue;

    const licCheck = normalizeOpenMediaLicense({
      rawLicense: capPlain,
      licenseUrl: licenseHrefMatch?.[1],
      allowShareAlike: input.allowShareAlike,
    });
    if (!licCheck.allowed) continue;

    const authorMatch = capPlain.match(
      /\b(?:Foto(?:graf)?|Photo(?:grapher)?|Credit|Author|Creator|By)\s*:\s*([^|•;\n]{2,90})/i
    );
    const cleanAuthor = authorMatch ? stripHtmlAndCleanCredit(authorMatch[1]) : '';
    if (!licCheck.isPublicDomain && !cleanAuthor) continue;

    const altMatch = imgTagMatch[0].match(/\balt=["']([^"']+)["']/i);
    const cleanTitle =
      cleanPlainSnippet(altMatch?.[1] || capPlain || pageTitle, 110) || pageTitle;
    if (BLOCKED_MEDIA_NAME_RE.test(cleanTitle)) continue;

    seenMediaDownload.add(bestImg.url);
    const landscapeBonus =
      bestImg.width > 0 && bestImg.height > 0 && bestImg.width >= bestImg.height ? 12 : 0;
    const pdBonus = licCheck.isPublicDomain ? 15 : 0;
    mediaCandidates.push({
      provider: 'source-graph',
      title: cleanTitle,
      downloadUrl: bestImg.url,
      sourceUrl: input.baseUrl,
      license: licCheck.canonicalLicense,
      ...(licenseHrefMatch?.[1] ? { licenseUrl: licenseHrefMatch[1] } : {}),
      ...(cleanAuthor ? { author: cleanAuthor } : {}),
      ...(bestImg.width > 0 ? { width: bestImg.width } : {}),
      ...(bestImg.height > 0 ? { height: bestImg.height } : {}),
      mimeHint: /\.png(?:[?#]|$)/i.test(bestImg.url) ? 'image/png' : 'image/jpeg',
      isPublicDomain: licCheck.isPublicDomain,
      isShareAlike: licCheck.isShareAlike,
      score: 76 + pdBonus + landscapeBonus,
    });
  }

  // 4. Substantive outbound child links inside <main>/<article>
  let baseHost = '';
  let basePath = '';
  try {
    const bu = new URL(input.baseUrl);
    baseHost = bu.hostname.toLowerCase().replace(/^www\./, '');
    basePath = bu.pathname.replace(/\/+$/, '');
  } catch {
    // Handled below
  }

  for (const am of mainHtml.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]{1,240}?)<\/a>/gi)) {
    const resolved = resolveCandidateHttpUrl(am[1], input.baseUrl);
    if (!resolved) continue;
    if (RASTER_IMAGE_EXT_RE.test(resolved.pathname)) continue;
    const anchorText = cleanPlainSnippet(am[2], 110);
    if (!anchorText || anchorText.length < 2) continue;

    const targetHost = resolved.hostname.toLowerCase().replace(/^www\./, '');
    const targetPath = resolved.pathname.replace(/\/+$/, '');
    if (targetHost === baseHost && (!targetPath || targetPath === basePath)) continue;
    // Skip shallow root or language-switcher mirrors
    if (targetPath.split('/').filter(Boolean).length < 2 && !/\.pdf$/i.test(targetPath)) continue;

    const mimeHint = inferSourceMimeTypeFromUrl(resolved.href) || 'text/html';
    let prio = 50;
    if (mimeHint === 'application/pdf') prio += 28;
    else if (mimeHint.includes('json') || mimeHint.includes('xml')) prio += 24;
    if (targetHost === baseHost && basePath && targetPath.startsWith(`${basePath}/`)) {
      prio += 16;
    }
    if (anchorText.length >= 12) prio += 6;

    addChild({
      url: resolved.href,
      canonicalUrl: normalizeCanonicalSourceUrl(resolved.href),
      parentUrl: input.baseUrl,
      parentTitle: pageTitle,
      contextLabel: anchorText,
      relation: 'main-link',
      mimeHint,
      structuralPriority: prio,
    });
  }

  // Convert <main> tables and paragraphs into a clean factual text excerpt
  const withPipeTables = mainHtml.replace(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi, (_m, rowInner) => {
    const cells: string[] = [];
    for (const cm of String(rowInner).matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)) {
      const cellTxt = cleanPlainSnippet(cm[1], 120);
      if (cellTxt) cells.push(cellTxt);
    }
    return cells.length >= 2 ? `\n| ${cells.join(' | ')} |\n` : ' ';
  });
  const mainTextExcerpt = decodeHtmlEntities(
    withPipeTables
      .replace(/<\/(?:p|li|h[1-6]|div|section|blockquote)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .split('\n')
    .map((ln) => ln.replace(/\s+/g, ' ').trim())
    .filter((ln) => ln.length >= 24 || ln.startsWith('|'))
    .join('\n')
    .slice(0, 2400)
    .trim();

  return {
    pageTitle,
    mainTextExcerpt,
    childLinks,
    mediaCandidates,
  };
}

function summarizeJsonAsTextExcerpt(root: unknown, maxChars = 2400): string {
  const lines: string[] = [];
  let visited = 0;
  const walk = (node: unknown, prefix: string, depth: number) => {
    if (depth > 5 || visited > 220 || lines.join('\n').length >= maxChars || node == null) return;
    visited++;
    if (Array.isArray(node)) {
      node.slice(0, 12).forEach((item, idx) => walk(item, `${prefix}[${idx}]`, depth + 1));
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (v === null || v === undefined || v === '') continue;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          const str = String(v).replace(/\s+/g, ' ').trim();
          if (str && str.length <= 240) {
            lines.push(`- ${prefix ? `${prefix}.` : ''}${k}: ${str}`);
          }
        } else {
          walk(v, prefix ? `${prefix}.${k}` : k, depth + 1);
        }
        if (lines.join('\n').length >= maxChars) break;
      }
    }
  };
  walk(root, '', 0);
  return lines.join('\n').slice(0, maxChars).trim();
}

export function collectWorkspaceAndRunSources(
  workspaceRoot: string,
  runId?: string,
  extraSources?: OKFSource[]
): OKFSource[] {
  const wsAbs = path.resolve(workspaceRoot);
  const collected: OKFSource[] = [];
  const seenCanon = new Set<string>();

  const pushSource = (s: OKFSource | undefined) => {
    if (!s?.resource || !/^https?:\/\//i.test(String(s.resource).trim())) return;
    if (isVertexRedirectUrl(s.resource)) return;
    const canon = normalizeCanonicalSourceUrl(s.resource);
    if (!canon || seenCanon.has(canon)) return;
    seenCanon.add(canon);
    collected.push(s);
  };

  for (const s of extraSources || []) pushSource(s);

  try {
    const resolvedRun = resolveDownstreamRunId(wsAbs, runId);
    const s1Path = path.join(wsAbs, 'runs', resolvedRun, 'stages', '01_research', 'output', 'research_summary.md');
    if (fs.existsSync(s1Path)) {
      const doc = parseOkfDocument(fs.readFileSync(s1Path, 'utf-8'));
      for (const s of Array.isArray(doc.frontmatter?.sources) ? doc.frontmatter.sources : []) {
        pushSource(s);
      }
    }
  } catch {
    // Optional run lookup
  }

  for (const sub of ['references', 'research']) {
    const dir = path.join(wsAbs, 'bundle', sub);
    if (!fs.existsSync(dir)) continue;
    for (const fn of fs.readdirSync(dir).sort()) {
      if (!fn.endsWith('.md')) continue;
      try {
        const doc = parseOkfDocument(fs.readFileSync(path.join(dir, fn), 'utf-8'));
        if (!isOkfStatusCurrent(doc.frontmatter || {})) continue;
        for (const s of Array.isArray(doc.frontmatter?.sources) ? doc.frontmatter.sources : []) {
          pushSource(s);
        }
      } catch {
        // Ignore unreadable concept file
      }
    }
  }

  return collected;
}

/**
 * Universal Top-Down Source & Media Graph Walker (`0` hardcoded domains).
 *
 * 1. Inspects verified top-level `JSON`, `GeoJSON`, `JSON-LD`, and `HTML` primary sources.
 * 2. Extracts outbound child links (`links[]`, JSON URLs, `<link rel="alternate">`, JSON-LD, `<main>` links)
 *    plus any directly embedded open-licensed media (`normalizeOpenMediaLicense`).
 * 3. Scores candidate child links via `gemini-decision-2` (`0` output tokens) for either factual
 *    deepening (`mode: 'facts'`) or open-licensed visual reference harvesting (`mode: 'media'`).
 * 4. Checks RFC 9309 `robots.txt` dynamically per origin and traverses 1 hop down (supporting
 *    `JSON`/`GeoJSON`/`JSON-LD`/`IIIF`, `HTML <main>`, and `ISO 32000 PDF` text extraction).
 */
export async function traverseVerifiedSourceGraph(options: {
  workspaceRoot: string;
  stage1Dir?: string;
  runId?: string;
  topic: string;
  sources?: OKFSource[];
  openGapSummaries?: string[];
  visualSlotSummaries?: string[];
  mode: 'facts' | 'media';
  allowShareAlike?: boolean;
  maxParentInspections?: number;
  maxLinksPerParent?: number;
  maxChildFetches?: number;
  robotsCache?: Map<string, ParsedRobotsPolicy>;
}): Promise<SourceGraphTraversalReport> {
  const wsAbs = path.resolve(options.workspaceRoot || './workspace');
  const allowShareAlike = Boolean(options.allowShareAlike);
  const robotsCache = options.robotsCache ?? new Map<string, ParsedRobotsPolicy>();
  const allSources = collectWorkspaceAndRunSources(wsAbs, options.runId, options.sources);

  const report: SourceGraphTraversalReport = {
    mode: options.mode,
    parentsInspected: 0,
    candidateChildLinksFound: 0,
    decisionEvaluatedCount: 0,
    robotsBlockedUrls: [],
    traversedRecords: [],
    unrenderedSpaTargets: [],
    mediaCandidates: [],
    decisionTokens: 0,
  };

  if (allSources.length === 0) return report;

  const existingCanonicalUrls = new Set<string>(
    allSources.map((s) => normalizeCanonicalSourceUrl(s.resource)).filter(Boolean)
  );
  const usedSourceIds = new Set<string>(
    allSources.map((s) => String(s.id || '').trim()).filter(Boolean)
  );

  // Prioritize structured JSON/GeoJSON feeds first, then primary HTML pages (skip bulk archives & direct PDFs as link parents)
  const parentPool = allSources
    .filter((s) => {
      const url = String(s.resource || '').trim();
      if (!/^https?:\/\//i.test(url) || isMultiRecordArchiveUrl(url)) return false;
      const mime = String(s.mime_type || inferSourceMimeTypeFromUrl(url) || '').toLowerCase();
      if (mime === 'application/pdf') return false;
      return true;
    })
    .sort((a, b) => {
      const aJson = /json/i.test(String(a.mime_type || a.resource || '')) ? 1 : 0;
      const bJson = /json/i.test(String(b.mime_type || b.resource || '')) ? 1 : 0;
      return bJson - aJson;
    })
    .slice(0, options.maxParentInspections ?? 8);

  const candidateMap = new Map<string, CandidateChildLink>();
  const seenMediaUrls = new Set<string>();
  const hostLastFetchMs = new Map<string, number>();

  const politeFetch = async (targetUrl: string, accept: string, maxBytes: number, timeoutMs = 6500) => {
    const allowed = await checkRobotsTxtAllowance(targetUrl, robotsCache);
    if (!allowed) {
      report.robotsBlockedUrls.push(targetUrl);
      return null;
    }
    let host = '';
    try {
      host = new URL(targetUrl).hostname.toLowerCase();
    } catch {
      return null;
    }
    const prev = hostLastFetchMs.get(host) || 0;
    const elapsed = Date.now() - prev;
    if (elapsed < 120) {
      await new Promise((r) => setTimeout(r, 120 - elapsed));
    }
    hostLastFetchMs.set(host, Date.now());

    const res = await fetch(targetUrl, {
      headers: {
        'User-Agent': OKS_TRAVERSAL_USER_AGENT,
        Accept: accept,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const contentLen = Number(res.headers.get('content-length') || 0);
    if (contentLen > maxBytes) return null;
    const ab = await res.arrayBuffer();
    if (ab.byteLength > maxBytes) return null;
    return {
      finalUrl: res.url || targetUrl,
      contentType: normalizeHttpMimeType(res.headers.get('content-type') || '') || '',
      lastModifiedHeader: res.headers.get('last-modified') || undefined,
      bytes: Buffer.from(ab),
    };
  };

  // Phase 1: Inspect top-level parent sources (Hop 0)
  for (const parentSrc of parentPool) {
    const parentUrl = String(parentSrc.resource).trim();
    const parentTitle = String(parentSrc.title || parentSrc.id || parentUrl).trim();
    try {
      const fetched = await politeFetch(
        parentUrl,
        'application/json, application/geo+json;q=0.95, application/ld+json;q=0.95, text/html;q=0.9, */*;q=0.5',
        1_800_000,
        6000
      );
      if (!fetched) continue;
      report.parentsInspected++;

      const ct = fetched.contentType || inferSourceMimeTypeFromUrl(fetched.finalUrl) || 'text/html';
      const bodyStr = fetched.bytes.toString('utf-8');
      if (ct.includes('json') || /^\s*[{[]/.test(bodyStr)) {
        try {
          const parsedJson = JSON.parse(bodyStr);
          const astOut = extractLinksAndMediaFromJsonAst({
            root: parsedJson,
            baseUrl: fetched.finalUrl,
            parentTitle,
            allowShareAlike,
            existingCanonicalUrls,
          });
          for (const cl of astOut.childLinks) {
            const prev = candidateMap.get(cl.canonicalUrl);
            if (!prev || cl.structuralPriority > prev.structuralPriority) {
              candidateMap.set(cl.canonicalUrl, cl);
            }
          }
          for (const mc of astOut.mediaCandidates) {
            if (!seenMediaUrls.has(mc.downloadUrl)) {
              seenMediaUrls.add(mc.downloadUrl);
              report.mediaCandidates.push(mc);
            }
          }
        } catch {
          // Non-JSON payload despite hint
        }
      } else if (ct.includes('html')) {
        const htmlOut = extractLinksAndMediaFromHtml({
          rawHtml: bodyStr,
          baseUrl: fetched.finalUrl,
          parentTitle,
          allowShareAlike,
          existingCanonicalUrls,
        });
        for (const cl of htmlOut.childLinks) {
          const prev = candidateMap.get(cl.canonicalUrl);
          if (!prev || cl.structuralPriority > prev.structuralPriority) {
            candidateMap.set(cl.canonicalUrl, cl);
          }
        }
        for (const mc of htmlOut.mediaCandidates) {
          if (!seenMediaUrls.has(mc.downloadUrl)) {
            seenMediaUrls.add(mc.downloadUrl);
            report.mediaCandidates.push(mc);
          }
        }
      }
    } catch {
      // Non-fatal parent inspection failure
    }
  }

  const maxLinksPerParent = Math.max(1, options.maxLinksPerParent ?? 4);
  const allEligibleCandidates = Array.from(candidateMap.values())
    .filter((c) => (options.mode === 'media' ? c.mimeHint !== 'application/pdf' : true))
    .sort((a, b) => b.structuralPriority - a.structuralPriority);
  const perParentCounts = new Map<string, number>();
  const balancedCandidates: CandidateChildLink[] = [];
  for (const cand of allEligibleCandidates) {
    const usedForParent = perParentCounts.get(cand.parentUrl) || 0;
    if (usedForParent >= maxLinksPerParent) continue;
    perParentCounts.set(cand.parentUrl, usedForParent + 1);
    balancedCandidates.push(cand);
    if (balancedCandidates.length >= 16) break;
  }
  const allCandidates = balancedCandidates;
  report.candidateChildLinksFound = candidateMap.size;

  if (allCandidates.length === 0) {
    return report;
  }

  // Phase 2: Score candidate child URLs with `gemini-decision-2` (`0` output tokens)
  let canUseDecision = false;
  try {
    const stack = resolveOksModelStack({ workspaceRoot: wsAbs });
    canUseDecision =
      Boolean(getApiKey()) &&
      (stack.decisionProvider === 'google' || stack.decisionProvider === 'openai');
  } catch {
    canUseDecision = false;
  }

  if (canUseDecision) {
    try {
      const questions: Record<string, DecisionQuestionSpec> = {};
      allCandidates.forEach((cand, idx) => {
        questions[`child_${idx}`] =
          options.mode === 'facts'
            ? {
                type: 'noul',
                instructions: `Should the research engine traverse 1 hop into child URL "${cand.url}" (linked from primary source "${cand.parentTitle}" as "${cand.contextLabel}", type=${cand.mimeHint}) for topic "${options.topic}"? Answer TRUE when this child link likely contains a primary technical/scientific/regulatory report, detailed sub-entity record, structured JSON data endpoint, or specific evidence addressing the research topic or open gaps. Answer FALSE for generic homepages, unrelated topics, promotional navigation, or low-value boilerplate.`,
                trueDescription:
                  'Substantive primary report (PDF/HTML), structured child entity record, or official JSON/data endpoint directly relevant to the topic or open gaps.',
                falseDescription:
                  'Generic navigation link, unrelated page, duplicate overview, or low-information boilerplate.',
              }
            : {
                type: 'noul',
                instructions: `Should the open-media harvester traverse 1 hop into child URL "${cand.url}" (linked from primary source "${cand.parentTitle}" as "${cand.contextLabel}") to look for open-licensed (` +
                  '`Public Domain`, `CC0`, or `CC-BY`' +
                  `) photographs of concrete physical subjects in "${options.topic}"? Answer TRUE when this child link likely points to an archive record, locality/monument page, media gallery, or JSON/IIIF asset feed showing the real physical subject. Answer FALSE for pure text statutes, legal/administrative pages, or unrelated links.`,
                trueDescription:
                  'Archive/locality record, heritage/park/facility gallery, or structured JSON/IIIF media endpoint likely holding real open-licensed photographs.',
                falseDescription:
                  'Pure text/legal document, administrative form, or unrelated navigation link.',
              };
      });

      const contextLines: string[] = [
        `Topic: ${options.topic}`,
        ...(options.openGapSummaries && options.openGapSummaries.length > 0
          ? ['Open Gaps / Conflicts:', ...options.openGapSummaries.slice(0, 8).map((g) => `- ${g}`)]
          : []),
        ...(options.visualSlotSummaries && options.visualSlotSummaries.length > 0
          ? ['Physical Visual Slots:', ...options.visualSlotSummaries.slice(0, 8).map((s) => `- ${s}`)]
          : []),
        'Candidate 1-Hop Child Links:',
        ...allCandidates.map(
          (c, i) => `${i + 1}. [child_${i}] ${c.contextLabel} -> ${c.url} (from: ${c.parentTitle})`
        ),
      ];

      const batch = await evaluateDecisions({
        workspaceRoot: wsAbs,
        ...(options.stage1Dir ? { stageDir: options.stage1Dir } : {}),
        checkpoint:
          options.mode === 'facts'
            ? '01_research_child_traversal_gate'
            : '03_open_media_child_traversal_gate',
        allowGenerativeFallback: false,
        input: contextLines.join('\n'),
        questions,
      });
      report.decisionTokens += batch.usage.totalTokens;
      report.decisionEvaluatedCount = allCandidates.length;
      allCandidates.forEach((cand, idx) => {
        cand.decisionScore = batch.answers[`child_${idx}`]?.noul ?? 0;
      });
    } catch {
      // Fallback to structural priority if Decision API call fails
      allCandidates.forEach((cand) => {
        cand.decisionScore = cand.structuralPriority >= 75 ? 0.7 : 0.45;
      });
    }
  } else {
    allCandidates.forEach((cand) => {
      cand.decisionScore = cand.structuralPriority >= 75 ? 0.72 : 0.5;
    });
  }

  const maxChildFetches = options.maxChildFetches ?? (options.mode === 'facts' ? 4 : 5);
  const selectedChildren = allCandidates
    .filter((c) => (c.decisionScore ?? 0) >= 0.58)
    .sort((a, b) => (b.decisionScore ?? 0) - (a.decisionScore ?? 0))
    .slice(0, maxChildFetches);

  // Load existing pdf_previews.json if stage1Dir is provided so traversed PDFs hydrate A2UI's built-in PDF viewer
  const pdfCachePath = options.stage1Dir
    ? path.join(options.stage1Dir, 'output', 'pdf_previews.json')
    : '';
  let pdfPreviewsMap: Record<string, any> = {};
  let pdfPreviewsDirty = false;
  if (pdfCachePath && fs.existsSync(pdfCachePath)) {
    try {
      pdfPreviewsMap = JSON.parse(fs.readFileSync(pdfCachePath, 'utf-8'));
    } catch {
      pdfPreviewsMap = {};
    }
  }

  // Phase 3: Traverse selected Hop-1 child URLs
  for (const child of selectedChildren) {
    const isPdfTarget = child.mimeHint === 'application/pdf' || /\.pdf(?:[?#]|$)/i.test(child.url);
    const maxBytes = isPdfTarget ? 12_000_000 : 2_000_000;
    try {
      const fetched = await politeFetch(
        child.url,
        isPdfTarget
          ? 'application/pdf,*/*;q=0.8'
          : 'application/json, application/ld+json;q=0.95, text/html;q=0.9, */*;q=0.5',
        maxBytes,
        isPdfTarget ? 10000 : 6500
      );
      if (!fetched) continue;

      const retrievedIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
      const ct =
        fetched.contentType ||
        inferSourceMimeTypeFromUrl(fetched.finalUrl) ||
        (isPdfTarget ? 'application/pdf' : 'text/html');

      if (ct === 'application/pdf' || fetched.bytes.subarray(0, 5).toString('latin1') === '%PDF-') {
        if (options.mode !== 'facts') continue;
        const preview = extractPdfVerificationPreview(fetched.bytes, { maxChars: 48000 });
        if (!preview.text || preview.text.trim().length < 120) continue;
        const pdfMod =
          extractPdfModifiedFromLatin1(fetched.bytes.subarray(0, 40960).toString('latin1')) ||
          (fetched.lastModifiedHeader ? new Date(fetched.lastModifiedHeader).toISOString() : undefined);
        const cleanTitle =
          child.contextLabel.length >= 10 && !/^rapport$/i.test(child.contextLabel.trim())
            ? `${child.parentTitle} — ${child.contextLabel}`
            : `${child.parentTitle} — ${path.posix.basename(new URL(fetched.finalUrl).pathname).replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ')}`;
        const srcId = generateSourceSlugId(cleanTitle, fetched.finalUrl, usedSourceIds);
        usedSourceIds.add(srcId);

        if (pdfCachePath) {
          const entry = {
            sourceId: srcId,
            url: fetched.finalUrl,
            pageCount: preview.pageCount,
            extractedChars: preview.text.length,
            truncated: preview.truncated,
            text: preview.text,
          };
          pdfPreviewsMap[srcId] = entry;
          pdfPreviewsMap[fetched.finalUrl] = entry;
          pdfPreviewsDirty = true;
        }

        report.traversedRecords.push({
          source: {
            id: srcId,
            resource: fetched.finalUrl,
            title: cleanTitle,
            mime_type: 'application/pdf',
            retrieved_at: retrievedIso,
            ...(pdfMod && !Number.isNaN(Date.parse(pdfMod))
              ? { last_modified: pdfMod.replace(/\.\d{3}Z$/, 'Z') }
              : {}),
          },
          parentUrl: child.parentUrl,
          parentTitle: child.parentTitle,
          contextLabel: child.contextLabel,
          decisionScore: child.decisionScore ?? 0.65,
          contentType: 'application/pdf',
          excerpt: preview.text.slice(0, 2400).trim(),
          charCount: preview.text.length,
        });
        continue;
      }

      const bodyStr = fetched.bytes.toString('utf-8');
      if (ct.includes('json') || /^\s*[{[]/.test(bodyStr)) {
        try {
          const parsedJson = JSON.parse(bodyStr);
          const astOut = extractLinksAndMediaFromJsonAst({
            root: parsedJson,
            baseUrl: fetched.finalUrl,
            parentTitle: child.contextLabel || child.parentTitle,
            allowShareAlike,
            existingCanonicalUrls,
          });
          for (const mc of astOut.mediaCandidates) {
            if (!seenMediaUrls.has(mc.downloadUrl)) {
              seenMediaUrls.add(mc.downloadUrl);
              report.mediaCandidates.push(mc);
            }
          }
          const excerpt = summarizeJsonAsTextExcerpt(parsedJson, 2200);
          if (options.mode === 'facts' && excerpt.length >= 80) {
            const cleanTitle = `${child.parentTitle} — ${child.contextLabel}`;
            const srcId = generateSourceSlugId(cleanTitle, fetched.finalUrl, usedSourceIds);
            usedSourceIds.add(srcId);
            report.traversedRecords.push({
              source: {
                id: srcId,
                resource: fetched.finalUrl,
                title: cleanTitle,
                mime_type: ct.includes('geo+json') ? 'application/geo+json' : 'application/json',
                retrieved_at: retrievedIso,
              },
              parentUrl: child.parentUrl,
              parentTitle: child.parentTitle,
              contextLabel: child.contextLabel,
              decisionScore: child.decisionScore ?? 0.65,
              contentType: 'application/json',
              excerpt,
              charCount: excerpt.length,
            });
          }
        } catch {
          // Ignore malformed JSON
        }
      } else if (ct.includes('html')) {
        const htmlOut = extractLinksAndMediaFromHtml({
          rawHtml: bodyStr,
          baseUrl: fetched.finalUrl,
          parentTitle: child.contextLabel || child.parentTitle,
          allowShareAlike,
          existingCanonicalUrls,
        });
        for (const mc of htmlOut.mediaCandidates) {
          if (!seenMediaUrls.has(mc.downloadUrl)) {
            seenMediaUrls.add(mc.downloadUrl);
            report.mediaCandidates.push(mc);
          }
        }
        if (htmlOut.mainTextExcerpt.length < 140) {
          report.unrenderedSpaTargets.push({
            url: fetched.finalUrl,
            parentUrl: child.parentUrl,
            contextLabel: child.contextLabel,
          });
        } else if (options.mode === 'facts') {
          const htmlMod = extractHtmlModifiedFromSnippet(bodyStr.slice(0, 49152));
          const cleanTitle = htmlOut.pageTitle || `${child.parentTitle} — ${child.contextLabel}`;
          const srcId = generateSourceSlugId(cleanTitle, fetched.finalUrl, usedSourceIds);
          usedSourceIds.add(srcId);
          report.traversedRecords.push({
            source: {
              id: srcId,
              resource: fetched.finalUrl,
              title: cleanTitle,
              mime_type: 'text/html',
              retrieved_at: retrievedIso,
              ...(htmlMod ? { last_modified: htmlMod } : {}),
            },
            parentUrl: child.parentUrl,
            parentTitle: child.parentTitle,
            contextLabel: child.contextLabel,
            decisionScore: child.decisionScore ?? 0.65,
            contentType: 'text/html',
            excerpt: htmlOut.mainTextExcerpt,
            charCount: htmlOut.mainTextExcerpt.length,
          });
        }
      }
    } catch {
      // Non-fatal child fetch error
    }
  }

  if (pdfPreviewsDirty && pdfCachePath) {
    try {
      fs.mkdirSync(path.dirname(pdfCachePath), { recursive: true });
      fs.writeFileSync(pdfCachePath, JSON.stringify(pdfPreviewsMap, null, 2), 'utf-8');
    } catch {
      // Non-fatal cache write
    }
  }

  if (options.stage1Dir && options.mode === 'facts') {
    try {
      const tracePath = path.join(options.stage1Dir, 'output', 'traversed_child_records.json');
      fs.mkdirSync(path.dirname(tracePath), { recursive: true });
      fs.writeFileSync(
        tracePath,
        JSON.stringify(
          {
            parentsInspected: report.parentsInspected,
            candidateChildLinksFound: report.candidateChildLinksFound,
            decisionEvaluatedCount: report.decisionEvaluatedCount,
            decisionTokens: report.decisionTokens,
            robotsBlockedUrls: report.robotsBlockedUrls,
            unrenderedSpaTargets: report.unrenderedSpaTargets,
            traversedRecords: report.traversedRecords.map((r) => ({
              id: r.source.id,
              url: r.source.resource,
              title: r.source.title,
              parentUrl: r.parentUrl,
              contextLabel: r.contextLabel,
              decisionScore: Number(r.decisionScore.toFixed(3)),
              contentType: r.contentType,
              charCount: r.charCount,
            })),
          },
          null,
          2
        ),
        'utf-8'
      );
    } catch {
      // Non-fatal trace write
    }
  }

  return report;
}
