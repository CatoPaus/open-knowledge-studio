import type { OKFDocument } from './document.js';
import { normalizeCanonicalSourceUrl } from './provenance.js';

/**
 * W3C Web Annotation Data Model §4.2.4 TextQuoteSelector.
 * Normative reference: https://www.w3.org/TR/annotation-model/#text-quote-selector
 */
export interface W3cTextQuoteSelector {
  type: 'TextQuoteSelector';
  exact: string;
  prefix?: string;
  suffix?: string;
}

/**
 * W3C Web Annotation Data Model §4.2.5 TextPositionSelector.
 * Normative reference: https://www.w3.org/TR/annotation-model/#text-position-selector
 */
export interface W3cTextPositionSelector {
  type: 'TextPositionSelector';
  start: number;
  end: number;
}

export interface SpanToken {
  raw: string;
  norm: string;
  start: number;
  end: number;
  page: number | null;
  isNumericAnchor: boolean;
  salienceWeight: number;
}

export interface AlignSpanOptions {
  /**
   * - `'verbatim'` (default): `google/langextract`-style strict DP + Token-LCS span grounding
   *   (`minCoverage >= 0.75`, `minDensity >= 1/3`); returns `null` when ungrounded.
   * - `'claim'`: Locates the best-supported evidence passage for a cited prose claim
   *   (verbatim quote pass first, then numeric/statutory anchor-weighted passage window).
   */
  mode?: 'verbatim' | 'claim';
  minCoverage?: number;
  minDensity?: number;
  contextChars?: number;
}

export interface SpanAlignmentResult {
  charInterval: [number, number];
  exactText: string;
  prefix: string;
  suffix: string;
  pageNumber: number | null;
  coverage: number;
  density: number;
  matchKind: 'exact' | 'fuzzy' | 'claim-evidence';
  matchedTokenCount: number;
  queryTokenCount: number;
  /** IETF RFC 5147 text/plain character range fragment (`char=<start>,<end>`). */
  rfc5147Fragment: string;
  /** WICG / W3C Scroll-To-Text-Fragment directive (`:~:text=...`). */
  textFragmentDirective: string;
  quoteSelector: W3cTextQuoteSelector;
  positionSelector: W3cTextPositionSelector;
}

export interface QuoteGroundingFinding {
  sourceId: string;
  quoteText: string;
  origin: 'source-x-quote' | 'inline-quoted-claim';
  grounded: boolean;
  alignment: SpanAlignmentResult | null;
}

export interface QuoteGroundingAuditReport {
  checkedCount: number;
  groundedCount: number;
  ungroundedCount: number;
  findings: QuoteGroundingFinding[];
}

const INVISIBLE_UNICODE_RE = /[\p{Cc}\p{Cf}]/gu;
const NON_WHITESPACE_INVISIBLE_RE = /[^\s\p{Cc}\p{Cf}]/u;

const SUB_SUPER_DIGIT_MAP: Record<string, string> = {
  '\u2080': '0',
  '\u2081': '1',
  '\u2082': '2',
  '\u2083': '3',
  '\u2084': '4',
  '\u2085': '5',
  '\u2086': '6',
  '\u2087': '7',
  '\u2088': '8',
  '\u2089': '9',
  '\u2070': '0',
  '\u00B9': '1',
  '\u00B2': '2',
  '\u00B3': '3',
  '\u2074': '4',
  '\u2075': '5',
  '\u2076': '6',
  '\u2077': '7',
  '\u2078': '8',
  '\u2079': '9',
};

const CLAIM_STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'this', 'are', 'was', 'were',
  'have', 'has', 'had', 'not', 'but', 'can', 'may', 'will', 'all', 'its',
  'into', 'than', 'also', 'such', 'under', 'over', 'between', 'through',
  'which', 'when', 'where', 'their', 'there', 'these', 'those', 'each',
]);

/**
 * Returns `true` when `text` contains only whitespace or Unicode `Cc`/`Cf` invisible
 * control/format characters (such as zero-width spaces or BOMs that `String.trim()` retains).
 * Adapted for TypeScript from `google/langextract` (`langextract/resolver.py`, Apache-2.0).
 */
export function isBlankOrInvisibleSpan(text: string): boolean {
  if (!text) return true;
  return !NON_WHITESPACE_INVISIBLE_RE.test(text);
}

/**
 * Normalizes a single word/number token for character-span alignment:
 * strips invisible `Cc`/`Cf` format chars (e.g. soft hyphens `\u00AD`, ZWSP `\u200B`),
 * folds subscript/superscript numerals (`CO₂` -> `co2`, `m²` -> `m2`),
 * canonicalizes internal comma decimals (`1,5` -> `1.5`), and NFC-lowercases.
 */
export function normalizeSpanToken(raw: string): string {
  if (!raw) return '';
  let cleaned = raw.replace(INVISIBLE_UNICODE_RE, '');
  cleaned = cleaned.replace(
    /[\u2080-\u2089\u2070\u00B9\u00B2\u00B3\u2074-\u2079]/g,
    (ch) => SUB_SUPER_DIGIT_MAP[ch] ?? ch
  );
  cleaned = cleaned.replace(/(\d),(\d)/g, '$1.$2');
  return cleaned.normalize('NFC').toLowerCase();
}

function computeTokenSalience(raw: string, norm: string): {
  isNumericAnchor: boolean;
  salienceWeight: number;
} {
  const hasDigit = /\d/.test(norm);
  if (hasDigit) {
    const digitCount = (norm.match(/\d/g) || []).length;
    return {
      isNumericAnchor: true,
      salienceWeight: digitCount >= 3 ? 4.0 : 3.2,
    };
  }
  if (CLAIM_STOPWORDS.has(norm) || norm.length <= 2) {
    return { isNumericAnchor: false, salienceWeight: 0.2 };
  }
  const strippedInvisible = raw.replace(INVISIBLE_UNICODE_RE, '');
  const isAcronym =
    strippedInvisible.length >= 2 &&
    strippedInvisible.length <= 10 &&
    /^\p{Lu}[\p{Lu}\p{N}-]+$/u.test(strippedInvisible);
  if (isAcronym) {
    return { isNumericAnchor: false, salienceWeight: 2.5 };
  }
  if (norm.length >= 8) {
    return { isNumericAnchor: false, salienceWeight: 2.0 };
  }
  if (norm.length >= 5) {
    return { isNumericAnchor: false, salienceWeight: 1.4 };
  }
  return { isNumericAnchor: false, salienceWeight: 1.0 };
}

/**
 * Tokenizes `text` into Unicode alphanumeric/decimal tokens while preserving exact
 * UTF-16 `[start, end)` character offsets into the original unmodified `text`.
 * Allows invisible soft-hyphen / zero-width-space PDF line-wrap artifacts inside a token
 * and strips `[Page N]` extraction headers from source token streams.
 */
export function tokenizeWithCharOffsets(
  text: string,
  options?: { skipPageMarkers?: boolean }
): SpanToken[] {
  if (!text || isBlankOrInvisibleSpan(text)) return [];
  const skipPages = options?.skipPageMarkers ?? false;
  const pageHeaderRanges: Array<{ start: number; end: number; pageNum: number }> = [];
  for (const pm of text.matchAll(/^\[Page\s+(\d+)\][ \t]*/gm)) {
    const s = pm.index ?? 0;
    pageHeaderRanges.push({ start: s, end: s + pm[0].length, pageNum: Number(pm[1]) || 1 });
  }

  const tokenRe =
    /[\p{L}\p{N}\u2080-\u2089\u2070\u00B9\u00B2\u00B3\u2074-\u2079]+(?:[\u00AD\u200B\u200C\u200D\uFEFF]+[\p{L}\p{N}]+)*(?:[.,][\p{N}]+)*/gu;
  const tokens: SpanToken[] = [];
  let pCursor = 0;
  let activePage: number | null = null;

  for (const m of text.matchAll(tokenRe)) {
    const start = m.index ?? 0;
    const raw = m[0];
    const end = start + raw.length;
    while (pCursor < pageHeaderRanges.length && pageHeaderRanges[pCursor].end <= start) {
      activePage = pageHeaderRanges[pCursor].pageNum;
      pCursor++;
    }
    if (
      pCursor < pageHeaderRanges.length &&
      start >= pageHeaderRanges[pCursor].start &&
      end <= pageHeaderRanges[pCursor].end
    ) {
      activePage = pageHeaderRanges[pCursor].pageNum;
      if (skipPages) continue;
    }
    const norm = normalizeSpanToken(raw);
    if (!norm) continue;
    const { isNumericAnchor, salienceWeight } = computeTokenSalience(raw, norm);
    tokens.push({ raw, norm, start, end, page: activePage, isNumericAnchor, salienceWeight });
  }

  return tokens;
}

/**
 * Expands grouped multi-token numbers (e.g., `"976 673 824"` in Norwegian registries)
 * or splits unspaced digit runs only for matching parity by indexing synthetic joined
 * numeric keys alongside primary tokens.
 */
function buildSourceTokenLookup(sourceTokens: SpanToken[]): Map<string, number[]> {
  const index = new Map<string, number[]>();
  const pushHit = (key: string, pos: number): void => {
    const existing = index.get(key);
    if (existing) existing.push(pos);
    else index.set(key, [pos]);
  };

  for (let i = 0; i < sourceTokens.length; i++) {
    pushHit(sourceTokens[i].norm, i);
    // Index 2- and 3-group space-separated integer identifiers (e.g. "976 673 824" -> "976673824")
    if (/^\d{1,4}$/.test(sourceTokens[i].norm)) {
      let acc = sourceTokens[i].norm;
      for (let k = 1; k <= 3 && i + k < sourceTokens.length; k++) {
        const nxt = sourceTokens[i + k];
        if (!/^\d{2,4}$/.test(nxt.norm) || nxt.start - sourceTokens[i + k - 1].end > 2) {
          break;
        }
        acc += nxt.norm;
        if (acc.length >= 4) {
          pushHit(acc, i);
        }
      }
    }
  }
  return index;
}

/**
 * Resolves the 1-based `[Page N]` page number enclosing `charOffset` in extracted PDF text,
 * or `null` when the source text is not page-delimited.
 */
export function resolvePageNumberAtOffset(sourceText: string, charOffset: number): number | null {
  if (!sourceText || charOffset < 0) return null;
  let currentPage: number | null = null;
  for (const m of sourceText.matchAll(/^\[Page\s+(\d+)\]/gm)) {
    const idx = m.index ?? 0;
    if (idx > charOffset) break;
    const parsed = Number(m[1]);
    if (Number.isFinite(parsed) && parsed >= 1) {
      currentPage = parsed;
    }
  }
  return currentPage;
}

/**
 * Percent-encodes a single WICG Text Fragment component, additionally escaping `-`, `,`, `&`
 * so `prefix-`, `,textEnd`, and `,-suffix` delimiters remain unambiguous.
 * Normative reference: https://wicg.github.io/scroll-to-text-fragment/
 */
export function encodeTextFragmentComponent(value: string): string {
  const collapsed = value.replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  return encodeURIComponent(collapsed)
    .replace(/-/g, '%2D')
    .replace(/,/g, '%2C')
    .replace(/&/g, '%26');
}

/**
 * Builds a WICG Scroll-To-Text-Fragment directive (`:~:text=[prefix-,]textStart[,textEnd][,-suffix]`).
 * Uses `textStart,textEnd` range syntax when `exactText` exceeds 140 characters and 10 words.
 */
export function buildTextFragmentDirective(
  exactText: string,
  prefix?: string,
  suffix?: string
): string {
  const cleanExact = exactText
    .replace(/^\[Page\s+\d+\]\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanExact) return '';

  const words = cleanExact.split(' ').filter(Boolean);
  let corePart = '';
  if (cleanExact.length > 140 && words.length >= 10) {
    const startPhrase = words.slice(0, 5).join(' ');
    const endPhrase = words.slice(-5).join(' ');
    corePart = `${encodeTextFragmentComponent(startPhrase)},${encodeTextFragmentComponent(endPhrase)}`;
  } else {
    corePart = encodeTextFragmentComponent(cleanExact);
  }
  if (!corePart) return '';

  const parts: string[] = [];
  const cleanPrefix = (prefix || '')
    .replace(/\[Page\s+\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const cleanSuffix = (suffix || '')
    .replace(/\[Page\s+\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanPrefix) {
    const pWords = cleanPrefix.split(' ').filter(Boolean).slice(-3).join(' ');
    if (pWords) parts.push(`${encodeTextFragmentComponent(pWords)}-`);
  }
  parts.push(corePart);
  if (cleanSuffix) {
    const sWords = cleanSuffix.split(' ').filter(Boolean).slice(0, 3).join(' ');
    if (sWords) parts.push(`-${encodeTextFragmentComponent(sWords)}`);
  }

  return `:~:text=${parts.join(',')}`;
}

/**
 * Attaches a WICG `#:~:text=...` fragment directive to an HTTP(S) URL while preserving
 * existing `#anchor` identifiers (`#section:~:text=...`) and skipping multi-record `#path/entry.xml` archives.
 */
export function buildTextFragmentUrl(
  baseUrl: string,
  exactText: string,
  prefix?: string,
  suffix?: string
): string {
  const trimmedUrl = (baseUrl || '').trim();
  if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) return trimmedUrl;
  if (trimmedUrl.includes(':~:text=')) return trimmedUrl;

  const hashIdx = trimmedUrl.indexOf('#');
  if (hashIdx !== -1) {
    const existingFrag = trimmedUrl.slice(hashIdx + 1);
    // Preserve multi-record archive sub-entry paths (e.g. `archive.tar.bz2#entry.xml`) untouched
    if (/\.[a-z0-9]{2,5}$/i.test(existingFrag) || existingFrag.includes('/')) {
      return trimmedUrl;
    }
  }

  const directive = buildTextFragmentDirective(exactText, prefix, suffix);
  if (!directive) return trimmedUrl;
  return hashIdx === -1 ? `${trimmedUrl}#${directive}` : `${trimmedUrl}${directive}`;
}

function finalizeSpanResult(params: {
  sourceText: string;
  charStart: number;
  charEnd: number;
  coverage: number;
  density: number;
  matchKind: 'exact' | 'fuzzy' | 'claim-evidence';
  matchedTokenCount: number;
  queryTokenCount: number;
  contextChars: number;
}): SpanAlignmentResult {
  const {
    sourceText,
    charStart,
    charEnd,
    coverage,
    density,
    matchKind,
    matchedTokenCount,
    queryTokenCount,
    contextChars,
  } = params;
  const safeStart = Math.max(0, Math.min(charStart, sourceText.length));
  const safeEnd = Math.max(safeStart, Math.min(charEnd, sourceText.length));
  const exactText = sourceText.slice(safeStart, safeEnd);
  const prefix = sourceText.slice(Math.max(0, safeStart - contextChars), safeStart);
  const suffix = sourceText.slice(safeEnd, Math.min(sourceText.length, safeEnd + contextChars));
  const pageNumber = resolvePageNumberAtOffset(sourceText, safeStart);
  const rfc5147Fragment = `char=${safeStart},${safeEnd}`;
  const textFragmentDirective = buildTextFragmentDirective(exactText, prefix, suffix);

  return {
    charInterval: [safeStart, safeEnd],
    exactText,
    prefix,
    suffix,
    pageNumber,
    coverage: Number(coverage.toFixed(4)),
    density: Number(density.toFixed(4)),
    matchKind,
    matchedTokenCount,
    queryTokenCount,
    rfc5147Fragment,
    textFragmentDirective,
    quoteSelector: {
      type: 'TextQuoteSelector',
      exact: exactText,
      ...(prefix ? { prefix } : {}),
      ...(suffix ? { suffix } : {}),
    },
    positionSelector: {
      type: 'TextPositionSelector',
      start: safeStart,
      end: safeEnd,
    },
  };
}

/**
 * Dynamic-programming Longest Common Subsequence over `queryTokens` and a candidate
 * slice of `sourceTokens[winStart..winEnd)`, snapping the returned span tightly to
 * the first and last matched source token (mirroring `LcsSpan` in `google/langextract`).
 */
function bestLcsSpanInWindow(
  queryTokens: SpanToken[],
  sourceTokens: SpanToken[],
  winStart: number,
  winEnd: number
): { matches: number; firstSrcIdx: number; lastSrcIdx: number } | null {
  const m = queryTokens.length;
  const n = winEnd - winStart;
  if (m === 0 || n <= 0) return null;

  // dpLen[j] = LCS length ending at or before source offset j (1..n)
  // dpFirst[j] = earliest matched source offset (0..n-1) for that optimal LCS
  let prevLen = new Int32Array(n + 1);
  let currLen = new Int32Array(n + 1);
  let prevFirst = new Int32Array(n + 1).fill(-1);
  let currFirst = new Int32Array(n + 1).fill(-1);

  let bestMatches = 0;
  let bestFirst = -1;
  let bestLast = -1;

  for (let i = 1; i <= m; i++) {
    const qNorm = queryTokens[i - 1].norm;
    currLen[0] = 0;
    currFirst[0] = -1;
    for (let j = 1; j <= n; j++) {
      const sNorm = sourceTokens[winStart + j - 1].norm;
      if (qNorm === sNorm) {
        const diagLen = prevLen[j - 1] + 1;
        const diagFirst = prevLen[j - 1] === 0 ? j - 1 : prevFirst[j - 1];
        currLen[j] = diagLen;
        currFirst[j] = diagFirst;
        const spanLen = j - 1 - diagFirst + 1;
        const bestSpanLen = bestLast - bestFirst + 1;
        if (
          diagLen > bestMatches ||
          (diagLen === bestMatches && diagFirst >= 0 && spanLen < bestSpanLen)
        ) {
          bestMatches = diagLen;
          bestFirst = diagFirst;
          bestLast = j - 1;
        }
      } else if (prevLen[j] >= currLen[j - 1]) {
        currLen[j] = prevLen[j];
        currFirst[j] = prevFirst[j];
      } else {
        currLen[j] = currLen[j - 1];
        currFirst[j] = currFirst[j - 1];
      }
    }
    const tmpL = prevLen;
    prevLen = currLen;
    currLen = tmpL;
    const tmpF = prevFirst;
    prevFirst = currFirst;
    currFirst = tmpF;
  }

  if (bestMatches <= 0 || bestFirst < 0 || bestLast < bestFirst) return null;
  return {
    matches: bestMatches,
    firstSrcIdx: winStart + bestFirst,
    lastSrcIdx: winStart + bestLast,
  };
}

function alignVerbatimTokens(
  queryTokens: SpanToken[],
  sourceTokens: SpanToken[],
  lookup: Map<string, number[]>,
  sourceText: string,
  minCoverage: number,
  minDensity: number,
  contextChars: number
): SpanAlignmentResult | null {
  const m = queryTokens.length;
  if (m === 0 || sourceTokens.length === 0) return null;

  // Pass 1: Fast exact contiguous normalized-token match
  const firstHits = lookup.get(queryTokens[0].norm) || [];
  for (const pos of firstHits) {
    if (pos + m > sourceTokens.length) continue;
    let allEq = true;
    for (let k = 1; k < m; k++) {
      if (sourceTokens[pos + k].norm !== queryTokens[k].norm) {
        allEq = false;
        break;
      }
    }
    if (allEq) {
      return finalizeSpanResult({
        sourceText,
        charStart: sourceTokens[pos].start,
        charEnd: sourceTokens[pos + m - 1].end,
        coverage: 1,
        density: 1,
        matchKind: 'exact',
        matchedTokenCount: m,
        queryTokenCount: m,
        contextChars,
      });
    }
  }

  // Pass 2: Candidate window clustering + DP Token-LCS alignment
  const maxWinTokens = Math.min(
    sourceTokens.length,
    Math.max(m + 6, Math.ceil(m / Math.max(0.15, minDensity)) + 6)
  );
  const anchorPositions: number[] = [];
  // Prefer rarer query tokens so windows cluster only around high-information hits
  const step = m > 24 ? Math.max(1, Math.floor(m / 16)) : 1;
  for (let qi = 0; qi < m; qi += step) {
    const hits = lookup.get(queryTokens[qi].norm);
    if (!hits || hits.length > 80) continue;
    for (const pos of hits) {
      const targetPage = sourceTokens[pos].page;
      let startIdx = Math.max(0, pos - qi - 2);
      if (targetPage !== null) {
        while (startIdx < pos && sourceTokens[startIdx].page !== targetPage) {
          startIdx++;
        }
      }
      anchorPositions.push(startIdx);
    }
  }
  if (anchorPositions.length === 0) return null;
  anchorPositions.sort((a, b) => a - b);

  const dedupedStarts: number[] = [];
  const mergeStride = Math.max(2, Math.floor(m / 3));
  for (const st of anchorPositions) {
    if (
      dedupedStarts.length === 0 ||
      st - dedupedStarts[dedupedStarts.length - 1] >= mergeStride
    ) {
      dedupedStarts.push(st);
    }
    if (dedupedStarts.length >= 64) break;
  }

  let best: {
    matches: number;
    firstSrcIdx: number;
    lastSrcIdx: number;
    coverage: number;
    density: number;
  } | null = null;

  for (const wStart of dedupedStarts) {
    let wEnd = Math.min(sourceTokens.length, wStart + maxWinTokens);
    const wPage = sourceTokens[wStart].page;
    if (wPage !== null) {
      let pageEnd = wStart + 1;
      while (pageEnd < wEnd && sourceTokens[pageEnd].page === wPage) {
        pageEnd++;
      }
      wEnd = pageEnd;
    }
    const lcs = bestLcsSpanInWindow(queryTokens, sourceTokens, wStart, wEnd);
    if (!lcs) continue;
    const spanLen = lcs.lastSrcIdx - lcs.firstSrcIdx + 1;
    const coverage = lcs.matches / m;
    const density = lcs.matches / Math.max(1, spanLen);
    if (coverage < minCoverage || density < minDensity) continue;
    if (
      !best ||
      lcs.matches > best.matches ||
      (lcs.matches === best.matches && density > best.density)
    ) {
      best = { ...lcs, coverage, density };
    }
  }

  if (!best) return null;

  // Expand end token if the final query token matched a grouped multi-token integer run (e.g. "976 673 824")
  let endTokIdx = best.lastSrcIdx;
  const lastQ = queryTokens[m - 1];
  if (/^\d{5,15}$/.test(lastQ.norm)) {
    let acc = sourceTokens[endTokIdx].norm;
    let cursor = endTokIdx;
    while (
      acc.length < lastQ.norm.length &&
      cursor + 1 < sourceTokens.length &&
      /^\d+$/.test(sourceTokens[cursor + 1].norm)
    ) {
      cursor++;
      acc += sourceTokens[cursor].norm;
      if (acc === lastQ.norm) {
        endTokIdx = cursor;
        break;
      }
    }
  }

  return finalizeSpanResult({
    sourceText,
    charStart: sourceTokens[best.firstSrcIdx].start,
    charEnd: sourceTokens[endTokIdx].end,
    coverage: best.coverage,
    density: best.density,
    matchKind: best.coverage === 1 && best.density === 1 ? 'exact' : 'fuzzy',
    matchedTokenCount: best.matches,
    queryTokenCount: m,
    contextChars,
  });
}

function expandToEnclosingSentenceBounds(
  sourceText: string,
  rawStart: number,
  rawEnd: number,
  maxExpandChars = 110
): [number, number] {
  let s = rawStart;
  const minS = Math.max(0, rawStart - maxExpandChars);
  while (s > minS) {
    const prev = sourceText[s - 1];
    if (prev === '\n' || prev === '\r') break;
    if ((prev === '.' || prev === '!' || prev === '?') && /\s/.test(sourceText[s] || '')) {
      break;
    }
    s--;
  }
  // If we hit `minS` mid-token inside a long line, snap forward to the next word boundary (never past `rawStart`)
  if (
    s === minS &&
    s > 0 &&
    /[\p{L}\p{N}]/u.test(sourceText[s - 1]) &&
    /[\p{L}\p{N}]/u.test(sourceText[s] || '')
  ) {
    let nextBoundary = s;
    while (nextBoundary < rawStart && !/\s/.test(sourceText[nextBoundary])) nextBoundary++;
    if (nextBoundary < rawStart) s = nextBoundary;
  }
  while (s < rawStart && /\s/.test(sourceText[s])) s++;
  // Never absorb a `[Page N]` marker into the highlighted sentence
  const leadingPage = sourceText.slice(s, rawStart + 16).match(/^\[Page\s+\d+\]\s*/);
  if (leadingPage) {
    s = Math.min(rawStart, s + leadingPage[0].length);
  }

  let e = rawEnd;
  const maxE = Math.min(sourceText.length, rawEnd + maxExpandChars);
  while (e < maxE) {
    const ch = sourceText[e];
    if (ch === '\n' || ch === '\r') break;
    if (ch === '.' || ch === '!' || ch === '?') {
      const nxt = sourceText[e + 1] || '';
      if (!nxt || /\s/.test(nxt)) {
        e++;
        break;
      }
    }
    e++;
  }
  // If we hit `maxE` mid-token inside a long line, snap back to the last word boundary (never before `rawEnd`)
  if (
    e === maxE &&
    e < sourceText.length &&
    /[\p{L}\p{N}]/u.test(sourceText[e - 1] || '') &&
    /[\p{L}\p{N}]/u.test(sourceText[e])
  ) {
    let prevBoundary = e;
    while (prevBoundary > rawEnd && !/\s/.test(sourceText[prevBoundary - 1])) prevBoundary--;
    if (prevBoundary > rawEnd) e = prevBoundary;
  }
  while (e > rawEnd && /\s/.test(sourceText[e - 1])) e--;
  return [s, e];
}

/**
 * Aligns `needleText` (either a verbatim extraction quote or a cited prose claim) to its
 * exact `[start, end)` character span inside `sourceText`.
 *
 * Returns `null` (`char_interval = None`) whenever the span cannot be grounded above
 * `minCoverage` / `minDensity`, enabling zero-token hallucination filtering and
 * auto-jump `<mark>` highlighting in the A2UI Studio PDF & Source Verification Reader.
 */
export function alignSpanToSource(
  needleText: string,
  sourceText: string,
  options?: AlignSpanOptions
): SpanAlignmentResult | null {
  if (isBlankOrInvisibleSpan(needleText) || isBlankOrInvisibleSpan(sourceText)) {
    return null;
  }
  const mode = options?.mode ?? 'verbatim';
  const minCoverage = options?.minCoverage ?? (mode === 'verbatim' ? 0.75 : 0.34);
  const minDensity = options?.minDensity ?? (mode === 'verbatim' ? 1 / 3 : 0.16);
  const contextChars = Math.max(16, options?.contextChars ?? 48);

  const cleanedNeedle = needleText
    .replace(/\[\^[^\]]+\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleanedNeedle) return null;

  const sourceTokens = tokenizeWithCharOffsets(sourceText, { skipPageMarkers: true });
  if (sourceTokens.length === 0) return null;
  const lookup = buildSourceTokenLookup(sourceTokens);

  if (mode === 'verbatim') {
    const queryTokens = tokenizeWithCharOffsets(cleanedNeedle);
    return alignVerbatimTokens(
      queryTokens,
      sourceTokens,
      lookup,
      sourceText,
      minCoverage,
      minDensity,
      contextChars
    );
  }

  // Mode 'claim':
  // 1. Check explicit verbatim quotes ("...", «...», “...”) inside the claim first
  for (const qm of cleanedNeedle.matchAll(/(?:"([^"]{16,280})"|«([^»]{16,280})»|“([^”]{16,280})”)/g)) {
    const inner = (qm[1] || qm[2] || qm[3] || '').trim();
    if (!inner) continue;
    const qt = tokenizeWithCharOffsets(inner);
    if (qt.length >= 3) {
      const qHit = alignVerbatimTokens(qt, sourceTokens, lookup, sourceText, 0.75, 1 / 3, contextChars);
      if (qHit) return qHit;
    }
  }

  // 2. Try high-confidence verbatim/near-verbatim match on full claim
  const allClaimTokens = tokenizeWithCharOffsets(cleanedNeedle);
  if (allClaimTokens.length === 0) return null;
  const directHit = alignVerbatimTokens(
    allClaimTokens,
    sourceTokens,
    lookup,
    sourceText,
    0.65,
    0.28,
    contextChars
  );
  if (directHit) return directHit;

  // 3. Salience-weighted sliding evidence window for paraphrased claims citing facts/numerals
  const contentTokens = allClaimTokens.filter((t) => t.salienceWeight >= 1.0);
  if (contentTokens.length === 0) return null;

  const weightByNorm = new Map<string, { weight: number; isNumeric: boolean }>();
  let totalQueryWeight = 0;
  for (const t of contentTokens) {
    if (!weightByNorm.has(t.norm)) {
      // Downweight high-frequency boilerplate words appearing > 40 times in the document
      const df = (lookup.get(t.norm) || []).length;
      if (df === 0) {
        totalQueryWeight += t.salienceWeight;
        continue;
      }
      const idfScale = df > 40 ? 0.45 : df > 15 ? 0.75 : 1.0;
      const w = t.salienceWeight * idfScale;
      weightByNorm.set(t.norm, { weight: w, isNumeric: t.isNumericAnchor });
      totalQueryWeight += t.salienceWeight;
    }
  }
  if (weightByNorm.size === 0 || totalQueryWeight <= 0) return null;

  const prefixWeightByStem = new Map<string, { norm: string; weight: number }>();
  for (const [norm, info] of weightByNorm) {
    if (!info.isNumeric && norm.length >= 9) {
      const stem8 = norm.slice(0, 8);
      if (!prefixWeightByStem.has(stem8)) {
        prefixWeightByStem.set(stem8, { norm, weight: info.weight * 0.75 });
      }
    }
  }

  const hitIndices: number[] = [];
  for (const [norm] of weightByNorm) {
    const positions = lookup.get(norm) || [];
    if (positions.length > 120) continue;
    for (const p of positions) hitIndices.push(p);
  }
  if (prefixWeightByStem.size > 0) {
    for (let si = 0; si < sourceTokens.length; si++) {
      const stNorm = sourceTokens[si].norm;
      if (stNorm.length >= 9 && !weightByNorm.has(stNorm) && prefixWeightByStem.has(stNorm.slice(0, 8))) {
        hitIndices.push(si);
      }
    }
  }
  if (hitIndices.length === 0) return null;
  hitIndices.sort((a, b) => a - b);

  const windowSpan = Math.min(34, Math.max(12, contentTokens.length * 2 + 6));
  let bestWin: {
    score: number;
    distinctMatches: number;
    numericMatches: number;
    firstIdx: number;
    lastIdx: number;
  } | null = null;

  let prevStart = -999;
  for (const anchorIdx of hitIndices) {
    const wStart = Math.max(0, anchorIdx - 3);
    if (wStart - prevStart < 2) continue;
    prevStart = wStart;
    const wEnd = Math.min(sourceTokens.length, wStart + windowSpan);
    const startPage = resolvePageNumberAtOffset(sourceText, sourceTokens[wStart].start);

    const seen = new Set<string>();
    let score = 0;
    let numericMatches = 0;
    let firstIdx = -1;
    let lastIdx = -1;

    for (let idx = wStart; idx < wEnd; idx++) {
      const tok = sourceTokens[idx];
      if (
        startPage !== null &&
        idx > wStart &&
        resolvePageNumberAtOffset(sourceText, tok.start) !== startPage
      ) {
        break;
      }
      let matchedKey: string | null = weightByNorm.has(tok.norm) ? tok.norm : null;
      let stemWeightOverride: number | null = null;
      let extraEndOffset = 0;
      if (!matchedKey && tok.norm.length >= 9) {
        const stemHit = prefixWeightByStem.get(tok.norm.slice(0, 8));
        if (stemHit) {
          matchedKey = stemHit.norm;
          stemWeightOverride = stemHit.weight;
        }
      }
      if (!matchedKey && /^\d{1,4}$/.test(tok.norm)) {
        let acc = tok.norm;
        for (let k = 1; k <= 3 && idx + k < wEnd; k++) {
          if (sourceTokens[idx + k].start - sourceTokens[idx + k - 1].end > 2) break;
          acc += sourceTokens[idx + k].norm;
          if (weightByNorm.has(acc)) {
            matchedKey = acc;
            extraEndOffset = k;
            break;
          }
        }
      }
      if (!matchedKey) continue;
      if (firstIdx === -1) firstIdx = idx;
      lastIdx = Math.max(lastIdx, idx + extraEndOffset);
      if (!seen.has(matchedKey)) {
        seen.add(matchedKey);
        const info = weightByNorm.get(matchedKey)!;
        score += stemWeightOverride ?? info.weight;
        if (info.isNumeric) numericMatches++;
      }
    }

    const distinctMatches = seen.size;
    if (firstIdx === -1 || lastIdx < firstIdx) continue;
    const meetsEvidenceBar =
      distinctMatches >= 3 ||
      (numericMatches >= 1 && distinctMatches >= 2) ||
      (contentTokens.length <= 2 && distinctMatches === contentTokens.length);
    if (!meetsEvidenceBar) continue;

    const spanToks = lastIdx - firstIdx + 1;
    const compactnessBonus = 1 + Math.min(0.25, distinctMatches / Math.max(4, spanToks));
    const windowRawSlice = sourceText.slice(
      sourceTokens[firstIdx].start,
      Math.min(sourceText.length, sourceTokens[lastIdx].end + 40)
    );
    const tocLeaderPenalty = /\.{5,}/.test(windowRawSlice) ? 0.55 : 1.0;
    const weightedScore = score * compactnessBonus * tocLeaderPenalty;

    if (!bestWin || weightedScore > bestWin.score) {
      bestWin = {
        score: weightedScore,
        distinctMatches,
        numericMatches,
        firstIdx,
        lastIdx,
      };
    }
  }

  if (!bestWin) return null;
  const rawStart = sourceTokens[bestWin.firstIdx].start;
  const rawEnd = sourceTokens[bestWin.lastIdx].end;
  const [sentStart, sentEnd] = expandToEnclosingSentenceBounds(sourceText, rawStart, rawEnd);
  const coverage = Math.min(1, bestWin.distinctMatches / Math.max(1, contentTokens.length));
  const density = Math.min(
    1,
    bestWin.distinctMatches / Math.max(1, bestWin.lastIdx - bestWin.firstIdx + 1)
  );
  if (coverage < minCoverage && bestWin.numericMatches === 0 && bestWin.distinctMatches < 3) {
    return null;
  }

  return finalizeSpanResult({
    sourceText,
    charStart: sentStart,
    charEnd: sentEnd,
    coverage,
    density,
    matchKind: 'claim-evidence',
    matchedTokenCount: bestWin.distinctMatches,
    queryTokenCount: contentTokens.length,
    contextChars,
  });
}

/**
 * Zero-token audit of verbatim quotes (`sources[].x-okstudio-quote` and inline `"..."` / `«...»` quotes
 * bound to `[^id]` footnotes) against available local/cached source texts (`pdfPreviewsByUrl`,
 * `bundle/references/*.md`, or ingested local corpora).
 */
export function auditOkfQuoteSpanGrounding(
  doc: OKFDocument,
  sourceTextsByIdOrUrl: Record<string, string>
): QuoteGroundingAuditReport {
  const findings: QuoteGroundingFinding[] = [];
  const sources = Array.isArray(doc.frontmatter?.sources) ? doc.frontmatter.sources : [];

  const lookupSourceText = (srcId: string, rawUrl?: string): string | undefined => {
    if (srcId && sourceTextsByIdOrUrl[srcId]) return sourceTextsByIdOrUrl[srcId];
    if (rawUrl) {
      if (sourceTextsByIdOrUrl[rawUrl]) return sourceTextsByIdOrUrl[rawUrl];
      const canon = normalizeCanonicalSourceUrl(rawUrl);
      if (canon && sourceTextsByIdOrUrl[canon]) return sourceTextsByIdOrUrl[canon];
      const noHash = rawUrl.split('#')[0];
      if (noHash && sourceTextsByIdOrUrl[noHash]) return sourceTextsByIdOrUrl[noHash];
    }
    return undefined;
  };

  for (const src of sources) {
    const sid = String(src.id || src.resource || '').trim();
    if (!sid) continue;
    const srcRec = src as unknown as Record<string, unknown>;
    const rawQuoteVal = srcRec['x-okstudio-quote'] ?? srcRec['x-quote'];
    const xQuote = typeof rawQuoteVal === 'string' ? rawQuoteVal.trim() : '';
    if (!xQuote) continue;
    const rawUrl = String(src.url || src.resource || '').trim();
    const fullText = lookupSourceText(sid, rawUrl);
    if (!fullText) continue;
    const alignment = alignSpanToSource(xQuote, fullText, { mode: 'verbatim' });
    findings.push({
      sourceId: sid,
      quoteText: xQuote,
      origin: 'source-x-quote',
      grounded: alignment !== null,
      alignment,
    });
  }

  const body = doc.body || '';
  const srcById = new Map(
    sources
      .filter((s) => typeof s.id === 'string' && s.id.trim().length > 0)
      .map((s) => [String(s.id), s])
  );
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || /^\[\^[^\]]+\]:/.test(trimmed)) continue;
    const fnIds = [...trimmed.matchAll(/\[\^([^\]]+)\]/g)].map((m) => m[1].trim());
    if (fnIds.length !== 1) continue;
    const srcId = fnIds[0];
    const srcObj = srcById.get(srcId);
    if (!srcObj) continue;
    const rawUrl = String(srcObj.url || srcObj.resource || '').trim();
    const fullText = lookupSourceText(srcId, rawUrl);
    if (!fullText) continue;

    for (const qm of trimmed.matchAll(/(?:"([^"]{24,300})"|«([^»]{24,300})»|“([^”]{24,300})”)/g)) {
      const quoteText = (qm[1] || qm[2] || qm[3] || '').trim();
      if (!quoteText || quoteText.split(/\s+/).length < 4) continue;
      const alignment = alignSpanToSource(quoteText, fullText, { mode: 'verbatim' });
      findings.push({
        sourceId: srcId,
        quoteText,
        origin: 'inline-quoted-claim',
        grounded: alignment !== null,
        alignment,
      });
    }
  }

  const groundedCount = findings.filter((f) => f.grounded).length;
  return {
    checkedCount: findings.length,
    groundedCount,
    ungroundedCount: findings.length - groundedCount,
    findings,
  };
}
