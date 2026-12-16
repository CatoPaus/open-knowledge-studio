import * as fs from 'fs';
import * as path from 'path';

/**
 * Lightweight, zero-dependency `.env.local` / `.env` loader.
 * Safely reads `.env.local` and `.env` in `cwd` (default `process.cwd()`) if present,
 * populating `envTarget[key]` only for keys not already set in `envTarget`.
 * Supports UTF-8, UTF-8 BOM, and UTF-16LE BOM (e.g. Windows PowerShell `>`).
 */
export function loadDotEnvIfExists(
  cwd: string = process.cwd(),
  envTarget: Record<string, string | undefined> = process.env
): Record<string, string> {
  const loaded: Record<string, string> = {};
  const seenKeys = new Set<string>();
  for (const fileName of ['.env.local', '.env']) {
    const filePath = path.resolve(cwd, fileName);
    if (!fs.existsSync(filePath)) continue;
    try {
      const rawBuf = fs.readFileSync(filePath);
      const rawContent =
        rawBuf.length >= 2 && rawBuf[0] === 0xff && rawBuf[1] === 0xfe
          ? rawBuf.subarray(2).toString('utf16le')
          : rawBuf.toString('utf-8').replace(/^\uFEFF/, '');
      const lines = rawContent.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line.startsWith('#')) continue;
        const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
        if (!match) continue;
        const key = match[1];
        const rawVal = match[2].trim();
        let val = rawVal;

        if (rawVal.startsWith('"') || rawVal.startsWith("'")) {
          const quote = rawVal[0];
          const findClosingQuote = (str: string): number => {
            for (let c = 1; c < str.length; c++) {
              if (quote === '"' && str[c] === '\\') {
                c++;
                continue;
              }
              if (str[c] === quote) {
                return c;
              }
            }
            return -1;
          };

          let closeIdx = findClosingQuote(rawVal);
          let lookaheadIdx = i;
          let candidateVal = rawVal;
          while (closeIdx === -1 && lookaheadIdx + 1 < lines.length) {
            lookaheadIdx++;
            candidateVal += '\n' + lines[lookaheadIdx];
            closeIdx = findClosingQuote(candidateVal);
          }

          const trailingAfterQuote = closeIdx !== -1 ? candidateVal.slice(closeIdx + 1) : '';
          if (closeIdx !== -1 && /^\s*(?:#.*)?$/.test(trailingAfterQuote)) {
            i = lookaheadIdx;
            const inner = candidateVal.slice(1, closeIdx);
            val =
              quote === '"'
                ? inner.replace(/\\(["\\nrt])/g, (_, ch: string) => {
                    if (ch === 'n') return '\n';
                    if (ch === 'r') return '\r';
                    if (ch === 't') return '\t';
                    return ch;
                  })
                : inner;
          } else {
            const commentIdx = rawVal.search(/(?:^|\s+)#/);
            val = (commentIdx !== -1 ? rawVal.slice(0, commentIdx) : rawVal).trim();
          }
        } else {
          const commentIdx = rawVal.search(/(?:^|\s+)#/);
          val = (commentIdx !== -1 ? rawVal.slice(0, commentIdx) : rawVal).trim();
        }

        if (seenKeys.has(key)) continue;
        seenKeys.add(key);
        if (envTarget[key] === undefined) {
          envTarget[key] = val;
          loaded[key] = val;
        }
      }
    } catch {
      // Ignore unreadable dotenv file
    }
  }
  return loaded;
}

loadDotEnvIfExists();

export const GEMINI_4_HYDROGEN_MODEL = 'gemini-4-hydrogen' as const;
export const GEMINI_4_NEON_MODEL = 'gemini-4-neon' as const;
export const GEMINI_4_CARBON_MODEL = 'gemini-4-carbon' as const;
export const GEMINI_DECISION_MODEL = 'gemini-decision-2' as const;
export const GEMINI_DECISION_FALLBACK_MODEL = 'gemini-decision-1' as const;
export const GEMINI_NANO_BANANA_MODEL = 'gemini-nano-banana-3' as const;
export const GEMINI_FLASH_TTS_MODEL = 'gemini-3.8-flash-tts' as const;
export const GEMINI_OMNI_VIDEO_MODEL = 'gemini-omni-1.2-flash' as const;

export const DEFAULT_GEMINI_LIGHT_MODEL = GEMINI_4_HYDROGEN_MODEL;
export const DEFAULT_GEMINI_STANDARD_MODEL = GEMINI_4_NEON_MODEL;
export const DEFAULT_GEMINI_DEEP_MODEL = GEMINI_4_CARBON_MODEL;

export const INTERACTIONS_API_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
export const DECISIONS_API_URL = 'https://generativelanguage.googleapis.com/v1beta/decisions';
export const VOICES_API_URL = 'https://generativelanguage.googleapis.com/v1beta/voices';
export const INTERACTIONS_API_REVISION = '2026-05-20';

export type Gemini4ModelId =
  | typeof GEMINI_4_HYDROGEN_MODEL
  | typeof GEMINI_4_NEON_MODEL
  | typeof GEMINI_4_CARBON_MODEL;

export type ComputeTier = 'light' | 'standard' | 'deep';

/**
 * Gemini 4 Thinking Level (`LOW`, `MEDIUM`, `HIGH`, `XHIGH`).
 * Note: `MINIMAL` is not supported on Gemini 4, `XHIGH` is supported on `gemini-4-hydrogen`
 * and `gemini-4-neon` (clamped to `HIGH` on `gemini-4-carbon`), and legacy sampling parameters
 * (`temperature`, `topP`, `topK`) are deprecated and omitted.
 */
export type ThinkingLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'XHIGH';

export function normalizeThinkingLevel(
  level?: string,
  defaultLevel: ThinkingLevel = 'MEDIUM'
): ThinkingLevel {
  if (!level) return defaultLevel;
  const upper = level.trim().toUpperCase();
  if (upper === 'LOW' || upper === 'MEDIUM' || upper === 'HIGH' || upper === 'XHIGH') {
    return upper;
  }
  return defaultLevel;
}

/**
 * Clamps `XHIGH` -> `HIGH` on models that cap thinking levels at `HIGH` (such as `gemini-4-carbon`).
 */
export function clampThinkingLevelForModel(model: string, level: ThinkingLevel): ThinkingLevel {
  const clean = String(model || '').trim().toLowerCase().replace(/^models\//, '');
  if (level === 'XHIGH' && clean !== GEMINI_4_HYDROGEN_MODEL && clean !== GEMINI_4_NEON_MODEL) {
    return 'HIGH';
  }
  return level;
}

/**
 * Normalizes a generative Gemini 4 model identifier, resolving `"auto"` to `fallbackModel`
 * and stripping any leading `models/` or `googleai/` prefix.
 */
export function normalizeGemini4ModelId(
  rawModel?: string,
  fallbackModel: string = DEFAULT_GEMINI_STANDARD_MODEL
): string {
  const cleaned = String(rawModel || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^(?:googleai|google|models)\//i, '');
  if (!cleaned || /^auto$/i.test(cleaned)) {
    return fallbackModel;
  }
  return cleaned;
}

/**
 * Returns `true` when `model` supports `/v1beta/interactions` `system_input` mid-conversation
 * system instructions and `added_tools` / `removed_tools` updates without breaking prompt cache.
 */
export function supportsMidConversationSystemInput(model: string): boolean {
  const cleaned = normalizeGemini4ModelId(model, '');
  return (
    cleaned === GEMINI_4_CARBON_MODEL ||
    cleaned === GEMINI_4_NEON_MODEL ||
    cleaned === GEMINI_4_HYDROGEN_MODEL
  );
}

export function normalizeComputeTier(
  tier?: string,
  defaultTier: ComputeTier = 'standard'
): ComputeTier {
  if (!tier) return defaultTier;
  const lower = tier.trim().toLowerCase();
  if (lower === 'light' || lower === 'standard' || lower === 'deep') {
    return lower;
  }
  return defaultTier;
}

const COMPUTE_TIER_RANK: Record<ComputeTier, number> = {
  light: 0,
  standard: 1,
  deep: 2,
};

export function enforceComputeTierFloor(tier: ComputeTier, minTier?: ComputeTier): ComputeTier {
  if (!minTier) return tier;
  return COMPUTE_TIER_RANK[tier] < COMPUTE_TIER_RANK[minTier] ? minTier : tier;
}

export interface OksResolvedModelStack {
  provider: 'google' | 'openai' | 'anthropic' | 'unconfigured';
  decisionProvider: 'google' | 'jev' | 'openai' | 'anthropic' | 'heuristic';
  lightModel: string;
  standardModel: string;
  deepModel: string;
  decisionModel: string;
  imageModel: string;
  ttsModel: string;
  videoModel: string;
  hasGeminiKey: boolean;
}

/**
 * Deterministically resolves the active role-based model stack (`< 1 ms`, 0 network calls).
 * Whenever `GEMINI_API_KEY` (`GOOGLE_API_KEY` / `GOOGLE_GENAI_API_KEY`) is detected, Google's
 * Gemini 4 tier trio (`hydrogen` -> `neon` -> `carbon`) + `gemini-decision-2` wins Priority #1
 * unless explicitly overridden in `workspace/_config/models.json` or `OKS_*_MODEL` env vars.
 */
export function resolveOksModelStack(options?: {
  workspaceRoot?: string;
  env?: Record<string, string | undefined>;
}): OksResolvedModelStack {
  const env = options?.env || process.env;
  if (
    options?.env === undefined &&
    !env.GEMINI_API_KEY &&
    !env.GOOGLE_API_KEY &&
    !env.GOOGLE_GENAI_API_KEY
  ) {
    loadDotEnvIfExists(options?.workspaceRoot ? path.resolve(options.workspaceRoot, '..') : process.cwd(), env);
    if (options?.workspaceRoot) {
      loadDotEnvIfExists(path.resolve(options.workspaceRoot), env);
    }
  }

  let fileOverrides: Record<string, any> = {};
  if (options?.workspaceRoot) {
    const modelsJsonPath = path.join(path.resolve(options.workspaceRoot), '_config', 'models.json');
    if (fs.existsSync(modelsJsonPath)) {
      try {
        fileOverrides = JSON.parse(fs.readFileSync(modelsJsonPath, 'utf-8')) || {};
      } catch {
        fileOverrides = {};
      }
    }
  }

  const hasGeminiKey = Boolean(
    String(env.GEMINI_API_KEY || env.GOOGLE_API_KEY || env.GOOGLE_GENAI_API_KEY || '').trim()
  );
  const hasOpenAiKey = Boolean(String(env.OPENAI_API_KEY || '').trim());
  const hasAnthropicKey = Boolean(String(env.ANTHROPIC_API_KEY || '').trim());
  const hasJevKey = Boolean(String(env.JEV_API_KEY || env.CF_API_TOKEN || '').trim());

  const forcedProvider = String(env.OKS_PROVIDER || fileOverrides.provider || '')
    .trim()
    .toLowerCase();

  let provider: OksResolvedModelStack['provider'] = 'unconfigured';
  if (forcedProvider === 'google' || (hasGeminiKey && !forcedProvider)) {
    provider = 'google';
  } else if (forcedProvider === 'openai' || (!hasGeminiKey && hasOpenAiKey && !forcedProvider)) {
    provider = 'openai';
  } else if (
    forcedProvider === 'anthropic' ||
    (!hasGeminiKey && !hasOpenAiKey && hasAnthropicKey && !forcedProvider)
  ) {
    provider = 'anthropic';
  } else if (hasGeminiKey) {
    provider = 'google';
  }

  const rawDecOverride = String(
    env.OKS_DECISION_MODEL || fileOverrides.decisionModel || fileOverrides.decision || ''
  ).trim();
  let decisionProvider: OksResolvedModelStack['decisionProvider'] = 'heuristic';
  let decisionModel = GEMINI_DECISION_MODEL as string;

  if (rawDecOverride) {
    const lowerDec = rawDecOverride.toLowerCase();
    if (lowerDec.startsWith('jev/') || lowerDec.startsWith('clef/')) {
      decisionProvider = 'jev';
      decisionModel = rawDecOverride.split('/').slice(1).join('/');
    } else if (lowerDec.startsWith('openai/')) {
      decisionProvider = 'openai';
      decisionModel = rawDecOverride.slice('openai/'.length);
    } else if (lowerDec.startsWith('google/')) {
      decisionProvider = 'google';
      decisionModel = rawDecOverride.slice('google/'.length);
    } else if (lowerDec === 'heuristic' || lowerDec === 'none' || lowerDec === 'off') {
      decisionProvider = 'heuristic';
      decisionModel = 'heuristic';
    } else {
      decisionProvider = hasGeminiKey ? 'google' : hasJevKey ? 'jev' : hasOpenAiKey ? 'openai' : 'heuristic';
      decisionModel = rawDecOverride;
    }
  } else if (hasGeminiKey) {
    decisionProvider = 'google';
    decisionModel = GEMINI_DECISION_MODEL;
  } else if (hasJevKey) {
    decisionProvider = 'jev';
    decisionModel = 'jev-1';
  } else if (hasOpenAiKey) {
    decisionProvider = 'openai';
    decisionModel = 'gpt-6-luna';
  } else if (hasAnthropicKey) {
    decisionProvider = 'anthropic';
    decisionModel = 'claude-haiku-4-5';
  }

  const lightModel = normalizeGemini4ModelId(
    env.OKS_LIGHT_MODEL || fileOverrides.lightModel || fileOverrides.light,
    DEFAULT_GEMINI_LIGHT_MODEL
  );
  const standardModel = normalizeGemini4ModelId(
    env.OKS_STANDARD_MODEL ||
      env.OKS_SYNTHESIS_MODEL ||
      fileOverrides.standardModel ||
      fileOverrides.standard,
    DEFAULT_GEMINI_STANDARD_MODEL
  );
  const deepModel = normalizeGemini4ModelId(
    env.OKS_DEEP_MODEL || env.OKS_RESEARCH_MODEL || fileOverrides.deepModel || fileOverrides.deep,
    DEFAULT_GEMINI_DEEP_MODEL
  );

  return {
    provider,
    decisionProvider,
    lightModel,
    standardModel,
    deepModel,
    decisionModel,
    imageModel: String(env.OKS_IMAGE_MODEL || fileOverrides.imageModel || GEMINI_NANO_BANANA_MODEL).trim(),
    ttsModel: String(env.OKS_TTS_MODEL || fileOverrides.ttsModel || GEMINI_FLASH_TTS_MODEL).trim(),
    videoModel: String(env.OKS_VIDEO_MODEL || fileOverrides.videoModel || GEMINI_OMNI_VIDEO_MODEL).trim(),
    hasGeminiKey,
  };
}

export interface TierModelSelection {
  tier: ComputeTier;
  model: string;
  thinkingLevel: ThinkingLevel;
  fallbackModel: string;
  fallbackThinkingLevel: ThinkingLevel;
}

/**
 * Maps a `ComputeTier` (`light` | `standard` | `deep`) onto the active Gemini 4 model trio:
 * - `light`    -> `gemini-4-hydrogen` (`LOW`)
 * - `standard` -> `gemini-4-neon` (`MEDIUM`, fallback `gemini-4-hydrogen` `MEDIUM`)
 * - `deep`     -> `gemini-4-carbon` (`HIGH`, fallback `gemini-4-neon` `HIGH`)
 */
export function selectGemini4TierModel(
  tier: ComputeTier,
  stack?: OksResolvedModelStack,
  options?: { minThinkingLevel?: ThinkingLevel }
): TierModelSelection {
  const resolved = stack || resolveOksModelStack();
  const rank: Record<ThinkingLevel, number> = { LOW: 0, MEDIUM: 1, HIGH: 2, XHIGH: 3 };
  const bumpThinking = (base: ThinkingLevel): ThinkingLevel => {
    if (!options?.minThinkingLevel) return base;
    return rank[base] < rank[options.minThinkingLevel] ? options.minThinkingLevel : base;
  };

  if (tier === 'light') {
    const lvl = clampThinkingLevelForModel(resolved.lightModel, bumpThinking('LOW'));
    return {
      tier: 'light',
      model: resolved.lightModel,
      thinkingLevel: lvl,
      fallbackModel: resolved.lightModel,
      fallbackThinkingLevel: 'LOW',
    };
  }
  if (tier === 'standard') {
    const lvl = clampThinkingLevelForModel(resolved.standardModel, bumpThinking('MEDIUM'));
    return {
      tier: 'standard',
      model: resolved.standardModel,
      thinkingLevel: lvl,
      fallbackModel: resolved.lightModel,
      fallbackThinkingLevel: clampThinkingLevelForModel(resolved.lightModel, lvl),
    };
  }
  const lvl = clampThinkingLevelForModel(resolved.deepModel, bumpThinking('HIGH'));
  return {
    tier: 'deep',
    model: resolved.deepModel,
    thinkingLevel: lvl,
    fallbackModel: resolved.standardModel,
    fallbackThinkingLevel: clampThinkingLevelForModel(resolved.standardModel, 'HIGH'),
  };
}
