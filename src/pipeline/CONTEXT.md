# 5-Layer ICM Context Loader & Stage 1–4 Pipeline Flows (`src/pipeline/CONTEXT.md`)

Orchestrates the sequential **Interpretable Context Methodology (ICM)** filesystem pipeline (`01_research` -> Intermission OKF Gate -> `02_script` -> opt-in `03_visuals` & `04_audio`) with full `input/prompt_assembled.md`, `output/thinking_trace.md`, and `meta.json` trace transparency.

---

## Chunk Map

| File | Responsibility | Key Exports |
| :--- | :--- | :--- |
| [`layers.ts`](./layers.ts) | Hydrates ICM Layer 0 (`workspace/GEMINI.md`), Layer 1 (`workspace/CONTEXT.md`), and Layer 3 (`_config/voice_guide.md`, `bundle/index.md`, `bundle/references/*.md`, with optional `gemini-decision-1` reference ranking when `> 6` references exist), writes `prompt_assembled.md` & `thinking_trace.md` with routed tier metadata, and prints `--dry-run` payloads. | `loadWorkspaceLayers`, `loadWorkspaceLayersWithDecisionRanking`, `writeStageAssembledInput`, `printDryRunPreview`, `writeStageThinkingTrace` |
| [`stages-text.ts`](./stages-text.ts) | Runs Stage 1 grounded research (`gemini-decision-1` tier routing across `gemini-4-neon` / `gemini-4-carbon` + Google Search + `cleanGroundingLinks` + on-the-fly Layer 3 `ensureWorkspaceLocaleConfig` via `gemini-4-hydrogen` + post-Stage-1 `01_research_provenance_audit` + bundle sync + Intermission Studio), Intermission `verifyOkfConcept` curation/approval, spoken-script URL/footnote sanitizers, and Stage 2 structured synthesis (`gemini-decision-1` tier routing across `gemini-4-hydrogen` / `neon` / `carbon` JSON schema, plus optional `/v1beta/interactions` `system_input` mid-conversation chaining). | `extractAttestedDottedAbbreviations`, `ensureWorkspaceLocaleConfig`, `runStage1Flow`, `verifyOkfConcept`, `sanitizeSpokenScript`, `sanitizeSpokenJson`, `runStage2Flow` |
| [`prosody.ts`](./prosody.ts) | Resolves downstream `<runId>` targets and compiles multilingual studio TTS transcripts via W3C SSML 1.1 `say-as` semiotic classes (`cardinal` vs `ordinal` vs `time` vs `digits`/identifier), W3C PLS 1.0 `lexicon` aliases, Unicode CLDR (`Intl.PluralRules`) inflection guards, ISO 80000-1 SI unit/grouping syntax, and ISO 8601-1 `hh:mm` 24-hour clock interval normalization. | `resolveDownstreamRunId`, `prepareTextForStudioTts` |
| [`stages-multimodal.ts`](./stages-multimodal.ts) | Runs opt-in Stage 3 visual synthesis (`prompts/03_visuals.md` -> `gemini-nano-banana-3` + optional `gemini-decision-1` `has_embedded_text` multimodal QA auto-regeneration gate) and Stage 4 single- & multi-speaker studio narration (`prompts/04_audio.md` -> `inferBcp47LanguageCode` + `isGeminiTtsNativelySupported` + `/v1beta/voices` Layer 3 `voice_locks.json` native dialect locking + `gemini-decision-1` `0`-output-token `directSemanticDualVoiceAssignment` role-matched register routing with symmetric `enforceSemanticDualVoiceSlotBalance` action-item, `allSecondary`, and `allPrimary` dual-voice anchoring + paragraph-bounded `DEFAULT_MERGED_TURN_MAX_CHARS = 520` turn merging + `gemini-3.8-flash-tts` or provider-abstract HTTP Open-TTS via `generateExternalHttpTtsAudio`). | `Stage3VisualManifestItem`, `runStage3Flow`, `Stage4AudioManifestItem`, `resolveStage4LanguageCode`, `buildDefaultVoiceLockPrompt`, `resolveStage4VoiceDesignPrompt`, `sanitizeTtsStyleInstruction`, `Stage4SpeechBlock`, `extractStage4SpeechBlocks`, `classifyBlockRegisterHeuristic`, `DEFAULT_MERGED_TURN_MAX_CHARS`, `mergeConsecutiveSpeakerTurns`, `enforceSemanticDualVoiceSlotBalance`, `directSemanticDualVoiceAssignment`, `segmentStage4DialogueTurns`, `runStage4Flow` |
| [`index.ts`](./index.ts) | Public barrel re-exporting all `pipeline` modules. | `*` |

---

## Invariants
- **Allowed Imports:** Node.js built-ins + `../interactions/index.js`, `../okf/index.js`, `../viz/index.js`, and `../a2ui/index.js`.
- **Lossless `24 kHz` Studio Audio Fidelity:** [`stages-multimodal.ts`](./stages-multimodal.ts) always writes lossless `24 kHz` PCM16 `.wav` files to `stages/04_audio/output/` and records `durationSeconds` / `voicesUsed` in `audio_manifest.json`, and `src/a2ui/surface.ts` inlines those native `24 kHz` `.wav` tracks directly into `mediaUrisByRun` without downsampling.
