import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

import { GEMINI_FLASH_TTS_MODEL, GEMINI_NANO_BANANA_MODEL, INTERACTIONS_API_REVISION, INTERACTIONS_API_URL, VOICES_API_URL, resolveOksModelStack } from './env.js';
import { type InteractionUsageTelemetry, executeWithRetryAndFallback, getApiKey, isRetryableError } from './client.js';
import { type DecisionContentBlock, type DecisionQuestionSpec, evaluateDecisions } from './decisions.js';
import { detectAbruptWavSpeechCutoff, detectMediaMimeAndExtension, extractNormalizedMono16PcmFromWav, parseWavMetadata, sliceWavTailSeconds, wrapPcm16InWavHeader } from './media.js';

export interface NanoBananaReferenceImageInput {
  mimeType: string;
  dataBase64: string;
}

export interface NanoBananaImageRequestOptions {
  promptText: string;
  model?: string;
  aspectRatio?: string;
  imageSize?: string;
  referenceImages?: NanoBananaReferenceImageInput[];
  store?: boolean;
  maxRetries?: number;
}

export interface NanoBananaImageResult {
  id?: string;
  status?: string;
  imageBuffer: Buffer;
  mimeType: string;
  ext: string;
  text: string;
  thoughts: string[];
  usage: InteractionUsageTelemetry;
}

/**
 * Direct zero-dependency client for Gemini Nano Banana 3 (`gemini-nano-banana-3`) via
 * `POST /v1beta/interactions` (`response_format: { type: "image" }`).
 */
export async function generateNanoBananaImageInteraction(
  options: NanoBananaImageRequestOptions
): Promise<NanoBananaImageResult> {
  const apiKey = getApiKey();
  const resolvedModel = (options.model || GEMINI_NANO_BANANA_MODEL).replace(/^googleai\//i, '');
  const maxRetries = options.maxRetries ?? 2;

  const contentBlocks: Array<Record<string, unknown>> = [];
  if (Array.isArray(options.referenceImages)) {
    for (const refImg of options.referenceImages) {
      if (refImg?.dataBase64 && refImg?.mimeType) {
        contentBlocks.push({
          type: 'image',
          mime_type: refImg.mimeType,
          data: refImg.dataBase64,
        });
      }
    }
  }
  contentBlocks.push({ type: 'text', text: options.promptText });

  const requestBody: Record<string, any> = {
    model: resolvedModel,
    input: [
      {
        type: 'user_input',
        content: contentBlocks,
      },
    ],
    response_format: {
      type: 'image',
      ...(options.aspectRatio ? { aspect_ratio: options.aspectRatio } : {}),
      ...(options.imageSize ? { image_size: options.imageSize } : {}),
    },
    store: Boolean(options.store),
  };

  let attempt = 0;
  while (true) {
    try {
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
          `Interactions Image API Error [${response.status} ${response.statusText}]: ${errText}`
        );
        error.statusCode = response.status;
        throw error;
      }

      const interaction = (await response.json()) as Record<string, any>;
      if (interaction.status === 'failed') {
        const details = (interaction.errors ?? [])
          .map((e: any) => `${e.code ? `[${e.code}] ` : ''}${e.message || ''}`.trim())
          .filter(Boolean)
          .join('; ');
        const err: any = new Error(
          `Interactions Image generation failed: ${details || 'Unknown error'}`
        );
        err.status = interaction.errors?.[0]?.code;
        throw err;
      }

      let rawBase64 = '';
      let rawMime = '';
      let textOut = '';
      const thoughts: string[] = [];

      if (Array.isArray(interaction.steps)) {
        for (const step of interaction.steps) {
          if (step?.type === 'thought' && Array.isArray(step.summary)) {
            for (const sPart of step.summary) {
              const t = String(typeof sPart === 'string' ? sPart : sPart?.text || '').trim();
              if (t && !thoughts.includes(t)) thoughts.push(t);
            }
          }
          if (step?.type === 'model_output' && Array.isArray(step.content)) {
            for (const part of step.content) {
              if (part?.type === 'image' && typeof part.data === 'string' && part.data.length > 0) {
                rawBase64 = part.data;
                rawMime = String(part.mime_type || part.mimeType || '');
              } else if (part?.type === 'text' && typeof part.text === 'string') {
                textOut += part.text;
              }
            }
          }
        }
      }

      if (!rawBase64 && typeof interaction.output_image?.data === 'string') {
        rawBase64 = interaction.output_image.data;
        rawMime = String(interaction.output_image.mime_type || interaction.output_image.mimeType || '');
      }
      if (!rawBase64 && Array.isArray(interaction.outputs)) {
        const imgOut = interaction.outputs.find(
          (o: any) => o?.type === 'image' && typeof o.data === 'string'
        );
        if (imgOut) {
          rawBase64 = imgOut.data;
          rawMime = String(imgOut.mime_type || imgOut.mimeType || '');
        }
      }

      if (!rawBase64) {
        throw new Error(
          `Interactions Image API (${resolvedModel}) returned no image data part in steps[].content[].`
        );
      }

      const imageBuffer = Buffer.from(rawBase64, 'base64');
      const { mimeType, ext } = detectMediaMimeAndExtension(imageBuffer, rawMime, 'image');
      const rawUsage = interaction.usage || {};
      const usage: InteractionUsageTelemetry = {
        inputTokens: rawUsage.total_input_tokens ?? 0,
        thoughtsTokens: rawUsage.total_thought_tokens ?? 0,
        outputTokens: rawUsage.total_output_tokens ?? 0,
        totalTokens: rawUsage.total_tokens ?? 0,
      };

      return {
        id: interaction.id,
        status: interaction.status,
        imageBuffer,
        mimeType,
        ext,
        text: textOut.trim(),
        thoughts,
        usage,
      };
    } catch (err: any) {
      if (attempt < maxRetries && isRetryableError(err)) {
        attempt++;
        console.warn(
          `[Retry ${attempt}/${maxRetries}] Transient error on ${resolvedModel}: ${err.message}. Retrying...`
        );
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      throw err;
    }
  }
}

export interface FlashTtsDialogueTurn {
  speaker: string;
  voice?: string;
  text: string;
  style?: string;
}

export const DEFAULT_TTS_AUDIO_QA_DEFECT_THRESHOLD = 0.55;

export interface FlashTtsAudioQaConfig {
  enabled?: boolean;
  workspaceRoot?: string;
  stageDir?: string;
  slotId?: string;
  segmentIndex?: number;
  defectThreshold?: number;
  maxQaRetries?: number;
}

export interface FlashTtsAudioQaTelemetry {
  evaluatedSegments: number;
  retriedSegments: number;
  totalRetries: number;
  decisionTokens: number;
  flaggedCheckpoints: string[];
}

export interface FlashTtsAudioRequestOptions {
  transcriptText?: string;
  styleInstruction?: string;
  turns?: FlashTtsDialogueTurn[];
  speakers?: Array<{ speaker: string; voice: string }>;
  model?: string;
  voice?: string;
  languageCode?: string;
  audioMimeType?: string;
  sampleRate?: number;
  store?: boolean;
  maxRetries?: number;
  audioQa?: FlashTtsAudioQaConfig;
}

export interface FlashTtsAudioResult {
  id?: string;
  status?: string;
  audioBuffer: Buffer;
  mimeType: string;
  ext: string;
  durationSeconds?: number;
  thoughts: string[];
  usage: InteractionUsageTelemetry;
  qaTelemetry?: FlashTtsAudioQaTelemetry;
}

export interface PromptedVoiceResult {
  id: string;
  displayName?: string;
  languageCode?: string;
  expireTime?: string;
  sampleAudioBuffer?: Buffer;
  usage: InteractionUsageTelemetry;
}

export interface WorkspaceLockedVoiceEntry {
  fingerprint: string;
  voiceId: string;
  baseVoice: string;
  languageCode: string;
  model: string;
  voiceDesignPrompt: string;
  displayName: string;
  createdAt: string;
  expireTime?: string;
}

/**
 * Returns `true` when `voice` is a custom Voice Design (`voice_...`) or Voice Replication
 * (`voice_...` / `voicekey_...`) identifier rather than a prebuilt catalog name.
 */
export function isCustomVoiceId(voice?: string): boolean {
  return /^voice(?:key)?_[a-z0-9_-]+$/i.test(String(voice || '').trim());
}

export interface PrebuiltStudioVoiceProfile {
  gender: 'female' | 'male' | 'neutral';
  pitch: 'low' | 'medium' | 'high';
  archetype: 'warm' | 'authoritative' | 'clear' | 'energetic';
}

export const PREBUILT_STUDIO_VOICE_PROFILES: Record<string, PrebuiltStudioVoiceProfile> = {
  achernar: { gender: 'female', pitch: 'high', archetype: 'warm' },
  achird: { gender: 'male', pitch: 'low', archetype: 'warm' },
  algenib: { gender: 'male', pitch: 'low', archetype: 'authoritative' },
  algieba: { gender: 'male', pitch: 'low', archetype: 'clear' },
  alnilam: { gender: 'male', pitch: 'low', archetype: 'authoritative' },
  aoede: { gender: 'female', pitch: 'medium', archetype: 'warm' },
  autonoe: { gender: 'female', pitch: 'medium', archetype: 'energetic' },
  callirrhoe: { gender: 'female', pitch: 'medium', archetype: 'warm' },
  charon: { gender: 'male', pitch: 'low', archetype: 'authoritative' },
  despina: { gender: 'female', pitch: 'medium', archetype: 'warm' },
  enceladus: { gender: 'male', pitch: 'low', archetype: 'warm' },
  erinome: { gender: 'female', pitch: 'medium', archetype: 'clear' },
  fenrir: { gender: 'male', pitch: 'low', archetype: 'energetic' },
  gacrux: { gender: 'female', pitch: 'medium', archetype: 'authoritative' },
  iapetus: { gender: 'male', pitch: 'low', archetype: 'clear' },
  kore: { gender: 'female', pitch: 'medium', archetype: 'authoritative' },
  laomedeia: { gender: 'female', pitch: 'high', archetype: 'energetic' },
  leda: { gender: 'female', pitch: 'high', archetype: 'energetic' },
  orus: { gender: 'male', pitch: 'low', archetype: 'authoritative' },
  puck: { gender: 'male', pitch: 'low', archetype: 'energetic' },
  pulcherrima: { gender: 'neutral', pitch: 'medium', archetype: 'clear' },
  rasalgethi: { gender: 'male', pitch: 'medium', archetype: 'authoritative' },
  sadachbia: { gender: 'male', pitch: 'low', archetype: 'energetic' },
  sadaltager: { gender: 'male', pitch: 'medium', archetype: 'authoritative' },
  schedar: { gender: 'male', pitch: 'low', archetype: 'clear' },
  sulafat: { gender: 'female', pitch: 'medium', archetype: 'warm' },
  umbriel: { gender: 'male', pitch: 'low', archetype: 'warm' },
  vindemiatrix: { gender: 'female', pitch: 'medium', archetype: 'warm' },
  zephyr: { gender: 'female', pitch: 'high', archetype: 'energetic' },
  zubenelgenubi: { gender: 'male', pitch: 'low', archetype: 'warm' },
};

/**
 * Looks up gender, pitch, and vocal archetype metadata for any of the 30 Gemini prebuilt studio voices.
 */
export function getPrebuiltStudioVoiceProfile(
  voice?: string
): PrebuiltStudioVoiceProfile | undefined {
  const key = String(voice || '').trim().toLowerCase();
  return key ? PREBUILT_STUDIO_VOICE_PROFILES[key] : undefined;
}

function extractRegionCodeFromBcp47(languageCode?: string): string | undefined {
  const parts = String(languageCode || '')
    .trim()
    .replace(/_/g, '-')
    .split('-');
  for (let i = 1; i < parts.length; i++) {
    if (/^(?:[A-Za-z]{2}|\d{3})$/.test(parts[i])) {
      return parts[i].toUpperCase();
    }
  }
  return undefined;
}

/**
 * Returns `true` when `voice` is a prebuilt system voice name (e.g. `Kore`, `Sulafat`, `Puck`)
 * rather than a regional Extended Voice Library ID (e.g. `en-gb-...`) or custom `voice_...` ID.
 */
export function isPrebuiltStudioVoiceName(voice?: string): boolean {
  const trimmed = String(voice || '').trim();
  if (!trimmed || isCustomVoiceId(trimmed)) return false;
  return /^[A-Za-z]+$/.test(trimmed);
}

/**
 * Checks via `GET /v1beta/voices/{id}` whether a stored custom `voice_...` ID still exists
 * and has not expired or been deleted in the active project.
 */
export async function getStoredVoiceExists(voiceId: string): Promise<boolean> {
  const trimmed = String(voiceId || '').trim();
  if (!/^voice_[a-z0-9_-]+$/i.test(trimmed)) return false;
  try {
    const apiKey = getApiKey();
    const res = await fetch(`${VOICES_API_URL}/${encodeURIComponent(trimmed)}`, {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Deletes a stored custom `voice_...` persona via `DELETE /v1beta/voices/{id}` so rejected
 * non-target-language `sample_audio` voices never consume the 200-voice project quota.
 */
export async function deleteStoredVoice(voiceId: string): Promise<boolean> {
  const trimmed = String(voiceId || '').trim();
  if (!/^voice_[a-z0-9_-]+$/i.test(trimmed)) return false;
  try {
    const apiKey = getApiKey();
    const res = await fetch(`${VOICES_API_URL}/${encodeURIComponent(trimmed)}`, {
      method: 'DELETE',
      headers: { 'x-goog-api-key': apiKey },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Condenses a multi-clause Voice Design prompt to its core immutable vocal-timbre, speaking-language,
 * and verbatim-articulation sentence when retrying `CreateVoice` after a rejected `sample_audio` preview.
 * Preserves complete single-sentence persona prompts (`<= 210` chars without trailing subordinate clauses)
 * so coordinate-adjective commas (e.g. `"presis, ordrett artikulasjon"`) are never split mid-phrase.
 */
export function condenseVoiceDesignPromptForRetry(promptInput: string): string {
  const normalized = String(promptInput || '').trim().replace(/\s+/g, ' ');
  if (normalized.length <= 150) return normalized;
  const firstSentence = normalized.split(/(?<=[.!?])\s+/)[0] || normalized;
  const strippedSubordinate = firstSentence
    .replace(
      /\s*(?:[;–—]\s*.+|,\s+(?:og\s+som|som\s+i\s+tillegg|which\b|who\s+also\b|while\s+also\b|and\s+who\b|und\s+der\b|und\s+die\b|et\s+qui\b).+)$/i,
      ''
    )
    .replace(/[,;:\s]+$/, '');
  const firstWithoutTerminalPunct = firstSentence.replace(/[.!?]+$/, '');
  const strippedWithoutTerminalPunct = strippedSubordinate.replace(/[.!?]+$/, '');
  const candidateSentence = `${strippedWithoutTerminalPunct}.`;
  if (
    candidateSentence.length <= 210 &&
    strippedWithoutTerminalPunct === firstWithoutTerminalPunct
  ) {
    return candidateSentence;
  }
  if (candidateSentence.length <= 155) return candidateSentence;
  const clauses = strippedSubordinate.split(/\s*[,;–—]\s*/).filter(Boolean);
  let acc = '';
  for (const cl of clauses) {
    const next = acc ? `${acc}, ${cl}` : cl;
    if (next.length > 155 && acc.length >= 60) break;
    acc = next;
  }
  const trimmed = (acc || strippedSubordinate.slice(0, 155)).replace(/[,;:\s]+$/, '');
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

const unsupportedVoiceLanguageCodes = new Set<string>();
const unsupportedTtsLanguageCodes = new Set<string>();

/**
 * Creates a persistent vocal persona via `POST /v1beta/voices` (`type: "prompted"`, `store: true`).
 * For English locales (`en*`), remixes `baseVoice` (`prompted.base_voice`) when provided.
 * For non-English locales (`nb-NO`, `de-DE`, `fr-FR`, `ja-JP`, etc.), omits `en-US` prebuilt
 * `prompted.base_voice` (which otherwise causes `CreateVoice` to synthesize an English `sample_audio`
 * conditioning clip with zero target-language dialect anchor) and instead passes matched `gender`
 * and `region_code` so `sample_audio` is synthesized natively in the target language and dialect.
 */
export async function createPromptedVoice(options: {
  promptInput: string;
  baseVoice?: string;
  languageCode?: string;
  regionCode?: string;
  displayName?: string;
  gender?: string;
  omitBaseVoice?: boolean;
  model?: string;
  maxRetries?: number;
}): Promise<PromptedVoiceResult> {
  const apiKey = getApiKey();
  const resolvedModel = (options.model || GEMINI_FLASH_TTS_MODEL).replace(/^googleai\//i, '');
  const maxRetries = options.maxRetries ?? 2;
  const isNonEnglishTarget =
    Boolean(options.languageCode) && !/^en(?:-|$)/i.test(String(options.languageCode).trim());
  const studioProfile = getPrebuiltStudioVoiceProfile(options.baseVoice);
  const shouldOmitEnglishBaseVoice =
    options.omitBaseVoice === true ||
    (isNonEnglishTarget && isPrebuiltStudioVoiceName(options.baseVoice));
  const resolvedGender = options.gender || studioProfile?.gender;
  const resolvedRegion = options.regionCode || extractRegionCodeFromBcp47(options.languageCode);

  const reqLangKey = options.languageCode ? options.languageCode.trim().toLowerCase() : '';
  const voiceSpec: Record<string, any> = {
    model: resolvedModel,
    type: 'prompted',
    ...(options.displayName ? { display_name: options.displayName } : {}),
    ...(options.languageCode && !unsupportedVoiceLanguageCodes.has(reqLangKey)
      ? { language_code: options.languageCode }
      : {}),
    ...(resolvedRegion ? { region_code: resolvedRegion } : {}),
    ...(resolvedGender ? { gender: resolvedGender } : {}),
    prompted: {
      ...(options.baseVoice &&
      !isCustomVoiceId(options.baseVoice) &&
      !shouldOmitEnglishBaseVoice
        ? { base_voice: options.baseVoice }
        : {}),
      input: options.promptInput.trim(),
    },
  };

  let attempt = 0;
  let retriedWithoutLang = false;
  while (true) {
    try {
      const response = await fetch(VOICES_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          store: true,
          voice: voiceSpec,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        if (
          response.status === 400 &&
          !retriedWithoutLang &&
          voiceSpec.language_code &&
          /language|locale|bcp|unsupported|invalid/i.test(errText)
        ) {
          retriedWithoutLang = true;
          unsupportedVoiceLanguageCodes.add(reqLangKey);
          console.warn(
            `[Voices API Fallback]: language_code "${voiceSpec.language_code}" rejected by CreateVoice — retrying with automatic language detection...`
          );
          delete voiceSpec.language_code;
          continue;
        }
        const error: any = new Error(
          `Voices API CreateVoice Error [${response.status} ${response.statusText}]: ${errText}`
        );
        error.statusCode = response.status;
        throw error;
      }

      const payload = (await response.json()) as Record<string, any>;
      const id = String(payload?.id || '').trim();
      if (!id) {
        throw new Error(`Voices API CreateVoice returned no voice ID.`);
      }

      const sampleB64 = payload?.sample_audio?.data;
      const sampleAudioBuffer =
        typeof sampleB64 === 'string' && sampleB64.length > 0
          ? Buffer.from(sampleB64, 'base64')
          : undefined;
      const rawUsage = payload?.usage || {};
      const usage: InteractionUsageTelemetry = {
        inputTokens: rawUsage.total_input_tokens ?? 0,
        thoughtsTokens: rawUsage.total_thought_tokens ?? 0,
        outputTokens: rawUsage.total_output_tokens ?? 0,
        totalTokens: rawUsage.total_tokens ?? 0,
      };

      return {
        id,
        displayName: payload?.display_name ? String(payload.display_name) : options.displayName,
        languageCode: payload?.language_code ? String(payload.language_code) : options.languageCode,
        expireTime: payload?.expire_time ? String(payload.expire_time) : undefined,
        ...(sampleAudioBuffer ? { sampleAudioBuffer } : {}),
        usage,
      };
    } catch (err: any) {
      if (attempt < maxRetries && isRetryableError(err)) {
        attempt++;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
        continue;
      }
      throw err;
    }
  }
}

/**
 * Computes a deterministic SHA-256 cache fingerprint for a workspace Voice Design lock configuration.
 */
export function computeVoiceLockFingerprint(input: {
  model: string;
  baseVoice: string;
  languageCode: string;
  voiceDesignPrompt: string;
}): string {
  const normLang = input.languageCode.trim().toLowerCase();
  const isNonEnglishPrebuilt =
    Boolean(normLang) && !/^en(?:-|$)/.test(normLang) && isPrebuiltStudioVoiceName(input.baseVoice);
  const canonical = JSON.stringify({
    model: input.model.trim().toLowerCase(),
    baseVoice: input.baseVoice.trim().toLowerCase(),
    languageCode: normLang,
    voiceDesignPrompt: input.voiceDesignPrompt.trim().replace(/\s+/g, ' '),
    ...(isNonEnglishPrebuilt ? { nativeSampleConditioning: 'v5-formal-verbatim-qa' } : {}),
  });
  return crypto.createHash('sha256').update(canonical).digest('hex').slice(0, 16);
}

/**
 * Builds the `gemini-decision-2` QA prompt context and `noul` questions for verifying a
 * `/v1beta/voices` (`CreateVoice`) `sample_audio` conditioning clip against both the target
 * IETF BCP-47 language AND the specific regional accent / written-standard variety requested in
 * `voiceDesignPrompt` before locking the voice in `workspace/_config/voice_locks.json`.
 */
export function buildVoiceLockQaSpec(input: {
  languageCode: string;
  voiceDesignPrompt: string;
}): {
  contextText: string;
  questions: Record<string, DecisionQuestionSpec>;
} {
  const lang = String(input.languageCode || '').trim();
  const persona = String(input.voiceDesignPrompt || '').trim();
  return {
    contextText: [
      `Target IETF BCP-47 speech locale: ${lang}.`,
      ...(persona ? [`Requested Voice Design persona and standard broadcast dialect: ${persona}`] : []),
    ].join('\n'),
    questions: {
      matchesTargetLanguage: {
        type: 'noul',
        instructions: `Is the spoken speech in this audio preview intelligibly spoken in the target BCP-47 language (${lang}), rather than English, another language, or non-lexical babble?`,
        trueDescription: `The speaker in the audio clip speaks intelligibly in the target language (${lang}).`,
        falseDescription: `The speaker in the audio clip speaks in English or a different language than ${lang}, or emits non-lexical babble.`,
      },
      hasCleanLexicalAndVocalFidelity: {
        type: 'noul',
        instructions: `Is the audio preview articulated with clean, natural studio vocal phonation and authentic, grammatical words in ${lang}—free of invented pseudo-words, unrequested foreign/English loanwords mixed into ${lang}, or harsh vocal fry/crack distortion?`,
        trueDescription: `Smooth, natural studio vocal phonation speaking authentic, grammatical ${lang} words without invented pseudo-words, foreign loanword bleed, or harsh vocal distortion.`,
        falseDescription: `Contains invented pseudo-words or garbled syllables, unrequested English/foreign loanwords mixed into ${lang}, or harsh vocal crack/fry distortion.`,
      },
      ...(persona
        ? {
            matchesRequestedDialectAndStandard: {
              type: 'noul',
              instructions: `Does the speaker's accent, phonology (including rhotic realization and vowel quality), word morphology, and speaking register in this audio preview conform to the formal studio broadcast pronunciation and standard language variety requested in the Voice Design persona ("${persona}") for ${lang}, rather than drifting into an unrequested regional dialect, casual conversational filler monologue, colloquial spoken verb/noun contractions, or an alternate national language standard?`,
              trueDescription: `The speaker uses the formal broadcast register, standard accent, phonology, and word-exact morphology requested in the Voice Design persona for ${lang}, without unrequested regional dialect markers, casual colloquial contractions, or alternate-standard word forms.`,
              falseDescription: `The speaker uses a noticeably different regional accent or dialect than requested in the Voice Design persona, slips into casual conversational register with colloquial spoken noun/verb contractions or filler disfluencies, or substitutes word forms from an alternate language standard.`,
            },
          }
        : {}),
    },
  };
}

/**
 * Evaluates `04_audio_voice_lock_qa` `noul` scores from `gemini-decision-2` (`< 0.5` rejects the voice).
 */
export function evaluateVoiceLockQaAnswers(
  answers: Record<string, { noul?: number }> | undefined
): {
  accepted: boolean;
  reason?: 'language_mismatch' | 'dialect_or_standard_drift' | 'lexical_or_vocal_artifact';
  langNoul?: number;
  dialectNoul?: number;
  fidelityNoul?: number;
} {
  const langNoul = answers?.matchesTargetLanguage?.noul;
  if (typeof langNoul === 'number' && langNoul < 0.5) {
    return { accepted: false, reason: 'language_mismatch', langNoul };
  }
  const dialectNoul = answers?.matchesRequestedDialectAndStandard?.noul;
  if (typeof dialectNoul === 'number' && dialectNoul < 0.5) {
    return { accepted: false, reason: 'dialect_or_standard_drift', langNoul, dialectNoul };
  }
  const fidelityNoul = answers?.hasCleanLexicalAndVocalFidelity?.noul;
  if (typeof fidelityNoul === 'number' && fidelityNoul < 0.5) {
    return {
      accepted: false,
      reason: 'lexical_or_vocal_artifact',
      langNoul,
      dialectNoul,
      fidelityNoul,
    };
  }
  return { accepted: true, langNoul, dialectNoul, fidelityNoul };
}

/**
 * Blind verbatim lexical, register & sentence-completion verification on a `/v1beta/voices` (`CreateVoice`)
 * `sample_audio` conditioning clip (`~1,400–2,200` tokens once per workspace voice lock via
 * `stack.standardModel` `LOW`). Catches invented gibberish pseudo-words, colloquial/dialectal
 * contractions in `sample_audio` that would condition downstream TTS turns away from formal orthography,
 * and mid-word ending cutoffs that coarse `0`-output-token audio classifiers can miss.
 */
export async function verifyVoiceLockSampleLexicalIntegrity(options: {
  sampleAudioBuffer: Buffer;
  languageCode: string;
  workspaceRoot?: string;
}): Promise<{
  accepted: boolean;
  transcript: string;
  hasInventedOrGarbledWords: boolean;
  hasColloquialOrDialectalContractions: boolean;
  isCutOffMidWordAtEnd: boolean;
  usage: InteractionUsageTelemetry;
}> {
  const stack = resolveOksModelStack({ workspaceRoot: options.workspaceRoot });
  const lang = String(options.languageCode || '').trim();
  const { result } = await executeWithRetryAndFallback(
    {
      model: stack.standardModel,
      steps: [
        {
          type: 'user_input',
          content: [
            {
              type: 'audio',
              mime_type: 'audio/wav',
              data: options.sampleAudioBuffer.toString('base64'),
            },
            {
              type: 'text',
              text: `Target BCP-47 speech locale: ${lang}. Transcribe this voice-design reference audio strictly as pronounced (do NOT auto-correct non-existent gibberish pseudo-words, colloquial spoken contractions, dialectal word-ending variants, or cut-off final words). Set matchesTargetLanguage=true if spoken intelligibly in ${lang}, hasInventedOrGarbledWords=true if the speaker utters any non-existent gibberish pseudo-words or garbled/mispronounced words that are not valid words in ${lang}, hasColloquialOrDialectalContractions=true if the speaker uses informal colloquial contractions, spoken-only dialectal/radical word forms, or hesitant filler disfluencies inconsistent with formal standard broadcast reading in ${lang}, and isCutOffMidWordAtEnd=true if the audio abruptly cuts off mid-word at the very end.`,
            },
          ],
        },
      ],
      thinkingLevel: 'LOW',
      maxOutputTokens: 1024,
      outputFormat: 'json',
      outputJsonSchema: {
        type: 'object',
        properties: {
          transcript: { type: 'string' },
          matchesTargetLanguage: { type: 'boolean' },
          hasInventedOrGarbledWords: { type: 'boolean' },
          hasColloquialOrDialectalContractions: { type: 'boolean' },
          isCutOffMidWordAtEnd: { type: 'boolean' },
        },
        required: [
          'transcript',
          'matchesTargetLanguage',
          'hasInventedOrGarbledWords',
          'hasColloquialOrDialectalContractions',
          'isCutOffMidWordAtEnd',
        ],
      },
      store: false,
    },
    1
  );
  const parsed = JSON.parse(result.text) as {
    transcript?: string;
    matchesTargetLanguage?: boolean;
    hasInventedOrGarbledWords?: boolean;
    hasColloquialOrDialectalContractions?: boolean;
    isCutOffMidWordAtEnd?: boolean;
  };
  const matchesLang = parsed.matchesTargetLanguage !== false;
  const hasInvented = Boolean(parsed.hasInventedOrGarbledWords);
  const hasColloquial = Boolean(parsed.hasColloquialOrDialectalContractions);
  const isCutOff = Boolean(parsed.isCutOffMidWordAtEnd);
  return {
    accepted: matchesLang && !hasInvented && !hasColloquial && !isCutOff,
    transcript: String(parsed.transcript || '').trim(),
    hasInventedOrGarbledWords: hasInvented,
    hasColloquialOrDialectalContractions: hasColloquial,
    isCutOffMidWordAtEnd: isCutOff,
    usage: result.usage,
  };
}

/**
 * Resolves or creates a persistent `/v1beta/voices` Voice Design persona cached in Layer 3
 * (`workspace/_config/voice_locks.json`), ensuring identical vocal timbre, regional dialect,
 * and room tone across every module in a run and across subsequent runs in the same workspace.
 */
export async function ensureWorkspaceLockedVoice(options: {
  locksFilePath: string;
  baseVoice: string;
  languageCode: string;
  voiceDesignPrompt: string;
  displayName?: string;
  model?: string;
  samplePreviewOutPath?: string;
  verifySampleLanguage?: boolean;
  verifySampleLexicalIntegrity?: boolean;
  workspaceRoot?: string;
  stageDir?: string;
}): Promise<{
  voiceId: string;
  cached: boolean;
  fingerprint: string;
  usage: InteractionUsageTelemetry;
  fallbackToPrebuilt?: boolean;
}> {
  const resolvedModel = (options.model || GEMINI_FLASH_TTS_MODEL).replace(/^googleai\//i, '');
  const fingerprint = computeVoiceLockFingerprint({
    model: resolvedModel,
    baseVoice: options.baseVoice,
    languageCode: options.languageCode,
    voiceDesignPrompt: options.voiceDesignPrompt,
  });

  let existingEntries: WorkspaceLockedVoiceEntry[] = [];
  if (fs.existsSync(options.locksFilePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(options.locksFilePath, 'utf-8'));
      if (Array.isArray(parsed?.voices)) {
        existingEntries = parsed.voices;
      }
    } catch {
      existingEntries = [];
    }
  }

  const cachedEntry = existingEntries.find(
    (e) => e && e.fingerprint === fingerprint && isCustomVoiceId(e.voiceId)
  );
  if (cachedEntry && (await getStoredVoiceExists(cachedEntry.voiceId))) {
    return {
      voiceId: cachedEntry.voiceId,
      cached: true,
      fingerprint,
      usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
    };
  }

  const displayName =
    options.displayName || `${options.baseVoice} (${options.languageCode} Studio Lock)`;
  const isNonEnglishTarget =
    Boolean(options.languageCode) && !/^en(?:-|$)/i.test(String(options.languageCode).trim());
  const shouldGateSampleLang = Boolean(options.verifySampleLanguage && isNonEnglishTarget);
  const shouldGateSamplePcm = Boolean(options.verifySampleLanguage || options.verifySampleLexicalIntegrity);
  const maxGateAttempts = shouldGateSampleLang || shouldGateSamplePcm ? 3 : 1;

  const aggUsage: InteractionUsageTelemetry = {
    inputTokens: 0,
    thoughtsTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
  const addUsage = (u?: InteractionUsageTelemetry) => {
    if (!u) return;
    aggUsage.inputTokens += u.inputTokens ?? 0;
    aggUsage.thoughtsTokens += u.thoughtsTokens ?? 0;
    aggUsage.outputTokens += u.outputTokens ?? 0;
    aggUsage.totalTokens += u.totalTokens ?? 0;
  };

  let acceptedCreated: PromptedVoiceResult | undefined;

  for (let gateAttempt = 1; gateAttempt <= maxGateAttempts; gateAttempt++) {
    const candidatePrompt =
      gateAttempt === 1
        ? options.voiceDesignPrompt
        : condenseVoiceDesignPromptForRetry(options.voiceDesignPrompt);
    const created = await createPromptedVoice({
      promptInput: candidatePrompt,
      baseVoice: options.baseVoice,
      languageCode: options.languageCode,
      displayName,
      model: resolvedModel,
    });
    addUsage(created.usage);

    if (shouldGateSamplePcm && created.sampleAudioBuffer && created.sampleAudioBuffer.length > 0) {
      const tailStats = detectAbruptWavSpeechCutoff(created.sampleAudioBuffer);
      if (tailStats.abruptCutoff) {
        console.warn(
          `[Voices API PCM Cutoff Gate]: Rejected voice "${created.id}" (attempt ${gateAttempt}/${maxGateAttempts}: sample_audio truncated mid-word at EOF, rms20=${tailStats.last20MsRms}, max20=${tailStats.last20MsMax}, quietMs=${tailStats.trailingQuietMs}) — deleting and ${gateAttempt < maxGateAttempts ? 'retrying' : 'falling back to prebuilt voice'}...`
        );
        await deleteStoredVoice(created.id);
        continue;
      }
    }

    if (shouldGateSampleLang && created.sampleAudioBuffer && created.sampleAudioBuffer.length > 0) {
      try {
        const qaSpec = buildVoiceLockQaSpec({
          languageCode: options.languageCode,
          voiceDesignPrompt: candidatePrompt,
        });
        const qaRes = await evaluateDecisions({
          workspaceRoot: options.workspaceRoot,
          stageDir: options.stageDir,
          checkpoint: '04_audio_voice_lock_qa',
          allowGenerativeFallback: false,
          input: [
            {
              type: 'audio',
              mime_type: 'audio/wav',
              data: created.sampleAudioBuffer.toString('base64'),
            },
            {
              type: 'text',
              text: qaSpec.contextText,
            },
          ],
          questions: qaSpec.questions,
        });
        addUsage(qaRes.usage);
        const verdict = evaluateVoiceLockQaAnswers(qaRes.answers);
        if (!verdict.accepted) {
          const reasonMsg =
            verdict.reason === 'dialect_or_standard_drift'
              ? `sample_audio drifted from requested broadcast dialect/standard, dialectNoul=${(verdict.dialectNoul ?? 0).toFixed(2)}`
              : verdict.reason === 'lexical_or_vocal_artifact'
                ? `sample_audio contained pseudo-words, foreign loanwords, or vocal distortion, fidelityNoul=${(verdict.fidelityNoul ?? 0).toFixed(2)}`
                : `sample_audio did not match "${options.languageCode}", langNoul=${(verdict.langNoul ?? 0).toFixed(2)}`;
          console.warn(
            `[Voices API Language/Dialect Gate]: Rejected voice "${created.id}" (attempt ${gateAttempt}/${maxGateAttempts}: ${reasonMsg}) — deleting and ${gateAttempt < maxGateAttempts ? 'retrying' : 'falling back to prebuilt voice'}...`
          );
          await deleteStoredVoice(created.id);
          continue;
        }
      } catch {
        // Non-blocking when Decision endpoint is unconfigured or unavailable
      }
    }

    if (
      options.verifySampleLexicalIntegrity &&
      isNonEnglishTarget &&
      created.sampleAudioBuffer &&
      created.sampleAudioBuffer.length > 0
    ) {
      try {
        const lexVerdict = await verifyVoiceLockSampleLexicalIntegrity({
          sampleAudioBuffer: created.sampleAudioBuffer,
          languageCode: options.languageCode,
          workspaceRoot: options.workspaceRoot,
        });
        addUsage(lexVerdict.usage);
        if (!lexVerdict.accepted) {
          const lexReason = lexVerdict.hasInventedOrGarbledWords
            ? 'sample_audio uttered invented pseudo-words or garbled syllables'
            : lexVerdict.hasColloquialOrDialectalContractions
              ? 'sample_audio slipped into colloquial contractions or informal dialectal register'
              : lexVerdict.isCutOffMidWordAtEnd
                ? 'sample_audio cut off mid-word at sentence end'
                : `sample_audio did not match "${options.languageCode}"`;
          console.warn(
            `[Voices API Lexical Gate]: Rejected voice "${created.id}" (attempt ${gateAttempt}/${maxGateAttempts}: ${lexReason}) — deleting and ${gateAttempt < maxGateAttempts ? 'retrying' : 'falling back to prebuilt voice'}...`
          );
          await deleteStoredVoice(created.id);
          continue;
        }
      } catch {
        // Non-blocking when generative audio QA endpoint is unmocked or unavailable
      }
    }

    acceptedCreated = created;
    break;
  }

  if (!acceptedCreated) {
    if (options.samplePreviewOutPath && fs.existsSync(options.samplePreviewOutPath)) {
      try {
        fs.unlinkSync(options.samplePreviewOutPath);
      } catch {
        // Ignore stale sample cleanup errors
      }
    }
    return {
      voiceId: options.baseVoice,
      cached: false,
      fingerprint,
      usage: aggUsage,
      fallbackToPrebuilt: true,
    };
  }

  if (options.samplePreviewOutPath && acceptedCreated.sampleAudioBuffer) {
    try {
      fs.mkdirSync(path.dirname(options.samplePreviewOutPath), { recursive: true });
      fs.writeFileSync(options.samplePreviewOutPath, acceptedCreated.sampleAudioBuffer);
    } catch {
      // Ignore sample preview write errors
    }
  }

  const updatedEntry: WorkspaceLockedVoiceEntry = {
    fingerprint,
    voiceId: acceptedCreated.id,
    baseVoice: options.baseVoice,
    languageCode: options.languageCode,
    model: resolvedModel,
    voiceDesignPrompt: options.voiceDesignPrompt.trim(),
    displayName,
    createdAt: new Date().toISOString(),
    ...(acceptedCreated.expireTime ? { expireTime: acceptedCreated.expireTime } : {}),
  };

  try {
    fs.mkdirSync(path.dirname(options.locksFilePath), { recursive: true });
    const filtered = existingEntries.filter((e) => e && e.fingerprint !== fingerprint);
    fs.writeFileSync(
      options.locksFilePath,
      JSON.stringify({ version: 1, voices: [updatedEntry, ...filtered] }, null, 2),
      'utf-8'
    );
  } catch {
    // Ignore cache persistence errors
  }

  return {
    voiceId: acceptedCreated.id,
    cached: false,
    fingerprint,
    usage: aggUsage,
  };
}

/**
 * Safe per-request character ceiling (~45–50s of studio speech) keeping every `/v1beta/interactions`
 * TTS call compact while allowing full `500–780`-char paragraphs to synthesize in one natural breath
 * without orphan tail sentences or server-side acoustic context rollover.
 */
export const MAX_TTS_CHARS_PER_CALL = 820;

/**
 * Minimum digital zero-PCM trailing room-tone cushion (`180 ms`) appended in Node.js to synthesized
 * WAV segments so HTML5 `<audio>` elements and `ffmpeg` MP3 frames never clip final syllable releases,
 * without injecting post-period `<short pause>` tags that can induce trailing conversational sign-offs.
 */
export const DEFAULT_WAV_TRAILING_SILENCE_MS = 180;

/**
 * Gemini 3.8 TTS native inline pause control token (`speech-generation.md#pacing-and-pauses`).
 * Reserved strictly for intra-utterance pauses between phrases; never auto-appended after final terminal
 * punctuation on leaf turns where post-period pause tags can trigger unscripted sign-off hallucinations.
 */
export const FLASH_TTS_TERMINAL_PAUSE_TAG = '<short pause>';

const DEFINING_INITIALISM_RE =
  /^(?:(?=.*\p{Lu})[\p{Lu}]{2,10}(?:&\p{Lu}{1,6})?|\p{Lu}(?:-\p{Lu}){1,9}|\p{Lu}{1,6}[\d₀-₉]{1,2})$/u;

/**
 * Unwraps clause-attached paragraph/utterance-final short parenthetical citations, quantities,
 * ranges, and qualifiers (`"...ved overgang til skole (paragraf to a)."` -> `"...ved overgang til skole, paragraf to a."`,
 * `"...flow (4,1)."` -> `"...flow, 4,1."`) across all scripts so neural TTS decoders never mistake
 * trailing parentheticals for non-spoken acting/stage directions or clip tokens inside closing `).`,
 * while preserving mid-paragraph parentheticals, single-token defining initialisms (`(SU)`, `(S-U)`, `(OSHA)`, `(CO2)`),
 * word-attached optional morphology/notation (`ansatt(e).`, `dB(A).`, `f(x).`), and standalone parenthetical sentences.
 */
export function unwrapUtteranceFinalParenthetical(input: string): string {
  return String(input || '').replace(
    /([^\s([{.!?\r\n])([ \t]*)\(\s*([^()\r\n]{1,64}?)\s*\)([.!?])(?=[ \t]*(?:\r?\n|$))/gu,
    (
      full,
      prevChar: string,
      wsBefore: string,
      innerRaw: string,
      punct: string,
      offset: number,
      fullStr: string
    ) => {
      const isPunctLead = /[,:;–—-]/.test(prevChar);
      if (!wsBefore && !isPunctLead) return full;
      if (/[.!?]["'”’»)\]]*$/.test(String(fullStr).slice(0, Number(offset) + 1))) return full;
      const inner = innerRaw.trim();
      if (!/[\p{L}\p{N}]/u.test(inner) || /[!?]$/.test(inner)) return full;
      if (DEFINING_INITIALISM_RE.test(inner)) return full;
      const finalPunct = punct === '.' && inner.endsWith('.') ? '' : punct;
      return isPunctLead ? `${prevChar} ${inner}${finalPunct}` : `${prevChar}, ${inner}${finalPunct}`;
    }
  );
}

/**
 * Sanitizes a leaf `gemini-3.8-flash-tts` transcript at the transport boundary: unwraps utterance-final
 * clause-attached parentheticals (`"...overgang til skole (paragraf to a)."` -> `"...overgang til skole, paragraf to a."`)
 * and strips any dangling post-punctuation terminal `<short pause>` / `<long pause>` tag (preserving
 * legitimate mid-utterance inline pause tags) so the autoregressive decoder never mistakes a post-period
 * pause tag for a cue to utter unscripted conversational sign-offs.
 */
export function prepareFlashTtsLeafTranscript(text: string): string {
  const trimmed = String(text || '').trim();
  if (!trimmed) return '';
  const withoutTrailingPauseTag = trimmed.replace(/\s*<(?:short|long)\s+pause>\s*$/i, '').trim();
  if (!withoutTrailingPauseTag) return '';
  return unwrapUtteranceFinalParenthetical(withoutTrailingPauseTag);
}

/**
 * Backwards-compatible alias for `prepareFlashTtsLeafTranscript` (unwraps utterance-final parentheticals
 * without appending a post-period `<short pause>` tag; digital EOS room-tone cushion is guaranteed via
 * `ensureWavTrailingSilence()`).
 */
export function ensureFlashTtsTerminalPauseTag(text: string): string {
  return prepareFlashTtsLeafTranscript(text);
}

/**
 * Idempotently ensures a 16-bit PCM RIFF/WAVE buffer ends with at least `minTrailingSilenceMs`
 * (`180 ms` default) of digital room-tone silence (`|sample| <= 64`) so final word releases never clip
 * in browser playback or `ffmpeg` MP3 frame boundaries, without stacking duplicate silence across re-stitches.
 */
export function ensureWavTrailingSilence(
  wavBuffer: Buffer,
  minTrailingSilenceMs: number = DEFAULT_WAV_TRAILING_SILENCE_MS
): Buffer {
  if (!(minTrailingSilenceMs > 0)) return wavBuffer;
  const meta = parseWavMetadata(wavBuffer);
  if (
    !meta.isWav ||
    meta.audioFormat !== 1 ||
    meta.bitsPerSample !== 16 ||
    meta.sampleRate <= 0 ||
    meta.channels <= 0
  ) {
    return wavBuffer;
  }
  const frameBytes = meta.channels * 2;
  const totalFrames = Math.floor(meta.dataBytes / frameBytes);
  const requiredSilentFrames = Math.round((meta.sampleRate * minTrailingSilenceMs) / 1000);
  if (requiredSilentFrames <= 0) return wavBuffer;

  const pcmSlice = wavBuffer.subarray(meta.dataOffset, meta.dataOffset + totalFrames * frameBytes);
  let trailingSilentFrames = 0;
  for (
    let frameIdx = totalFrames - 1;
    frameIdx >= 0 && trailingSilentFrames < requiredSilentFrames;
    frameIdx--
  ) {
    let frameIsQuiet = true;
    const baseByte = frameIdx * frameBytes;
    for (let ch = 0; ch < meta.channels; ch++) {
      const sample = pcmSlice.readInt16LE(baseByte + ch * 2);
      if (Math.abs(sample) > 64) {
        frameIsQuiet = false;
        break;
      }
    }
    if (!frameIsQuiet) break;
    trailingSilentFrames++;
  }

  const missingFrames = requiredSilentFrames - trailingSilentFrames;
  if (missingFrames <= 0) return wavBuffer;

  // Apply a gentle <= 8 ms raised-cosine boundary taper whenever raw synthesis terminates
  // directly on a non-quiet frame (trailingSilentFrames === 0), preventing a hard-gate step click
  // into the 180 ms digital room-tone cushion while remaining strictly idempotent on re-runs.
  let outSourcePcm = pcmSlice;
  if (trailingSilentFrames === 0 && totalFrames > 4) {
    const taperFrames = Math.min(
      Math.max(2, Math.round((meta.sampleRate * 8) / 1000)),
      Math.floor(totalFrames / 4)
    );
    const copyPcm = Buffer.from(pcmSlice);
    const taperStartFrame = totalFrames - taperFrames;
    for (let k = 0; k < taperFrames; k++) {
      const gain = 0.5 * (1 + Math.cos((Math.PI * (k + 1)) / (taperFrames + 1)));
      const baseByte = (taperStartFrame + k) * frameBytes;
      for (let ch = 0; ch < meta.channels; ch++) {
        const rawSample = copyPcm.readInt16LE(baseByte + ch * 2);
        copyPcm.writeInt16LE(Math.round(rawSample * gain), baseByte + ch * 2);
      }
    }
    outSourcePcm = copyPcm;
  }

  const padBytes = Buffer.alloc(missingFrames * frameBytes, 0);
  return wrapPcm16InWavHeader(
    Buffer.concat([outSourcePcm, padBytes]),
    meta.sampleRate,
    meta.channels
  );
}

/**
 * Builds the `gemini-decision-2` (`0` output tokens) multimodal Audio QA specification for verifying
 * a synthesized Stage 4 TTS segment against its exact verbatim input transcript.
 */
export function buildTtsSegmentAudioQaSpec(input: {
  expectedTranscript: string;
  languageCode?: string;
}): {
  contextText: string;
  questions: Record<string, DecisionQuestionSpec>;
} {
  const lang = String(input.languageCode || '').trim();
  const transcript = String(input.expectedTranscript || '').trim();
  const words = transcript.split(/\s+/).filter(Boolean);
  const closingPhrase = words.slice(-6).join(' ');
  const expectedFinalWord = (words[words.length - 1] || '').replace(/[^\p{L}\p{N}-]+$/gu, '');
  const finalWordClause = expectedFinalWord
    ? ` (especially the closing phrase "${closingPhrase}" and every syllable of the final word "${expectedFinalWord}")`
    : '';
  return {
    contextText: [
      ...(lang ? [`Target IETF BCP-47 speech locale: ${lang}.`] : []),
      ...(expectedFinalWord
        ? [`Expected closing phrase and complete final word: "${closingPhrase}" -> final word: "${expectedFinalWord}".`]
        : []),
      'Expected verbatim spoken transcript (speech must match from start to finish with zero extra trailing words and zero clipped endings):',
      `"""${transcript}"""`,
    ].join('\n'),
    questions: {
      has_unscripted_or_hallucinated_speech: {
        type: 'noul',
        instructions:
          'Does the speaker utter any unscripted words, conversational sign-offs or acknowledgments after the final sentence, non-lexical babble, or repeated clauses that do NOT appear in the expected verbatim transcript?',
        trueDescription:
          'Extra unscripted words, trailing conversational sign-offs/fillers after the final period, babble, or duplicated phrases are audible outside the expected transcript.',
        falseDescription:
          'Speech begins on the first word and ends cleanly on the final word of the expected transcript with zero extra trailing words or babble.',
      },
      has_clipped_or_truncated_speech: {
        type: 'noul',
        instructions: `Is the opening word or the final word/syllable of the expected verbatim transcript${finalWordClause} cut off, missing, or abruptly truncated before completing natural articulation?`,
        trueDescription:
          'The beginning or final word/syllable of the expected transcript is audibly clipped, missing, or cut off mid-word before completion.',
        falseDescription:
          'Every word from the first word through the final syllable of the last word in the expected transcript is completely articulated.',
      },
      has_severe_vocal_glitch_or_mispronunciation: {
        type: 'noul',
        instructions:
          'Does this audio segment suffer from a harsh pharyngeal vocal crack, gravelly/robotic voice break, an unintended switch into a different language, or a severely garbled/mispronounced word relative to the expected transcript?',
        trueDescription:
          'Audible harsh vocal crack, metallic/gravelly voice distortion, unintended foreign-language pronunciation, or severely garbled word.',
        falseDescription:
          'Smooth, steady studio vocal phonation and clear target-language pronunciation throughout the segment.',
      },
      has_orthographic_or_morphological_drift: {
        type: 'noul',
        instructions:
          'Normal spoken verbalization of digits, dates, decimals, and acronyms is expected and valid — evaluating strictly lexical words, proper nouns, and grammatical suffixes, does the speaker alter written word forms, proper-noun endings, or grammatical suffixes from the expected verbatim transcript into colloquial contractions, regional dialectal inflections, or alternate-standard word variants instead of pronouncing the exact written words verbatim?',
        trueDescription:
          'The speaker audibly substitutes colloquial contractions, regional dialectal word endings, or altered proper-noun/grammatical suffixes that differ from the exact written lexical word forms in the expected transcript.',
        falseDescription:
          'Every lexical word, proper noun, and grammatical word ending is pronounced faithfully according to its exact written form in the expected verbatim transcript.',
      },
    },
  };
}

/**
 * Evaluates `04_audio_qa_<slot>_seg<N>` `noul` defect scores from `gemini-decision-2`.
 */
export function evaluateTtsSegmentAudioQaAnswers(
  answers: Record<string, { noul?: number }> | undefined,
  defectThreshold: number = DEFAULT_TTS_AUDIO_QA_DEFECT_THRESHOLD
): {
  passed: boolean;
  maxDefectNoul: number;
  hallucinatedNoul: number;
  clippedNoul: number;
  glitchNoul: number;
  orthographicDriftNoul: number;
  reasons: string[];
} {
  const hallucinatedNoul =
    typeof answers?.has_unscripted_or_hallucinated_speech?.noul === 'number'
      ? answers.has_unscripted_or_hallucinated_speech.noul
      : 0;
  const clippedNoul =
    typeof answers?.has_clipped_or_truncated_speech?.noul === 'number'
      ? answers.has_clipped_or_truncated_speech.noul
      : 0;
  const glitchNoul =
    typeof answers?.has_severe_vocal_glitch_or_mispronunciation?.noul === 'number'
      ? answers.has_severe_vocal_glitch_or_mispronunciation.noul
      : 0;
  const orthographicDriftNoul =
    typeof answers?.has_orthographic_or_morphological_drift?.noul === 'number'
      ? answers.has_orthographic_or_morphological_drift.noul
      : 0;
  const maxDefectNoul = Math.max(
    hallucinatedNoul,
    clippedNoul,
    glitchNoul,
    orthographicDriftNoul
  );
  const reasons: string[] = [];
  if (hallucinatedNoul >= defectThreshold) {
    reasons.push(`hallucinated=${hallucinatedNoul.toFixed(2)}`);
  }
  if (clippedNoul >= defectThreshold) {
    reasons.push(`clipped=${clippedNoul.toFixed(2)}`);
  }
  if (glitchNoul >= defectThreshold) {
    reasons.push(`glitch=${glitchNoul.toFixed(2)}`);
  }
  if (orthographicDriftNoul >= defectThreshold) {
    reasons.push(`orthographic_drift=${orthographicDriftNoul.toFixed(2)}`);
  }
  return {
    passed: maxDefectNoul < defectThreshold,
    maxDefectNoul,
    hallucinatedNoul,
    clippedNoul,
    glitchNoul,
    orthographicDriftNoul,
    reasons,
  };
}

/**
 * Estimates the effective spoken character length of a TTS utterance by accounting for the spoken
 * word expansion of multi-digit numbers/years (`1400`, `1702`, `1899`, `1944`, `1,2683`) and
 * spelled-out 2–5 letter uppercase initialisms (`OUV`, `EU`, `OSS`, `TEK`), preventing numeral-dense
 * ~620-char paragraphs from expanding past `gemini-3.8-flash-tts`'s ~60s single-utterance horizon.
 */
export function computeEffectiveTtsSpokenLength(text: string): number {
  if (!text) return 0;
  let extra = 0;
  for (const m of text.matchAll(/\d{2,}/g)) {
    extra += m[0].length * 8;
  }
  for (const m of text.matchAll(/\b[A-ZÆØÅÄÖÜ]{2,5}\b/g)) {
    extra += m[0].length * 3;
  }
  return text.length + extra;
}

/**
 * Splits long TTS transcripts at natural paragraph (`\n\n`), Unicode UAX #29 (`Intl.Segmenter`) sentence,
 * or clause boundaries into chunks of at most `maxChars` effective spoken characters without altering a single word of verified prose.
 */
export function splitTtsTranscriptIntoSafeChunks(
  text: string,
  maxChars: number = MAX_TTS_CHARS_PER_CALL,
  languageCode?: string
): string[] {
  const cleaned = String(text || '').trim();
  if (!cleaned) return [];
  const effLen = (s: string): number => computeEffectiveTtsSpokenLength(s);
  if (effLen(cleaned) <= maxChars) return [cleaned];

  const paragraphs = cleaned
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const segmentSentences = (unit: string): string[] => {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      try {
        const seg = new Intl.Segmenter(languageCode || 'en', { granularity: 'sentence' });
        const parts = Array.from(seg.segment(unit), (item) => item.segment.trim()).filter(Boolean);
        if (parts.length > 1) return parts;
      } catch {
        // Fall back to Unicode punctuation sentence splitter below
      }
    }
    return unit
      .split(/(?<=[.!?])\s+(?=[\p{Lu}"“«'(\[0-9])/u)
      .map((s) => s.trim())
      .filter(Boolean);
  };

  const splitOversizedUnit = (unit: string): string[] => {
    if (effLen(unit) <= maxChars) return [unit];
    const sentences = segmentSentences(unit);
    const out: string[] = [];
    let cur = '';
    const flushOrPush = (piece: string) => {
      if (effLen(piece) <= maxChars) {
        if (!cur) {
          cur = piece;
        } else if (effLen(cur) + 1 + effLen(piece) <= maxChars) {
          cur = `${cur} ${piece}`;
        } else {
          out.push(cur);
          cur = piece;
        }
        return;
      }
      if (cur) {
        out.push(cur);
        cur = '';
      }
      const clauses = piece
        .split(/(?<=[;:,])\s+/)
        .map((c) => c.trim())
        .filter(Boolean);
      let cBuf = '';
      for (const cl of clauses) {
        if (!cBuf) {
          cBuf = cl;
        } else if (effLen(cBuf) + 1 + effLen(cl) <= maxChars) {
          cBuf = `${cBuf} ${cl}`;
        } else {
          out.push(cBuf);
          cBuf = cl;
        }
      }
      if (cBuf) out.push(cBuf);
    };

    if (sentences.length > 1) {
      for (const sent of sentences) flushOrPush(sent);
    } else {
      flushOrPush(unit);
    }
    if (cur) out.push(cur);
    return out;
  };

  const chunks: string[] = [];
  let current = '';
  for (const para of paragraphs) {
    if (effLen(para) > maxChars) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      chunks.push(...splitOversizedUnit(para));
    } else if (!current) {
      current = para;
    } else if (effLen(current) + 2 + effLen(para) <= maxChars) {
      current = `${current}\n\n${para}`;
    } else {
      chunks.push(current);
      current = para;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/**
 * Default language-neutral verbatim-orthography cue attached by Stage 4 to non-English custom
 * locked-voice (`voice_...`) synthesis turns when no situational acting style was specified.
 * Prevents voice priors from substituting regional dialectal inflections or alternate-standard
 * word endings on passages dense with regional place names while preserving the locked voice's
 * `sample_audio` timbre and accent conditioning.
 */
export const DEFAULT_LOCKED_VOICE_VERBATIM_STYLE =
  'verbatim word-exact formal articulation without regional dialectal inflections';

/**
 * Strips redundant baseline studio-pacing or accent/language directives when synthesizing with a
 * custom locked `voice_...` / `voicekey_...` persona so `speech_metadata.style` never competes
 * with the voice's `sample_audio` conditioning reference, while preserving genuine situational cues
 * (such as `"whispered urgently"` or `"cheerful and excited"`).
 */
export function sanitizeStyleForLockedVoice(style?: string): string {
  const raw = String(style || '').trim();
  if (!raw) return '';
  if (/\b(?:whisper\w*|urgent\w*|excit\w*|cheerful\w*|laugh\w*|gasps?|somber|dramatic|mutter\w*|breathless\w*)\b/i.test(raw)) {
    return raw
      .replace(/\b[a-z]{2,3}-[A-Z]{2}\b/g, '')
      .replace(/\b(?:accent|dialect)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const strippedBaseline = raw
    .replace(/\b[a-z]{2,3}-[A-Z]{2}\b/g, '')
    .replace(
      /\b(?:calm|clear|warm|steady|natural|approachable|reassuring|authoritative|serious|encouraging|measured|professional|friendly|gentle|studio|broadcast|pacing|delivery|tone|voice|accent|dialect|standard|eastern|western|northern|southern|central|urban|norwegian|bokm[aå]l|nynorsk|swedish|danish|finnish|german|french|spanish|italian|portuguese|dutch|polish|japanese|korean|chinese|mandarin|arabic|hindi|english|american|british|australian|canadian|and|with|in|a|an)\b/giu,
      ''
    )
    .replace(/[,.;:()\-–—\s]+/g, '')
    .trim();
  return strippedBaseline.length === 0 ? '' : raw;
}

/**
 * Direct zero-dependency client for Gemini 3.8 Flash TTS (`gemini-3.8-flash-tts`) via
 * `POST /v1beta/interactions` supporting single-speaker (`speech_config: [{ voice, language }]`),
 * prebuilt multi-speaker dialogue (`speech_config: { speakers: [{ speaker, voice, language }, ...] }`),
 * and automatic sub-window PCM16 chunk stitching (`<= 950` chars per call) so neither custom
 * `voice_...` multi-speaker dialogue nor long multi-paragraph turns ever hit the server-side
 * ~140s acoustic context buffer rollover.
 */
export async function generateFlashTtsAudioInteraction(
  options: FlashTtsAudioRequestOptions
): Promise<FlashTtsAudioResult> {
  const apiKey = getApiKey();
  const resolvedModel = (options.model || GEMINI_FLASH_TTS_MODEL).replace(/^googleai\//i, '');
  const resolvedVoice = (options.voice || 'Kore').trim() || 'Kore';
  const rawResolvedLang = options.languageCode?.trim() || undefined;
  const resolvedLang =
    rawResolvedLang && !unsupportedTtsLanguageCodes.has(rawResolvedLang.toLowerCase())
      ? rawResolvedLang
      : undefined;
  const maxRetries = options.maxRetries ?? 2;

  const validTurns = Array.isArray(options.turns)
    ? options.turns.filter((t) => t && typeof t.text === 'string' && t.text.trim().length > 0)
    : [];

  const speakerMap = new Map<string, string>();
  if (Array.isArray(options.speakers)) {
    for (const sp of options.speakers) {
      const sName = String(sp?.speaker || '').trim();
      const sVoice = String(sp?.voice || '').trim();
      if (sName && sVoice && !speakerMap.has(sName)) {
        speakerMap.set(sName, sVoice);
      }
    }
  }
  for (const t of validTurns) {
    const sName = String(t.speaker || '').trim();
    const sVoice = String(t.voice || '').trim();
    if (sName && sVoice && !speakerMap.has(sName)) {
      speakerMap.set(sName, sVoice);
    }
  }

  const maxChunkTextChars = MAX_TTS_CHARS_PER_CALL;
  const hasMultiSpeakerCustomVoice =
    validTurns.length > 0 &&
    speakerMap.size >= 2 &&
    Array.from(speakerMap.values()).some((v) => isCustomVoiceId(v));
  const hasOversizedMultiTurn =
    validTurns.length > 0 &&
    speakerMap.size >= 2 &&
    (validTurns.some((t) => computeEffectiveTtsSpokenLength(t.text.trim()) > maxChunkTextChars) ||
      validTurns.reduce((sum, t) => sum + computeEffectiveTtsSpokenLength(t.text.trim()), 0) >
        MAX_TTS_CHARS_PER_CALL * 1.4);

  if (hasMultiSpeakerCustomVoice || hasOversizedMultiTurn) {
    const targetRate = options.sampleRate || 24000;
    // Leaf segments already carry `DEFAULT_WAV_TRAILING_SILENCE_MS` (180 ms) trailing silence;
    // add +140 ms extra on speaker transitions (320 ms total) and +100 ms on same-speaker continuations (280 ms paragraph breath).
    const sameSpeakerPauseBytes = Buffer.alloc(Math.round(targetRate * 0.1) * 2, 0);
    const switchSpeakerPauseBytes = Buffer.alloc(Math.round(targetRate * 0.14) * 2, 0);
    const expandedSegments: Array<{ voice: string; text: string; style?: string }> = [];

    for (const turn of validTurns) {
      const turnVoice =
        (turn.voice && turn.voice.trim()) ||
        speakerMap.get(turn.speaker.trim()) ||
        resolvedVoice;
      const safeChunks = splitTtsTranscriptIntoSafeChunks(
        turn.text,
        maxChunkTextChars,
        resolvedLang
      );
      for (const ch of safeChunks) {
        expandedSegments.push({
          voice: turnVoice,
          text: ch,
          style: turn.style?.trim() || options.styleInstruction,
        });
      }
    }

    const pcmChunks: Buffer[] = [];
    const combinedThoughts: string[] = [];
    const aggUsage: InteractionUsageTelemetry = {
      inputTokens: 0,
      thoughtsTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    };
    const aggQa: FlashTtsAudioQaTelemetry = {
      evaluatedSegments: 0,
      retriedSegments: 0,
      totalRetries: 0,
      decisionTokens: 0,
      flaggedCheckpoints: [],
    };

    for (let i = 0; i < expandedSegments.length; i++) {
      const seg = expandedSegments[i];
      const turnRes = await generateFlashTtsAudioInteraction({
        transcriptText: seg.text,
        styleInstruction: seg.style,
        model: resolvedModel,
        voice: seg.voice,
        languageCode: resolvedLang,
        audioMimeType: 'audio/wav',
        sampleRate: targetRate,
        store: options.store,
        maxRetries,
        ...(options.audioQa
          ? { audioQa: { ...options.audioQa, segmentIndex: i + 1 } }
          : {}),
      });
      const paddedWav = ensureWavTrailingSilence(turnRes.audioBuffer);
      const wavMeta = parseWavMetadata(paddedWav);
      const pcmSlice = wavMeta.isWav
        ? paddedWav.subarray(wavMeta.dataOffset, wavMeta.dataOffset + wavMeta.dataBytes)
        : paddedWav;
      if (i > 0 && pcmChunks.length > 0 && switchSpeakerPauseBytes.length > 0) {
        const extraPause =
          expandedSegments[i - 1].voice === seg.voice
            ? sameSpeakerPauseBytes
            : switchSpeakerPauseBytes;
        if (extraPause.length > 0) pcmChunks.push(extraPause);
      }
      pcmChunks.push(pcmSlice);
      for (const th of turnRes.thoughts) {
        if (!combinedThoughts.includes(th)) combinedThoughts.push(th);
      }
      aggUsage.inputTokens += turnRes.usage.inputTokens;
      aggUsage.thoughtsTokens += turnRes.usage.thoughtsTokens;
      aggUsage.outputTokens += turnRes.usage.outputTokens;
      aggUsage.totalTokens += turnRes.usage.totalTokens;
      if (turnRes.qaTelemetry) {
        aggQa.evaluatedSegments += turnRes.qaTelemetry.evaluatedSegments;
        aggQa.retriedSegments += turnRes.qaTelemetry.retriedSegments;
        aggQa.totalRetries += turnRes.qaTelemetry.totalRetries;
        aggQa.decisionTokens += turnRes.qaTelemetry.decisionTokens;
        aggQa.flaggedCheckpoints.push(...turnRes.qaTelemetry.flaggedCheckpoints);
      }
    }

    const stitchedWav = ensureWavTrailingSilence(
      wrapPcm16InWavHeader(Buffer.concat(pcmChunks), targetRate, 1)
    );
    const stitchedMeta = parseWavMetadata(stitchedWav);
    return {
      status: 'completed',
      audioBuffer: stitchedWav,
      mimeType: 'audio/wav',
      ext: '.wav',
      ...(stitchedMeta.durationSeconds > 0 ? { durationSeconds: stitchedMeta.durationSeconds } : {}),
      thoughts: combinedThoughts,
      usage: aggUsage,
      ...(aggQa.evaluatedSegments > 0 ? { qaTelemetry: aggQa } : {}),
    };
  }

  let contentParts: Array<Record<string, any>>;
  let speechConfig: Record<string, any> | Array<Record<string, any>>;
  let leafExpectedTranscript = '';

  if (validTurns.length > 0 && speakerMap.size >= 2) {
    contentParts = validTurns.map((t) => ({
      type: 'text',
      text: prepareFlashTtsLeafTranscript(t.text),
      annotations: [
        {
          type: 'speech_metadata',
          speaker: t.speaker.trim(),
          ...(t.style && t.style.trim() ? { style: t.style.trim() } : {}),
        },
      ],
    }));
    leafExpectedTranscript = contentParts.map((p) => String(p.text || '')).join('\n\n');
    speechConfig = {
      speakers: Array.from(speakerMap.entries()).map(([speaker, voice]) => ({
        speaker,
        voice,
        ...(resolvedLang ? { language: resolvedLang } : {}),
      })),
    };
  } else {
    const singleText = (
      validTurns.length > 0
        ? validTurns.map((t) => t.text.trim()).join('\n\n')
        : String(options.transcriptText || '').replace(/^\s*\[[^\]\r\n]{1,60}\]:\s*/gm, '')
    ).trim();
    const singleVoice = Array.from(speakerMap.values())[0] || resolvedVoice;
    const cleanedSingleForLen = singleText.replace(/\s*<(?:short|long)\s+pause>\s*$/i, '').trim();

    if (computeEffectiveTtsSpokenLength(cleanedSingleForLen) > maxChunkTextChars) {
      const targetRate = options.sampleRate || 24000;
      const safeChunks = splitTtsTranscriptIntoSafeChunks(
        cleanedSingleForLen,
        maxChunkTextChars,
        resolvedLang
      );
      const pcmChunks: Buffer[] = [];
      const combinedThoughts: string[] = [];
      const aggUsage: InteractionUsageTelemetry = {
        inputTokens: 0,
        thoughtsTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      };
      const aggQa: FlashTtsAudioQaTelemetry = {
        evaluatedSegments: 0,
        retriedSegments: 0,
        totalRetries: 0,
        decisionTokens: 0,
        flaggedCheckpoints: [],
      };
      for (let i = 0; i < safeChunks.length; i++) {
        const subRes = await generateFlashTtsAudioInteraction({
          transcriptText: safeChunks[i],
          styleInstruction: options.styleInstruction?.trim() || validTurns[0]?.style?.trim(),
          model: resolvedModel,
          voice: singleVoice,
          languageCode: resolvedLang,
          audioMimeType: 'audio/wav',
          sampleRate: targetRate,
          store: options.store,
          maxRetries,
          ...(options.audioQa
            ? { audioQa: { ...options.audioQa, segmentIndex: i + 1 } }
            : {}),
        });
        const paddedWav = ensureWavTrailingSilence(subRes.audioBuffer);
        const wavMeta = parseWavMetadata(paddedWav);
        const pcmSlice = wavMeta.isWav
          ? paddedWav.subarray(wavMeta.dataOffset, wavMeta.dataOffset + wavMeta.dataBytes)
          : paddedWav;
        pcmChunks.push(pcmSlice);
        for (const th of subRes.thoughts) {
          if (!combinedThoughts.includes(th)) combinedThoughts.push(th);
        }
        aggUsage.inputTokens += subRes.usage.inputTokens;
        aggUsage.thoughtsTokens += subRes.usage.thoughtsTokens;
        aggUsage.outputTokens += subRes.usage.outputTokens;
        aggUsage.totalTokens += subRes.usage.totalTokens;
        if (subRes.qaTelemetry) {
          aggQa.evaluatedSegments += subRes.qaTelemetry.evaluatedSegments;
          aggQa.retriedSegments += subRes.qaTelemetry.retriedSegments;
          aggQa.totalRetries += subRes.qaTelemetry.totalRetries;
          aggQa.decisionTokens += subRes.qaTelemetry.decisionTokens;
          aggQa.flaggedCheckpoints.push(...subRes.qaTelemetry.flaggedCheckpoints);
        }
      }
      const stitchedWav = ensureWavTrailingSilence(
        wrapPcm16InWavHeader(Buffer.concat(pcmChunks), targetRate, 1)
      );
      const stitchedMeta = parseWavMetadata(stitchedWav);
      return {
        status: 'completed',
        audioBuffer: stitchedWav,
        mimeType: 'audio/wav',
        ext: '.wav',
        ...(stitchedMeta.durationSeconds > 0
          ? { durationSeconds: stitchedMeta.durationSeconds }
          : {}),
        thoughts: combinedThoughts,
        usage: aggUsage,
        ...(aggQa.evaluatedSegments > 0 ? { qaTelemetry: aggQa } : {}),
      };
    }

    const rawSingleStyle =
      options.styleInstruction?.trim() || validTurns[0]?.style?.trim() || '';
    const singleStyle = isCustomVoiceId(singleVoice)
      ? sanitizeStyleForLockedVoice(rawSingleStyle)
      : rawSingleStyle;
    leafExpectedTranscript = prepareFlashTtsLeafTranscript(singleText);
    const textPart: Record<string, any> = {
      type: 'text',
      text: leafExpectedTranscript,
    };
    if (singleStyle) {
      textPart.annotations = [
        {
          type: 'speech_metadata',
          style: singleStyle,
        },
      ];
    }
    contentParts = [textPart];
    speechConfig = [
      {
        voice: singleVoice,
        ...(resolvedLang ? { language: resolvedLang } : {}),
      },
    ];
  }

  const requestBody: Record<string, any> = {
    model: resolvedModel,
    input: [
      {
        type: 'user_input',
        content: contentParts,
      },
    ],
    response_format: {
      type: 'audio',
      ...(options.audioMimeType ? { mime_type: options.audioMimeType } : {}),
      ...(options.sampleRate ? { sample_rate: options.sampleRate } : {}),
    },
    generation_config: {
      speech_config: speechConfig,
    },
    store: Boolean(options.store),
  };

  const synthesizeSingleLeafAttempt = async (
    applyTrailingSilence: boolean = true
  ): Promise<FlashTtsAudioResult> => {
    let attempt = 0;
    let retriedTtsWithoutLang = false;
    while (true) {
      try {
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
          if (
            response.status === 400 &&
            !retriedTtsWithoutLang &&
            resolvedLang &&
            /language|locale|bcp|unsupported|invalid/i.test(errText)
          ) {
            retriedTtsWithoutLang = true;
            unsupportedTtsLanguageCodes.add(resolvedLang.toLowerCase());
            console.warn(
              `[TTS Language Fallback]: language "${resolvedLang}" not in explicit TTS catalog — retrying with automatic input-language detection...`
            );
            const sc = requestBody.generation_config?.speech_config;
            if (Array.isArray(sc)) {
              for (const entry of sc) {
                if (entry && typeof entry === 'object') delete entry.language;
              }
            } else if (sc && Array.isArray(sc.speakers)) {
              for (const sp of sc.speakers) {
                if (sp && typeof sp === 'object') delete sp.language;
              }
            }
            continue;
          }
          const error: any = new Error(
            `Interactions TTS API Error [${response.status} ${response.statusText}]: ${errText}`
          );
          error.statusCode = response.status;
          throw error;
        }

        const interaction = (await response.json()) as Record<string, any>;
        if (interaction.status === 'failed') {
          const details = (interaction.errors ?? [])
            .map((e: any) => `${e.code ? `[${e.code}] ` : ''}${e.message || ''}`.trim())
            .filter(Boolean)
            .join('; ');
          const err: any = new Error(
            `Interactions TTS generation failed: ${details || 'Unknown error'}`
          );
          err.status = interaction.errors?.[0]?.code;
          throw err;
        }

        let rawBase64 = '';
        let rawMime = '';
        const thoughts: string[] = [];

        if (Array.isArray(interaction.steps)) {
          for (const step of interaction.steps) {
            if (step?.type === 'thought' && Array.isArray(step.summary)) {
              for (const sPart of step.summary) {
                const t = String(typeof sPart === 'string' ? sPart : sPart?.text || '').trim();
                if (t && !thoughts.includes(t)) thoughts.push(t);
              }
            }
            if (step?.type === 'model_output' && Array.isArray(step.content)) {
              for (const part of step.content) {
                if (part?.type === 'audio' && typeof part.data === 'string' && part.data.length > 0) {
                  rawBase64 = part.data;
                  rawMime = String(part.mime_type || part.mimeType || '');
                }
              }
            }
          }
        }

        if (!rawBase64 && typeof interaction.output_audio?.data === 'string') {
          rawBase64 = interaction.output_audio.data;
          rawMime = String(
            interaction.output_audio.mime_type || interaction.output_audio.mimeType || ''
          );
        }
        if (!rawBase64 && Array.isArray(interaction.outputs)) {
          const audOut = interaction.outputs.find(
            (o: any) => o?.type === 'audio' && typeof o.data === 'string'
          );
          if (audOut) {
            rawBase64 = audOut.data;
            rawMime = String(audOut.mime_type || audOut.mimeType || '');
          }
        }

        if (!rawBase64) {
          throw new Error(
            `Interactions TTS API (${resolvedModel}) returned no audio data part in steps[].content[].`
          );
        }

        let audioBuffer: Buffer = Buffer.from(rawBase64, 'base64');
        let detected = detectMediaMimeAndExtension(
          audioBuffer,
          rawMime || options.audioMimeType,
          'audio'
        );
        if (detected.mimeType === 'audio/l16') {
          audioBuffer = wrapPcm16InWavHeader(audioBuffer, options.sampleRate || 24000, 1);
          detected = { mimeType: 'audio/wav', ext: '.wav' };
        }
        if (applyTrailingSilence && detected.mimeType === 'audio/wav') {
          audioBuffer = ensureWavTrailingSilence(audioBuffer);
        }

        const rawUsage = interaction.usage || {};
        const usage: InteractionUsageTelemetry = {
          inputTokens: rawUsage.total_input_tokens ?? 0,
          thoughtsTokens: rawUsage.total_thought_tokens ?? 0,
          outputTokens: rawUsage.total_output_tokens ?? 0,
          totalTokens: rawUsage.total_tokens ?? 0,
        };

        const wavMeta =
          detected.mimeType === 'audio/wav' ? parseWavMetadata(audioBuffer) : undefined;

        return {
          id: interaction.id,
          status: interaction.status,
          audioBuffer,
          mimeType: detected.mimeType,
          ext: detected.ext,
          ...(wavMeta && wavMeta.durationSeconds > 0
            ? { durationSeconds: wavMeta.durationSeconds }
            : {}),
          thoughts,
          usage,
        };
      } catch (err: any) {
        if (attempt < maxRetries && isRetryableError(err)) {
          attempt++;
          console.warn(
            `[Retry ${attempt}/${maxRetries}] Transient error on ${resolvedModel}: ${err.message}. Retrying...`
          );
          await new Promise((r) => setTimeout(r, 1500 * attempt));
          continue;
        }
        throw err;
      }
    }
  };

  if (!options.audioQa?.enabled || !leafExpectedTranscript) {
    return synthesizeSingleLeafAttempt();
  }

  const maxQaRetries = Math.max(0, Math.min(3, options.audioQa.maxQaRetries ?? 2));
  const defectThreshold =
    options.audioQa.defectThreshold ?? DEFAULT_TTS_AUDIO_QA_DEFECT_THRESHOLD;
  const slotTag = options.audioQa.slotId || 'slot';
  const segSuffix =
    typeof options.audioQa.segmentIndex === 'number'
      ? `_seg${options.audioQa.segmentIndex}`
      : '';
  const checkpointBase = `04_audio_qa_${slotTag}${segSuffix}`;

  const qaSpec = buildTtsSegmentAudioQaSpec({
    expectedTranscript: leafExpectedTranscript,
    languageCode: resolvedLang,
  });
  const totalTtsUsage: InteractionUsageTelemetry = {
    inputTokens: 0,
    thoughtsTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
  };
  const allLeafThoughts: string[] = [];
  let qaDecisionTokens = 0;
  let qaEvaluated = 0;
  let qaRetriesUsed = 0;
  let wasFlagged = false;
  let bestCandidate: FlashTtsAudioResult | undefined;
  let bestDefectScore = Number.POSITIVE_INFINITY;
  const curClipSplitDepth = Number(
    (options.audioQa as Record<string, any> | undefined)?._clipSplitDepth || 0
  );
  const allowClipSplit =
    curClipSplitDepth < 2 &&
    leafExpectedTranscript.length >= (curClipSplitDepth === 0 ? 260 : 180);

  const trySplitAndStitchOnClippedDefect = async (
    clipReason: string
  ): Promise<FlashTtsAudioResult | null> => {
    if (!allowClipSplit) return null;
    const halfBudget = Math.max(
      120,
      Math.ceil(computeEffectiveTtsSpokenLength(leafExpectedTranscript) * 0.56)
    );
    const subChunks = splitTtsTranscriptIntoSafeChunks(
      leafExpectedTranscript,
      halfBudget,
      resolvedLang
    );
    if (
      subChunks.length < 2 ||
      subChunks.some((sc) => sc.length >= leafExpectedTranscript.length)
    ) {
      return null;
    }
    qaRetriesUsed++;
    console.warn(
      `[Stage 4 Audio QA]: Detected clipped speech in ${checkpointBase} (${clipReason}, ${leafExpectedTranscript.length} chars) -> splitting into ${subChunks.length} shorter sub-segments...`
    );
    const targetRate = options.sampleRate || 24000;
    const intraPauseBytes = Buffer.alloc(Math.round(targetRate * 0.09) * 2, 0);
    const subPcmSlices: Buffer[] = [];
    const subFlagged: string[] = [checkpointBase];
    const singleVoiceForSplit =
      (validTurns[0]?.voice && validTurns[0].voice.trim()) ||
      Array.from(speakerMap.values())[0] ||
      resolvedVoice;
    const singleStyleForSplit =
      options.styleInstruction?.trim() || validTurns[0]?.style?.trim();

    for (let sIdx = 0; sIdx < subChunks.length; sIdx++) {
      const subQaCfg: FlashTtsAudioQaConfig & { _clipSplitDepth?: number } = {
        ...options.audioQa!,
        maxQaRetries: Math.max(2, maxQaRetries),
        slotId: `${slotTag}${segSuffix}_part${sIdx + 1}`,
        segmentIndex: undefined,
        _clipSplitDepth: curClipSplitDepth + 1,
      };
      const subRes = await generateFlashTtsAudioInteraction({
        transcriptText: subChunks[sIdx],
        styleInstruction: singleStyleForSplit,
        model: resolvedModel,
        voice: singleVoiceForSplit,
        languageCode: resolvedLang,
        audioMimeType: 'audio/wav',
        sampleRate: targetRate,
        store: options.store,
        maxRetries,
        audioQa: subQaCfg,
      });
      totalTtsUsage.inputTokens += subRes.usage.inputTokens;
      totalTtsUsage.thoughtsTokens += subRes.usage.thoughtsTokens;
      totalTtsUsage.outputTokens += subRes.usage.outputTokens;
      totalTtsUsage.totalTokens += subRes.usage.totalTokens;
      for (const th of subRes.thoughts) {
        if (!allLeafThoughts.includes(th)) allLeafThoughts.push(th);
      }
      if (subRes.qaTelemetry) {
        qaDecisionTokens += subRes.qaTelemetry.decisionTokens;
        qaRetriesUsed += subRes.qaTelemetry.totalRetries;
        for (const fc of subRes.qaTelemetry.flaggedCheckpoints) {
          if (!subFlagged.includes(fc)) subFlagged.push(fc);
        }
      }
      const subMeta = parseWavMetadata(subRes.audioBuffer);
      const pcmPart = subMeta.isWav
        ? subRes.audioBuffer.subarray(subMeta.dataOffset, subMeta.dataOffset + subMeta.dataBytes)
        : subRes.audioBuffer;
      if (sIdx > 0 && subPcmSlices.length > 0 && intraPauseBytes.length > 0) {
        subPcmSlices.push(intraPauseBytes);
      }
      subPcmSlices.push(pcmPart);
    }

    const stitched = ensureWavTrailingSilence(
      wrapPcm16InWavHeader(Buffer.concat(subPcmSlices), targetRate, 1)
    );
    const stitchedMeta = parseWavMetadata(stitched);
    return {
      status: 'completed',
      audioBuffer: stitched,
      mimeType: 'audio/wav',
      ext: '.wav',
      ...(stitchedMeta.durationSeconds > 0
        ? { durationSeconds: stitchedMeta.durationSeconds }
        : {}),
      thoughts: allLeafThoughts,
      usage: totalTtsUsage,
      qaTelemetry: {
        evaluatedSegments: 1,
        retriedSegments: 1,
        totalRetries: qaRetriesUsed,
        decisionTokens: qaDecisionTokens,
        flaggedCheckpoints: subFlagged,
      },
    };
  };

  for (let qaAttempt = 0; qaAttempt <= maxQaRetries; qaAttempt++) {
    // Evaluate raw pre-pad WAVs so zero-PCM room-tone padding never masks an abrupt mid-word EOF cut
    const candidate = await synthesizeSingleLeafAttempt(false);
    totalTtsUsage.inputTokens += candidate.usage.inputTokens;
    totalTtsUsage.thoughtsTokens += candidate.usage.thoughtsTokens;
    totalTtsUsage.outputTokens += candidate.usage.outputTokens;
    totalTtsUsage.totalTokens += candidate.usage.totalTokens;
    for (const th of candidate.thoughts) {
      if (!allLeafThoughts.includes(th)) allLeafThoughts.push(th);
    }

    if (candidate.mimeType === 'audio/wav') {
      const pcmTail = detectAbruptWavSpeechCutoff(candidate.audioBuffer);
      if (pcmTail.abruptCutoff) {
        qaEvaluated++;
        wasFlagged = true;
        if (1.0 < bestDefectScore || !bestCandidate) {
          bestDefectScore = Math.min(bestDefectScore, 1.0);
          bestCandidate = bestCandidate || candidate;
        }
        const pcmReason = `clipped=1.00(pcm_eof_rms=${pcmTail.last20MsRms},max=${pcmTail.last20MsMax})`;
        if (qaAttempt < maxQaRetries) {
          const splitRecovered = await trySplitAndStitchOnClippedDefect(pcmReason);
          if (splitRecovered) return splitRecovered;
          qaRetriesUsed++;
          console.warn(
            `[Stage 4 Audio QA]: Detected mid-word PCM cutoff in ${checkpointBase} (${pcmReason}) -> re-synthesizing segment (${qaRetriesUsed}/${maxQaRetries})...`
          );
          continue;
        }
        console.warn(
          `[Stage 4 Audio QA]: Segment ${checkpointBase} remained abruptly clipped after ${maxQaRetries} retries (${pcmReason}) — keeping cleanest take (maxDefect=${bestDefectScore.toFixed(2)}).`
        );
        break;
      }
    }

    try {
      // Pad with 180 ms trailing room tone AFTER raw PCM cutoff verification so gemini-decision-2 evaluates
      // the exact listener-facing WAV tail without flagging tight post-release EOF trims as clipped speech
      const qaAudioBuf =
        candidate.mimeType === 'audio/wav'
          ? ensureWavTrailingSilence(candidate.audioBuffer)
          : candidate.audioBuffer;
      const tailWav =
        candidate.mimeType === 'audio/wav'
          ? sliceWavTailSeconds(qaAudioBuf, 4.5)
          : qaAudioBuf;
      const hasZoomedTailClip = tailWav !== qaAudioBuf;
      const qaInputParts: DecisionContentBlock[] = hasZoomedTailClip
        ? [
            {
              type: 'text',
              text: 'Audio Clip 1 — Full synthesized speech segment (evaluate overall fluency, vocal timbre, and absence of unscripted speech):',
            },
            {
              type: 'audio',
              mime_type: candidate.mimeType,
              data: qaAudioBuf.toString('base64'),
            },
            {
              type: 'text',
              text: 'Audio Clip 2 — Zoomed final 4.5 seconds right up to EOF (verify specifically that every syllable of the closing phrase and final word finishes completely before EOF without mid-word/mid-plosive truncation):',
            },
            {
              type: 'audio',
              mime_type: candidate.mimeType,
              data: tailWav.toString('base64'),
            },
            {
              type: 'text',
              text: qaSpec.contextText,
            },
          ]
        : [
            {
              type: 'audio',
              mime_type: candidate.mimeType,
              data: qaAudioBuf.toString('base64'),
            },
            {
              type: 'text',
              text: qaSpec.contextText,
            },
          ];
      const qaBatch = await evaluateDecisions({
        workspaceRoot: options.audioQa.workspaceRoot,
        stageDir: options.audioQa.stageDir,
        checkpoint: qaAttempt === 0 ? checkpointBase : `${checkpointBase}_retry${qaAttempt}`,
        allowGenerativeFallback: false,
        input: qaInputParts,
        questions: qaSpec.questions,
      });
      qaDecisionTokens += qaBatch.usage.totalTokens;
      qaEvaluated++;
      const verdict = evaluateTtsSegmentAudioQaAnswers(qaBatch.answers, defectThreshold);
      if (verdict.maxDefectNoul < bestDefectScore) {
        bestDefectScore = verdict.maxDefectNoul;
        bestCandidate = candidate;
      }
      if (verdict.passed) {
        bestCandidate = candidate;
        break;
      }
      wasFlagged = true;
      const clippedScore =
        typeof qaBatch.answers?.has_clipped_or_truncated_speech?.noul === 'number'
          ? qaBatch.answers.has_clipped_or_truncated_speech.noul
          : 0;
      if (qaAttempt < maxQaRetries) {
        if (clippedScore >= defectThreshold) {
          const splitRecovered = await trySplitAndStitchOnClippedDefect(verdict.reasons.join(', '));
          if (splitRecovered) return splitRecovered;
        }
        if (verdict.orthographicDriftNoul >= defectThreshold) {
          for (const part of contentParts) {
            if (!part || typeof part !== 'object') continue;
            const anns = Array.isArray(part.annotations) ? part.annotations : [];
            const metaAnn = anns.find((a: any) => a && a.type === 'speech_metadata');
            if (metaAnn) {
              const curStyle = String(metaAnn.style || '').trim();
              if (!curStyle) {
                metaAnn.style = DEFAULT_LOCKED_VOICE_VERBATIM_STYLE;
              } else if (!curStyle.toLowerCase().includes('verbatim')) {
                metaAnn.style = `${curStyle}; ${DEFAULT_LOCKED_VOICE_VERBATIM_STYLE}`;
              }
            } else {
              part.annotations = [
                ...anns,
                { type: 'speech_metadata', style: DEFAULT_LOCKED_VOICE_VERBATIM_STYLE },
              ];
            }
          }
        }
        qaRetriesUsed++;
        console.warn(
          `[Stage 4 Audio QA]: Detected acoustic defect in ${checkpointBase} (${verdict.reasons.join(', ')}) -> re-synthesizing segment (${qaRetriesUsed}/${maxQaRetries})...`
        );
      } else {
        console.warn(
          `[Stage 4 Audio QA]: Segment ${checkpointBase} remained above threshold after ${maxQaRetries} retries (${verdict.reasons.join(', ')}) — keeping cleanest take (maxDefect=${bestDefectScore.toFixed(2)}).`
        );
      }
    } catch {
      // Non-fatal: keep synthesized audio when Decision QA endpoint is unavailable or unmocked
      bestCandidate = bestCandidate || candidate;
      break;
    }
  }

  const chosen = bestCandidate!;
  const finalizedBuffer =
    chosen.mimeType === 'audio/wav' ? ensureWavTrailingSilence(chosen.audioBuffer) : chosen.audioBuffer;
  const finalizedMeta =
    chosen.mimeType === 'audio/wav' ? parseWavMetadata(finalizedBuffer) : undefined;
  return {
    ...chosen,
    audioBuffer: finalizedBuffer,
    ...(finalizedMeta && finalizedMeta.durationSeconds > 0
      ? { durationSeconds: finalizedMeta.durationSeconds }
      : {}),
    thoughts: allLeafThoughts,
    usage: totalTtsUsage,
    ...(qaEvaluated > 0
      ? {
          qaTelemetry: {
            evaluatedSegments: 1,
            retriedSegments: qaRetriesUsed > 0 ? 1 : 0,
            totalRetries: qaRetriesUsed,
            decisionTokens: qaDecisionTokens,
            flaggedCheckpoints: wasFlagged ? [checkpointBase] : [],
          },
        }
      : {}),
  };
}

/**
 * ISO 639-1 and ISO 639-3 primary language subtags officially supported natively by
 * `gemini-3.8-flash-tts` (`speech-generation.md#languages`). Languages outside this catalog
 * (such as regional, minority, or Indigenous languages with institutional Open-TTS endpoints)
 * return `false` from `isGeminiTtsNativelySupported()` so Stage 4 automatically skips `/v1beta/voices`
 * `CreateVoice` conditioning babble and allows seamless Open-TTS HTTP provider routing.
 */
export const GEMINI_FLASH_TTS_NATIVE_LANGUAGE_SUBTAGS: ReadonlySet<string> = new Set([
  'ace',
  'af', 'afr',
  'ak', 'aka', 'tw', 'twi',
  'am', 'amh',
  'ar', 'ara', 'arb', 'arz',
  'as', 'asm',
  'awa',
  'az', 'aze', 'azj', 'azb',
  'ba', 'bak',
  'ban',
  'be', 'bel',
  'bem',
  'bg', 'bul',
  'bho',
  'bjn',
  'bn', 'ben',
  'bs', 'bos',
  'bug',
  'ca', 'cat',
  'ceb',
  'ckb', 'ku', 'kur',
  'cmn', 'zh', 'zho', 'yue',
  'crh',
  'cs', 'ces',
  'da', 'dan',
  'de', 'deu',
  'dyu',
  'dz', 'dzo',
  'el', 'ell',
  'en', 'eng',
  'es', 'spa',
  'et', 'est',
  'eu', 'eus',
  'fa', 'fas', 'pes', 'prs',
  'ff', 'ful', 'fuv',
  'fi', 'fin',
  'fil', 'tl', 'tgl',
  'fr', 'fra',
  'gl', 'glg',
  'gn', 'grn',
  'gu', 'guj',
  'ha', 'hau',
  'he', 'iw', 'heb',
  'hi', 'hin',
  'hne',
  'hr', 'hrv',
  'ht', 'hat',
  'hu', 'hun',
  'hy', 'hye',
  'id', 'in', 'ind',
  'ig', 'ibo',
  'ilo',
  'is', 'isl',
  'it', 'ita',
  'ja', 'jpn',
  'jv', 'jw', 'jav',
  'ka', 'kat',
  'kab',
  'kam',
  'kg', 'kon',
  'ki', 'kik',
  'kk', 'kaz',
  'km', 'khm',
  'kn', 'kan',
  'ko', 'kor',
  'ks', 'kas',
  'ky', 'kir',
  'lb', 'ltz',
  'lg', 'lug',
  'ln', 'lin',
  'lo', 'lao',
  'lt', 'lit',
  'ltg',
  'lus',
  'lv', 'lav', 'lvs',
  'mag',
  'mai',
  'min',
  'mk', 'mkd',
  'ml', 'mal',
  'mn', 'mon', 'khk',
  'mni',
  'mr', 'mar',
  'ms', 'msa', 'zsm',
  'mt', 'mlt',
  'my', 'mya',
  'nb', 'nob', 'nn', 'nno', 'no', 'nor',
  'ne', 'nep', 'npi',
  'nl', 'nld',
  'nso',
  'ny', 'nya',
  'oc', 'oci',
  'or', 'ori', 'ory',
  'pa', 'pan',
  'pag',
  'pl', 'pol',
  'ps', 'pus', 'pbt',
  'pt', 'por',
  'ro', 'ron',
  'ru', 'rus',
  'rw', 'kin',
  'sat',
  'sd', 'snd',
  'si', 'sin',
  'sk', 'slk',
  'sl', 'slv',
  'so', 'som',
  'sq', 'sqi', 'als',
  'sr', 'srp',
  'ss', 'ssw',
  'st', 'sot',
  'sv', 'swe',
  'sw', 'swa', 'swh',
  'ta', 'tam',
  'te', 'tel',
  'tg', 'tgk',
  'th', 'tha',
  'ti', 'tir',
  'tr', 'tur',
  'ug', 'uig',
  'uz', 'uzb', 'uzn',
  'vi', 'vie',
]);

/**
 * Returns `true` when the primary ISO 639 subtag of `languageCode` (e.g. `nb-NO`, `en-US`, `ja-JP`)
 * is in `gemini-3.8-flash-tts`'s native catalog, and `false` for unlisted regional/Indigenous languages.
 */
export function isGeminiTtsNativelySupported(languageCode?: string): boolean {
  const raw = String(languageCode || '').trim();
  if (!raw) return true;
  const primary = raw.replace(/_/g, '-').split('-')[0].toLowerCase();
  if (!primary) return true;
  return GEMINI_FLASH_TTS_NATIVE_LANGUAGE_SUBTAGS.has(primary);
}

export const DEFAULT_EXTERNAL_TTS_MAX_CHARS = 550;

export interface ExternalHttpTtsRequestOptions {
  endpointTemplate: string;
  method?: 'POST' | 'GET';
  transcriptText?: string;
  turns?: FlashTtsDialogueTurn[];
  speakers?: Array<{ speaker: string; voice: string }>;
  voice?: string;
  languageCode?: string;
  textField?: string;
  voiceField?: string;
  langField?: string;
  bodyTemplate?: string;
  authEnv?: string;
  authHeader?: string;
  sampleRate?: number;
  maxChars?: number;
  maxRetries?: number;
}

/**
 * Resolves `{lang}`, `{bcp47}`, `{languageCode}`, `{voice}`, `{speaker}`, and `{text}` placeholders
 * inside an external Open-TTS endpoint URL template using `encodeURIComponent`.
 */
export function buildExternalHttpTtsUrl(
  endpointTemplate: string,
  params: {
    text: string;
    voice: string;
    speaker?: string;
    languageCode?: string;
  }
): string {
  const bcp47 = String(params.languageCode || 'en-US').trim().replace(/_/g, '-');
  const lang = bcp47.split('-')[0].toLowerCase() || 'en';
  const lookup: Record<string, string> = {
    lang,
    bcp47,
    languagecode: bcp47,
    language_code: bcp47,
    voice: params.voice,
    speaker: params.speaker || params.voice,
    text: params.text,
  };
  return endpointTemplate.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
    const k = key.toLowerCase();
    return k in lookup ? encodeURIComponent(lookup[k]) : full;
  });
}

/**
 * Provider-abstract, zero-dependency HTTP Open-TTS synthesis client supporting institutional,
 * academic, regional, and self-hosted neural speech REST APIs (`POST` JSON or `GET` query endpoints
 * returning `audio/wav`, `audio/mpeg`, `audio/ogg`, `audio/l16`, or JSON base64 audio envelopes).
 * Automatically chunks paragraphs/sentences (`<= 550` chars), synthesizes single- or multi-speaker
 * dialogue turns (`turns[]`), normalizes heterogeneous RIFF/WAVE streams to a common 16-bit mono PCM
 * sample rate, and stitches natural studio breath and speaker-switch pauses.
 */
export async function generateExternalHttpTtsAudio(
  options: ExternalHttpTtsRequestOptions
): Promise<FlashTtsAudioResult> {
  const endpointTemplate = String(options.endpointTemplate || '').trim();
  if (!/^https?:\/\//i.test(endpointTemplate)) {
    throw new Error(
      `External HTTP TTS requires a valid http(s):// ttsEndpoint URL template (got "${endpointTemplate}").`
    );
  }
  const method: 'POST' | 'GET' = options.method === 'GET' ? 'GET' : 'POST';
  const defaultVoice = String(options.voice || 'default').trim() || 'default';
  const bcp47 = String(options.languageCode || 'en-US').trim().replace(/_/g, '-');
  const primarySubtag = bcp47.split('-')[0].toLowerCase() || 'en';
  const maxChars = Math.max(120, Math.min(2000, options.maxChars ?? DEFAULT_EXTERNAL_TTS_MAX_CHARS));
  const maxRetries = options.maxRetries ?? 2;

  const speakerMap = new Map<string, string>();
  if (Array.isArray(options.speakers)) {
    for (const sp of options.speakers) {
      const sName = String(sp?.speaker || '').trim();
      const sVoice = String(sp?.voice || '').trim();
      if (sName && sVoice && !speakerMap.has(sName)) {
        speakerMap.set(sName, sVoice);
      }
    }
  }
  const validTurns = Array.isArray(options.turns)
    ? options.turns.filter((t) => t && typeof t.text === 'string' && t.text.trim().length > 0)
    : [];
  for (const t of validTurns) {
    const sName = String(t.speaker || '').trim();
    const sVoice = String(t.voice || '').trim();
    if (sName && sVoice && !speakerMap.has(sName)) {
      speakerMap.set(sName, sVoice);
    }
  }

  interface SynthesisSegment {
    speaker: string;
    voice: string;
    text: string;
  }

  // Classical FST/HFST/VITS G2P tokenizers drop digits glued directly onto all-caps acronyms (e.g. `STD17` -> `STD`);
  // separating `([\p{Lu}]{2,6})(\d{2,5})` -> `$1 $2` ensures both the acronym and digits are spoken cleanly.
  const normalizeSegmentForExternalG2p = (rawPara: string): string =>
    rawPara
      .replace(/(?<![\p{L}\p{N}_/-])([\p{Lu}]{2,6})(\d{2,5})(?![\p{L}\p{N}_/-])/gu, '$1 $2')
      .replace(/\s+/g, ' ')
      .trim();

  const segments: SynthesisSegment[] = [];
  if (validTurns.length > 0) {
    for (const turn of validTurns) {
      const spk = String(turn.speaker || 'Speaker').trim() || 'Speaker';
      const turnVoice =
        (turn.voice && turn.voice.trim()) || speakerMap.get(spk) || defaultVoice;
      const chunks = splitTtsTranscriptIntoSafeChunks(turn.text, maxChars);
      for (const ch of chunks) {
        for (const para of ch.split(/\n\s*\n/).map(normalizeSegmentForExternalG2p).filter(Boolean)) {
          segments.push({ speaker: spk, voice: turnVoice, text: para });
        }
      }
    }
  } else {
    const cleanSingle = String(options.transcriptText || '')
      .replace(/^\s*\[[^\]\r\n]{1,60}\]:\s*/gm, '')
      .trim();
    const singleVoice = Array.from(speakerMap.values())[0] || defaultVoice;
    const chunks = splitTtsTranscriptIntoSafeChunks(cleanSingle, maxChars);
    for (const ch of chunks) {
      for (const para of ch.split(/\n\s*\n/).map(normalizeSegmentForExternalG2p).filter(Boolean)) {
        segments.push({ speaker: 'Narrator', voice: singleVoice, text: para });
      }
    }
  }

  if (segments.length === 0) {
    throw new Error('External HTTP TTS received empty transcript text after normalization.');
  }

  const headers: Record<string, string> = {
    Accept: 'audio/wav, audio/x-wav, audio/*;q=0.9, application/json;q=0.8',
  };
  if (method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  if (options.authEnv) {
    const token = String(process.env[options.authEnv] || '').trim();
    if (token) {
      const hdrName = String(options.authHeader || 'Authorization').trim() || 'Authorization';
      headers[hdrName] =
        /^authorization$/i.test(hdrName) && !/^(?:Bearer|Basic|Token)\s+/i.test(token)
          ? `Bearer ${token}`
          : token;
    }
  }

  const fetchSegmentAudio = async (seg: SynthesisSegment): Promise<{ buffer: Buffer; mimeType: string; ext: string }> => {
    const url = buildExternalHttpTtsUrl(endpointTemplate, {
      text: seg.text,
      voice: seg.voice,
      speaker: seg.speaker,
      languageCode: bcp47,
    });

    let bodyStr: string | undefined;
    if (method === 'POST') {
      if (options.bodyTemplate) {
        const jsonEsc = (v: string) => JSON.stringify(v).slice(1, -1);
        bodyStr = options.bodyTemplate.replace(/\{([a-zA-Z0-9_]+)\}/g, (full, key: string) => {
          const k = key.toLowerCase();
          if (k === 'text') return jsonEsc(seg.text);
          if (k === 'voice') return jsonEsc(seg.voice);
          if (k === 'speaker') return jsonEsc(seg.speaker);
          if (k === 'lang') return jsonEsc(primarySubtag);
          if (k === 'bcp47' || k === 'languagecode' || k === 'language_code') return jsonEsc(bcp47);
          return full;
        });
      } else {
        const payload: Record<string, any> = {
          [options.textField || 'text']: seg.text,
        };
        if (options.voiceField) {
          payload[options.voiceField] = seg.voice;
        }
        if (options.langField) {
          payload[options.langField] = primarySubtag;
        }
        bodyStr = JSON.stringify(payload);
      }
    }

    let attempt = 0;
    while (true) {
      try {
        const res = await fetch(url, {
          method,
          headers,
          ...(bodyStr !== undefined ? { body: bodyStr } : {}),
        });
        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          const error: any = new Error(
            `External HTTP TTS Error [${res.status} ${res.statusText}] (${url}): ${errText.slice(0, 300)}`
          );
          error.statusCode = res.status;
          throw error;
        }

        const contentType = String(res.headers.get('content-type') || '').toLowerCase();
        let rawBuf: Buffer = Buffer.from(await res.arrayBuffer());
        let declaredMime = contentType;

        if (
          contentType.includes('application/json') ||
          (rawBuf.length > 2 &&
            rawBuf[0] === 0x7b &&
            rawBuf.subarray(0, 4).toString('ascii') !== 'RIFF' &&
            rawBuf.subarray(0, 4).toString('ascii') !== 'OggS' &&
            rawBuf.subarray(0, 3).toString('ascii') !== 'ID3')
        ) {
          const jsonPayload = JSON.parse(rawBuf.toString('utf-8')) as Record<string, any>;
          const b64 =
            jsonPayload?.audio ??
            jsonPayload?.audioContent ??
            jsonPayload?.audio_content ??
            jsonPayload?.audio_base64 ??
            jsonPayload?.data;
          if (typeof b64 !== 'string' || !b64.trim()) {
            throw new Error(
              `External HTTP TTS JSON response from ${url} contained no base64 audio field (audio/audioContent/data).`
            );
          }
          const cleanB64 = b64.replace(/^data:[^;]+;base64,/i, '').trim();
          rawBuf = Buffer.from(cleanB64, 'base64');
          declaredMime = String(jsonPayload?.mime_type || jsonPayload?.mimeType || 'audio/wav');
        }

        if (rawBuf.length === 0) {
          throw new Error(`External HTTP TTS returned 0 audio bytes from ${url}.`);
        }

        let detected = detectMediaMimeAndExtension(rawBuf, declaredMime, 'audio');
        if (detected.mimeType === 'audio/l16') {
          rawBuf = wrapPcm16InWavHeader(rawBuf, options.sampleRate || 24000, 1);
          detected = { mimeType: 'audio/wav', ext: '.wav' };
        }
        return { buffer: rawBuf, mimeType: detected.mimeType, ext: detected.ext };
      } catch (err: any) {
        if (attempt < maxRetries && isRetryableError(err)) {
          attempt++;
          console.warn(
            `[External TTS Retry ${attempt}/${maxRetries}] Transient error on ${url}: ${err.message}. Retrying...`
          );
          await new Promise((r) => setTimeout(r, 1500 * attempt));
          continue;
        }
        throw err;
      }
    }
  };

  const segmentOutputs: Array<{
    seg: SynthesisSegment;
    buffer: Buffer;
    mimeType: string;
    ext: string;
  }> = [];
  for (const seg of segments) {
    const out = await fetchSegmentAudio(seg);
    segmentOutputs.push({ seg, ...out });
  }

  if (segmentOutputs.length === 1 && segmentOutputs[0].mimeType !== 'audio/wav') {
    return {
      status: 'completed',
      audioBuffer: segmentOutputs[0].buffer,
      mimeType: segmentOutputs[0].mimeType,
      ext: segmentOutputs[0].ext,
      thoughts: [],
      usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
    };
  }

  // Determine common target WAV sample rate (explicit `sampleRate` override if provided, else first WAV's native rate)
  let targetSampleRate = options.sampleRate && options.sampleRate >= 4000 ? options.sampleRate : 0;
  if (!targetSampleRate) {
    for (const item of segmentOutputs) {
      const m = parseWavMetadata(item.buffer);
      if (m.isWav && m.sampleRate >= 4000) {
        targetSampleRate = m.sampleRate;
        break;
      }
    }
  }
  if (!targetSampleRate) targetSampleRate = 24000;

  const sameSpeakerPauseBytes = Buffer.alloc(Math.round(targetSampleRate * 0.26) * 2, 0);
  const switchSpeakerPauseBytes = Buffer.alloc(Math.round(targetSampleRate * 0.34) * 2, 0);
  const pcmChunks: Buffer[] = [];

  for (let i = 0; i < segmentOutputs.length; i++) {
    const item = segmentOutputs[i];
    const extracted = extractNormalizedMono16PcmFromWav(item.buffer, targetSampleRate);
    if (!extracted) {
      if (segmentOutputs.length === 1) {
        return {
          status: 'completed',
          audioBuffer: item.buffer,
          mimeType: item.mimeType,
          ext: item.ext,
          thoughts: [],
          usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
        };
      }
      throw new Error(
        `Multi-chunk external HTTP TTS stitching requires RIFF/WAVE or PCM16 responses, but received ${item.mimeType}.`
      );
    }
    if (i > 0 && pcmChunks.length > 0) {
      pcmChunks.push(
        segmentOutputs[i - 1].seg.voice === item.seg.voice
          ? sameSpeakerPauseBytes
          : switchSpeakerPauseBytes
      );
    }
    pcmChunks.push(extracted.pcm);
  }

  const stitchedWav = wrapPcm16InWavHeader(Buffer.concat(pcmChunks), targetSampleRate, 1);
  const stitchedMeta = parseWavMetadata(stitchedWav);
  return {
    status: 'completed',
    audioBuffer: stitchedWav,
    mimeType: 'audio/wav',
    ext: '.wav',
    ...(stitchedMeta.durationSeconds > 0 ? { durationSeconds: stitchedMeta.durationSeconds } : {}),
    thoughts: [],
    usage: { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 },
  };
}
