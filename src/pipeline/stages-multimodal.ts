import * as fs from 'fs';
import * as path from 'path';

import { DEFAULT_ICM_LOCALE, DEFAULT_LOCKED_VOICE_VERBATIM_STYLE, type DecisionQuestionSpec, type FlashTtsAudioQaTelemetry, type FlashTtsDialogueTurn, GEMINI_FLASH_TTS_MODEL, GEMINI_NANO_BANANA_MODEL, INTERACTIONS_API_URL, type InteractionUsageTelemetry, type IcmLocalePack, type NanoBananaReferenceImageInput, VOICES_API_URL, buildExternalHttpTtsUrl, detectMediaMimeAndExtension, ensureWorkspaceLockedVoice, evaluateDecisions, executeWithRetryAndFallback, generateExternalHttpTtsAudio, generateFlashTtsAudioInteraction, generateNanoBananaImageInteraction, getApiKey, getPrebuiltStudioVoiceProfile, inferBcp47LanguageCode, isCustomVoiceId, isGeminiTtsNativelySupported, isPrebuiltStudioVoiceName, loadStagePromptContract, loadWorkspaceLocale, normalizeBcp47Tag, parseWavMetadata, renderPromptTemplate, resolveOksModelStack, sanitizeStyleForLockedVoice } from '../interactions/index.js';
import { alignSpanToSource, parseOkfDocument } from '../okf/index.js';
import { detectIcmDomainMode } from '../viz/index.js';
import { type NormalizedA2uiDialogueTurn, type NormalizedA2uiFlowDiagram, generateA2uiSurface, normalizeStage2ForA2ui } from '../a2ui/index.js';
import { loadWorkspaceLayers } from './layers.js';
import { prepareTextForStudioTts, resolveDownstreamRunId } from './prosody.js';

export interface VisualReferenceAttribution {
  license: string;
  title?: string;
  author?: string;
  owner?: string;
  sourceUrl?: string;
}

export interface VisualReferenceLicenseRecord {
  file: string;
  slots?: string[] | '*';
  license?: string;
  title?: string;
  author?: string;
  owner?: string;
  sourceUrl?: string;
  notes?: string;
  livingArtistStyleImitation?: boolean;
}

export interface VisualReferenceLicenseDecision {
  allowed: boolean;
  normalizedLicense: string;
  reason: string;
  attribution?: VisualReferenceAttribution;
}

export interface VerifiedVisualReferenceAsset {
  file: string;
  fullPath: string;
  slots: string[] | '*';
  mimeType: string;
  dataBase64: string;
  attribution: VisualReferenceAttribution;
}

export interface Stage3VisualManifestItem {
  slotId: string;
  moduleNumber: number;
  title: string;
  caption: string;
  fileName: string;
  relativePath: string;
  mimeType: string;
  bytes: number;
  aspectRatio: string;
  imageSize: string;
  hasTopologyGuidance?: boolean;
  groundedFactsCount?: number;
  referenceAttribution?: VisualReferenceAttribution;
}

const PUBLIC_DOMAIN_LICENSES = new Set([
  'CC0',
  'CC0-1.0',
  'PUBLIC-DOMAIN',
  'PUBLIC DOMAIN',
  'PDM',
  'PDM-1.0',
  'US-GOV-PD',
  'US-GOV',
]);

const ATTRIBUTION_OPEN_LICENSES = new Set([
  'CC-BY-4.0',
  'CC-BY-3.0',
  'CC-BY-2.5',
  'CC-BY-2.0',
  'CC-BY',
  'CC-BY-SA-4.0',
  'CC-BY-SA-3.0',
  'CC-BY-SA-2.0',
  'CC-BY-SA',
  'NLOD-2.0',
  'NLOD',
  'OGL-V3.0',
  'OGL-3.0',
]);

/**
 * Deterministic copyright & EU AI Act Art. 53(1)(c) license gate for Stage 3 multimodal
 * visual reference seeds (`workspace/assets/open_license_manifest.json`).
 *
 * Strictly permits ONLY:
 * 1. `first-party` assets with explicit `owner` attestation,
 * 2. Public-domain works (`CC0-1.0`, `Public-Domain`, `US-Gov-PD`), or
 * 3. Derivative-permitting open licenses (`CC-BY*`, `CC-BY-SA*`, `NLOD-2.0`, `OGL-v3.0`)
 *    carrying mandatory `author` and `https://` `sourceUrl` attribution.
 *
 * Hard-blocks unlabeled files, `All Rights Reserved`, `-ND` (NoDerivatives), `-NC` (NonCommercial),
 * and living-artist style-imitation prompts.
 */
export function verifyVisualReferenceLicense(
  record: VisualReferenceLicenseRecord
): VisualReferenceLicenseDecision {
  if (!record || typeof record !== 'object') {
    return {
      allowed: false,
      normalizedLicense: 'UNLICENSED',
      reason: 'Missing license record — defaults to All Rights Reserved.',
    };
  }
  const combinedNotes = `${record.title || ''} ${record.notes || ''} ${record.author || ''}`;
  if (
    record.livingArtistStyleImitation === true ||
    /\b(?:in the style of|style of artist|imitate artist)\b/i.test(combinedNotes)
  ) {
    return {
      allowed: false,
      normalizedLicense: 'STYLE-IMITATION-BLOCKED',
      reason: 'Living-artist style imitation is blocked by enterprise IP governance.',
    };
  }

  const rawLic = String(record.license || '').trim();
  if (!rawLic) {
    return {
      allowed: false,
      normalizedLicense: 'UNLICENSED',
      reason: 'Empty license field — unlabeled media defaults to All Rights Reserved.',
    };
  }

  const upper = rawLic.toUpperCase().replace(/\s+/g, '-');
  if (/(?:^|-)ND(?:-|$)|NODERIV/i.test(upper)) {
    return {
      allowed: false,
      normalizedLicense: upper,
      reason: `NoDerivatives license (${rawLic}) prohibits derivative image-to-image synthesis.`,
    };
  }
  if (/(?:^|-)NC(?:-|$)|NONCOMMERCIAL/i.test(upper)) {
    return {
      allowed: false,
      normalizedLicense: upper,
      reason: `NonCommercial license (${rawLic}) is blocked for commercial-safe enterprise bundles.`,
    };
  }

  if (upper === 'FIRST-PARTY' || upper === 'FIRST_PARTY' || upper === 'OWNED') {
    const owner = String(record.owner || record.author || '').trim();
    if (!owner) {
      return {
        allowed: false,
        normalizedLicense: 'FIRST-PARTY',
        reason: 'First-party visual reference requires a non-empty "owner" attestation.',
      };
    }
    return {
      allowed: true,
      normalizedLicense: 'First-Party',
      reason: 'Verified first-party owned asset.',
      attribution: {
        license: 'First-Party',
        owner,
        ...(record.title ? { title: String(record.title).trim() } : {}),
        ...(record.sourceUrl && /^https?:\/\//i.test(record.sourceUrl.trim())
          ? { sourceUrl: record.sourceUrl.trim() }
          : {}),
      },
    };
  }

  if (PUBLIC_DOMAIN_LICENSES.has(upper) || PUBLIC_DOMAIN_LICENSES.has(rawLic.toUpperCase())) {
    const canonicalPd = upper === 'PUBLIC-DOMAIN' ? 'Public Domain' : upper;
    return {
      allowed: true,
      normalizedLicense: canonicalPd,
      reason: 'Verified public-domain / CC0 derivative-permitting work.',
      attribution: {
        license: canonicalPd,
        ...(record.author ? { author: String(record.author).trim() } : {}),
        ...(record.title ? { title: String(record.title).trim() } : {}),
        ...(record.sourceUrl && /^https?:\/\//i.test(record.sourceUrl.trim())
          ? { sourceUrl: record.sourceUrl.trim() }
          : {}),
      },
    };
  }

  if (ATTRIBUTION_OPEN_LICENSES.has(upper)) {
    const author = String(record.author || '').trim();
    const sourceUrl = String(record.sourceUrl || '').trim();
    if (!author || !/^https?:\/\//i.test(sourceUrl)) {
      return {
        allowed: false,
        normalizedLicense: upper,
        reason: `Open attribution license (${upper}) requires both non-empty "author" and an HTTP(S) "sourceUrl".`,
      };
    }
    return {
      allowed: true,
      normalizedLicense: upper,
      reason: 'Verified open-attribution derivative-permitting license.',
      attribution: {
        license: upper,
        author,
        sourceUrl,
        ...(record.title ? { title: String(record.title).trim() } : {}),
      },
    };
  }

  return {
    allowed: false,
    normalizedLicense: upper,
    reason: `Unrecognized or proprietary license (${rawLic}) — blocked by default.`,
  };
}

/**
 * Loads machine-verified open-licensed or first-party reference images from
 * `workspace/assets/open_license_manifest.json` (ignoring any unmanifested or non-compliant files).
 */
export function loadVerifiedWorkspaceVisualReferences(workspacePath: string): {
  assets: VerifiedVisualReferenceAsset[];
  rejected: Array<{ file: string; reason: string }>;
} {
  const assetsDir = path.join(path.resolve(workspacePath), 'assets');
  const manifestPath = path.join(assetsDir, 'open_license_manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return { assets: [], rejected: [] };
  }
  let rawEntries: VisualReferenceLicenseRecord[] = [];
  try {
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8').replace(/^\uFEFF/, ''));
    if (Array.isArray(parsed)) rawEntries = parsed;
    else if (Array.isArray(parsed?.assets)) rawEntries = parsed.assets;
  } catch (err: any) {
    return {
      assets: [],
      rejected: [{ file: 'open_license_manifest.json', reason: `Invalid JSON: ${err?.message || String(err)}` }],
    };
  }

  const verified: VerifiedVisualReferenceAsset[] = [];
  const rejected: Array<{ file: string; reason: string }> = [];

  for (const entry of rawEntries) {
    const relFile = String(entry?.file || '').trim();
    if (!relFile) continue;
    const safePath = path.resolve(assetsDir, relFile);
    const relCheck = path.relative(assetsDir, safePath);
    if (relCheck.startsWith('..') || path.isAbsolute(relCheck)) {
      rejected.push({ file: relFile, reason: 'Asset path escapes workspace/assets/ sandbox.' });
      continue;
    }
    const decision = verifyVisualReferenceLicense(entry);
    if (!decision.allowed || !decision.attribution) {
      rejected.push({ file: relFile, reason: decision.reason });
      continue;
    }
    if (!fs.existsSync(safePath) || !fs.statSync(safePath).isFile()) {
      rejected.push({ file: relFile, reason: 'Referenced image file not found on disk.' });
      continue;
    }
    const st = fs.statSync(safePath);
    if (st.size <= 0 || st.size > 8 * 1024 * 1024) {
      rejected.push({ file: relFile, reason: 'Image size must be between 1 B and 8 MiB.' });
      continue;
    }
    const buf = fs.readFileSync(safePath);
    const det = detectMediaMimeAndExtension(buf, undefined, 'image');
    if (!det.mimeType.startsWith('image/')) {
      rejected.push({ file: relFile, reason: `Unsupported image binary format (${det.mimeType}).` });
      continue;
    }
    const slotsSpec: string[] | '*' =
      entry.slots === '*'
        ? '*'
        : Array.isArray(entry.slots) && entry.slots.length > 0
          ? entry.slots.map((s) => String(s || '').trim()).filter(Boolean)
          : '*';
    verified.push({
      file: relFile,
      fullPath: safePath,
      slots: slotsSpec,
      mimeType: det.mimeType,
      dataBase64: buf.toString('base64'),
      attribution: decision.attribution,
    });
  }

  return { assets: verified, rejected };
}

/**
 * Strips registry IDs, statutory codes, URLs, and footnotes from a physical fact or diagram node
 * so `gemini-nano-banana-3` receives structural/spatial reality without text-rendering triggers.
 */
export function sanitizeVisualFactForTextFreeCanvas(raw: string): string {
  let out = String(raw || '')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^\[Page\s+\d+\]\s*/gim, ' ')
    .replace(/\[\^[^\]]+\]/g, ' ')
    .replace(/\[\^[A-Za-z0-9_\-]*$/g, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\$(?:[^$]{1,40})\$/g, (m) => m.slice(1, -1).replace(/[\\{}^_]/g, ''))
    .replace(/\b(?:[A-Z]{2,6}-)?(?:ISO|IEC|EN|ASTM|NFPA|IEEE|NIST)\s+\d{3,6}(?:[-:]\d{1,4})*\b/g, ' ')
    .replace(/\([^()]{0,48}\b(?:\d{4,}|\d{3}\s+\d{3}\s+\d{3})\b[^()]*\)/g, ' ')
    .replace(/\(\s*[§¶]+\s*\d+[A-Za-z0-9.,\s–\-]*\)/g, ' ')
    .replace(/[§¶]+\s*\d+[A-Za-z0-9.-]*/g, ' ')
    .replace(/\b\d{1,3}\.\s*°\s*[NSEWØV]\b/gi, ' ')
    .replace(/\b\d{3}\s+\d{3}\s+\d{3}\b/g, ' ')
    .replace(/\b\d{5,}\b/g, ' ')
    .replace(/\(\s*(?:[A-Z]{2,6}\s*)?\d{4}\/\d+\s*\)/g, ' ')
    .replace(/\(\s*[,;:\-–.\s]*(?:[A-Za-z]{1,4}\.?\s+)?(?:[,;:\-–.\s]|\b\d{1,2}\b)+\s*\)/g, ' ')
    .replace(/\(\s*[,;:\-–.\s]*\)/g, ' ')
    .replace(/\|(?:\s*:?-{2,}:?\s*\|)+/g, ' ')
    .replace(/\s*\|\s*/g, '; ')
    .replace(/(?:;\s*){2,}/g, '; ')
    .replace(/[*_`#]+/g, '')
    .replace(/^[\s,;:\-–.)\]]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (out.length > 215) {
    const cut = out.slice(0, 215);
    const spIdx = cut.lastIndexOf(' ');
    out = (spIdx > 140 ? cut.slice(0, spIdx) : cut).replace(/[,;:\-–(\[]+$/, '').trim();
  }
  return out;
}

/**
 * Translates a verified Stage 2 `FlowDiagram` AST into pure text-free spatial composition
 * guidance ("Facts & Topology, Not Copyrighted Pixels" — Idea-Expression Dichotomy).
 */
export function buildTextFreeTopologyVisualGuidance(
  diagram?: NormalizedA2uiFlowDiagram | null
): string {
  if (!diagram || !Array.isArray(diagram.nodes) || diagram.nodes.length < 2) {
    return '';
  }
  const nodeLabelById = new Map<string, string>();
  for (const n of diagram.nodes.slice(0, 8)) {
    const rawLabel = [n.title, n.subtitle].filter(Boolean).join(' ');
    const clean = sanitizeVisualFactForTextFreeCanvas(rawLabel)
      .replace(/\([^)]{0,40}\b\d{4,}\b[^)]*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (clean) nodeLabelById.set(n.id, clean);
  }
  if (nodeLabelById.size < 2) return '';

  const axisDesc =
    diagram.direction === 'TD' || diagram.direction === 'TB'
      ? 'structured spatial progression from foreground/upper zone to lower/downstream zone'
      : 'clear spatial progression from left to right across the scene';

  const edgeChains: string[] = [];
  if (Array.isArray(diagram.edges)) {
    for (const e of diagram.edges.slice(0, 7)) {
      const fromL = nodeLabelById.get(e.from);
      const toL = nodeLabelById.get(e.to);
      if (fromL && toL && fromL !== toL) {
        edgeChains.push(`${fromL} -> ${toL}`);
      }
    }
  }
  const summaryBody =
    edgeChains.length > 0
      ? edgeChains.join('; ')
      : Array.from(nodeLabelById.values()).join(' -> ');

  return `Verified Spatial & Structural Topology (${axisDesc}; depict as physical structures, landforms, equipment, or visual zones with strictly zero text labels, letters, or numbers): ${summaryBody}`;
}

/**
 * Uses the zero-token DP + Token-LCS `alignSpanToSource(..., { mode: 'claim' })` aligner to pull
 * module-specific physical, dimensional, and environmental facts from cached ISO 32000-1 PDFs
 * (`pdf_previews.json` + `ingested_previews.json`) and Open-Data `bundle/references/*.md` files.
 */
export function extractSpanGroundedVisualFactsForSlot(params: {
  slotQuery: string;
  sourceCorpusTexts: string[];
  maxFacts?: number;
  excludeKeys?: Set<string>;
}): string[] {
  const { slotQuery, sourceCorpusTexts, maxFacts = 4, excludeKeys } = params;
  const cleanQuery = String(slotQuery || '').replace(/\s+/g, ' ').trim();
  if (!cleanQuery || sourceCorpusTexts.length === 0) return [];

  const buildFactWords = (text: string): string[] =>
    (text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) || []);
  const overlapsChosenWords = (candWords: string[], refWordsList: string[][]): boolean => {
    if (candWords.length < 4) return false;
    const candSet = new Set(candWords);
    for (const refW of refWordsList) {
      if (refW.length < 4) continue;
      let shared = 0;
      for (const w of refW) {
        if (candSet.has(w)) shared++;
      }
      const denom = Math.min(candSet.size, new Set(refW).size);
      if (denom > 0 && shared / denom >= 0.65) return true;
    }
    return false;
  };

  const scored: Array<{ fact: string; key: string; words: string[]; score: number }> = [];
  const seenKeys = new Set<string>(excludeKeys ? Array.from(excludeKeys) : []);
  const priorWordSets: string[][] = Array.from(seenKeys)
    .filter((k) => k.startsWith('w:'))
    .map((k) => k.slice(2).split(' ').filter(Boolean));

  for (const srcText of sourceCorpusTexts) {
    if (!srcText || srcText.length < 40) continue;
    const hit = alignSpanToSource(cleanQuery, srcText, { mode: 'claim' });
    if (!hit || hit.matchedTokenCount < 2) continue;
    const sanitized = sanitizeVisualFactForTextFreeCanvas(hit.exactText);
    if (sanitized.length < 28 || sanitized.length > 260) continue;
    if (/\.{4,}/.test(sanitized)) continue;
    // Reject residual Mermaid diagram edges/nodes/subgraphs if present inside plain text
    if (
      /-->|---|\bsubgraph\b|\bflowchart\s+(?:TD|TB|LR|RL)\b|\b[A-Za-z0-9_]+\s*[\[({]\s*"/.test(
        hit.exactText
      ) ||
      /-->|---|\bsubgraph\b|\bflowchart\s+(?:TD|TB|LR|RL)\b/i.test(sanitized)
    ) {
      continue;
    }

    // Boost passages carrying physical dimensions, quantities, or spatial/material geometry
    const hasPhysicalUnit =
      /\b\d+(?:[.,]\d+)?\s*(?:m|km|cm|mm|ft|mi|yd|yards?|meters?|metres?|m2|m3|m²|m³|km²|barg|bar|Pa|MPa|MW|kW|GW|Mt|kt|t|kg|°C|°F)\b/i.test(
        sanitized
      );
    // Reject digit-dense Table-of-Contents / hierarchical section outlines / map-legend number runs or all-caps entity registries
    const bareNumberCount = (sanitized.match(/\b\d+\b/g) || []).length;
    if (bareNumberCount >= 9) continue;
    if (bareNumberCount >= 5 && !hasPhysicalUnit) continue;
    if (/(?:\b\d+\.\d+(?:\.\d+)+\b[\s\S]{0,40}){2,}/.test(sanitized)) continue;
    if (/\b(?:\d+\s+){3,}\d+\b/.test(sanitized)) continue;
    if (/\b[A-Z]{2,}(?:\s+[A-Z]{2,}){3,}\b/.test(sanitized)) continue;

    const dedupeKey = sanitized.toLowerCase().slice(0, 72);
    const words = buildFactWords(sanitized);
    if (seenKeys.has(dedupeKey)) continue;
    if (overlapsChosenWords(words, priorWordSets)) continue;
    seenKeys.add(dedupeKey);
    priorWordSets.push(words);

    const score =
      hit.matchedTokenCount * 1.4 +
      hit.coverage * 4.0 +
      (hasPhysicalUnit ? 2.8 : 0);
    scored.push({ fact: sanitized, key: dedupeKey, words, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const chosen: Array<{ fact: string; key: string; words: string[]; score: number }> = [];
  const chosenWordSets: string[][] = [];
  for (const item of scored) {
    if (chosen.length >= maxFacts) break;
    if (overlapsChosenWords(item.words, chosenWordSets)) continue;
    chosen.push(item);
    chosenWordSets.push(item.words);
  }
  if (excludeKeys) {
    for (const c of chosen) {
      excludeKeys.add(c.key);
      if (c.words.length >= 4) {
        excludeKeys.add(`w:${Array.from(new Set(c.words)).slice(0, 18).join(' ')}`);
      }
    }
  }
  return chosen.map((s) => s.fact);
}

/**
 * 2b. Optional Phase 4 Stage 3 Visual Synthesis Runner (`prompts/03_visuals.md` -> `gemini-nano-banana-3`).
 * Generates `overview` + `module_XX` illustrations in `stages/03_visuals/output/` with true binary
 * MIME/extension fidelity (`.jpg` / `.png` / `.webp`), writes `visuals_manifest.json` + `thinking_trace.md`,
 * updates `meta.stage3Telemetry`, and automatically hydrates `a2ui.html` & `a2ui_studio.html`.
 */
export async function runStage3Flow(input: {
  workspaceRoot: string;
  runId?: string;
  promptName?: string;
  promptDir?: string;
  slotIds?: string[];
  concurrency?: number;
  dryRun?: boolean;
  artifactDir?: string;
  openBrowser?: boolean;
}): Promise<{
  success: boolean;
  runId: string;
  outputDir: string;
  slotCount: number;
  manifestPath?: string;
  a2uiHtmlPath?: string;
  artifactHtmlPath?: string;
  items: Stage3VisualManifestItem[];
  usage: InteractionUsageTelemetry;
  dryRun?: boolean;
}> {
  const workspacePath = path.resolve(input.workspaceRoot || './workspace');
  const resolvedRunId = resolveDownstreamRunId(workspacePath, input.runId);
  const runDir = path.join(workspacePath, 'runs', resolvedRunId);
  const stage2Path = path.join(runDir, 'stages', '02_script', 'output', 'script_draft.json');
  if (!fs.existsSync(stage2Path)) {
    throw new Error(
      `Stage 2 artifact not found at ${stage2Path}. Run 'npm run cli:stage2 -- ${resolvedRunId}' before Stage 3.`
    );
  }

  const promptName = input.promptName || '03_visuals';
  const contract = loadStagePromptContract(promptName, input.promptDir || './prompts');
  const resolvedModel = contract.model || GEMINI_NANO_BANANA_MODEL;
  const aspectRatio = contract.aspectRatio || '16:9';
  const rawImageSize = String(contract.imageSize || '1K').trim();
  const imageSize =
    /nano-banana-3/i.test(resolvedModel) && /^512(?:px)?$/i.test(rawImageSize)
      ? '1K'
      : rawImageSize || '1K';
  if (imageSize !== rawImageSize && rawImageSize) {
    console.log(
      `[Stage 3 Notice]: ${resolvedModel} requires minimum imageSize "1K" (clamping "${rawImageSize}" -> "1K").`
    );
  }
  const concurrency = Math.max(1, Math.min(4, input.concurrency ?? 2));

  const workspaceLocale = loadWorkspaceLocale(workspacePath);
  const rawStage2 = JSON.parse(fs.readFileSync(stage2Path, 'utf-8')) as Record<string, unknown>;
  const stage2Norm = normalizeStage2ForA2ui(rawStage2, resolvedRunId, workspaceLocale);
  const isAnalysis = detectIcmDomainMode(rawStage2, stage2Norm.quiz.length, stage2Norm.title) === 'analysis';
  const { globalIdentity, workspaceContext, toneGuide } = loadWorkspaceLayers(workspacePath);

  // Hydrate enterprise-safe visual grounding corpora ("Facts & Topology, Not Copyrighted Pixels"):
  // 1. Cached ISO 32000-1 PDF text previews (`pdf_previews.json` + `ingested_previews.json`)
  // 2. Pre-verified Open-Data / ingested `workspace/bundle/references/*.md` concepts
  const sourceCorpusTexts: string[] = [];
  const loadPreviewTextsFromJson = (jsonPath: string) => {
    if (!fs.existsSync(jsonPath)) return;
    try {
      const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        for (const prev of Object.values(parsed) as Array<Record<string, unknown>>) {
          if (prev && typeof prev.text === 'string' && prev.text.trim().length >= 60) {
            sourceCorpusTexts.push(prev.text);
          }
        }
      }
    } catch {
      // Ignore malformed preview cache
    }
  };
  loadPreviewTextsFromJson(path.join(runDir, 'stages', '01_research', 'output', 'pdf_previews.json'));
  loadPreviewTextsFromJson(path.join(workspacePath, '_config', 'ingested_previews.json'));

  const stripMarkdownNonProseBlocksForVisualCorpus = (md: string): string =>
    String(md || '')
      .replace(/<!--[\s\S]*?-->/g, '\n')
      .replace(/```[\s\S]*?```/g, '\n')
      .replace(/^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*(?::?-{2,}:?\s*\|?)?\s*$/gm, '');

  const refsDir = path.join(workspacePath, 'bundle', 'references');
  if (fs.existsSync(refsDir)) {
    try {
      for (const entry of fs.readdirSync(refsDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
        const rawRef = fs.readFileSync(path.join(refsDir, entry.name), 'utf-8');
        const refDoc = parseOkfDocument(rawRef);
        if (refDoc.frontmatter?.status === 'deprecated') continue;
        const bodyWithoutFn = stripMarkdownNonProseBlocksForVisualCorpus(
          (refDoc.body || '')
            .split(/^##\s+Footnotes\b/im)[0]
            .replace(/^\[\^[^\]]+\]:.*$/gm, '')
        ).trim();
        if (bodyWithoutFn.length >= 60) {
          sourceCorpusTexts.push(bodyWithoutFn);
        }
      }
    } catch {
      // Non-fatal if references directory cannot be scanned
    }
  }

  // Also include verified Stage 1 research paragraphs (split by H2/H3 section so HTML-rich runs ground each slot distinctively)
  const stage1SummaryPath = path.join(runDir, 'stages', '01_research', 'output', 'research_summary.md');
  if (fs.existsSync(stage1SummaryPath)) {
    try {
      const s1Doc = parseOkfDocument(fs.readFileSync(stage1SummaryPath, 'utf-8'));
      const mainBody = stripMarkdownNonProseBlocksForVisualCorpus(
        (s1Doc.body || '')
          .split(/<!--\s*okf:adjudications-start\s*-->|^##\s+Footnotes\b/im)[0]
          .replace(/^\[\^[^\]]+\]:.*$/gm, '')
      ).trim();
      for (const sec of mainBody.split(/(?=^#{2,3}\s+)/m)) {
        const cleanSec = sec.trim();
        if (cleanSec.length >= 80) {
          sourceCorpusTexts.push(cleanSec);
        }
      }
    } catch {
      // Non-fatal
    }
  }

  // Load machine-verified open-licensed (`CC0`, `PD`, `CC-BY*`, `NLOD-2.0`) or `first-party` reference seeds
  const { assets: verifiedRefAssets, rejected: rejectedRefAssets } =
    loadVerifiedWorkspaceVisualReferences(workspacePath);
  for (const rej of rejectedRefAssets) {
    console.warn(`[Stage 3 License Firewall]: Blocked visual reference "${rej.file}" — ${rej.reason}`);
  }

  interface VisualSlotSpec {
    slotId: string;
    moduleNumber: number;
    itemTitle: string;
    subtitleOrBasis: string;
    sceneFocus: string;
    narration: string;
    slideCues: string;
    actionItem: string;
    caption: string;
    diagram?: NormalizedA2uiFlowDiagram;
    topologyGuidance: string;
    groundedFacts: string[];
    referenceImages: NanoBananaReferenceImageInput[];
    referenceAttribution?: VisualReferenceAttribution;
    promptText: string;
  }

  const overviewFocus =
    stage2Norm.overviewVisualPrompt ||
    [stage2Norm.subtitle, ...stage2Norm.highlights.slice(0, 3)].filter(Boolean).join(' — ') ||
    stage2Norm.scriptBody.slice(0, 360);
  const overviewSlideCues = stage2Norm.highlights
    .slice(0, 4)
    .map((h) => `- ${h}`)
    .join('\n');

  const rawSlots: Array<
    Omit<
      VisualSlotSpec,
      'topologyGuidance' | 'groundedFacts' | 'referenceImages' | 'referenceAttribution' | 'promptText'
    >
  > = [
    {
      slotId: 'overview',
      moduleNumber: 0,
      itemTitle: stage2Norm.title,
      subtitleOrBasis: stage2Norm.subtitle,
      sceneFocus: overviewFocus,
      narration: stage2Norm.scriptBody.slice(0, 600),
      slideCues: overviewSlideCues,
      actionItem: '',
      caption: stage2Norm.title,
      diagram: stage2Norm.overviewDiagram,
    },
    ...stage2Norm.modules.map((mod, idx) => {
      const slotNum = idx + 1;
      const slotId = `module_${String(slotNum).padStart(2, '0')}`;
      const modFocus =
        mod.visualPrompt ||
        [mod.subtitleOrBasis, ...mod.bullets.slice(0, 3), mod.actionItem]
          .filter(Boolean)
          .join(' — ') ||
        mod.narration.slice(0, 360);
      const modCues = mod.bullets.map((b) => `- ${b}`).join('\n');
      const itemPrefix = isAnalysis
        ? workspaceLocale.ui.pillarPrefix
        : workspaceLocale.ui.modulePrefix;
      return {
        slotId,
        moduleNumber: mod.number || slotNum,
        itemTitle: mod.title,
        subtitleOrBasis: mod.subtitleOrBasis,
        sceneFocus: modFocus,
        narration: mod.narration.slice(0, 600),
        slideCues: modCues,
        actionItem: mod.actionItem,
        caption: `${itemPrefix} ${mod.number || slotNum}: ${mod.title}`,
        diagram: mod.diagram,
      };
    }),
  ];

  const usedVisualFactsAcrossSlots = new Set<string>();
  const allSlots: VisualSlotSpec[] = rawSlots.map((slot) => {
    const topologyGuidance = buildTextFreeTopologyVisualGuidance(slot.diagram);
    const groundedFacts = extractSpanGroundedVisualFactsForSlot({
      slotQuery: `${slot.itemTitle} ${slot.subtitleOrBasis} ${slot.sceneFocus}`,
      sourceCorpusTexts,
      maxFacts: 3,
      excludeKeys: usedVisualFactsAcrossSlots,
    });
    const groundedFactsBlock =
      groundedFacts.length > 0
        ? groundedFacts.map((f) => `- ${f}`).join('\n')
        : '';

    const matchingAssets = verifiedRefAssets.filter(
      (a) => a.slots === '*' || (Array.isArray(a.slots) && a.slots.includes(slot.slotId))
    );
    const referenceImages: NanoBananaReferenceImageInput[] = matchingAssets
      .slice(0, 2)
      .map((a) => ({ mimeType: a.mimeType, dataBase64: a.dataBase64 }));
    const referenceAttribution = matchingAssets[0]?.attribution;

    const fallbackTemplate = [
      'Generate a clean, professional editorial illustration without embedded text labels.',
      'Course / Deliverable: {{courseTitle}}',
      'Slot: {{visualSlot}} — {{itemTitle}}',
      '{{#if sceneFocus}}Scene & Visual Focus: {{sceneFocus}}{{/if}}',
      '{{#if slideCues}}Key Visual Elements:\n{{slideCues}}{{/if}}',
      '{{#if actionItem}}Practical Action Context: {{actionItem}}{{/if}}',
    ].join('\n\n');
    const rawTpl = contract.template || '';
    const renderedPromptText = renderPromptTemplate(rawTpl || fallbackTemplate, {
      courseTitle: stage2Norm.title,
      title: stage2Norm.title,
      subtitle: stage2Norm.subtitle,
      visualSlot: slot.slotId,
      slotId: slot.slotId,
      slotKind: slot.slotId === 'overview' ? 'overview' : 'module',
      moduleNumber: String(slot.moduleNumber),
      slotTitle: slot.itemTitle,
      itemTitle: slot.itemTitle,
      moduleTitle: slot.itemTitle,
      subtitleOrBasis: slot.subtitleOrBasis,
      visualPrompt: slot.sceneFocus,
      prompt: slot.sceneFocus,
      sceneFocus: slot.sceneFocus,
      visualBrief: slot.sceneFocus,
      visualContext: workspaceLocale.visualContext || '',
      topologyGuidance,
      groundedFacts: groundedFactsBlock,
      narration: slot.narration,
      slideCues: slot.slideCues,
      bullets: slot.slideCues,
      actionItem: slot.actionItem,
      targetAudience: stage2Norm.targetAudience,
      aspectRatio,
      voiceGuide: toneGuide,
      globalIdentity,
      workspaceContext,
    });
    const hasExplicitVisualContextPlaceholder = /\{\{\s*visualContext\s*\}\}/.test(rawTpl);
    const hasExplicitTopologyPlaceholder = /\{\{\s*topologyGuidance\s*\}\}/.test(rawTpl);
    const hasExplicitGroundedFactsPlaceholder = /\{\{\s*groundedFacts\s*\}\}/.test(rawTpl);

    const extraLines: string[] = [];
    if (
      workspaceLocale.hasCustomFile &&
      workspaceLocale.visualContext &&
      !hasExplicitVisualContextPlaceholder
    ) {
      extraLines.push(`Regional & Cultural Context: ${workspaceLocale.visualContext}`);
    }
    if (topologyGuidance && !hasExplicitTopologyPlaceholder) {
      extraLines.push(topologyGuidance);
    }
    if (groundedFactsBlock && !hasExplicitGroundedFactsPlaceholder) {
      extraLines.push(
        `Grounded Physical & Empirical Details (translate visually into accurate scale, equipment, architecture, and environment — render strictly zero text or numbers on canvas):\n${groundedFactsBlock}`
      );
    }
    if (referenceImages.length > 0) {
      extraLines.push(
        'Reference Image Guidance: Use the attached verified open-licensed / first-party reference image strictly for physical architectural proportions, roofline silhouettes, materials, terrain geometry, and structural layout — render a clean original text-free editorial illustration and omit any painted building lettering, shopfront names, street signs, watermarks, logos, or embedded labels visible in the reference photo.'
      );
    }

    const promptText =
      extraLines.length > 0
        ? `${renderedPromptText}\n${extraLines.join('\n')}`
        : renderedPromptText;

    return {
      ...slot,
      topologyGuidance,
      groundedFacts,
      referenceImages,
      ...(referenceAttribution ? { referenceAttribution } : {}),
      promptText,
    };
  });

  const requestedSlotSet =
    Array.isArray(input.slotIds) && input.slotIds.length > 0
      ? new Set(input.slotIds.map((s) => String(s || '').trim()).filter(Boolean))
      : null;
  const slots: VisualSlotSpec[] = requestedSlotSet
    ? allSlots.filter((s) => requestedSlotSet.has(s.slotId))
    : allSlots;
  if (requestedSlotSet && slots.length === 0) {
    throw new Error(
      `Stage 3 --slot filter (${Array.from(requestedSlotSet).join(', ')}) matched 0 slots (available: ${allSlots.map((s) => s.slotId).join(', ')}).`
    );
  }

  const stage3Dir = path.join(runDir, 'stages', '03_visuals');
  const stage3OutDir = path.join(stage3Dir, 'output');
  const stage3InputPath = path.join(stage3Dir, 'input', 'prompt_assembled.md');
  if (!input.dryRun) {
    getApiKey();
  }
  fs.mkdirSync(path.dirname(stage3InputPath), { recursive: true });
  fs.mkdirSync(stage3OutDir, { recursive: true });

  const assembledDoc = [
    '---',
    `stage: 03_visuals`,
    `model: ${resolvedModel}`,
    `outputFormat: image`,
    `aspectRatio: "${aspectRatio}"`,
    `imageSize: "${imageSize}"`,
    `slotCount: ${slots.length}`,
    `assembledAt: ${new Date().toISOString()}`,
    '---',
    '',
    ...slots.flatMap((s) => [
      `## Slot: \`${s.slotId}\` — ${s.itemTitle}`,
      '',
      s.promptText,
      '',
      '---',
      '',
    ]),
  ].join('\n');
  fs.writeFileSync(stage3InputPath, assembledDoc, 'utf-8');

  console.log(
    `--- Executing Stage 3: Visual Synthesis for Run: ${resolvedRunId} [model: ${resolvedModel}, aspectRatio: ${aspectRatio}, imageSize: ${imageSize}, slots: ${slots.length}${input.dryRun ? ', DRY-RUN' : ''}] ---`
  );

  if (input.dryRun) {
    const metaPath = path.join(runDir, 'meta.json');
    try {
      const meta: Record<string, any> = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : { runId: resolvedRunId, createdAt: new Date().toISOString() };
      meta.stage3DryRun = {
        model: resolvedModel,
        aspectRatio,
        imageSize,
        slotCount: slots.length,
        assembledInputPath: stage3InputPath,
      };
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    } catch {
      // Ignore metadata update errors
    }
    const sampleBody = {
      model: resolvedModel,
      input: [
        {
          type: 'user_input',
          content: [
            {
              type: 'text',
              text: `[Slot 1/${slots.length} (${slots[0]?.slotId}): ${slots[0]?.promptText.length || 0} chars -> ${stage3InputPath}]`,
            },
          ],
        },
      ],
      response_format: {
        type: 'image',
        aspect_ratio: aspectRatio,
        image_size: imageSize,
      },
      store: false,
    };
    console.log(`[DRY-RUN] Stage: 03_visuals (${slots.length} image slot(s))`);
    console.log(`[DRY-RUN] Assembled Stage 3 Prompts written to: ${stage3InputPath}`);
    console.log(`[DRY-RUN] Would send ${slots.length}x POST ${INTERACTIONS_API_URL}`);
    console.log(`[DRY-RUN] Sample Body:\n${JSON.stringify(sampleBody, null, 2)}`);
    console.log(`[DRY-RUN] Network calls skipped. Zero tokens spent.`);
    return {
      success: true,
      runId: resolvedRunId,
      outputDir: stage3OutDir,
      slotCount: slots.length,
      items: [],
      usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
      dryRun: true,
    };
  }

  const startTimeMs = Date.now();
  const resultsByIdx: Array<{
    item: Stage3VisualManifestItem;
    thoughts: string[];
    usage: InteractionUsageTelemetry;
    qaTokens: number;
    regenerated: boolean;
  }> = new Array(slots.length);

  let nextIdx = 0;
  const worker = async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= slots.length) break;
      const slot = slots[idx];
      console.log(
        `[Stage 3 Visual ${idx + 1}/${slots.length}]: Generating ${slot.slotId} ("${slot.itemTitle}")...`
      );
      let imgRes = await generateNanoBananaImageInteraction({
        promptText: slot.promptText,
        model: resolvedModel,
        aspectRatio,
        imageSize,
        ...(slot.referenceImages.length > 0 ? { referenceImages: slot.referenceImages } : {}),
      });

      // Checkpoint 4 — Multimodal Visual Text-Leak QA Gate (`gemini-decision-2` `0` output tokens)
      // Evaluates Attempt 0 and up to 2 retries; if a reference photo itself bleeds real-world storefront/facade signage
      // onto Retry 1, Retry 2 drops `referenceImages` and retains whichever take achieved the lowest `has_embedded_text` score.
      let qaTokens = 0;
      let regenerated = false;
      let usedReferenceImagesOnBest = slot.referenceImages.length > 0;
      const wantsTextFree =
        contract.visualQa === true ||
        (contract.visualQa !== false &&
          /\b(?:zero embedded text|no embedded text|text-free|no text|without any text)\b/i.test(
            slot.promptText
          ));
      if (wantsTextFree) {
        const vStack = resolveOksModelStack({ workspaceRoot: workspacePath });
        if (vStack.decisionProvider === 'google' || vStack.decisionProvider === 'openai') {
          try {
            const maxVisualQaRetries = slot.referenceImages.length > 0 ? 2 : 1;
            const totalVisualUsage: InteractionUsageTelemetry = { ...imgRes.usage };
            const allVisualThoughts: string[] = [...imgRes.thoughts];
            let bestCandidate = imgRes;
            let bestLeakProb = Number.POSITIVE_INFINITY;
            let curCandidate = imgRes;
            let curUsedReferenceImages = slot.referenceImages.length > 0;

            for (let vQaAttempt = 0; vQaAttempt <= maxVisualQaRetries; vQaAttempt++) {
              const checkpointName =
                vQaAttempt === 0
                  ? `03_visuals_qa_${slot.slotId}`
                  : `03_visuals_qa_${slot.slotId}_retry${vQaAttempt}`;
              const qaBatch = await evaluateDecisions({
                workspaceRoot: workspacePath,
                stageDir: stage3Dir,
                checkpoint: checkpointName,
                allowGenerativeFallback: false,
                input: [
                  {
                    type: 'text',
                    text: `Visual Brief (${slot.slotId}): ${slot.promptText.slice(0, 1500)}`,
                  },
                  {
                    type: 'image',
                    mime_type: curCandidate.mimeType,
                    data: curCandidate.imageBuffer.toString('base64'),
                    resolution: 'high',
                  },
                ],
                questions: {
                  has_embedded_text: {
                    type: 'noul',
                    instructions:
                      'Does this generated illustration contain visible embedded words, standalone printed digits or numbers (including measurement markings on tools, spirit levels, rulers, gauges, vehicles, or clothing), pseudo-words, pseudo-text scribbles, readable signage, shopfront lettering, labels, or watermarks that violate a text-free visual requirement?',
                    trueDescription:
                      'Readable or garbled letters, words, standalone printed digits/numbers (such as tool or gauge markings), cursive pseudo-text scribbles, shopfront/facade signage, or watermarks are drawn inside the image.',
                    falseDescription:
                      'Clean text-free illustration using only geometric shapes, pictorial icons, unmarked tools, blank facades, or abstract straight strokes on boards/documents.',
                  },
                },
              });
              qaTokens += qaBatch.usage.totalTokens;
              const leakProb = qaBatch.answers.has_embedded_text?.noul ?? 0;
              if (leakProb < bestLeakProb) {
                bestLeakProb = leakProb;
                bestCandidate = curCandidate;
                usedReferenceImagesOnBest = curUsedReferenceImages;
              }
              if (leakProb < 0.65) {
                bestCandidate = curCandidate;
                usedReferenceImagesOnBest = curUsedReferenceImages;
                break;
              }
              if (vQaAttempt >= maxVisualQaRetries) {
                console.warn(
                  `[Stage 3 Visual QA]: ${slot.slotId} remained above text-leak threshold after ${maxVisualQaRetries} retries (prob=${leakProb.toFixed(2)}) — keeping cleanest take (minProb=${bestLeakProb.toFixed(2)}).`
                );
                break;
              }

              const dropReferenceForSignageBleed =
                vQaAttempt >= 1 && slot.referenceImages.length > 0;
              console.warn(
                `[Stage 3 Visual QA]: Detected embedded text/scribbles in ${slot.slotId} (prob=${leakProb.toFixed(2)}) -> regenerating (${vQaAttempt + 1}/${maxVisualQaRetries}${dropReferenceForSignageBleed ? ', dropping signage-bearing reference photo' : ' with reinforced blank-facade constraint'})...`
              );
              const retryRes = await generateNanoBananaImageInteraction({
                promptText: `${slot.promptText}\nCRITICAL CONSTRAINT: Render strictly zero letters, words, printed digits or numbers (including markings on tools, spirit levels, rulers, tape measures, gauges, or gear), cursive pseudo-text scribbles, shopfront names, or signage anywhere on building facades, above ground-floor windows, or on documents, signs, and boards; paint all building lintels, tools, and signboards as clean blank unmarked surfaces and depict documents purely with geometric color blocks.`,
                model: resolvedModel,
                aspectRatio,
                imageSize,
                ...(!dropReferenceForSignageBleed && slot.referenceImages.length > 0
                  ? { referenceImages: slot.referenceImages }
                  : {}),
              });
              regenerated = true;
              curCandidate = retryRes;
              curUsedReferenceImages =
                !dropReferenceForSignageBleed && slot.referenceImages.length > 0;
              for (const th of retryRes.thoughts) {
                if (!allVisualThoughts.includes(th)) allVisualThoughts.push(th);
              }
              totalVisualUsage.inputTokens += retryRes.usage.inputTokens;
              totalVisualUsage.thoughtsTokens += retryRes.usage.thoughtsTokens;
              totalVisualUsage.outputTokens += retryRes.usage.outputTokens;
              totalVisualUsage.totalTokens += retryRes.usage.totalTokens;
            }

            imgRes = {
              ...bestCandidate,
              thoughts: allVisualThoughts,
              usage: totalVisualUsage,
            };
          } catch {
            // Non-fatal: keep generated image if multimodal decision QA is unavailable
          }
        }
      }

      // Remove any stale sibling image files for the same slot (e.g. `.png` vs `.jpg`)
      for (const oldExt of ['.jpg', '.jpeg', '.png', '.webp', '.gif']) {
        const oldPath = path.join(stage3OutDir, `${slot.slotId}${oldExt}`);
        if (oldExt !== imgRes.ext && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // Ignore cleanup errors
          }
        }
      }

      const fileName = `${slot.slotId}${imgRes.ext}`;
      const outPath = path.join(stage3OutDir, fileName);
      fs.writeFileSync(outPath, imgRes.imageBuffer);
      console.log(
        `[Stage 3 Visual ${idx + 1}/${slots.length}]: Saved ${fileName} (${imgRes.mimeType}, ${(imgRes.imageBuffer.length / 1024).toFixed(1)} KB, ${imgRes.usage.totalTokens} tokens)`
      );

      resultsByIdx[idx] = {
        item: {
          slotId: slot.slotId,
          moduleNumber: slot.moduleNumber,
          title: slot.itemTitle,
          caption: slot.caption,
          fileName,
          relativePath: `./stages/03_visuals/output/${fileName}`,
          mimeType: imgRes.mimeType,
          bytes: imgRes.imageBuffer.length,
          aspectRatio,
          imageSize,
          ...(slot.topologyGuidance ? { hasTopologyGuidance: true } : {}),
          ...(slot.groundedFacts.length > 0 ? { groundedFactsCount: slot.groundedFacts.length } : {}),
          ...(usedReferenceImagesOnBest && slot.referenceAttribution
            ? { referenceAttribution: slot.referenceAttribution }
            : {}),
        },
        thoughts: imgRes.thoughts.map((t) => `[${slot.slotId}] ${t}`),
        usage: imgRes.usage,
        qaTokens,
        regenerated,
      };
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, slots.length) }, () => worker())
  );

  const generatedItems = resultsByIdx.map((r) => r.item);
  const manifestPath = path.join(stage3OutDir, 'visuals_manifest.json');
  let items: Stage3VisualManifestItem[] = generatedItems;
  if (requestedSlotSet && fs.existsSync(manifestPath)) {
    try {
      const priorParsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      if (Array.isArray(priorParsed?.items)) {
        const priorBySlot = new Map<string, Stage3VisualManifestItem>();
        for (const pit of priorParsed.items as Stage3VisualManifestItem[]) {
          if (pit?.slotId) priorBySlot.set(pit.slotId, pit);
        }
        const freshBySlot = new Map<string, Stage3VisualManifestItem>();
        for (const fit of generatedItems) {
          freshBySlot.set(fit.slotId, fit);
        }
        items = allSlots
          .map((s) => freshBySlot.get(s.slotId) || priorBySlot.get(s.slotId))
          .filter((x): x is Stage3VisualManifestItem => Boolean(x));
      }
    } catch {
      items = generatedItems;
    }
  }
  const allThoughts = resultsByIdx.flatMap((r) => r.thoughts);
  const aggUsage: InteractionUsageTelemetry = resultsByIdx.reduce(
    (acc, r) => ({
      inputTokens: acc.inputTokens + r.usage.inputTokens,
      thoughtsTokens: acc.thoughtsTokens + r.usage.thoughtsTokens,
      outputTokens: acc.outputTokens + r.usage.outputTokens,
      totalTokens: acc.totalTokens + r.usage.totalTokens,
    }),
    { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 }
  );
  const durationMs = Date.now() - startTimeMs;

  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        stage: '03_visuals',
        runId: resolvedRunId,
        model: resolvedModel,
        aspectRatio,
        imageSize,
        generatedAt: new Date().toISOString(),
        items,
      },
      null,
      2
    ),
    'utf-8'
  );

  const traceLines: string[] = [
    `# 03_visuals — Multimodal Image Synthesis Trace`,
    '',
    `- **Model:** \`${resolvedModel}\``,
    `- **Aspect Ratio / Size:** \`${aspectRatio}\` @ \`${imageSize}\``,
    `- **Generated Assets:** ${items.length} (${items.map((it) => `\`${it.fileName}\``).join(', ')})`,
    `- **Duration:** ${(durationMs / 1000).toFixed(1)}s`,
    `- **Input Tokens:** ${aggUsage.inputTokens}`,
    `- **Thinking Tokens:** ${aggUsage.thoughtsTokens}`,
    `- **Output Tokens:** ${aggUsage.outputTokens}`,
    `- **Total Tokens:** ${aggUsage.totalTokens}`,
    '',
    `## Reasoning Steps (${allThoughts.length})`,
    '',
    ...(allThoughts.length > 0
      ? allThoughts.flatMap((t, idx) => [`### Step ${idx + 1}`, t, ''])
      : ['_No reasoning summary steps emitted._']),
  ];
  fs.writeFileSync(path.join(stage3OutDir, 'thinking_trace.md'), traceLines.join('\n'), 'utf-8');

  const metaPath = path.join(runDir, 'meta.json');
  try {
    const meta: Record<string, any> = fs.existsSync(metaPath)
      ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
      : { runId: resolvedRunId, createdAt: new Date().toISOString() };
    const totalQaTokens = resultsByIdx.reduce((sum, r) => sum + r.qaTokens, 0);
    const regeneratedSlots = resultsByIdx
      .filter((r) => r.regenerated)
      .map((r) => r.item.slotId);
    meta.stage3Telemetry = {
      model: resolvedModel,
      aspectRatio,
      imageSize,
      imageCount: items.length,
      files: items.map((it) => it.fileName),
      ...(totalQaTokens > 0 || regeneratedSlots.length > 0
        ? {
            visualQa: {
              decisionTokens: totalQaTokens,
              regeneratedSlots,
            },
          }
        : {}),
      inputTokens: aggUsage.inputTokens,
      thoughtsTokens: aggUsage.thoughtsTokens,
      outputTokens: aggUsage.outputTokens,
      totalTokens: aggUsage.totalTokens,
      durationMs,
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  } catch {
    // Ignore meta update errors
  }

  console.log(
    `[Stage 3 Telemetry]: images=${items.length}, input=${aggUsage.inputTokens}, thoughts=${aggUsage.thoughtsTokens}, output=${aggUsage.outputTokens}, total=${aggUsage.totalTokens} tokens (${(durationMs / 1000).toFixed(1)}s)`
  );

  let a2uiHtmlPath: string | undefined;
  let artifactHtmlPath: string | undefined;
  try {
    const a2uiRes = generateA2uiSurface(resolvedRunId, {
      workspaceRoot: workspacePath,
      artifactDir: input.artifactDir,
      openBrowser: input.openBrowser,
    });
    a2uiHtmlPath = a2uiRes.htmlOutputPath;
    artifactHtmlPath = a2uiRes.artifactHtmlPath;
    console.log(
      `[Stage 3 A2UI Studio Hydrated]: ${a2uiRes.htmlOutputPath}${a2uiRes.artifactHtmlPath ? ` (artifact: ${a2uiRes.artifactHtmlPath})` : ''}`
    );
  } catch (err: any) {
    console.warn(`[Stage 3 A2UI Warning]: ${err?.message || String(err)}`);
  }

  return {
    success: true,
    runId: resolvedRunId,
    outputDir: stage3OutDir,
    slotCount: slots.length,
    manifestPath,
    ...(a2uiHtmlPath ? { a2uiHtmlPath } : {}),
    ...(artifactHtmlPath ? { artifactHtmlPath } : {}),
    items,
    usage: aggUsage,
  };
}

export interface Stage4AudioManifestItem {
  slotId: string;
  moduleNumber: number;
  title: string;
  voice: string;
  voicesUsed?: string[];
  lockedVoicesUsed?: string[];
  languageCode?: string;
  turnCount?: number;
  durationSeconds?: number;
  fileName: string;
  relativePath: string;
  mimeType: string;
  bytes: number;
  charCount: number;
}

/**
 * Normalizes an explicit BCP-47 speech language tag (e.g. `nb-no` -> `nb-NO`) or auto-infers
 * the BCP-47 language tag from Stage 2 prose across world scripts and languages.
 */
export function resolveStage4LanguageCode(
  explicitCode?: string,
  textOrDetectedLang?: string
): string {
  const raw = String(explicitCode || '').trim();
  if (raw) {
    return normalizeBcp47Tag(raw);
  }
  return inferBcp47LanguageCode(textOrDetectedLang);
}

/**
 * Builds a concise, domain-neutral 1-sentence `/v1beta/voices` Voice Design prompt that anchors
 * a studio narrator to a single standard regional accent/dialect across podcasts, analytical
 * briefings, courses, and reports when `voiceDesignPrompt` is omitted.
 */
export function buildDefaultVoiceLockPrompt(baseVoice: string, languageCode: string): string {
  const norm = languageCode.trim().toLowerCase();
  const dialectMap: Record<string, string> = {
    'nb-no': 'standard Urban East Norwegian (Bokmål, Oslo rolled-r)',
    'no-no': 'standard Urban East Norwegian (Bokmål, Oslo rolled-r)',
    no: 'standard Urban East Norwegian (Bokmål, Oslo rolled-r)',
    nb: 'standard Urban East Norwegian (Bokmål, Oslo rolled-r)',
    'nn-no': 'standard Norwegian Nynorsk',
    nn: 'standard Norwegian Nynorsk',
    'sv-se': 'standard Central Swedish',
    'da-dk': 'standard Copenhagen Danish',
    'fi-fi': 'standard Helsinki Finnish',
    'is-is': 'standard Reykjavík Icelandic',
    'de-de': 'standard High German',
    'de-at': 'standard Austrian German',
    'de-ch': 'standard Swiss High German',
    'fr-fr': 'standard Metropolitan French',
    'fr-ca': 'standard Canadian French',
    'es-es': 'standard Castilian Spanish',
    'es-mx': 'standard Mexican Spanish',
    'es-419': 'standard Latin American Spanish',
    'pt-br': 'standard Brazilian Portuguese',
    'pt-pt': 'standard European Portuguese',
    'it-it': 'standard Italian',
    'nl-nl': 'standard Netherlandic Dutch',
    'pl-pl': 'standard Polish',
    'ja-jp': 'standard Tokyo Japanese',
    'ko-kr': 'standard Seoul Korean',
    'zh-cn': 'standard Mandarin Chinese',
    'zh-tw': 'standard Taiwanese Mandarin',
    'ar-sa': 'Modern Standard Arabic',
    'hi-in': 'standard Hindi',
    'uk-ua': 'standard Ukrainian',
    'ru-ru': 'standard Russian',
    'el-gr': 'standard Modern Greek',
    'he-il': 'standard Modern Hebrew',
    'th-th': 'standard Central Thai',
    'en-gb': 'standard Southern British English',
    'en-au': 'standard Australian English',
    'en-ca': 'standard Canadian English',
    'en-in': 'standard Indian English',
    'en-us': 'standard General American English',
  };
  const accentDesc = dialectMap[norm] || `consistent standard ${languageCode} regional`;
  if (/^en(?:-|$)/.test(norm)) {
    return `Preserve the natural studio timbre, pitch, and warmth of ${baseVoice} with a single ${accentDesc} accent, crisp word-exact broadcast articulation, and steady, natural studio delivery.`;
  }
  const profile = getPrebuiltStudioVoiceProfile(baseVoice);
  const genderWord =
    profile?.gender === 'male' ? 'male' : profile?.gender === 'female' ? 'female' : 'adult';
  const possWord =
    profile?.gender === 'male' ? 'his' : profile?.gender === 'female' ? 'her' : 'their';
  const isAuth = profile?.archetype === 'authoritative';
  const toneDesc = isAuth ? 'calm, authoritative, and articulate' : 'warm, clear, and reassuring';
  const ageDesc = isAuth ? '40s' : '30s';
  return `A ${toneDesc} ${genderWord} studio narrator in ${possWord} ${ageDesc} speaking clear ${accentDesc} with crisp, word-exact formal broadcast articulation free of colloquial dialectal contractions at a steady, natural pace without hesitation.`;
}

/**
 * Resolves the optimal Voice Design prompt for Stage 4:
 * - For English locales (`en*`), uses any explicit `voiceDesignPrompt` or `buildDefaultVoiceLockPrompt()`.
 * - For non-English locales (`nb-NO`, `de-DE`, `fr-FR`, `ja-JP`, etc.), preserves custom prompts
 *   already written in the target language, while upgrading generic English `base_voice` remix prompts
 *   (e.g. `"Preserve Charon's..."`) or omitted prompts to Layer 3 `locale.prosody.voicePersonas`
 *   when available so `CreateVoice` synthesizes `sample_audio` natively in the target language.
 */
export function resolveStage4VoiceDesignPrompt(options: {
  baseVoice: string;
  languageCode: string;
  speakerRole?: 'guide' | 'specialist';
  explicitPrompt?: string;
  locale?: IcmLocalePack;
}): string | undefined {
  const { baseVoice, languageCode, speakerRole, explicitPrompt, locale } = options;
  const trimmedExplicit = String(explicitPrompt || '').trim();
  const isNonEnglish = !/^en(?:-|$)/i.test(languageCode.trim());
  const profile = getPrebuiltStudioVoiceProfile(baseVoice);
  const isMale = profile?.gender === 'male';
  const isSpecialist =
    speakerRole === 'specialist' || (!speakerRole && profile?.archetype === 'authoritative');

  const hasNativeLocalePersonas =
    Boolean(locale) &&
    !/^en(?:-|$)/i.test(String(locale?.bcp47 || '')) &&
    Boolean(locale?.prosody?.voicePersonas) &&
    locale!.prosody.voicePersonas.warmGuideFemale !==
      DEFAULT_ICM_LOCALE.prosody.voicePersonas.warmGuideFemale;

  if (trimmedExplicit) {
    if (!isNonEnglish) return trimmedExplicit;
    const isEnglishBaseVoiceRemix =
      /\b(?:preserve|studio\s+narrator|speaking\s+clear|without\s+hesitation)\b/i.test(
        trimmedExplicit
      );
    if (!isEnglishBaseVoiceRemix) {
      return trimmedExplicit;
    }
    if (hasNativeLocalePersonas && locale) {
      const vp = locale.prosody.voicePersonas;
      if (isSpecialist) return isMale ? vp.calmSpecialistMale : vp.calmSpecialistFemale;
      return isMale ? vp.warmGuideMale : vp.warmGuideFemale;
    }
    return buildDefaultVoiceLockPrompt(baseVoice, languageCode);
  }

  if (hasNativeLocalePersonas && locale && isNonEnglish) {
    const vp = locale.prosody.voicePersonas;
    if (isSpecialist) return isMale ? vp.calmSpecialistMale : vp.calmSpecialistFemale;
    return isMale ? vp.warmGuideMale : vp.warmGuideFemale;
  }

  return buildDefaultVoiceLockPrompt(baseVoice, languageCode);
}

/**
 * Sanitizes `speech_metadata.style` per Gemini 3.8 TTS best practices:
 * strips Markdown headings/bullets (such as accidentally injected `voice_guide.md` blocks),
 * removes per-slot title lead-ins (`Deliver "..." (...) in `), and caps length to a concise,
 * constant turn-delivery cue (`<= 140` chars) so long style blocks never trigger dialect or speaker drift.
 */
export function sanitizeTtsStyleInstruction(rawStyle?: string): string {
  if (!rawStyle) return '';
  const keptLines = rawStyle
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        Boolean(line) &&
        !/^#+(\s|$)/.test(line) &&
        !/^[-*+]\s+/.test(line) &&
        !/^\d+\.\s+/.test(line) &&
        !/^>\s*/.test(line)
    );
  if (keptLines.length === 0) return '';

  let cleaned = keptLines
    .join(' ')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(
      /^deliver\s+(?:["'«][^"'»]*["'»]\s*)?(?:\([^)]*\)\s*)?(?:in\s+(?:a|an)\s+|in\s+)/i,
      ''
    )
    .replace(/\b(?:do not|never)\s+switch\s+speaker[^.;]*/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleaned.length > 140) {
    const firstSentence = cleaned.match(/^(.{20,140}?[.!?])(?:\s|$)/);
    if (firstSentence) {
      cleaned = firstSentence[1].trim();
    } else {
      const cut = cleaned.slice(0, 140);
      const lastSpace = cut.lastIndexOf(' ');
      cleaned = (lastSpace > 60 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, '').trim();
    }
  }
  return cleaned;
}

export interface Stage4SpeechBlock {
  kind: 'narration' | 'actionItem';
  text: string;
}

/**
 * Splits a Stage 2 slot's normalized spoken text (plus optional module `actionItem`) into clean
 * paragraph-level speech blocks without rewriting or altering a single word of verified Stage 2 prose.
 */
export function extractStage4SpeechBlocks(options: {
  slotKind: 'overview' | 'module';
  spokenText: string;
  actionItem?: string;
  lang?: string;
  workspaceRoot?: string;
}): Stage4SpeechBlock[] {
  const { slotKind, spokenText, actionItem, lang, workspaceRoot } = options;
  const normalizedBody = prepareTextForStudioTts(spokenText, lang, workspaceRoot);
  if (!normalizedBody) return [];

  const rawParagraphs = normalizedBody
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  // Merge tiny heading/lead-in fragments (< 65 chars) into the following paragraph
  const paragraphs: string[] = [];
  for (let i = 0; i < rawParagraphs.length; i++) {
    const cur = rawParagraphs[i];
    if (cur.length < 65 && i + 1 < rawParagraphs.length) {
      rawParagraphs[i + 1] = `${/[.!?]$/.test(cur) ? cur : `${cur}.`} ${rawParagraphs[i + 1]}`;
    } else if (cur.length < 65 && paragraphs.length > 0) {
      paragraphs[paragraphs.length - 1] = `${paragraphs[paragraphs.length - 1]} ${cur}`;
    } else {
      paragraphs.push(cur);
    }
  }

  const cleanAction =
    slotKind === 'module' && actionItem
      ? prepareTextForStudioTts(actionItem, lang, workspaceRoot)
      : '';
  const shouldAppendAction =
    Boolean(cleanAction) &&
    !normalizedBody
      .toLowerCase()
      .includes(cleanAction.slice(0, Math.min(40, cleanAction.length)).toLowerCase());

  const blocks: Stage4SpeechBlock[] = [];
  if (paragraphs.length === 1) {
    const sentences = paragraphs[0]
      .split(/(?<=[.!?])\s+(?=[\p{Lu}"“'(\[0-9])/u)
      .map((s) => s.trim())
      .filter(Boolean);
    if (sentences.length >= 4 || (!shouldAppendAction && sentences.length >= 2)) {
      const mid = Math.ceil(sentences.length / 2);
      blocks.push({ kind: 'narration', text: sentences.slice(0, mid).join(' ') });
      blocks.push({ kind: 'narration', text: sentences.slice(mid).join(' ') });
    } else {
      blocks.push({ kind: 'narration', text: paragraphs[0] });
    }
  } else {
    for (const p of paragraphs) {
      blocks.push({ kind: 'narration', text: p });
    }
  }

  if (shouldAppendAction) {
    blocks.push({ kind: 'actionItem', text: cleanAction });
  }
  return blocks;
}

/**
 * Zero-token multilingual register classifier used for `--dry-run` previews and as a deterministic
 * fallback when semantic dual-voice routing is active: assigns practical/pedagogical/contextual
 * blocks to `'primary'` and high-stakes statutory, safety, clinical, financial, or risk blocks to `'secondary'`.
 */
export function classifyBlockRegisterHeuristic(
  blockText: string,
  blockKind: 'narration' | 'actionItem' = 'narration'
): 'primary' | 'secondary' {
  if (blockKind === 'actionItem') return 'primary';
  const s = String(blockText || '');
  let gravityScore = 0;

  // Statutory / regulatory / standards citations across languages
  const statutoryHits =
    s.match(
      /(?:§|\b(?:section|sections|article|clause|cfr|usc|iso|iec|nfpa|osha|gdpr|nis2|dora|gesetz\w*|verordnung\w*|règlement|reglamento|decreto)\b)/gi
    ) || [];
  gravityScore += Math.min(4, statutoryHits.length * 2);

  // Binding duties, legal liability, audit/supervision, and non-compliance markers
  const obligationHits =
    s.match(
      /\b(?:mandatory|obligat\w*|prohibit\w*|liabilit\w*|penalt\w*|sanction\w*|violat\w*|non-compliance|statutory|verpflicht\w*|haftung|bußgeld|interdit)\b/gi
    ) || [];
  gravityScore += Math.min(4, obligationHits.length);

  // Life-safety, clinical, engineering, or financial hazard/crisis markers
  const hazardHits =
    s.match(
      /\b(?:evacuat\w*|hazard\w*|emergency|fatal\w*|toxic\w*|flammab\w*|smoke|alarm\w*|critical|catastroph\w*|insolven\w*|default|breach|contraindicat\w*|overdose)\b/gi
    ) || [];
  gravityScore += Math.min(3, hazardHits.length);

  if (/[≤≥]/.test(s)) gravityScore += 1;

  return gravityScore >= 3 ? 'secondary' : 'primary';
}

/**
 * Default character ceiling for merging consecutive same-speaker paragraphs (`<= 520` chars, well below
 * `MAX_TTS_CHARS_PER_CALL = 950`) so short lead-in blocks flow in one breath while full multi-sentence
 * paragraphs synthesize as clean individual chunks without cross-paragraph numeral attention bleed.
 */
export const DEFAULT_MERGED_TURN_MAX_CHARS = 520;

/**
 * Merges consecutive turns spoken by the exact same speaker, voice, and style while staying
 * within `maxMergedChars` (`<= 520` chars by default) so short adjacent blocks flow in one
 * breath without cross-paragraph numeral drift or approaching `gemini-3.8-flash-tts`'s ~140s rollover.
 */
export function mergeConsecutiveSpeakerTurns(
  turns: FlashTtsDialogueTurn[],
  maxMergedChars: number = DEFAULT_MERGED_TURN_MAX_CHARS
): FlashTtsDialogueTurn[] {
  const merged: FlashTtsDialogueTurn[] = [];
  for (const t of turns) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.speaker === t.speaker &&
      prev.voice === t.voice &&
      (prev.style || '') === (t.style || '') &&
      prev.text.length + 2 + t.text.length <= maxMergedChars
    ) {
      prev.text = `${prev.text}\n\n${t.text}`;
    } else {
      merged.push({ ...t });
    }
  }
  return merged;
}

/**
 * Guarantees genuine dual-voice presence on multi-block slots under `dialogueMode: "semantic"`:
 * 1. Anchors practical `kind === "actionItem"` wrap-up turns to `"primary"` (matching `criteria.primary`
 *    and `classifyBlockRegisterHeuristic`), even when the action item cites a statutory section or tool.
 * 2. Prevents multi-block (`>= 2` blocks) slots without an `actionItem` from collapsing into a 100%
 *    `"secondary"`-only monologue by anchoring the opening lead-in block (`index 0`) to `"primary"`.
 * 3. Symmetrically prevents multi-block (`>= 2` blocks) slots from collapsing into a 100% `"primary"`-only
 *    monologue by shifting the non-action narration block with the highest `"secondary"` register affinity
 *    (preferring interior/non-opening blocks so `"primary"` opens the track) to `"secondary"`.
 */
export function enforceSemanticDualVoiceSlotBalance(
  blocks: Stage4SpeechBlock[],
  assignments: Array<{
    speakerRole: 'primary' | 'secondary';
    rationale: string;
    secondaryScore?: number;
  }>
): Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }> {
  const balanced: Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }> = blocks.map(
    (b, idx) => {
      const cur = assignments[idx] || {
        speakerRole: classifyBlockRegisterHeuristic(b.text, b.kind),
        rationale: 'Heuristic register fallback',
      };
      if (b.kind === 'actionItem' && cur.speakerRole !== 'primary') {
        return {
          speakerRole: 'primary' as const,
          rationale: `${cur.rationale} -> primary action-item wrap-up anchor`,
        };
      }
      return {
        speakerRole: cur.speakerRole,
        rationale: cur.rationale,
      };
    }
  );

  if (balanced.length >= 2 && balanced.every((item) => item.speakerRole === 'secondary')) {
    balanced[0] = {
      speakerRole: 'primary',
      rationale: `${balanced[0].rationale} -> primary slot lead-in anchor (prevents secondary-only monologue)`,
    };
  } else if (balanced.length >= 2 && balanced.every((item) => item.speakerRole === 'primary')) {
    const nonOpeningNarrationIndices: number[] = [];
    for (let idx = 1; idx < blocks.length; idx++) {
      if (blocks[idx]?.kind !== 'actionItem') {
        nonOpeningNarrationIndices.push(idx);
      }
    }
    const eligibleIndices =
      nonOpeningNarrationIndices.length > 0 ? nonOpeningNarrationIndices : [0];

    const scoreCandidate = (idx: number): number => {
      const rawProb = assignments[idx]?.secondaryScore;
      if (typeof rawProb === 'number' && Number.isFinite(rawProb)) {
        return rawProb;
      }
      const txt = String(blocks[idx]?.text || '');
      let hint = classifyBlockRegisterHeuristic(txt, blocks[idx]?.kind) === 'secondary' ? 0.5 : 0;
      if (/(?:§|\b\d{1,2}:\d{2}\b|[≤≥%])/.test(txt)) hint += 0.05;
      return hint;
    };

    let bestIdx = eligibleIndices[0];
    let bestScore = scoreCandidate(bestIdx);
    for (let k = 1; k < eligibleIndices.length; k++) {
      const candIdx = eligibleIndices[k];
      const candScore = scoreCandidate(candIdx);
      if (candScore > bestScore) {
        bestIdx = candIdx;
        bestScore = candScore;
      }
    }

    balanced[bestIdx] = {
      speakerRole: 'secondary',
      rationale: `${balanced[bestIdx].rationale} -> secondary normative-anchor balance (prevents primary-only monologue)`,
    };
  }

  return balanced;
}

/**
 * Checkpoint 5 — Stage 4 Semantic Voice Register Director:
 * Evaluates all Stage 4 paragraph blocks in a single batched Decision call (`gemini-decision-2`
 * `choice` per block, `0` output tokens, ~150 ms) to assign `'primary'` vs `'secondary'` speaker
 * based strictly on content register and gravity, with automatic fallback to `gemini-4-hydrogen` (`LOW`)
 * JSON classification if a Decision endpoint is unavailable.
 */
export async function directSemanticDualVoiceAssignment(options: {
  courseTitle: string;
  primarySpeaker: string;
  primaryRole: string;
  secondarySpeaker: string;
  secondaryRole: string;
  workspaceRoot?: string;
  stageDir?: string;
  slots: Array<{
    slotId: string;
    slotKind: 'overview' | 'module';
    title: string;
    blocks: Stage4SpeechBlock[];
  }>;
}): Promise<{
  assignmentsBySlot: Map<string, Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }>>;
  thoughts: string[];
  usage: InteractionUsageTelemetry;
}> {
  const stack = resolveOksModelStack({ workspaceRoot: options.workspaceRoot });

  if (
    stack.decisionProvider === 'google' ||
    stack.decisionProvider === 'jev' ||
    stack.decisionProvider === 'openai'
  ) {
    try {
      const questions: Record<string, DecisionQuestionSpec> = {};
      const blockListing: Array<Record<string, any>> = [];
      for (const slotSpec of options.slots) {
        slotSpec.blocks.forEach((b, idx) => {
          const qKey = `${slotSpec.slotId}__b${idx}`;
          blockListing.push({
            key: qKey,
            slotId: slotSpec.slotId,
            slotKind: slotSpec.slotKind,
            slotTitle: slotSpec.title,
            blockIndex: idx,
            kind: b.kind,
            text: b.text,
          });
          questions[qKey] = {
            type: 'choice',
            instructions: `Assign spoken block "${qKey}" (${slotSpec.slotKind}: "${slotSpec.title}", kind: ${b.kind}) to "primary" or "secondary" based strictly on content register and gravity (do not alternate mechanically).`,
            criteria: {
              primary: `${options.primarySpeaker} (${options.primaryRole}) — introductions, everyday context, pedagogical guidance, practical routines, and action-item wrap-ups.`,
              secondary: `${options.secondarySpeaker} (${options.secondaryRole}) — binding statutory/regulatory mandates, formal thresholds, legal/operational liability, critical hazards, or high-stakes procedures.`,
            },
          };
        });
      }

      if (Object.keys(questions).length > 0) {
        const decRes = await evaluateDecisions({
          workspaceRoot: options.workspaceRoot,
          stageDir: options.stageDir,
          checkpoint: '04_audio_voice_director',
          allowGenerativeFallback: false,
          input: `Program: "${options.courseTitle}"\n\nSpoken Blocks:\n${JSON.stringify(blockListing, null, 2)}`,
          questions,
        });

        const assignmentsBySlot = new Map<
          string,
          Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }>
        >();
        let resolvedCount = 0;
        for (const slotSpec of options.slots) {
          const mapped = slotSpec.blocks.map(
            (
              b,
              idx
            ): {
              speakerRole: 'primary' | 'secondary';
              rationale: string;
              secondaryScore?: number;
            } => {
              const qKey = `${slotSpec.slotId}__b${idx}`;
              const ans = decRes.answers[qKey];
              const picked = ans?.choice;
              if (picked === 'primary' || picked === 'secondary') {
                resolvedCount++;
                const confPart =
                  typeof ans?.confidence === 'number'
                    ? ` (confidence ${(ans.confidence * 100).toFixed(0)}%)`
                    : '';
                const rawSecProb = ans?.probabilities?.secondary;
                const secondaryScore =
                  typeof rawSecProb === 'number' && Number.isFinite(rawSecProb)
                    ? rawSecProb
                    : picked === 'secondary' && typeof ans?.confidence === 'number'
                      ? ans.confidence
                      : picked === 'primary' && typeof ans?.confidence === 'number'
                        ? 1 - ans.confidence
                        : undefined;
                return {
                  speakerRole: picked,
                  rationale: `Decision ${decRes.model}${confPart}`,
                  ...(secondaryScore !== undefined ? { secondaryScore } : {}),
                };
              }
              return {
                speakerRole: classifyBlockRegisterHeuristic(b.text, b.kind),
                rationale: 'Heuristic register fallback',
              };
            }
          );
          assignmentsBySlot.set(
            slotSpec.slotId,
            enforceSemanticDualVoiceSlotBalance(slotSpec.blocks, mapped)
          );
        }

        if (resolvedCount > 0) {
          return {
            assignmentsBySlot,
            thoughts: [
              `Routed ${resolvedCount} spoken block(s) via ${decRes.provider}:${decRes.model} in ${decRes.latencyMs}ms (0 output tokens).`,
            ],
            usage: decRes.usage,
          };
        }
      }
    } catch {
      // Fall through to lightweight Gemini 4 Hydrogen JSON classification below
    }
  }
  const promptLines: string[] = [
    `You are an audio Voice Register Director for "${options.courseTitle}".`,
    `Assign each numbered spoken block in each slot to either "primary" or "secondary" based strictly on content register and gravity:`,
    `- "primary" (${options.primarySpeaker}): ${options.primaryRole}`,
    `- "secondary" (${options.secondarySpeaker}): ${options.secondaryRole}`,
    '',
    'DIRECTING RULES:',
    '1. Do NOT alternate mechanically (A, B, A, B). Keep consecutive blocks on the same speaker whenever their register stays the same.',
    '2. Assign "primary" to introductions, relatable everyday scenarios, pedagogical explanations, practical routines, and actionItem wrap-ups.',
    '3. Assign "secondary" specifically when the text shifts to serious/high-stakes material: binding statutory or regulatory mandates, legal liability, technical safety/compliance thresholds, critical hazards, emergency/evacuation procedures, or severe risk warnings.',
    '4. On any multi-block slot (>= 2 blocks), include both "primary" and "secondary" at least once: keep opening introductions and actionItem wrap-ups on "primary", and assign the most normative, regulatory, or high-gravity block in the slot to "secondary".',
    '5. Return exact blockIndex coverage for every slot in JSON.',
    '',
    'SLOTS TO DIRECT:',
    JSON.stringify(
      options.slots.map((s) => ({
        slotId: s.slotId,
        slotKind: s.slotKind,
        title: s.title,
        blocks: s.blocks.map((b, idx) => ({
          blockIndex: idx,
          kind: b.kind,
          text: b.text,
        })),
      })),
      null,
      2
    ),
  ];

  const outputJsonSchema = {
    type: 'object',
    properties: {
      slots: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            slotId: { type: 'string' },
            blocks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  blockIndex: { type: 'integer' },
                  speakerRole: { type: 'string', enum: ['primary', 'secondary'] },
                  rationale: { type: 'string' },
                },
                required: ['blockIndex', 'speakerRole', 'rationale'],
              },
            },
          },
          required: ['slotId', 'blocks'],
        },
      },
    },
    required: ['slots'],
  };

  const { result } = await executeWithRetryAndFallback(
    {
      model: stack.lightModel,
      promptText: promptLines.join('\n'),
      thinkingLevel: 'LOW',
      maxOutputTokens: 8192,
      includeThoughts: true,
      outputFormat: 'json',
      outputJsonSchema,
      store: false,
    },
    1
  );

  const parsed = JSON.parse(result.text) as {
    slots?: Array<{
      slotId: string;
      blocks?: Array<{ blockIndex: number; speakerRole: string; rationale?: string }>;
    }>;
  };
  const assignmentsBySlot = new Map<
    string,
    Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }>
  >();

  for (const slotSpec of options.slots) {
    const matched = parsed?.slots?.find((s) => s?.slotId === slotSpec.slotId);
    const mappedBlocks = slotSpec.blocks.map((b, idx) => {
      const entry = matched?.blocks?.find((eb) => Number(eb?.blockIndex) === idx);
      const role: 'primary' | 'secondary' =
        entry?.speakerRole === 'secondary'
          ? 'secondary'
          : entry?.speakerRole === 'primary'
            ? 'primary'
            : classifyBlockRegisterHeuristic(b.text, b.kind);
      return {
        speakerRole: role,
        rationale: String(entry?.rationale || '').trim() || 'Heuristic register fallback',
      };
    });
    assignmentsBySlot.set(
      slotSpec.slotId,
      enforceSemanticDualVoiceSlotBalance(slotSpec.blocks, mappedBlocks)
    );
  }

  return {
    assignmentsBySlot,
    thoughts: result.thoughts,
    usage: result.usage,
  };
}

/**
 * Domain-neutral multi-speaker turn segmentation for Stage 4 (`04_audio`).
 * Honors explicit Stage 2 `dialogueTurns` when present, supports semantic register-matched routing
 * (`dialogueMode: 'semantic'`, merging consecutive same-speaker blocks), or alternates paragraphs (`'alternating'`).
 */
export function segmentStage4DialogueTurns(options: {
  slotKind: 'overview' | 'module';
  moduleNumber?: number;
  title: string;
  spokenText: string;
  actionItem?: string;
  explicitTurns?: NormalizedA2uiDialogueTurn[];
  lang?: string;
  workspaceRoot?: string;
  dialogueMode?: 'semantic' | 'alternating';
  blockAssignments?: Array<'primary' | 'secondary'>;
  primarySpeaker: string;
  primaryVoice: string;
  primaryStyle?: string;
  secondarySpeaker: string;
  secondaryVoice: string;
  secondaryStyle?: string;
}): FlashTtsDialogueTurn[] {
  const {
    slotKind,
    spokenText,
    actionItem,
    explicitTurns,
    lang,
    workspaceRoot,
    dialogueMode = 'alternating',
    blockAssignments,
    primarySpeaker,
    primaryVoice,
    primaryStyle,
    secondarySpeaker,
    secondaryVoice,
    secondaryStyle,
  } = options;

  const makeTurn = (isSecondary: boolean, text: string, customStyle?: string): FlashTtsDialogueTurn => ({
    speaker: isSecondary ? secondarySpeaker : primarySpeaker,
    voice: isSecondary ? secondaryVoice : primaryVoice,
    text,
    ...(customStyle || (isSecondary ? secondaryStyle : primaryStyle)
      ? { style: customStyle || (isSecondary ? secondaryStyle : primaryStyle) }
      : {}),
  });

  if (Array.isArray(explicitTurns) && explicitTurns.length > 0) {
    const mapped: FlashTtsDialogueTurn[] = [];
    const pLower = primarySpeaker.toLowerCase();
    const sLower = secondarySpeaker.toLowerCase();
    explicitTurns.forEach((rawTurn, idx) => {
      const cleaned = prepareTextForStudioTts(rawTurn.text, lang, workspaceRoot);
      if (!cleaned) return;
      const spRaw = String(rawTurn.speaker || '').trim().toLowerCase();
      let useSecondary: boolean;
      if (spRaw && spRaw === sLower) {
        useSecondary = true;
      } else if (spRaw && spRaw === pLower) {
        useSecondary = false;
      } else if (spRaw && /^(?:2|speaker[_\s-]*2|expert|specialist|guest|co-?host)$/i.test(spRaw)) {
        useSecondary = true;
      } else if (spRaw && /^(?:1|speaker[_\s-]*1|host|narrator|moderator|lead)$/i.test(spRaw)) {
        useSecondary = false;
      } else {
        useSecondary = idx % 2 === 1;
      }
      mapped.push(makeTurn(useSecondary, cleaned, rawTurn.style));
    });
    if (mapped.length > 0) {
      return mapped;
    }
  }

  const blocks = extractStage4SpeechBlocks({
    slotKind,
    spokenText,
    actionItem,
    lang,
    workspaceRoot,
  });
  if (blocks.length === 0) return [];

  if (dialogueMode === 'semantic' || (Array.isArray(blockAssignments) && blockAssignments.length > 0)) {
    const rawAssignments = blocks.map((b, idx) => ({
      speakerRole:
        blockAssignments && blockAssignments[idx]
          ? blockAssignments[idx]
          : classifyBlockRegisterHeuristic(b.text, b.kind),
      rationale: 'Slot assignment',
    }));
    const balancedAssignments =
      dialogueMode === 'semantic'
        ? enforceSemanticDualVoiceSlotBalance(blocks, rawAssignments)
        : rawAssignments;
    const rawTurns = blocks.map((b, idx) =>
      makeTurn(balancedAssignments[idx]?.speakerRole === 'secondary', b.text)
    );
    return mergeConsecutiveSpeakerTurns(rawTurns);
  }

  const turns: FlashTtsDialogueTurn[] = [];
  blocks.forEach((b, idx) => {
    if (b.kind === 'actionItem' && turns.length > 0) {
      const lastIsSecondary = turns[turns.length - 1].speaker === secondarySpeaker;
      turns.push(makeTurn(!lastIsSecondary, b.text));
    } else {
      turns.push(makeTurn(idx % 2 === 1, b.text));
    }
  });
  return turns;
}

/**
 * 2c. Optional Phase 4 Stage 4 Studio Narration Runner (`prompts/04_audio.md` -> `gemini-3.8-flash-tts`).
 * Synthesizes `overview` + `module_XX` studio voiceover tracks (single-speaker or multi-speaker dialogue)
 * in `stages/04_audio/output/`, writes `audio_manifest.json` + `thinking_trace.md`, updates `meta.stage4Telemetry`,
 * and automatically hydrates `SpeechPlayer` across `a2ui.html` & `a2ui_studio.html`.
 */
export async function runStage4Flow(input: {
  workspaceRoot: string;
  runId?: string;
  promptName?: string;
  promptDir?: string;
  concurrency?: number;
  dryRun?: boolean;
  artifactDir?: string;
  openBrowser?: boolean;
}): Promise<{
  success: boolean;
  runId: string;
  outputDir: string;
  slotCount: number;
  totalDurationSeconds?: number;
  manifestPath?: string;
  a2uiHtmlPath?: string;
  artifactHtmlPath?: string;
  items: Stage4AudioManifestItem[];
  usage: InteractionUsageTelemetry;
  dryRun?: boolean;
}> {
  const workspacePath = path.resolve(input.workspaceRoot || './workspace');
  const resolvedRunId = resolveDownstreamRunId(workspacePath, input.runId);
  const runDir = path.join(workspacePath, 'runs', resolvedRunId);
  const stage2Path = path.join(runDir, 'stages', '02_script', 'output', 'script_draft.json');
  if (!fs.existsSync(stage2Path)) {
    throw new Error(
      `Stage 2 artifact not found at ${stage2Path}. Run 'npm run cli:stage2 -- ${resolvedRunId}' before Stage 4.`
    );
  }

  const promptName = input.promptName || '04_audio';
  const contract = loadStagePromptContract(promptName, input.promptDir || './prompts');
  const isExternalHttpTts = contract.ttsProvider === 'http' || Boolean(contract.ttsEndpoint);
  if (contract.ttsProvider === 'http' && !contract.ttsEndpoint) {
    throw new Error(
      `Stage 4 contract (${promptName}.md) specifies ttsProvider: "http" without a ttsEndpoint URL.`
    );
  }
  const resolvedTtsProvider: 'gemini' | 'http' = isExternalHttpTts ? 'http' : 'gemini';
  const resolvedModel = isExternalHttpTts
    ? contract.model && contract.model !== GEMINI_FLASH_TTS_MODEL
      ? contract.model
      : 'external-http-tts'
    : contract.model || GEMINI_FLASH_TTS_MODEL;
  const primaryVoice = (contract.primaryVoice || contract.voice || 'Kore').trim() || 'Kore';
  const secondaryVoice = (contract.secondaryVoice || '').trim();
  const isMultiSpeaker = Boolean(secondaryVoice && secondaryVoice.toLowerCase() !== primaryVoice.toLowerCase());
  const primarySpeaker = (contract.primarySpeaker || 'Host').trim() || 'Host';
  const secondarySpeaker = (contract.secondarySpeaker || 'Expert').trim() || 'Expert';
  const dialogueMode: 'semantic' | 'alternating' =
    contract.dialogueMode === 'semantic' ||
    (!contract.dialogueMode && Boolean(contract.primaryRole || contract.secondaryRole))
      ? 'semantic'
      : 'alternating';
  const primaryRole =
    (contract.primaryRole || '').trim() ||
    'Warm pedagogical/editorial guide for everyday context, practical explanation, and actionable takeaways.';
  const secondaryRole =
    (contract.secondaryRole || '').trim() ||
    'Calm, serious domain/regulatory/risk specialist who steps in specifically for binding rules, critical hazards, statutory/technical mandates, and high-stakes warnings.';
  const resolvedVoiceLabel = isMultiSpeaker ? `${primaryVoice} & ${secondaryVoice}` : primaryVoice;
  const audioMimeType = contract.audioMimeType;
  const sampleRate = contract.sampleRate;
  const concurrency = Math.max(1, Math.min(4, input.concurrency ?? 2));

  const workspaceLocale = loadWorkspaceLocale(workspacePath);
  const rawStage2 = JSON.parse(fs.readFileSync(stage2Path, 'utf-8')) as Record<string, unknown>;
  const stage2Norm = normalizeStage2ForA2ui(rawStage2, resolvedRunId, workspaceLocale);
  const stage4Sample = `${stage2Norm.title}\n${stage2Norm.spokenScript || stage2Norm.scriptBody}`;
  const languageCode = resolveStage4LanguageCode(
    contract.languageCode ||
      (workspaceLocale.hasCustomFile && inferBcp47LanguageCode(stage4Sample) !== 'en-US'
        ? workspaceLocale.bcp47
        : undefined),
    stage4Sample
  );
  const isNativeGeminiTtsLang = !isExternalHttpTts && isGeminiTtsNativelySupported(languageCode);
  const isNonDefaultAccentLang = languageCode.toLowerCase() !== 'en-us';
  if (!isExternalHttpTts && !isNativeGeminiTtsLang && contract.voiceLock !== true) {
    console.log(
      `[Stage 4 Language Info]: "${languageCode}" is outside ${GEMINI_FLASH_TTS_MODEL}'s native catalog — skipping automatic /v1beta/voices Voice Design conditioning to prevent non-lexical sample_audio drift.`
    );
  }
  const rawPrimaryExplicit = contract.primaryVoiceDesignPrompt || contract.voiceDesignPrompt;
  const rawSecondaryExplicit = contract.secondaryVoiceDesignPrompt || contract.voiceDesignPrompt;
  const allowVoiceLock =
    !isExternalHttpTts &&
    (contract.voiceLock === true || (contract.voiceLock !== false && isNativeGeminiTtsLang));
  const primaryDesignPrompt =
    allowVoiceLock &&
    (rawPrimaryExplicit ||
      (isPrebuiltStudioVoiceName(primaryVoice) &&
        (contract.voiceLock === true || isNonDefaultAccentLang)))
      ? resolveStage4VoiceDesignPrompt({
          baseVoice: primaryVoice,
          languageCode,
          speakerRole: isMultiSpeaker ? 'guide' : undefined,
          explicitPrompt: rawPrimaryExplicit,
          locale: workspaceLocale,
        })
      : undefined;
  const secondaryDesignPrompt =
    isMultiSpeaker &&
    allowVoiceLock &&
    (rawSecondaryExplicit ||
      (isPrebuiltStudioVoiceName(secondaryVoice) &&
        (contract.voiceLock === true || isNonDefaultAccentLang)))
      ? resolveStage4VoiceDesignPrompt({
          baseVoice: secondaryVoice,
          languageCode,
          speakerRole: 'specialist',
          explicitPrompt: rawSecondaryExplicit,
          locale: workspaceLocale,
        })
      : undefined;
  const shouldLockPrimary =
    allowVoiceLock && isPrebuiltStudioVoiceName(primaryVoice) && Boolean(primaryDesignPrompt);
  const shouldLockSecondary =
    isMultiSpeaker &&
    allowVoiceLock &&
    isPrebuiltStudioVoiceName(secondaryVoice) &&
    Boolean(secondaryDesignPrompt);

  interface AudioSlotSpec {
    slotId: string;
    slotKind: 'overview' | 'module';
    moduleNumber: number;
    itemTitle: string;
    transcriptText: string;
    styleInstruction: string;
    turns?: FlashTtsDialogueTurn[];
    speakers?: Array<{ speaker: string; voice: string }>;
  }

  const rawSlots: Array<{
    slotId: string;
    slotKind: 'overview' | 'module';
    moduleNumber: number;
    itemTitle: string;
    subtitleOrBasis?: string;
    rawSourceText: string;
    actionItem?: string;
    dialogueTurns?: NormalizedA2uiDialogueTurn[];
  }> = [];

  const rawOverviewSource = stage2Norm.spokenScript || stage2Norm.scriptBody;
  if (
    prepareTextForStudioTts(rawOverviewSource, languageCode, workspacePath) ||
    stage2Norm.overviewDialogueTurns?.length
  ) {
    rawSlots.push({
      slotId: 'overview',
      slotKind: 'overview',
      moduleNumber: 0,
      itemTitle: stage2Norm.title,
      subtitleOrBasis: stage2Norm.subtitle,
      rawSourceText: rawOverviewSource,
      dialogueTurns: stage2Norm.overviewDialogueTurns,
    });
  }

  stage2Norm.modules.forEach((mod, idx) => {
    const slotNum = idx + 1;
    const slotId = `module_${String(slotNum).padStart(2, '0')}`;
    const rawModSource = mod.spokenNarration || mod.narration;
    if (
      prepareTextForStudioTts(rawModSource, languageCode, workspacePath) ||
      mod.dialogueTurns?.length
    ) {
      rawSlots.push({
        slotId,
        slotKind: 'module',
        moduleNumber: mod.number || slotNum,
        itemTitle: mod.title,
        subtitleOrBasis: mod.subtitleOrBasis,
        rawSourceText: rawModSource,
        actionItem: mod.spokenActionItem || mod.actionItem,
        dialogueTurns: mod.dialogueTurns,
      });
    }
  });

  if (rawSlots.length === 0) {
    throw new Error(
      `No spoken narration text found in ${stage2Path} to synthesize in Stage 4.`
    );
  }

  // Render a single constant, concise delivery style across all slots (omitting multi-bullet
  // `voice_guide.md` Markdown and per-slot varying module titles, which cause Gemini 3.8 TTS voice drift).
  const constantStyleInstruction = contract.template
    ? sanitizeTtsStyleInstruction(
        renderPromptTemplate(contract.template, {
          courseTitle: stage2Norm.title,
          title: stage2Norm.title,
          subtitle: stage2Norm.subtitle,
          subtitleOrBasis: stage2Norm.subtitle,
          audioSlot: 'course',
          slotId: 'course',
          slotKind: 'module',
          moduleNumber: '1',
          slotTitle: stage2Norm.title,
          itemTitle: stage2Norm.title,
          moduleTitle: stage2Norm.title,
          spokenText: '',
          text: '',
          narration: '',
          dialogueTranscript: '',
          style: '',
          speaker: primarySpeaker,
          primarySpeaker,
          primaryVoice,
          secondarySpeaker,
          secondaryVoice,
          voice: primaryVoice,
          languageCode,
          targetAudience: stage2Norm.targetAudience,
          voiceGuide: '',
          toneRules: '',
          globalIdentity: '',
          workspaceContext: '',
        })
      )
    : '';

  const startTimeMs = Date.now();
  const directorUsage: InteractionUsageTelemetry = {
    inputTokens: 0,
    thoughtsTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
  const directorTraceLines: string[] = [];
  let semanticAssignmentsBySlot:
    | Map<string, Array<{ speakerRole: 'primary' | 'secondary'; rationale: string }>>
    | undefined;

  const unlabeledSemanticSlots =
    isMultiSpeaker && dialogueMode === 'semantic'
      ? rawSlots
          .filter((rs) => !Array.isArray(rs.dialogueTurns) || rs.dialogueTurns.length === 0)
          .map((rs) => ({
            slotId: rs.slotId,
            slotKind: rs.slotKind,
            title: rs.itemTitle,
            blocks: extractStage4SpeechBlocks({
              slotKind: rs.slotKind,
              spokenText: rs.rawSourceText,
              actionItem: rs.actionItem,
              lang: languageCode,
              workspaceRoot: workspacePath,
            }),
          }))
          .filter((s) => s.blocks.length > 0)
      : [];

  if (!input.dryRun && !isExternalHttpTts) {
    getApiKey();
  }

  const hasGeminiApiKey = Boolean(
    String(
      process.env.GEMINI_API_KEY ||
        process.env.GOOGLE_API_KEY ||
        process.env.GOOGLE_GENAI_API_KEY ||
        ''
    ).trim()
  );

  const stage4Dir = path.join(runDir, 'stages', '04_audio');
  if (!input.dryRun && unlabeledSemanticSlots.length > 0 && (!isExternalHttpTts || hasGeminiApiKey)) {
    try {
      const activeAudioStack = resolveOksModelStack({ workspaceRoot: workspacePath });
      console.log(
        `[Stage 4 Voice Director]: Routing ${unlabeledSemanticSlots.length} slot(s) between "${primarySpeaker}" (${primaryVoice}) and "${secondarySpeaker}" (${secondaryVoice}) via ${activeAudioStack.decisionProvider}:${activeAudioStack.decisionModel}...`
      );
      const dirRes = await directSemanticDualVoiceAssignment({
        courseTitle: stage2Norm.title,
        primarySpeaker,
        primaryRole,
        secondarySpeaker,
        secondaryRole,
        workspaceRoot: workspacePath,
        stageDir: stage4Dir,
        slots: unlabeledSemanticSlots,
      });
      semanticAssignmentsBySlot = dirRes.assignmentsBySlot;
      directorUsage.inputTokens += dirRes.usage.inputTokens;
      directorUsage.thoughtsTokens += dirRes.usage.thoughtsTokens;
      directorUsage.outputTokens += dirRes.usage.outputTokens;
      directorUsage.totalTokens += dirRes.usage.totalTokens;
      console.log(
        `[Stage 4 Voice Director]: Semantic register assignment complete (${dirRes.usage.totalTokens} tokens)`
      );
      for (const s of unlabeledSemanticSlots) {
        const assigned = semanticAssignmentsBySlot.get(s.slotId) || [];
        const summary = assigned
          .map(
            (a, bIdx) =>
              `block ${bIdx + 1} -> \`${a.speakerRole === 'secondary' ? secondarySpeaker : primarySpeaker}\` (${a.rationale})`
          )
          .join('; ');
        directorTraceLines.push(`- **\`${s.slotId}\` (${s.title}):** ${summary}`);
      }
    } catch (err: any) {
      console.warn(
        `[Stage 4 Voice Director Warning]: Falling back to deterministic register heuristic: ${err?.message || String(err)}`
      );
    }
  }

  const slots: AudioSlotSpec[] = rawSlots.map((slot) => {
    if (isMultiSpeaker) {
      const pStyle =
        sanitizeTtsStyleInstruction(contract.primaryStyle) ||
        constantStyleInstruction ||
        undefined;
      const sStyle =
        sanitizeTtsStyleInstruction(contract.secondaryStyle) ||
        constantStyleInstruction ||
        undefined;
      const directedRoles = semanticAssignmentsBySlot
        ?.get(slot.slotId)
        ?.map((a) => a.speakerRole);
      const turns = segmentStage4DialogueTurns({
        slotKind: slot.slotKind,
        moduleNumber: slot.moduleNumber,
        title: slot.itemTitle,
        spokenText: slot.rawSourceText,
        actionItem: slot.actionItem,
        explicitTurns: slot.dialogueTurns,
        lang: languageCode,
        workspaceRoot: workspacePath,
        dialogueMode,
        blockAssignments: directedRoles,
        primarySpeaker,
        primaryVoice,
        primaryStyle: pStyle,
        secondarySpeaker,
        secondaryVoice,
        secondaryStyle: sStyle,
      });
      const dialogueTranscript = turns
        .map((t) => `[${t.speaker} (${t.voice})]: ${t.text}`)
        .join('\n\n');
      const usedSpeakerMap = new Map<string, string>();
      for (const t of turns) {
        if (t.speaker && t.voice && !usedSpeakerMap.has(t.speaker)) {
          usedSpeakerMap.set(t.speaker, t.voice);
        }
      }
      return {
        slotId: slot.slotId,
        slotKind: slot.slotKind,
        moduleNumber: slot.moduleNumber,
        itemTitle: slot.itemTitle,
        transcriptText: dialogueTranscript,
        styleInstruction: constantStyleInstruction,
        turns,
        speakers: Array.from(usedSpeakerMap.entries()).map(([speaker, voice]) => ({
          speaker,
          voice,
        })),
      };
    }

    const normalizedSingleBody = prepareTextForStudioTts(
      slot.rawSourceText,
      languageCode,
      workspacePath
    );
    const cleanedSingleAction =
      slot.slotKind === 'module' && slot.actionItem
        ? prepareTextForStudioTts(slot.actionItem, languageCode, workspacePath)
        : '';
    const shouldAppendSingleAction =
      Boolean(cleanedSingleAction) &&
      !normalizedSingleBody
        .toLowerCase()
        .includes(
          cleanedSingleAction.slice(0, Math.min(40, cleanedSingleAction.length)).toLowerCase()
        );
    const cleanedSingle =
      shouldAppendSingleAction && normalizedSingleBody
        ? `${normalizedSingleBody}\n\n${cleanedSingleAction}`
        : normalizedSingleBody || cleanedSingleAction;
    return {
      slotId: slot.slotId,
      slotKind: slot.slotKind,
      moduleNumber: slot.moduleNumber,
      itemTitle: slot.itemTitle,
      transcriptText: cleanedSingle,
      styleInstruction: constantStyleInstruction,
    };
  });

  const stage4OutDir = path.join(stage4Dir, 'output');
  const stage4InputPath = path.join(stage4Dir, 'input', 'prompt_assembled.md');
  fs.mkdirSync(path.dirname(stage4InputPath), { recursive: true });
  fs.mkdirSync(stage4OutDir, { recursive: true });

  const assembledDoc = [
    '---',
    `stage: 04_audio`,
    `ttsProvider: "${resolvedTtsProvider}"`,
    `model: ${resolvedModel}`,
    ...(isExternalHttpTts && contract.ttsEndpoint
      ? [`ttsEndpoint: ${JSON.stringify(contract.ttsEndpoint)}`]
      : []),
    `outputFormat: audio`,
    `voice: "${resolvedVoiceLabel}"`,
    `languageCode: "${languageCode}"`,
    `voiceLock: ${shouldLockPrimary || shouldLockSecondary || (!isExternalHttpTts && isCustomVoiceId(primaryVoice))}`,
    ...(primaryDesignPrompt ? [`voiceDesignPrompt: ${JSON.stringify(primaryDesignPrompt)}`] : []),
    ...(isMultiSpeaker
      ? [
          `dialogueMode: "${dialogueMode}"`,
          `primarySpeaker: "${primarySpeaker}"`,
          `primaryVoice: "${primaryVoice}"`,
          ...(dialogueMode === 'semantic' ? [`primaryRole: ${JSON.stringify(primaryRole)}`] : []),
          `secondarySpeaker: "${secondarySpeaker}"`,
          `secondaryVoice: "${secondaryVoice}"`,
          ...(dialogueMode === 'semantic' ? [`secondaryRole: ${JSON.stringify(secondaryRole)}`] : []),
        ]
      : []),
    ...(audioMimeType ? [`audioMimeType: "${audioMimeType}"`] : []),
    ...(sampleRate ? [`sampleRate: ${sampleRate}`] : []),
    ...(!isExternalHttpTts ? [`audioQa: ${contract.audioQa !== false}`] : []),
    `slotCount: ${slots.length}`,
    `assembledAt: ${new Date().toISOString()}`,
    '---',
    '',
    ...slots.flatMap((s) => [
      `## Slot: \`${s.slotId}\` — ${s.itemTitle}`,
      ...(s.turns && s.turns.length > 0
        ? [
            '',
            `**Speakers:** ${s.speakers?.map((sp) => `${sp.speaker} (\`${sp.voice}\`)`).join(', ') || resolvedVoiceLabel} (${s.turns.length} turn(s))`,
          ]
        : []),
      ...(s.styleInstruction && !isExternalHttpTts
        ? ['', `**Speech Metadata Style:**`, '', `> ${s.styleInstruction.replace(/\r?\n/g, '\n> ')}`]
        : []),
      '',
      `**Transcript (${s.transcriptText.length} chars):**`,
      '',
      s.transcriptText,
      '',
      '---',
      '',
    ]),
  ].join('\n');
  fs.writeFileSync(stage4InputPath, assembledDoc, 'utf-8');

  console.log(
    `--- Executing Stage 4: Studio Narration for Run: ${resolvedRunId} [provider: ${resolvedTtsProvider}, model: ${resolvedModel}, voice: ${resolvedVoiceLabel}, lang: ${languageCode}${isMultiSpeaker ? `, mode: ${dialogueMode}` : ''}, slots: ${slots.length}${input.dryRun ? ', DRY-RUN' : ''}] ---`
  );

  if (input.dryRun) {
    const metaPath = path.join(runDir, 'meta.json');
    try {
      const meta: Record<string, any> = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : { runId: resolvedRunId, createdAt: new Date().toISOString() };
      meta.stage4DryRun = {
        ttsProvider: resolvedTtsProvider,
        model: resolvedModel,
        ...(isExternalHttpTts && contract.ttsEndpoint ? { ttsEndpoint: contract.ttsEndpoint } : {}),
        voice: resolvedVoiceLabel,
        languageCode,
        ...(isMultiSpeaker ? { dialogueMode } : {}),
        voiceLock:
          shouldLockPrimary || shouldLockSecondary || (!isExternalHttpTts && isCustomVoiceId(primaryVoice)),
        ...(primaryDesignPrompt ? { voiceDesignPrompt: primaryDesignPrompt } : {}),
        ...(isMultiSpeaker ? { voicesUsed: [primaryVoice, secondaryVoice] } : {}),
        ...(audioMimeType ? { audioMimeType } : {}),
        ...(sampleRate ? { sampleRate } : {}),
        slotCount: slots.length,
        assembledInputPath: stage4InputPath,
      };
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    } catch {
      // Ignore metadata update errors
    }
    const firstSlot = slots[0];
    const sampleBody = isExternalHttpTts
      ? {
          provider: 'http',
          method: contract.ttsMethod || 'POST',
          resolvedPrimaryUrl: buildExternalHttpTtsUrl(contract.ttsEndpoint || '', {
            text: '[sample]',
            voice: primaryVoice,
            speaker: primarySpeaker,
            languageCode,
          }),
          ...(isMultiSpeaker
            ? {
                resolvedSecondaryUrl: buildExternalHttpTtsUrl(contract.ttsEndpoint || '', {
                  text: '[sample]',
                  voice: secondaryVoice,
                  speaker: secondarySpeaker,
                  languageCode,
                }),
              }
            : {}),
          sampleJsonBody: {
            [contract.ttsTextField || 'text']: `[Slot 1/${slots.length} (${firstSlot?.slotId}): ${firstSlot?.transcriptText.length || 0} chars -> ${stage4InputPath}]`,
            ...(contract.ttsVoiceField ? { [contract.ttsVoiceField]: primaryVoice } : {}),
            ...(contract.ttsLangField
              ? { [contract.ttsLangField]: languageCode.split('-')[0].toLowerCase() }
              : {}),
          },
        }
      : firstSlot?.turns && firstSlot.speakers && firstSlot.speakers.length >= 2
        ? {
            model: resolvedModel,
            input: [
              {
                type: 'user_input',
                content: firstSlot.turns.map((t, tIdx) => ({
                  type: 'text',
                  text: `[Turn ${tIdx + 1}/${firstSlot.turns!.length} (${t.speaker}): ${t.text.length} chars -> ${stage4InputPath}]`,
                  annotations: [
                    {
                      type: 'speech_metadata',
                      speaker: t.speaker,
                      ...(t.style ? { style: t.style } : {}),
                    },
                  ],
                })),
              },
            ],
            response_format: {
              type: 'audio',
              ...(audioMimeType ? { mime_type: audioMimeType } : {}),
              ...(sampleRate ? { sample_rate: sampleRate } : {}),
            },
            generation_config: {
              speech_config: {
                speakers: firstSlot.speakers.map((sp) => ({
                  ...sp,
                  language: languageCode,
                })),
              },
            },
            store: false,
          }
        : {
            model: resolvedModel,
            input: [
              {
                type: 'user_input',
                content: [
                  {
                    type: 'text',
                    text: `[Slot 1/${slots.length} (${firstSlot?.slotId}): ${firstSlot?.transcriptText.length || 0} chars -> ${stage4InputPath}]`,
                    ...(firstSlot?.styleInstruction
                      ? {
                          annotations: [
                            { type: 'speech_metadata', style: firstSlot.styleInstruction },
                          ],
                        }
                      : {}),
                  },
                ],
              },
            ],
            response_format: {
              type: 'audio',
              ...(audioMimeType ? { mime_type: audioMimeType } : {}),
              ...(sampleRate ? { sample_rate: sampleRate } : {}),
            },
            generation_config: {
              speech_config: [
                {
                  voice: shouldLockPrimary ? `voice_<locked:${primaryVoice}>` : primaryVoice,
                  language: languageCode,
                },
              ],
            },
            store: false,
          };
    console.log(
      `[DRY-RUN] Stage: 04_audio (${slots.length} narration track(s), provider: ${resolvedTtsProvider}, voice: ${resolvedVoiceLabel}, lang: ${languageCode}${isMultiSpeaker ? `, mode: ${dialogueMode}` : ''})`
    );
    if (unlabeledSemanticSlots.length > 0) {
      const dryAudioStack = resolveOksModelStack({ workspaceRoot: workspacePath });
      console.log(
        `[DRY-RUN] Dual-Voice Director: Would run 1x ${dryAudioStack.decisionModel} semantic register pass across ${unlabeledSemanticSlots.length} slot(s)`
      );
    }
    if (shouldLockPrimary || shouldLockSecondary) {
      console.log(
        `[DRY-RUN] Voice Lock: Would resolve/cache Voice Design persona via POST ${VOICES_API_URL} (workspace/_config/voice_locks.json)`
      );
    }
    console.log(`[DRY-RUN] Assembled Stage 4 Transcripts written to: ${stage4InputPath}`);
    console.log(
      isExternalHttpTts
        ? `[DRY-RUN] Would send chunked ${contract.ttsMethod || 'POST'} requests to ${contract.ttsEndpoint}`
        : `[DRY-RUN] Would send ${slots.length}x POST ${INTERACTIONS_API_URL}`
    );
    console.log(`[DRY-RUN] Sample Body:\n${JSON.stringify(sampleBody, null, 2)}`);
    console.log(`[DRY-RUN] Network calls skipped. Zero tokens spent.`);
    return {
      success: true,
      runId: resolvedRunId,
      outputDir: stage4OutDir,
      slotCount: slots.length,
      items: [],
      usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
      dryRun: true,
    };
  }

  if (!shouldLockPrimary && !shouldLockSecondary && fs.existsSync(stage4OutDir)) {
    try {
      for (const existingName of fs.readdirSync(stage4OutDir)) {
        if (/^voice_reference_[^/\\]+\.wav$/i.test(existingName)) {
          fs.unlinkSync(path.join(stage4OutDir, existingName));
        }
      }
    } catch {
      // Ignore stale voice_reference cleanup errors
    }
  }

  const locksFilePath = path.join(workspacePath, '_config', 'voice_locks.json');
  let synthesisPrimaryVoice = primaryVoice;
  let synthesisSecondaryVoice = secondaryVoice;
  const voiceLockOnlyUsage: InteractionUsageTelemetry = {
    inputTokens: 0,
    thoughtsTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
  const voiceLockTraceNotes: string[] = [];

  if (shouldLockPrimary && primaryDesignPrompt) {
    try {
      const lockRes = await ensureWorkspaceLockedVoice({
        locksFilePath,
        baseVoice: primaryVoice,
        languageCode,
        voiceDesignPrompt: primaryDesignPrompt,
        displayName: `${primaryVoice} (${languageCode} Studio Lock)`,
        model: resolvedModel,
        samplePreviewOutPath: path.join(
          stage4OutDir,
          `voice_reference_${primaryVoice.toLowerCase()}.wav`
        ),
        verifySampleLanguage: true,
        verifySampleLexicalIntegrity: contract.audioQa !== false,
        workspaceRoot: workspacePath,
        stageDir: stage4Dir,
      });
      synthesisPrimaryVoice = lockRes.voiceId;
      voiceLockOnlyUsage.inputTokens += lockRes.usage.inputTokens;
      voiceLockOnlyUsage.thoughtsTokens += lockRes.usage.thoughtsTokens;
      voiceLockOnlyUsage.outputTokens += lockRes.usage.outputTokens;
      voiceLockOnlyUsage.totalTokens += lockRes.usage.totalTokens;
      const statusTag = lockRes.fallbackToPrebuilt
        ? `fallback to prebuilt (${lockRes.usage.totalTokens} tokens)`
        : lockRes.cached
          ? 'cached'
          : `created (${lockRes.usage.totalTokens} tokens)`;
      console.log(
        `[Stage 4 Voice Lock]: ${lockRes.fallbackToPrebuilt ? 'Fallback' : 'Locked'} ${primaryVoice} -> ${lockRes.voiceId} (${languageCode}, ${statusTag})`
      );
      voiceLockTraceNotes.push(
        `\`${primaryVoice}\` -> \`${lockRes.voiceId}\` (\`${languageCode}\`, ${statusTag})`
      );
    } catch (err: any) {
      console.warn(
        `[Stage 4 Voice Lock Warning]: Falling back to prebuilt voice "${primaryVoice}": ${err?.message || String(err)}`
      );
    }
  }

  if (shouldLockSecondary && secondaryDesignPrompt) {
    try {
      const lockRes = await ensureWorkspaceLockedVoice({
        locksFilePath,
        baseVoice: secondaryVoice,
        languageCode,
        voiceDesignPrompt: secondaryDesignPrompt,
        displayName: `${secondaryVoice} (${languageCode} Studio Lock)`,
        model: resolvedModel,
        samplePreviewOutPath: path.join(
          stage4OutDir,
          `voice_reference_${secondaryVoice.toLowerCase()}.wav`
        ),
        verifySampleLanguage: true,
        verifySampleLexicalIntegrity: contract.audioQa !== false,
        workspaceRoot: workspacePath,
        stageDir: stage4Dir,
      });
      synthesisSecondaryVoice = lockRes.voiceId;
      voiceLockOnlyUsage.inputTokens += lockRes.usage.inputTokens;
      voiceLockOnlyUsage.thoughtsTokens += lockRes.usage.thoughtsTokens;
      voiceLockOnlyUsage.outputTokens += lockRes.usage.outputTokens;
      voiceLockOnlyUsage.totalTokens += lockRes.usage.totalTokens;
      const statusTag = lockRes.fallbackToPrebuilt
        ? `fallback to prebuilt (${lockRes.usage.totalTokens} tokens)`
        : lockRes.cached
          ? 'cached'
          : `created (${lockRes.usage.totalTokens} tokens)`;
      console.log(
        `[Stage 4 Voice Lock]: ${lockRes.fallbackToPrebuilt ? 'Fallback' : 'Locked'} ${secondaryVoice} -> ${lockRes.voiceId} (${languageCode}, ${statusTag})`
      );
      voiceLockTraceNotes.push(
        `\`${secondaryVoice}\` -> \`${lockRes.voiceId}\` (\`${languageCode}\`, ${statusTag})`
      );
    } catch (err: any) {
      console.warn(
        `[Stage 4 Voice Lock Warning]: Falling back to prebuilt voice "${secondaryVoice}": ${err?.message || String(err)}`
      );
    }
  }

  const mapDisplayVoiceToSynthesis = (v: string): string => {
    if (v === primaryVoice) return synthesisPrimaryVoice;
    if (isMultiSpeaker && v === secondaryVoice) return synthesisSecondaryVoice;
    return v;
  };
  const isNonEnglishSynthesis = !/^en(?:-|$)/i.test(languageCode.trim());
  const resolveTurnStyleForSynthesis = (
    rawStyle: string | undefined,
    mappedVoice: string
  ): string | undefined => {
    if (isExternalHttpTts) return rawStyle || undefined;
    if (isCustomVoiceId(mappedVoice)) {
      return (
        sanitizeStyleForLockedVoice(rawStyle) ||
        (isNonEnglishSynthesis ? DEFAULT_LOCKED_VOICE_VERBATIM_STYLE : undefined)
      );
    }
    return rawStyle || (isNonEnglishSynthesis ? DEFAULT_LOCKED_VOICE_VERBATIM_STYLE : undefined);
  };
  const stage4DecisionStack = resolveOksModelStack({ workspaceRoot: workspacePath });
  const wantsAudioQa =
    !isExternalHttpTts &&
    contract.audioQa !== false &&
    (stage4DecisionStack.decisionProvider === 'google' ||
      stage4DecisionStack.decisionProvider === 'openai');

  const resultsByIdx: Array<{
    item: Stage4AudioManifestItem;
    thoughts: string[];
    usage: InteractionUsageTelemetry;
    qaTelemetry?: FlashTtsAudioQaTelemetry;
  }> = new Array(slots.length);

  let nextIdx = 0;
  const worker = async () => {
    while (true) {
      const idx = nextIdx++;
      if (idx >= slots.length) break;
      const slot = slots[idx];
      const slotDisplayVoices =
        slot.speakers && slot.speakers.length > 0
          ? slot.speakers.map((sp) => sp.voice)
          : [primaryVoice];
      const slotSynthesisVoices = slotDisplayVoices.map(mapDisplayVoiceToSynthesis);
      const slotVoiceStr = slotDisplayVoices.join(' & ');
      const synthesisTurns = slot.turns?.map((t) => {
        const mappedVoice = t.voice
          ? mapDisplayVoiceToSynthesis(t.voice)
          : synthesisPrimaryVoice;
        return {
          ...t,
          voice: t.voice ? mappedVoice : undefined,
          style: resolveTurnStyleForSynthesis(t.style || slot.styleInstruction, mappedVoice),
        };
      });
      const synthesisSpeakers = slot.speakers?.map((sp) => ({
        speaker: sp.speaker,
        voice: mapDisplayVoiceToSynthesis(sp.voice),
      }));
      console.log(
        `[Stage 4 Audio ${idx + 1}/${slots.length}]: Synthesizing ${slot.slotId} ("${slot.itemTitle}", ${slot.transcriptText.length} chars, provider=${resolvedTtsProvider}, voice=${slotVoiceStr}, lang=${languageCode})...`
      );
      const ttsRes = isExternalHttpTts
        ? await generateExternalHttpTtsAudio({
            endpointTemplate: contract.ttsEndpoint!,
            method: contract.ttsMethod,
            transcriptText: slot.transcriptText,
            turns: synthesisTurns,
            speakers: synthesisSpeakers,
            voice: synthesisPrimaryVoice,
            languageCode,
            textField: contract.ttsTextField,
            voiceField: contract.ttsVoiceField,
            langField: contract.ttsLangField,
            bodyTemplate: contract.ttsBodyTemplate,
            authEnv: contract.ttsAuthEnv,
            authHeader: contract.ttsAuthHeader,
            sampleRate,
            maxChars: contract.ttsMaxChars,
          })
        : await generateFlashTtsAudioInteraction({
            transcriptText: slot.transcriptText,
            styleInstruction: resolveTurnStyleForSynthesis(
              slot.styleInstruction,
              synthesisPrimaryVoice
            ),
            turns: synthesisTurns,
            speakers: synthesisSpeakers,
            model: resolvedModel,
            voice: synthesisPrimaryVoice,
            languageCode,
            audioMimeType,
            sampleRate,
            ...(wantsAudioQa
              ? {
                  audioQa: {
                    enabled: true,
                    workspaceRoot: workspacePath,
                    stageDir: stage4Dir,
                    slotId: slot.slotId,
                    maxQaRetries: 2,
                  },
                }
              : {}),
          });

      for (const oldExt of ['.wav', '.mp3', '.ogg', '.pcm']) {
        const oldPath = path.join(stage4OutDir, `${slot.slotId}${oldExt}`);
        if (oldExt !== ttsRes.ext && fs.existsSync(oldPath)) {
          try {
            fs.unlinkSync(oldPath);
          } catch {
            // Ignore cleanup errors
          }
        }
      }

      const fileName = `${slot.slotId}${ttsRes.ext}`;
      const outPath = path.join(stage4OutDir, fileName);
      fs.writeFileSync(outPath, ttsRes.audioBuffer);
      const trackDur = ttsRes.durationSeconds ?? parseWavMetadata(ttsRes.audioBuffer).durationSeconds;
      console.log(
        `[Stage 4 Audio ${idx + 1}/${slots.length}]: Saved ${fileName} (${ttsRes.mimeType}, ${(ttsRes.audioBuffer.length / 1024).toFixed(1)} KB${trackDur > 0 ? `, ${trackDur.toFixed(1)}s` : ''}, ${ttsRes.usage.totalTokens} tokens)`
      );

      resultsByIdx[idx] = {
        item: {
          slotId: slot.slotId,
          moduleNumber: slot.moduleNumber,
          title: slot.itemTitle,
          voice: slotVoiceStr,
          voicesUsed: slotDisplayVoices,
          ...(slotSynthesisVoices.some((v, i) => v !== slotDisplayVoices[i])
            ? { lockedVoicesUsed: slotSynthesisVoices }
            : {}),
          languageCode,
          ...(slot.turns ? { turnCount: slot.turns.length } : {}),
          ...(trackDur > 0 ? { durationSeconds: trackDur } : {}),
          fileName,
          relativePath: `./stages/04_audio/output/${fileName}`,
          mimeType: ttsRes.mimeType,
          bytes: ttsRes.audioBuffer.length,
          charCount: slot.transcriptText.length,
        },
        thoughts: ttsRes.thoughts.map((t) => `[${slot.slotId}] ${t}`),
        usage: ttsRes.usage,
        ...(ttsRes.qaTelemetry ? { qaTelemetry: ttsRes.qaTelemetry } : {}),
      };
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, slots.length) }, () => worker())
  );

  const items = resultsByIdx.map((r) => r.item);
  const totalDurationSeconds = Number(
    items.reduce((sum, it) => sum + (it.durationSeconds || 0), 0).toFixed(2)
  );
  const allVoicesUsed = isMultiSpeaker ? [primaryVoice, secondaryVoice] : [primaryVoice];
  const allLockedVoicesUsed = isMultiSpeaker
    ? [synthesisPrimaryVoice, synthesisSecondaryVoice]
    : [synthesisPrimaryVoice];
  const hasVoiceLocks = allLockedVoicesUsed.some((v, i) => v !== allVoicesUsed[i]);
  const allThoughts = resultsByIdx.flatMap((r) => r.thoughts);
  const ttsUsage: InteractionUsageTelemetry = resultsByIdx.reduce(
    (acc, r) => ({
      inputTokens: acc.inputTokens + r.usage.inputTokens,
      thoughtsTokens: acc.thoughtsTokens + r.usage.thoughtsTokens,
      outputTokens: acc.outputTokens + r.usage.outputTokens,
      totalTokens: acc.totalTokens + r.usage.totalTokens,
    }),
    { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 }
  );
  const aggUsage: InteractionUsageTelemetry = {
    inputTokens:
      ttsUsage.inputTokens + directorUsage.inputTokens + voiceLockOnlyUsage.inputTokens,
    thoughtsTokens:
      ttsUsage.thoughtsTokens + directorUsage.thoughtsTokens + voiceLockOnlyUsage.thoughtsTokens,
    outputTokens:
      ttsUsage.outputTokens + directorUsage.outputTokens + voiceLockOnlyUsage.outputTokens,
    totalTokens:
      ttsUsage.totalTokens + directorUsage.totalTokens + voiceLockOnlyUsage.totalTokens,
  };
  const hasAuxStage4Tokens =
    directorUsage.totalTokens > 0 || voiceLockOnlyUsage.totalTokens > 0;
  const tokenBreakdownParts: string[] = [
    `tts=${ttsUsage.totalTokens}`,
    ...(directorUsage.totalTokens > 0 ? [`director=${directorUsage.totalTokens}`] : []),
    ...(voiceLockOnlyUsage.totalTokens > 0 ? [`voiceLock=${voiceLockOnlyUsage.totalTokens}`] : []),
  ];
  const audioQaDecisionTokens = resultsByIdx.reduce(
    (sum, r) => sum + (r.qaTelemetry?.decisionTokens || 0),
    0
  );
  const audioQaEvaluatedSegments = resultsByIdx.reduce(
    (sum, r) => sum + (r.qaTelemetry?.evaluatedSegments || 0),
    0
  );
  const audioQaRetriedSegments = resultsByIdx.reduce(
    (sum, r) => sum + (r.qaTelemetry?.retriedSegments || 0),
    0
  );
  const audioQaTotalRetries = resultsByIdx.reduce(
    (sum, r) => sum + (r.qaTelemetry?.totalRetries || 0),
    0
  );
  const audioQaRetriedSlots = resultsByIdx
    .filter((r) => (r.qaTelemetry?.retriedSegments || 0) > 0)
    .map((r) => r.item.slotId);
  const audioQaSummary =
    audioQaDecisionTokens > 0 || audioQaRetriedSegments > 0
      ? {
          decisionTokens: audioQaDecisionTokens,
          evaluatedSegments: audioQaEvaluatedSegments,
          retriedSegments: audioQaRetriedSegments,
          totalRetries: audioQaTotalRetries,
          retriedSlots: audioQaRetriedSlots,
        }
      : undefined;
  const durationMs = Date.now() - startTimeMs;

  const manifestPath = path.join(stage4OutDir, 'audio_manifest.json');
  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        stage: '04_audio',
        runId: resolvedRunId,
        ttsProvider: resolvedTtsProvider,
        model: resolvedModel,
        ...(isExternalHttpTts && contract.ttsEndpoint ? { ttsEndpoint: contract.ttsEndpoint } : {}),
        voice: resolvedVoiceLabel,
        voicesUsed: allVoicesUsed,
        ...(isMultiSpeaker ? { dialogueMode } : {}),
        ...(hasVoiceLocks ? { lockedVoicesUsed: allLockedVoicesUsed } : {}),
        languageCode,
        ...(totalDurationSeconds > 0 ? { totalDurationSeconds } : {}),
        ...(audioMimeType ? { audioMimeType } : {}),
        ...(sampleRate ? { sampleRate } : {}),
        ttsTokens: ttsUsage.totalTokens,
        ...(directorUsage.totalTokens > 0 ? { directorTokens: directorUsage.totalTokens } : {}),
        ...(voiceLockOnlyUsage.totalTokens > 0
          ? { voiceLockTokens: voiceLockOnlyUsage.totalTokens }
          : {}),
        ...(audioQaSummary ? { audioQa: audioQaSummary } : {}),
        totalTokens: aggUsage.totalTokens,
        generatedAt: new Date().toISOString(),
        items,
      },
      null,
      2
    ),
    'utf-8'
  );

  const traceLines: string[] = [
    `# 04_audio — Studio Speech Synthesis Trace`,
    '',
    `- **Provider:** \`${resolvedTtsProvider}\``,
    `- **Model:** \`${resolvedModel}\``,
    ...(isExternalHttpTts && contract.ttsEndpoint
      ? [`- **Endpoint Template:** \`${contract.ttsEndpoint}\``]
      : []),
    `- **Voice(s):** \`${resolvedVoiceLabel}\``,
    ...(isMultiSpeaker ? [`- **Dialogue Mode:** \`${dialogueMode}\``] : []),
    `- **Language Code:** \`${languageCode}\``,
    ...(voiceLockTraceNotes.length > 0
      ? [`- **Voice Design Lock (\`/v1beta/voices\`):** ${voiceLockTraceNotes.join(', ')}`]
      : []),
    `- **Generated Tracks:** ${items.length} (${items.map((it) => `\`${it.fileName}\``).join(', ')})`,
    ...(totalDurationSeconds > 0
      ? [`- **Total Audio Duration:** ${totalDurationSeconds.toFixed(1)}s (${(totalDurationSeconds / 60).toFixed(1)} min)`]
      : []),
    `- **Wall-Clock Synthesis Time:** ${(durationMs / 1000).toFixed(1)}s`,
    `- **Input Tokens:** ${aggUsage.inputTokens}`,
    `- **Thinking Tokens:** ${aggUsage.thoughtsTokens}`,
    `- **Output Tokens:** ${aggUsage.outputTokens}`,
    `- **Total Tokens:** ${aggUsage.totalTokens}${hasAuxStage4Tokens ? ` (${tokenBreakdownParts.join(', ')})` : ''}`,
    ...(audioQaSummary
      ? [
          `- **Multimodal Audio QA (\`${stage4DecisionStack.decisionModel}\`):** ${audioQaSummary.evaluatedSegments} segment(s) checked (${audioQaSummary.decisionTokens} decision tokens, ${audioQaSummary.retriedSegments} retried segment(s)${audioQaSummary.retriedSlots.length > 0 ? `: ${audioQaSummary.retriedSlots.map((s) => `\`${s}\``).join(', ')}` : ''})`,
        ]
      : []),
    ...(directorTraceLines.length > 0
      ? [
          '',
          `## Dual-Voice Register Director (\`${resolveOksModelStack({ workspaceRoot: workspacePath }).decisionModel}\`)`,
          '',
          ...directorTraceLines,
        ]
      : []),
    '',
    `## Reasoning Steps (${allThoughts.length})`,
    '',
    ...(allThoughts.length > 0
      ? allThoughts.flatMap((t, idx) => [`### Step ${idx + 1}`, t, ''])
      : ['_No reasoning summary steps emitted._']),
  ];
  fs.writeFileSync(path.join(stage4OutDir, 'thinking_trace.md'), traceLines.join('\n'), 'utf-8');

  const metaPath = path.join(runDir, 'meta.json');
  try {
    const meta: Record<string, any> = fs.existsSync(metaPath)
      ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
      : { runId: resolvedRunId, createdAt: new Date().toISOString() };
    meta.stage4Telemetry = {
      ttsProvider: resolvedTtsProvider,
      model: resolvedModel,
      ...(isExternalHttpTts && contract.ttsEndpoint ? { ttsEndpoint: contract.ttsEndpoint } : {}),
      voice: resolvedVoiceLabel,
      voicesUsed: allVoicesUsed,
      ...(isMultiSpeaker ? { dialogueMode } : {}),
      ...(hasVoiceLocks ? { lockedVoicesUsed: allLockedVoicesUsed } : {}),
      languageCode,
      trackCount: items.length,
      ...(totalDurationSeconds > 0 ? { totalDurationSeconds } : {}),
      files: items.map((it) => it.fileName),
      ttsTokens: ttsUsage.totalTokens,
      ...(directorUsage.totalTokens > 0 ? { directorTokens: directorUsage.totalTokens } : {}),
      ...(voiceLockOnlyUsage.totalTokens > 0
        ? { voiceLockTokens: voiceLockOnlyUsage.totalTokens }
        : {}),
      ...(audioQaSummary ? { audioQa: audioQaSummary } : {}),
      inputTokens: aggUsage.inputTokens,
      thoughtsTokens: aggUsage.thoughtsTokens,
      outputTokens: aggUsage.outputTokens,
      totalTokens: aggUsage.totalTokens,
      durationMs,
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  } catch {
    // Ignore meta update errors
  }

  console.log(
    `[Stage 4 Telemetry]: tracks=${items.length}, voice=${resolvedVoiceLabel}${totalDurationSeconds > 0 ? `, audio=${totalDurationSeconds.toFixed(1)}s` : ''}, input=${aggUsage.inputTokens}, thoughts=${aggUsage.thoughtsTokens}, output=${aggUsage.outputTokens}, total=${aggUsage.totalTokens} tokens${hasAuxStage4Tokens ? ` [${tokenBreakdownParts.join(', ')}]` : ''} (${(durationMs / 1000).toFixed(1)}s)`
  );

  let a2uiHtmlPath: string | undefined;
  let artifactHtmlPath: string | undefined;
  try {
    const a2uiRes = generateA2uiSurface(resolvedRunId, {
      workspaceRoot: workspacePath,
      artifactDir: input.artifactDir,
      openBrowser: input.openBrowser,
    });
    a2uiHtmlPath = a2uiRes.htmlOutputPath;
    artifactHtmlPath = a2uiRes.artifactHtmlPath;
    console.log(
      `[Stage 4 A2UI Studio Hydrated]: ${a2uiRes.htmlOutputPath}${a2uiRes.artifactHtmlPath ? ` (artifact: ${a2uiRes.artifactHtmlPath})` : ''}`
    );
  } catch (err: any) {
    console.warn(`[Stage 4 A2UI Warning]: ${err?.message || String(err)}`);
  }

  return {
    success: true,
    runId: resolvedRunId,
    outputDir: stage4OutDir,
    slotCount: slots.length,
    ...(totalDurationSeconds > 0 ? { totalDurationSeconds } : {}),
    manifestPath,
    ...(a2uiHtmlPath ? { a2uiHtmlPath } : {}),
    ...(artifactHtmlPath ? { artifactHtmlPath } : {}),
    items,
    usage: aggUsage,
  };
}
