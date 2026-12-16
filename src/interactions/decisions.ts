import * as fs from 'fs';
import * as path from 'path';

import { executeWithRetryAndFallback, getApiKey, type InteractionUsageTelemetry } from './client.js';
import {
  type ComputeTier,
  DECISIONS_API_URL,
  GEMINI_DECISION_FALLBACK_MODEL,
  GEMINI_DECISION_MODEL,
  INTERACTIONS_API_REVISION,
  type ThinkingLevel,
  enforceComputeTierFloor,
  normalizeComputeTier,
  resolveOksModelStack,
  selectGemini4TierModel,
} from './env.js';

export type DecisionQuestionType = 'noul' | 'choice' | 'score';

export interface DecisionNoulQuestion {
  type: 'noul';
  instructions: string;
  trueDescription?: string;
  falseDescription?: string;
}

export interface DecisionChoiceQuestion {
  type: 'choice';
  instructions: string;
  criteria: Record<string, string>;
}

export interface DecisionScoreQuestion {
  type: 'score';
  instructions: string;
  criteria: string[];
}

export type DecisionQuestionSpec =
  | DecisionNoulQuestion
  | DecisionChoiceQuestion
  | DecisionScoreQuestion;

export interface DecisionTextBlock {
  type: 'text';
  text: string;
}

export interface DecisionMediaBlock {
  type: 'image' | 'document' | 'audio' | 'video';
  mime_type: string;
  data?: string;
  uri?: string;
  resolution?: 'low' | 'medium' | 'high' | 'ultra_high';
}

export type DecisionContentBlock = DecisionTextBlock | DecisionMediaBlock;
export type DecisionInput = string | DecisionContentBlock[];

export interface DecisionAnswer {
  type: DecisionQuestionType;
  confidence?: number;
  noul?: number;
  choice?: string;
  score?: number;
  probabilities?: Record<string, number>;
  legend?: Record<string, string>;
}

export interface DecisionTraceEntry {
  checkpoint: string;
  provider: string;
  model: string;
  timestamp: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  fallbackUsed?: boolean;
  answers: Record<string, DecisionAnswer>;
}

export interface DecisionBatchResult {
  provider: 'google' | 'jev' | 'openai' | 'generative-fallback';
  model: string;
  latencyMs: number;
  answers: Record<string, DecisionAnswer>;
  usage: InteractionUsageTelemetry;
  fallbackUsed?: boolean;
}

/**
 * Formats questions and multimodal inputs for Google's `POST /v1beta/decisions` endpoint
 * (`gemini-decision-2` / `gemini-decision-1`), matching the canonical `noul` / `choice` / `string[]` `score` wire schema.
 */
export function buildGoogleDecisionsRequestBody(
  input: DecisionInput,
  questions: Record<string, DecisionQuestionSpec>,
  model: string = GEMINI_DECISION_MODEL
): Record<string, any> {
  const wireQuestions: Record<string, any> = {};
  for (const [key, q] of Object.entries(questions)) {
    const cleanKey = key.trim();
    if (!cleanKey) continue;
    if (q.type === 'noul') {
      wireQuestions[cleanKey] = {
        type: 'noul',
        instructions: q.instructions,
        ...(q.trueDescription || q.falseDescription
          ? {
              criteria: {
                ...(q.trueDescription ? { true_description: q.trueDescription } : {}),
                ...(q.falseDescription ? { false_description: q.falseDescription } : {}),
              },
            }
          : {}),
      };
    } else if (q.type === 'choice') {
      wireQuestions[cleanKey] = {
        type: 'choice',
        instructions: q.instructions,
        criteria: { ...q.criteria },
      };
    } else {
      wireQuestions[cleanKey] = {
        type: 'score',
        instructions: q.instructions,
        criteria: q.criteria.filter((lvl) => String(lvl).trim().length > 0),
      };
    }
  }

  return {
    model,
    input,
    questions: wireQuestions,
  };
}

/**
 * Formats questions for TypeSafe Jev / Cloudflare Clef (`/v1/systemone`).
 */
export function buildJevDecisionsRequestBody(
  input: DecisionInput,
  questions: Record<string, DecisionQuestionSpec>,
  model: string = 'jev-1'
): Record<string, any> {
  return buildGoogleDecisionsRequestBody(input, questions, model);
}

/**
 * Formats questions for OpenAI's Decisions API (`/v1/decisions`, mapping `noul` -> `predicate`).
 */
export function buildOpenAiDecisionsRequestBody(
  input: DecisionInput,
  questions: Record<string, DecisionQuestionSpec>,
  model: string = 'gpt-6-luna'
): Record<string, any> {
  const wireQuestions: Record<string, any> = {};
  for (const [key, q] of Object.entries(questions)) {
    const cleanKey = key.trim();
    if (!cleanKey) continue;
    if (q.type === 'noul') {
      wireQuestions[cleanKey] = {
        type: 'predicate',
        instructions: q.instructions,
        ...(q.trueDescription || q.falseDescription
          ? {
              criteria: {
                ...(q.trueDescription ? { true_description: q.trueDescription } : {}),
                ...(q.falseDescription ? { false_description: q.falseDescription } : {}),
              },
            }
          : {}),
      };
    } else if (q.type === 'choice') {
      wireQuestions[cleanKey] = {
        type: 'choice',
        instructions: q.instructions,
        choices: { ...q.criteria },
      };
    } else {
      wireQuestions[cleanKey] = {
        type: 'score',
        instructions: q.instructions,
        criteria: q.criteria.filter((lvl) => String(lvl).trim().length > 0),
      };
    }
  }

  const normalizedInput =
    typeof input === 'string'
      ? input
      : input.map((b) =>
          b.type === 'text'
            ? { type: 'input_text', text: b.text }
            : b.type === 'image' && b.data
              ? { type: 'input_image', image_url: `data:${b.mime_type};base64,${b.data}` }
              : b
        );

  return {
    model,
    input: normalizedInput,
    questions: wireQuestions,
  };
}

/**
 * Normalizes raw answer payloads across Google (`/v1beta/decisions`), Jev (`/v1/systemone`),
 * and OpenAI (`/v1/decisions`) into a single typed `Record<string, DecisionAnswer>` shape.
 */
export function normalizeDecisionAnswers(
  rawPayload: any,
  questions: Record<string, DecisionQuestionSpec>
): Record<string, DecisionAnswer> {
  const rawMap: Record<string, any> =
    (rawPayload && typeof rawPayload === 'object'
      ? rawPayload.answers || rawPayload.decisions || rawPayload.results || rawPayload
      : {}) || {};
  const normalized: Record<string, DecisionAnswer> = {};

  for (const [key, spec] of Object.entries(questions)) {
    const entry = rawMap[key];
    if (entry === undefined || entry === null) continue;

    if (spec.type === 'noul') {
      const prob =
        typeof entry === 'number'
          ? entry
          : typeof entry === 'boolean'
            ? entry
              ? 1
              : 0
            : typeof entry.noul === 'number'
              ? entry.noul
              : typeof entry.predicate === 'number'
                ? entry.predicate
                : typeof entry.probability === 'number'
                  ? entry.probability
                  : typeof entry.value === 'boolean'
                    ? entry.value
                      ? 1
                      : 0
                    : undefined;
      normalized[key] = {
        type: 'noul',
        ...(prob !== undefined ? { noul: Math.max(0, Math.min(1, prob)) } : {}),
        ...(typeof entry?.confidence === 'number' ? { confidence: entry.confidence } : {}),
      };
    } else if (spec.type === 'choice') {
      const probs: Record<string, number> | undefined =
        entry?.probabilities && typeof entry.probabilities === 'object'
          ? entry.probabilities
          : entry?.scores && typeof entry.scores === 'object'
            ? entry.scores
            : undefined;
      let picked: string | undefined =
        typeof entry === 'string'
          ? entry
          : typeof entry?.choice === 'string'
            ? entry.choice
            : typeof entry?.selected === 'string'
              ? entry.selected
              : typeof entry?.value === 'string'
                ? entry.value
                : undefined;
      if (!picked && probs) {
        let bestKey = '';
        let bestVal = -Infinity;
        for (const [optK, optV] of Object.entries(probs)) {
          if (typeof optV === 'number' && optV > bestVal) {
            bestVal = optV;
            bestKey = optK;
          }
        }
        if (bestKey) picked = bestKey;
      }
      normalized[key] = {
        type: 'choice',
        ...(picked ? { choice: picked } : {}),
        ...(typeof entry?.confidence === 'number' ? { confidence: entry.confidence } : {}),
        ...(probs ? { probabilities: probs } : {}),
      };
    } else {
      const scoreVal =
        typeof entry === 'number'
          ? entry
          : typeof entry?.score === 'number'
            ? entry.score
            : typeof entry?.value === 'number'
              ? entry.value
              : undefined;
      normalized[key] = {
        type: 'score',
        ...(scoreVal !== undefined ? { score: scoreVal } : {}),
        ...(typeof entry?.confidence === 'number' ? { confidence: entry.confidence } : {}),
        ...(entry?.probabilities && typeof entry.probabilities === 'object'
          ? { probabilities: entry.probabilities }
          : {}),
        ...(entry?.legend && typeof entry.legend === 'object' ? { legend: entry.legend } : {}),
      };
    }
  }

  return normalized;
}

/**
 * Appends a structured `DecisionTraceEntry` to `stages/<stage>/output/decision_trace.json`
 * so every System-1 decision gate leaves an inspectable, calibrated ICM trace on disk.
 */
export function appendDecisionTrace(stageDir: string, entry: DecisionTraceEntry): string {
  const outPath = path.join(stageDir, 'output', 'decision_trace.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  let existing: DecisionTraceEntry[] = [];
  if (fs.existsSync(outPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(outPath, 'utf-8'));
      if (Array.isArray(parsed)) {
        existing = parsed;
      } else if (parsed && typeof parsed === 'object') {
        existing = [parsed as DecisionTraceEntry];
      }
    } catch {
      existing = [];
    }
  }
  existing.push(entry);
  fs.writeFileSync(outPath, JSON.stringify(existing, null, 2), 'utf-8');
  return outPath;
}

async function runGenerativeDecisionFallback(
  input: DecisionInput,
  questions: Record<string, DecisionQuestionSpec>,
  fallbackModel: string
): Promise<DecisionBatchResult> {
  const startMs = Date.now();
  const textContext =
    typeof input === 'string'
      ? input
      : input
          .filter((b): b is DecisionTextBlock => b.type === 'text')
          .map((b) => b.text)
          .join('\n\n');

  const properties: Record<string, any> = {};
  const required: string[] = [];
  const questionDescriptions: string[] = [];

  for (const [k, q] of Object.entries(questions)) {
    required.push(k);
    if (q.type === 'noul') {
      properties[k] = { type: 'number' };
      questionDescriptions.push(
        `- "${k}" (probability 0.0 to 1.0): ${q.instructions}${q.trueDescription ? ` [1.0 = ${q.trueDescription}]` : ''}${q.falseDescription ? ` [0.0 = ${q.falseDescription}]` : ''}`
      );
    } else if (q.type === 'choice') {
      const opts = Object.keys(q.criteria);
      properties[k] = { type: 'string', enum: opts };
      const optSummary = Object.entries(q.criteria)
        .map(([id, desc]) => `${id} (${desc})`)
        .join('; ');
      questionDescriptions.push(`- "${k}" (pick one of [${opts.join(', ')}]): ${q.instructions} -> ${optSummary}`);
    } else {
      properties[k] = { type: 'number' };
      const rubric = q.criteria.map((lvl, idx) => `${idx}: ${lvl}`).join(' | ');
      questionDescriptions.push(
        `- "${k}" (numeric rubric score 0 to ${Math.max(1, q.criteria.length - 1)}): ${q.instructions} [${rubric}]`
      );
    }
  }

  const promptText = [
    'Evaluate the following structured decision questions against the input context and return ONLY a JSON object matching the schema.',
    '',
    'QUESTIONS:',
    ...questionDescriptions,
    '',
    'INPUT CONTEXT:',
    textContext.slice(0, 48_000),
  ].join('\n');

  const { result, usedModel } = await executeWithRetryAndFallback(
    {
      model: fallbackModel,
      promptText,
      thinkingLevel: 'LOW',
      maxOutputTokens: 4096,
      includeThoughts: false,
      outputFormat: 'json',
      outputJsonSchema: {
        type: 'object',
        properties,
        required,
      },
      store: false,
    },
    1,
    'LOW'
  );

  const parsed = JSON.parse(result.text);
  const answers = normalizeDecisionAnswers(parsed, questions);
  return {
    provider: 'generative-fallback',
    model: usedModel,
    latencyMs: Date.now() - startMs,
    answers,
    usage: result.usage,
    fallbackUsed: true,
  };
}

/**
 * Evaluates a batch of bounded `noul`, `choice`, and `score` questions in a single forward pass
 * (`0` output tokens on native Decision APIs: Google `gemini-decision-2`, TypeSafe `Jev` / `Clef`,
 * or OpenAI `Decisions`), with optional automatic same-key fallback to `gemini-4-hydrogen` (`LOW`)
 * and automatic `decision_trace.json` logging when `stageDir` + `checkpoint` are supplied.
 */
export async function evaluateDecisions(options: {
  input: DecisionInput;
  questions: Record<string, DecisionQuestionSpec>;
  workspaceRoot?: string;
  provider?: 'google' | 'jev' | 'openai';
  model?: string;
  stageDir?: string;
  checkpoint?: string;
  allowGenerativeFallback?: boolean;
}): Promise<DecisionBatchResult> {
  const stack = resolveOksModelStack({ workspaceRoot: options.workspaceRoot });
  const targetProvider =
    options.provider ||
    (stack.decisionProvider === 'google' ||
    stack.decisionProvider === 'jev' ||
    stack.decisionProvider === 'openai'
      ? stack.decisionProvider
      : 'google');
  const targetModel = options.model || stack.decisionModel || GEMINI_DECISION_MODEL;
  const startMs = Date.now();

  let batchResult: DecisionBatchResult;

  try {
    if (targetProvider === 'jev') {
      const jevKey = String(process.env.JEV_API_KEY || process.env.CF_API_TOKEN || '').trim();
      if (!jevKey) {
        throw new Error('Missing JEV_API_KEY or CF_API_TOKEN for Jev / Clef Decision provider.');
      }
      const endpoint = process.env.OKS_JEV_API_URL || 'https://api.typesafe.ai/v1/systemone';
      const body = buildJevDecisionsRequestBody(options.input, options.questions, targetModel);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jevKey}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`Jev Decision API error [${res.status}]: ${await res.text()}`);
      }
      const data: any = await res.json();
      const answers = normalizeDecisionAnswers(data, options.questions);
      const inToks = Number(data?.usage?.input_tokens ?? data?.usage?.total_input_tokens ?? 0);
      batchResult = {
        provider: 'jev',
        model: targetModel,
        latencyMs: Date.now() - startMs,
        answers,
        usage: { inputTokens: inToks, thoughtsTokens: 0, outputTokens: 0, totalTokens: inToks },
      };
    } else if (targetProvider === 'openai') {
      const openAiKey = String(process.env.OPENAI_API_KEY || '').trim();
      if (!openAiKey) {
        throw new Error('Missing OPENAI_API_KEY for OpenAI Decisions provider.');
      }
      const endpoint = process.env.OKS_OPENAI_DECISIONS_URL || 'https://api.openai.com/v1/decisions';
      const body = buildOpenAiDecisionsRequestBody(options.input, options.questions, targetModel);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openAiKey}`,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        throw new Error(`OpenAI Decisions API error [${res.status}]: ${await res.text()}`);
      }
      const data: any = await res.json();
      const answers = normalizeDecisionAnswers(data, options.questions);
      const inToks = Number(data?.usage?.input_tokens ?? data?.usage?.total_input_tokens ?? 0);
      batchResult = {
        provider: 'openai',
        model: targetModel,
        latencyMs: Date.now() - startMs,
        answers,
        usage: { inputTokens: inToks, thoughtsTokens: 0, outputTokens: 0, totalTokens: inToks },
      };
    } else {
      const apiKey = getApiKey();
      const endpoint = process.env.OKS_GOOGLE_DECISIONS_URL || DECISIONS_API_URL;
      const sendGoogleDecision = async (mdl: string) =>
        fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Api-Revision': INTERACTIONS_API_REVISION,
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(buildGoogleDecisionsRequestBody(options.input, options.questions, mdl)),
        });

      let usedGoogleModel = targetModel;
      let res = await sendGoogleDecision(usedGoogleModel);
      if (
        !res.ok &&
        usedGoogleModel === GEMINI_DECISION_MODEL &&
        (res.status === 404 || res.status === 429 || res.status >= 500)
      ) {
        await res.text().catch(() => '');
        usedGoogleModel = GEMINI_DECISION_FALLBACK_MODEL;
        res = await sendGoogleDecision(usedGoogleModel);
      }
      if (!res.ok) {
        const errText = await res.text();
        const err: any = new Error(
          `Gemini Decisions API Error (${usedGoogleModel}) [${res.status} ${res.statusText}]: ${errText}`
        );
        err.statusCode = res.status;
        throw err;
      }
      const data: any = await res.json();
      const answers = normalizeDecisionAnswers(data, options.questions);
      const rawUsage = data?.usage || {};
      const inToks = Number(rawUsage.total_input_tokens ?? 0);
      const outToks = Number(rawUsage.total_output_tokens ?? 0);
      batchResult = {
        provider: 'google',
        model: usedGoogleModel,
        latencyMs: Date.now() - startMs,
        answers,
        usage: {
          inputTokens: inToks,
          thoughtsTokens: 0,
          outputTokens: outToks,
          totalTokens: Number(rawUsage.total_tokens ?? inToks + outToks),
        },
      };
    }
  } catch (err: any) {
    const hasMediaBlocks =
      Array.isArray(options.input) && options.input.some((b) => b.type !== 'text');
    if (options.allowGenerativeFallback !== false && stack.hasGeminiKey && !hasMediaBlocks) {
      console.warn(
        `[Decision Engine Fallback]: ${err?.message || String(err)} -> falling back to ${stack.lightModel} (LOW)`
      );
      batchResult = await runGenerativeDecisionFallback(
        options.input,
        options.questions,
        stack.lightModel
      );
    } else {
      throw err;
    }
  }

  if (options.stageDir && options.checkpoint) {
    appendDecisionTrace(options.stageDir, {
      checkpoint: options.checkpoint,
      provider: batchResult.provider,
      model: batchResult.model,
      timestamp: new Date().toISOString(),
      latencyMs: batchResult.latencyMs,
      inputTokens: batchResult.usage.inputTokens,
      outputTokens: batchResult.usage.outputTokens,
      ...(batchResult.fallbackUsed ? { fallbackUsed: true } : {}),
      answers: batchResult.answers,
    });
  }

  return batchResult;
}

export interface StageComputeRouteResult {
  tier: ComputeTier;
  model: string;
  thinkingLevel: ThinkingLevel;
  fallbackModel: string;
  fallbackThinkingLevel: ThinkingLevel;
  routedBy: 'pinned' | 'deterministic' | 'google' | 'jev' | 'openai' | 'generative-fallback';
  taskMode?: 'binary_or_rubric' | 'generative';
  needsWebSearch?: number;
  confidence?: number;
  probabilities?: Record<string, number>;
  usage: InteractionUsageTelemetry;
}

/**
 * Cognitive Front-Door Compute Router (`System 1` -> `System 2`):
 * When a stage contract specifies `model: auto` or `thinkingLevel: auto`, evaluates epistemic &
 * structural complexity in a single ~150 ms Decision pass (`0` output tokens) and maps:
 * - `light`    -> `gemini-4-hydrogen` (`LOW`)
 * - `standard` -> `gemini-4-neon` (`MEDIUM` / `HIGH` on research)
 * - `deep`     -> `gemini-4-carbon` (`HIGH`)
 */
export async function routeStageComputeWithDecision(options: {
  stage: string;
  contractModel: string;
  isAutoModel?: boolean;
  isAutoThinking?: boolean;
  explicitThinkingLevel?: ThinkingLevel;
  defaultTier: ComputeTier;
  minTier?: ComputeTier;
  minThinkingLevel?: ThinkingLevel;
  contextSummary: string;
  workspaceRoot?: string;
  stageDir?: string;
  dryRun?: boolean;
}): Promise<StageComputeRouteResult> {
  const stack = resolveOksModelStack({ workspaceRoot: options.workspaceRoot });
  const zeroUsage: InteractionUsageTelemetry = {
    inputTokens: 0,
    thoughtsTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };

  if (!options.isAutoModel && !options.isAutoThinking) {
    const pinnedThinking = options.explicitThinkingLevel || 'MEDIUM';
    const fallbackThinking: ThinkingLevel = pinnedThinking === 'HIGH' ? 'MEDIUM' : 'LOW';
    return {
      tier: options.defaultTier,
      model: options.contractModel,
      thinkingLevel: pinnedThinking,
      fallbackModel: options.contractModel,
      fallbackThinkingLevel: fallbackThinking,
      routedBy: 'pinned',
      usage: zeroUsage,
    };
  }

  const deterministicTier = enforceComputeTierFloor(options.defaultTier, options.minTier);
  if (
    options.dryRun ||
    (stack.decisionProvider !== 'google' &&
      stack.decisionProvider !== 'jev' &&
      stack.decisionProvider !== 'openai')
  ) {
    const sel = selectGemini4TierModel(deterministicTier, stack, {
      minThinkingLevel: options.minThinkingLevel,
    });
    return {
      tier: sel.tier,
      model: options.isAutoModel ? sel.model : options.contractModel,
      thinkingLevel: options.isAutoThinking
        ? sel.thinkingLevel
        : options.explicitThinkingLevel || sel.thinkingLevel,
      fallbackModel: options.isAutoModel ? sel.fallbackModel : options.contractModel,
      fallbackThinkingLevel: sel.fallbackThinkingLevel,
      routedBy: 'deterministic',
      usage: zeroUsage,
    };
  }

  try {
    const batch = await evaluateDecisions({
      workspaceRoot: options.workspaceRoot,
      stageDir: options.stageDir,
      checkpoint: `${options.stage}_compute_router`,
      allowGenerativeFallback: false,
      input: options.contextSummary.slice(0, 16_000),
      questions: {
        task_mode: {
          type: 'choice',
          instructions:
            'Determine whether this pipeline stage can be satisfied purely as a bounded yes/no, discrete choice, or rubric score, or whether it requires open-ended prose/structured synthesis.',
          criteria: {
            binary_or_rubric:
              'Bounded classification, yes/no predicate check, option selection, or rubric scoring with zero prose generation.',
            generative:
              'Requires authoring grounded prose, multi-section documents, structured JSON deliverables, or narrative synthesis.',
          },
        },
        compute_tier: {
          type: 'choice',
          instructions:
            'Select the optimal reasoning and model tier based strictly on epistemic complexity, multi-source reconciliation depth, formal/quantitative precision, source conflict density, and schema breadth (do not judge complexity by prompt length alone).',
          criteria: {
            light:
              'Straightforward single-pass formatting, short summary, UI translation, or low-ambiguity transformation with minimal cross-referencing.',
            standard:
              'Structured multi-section synthesis, multi-module course/briefing authoring, or moderately complex research over clear primary sources.',
            deep:
              'High-stakes multi-source research, dense statutory/technical/scientific cross-referencing, conflicting primary sources, or intricate multi-entity reasoning.',
          },
        },
        needs_web_search: {
          type: 'noul',
          instructions:
            'Does executing this stage accurately require live external web search beyond the context already supplied?',
          trueDescription:
            'Requires live web search to verify external facts, current standards, or unhydrated primary sources.',
          falseDescription:
            'Can be completed accurately from the supplied verified artifacts and workspace context alone.',
        },
      },
    });

    const rawPickedTier = normalizeComputeTier(
      batch.answers.compute_tier?.choice,
      deterministicTier
    );
    const effectiveTier = enforceComputeTierFloor(rawPickedTier, options.minTier);
    const sel = selectGemini4TierModel(effectiveTier, stack, {
      minThinkingLevel: options.minThinkingLevel,
    });
    const taskMode =
      batch.answers.task_mode?.choice === 'binary_or_rubric' ? 'binary_or_rubric' : 'generative';

    return {
      tier: sel.tier,
      model: options.isAutoModel ? sel.model : options.contractModel,
      thinkingLevel: options.isAutoThinking
        ? sel.thinkingLevel
        : options.explicitThinkingLevel || sel.thinkingLevel,
      fallbackModel: options.isAutoModel ? sel.fallbackModel : options.contractModel,
      fallbackThinkingLevel: sel.fallbackThinkingLevel,
      routedBy: batch.provider,
      taskMode,
      needsWebSearch: batch.answers.needs_web_search?.noul,
      confidence: batch.answers.compute_tier?.confidence,
      probabilities: batch.answers.compute_tier?.probabilities,
      usage: batch.usage,
    };
  } catch (err: any) {
    console.warn(
      `[Compute Router Warning]: Falling back to deterministic ${deterministicTier} tier (${err?.message || String(err)})`
    );
    const sel = selectGemini4TierModel(deterministicTier, stack, {
      minThinkingLevel: options.minThinkingLevel,
    });
    return {
      tier: sel.tier,
      model: options.isAutoModel ? sel.model : options.contractModel,
      thinkingLevel: options.isAutoThinking
        ? sel.thinkingLevel
        : options.explicitThinkingLevel || sel.thinkingLevel,
      fallbackModel: options.isAutoModel ? sel.fallbackModel : options.contractModel,
      fallbackThinkingLevel: sel.fallbackThinkingLevel,
      routedBy: 'deterministic',
      usage: zeroUsage,
    };
  }
}
