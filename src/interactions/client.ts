import {
  DEFAULT_GEMINI_STANDARD_MODEL,
  INTERACTIONS_API_REVISION,
  INTERACTIONS_API_URL,
  type ThinkingLevel,
  clampThinkingLevelForModel,
  loadDotEnvIfExists,
  normalizeGemini4ModelId,
  supportsMidConversationSystemInput,
} from './env.js';

export interface InteractionUsageTelemetry {
  inputTokens: number;
  thoughtsTokens: number;
  outputTokens: number;
  totalTokens: number;
}

export interface InteractionFunctionToolSpec {
  type: 'function';
  name: string;
  description?: string;
  parameters?: Record<string, any>;
}

export interface InteractionRemovedToolRef {
  type: 'function';
  name: string;
}

/**
 * Mid-conversation system instruction & dynamic function-tool delta (`system_input` step on
 * `/v1beta/interactions`), preserving server-side prompt cache across `previous_interaction_id` turns.
 */
export interface MidConversationSystemInput {
  text?: string;
  addedTools?: InteractionFunctionToolSpec[];
  removedTools?: Array<InteractionRemovedToolRef | string>;
}

export interface Gemini4InteractionResult {
  id?: string;
  model: string;
  status?: string;
  text: string;
  thoughts: string[];
  searchQueries: string[];
  steps: any[];
  usage: InteractionUsageTelemetry;
}

export interface Gemini4RequestOptions {
  model?: string;
  systemInstruction?: string;
  /**
   * Mid-conversation instruction / tool-delta step (`type: "system_input"`).
   * Requires `previousInteractionId`; keep top-level `tools` and `systemInstruction` unchanged from
   * Turn 1 and mutate custom function tools exclusively via `systemInput.addedTools` / `removedTools`.
   */
  systemInput?: MidConversationSystemInput;
  promptText?: string;
  steps?: any[];
  thinkingLevel: ThinkingLevel;
  maxOutputTokens: number;
  includeThoughts?: boolean;
  useGoogleSearch?: boolean;
  tools?: any[];
  outputFormat?: 'text' | 'json';
  outputJsonSchema?: Record<string, any>;
  store?: boolean;
  previousInteractionId?: string;
  onThought?: (thoughtStep: string, allThoughts: string[]) => void;
  onSearchQuery?: (queries: string[], allQueries: string[]) => void;
  onTextDelta?: (deltaText: string, accumulatedText: string) => void;
}

export function getApiKey(): string {
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY && !process.env.GOOGLE_GENAI_API_KEY) {
    loadDotEnvIfExists();
  }
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || process.env.GOOGLE_GENAI_API_KEY;
  if (!key) {
    throw new Error(
      'Missing GEMINI_API_KEY environment variable. Add GEMINI_API_KEY="your-key" to .env.local.'
    );
  }
  return key;
}

export function isRetryableError(err: any): boolean {
  const status = err?.statusCode || err?.status;
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('aborted') ||
    msg.includes('error reading from the stream')
  );
}

/**
 * Validates and constructs `/v1beta/interactions` `input` steps, including optional mid-conversation
 * `system_input` (`text`, `added_tools`, `removed_tools`) placed directly ahead of `user_input`.
 * Enforces all `/v1beta/interactions` `system_input` invariants up front so invalid tool/step
 * combinations fail fast with a descriptive error rather than an opaque HTTP 400.
 */
export function buildInteractionInputSteps(
  options: Pick<
    Gemini4RequestOptions,
    'model' | 'promptText' | 'steps' | 'systemInput' | 'previousInteractionId'
  >,
  resolvedModel?: string
): any[] {
  const modelId = normalizeGemini4ModelId(
    resolvedModel || options.model,
    DEFAULT_GEMINI_STANDARD_MODEL
  );
  const baseSteps =
    options.steps && options.steps.length > 0
      ? options.steps.map((s) => ({ ...s }))
      : [
          {
            type: 'user_input',
            content: [{ type: 'text', text: options.promptText || '' }],
          },
        ];

  if (!options.systemInput) {
    return baseSteps;
  }

  if (!options.previousInteractionId || !String(options.previousInteractionId).trim()) {
    throw new Error(
      'Mid-conversation system_input requires a non-empty previousInteractionId (chained stateful turn).'
    );
  }
  if (!supportsMidConversationSystemInput(modelId)) {
    throw new Error(
      `Mid-conversation system_input is only supported on Gemini 4 models (gemini-4-carbon, gemini-4-neon, gemini-4-hydrogen); received "${modelId}".`
    );
  }
  if (baseSteps.some((s) => s?.type === 'system_input')) {
    throw new Error(
      'At most one system_input step is permitted per turn; options.steps already contains a system_input step.'
    );
  }
  if (baseSteps.some((s) => s?.type === 'function_result')) {
    throw new Error(
      'Cannot send system_input during a function_result loop; wait until the next user_input turn.'
    );
  }

  const userInputIdx = baseSteps.findIndex((s) => s?.type === 'user_input');
  if (userInputIdx === -1) {
    throw new Error(
      'Mid-conversation system_input must be sent directly before a user_input step (standalone system_input is rejected by /v1beta/interactions).'
    );
  }

  const text = typeof options.systemInput.text === 'string' ? options.systemInput.text.trim() : '';
  const rawAdded = Array.isArray(options.systemInput.addedTools)
    ? options.systemInput.addedTools
    : [];
  const rawRemoved = Array.isArray(options.systemInput.removedTools)
    ? options.systemInput.removedTools
    : [];

  const addedTools = rawAdded.map((tool) => {
    if (!tool || tool.type !== 'function' || !String(tool.name || '').trim()) {
      throw new Error(
        'system_input.addedTools only supports custom { type: "function", name, ... } declarations (built-in tools like google_search and MCP servers cannot be added mid-conversation).'
      );
    }
    return {
      type: 'function' as const,
      name: String(tool.name).trim(),
      ...(tool.description ? { description: tool.description } : {}),
      ...(tool.parameters ? { parameters: tool.parameters } : {}),
    };
  });

  const removedTools = rawRemoved.map((entry) => {
    if (typeof entry === 'string') {
      const name = entry.trim();
      if (!name) {
        throw new Error('system_input.removedTools cannot contain empty tool names.');
      }
      return { type: 'function' as const, name };
    }
    if (!entry || entry.type !== 'function' || !String(entry.name || '').trim()) {
      throw new Error(
        'system_input.removedTools entries must be { type: "function", name: "<active_fn>" }.'
      );
    }
    return { type: 'function' as const, name: String(entry.name).trim() };
  });

  if (!text && addedTools.length === 0 && removedTools.length === 0) {
    throw new Error(
      'Mid-conversation system_input must include non-empty text unless addedTools or removedTools is provided.'
    );
  }

  const systemStep: Record<string, any> = {
    type: 'system_input',
  };
  if (text) {
    systemStep.content = [{ type: 'text', text }];
  }
  if (removedTools.length > 0) {
    systemStep.removed_tools = removedTools;
  }
  if (addedTools.length > 0) {
    systemStep.added_tools = addedTools;
  }

  const combined = [...baseSteps];
  combined.splice(userInputIdx, 0, systemStep);
  return combined;
}

/**
 * Direct SSE streaming client for Gemini 4 (`gemini-4-hydrogen`, `gemini-4-neon`, `gemini-4-carbon`)
 * via the Google AI Interactions API (`/v1beta/interactions`). Zero external framework bloat.
 */
export async function streamGemini4Interaction(
  options: Gemini4RequestOptions
): Promise<Gemini4InteractionResult> {
  const apiKey = getApiKey();
  const resolvedModel = normalizeGemini4ModelId(options.model, DEFAULT_GEMINI_STANDARD_MODEL);
  const effectiveThinking = clampThinkingLevelForModel(resolvedModel, options.thinkingLevel);
  const tools: any[] = [];
  if (options.useGoogleSearch) {
    tools.push({ type: 'google_search' });
  }
  if (Array.isArray(options.tools)) {
    tools.push(...options.tools);
  }

  const inputSteps = buildInteractionInputSteps(options, resolvedModel);
  const storeInteraction =
    options.store !== undefined ? Boolean(options.store) : Boolean(options.previousInteractionId);

  const requestBody: Record<string, any> = {
    model: resolvedModel,
    ...(options.systemInstruction ? { system_instruction: options.systemInstruction } : {}),
    tools: tools.length > 0 ? tools : undefined,
    generation_config: {
      max_output_tokens: options.maxOutputTokens,
      thinking_level: effectiveThinking.toLowerCase(),
      thinking_summaries: options.includeThoughts === false ? 'none' : 'auto',
    },
    stream: true,
    store: storeInteraction,
    input: inputSteps,
  };

  if (options.previousInteractionId) {
    requestBody.previous_interaction_id = options.previousInteractionId;
  }

  if (options.outputFormat === 'json') {
    requestBody.response_format = {
      type: 'text',
      mime_type: 'application/json',
      ...(options.outputJsonSchema ? { schema: options.outputJsonSchema } : {}),
    };
  }

  const response = await fetch(INTERACTIONS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Api-Revision': INTERACTIONS_API_REVISION,
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errText = await response.text();
    const error: any = new Error(
      `Gemini 4 Interactions API Error (${resolvedModel}) [${response.status} ${response.statusText}]: ${errText}`
    );
    error.statusCode = response.status;
    throw error;
  }

  if (!response.body) {
    throw new Error(`Gemini 4 Interactions API (${resolvedModel}) returned an empty response body.`);
  }

  const interaction: Record<string, any> = { steps: [] };
  const thoughts: string[] = [];
  const searchQueries: string[] = [];
  let accumulatedText = '';
  const partialArgumentsMap = new Map<number, string>();

  const decoderStream = response.body.pipeThrough(new TextDecoderStream('utf-8'));
  const reader = decoderStream.getReader();
  let buffer = '';

  const processEvent = (event: any) => {
    if (!event || typeof event !== 'object') return;

    if (event.event_type === 'error') {
      const err: any = new Error(
        `Interactions API stream error [${event.error?.code || 'UNKNOWN'}]: ${event.error?.message || JSON.stringify(event)}`
      );
      err.status = event.error?.code;
      throw err;
    }

    if (
      event.event_type === 'interaction.created' ||
      event.event_type === 'interaction.completed' ||
      event.event_type === 'interaction.complete'
    ) {
      const { steps, ...rest } = event.interaction || {};
      Object.assign(interaction, rest);
      if (Array.isArray(steps) && steps.length > 0) {
        if (!Array.isArray(interaction.steps)) {
          interaction.steps = [];
        }
        const mergedExisting = new Set<any>();
        for (let i = 0; i < steps.length; i++) {
          const completedStep = steps[i];
          if (!completedStep || typeof completedStep !== 'object') continue;

          let targetStep: any = null;
          const atIdx = interaction.steps[i];
          if (
            atIdx &&
            typeof atIdx === 'object' &&
            !mergedExisting.has(atIdx) &&
            (!atIdx.type || !completedStep.type || atIdx.type === completedStep.type) &&
            (!completedStep.id || !atIdx.id || atIdx.id === completedStep.id) &&
            (!completedStep.call_id || !atIdx.call_id || atIdx.call_id === completedStep.call_id)
          ) {
            targetStep = atIdx;
          } else {
            targetStep = interaction.steps.find(
              (s: any) =>
                s &&
                typeof s === 'object' &&
                !mergedExisting.has(s) &&
                s.type === completedStep.type &&
                (!completedStep.id || !s.id || s.id === completedStep.id) &&
                (!completedStep.call_id || !s.call_id || s.call_id === completedStep.call_id)
            );
          }

          if (!targetStep) {
            if (!interaction.steps[i]) {
              interaction.steps[i] = completedStep;
            } else {
              interaction.steps.push(completedStep);
            }
            mergedExisting.add(completedStep);
            targetStep = completedStep;
          } else {
            mergedExisting.add(targetStep);
            for (const [k, v] of Object.entries(completedStep)) {
              if (v === undefined || v === null) continue;
              if (
                k === 'content' &&
                Array.isArray(v) &&
                Array.isArray(targetStep.content) &&
                targetStep.content.length > 0
              ) {
                for (const cPart of v) {
                  if (!cPart || typeof cPart !== 'object') continue;
                  if (cPart.type === 'text') {
                    let existingTextPart = [...targetStep.content]
                      .reverse()
                      .find((p: any) => p && p.type === 'text');
                    if (!existingTextPart) {
                      existingTextPart = { type: 'text', text: cPart.text || '' };
                      targetStep.content.push(existingTextPart);
                    } else if (
                      typeof cPart.text === 'string' &&
                      cPart.text.length > (existingTextPart.text || '').length
                    ) {
                      existingTextPart.text = cPart.text;
                    }
                    if (Array.isArray(cPart.annotations) && cPart.annotations.length > 0) {
                      const existingAnns: any[] = Array.isArray(existingTextPart.annotations)
                        ? existingTextPart.annotations
                        : [];
                      const seenAnnKeys = new Set(
                        existingAnns.map(
                          (a: any) =>
                            `${a?.start_index ?? ''}:${a?.end_index ?? ''}:${a?.url ?? ''}`
                        )
                      );
                      for (const ann of cPart.annotations) {
                        const key = `${ann?.start_index ?? ''}:${ann?.end_index ?? ''}:${ann?.url ?? ''}`;
                        if (!seenAnnKeys.has(key)) {
                          seenAnnKeys.add(key);
                          existingAnns.push(ann);
                        }
                      }
                      existingTextPart.annotations = existingAnns;
                    }
                  } else {
                    const alreadyPresent = targetStep.content.some(
                      (p: any) =>
                        p &&
                        p.type === cPart.type &&
                        ((cPart.id && p.id === cPart.id) ||
                          (cPart.name && p.name === cPart.name) ||
                          JSON.stringify(p) === JSON.stringify(cPart))
                    );
                    if (!alreadyPresent) {
                      targetStep.content.push(cPart);
                    }
                  }
                }
              } else if (Array.isArray(v)) {
                if (v.length > 0 || !Array.isArray(targetStep[k])) {
                  targetStep[k] = v;
                }
              } else {
                targetStep[k] = v;
              }
            }
          }

          if (
            completedStep.type === 'google_search_call' &&
            Array.isArray(completedStep.arguments?.queries)
          ) {
            const newQueries = completedStep.arguments.queries.filter(
              (q: any) => typeof q === 'string' && q.trim() && !searchQueries.includes(q)
            );
            if (newQueries.length > 0) {
              searchQueries.push(...newQueries);
              options.onSearchQuery?.(newQueries, searchQueries);
            }
          }

          if (completedStep.type === 'thought' && Array.isArray(completedStep.summary)) {
            for (const sPart of completedStep.summary) {
              const thoughtText = String(
                typeof sPart === 'string' ? sPart : sPart?.text || ''
              ).trim();
              if (thoughtText && !thoughts.includes(thoughtText)) {
                thoughts.push(thoughtText);
                options.onThought?.(thoughtText, thoughts);
              }
            }
          }
        }
      }
      return;
    }

    if (event.event_type === 'interaction.status_update') {
      interaction.status = event.status;
      return;
    }

    if (event.event_type === 'step.start') {
      if (!interaction.steps) interaction.steps = [];
      interaction.steps[event.index] = event.step;
      return;
    }

    if (event.event_type === 'step.delta') {
      if (!interaction.steps) interaction.steps = [];
      const step = interaction.steps[event.index];
      const delta = event.delta;
      if (!delta) return;

      if (delta.type === 'thought_summary' && delta.content?.text) {
        const thoughtText = String(delta.content.text).trim();
        if (thoughtText) {
          thoughts.push(thoughtText);
          options.onThought?.(thoughtText, thoughts);
        }
      }

      if (delta.type === 'google_search_call' && Array.isArray(delta.arguments?.queries)) {
        const queries = delta.arguments.queries.filter((q: any) => typeof q === 'string' && q.trim());
        if (queries.length > 0) {
          searchQueries.push(...queries);
          options.onSearchQuery?.(queries, searchQueries);
        }
      }

      if (step) {
        if (step.type === 'model_output' || step.type === 'user_input' || step.type === 'thought') {
          if (step.type === 'thought' && !step.summary) step.summary = [];
          if (step.type !== 'thought' && !step.content) step.content = [];
          const arr = step.type === 'thought' ? step.summary : step.content;

          if (delta.type === 'text' && typeof delta.text === 'string') {
            const last = arr[arr.length - 1];
            if (last?.type === 'text') {
              last.text = (last.text ?? '') + delta.text;
            } else {
              arr.push({ type: 'text', text: delta.text });
            }
            if (step.type === 'model_output') {
              accumulatedText += delta.text;
              options.onTextDelta?.(delta.text, accumulatedText);
            }
          } else if (delta.type === 'text_annotation_delta' && Array.isArray(delta.annotations)) {
            let target = [...arr].reverse().find((c: any) => c.type === 'text');
            if (!target) {
              target = { type: 'text', text: '' };
              arr.push(target);
            }
            target.annotations = [...(target.annotations ?? []), ...delta.annotations];
          } else if (delta.type === 'thought_summary' && delta.content) {
            arr.push(delta.content);
          } else if (delta.type === 'thought_signature' && step.type === 'thought') {
            step.signature = delta.signature;
          } else if (delta.type === 'function_call') {
            arr.push({
              type: 'function_call',
              name: delta.name,
              id: delta.id,
              arguments: delta.arguments,
            });
          }
        } else if (step.type === 'function_call' && delta.type === 'arguments_delta') {
          const existing = partialArgumentsMap.get(event.index) || '';
          partialArgumentsMap.set(event.index, existing + (delta.arguments || ''));
        } else if (delta.type === step.type) {
          const { type: _type, ...fields } = delta;
          for (const [k, v] of Object.entries(fields)) {
            if (v !== undefined) {
              step[k] = v;
            }
          }
        }
      }
      return;
    }

    if (event.event_type === 'step.stop') {
      if (partialArgumentsMap.has(event.index)) {
        const step = interaction.steps?.[event.index];
        if (step && step.type === 'function_call') {
          try {
            const argStr = partialArgumentsMap.get(event.index);
            if (argStr) {
              step.arguments = JSON.parse(argStr);
            }
          } catch {
            // Ignore malformed partial JSON
          }
        }
        partialArgumentsMap.delete(event.index);
      }
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;

      while (true) {
        const match = buffer.match(/\r\n\r\n|\n\n|\r\r/);
        if (!match || match.index === undefined) break;
        const block = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);

        const lines = block.split(/\r\n|\r|\n/);
        let dataText = '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            dataText += line.slice(6);
          } else if (line.startsWith('data:')) {
            dataText += line.slice(5);
          }
        }
        if (!dataText || dataText === '[DONE]') continue;
        const parsed = JSON.parse(dataText);
        processEvent(parsed);
      }
    }
  } finally {
    reader.releaseLock();
  }

  if (interaction.status === 'failed') {
    const details = (interaction.errors ?? [])
      .map((e: any) => `${e.code ? `[${e.code}] ` : ''}${e.message || ''}`.trim())
      .filter(Boolean)
      .join('; ');
    const err: any = new Error(
      `Gemini 4 interaction (${resolvedModel}) failed: ${details || 'Unknown error'}`
    );
    err.status = interaction.errors?.[0]?.code;
    throw err;
  }

  if (interaction.status === 'in_progress') {
    const err: any = new Error(
      `Gemini 4 SSE stream (${resolvedModel}) closed prematurely while status was still 'in_progress' (${accumulatedText.length} chars received before stream drop)`
    );
    err.status = 503;
    throw err;
  }

  // Fallback text extraction from completed steps if not already accumulated via deltas
  if (!accumulatedText && Array.isArray(interaction.steps)) {
    for (const step of interaction.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const part of step.content) {
          if (part?.type === 'text' && typeof part.text === 'string') {
            accumulatedText += part.text;
          }
        }
      }
    }
  }

  const rawUsage = interaction.usage || {};
  const usage: InteractionUsageTelemetry = {
    inputTokens: rawUsage.total_input_tokens ?? 0,
    thoughtsTokens: rawUsage.total_thought_tokens ?? 0,
    outputTokens: rawUsage.total_output_tokens ?? 0,
    totalTokens: rawUsage.total_tokens ?? 0,
  };

  return {
    id: interaction.id,
    model: resolvedModel,
    status: interaction.status,
    text: accumulatedText,
    thoughts,
    searchQueries,
    steps: interaction.steps || [],
    usage,
  };
}

/**
 * Executes a Gemini 4 interaction with automatic retry and optional cross-tier model / thinking-level
 * fallback (e.g., `gemini-4-carbon` `HIGH` -> retry -> fallback `gemini-4-neon` `HIGH`).
 */
export async function executeWithRetryAndFallback(
  options: Gemini4RequestOptions,
  maxRetries: number = 1,
  fallbackThinkingLevel?: ThinkingLevel,
  fallbackModel?: string
): Promise<{
  result: Gemini4InteractionResult;
  usedModel: string;
  usedThinkingLevel: ThinkingLevel;
}> {
  const primaryModel = normalizeGemini4ModelId(options.model, DEFAULT_GEMINI_STANDARD_MODEL);
  const primaryThinking = clampThinkingLevelForModel(primaryModel, options.thinkingLevel);
  let attempt = 0;
  while (true) {
    try {
      const result = await streamGemini4Interaction({
        ...options,
        model: primaryModel,
        thinkingLevel: primaryThinking,
      });
      return { result, usedModel: primaryModel, usedThinkingLevel: primaryThinking };
    } catch (err: any) {
      if (attempt < maxRetries && isRetryableError(err)) {
        attempt++;
        console.warn(
          `[Retry ${attempt}/${maxRetries}] Transient error on ${primaryModel} (thinkingLevel: ${primaryThinking}): ${err.message}. Retrying...`
        );
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      const nextModel = fallbackModel
        ? normalizeGemini4ModelId(fallbackModel, primaryModel)
        : primaryModel;
      const nextThinking = clampThinkingLevelForModel(
        nextModel,
        fallbackThinkingLevel || primaryThinking
      );
      if (
        (nextModel !== primaryModel || nextThinking !== primaryThinking) &&
        isRetryableError(err)
      ) {
        console.warn(
          `[Fallback] Switching ${primaryModel} (${primaryThinking}) -> ${nextModel} (${nextThinking}) after error: ${err.message}`
        );
        const fallbackResult = await streamGemini4Interaction({
          ...options,
          model: nextModel,
          thinkingLevel: nextThinking,
        });
        return {
          result: fallbackResult,
          usedModel: nextModel,
          usedThinkingLevel: nextThinking,
        };
      }
      throw err;
    }
  }
}
