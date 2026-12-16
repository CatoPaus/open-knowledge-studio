import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { executeWithRetryAndFallback, resolveOksModelStack } from '../interactions/index.js';
import {
  alignSpanToSource,
  appendBundleLog,
  decodeHtmlEntities,
  extractPdfVerificationPreview,
  isBlankOrInvisibleSpan,
  regenerateBundleIndexes,
  resolvePageNumberAtOffset,
  serializeOkfDocument,
  transliterateNordicAscii,
  truncateSlugAtWordBoundary,
} from '../okf/index.js';
import type {
  OKFDocument,
  OKFSource,
  PdfVerificationPreview,
  SpanAlignmentResult,
} from '../okf/index.js';

export interface LangExtractRawCharInterval {
  start_pos?: number | null;
  end_pos?: number | null;
  start?: number | null;
  end?: number | null;
}

export interface LangExtractRawExtraction {
  extraction_class?: string;
  extraction_text?: string;
  char_interval?: LangExtractRawCharInterval | [number, number] | null;
  alignment_status?: string | null;
  attributes?: Record<string, unknown> | null;
}

export interface LangExtractAnnotatedDocument {
  document_id?: string;
  title?: string;
  source_url?: string;
  text?: string;
  extractions?: LangExtractRawExtraction[];
}

export interface GroundedCorpusChunk {
  chunkIndex: number;
  charStart: number;
  charEnd: number;
  pageStart: number | null;
  pageEnd: number | null;
  text: string;
}

export interface GroundedSpanExtraction {
  extractionClass: string;
  verbatimQuote: string;
  summaryFact: string;
  attributes?: Record<string, string | number | boolean>;
  alignment: SpanAlignmentResult;
}

export interface IngestCorpusOptions {
  inputPath: string;
  workspaceRoot?: string;
  bundleRoot?: string;
  title?: string;
  sourceUrl?: string;
  promptInstructions?: string;
  slug?: string;
  tags?: string[];
  chunkMaxChars?: number;
  chunkOverlapChars?: number;
  maxChunks?: number;
  dryRun?: boolean;
  offlineDeterministic?: boolean;
}

export interface IngestCorpusResult {
  mode:
    | 'langextract-jsonl'
    | 'local-document-llm'
    | 'local-document-deterministic'
    | 'dry-run';
  filesProcessed: number;
  referencePathsWritten: string[];
  totalCandidateExtractions: number;
  groundedExtractions: number;
  droppedUngroundedExtractions: number;
  chunksPlanned: number;
  tokensUsed: number;
  modelUsed?: string;
  previewCachePath?: string;
}

const INGEST_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: 'object',
  properties: {
    extractions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          extractionClass: {
            type: 'string',
            description:
              'Short category slug or label (e.g. "requirement", "metric", "definition", "entity", "deadline").',
          },
          verbatimQuote: {
            type: 'string',
            description:
              'EXACT character-for-character substring copied directly from the source chunk without paraphrasing or ellipsis.',
          },
          summaryFact: {
            type: 'string',
            description:
              'Concise single-sentence factual statement grounded strictly in verbatimQuote.',
          },
        },
        required: ['extractionClass', 'verbatimQuote', 'summaryFact'],
      },
    },
  },
  required: ['extractions'],
};

function makeSafeConceptSlug(raw: string, fallback = 'ingested-source'): string {
  const ascii = transliterateNordicAscii(raw)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return truncateSlugAtWordBoundary(ascii || fallback, 56) || fallback;
}

function stripHtmlToPlainText(html: string): string {
  const withoutScripts = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const blockNewlined = withoutScripts.replace(
    /<\/?(?:p|div|section|article|header|footer|aside|li|tr|h[1-6]|br|hr|blockquote|pre)\b[^>]*>/gi,
    '\n'
  );
  const tagStripped = blockNewlined.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(tagStripped)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Splits a long document into overlapping paragraph/sentence-aligned chunks while
 * preserving exact `[charStart, charEnd)` character offsets and `[Page N]` metadata.
 */
export function chunkDocumentForGroundedExtraction(
  text: string,
  options?: { maxChars?: number; overlapChars?: number }
): GroundedCorpusChunk[] {
  const clean = text || '';
  if (isBlankOrInvisibleSpan(clean)) return [];
  const maxChars = Math.max(600, options?.maxChars ?? 6000);
  const overlapChars = Math.max(0, Math.min(Math.floor(maxChars / 3), options?.overlapChars ?? 320));

  const chunks: GroundedCorpusChunk[] = [];
  let cursor = 0;
  let chunkIndex = 0;

  while (cursor < clean.length) {
    let end = Math.min(clean.length, cursor + maxChars);
    if (end < clean.length) {
      const windowStart = Math.max(cursor + Math.floor(maxChars * 0.55), end - 900);
      const tailSlice = clean.slice(windowStart, end);
      const paraBreak = tailSlice.lastIndexOf('\n\n');
      if (paraBreak !== -1) {
        end = windowStart + paraBreak + 2;
      } else {
        const lineBreak = tailSlice.lastIndexOf('\n');
        if (lineBreak !== -1) {
          end = windowStart + lineBreak + 1;
        } else {
          const sentBreak = Math.max(
            tailSlice.lastIndexOf('. '),
            tailSlice.lastIndexOf('! '),
            tailSlice.lastIndexOf('? ')
          );
          if (sentBreak !== -1) {
            end = windowStart + sentBreak + 2;
          } else {
            const spaceBreak = tailSlice.lastIndexOf(' ');
            if (spaceBreak !== -1) end = windowStart + spaceBreak + 1;
          }
        }
      }
    }
    if (end <= cursor) {
      end = Math.min(clean.length, cursor + maxChars);
    }

    const slice = clean.slice(cursor, end);
    if (!isBlankOrInvisibleSpan(slice)) {
      chunks.push({
        chunkIndex: chunkIndex++,
        charStart: cursor,
        charEnd: end,
        pageStart: resolvePageNumberAtOffset(clean, cursor),
        pageEnd: resolvePageNumberAtOffset(clean, Math.max(cursor, end - 1)),
        text: slice,
      });
    }

    if (end >= clean.length) break;
    let nextCursor = Math.max(cursor + 1, end - overlapChars);
    while (nextCursor < end && !/\s/.test(clean[nextCursor - 1] || '')) {
      nextCursor++;
    }
    cursor = nextCursor < end ? nextCursor : end;
  }

  return chunks;
}

/**
 * Parses `google/langextract` `.jsonl` (`lx.io.save_annotated_documents`) or `.json` exports.
 */
export function parseLangExtractJsonOrJsonl(rawContent: string): LangExtractAnnotatedDocument[] {
  const trimmed = (rawContent || '').replace(/^\uFEFF/, '').trim();
  if (!trimmed) return [];

  const isAnnotatedDocShape = (v: unknown): v is LangExtractAnnotatedDocument =>
    Boolean(v) &&
    typeof v === 'object' &&
    !Array.isArray(v) &&
    Array.isArray((v as Record<string, unknown>).extractions);

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const whole = JSON.parse(trimmed) as unknown;
      if (Array.isArray(whole)) {
        return whole.filter(isAnnotatedDocShape);
      }
      if (isAnnotatedDocShape(whole)) {
        return [whole];
      }
      if (
        whole &&
        typeof whole === 'object' &&
        Array.isArray((whole as Record<string, unknown>).documents)
      ) {
        return ((whole as Record<string, unknown>).documents as unknown[]).filter(
          isAnnotatedDocShape
        );
      }
    } catch {
      // Fall through to line-delimited JSONL parsing
    }
  }

  const docs: LangExtractAnnotatedDocument[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const ln = line.trim();
    if (!ln) continue;
    try {
      const parsed = JSON.parse(ln) as unknown;
      if (isAnnotatedDocShape(parsed)) {
        docs.push(parsed);
      }
    } catch {
      // Ignore non-JSON comment/blank lines
    }
  }
  return docs;
}

function extractRawIntervalTuple(
  rawInterval: LangExtractRawExtraction['char_interval']
): [number, number] | null {
  if (!rawInterval) return null;
  if (Array.isArray(rawInterval) && rawInterval.length === 2) {
    const s = Number(rawInterval[0]);
    const e = Number(rawInterval[1]);
    if (Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e > s) {
      return [Math.floor(s), Math.floor(e)];
    }
    return null;
  }
  if (typeof rawInterval === 'object') {
    const rec = rawInterval as LangExtractRawCharInterval;
    const s = rec.start_pos ?? rec.start;
    const e = rec.end_pos ?? rec.end;
    if (typeof s === 'number' && typeof e === 'number' && Number.isFinite(s) && Number.isFinite(e) && s >= 0 && e > s) {
      return [Math.floor(s), Math.floor(e)];
    }
  }
  return null;
}

function formatAttributesInline(attrs?: Record<string, unknown> | null): string {
  if (!attrs || typeof attrs !== 'object') return '';
  const pairs: string[] = [];
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === '') continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      const cleanK = k.trim();
      const cleanV = String(v).replace(/\s+/g, ' ').trim();
      if (cleanK && cleanV) pairs.push(`${cleanK}: ${cleanV}`);
    }
  }
  return pairs.length > 0 ? ` (${pairs.slice(0, 4).join('; ')})` : '';
}

function extractDeterministicSalientSpans(fullText: string, maxItems = 20): GroundedSpanExtraction[] {
  const candidates: Array<{ text: string; cls: string; score: number }> = [];
  const rawSentences = fullText
    .replace(/^\[Page\s+\d+\]\s*/gm, '')
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.replace(/\s+/g, ' ').trim())
    .filter((s) => s.length >= 28 && s.length <= 320);

  const seenNorm = new Set<string>();
  for (const sent of rawSentences) {
    const key = sent.toLowerCase();
    if (seenNorm.has(key)) continue;
    seenNorm.add(key);

    const hasStatute = /(?:§|\bArt(?:icle|\.)|\bCFR\b|\bISO\b|\bRegulation\b)/i.test(sent);
    const digitMatches = sent.match(/\d+(?:[.,]\d+)?/g) || [];
    const hasObligation = /\b(?:shall|must|required|prohibited)\b/i.test(sent);

    let score = 0;
    let cls = 'fact';
    if (hasStatute) {
      score += 4;
      cls = 'regulation';
    }
    if (hasObligation) {
      score += 2.5;
      if (cls === 'fact') cls = 'requirement';
    }
    if (digitMatches.length > 0) {
      score += Math.min(3.5, digitMatches.length * 1.4);
      if (cls === 'fact') cls = 'metric';
    }
    if (score <= 0 && candidates.length >= 6) continue;
    candidates.push({ text: sent, cls, score: score + Math.min(1, sent.length / 220) });
  }

  candidates.sort((a, b) => b.score - a.score);
  const selected = candidates.slice(0, maxItems);
  const out: GroundedSpanExtraction[] = [];

  for (const cand of selected) {
    const alignment = alignSpanToSource(cand.text, fullText, { mode: 'verbatim', minCoverage: 0.8 });
    if (!alignment) continue;
    out.push({
      extractionClass: cand.cls,
      verbatimQuote: alignment.exactText.replace(/\s+/g, ' ').trim(),
      summaryFact: cand.text.endsWith('.') || cand.text.endsWith('!') || cand.text.endsWith('?')
        ? cand.text
        : `${cand.text}.`,
      alignment,
    });
  }

  out.sort((a, b) => a.alignment.charInterval[0] - b.alignment.charInterval[0]);
  return out;
}

function extractFirstJsonObject(raw: string): string {
  const trimmed = (raw || '').trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return candidate.slice(firstBrace, lastBrace + 1);
  }
  return candidate;
}

function saveIngestedPreviewToWorkspaceCache(
  workspaceRoot: string,
  baseResourceUri: string,
  preview: PdfVerificationPreview
): string {
  const configDir = path.join(workspaceRoot, '_config');
  fs.mkdirSync(configDir, { recursive: true });
  const cachePath = path.join(configDir, 'ingested_previews.json');
  let existing: Record<string, PdfVerificationPreview> = {};
  if (fs.existsSync(cachePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cachePath, 'utf-8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        existing = parsed as Record<string, PdfVerificationPreview>;
      }
    } catch {
      existing = {};
    }
  }
  const cleanKey = baseResourceUri.split('#')[0];
  existing[cleanKey] = preview;
  fs.writeFileSync(cachePath, JSON.stringify(existing, null, 2) + '\n', 'utf-8');
  return cachePath;
}

function writeGroundedExtractionsToOkfReference(params: {
  bundleRoot: string;
  slug: string;
  title: string;
  baseResourceUri: string;
  mimeType: string;
  sha256: string;
  producerActor: string;
  tags: string[];
  extractions: GroundedSpanExtraction[];
}): string {
  const {
    bundleRoot,
    slug,
    title,
    baseResourceUri,
    mimeType,
    sha256,
    producerActor,
    tags,
    extractions,
  } = params;

  const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const refsDir = path.join(bundleRoot, 'references');
  fs.mkdirSync(refsDir, { recursive: true });

  const cleanBase = baseResourceUri.split('#')[0];
  const sources: OKFSource[] = [];
  const grouped = new Map<string, Array<{ ext: GroundedSpanExtraction; srcId: string }>>();

  extractions.forEach((ext, idx) => {
    const srcId = `span-${idx + 1}`;
    const [charStart, charEnd] = ext.alignment.charInterval;
    const pageNum = ext.alignment.pageNumber;
    const spanUri = `${cleanBase}#char=${charStart},${charEnd}`;
    const pageLabel = pageNum ? `, Page ${pageNum}` : '';
    const cleanQuote = ext.alignment.exactText.replace(/\s+/g, ' ').trim();

    sources.push({
      id: srcId,
      resource: spanUri,
      title: `${title}${pageLabel} (char ${charStart}..${charEnd})`,
      mime_type: mimeType,
      retrieved_at: nowIso,
      'x-okstudio-content-sha256': sha256,
      'x-okstudio-char-interval': `${charStart}..${charEnd}`,
      ...(pageNum ? { 'x-okstudio-page': pageNum } : {}),
      'x-okstudio-quote': cleanQuote.slice(0, 360),
    });

    const clsKey = (ext.extractionClass || 'fact').trim() || 'fact';
    const bucket = grouped.get(clsKey) || [];
    bucket.push({ ext, srcId });
    grouped.set(clsKey, bucket);
  });

  const bodyLines: string[] = [
    `# ${title}`,
    '',
    `Character-grounded primary source extractions verified against SHA-256 \`${sha256.slice(0, 16)}…\` (${extractions.length} grounded spans).`,
    '',
  ];

  for (const [cls, items] of grouped.entries()) {
    const heading = cls.charAt(0).toUpperCase() + cls.slice(1).replace(/[_-]+/g, ' ');
    bodyLines.push(`## ${heading}`);
    bodyLines.push('');
    for (const { ext, srcId } of items) {
      const [cs, ce] = ext.alignment.charInterval;
      const locBadge = ext.alignment.pageNumber
        ? `[Page ${ext.alignment.pageNumber}, char ${cs}..${ce}]`
        : `[char ${cs}..${ce}]`;
      const summaryClean = ext.summaryFact.replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();
      const quoteClean = ext.verbatimQuote.replace(/\s+/g, ' ').replace(/"/g, "'").trim();
      const attrSuffix = formatAttributesInline(ext.attributes);
      const statement =
        summaryClean && summaryClean.toLowerCase() !== quoteClean.toLowerCase()
          ? `${summaryClean}${attrSuffix} — verbatim: "${quoteClean}" ${locBadge}. [^${srcId}]`
          : `"${quoteClean}"${attrSuffix} ${locBadge}. [^${srcId}]`;
      bodyLines.push(`- ${statement}`);
    }
    bodyLines.push('');
  }

  bodyLines.push('## Footnotes');
  bodyLines.push('');
  for (const s of sources) {
    bodyLines.push(`[^${s.id}]: ${s.title} (${s.resource})`);
  }

  const okfDoc: OKFDocument = {
    hasFrontmatter: true,
    frontmatter: {
      type: 'Reference',
      title,
      status: 'stable',
      tags: Array.from(new Set(['span-grounded', ...tags])).slice(0, 12),
      generated: {
        by: producerActor,
        at: nowIso,
      },
      verified: [
        {
          by: 'oks-span-grounder/1.0',
          at: nowIso,
        },
      ],
      sources,
    },
    body: bodyLines.join('\n').trim() + '\n',
  };

  const outPath = path.join(refsDir, `${slug}.md`);
  fs.writeFileSync(outPath, serializeOkfDocument(okfDoc), 'utf-8');
  return outPath;
}

/**
 * Ingests either:
 * 1. A `google/langextract` `.jsonl` / `.json` `AnnotatedDocument` export (`0` LLM tokens), or
 * 2. Local private documents (`.pdf`, `.md`, `.txt`, `.html`, or a directory of files) via
 *    chunked Gemini 4 `/v1beta/interactions` extraction (or deterministic `--offline` mode),
 * enforcing strict DP + Token-LCS `charInterval` grounding (`alignment === null` hallucinations
 * are dropped automatically) and writing conformant OKF v0.3 `workspace/bundle/references/*.md` files.
 */
export async function ingestCorpusToOkfBundle(
  options: IngestCorpusOptions
): Promise<IngestCorpusResult> {
  const resolvedInput = path.resolve(options.inputPath);
  if (!fs.existsSync(resolvedInput)) {
    throw new Error(`Ingest input path does not exist: ${resolvedInput}`);
  }

  const workspaceRoot = path.resolve(options.workspaceRoot || './workspace');
  const bundleRoot = path.resolve(options.bundleRoot || path.join(workspaceRoot, 'bundle'));
  const maxChars = Math.max(600, options.chunkMaxChars ?? 6000);
  const overlapChars = Math.max(0, options.chunkOverlapChars ?? 320);
  const maxChunks = Math.max(1, options.maxChunks ?? 24);

  const stat = fs.statSync(resolvedInput);
  const inputFiles = stat.isDirectory()
    ? fs
        .readdirSync(resolvedInput, { withFileTypes: true })
        .filter(
          (e) =>
            e.isFile() &&
            /\.(?:jsonl|json|pdf|md|txt|html|htm)$/i.test(e.name) &&
            !e.name.startsWith('.')
        )
        .map((e) => path.join(resolvedInput, e.name))
        .sort((a, b) => a.localeCompare(b))
    : [resolvedInput];

  if (inputFiles.length === 0) {
    throw new Error(`No supported files (.jsonl, .json, .pdf, .md, .txt, .html) found in ${resolvedInput}`);
  }

  let totalCandidates = 0;
  let totalGrounded = 0;
  let totalDropped = 0;
  let totalChunksPlanned = 0;
  let totalTokens = 0;
  let lastModelUsed: string | undefined;
  let previewCachePath: string | undefined;
  let resolvedMode: IngestCorpusResult['mode'] = options.dryRun
    ? 'dry-run'
    : options.offlineDeterministic
      ? 'local-document-deterministic'
      : 'local-document-llm';
  const writtenPaths: string[] = [];

  for (const filePath of inputFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const baseStem = path.basename(filePath, ext);

    // Mode A: google/langextract .jsonl / .json AnnotatedDocument bridge (0 LLM tokens)
    if (ext === '.jsonl' || ext === '.json') {
      const rawText = fs.readFileSync(filePath, 'utf-8');
      const lxDocs = parseLangExtractJsonOrJsonl(rawText);
      if (lxDocs.length === 0) {
        throw new Error(
          `File ${filePath} did not contain any LangExtract AnnotatedDocument objects with an "extractions" array.`
        );
      }
      resolvedMode = options.dryRun ? 'dry-run' : 'langextract-jsonl';

      lxDocs.forEach((lxDoc, docIdx) => {
        const docText = typeof lxDoc.text === 'string' ? lxDoc.text : '';
        const rawExtractions = Array.isArray(lxDoc.extractions) ? lxDoc.extractions : [];
        const docId = lxDoc.document_id || (lxDocs.length > 1 ? `${baseStem}-${docIdx + 1}` : baseStem);
        const docTitle =
          (inputFiles.length === 1 && lxDocs.length === 1 && options.title) ||
          lxDoc.title ||
          `LangExtract Grounded Reference — ${docId}`;
        const slug =
          (inputFiles.length === 1 && lxDocs.length === 1 && options.slug
            ? makeSafeConceptSlug(options.slug)
            : makeSafeConceptSlug(docId));
        const baseUri = (
          options.sourceUrl ||
          lxDoc.source_url ||
          `urn:oks:source:${slug}`
        ).trim();

        const groundedItems: GroundedSpanExtraction[] = [];
        for (const item of rawExtractions) {
          totalCandidates++;
          const extText = String(item.extraction_text || '').trim();
          if (!extText) {
            totalDropped++;
            continue;
          }
          const tuple = extractRawIntervalTuple(item.char_interval);
          let alignment: SpanAlignmentResult | null = null;

          if (docText) {
            // If LangExtract marked char_interval = None, honor its ungrounded rejection immediately
            if (item.char_interval === null) {
              totalDropped++;
              continue;
            }
            if (tuple && tuple[1] <= docText.length) {
              const directSlice = docText.slice(tuple[0], tuple[1]);
              if (!isBlankOrInvisibleSpan(directSlice)) {
                alignment = alignSpanToSource(directSlice, docText, { mode: 'verbatim' });
              }
            }
            if (!alignment) {
              alignment = alignSpanToSource(extText, docText, {
                mode: 'verbatim',
                minCoverage: 0.75,
              });
            }
          } else if (tuple) {
            // Document text omitted from compact JSONL, but LangExtract verified non-null [start_pos, end_pos]
            alignment = {
              charInterval: tuple,
              exactText: extText,
              prefix: '',
              suffix: '',
              pageNumber: null,
              coverage: 1,
              density: 1,
              matchKind: 'exact',
              matchedTokenCount: 1,
              queryTokenCount: 1,
              rfc5147Fragment: `char=${tuple[0]},${tuple[1]}`,
              textFragmentDirective: '',
              quoteSelector: { type: 'TextQuoteSelector', exact: extText },
              positionSelector: { type: 'TextPositionSelector', start: tuple[0], end: tuple[1] },
            };
          }

          if (!alignment) {
            totalDropped++;
            continue;
          }

          totalGrounded++;
          const cleanAttrs: Record<string, string | number | boolean> = {};
          if (item.attributes && typeof item.attributes === 'object') {
            for (const [ak, av] of Object.entries(item.attributes)) {
              if (typeof av === 'string' || typeof av === 'number' || typeof av === 'boolean') {
                cleanAttrs[ak] = av;
              }
            }
          }
          groundedItems.push({
            extractionClass: String(item.extraction_class || 'entity').trim() || 'entity',
            verbatimQuote: extText,
            summaryFact: extText,
            ...(Object.keys(cleanAttrs).length > 0 ? { attributes: cleanAttrs } : {}),
            alignment,
          });
        }

        if (options.dryRun || groundedItems.length === 0) {
          return;
        }

        const sha256 = crypto
          .createHash('sha256')
          .update(docText || JSON.stringify(lxDoc), 'utf-8')
          .digest('hex');

        if (docText) {
          previewCachePath = saveIngestedPreviewToWorkspaceCache(workspaceRoot, baseUri, {
            sha256,
            byteLength: Buffer.byteLength(docText, 'utf-8'),
            pageCount: 1,
            extractedChars: docText.length,
            truncated: false,
            isScannedImageOnly: false,
            text: docText,
          });
        }

        const outPath = writeGroundedExtractionsToOkfReference({
          bundleRoot,
          slug,
          title: docTitle,
          baseResourceUri: baseUri,
          mimeType: 'text/plain',
          sha256,
          producerActor: 'oks-langextract-bridge/1.0',
          tags: ['langextract', ...(options.tags || [])],
          extractions: groundedItems.slice(0, 40),
        });
        writtenPaths.push(outPath);
      });
      continue;
    }

    // Mode B: Local Document (.pdf, .md, .txt, .html)
    const rawBytes = fs.readFileSync(filePath);
    let fullText = '';
    let mimeType = 'text/plain';
    let previewObj: PdfVerificationPreview;

    if (ext === '.pdf') {
      mimeType = 'application/pdf';
      previewObj = extractPdfVerificationPreview(rawBytes, {
        maxChars: 160000,
        maxPages: 150,
      });
      if (previewObj.isScannedImageOnly || isBlankOrInvisibleSpan(previewObj.text)) {
        throw new Error(
          `PDF ${filePath} has no extractable text layer (scanned image-only PDF).`
        );
      }
      fullText = previewObj.text;
    } else if (ext === '.html' || ext === '.htm') {
      mimeType = 'text/html';
      fullText = stripHtmlToPlainText(rawBytes.toString('utf-8'));
      previewObj = {
        sha256: crypto.createHash('sha256').update(rawBytes).digest('hex'),
        byteLength: rawBytes.length,
        pageCount: 1,
        extractedChars: fullText.length,
        truncated: false,
        isScannedImageOnly: false,
        text: fullText,
      };
    } else {
      mimeType = ext === '.md' ? 'text/markdown' : 'text/plain';
      fullText = rawBytes.toString('utf-8').replace(/^\uFEFF/, '').trim();
      previewObj = {
        sha256: crypto.createHash('sha256').update(rawBytes).digest('hex'),
        byteLength: rawBytes.length,
        pageCount: 1,
        extractedChars: fullText.length,
        truncated: false,
        isScannedImageOnly: false,
        text: fullText,
      };
    }

    const chunks = chunkDocumentForGroundedExtraction(fullText, {
      maxChars,
      overlapChars,
    }).slice(0, maxChunks);
    totalChunksPlanned += chunks.length;

    if (options.dryRun) {
      resolvedMode = 'dry-run';
      continue;
    }

    const docTitle =
      (inputFiles.length === 1 && options.title) ||
      `Grounded Source Reference — ${baseStem.replace(/[_-]+/g, ' ')}`;
    const slug =
      inputFiles.length === 1 && options.slug
        ? makeSafeConceptSlug(options.slug)
        : makeSafeConceptSlug(baseStem);
    const baseUri = (options.sourceUrl || `urn:oks:source:${slug}`).trim();

    let groundedExtractions: GroundedSpanExtraction[] = [];

    if (options.offlineDeterministic) {
      resolvedMode = 'local-document-deterministic';
      const det = extractDeterministicSalientSpans(fullText, 24);
      totalCandidates += det.length;
      totalGrounded += det.length;
      groundedExtractions = det;
    } else {
      resolvedMode = 'local-document-llm';
      const stack = resolveOksModelStack({ workspaceRoot });
      const customFocus = (options.promptInstructions || '').trim();
      const seenSpanKeys = new Set<string>();

      for (const chunk of chunks) {
        const promptText = [
          'You are a strict verbatim span-grounding extractor.',
          'Extract the highest-value factual claims, quantitative metrics, statutory/contractual obligations, definitions, and named entities from the SOURCE CHUNK below.',
          ...(customFocus ? [`EXTRACTION FOCUS: ${customFocus}`] : []),
          'HARD RULES:',
          '1. `verbatimQuote` MUST be copied character-for-character from SOURCE CHUNK (12 to 240 characters, no ellipsis "...", no paraphrasing, no bracket edits). Any non-verbatim quote is rejected automatically by a deterministic LCS span aligner.',
          '2. Do NOT extract `[Page N]` headers themselves.',
          '3. Keep `summaryFact` concise, accurate, and in the same language as the document.',
          '4. Return at most 10 high-signal extractions for this chunk.',
          '',
          `SOURCE CHUNK (${chunk.chunkIndex + 1}/${chunks.length}, chars ${chunk.charStart}..${chunk.charEnd}):`,
          '"""',
          chunk.text,
          '"""',
        ].join('\n');

        const { result, usedModel } = await executeWithRetryAndFallback(
          {
            model: stack.lightModel,
            promptText,
            thinkingLevel: 'LOW',
            maxOutputTokens: 8192,
            includeThoughts: false,
            useGoogleSearch: false,
            outputFormat: 'json',
            outputJsonSchema: INGEST_RESPONSE_SCHEMA,
          },
          2,
          'LOW'
        );

        lastModelUsed = usedModel;
        totalTokens += result.usage.totalTokens;

        let parsedChunk: { extractions?: Array<Record<string, unknown>> } = {};
        try {
          parsedChunk = JSON.parse(extractFirstJsonObject(result.text)) as {
            extractions?: Array<Record<string, unknown>>;
          };
        } catch {
          parsedChunk = {};
        }

        const rawItems = Array.isArray(parsedChunk.extractions) ? parsedChunk.extractions : [];
        for (const rawItem of rawItems) {
          totalCandidates++;
          const verbatimQuote = String(rawItem.verbatimQuote || '').trim();
          const summaryFact = String(rawItem.summaryFact || verbatimQuote).trim();
          const extractionClass = String(rawItem.extractionClass || 'fact').trim() || 'fact';
          if (!verbatimQuote || verbatimQuote.length < 8) {
            totalDropped++;
            continue;
          }

          // Align inside the chunk first for O(chunk) precision, then map or verify on fullText
          const chunkAlign = alignSpanToSource(verbatimQuote, chunk.text, {
            mode: 'verbatim',
            minCoverage: 0.75,
          });
          let fullAlign: SpanAlignmentResult | null = null;
          if (chunkAlign) {
            const absStart = chunk.charStart + chunkAlign.charInterval[0];
            const absEnd = chunk.charStart + chunkAlign.charInterval[1];
            const exactSlice = fullText.slice(absStart, absEnd);
            fullAlign = alignSpanToSource(exactSlice, fullText, { mode: 'verbatim' });
          } else {
            fullAlign = alignSpanToSource(verbatimQuote, fullText, {
              mode: 'verbatim',
              minCoverage: 0.75,
            });
          }

          if (!fullAlign) {
            totalDropped++;
            continue;
          }

          const spanKey = `${fullAlign.charInterval[0]}:${fullAlign.charInterval[1]}`;
          if (seenSpanKeys.has(spanKey)) continue;
          seenSpanKeys.add(spanKey);

          totalGrounded++;
          groundedExtractions.push({
            extractionClass,
            verbatimQuote: fullAlign.exactText.replace(/\s+/g, ' ').trim(),
            summaryFact,
            alignment: fullAlign,
          });
        }
      }
    }

    if (groundedExtractions.length === 0) {
      continue;
    }

    groundedExtractions.sort(
      (a, b) => a.alignment.charInterval[0] - b.alignment.charInterval[0]
    );

    previewCachePath = saveIngestedPreviewToWorkspaceCache(workspaceRoot, baseUri, previewObj);

    const outPath = writeGroundedExtractionsToOkfReference({
      bundleRoot,
      slug,
      title: docTitle,
      baseResourceUri: baseUri,
      mimeType,
      sha256: previewObj.sha256,
      producerActor:
        resolvedMode === 'local-document-deterministic'
          ? 'oks-corpus-ingest-deterministic/1.0'
          : `oks-corpus-ingest/${lastModelUsed || 'gemini-4'}`,
      tags: ['local-corpus', ...(options.tags || [])],
      extractions: groundedExtractions.slice(0, 40),
    });
    writtenPaths.push(outPath);
  }

  if (!options.dryRun && writtenPaths.length > 0) {
    regenerateBundleIndexes(bundleRoot);
    for (const wp of writtenPaths) {
      const relId = path
        .relative(bundleRoot, wp)
        .replace(/\\/g, '/')
        .replace(/\.md$/i, '');
      appendBundleLog(
        bundleRoot,
        'Update',
        relId,
        options.title || path.basename(wp, '.md'),
        `Ingested span-grounded OKF Reference (${totalGrounded}/${totalCandidates} spans verified, ${totalDropped} ungrounded dropped)`
      );
    }
  }

  return {
    mode: resolvedMode,
    filesProcessed: inputFiles.length,
    referencePathsWritten: writtenPaths,
    totalCandidateExtractions: totalCandidates,
    groundedExtractions: totalGrounded,
    droppedUngroundedExtractions: totalDropped,
    chunksPlanned: totalChunksPlanned,
    tokensUsed: totalTokens,
    ...(lastModelUsed ? { modelUsed: lastModelUsed } : {}),
    ...(previewCachePath ? { previewCachePath } : {}),
  };
}
