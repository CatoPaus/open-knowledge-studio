import * as fs from 'fs';
import * as path from 'path';

import {
  DEFAULT_GEMINI_DEEP_MODEL,
  DEFAULT_ICM_LOCALE,
  type DecisionQuestionSpec,
  type IcmLocalePack,
  type MidConversationSystemInput,
  type ThinkingLevel,
  evaluateDecisions,
  executeWithRetryAndFallback,
  getApiKey,
  inferBcp47LanguageCode,
  loadStagePromptContract,
  loadWorkspaceLocale,
  mergeIcmLocalePack,
  normalizeBcp47Tag,
  normalizeGemini4ModelId,
  normalizeThinkingLevel,
  renderPromptTemplate,
  resolveOksModelStack,
  resolveWorkspaceLocalePath,
  routeStageComputeWithDecision,
  saveWorkspaceLocale,
  supportsMidConversationSystemInput,
} from '../interactions/index.js';
import { type CurateOkfSourcesOptions, type OKFActorEvent, type OKFDocument, type OKFFrontmatter, type OKFSource, type OkfAdjudicationItem, RESERVED_OKF_FILENAMES, type TrustTier, appendBundleLog, applyIntermissionAdjudications, cleanGroundingLinks, curateOkfSources, extractIntermissionAdjudications, getOkfTrustTier, hydrateWorkspacePdfPreviews, isOkfConceptDocument, isOkfStale, mergeStage1PublicGapAddendum, normalizeIsoTimestamp, normalizeOkfActor, normalizeVerified, parseOkfDocument, parseOkfTimestampMs, regenerateBundleIndexes, sanitizeDominantScriptBpeOutliers, serializeOkfDocument, syncRunToBundle } from '../okf/index.js';
import { generateBundleVisualization } from '../viz/index.js';
import { closeActiveA2uiPingPongListener, generateA2uiSurface } from '../a2ui/index.js';
import { loadWorkspaceLayers, loadWorkspaceLayersWithDecisionRanking, printDryRunPreview, writeStageAssembledInput, writeStageThinkingTrace } from './layers.js';
import { type TraversedChildRecord, type UnrenderedSpaChildTarget, traverseVerifiedSourceGraph } from './source-traversal.js';

function canonicalLocaleIdentity(tag: string): string {
  const parts = String(tag || '')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')
    .filter(Boolean);
  let primary = parts[0] || 'en';
  if (primary === 'no') primary = 'nb';
  if (primary === 'cmn') primary = 'zh';
  if (primary === 'iw') primary = 'he';
  if (primary === 'in') primary = 'id';
  if (primary === 'ji') primary = 'yi';
  const rest = parts.slice(1);
  return rest.length > 0 ? `${primary}-${rest.join('-')}` : primary;
}

const NON_LATIN_PRIMARY_SUBTAGS = new Set([
  'ar', 'fa', 'ur', 'ps', 'he', 'yi', 'ru', 'uk', 'be', 'bg', 'mk', 'kk', 'ky', 'mn', 'tg',
  'el', 'hi', 'mr', 'ne', 'bn', 'pa', 'gu', 'or', 'ta', 'te', 'kn', 'ml', 'si', 'th', 'lo',
  'my', 'km', 'ka', 'hy', 'am', 'ti', 'ja', 'ko', 'zh', 'yue',
]);

function extractCompatibleExplicitBcp47(
  contextText: string | undefined,
  inferredBcp47: string,
  sampleText?: string
): string | undefined {
  if (!contextText) return undefined;
  const inferredPrimary = canonicalLocaleIdentity(inferredBcp47).split('-')[0];
  const sample = String(sampleText || '');
  const totalLetters = (sample.match(/\p{L}/gu) || []).length;
  const latinLetters = (sample.match(/\p{Script=Latin}/gu) || []).length;
  const sampleIsPredominantlyNonLatin = totalLetters >= 20 && latinLetters < totalLetters * 0.35;
  const sampleIsPredominantlyLatin = totalLetters >= 20 && latinLetters >= totalLetters * 0.5;

  // Prefer backticked or quoted BCP-47 tags first (e.g. `` `se-NO` ``, `"cy-GB"`), then bare tags
  const candidates: string[] = [];
  for (const m of contextText.matchAll(
    /[`"']([a-z]{2,3}(?:-[A-Z][a-z]{3})?-(?:[A-Z]{2}|\d{3}))[`"']/g
  )) {
    candidates.push(normalizeBcp47Tag(m[1]));
  }
  for (const m of contextText.matchAll(
    /(?<![A-Za-z0-9-])([a-z]{2,3}(?:-[A-Z][a-z]{3})?-(?:[A-Z]{2}|\d{3}))(?![A-Za-z0-9-])/g
  )) {
    candidates.push(normalizeBcp47Tag(m[1]));
  }

  for (const candidate of candidates) {
    const candId = canonicalLocaleIdentity(candidate);
    const candPrimary = candId.split('-')[0];
    // Ignore default English tags when the generated document is clearly non-English
    if (candPrimary === 'en' && inferredPrimary !== 'en') continue;
    const candExpectsNonLatin =
      NON_LATIN_PRIMARY_SUBTAGS.has(candPrimary) && !/-(?:Latn)(?:-|$)/i.test(candidate);
    if (candExpectsNonLatin && sampleIsPredominantlyLatin) continue;
    if (!candExpectsNonLatin && sampleIsPredominantlyNonLatin) continue;
    return candidate;
  }
  return undefined;
}

function extractJsonObjectText(raw: string): string {
  const trimmed = String(raw || '').trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

/**
 * Extracts deduplicated mid-clause or multi-dot abbreviations attested in Stage 1 / workspace prose
 * (e.g., `f.eks.`, `e.g.`, `z.B.`, `gnr.`, `bnr.`, `moh.`, `ca.`, `kl.`, `jf.`, `bzw.`)
 * while ignoring YAML frontmatter, fenced code blocks, URLs, email addresses, filenames,
 * and ordinary words preceding sentence-ending periods.
 */
export function extractAttestedDottedAbbreviations(
  sampleText: string,
  maxItems: number = 24
): string[] {
  const raw = String(sampleText || '');
  if (!raw.trim()) return [];
  const stripped = raw
    .replace(/^---[\t ]*\r?\n[\s\S]*?\r?\n---[\t ]*(?:\r?\n|$)/, '\n')
    .replace(/^```[\s\S]*?^```\s*$/gm, ' ')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b[\w.-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, ' ');
  const seen = new Set<string>();
  const out: string[] = [];
  const re =
    /(?<![\p{L}\p{N}./_-])(?:(?:\p{Lu}[\p{Ll}]{1,5}\.[ \t]+)+\p{Lu}[\p{Ll}]{1,5}\.(?=\s+(?:\p{N}|§))|[\p{L}]{1,4}\.(?:[\p{L}]{1,4}\.)+|[\p{Ll}]{2,6}\.(?=[/),;:\]`]|\s+(?:[\p{Ll}\p{N}(§«"'“`]|[A-Z]{2,5}\b))|\p{Lu}[\p{Ll}]{1,4}\.(?=\s+(?:\p{N}|§)))/gu;
  for (const m of stripped.matchAll(re)) {
    const token = m[0].trim();
    const key = token.toLocaleLowerCase();
    if (!token || seen.has(key)) continue;
    if (
      /\.(?:md|json|jsonl|yaml|yml|xml|xsd|gml|html?|pdf|csv|tsv|txt|wav|mp3|jpg|jpeg|png|webp|svg|zip|gz|bz2|xz|tar|mjs|cjs|js|ts)\.$/i.test(
        token
      )
    ) {
      continue;
    }
    seen.add(key);
    out.push(token);
    if (out.length >= maxItems) break;
  }
  return out;
}

/**
 * Ensures Layer 3 `<workspaceRoot>/_config/locale.json` exists when the workspace target language
 * is non-English. English runs (`en*`) and workspaces with an existing matching `locale.json`
 * spend zero tokens (`0ms`). On the first non-English live run without a matching `locale.json`,
 * synthesizes and caches a complete UI + TTS prosody locale pack once via `gemini-4-hydrogen` (`LOW`)
 * using unconstrained JSON mode (`mime_type: "application/json"` without a 150+-property grammar
 * constraint that would exceed `/v1beta/interactions` FSM state limits) and validates all keys and
 * `{placeholder}` tokens via `mergeIcmLocalePack()`.
 */
export async function ensureWorkspaceLocaleConfig(
  workspaceRoot: string,
  sampleText: string,
  options?: { forceBcp47?: string; dryRun?: boolean; workspaceIdentityText?: string }
): Promise<{
  locale: IcmLocalePack;
  generatedOnTheFly: boolean;
  localePath?: string;
  tokensUsed: number;
}> {
  const workspacePath = path.resolve(workspaceRoot || './workspace');
  const existing = loadWorkspaceLocale(workspacePath);
  const detectedBcp47 = normalizeBcp47Tag(
    options?.forceBcp47 || inferBcp47LanguageCode(sampleText)
  );
  const detectedId = canonicalLocaleIdentity(detectedBcp47);
  const detectedPrimary = detectedId.split('-')[0];

  if (detectedId === 'en' || detectedId === 'en-us') {
    const pack =
      existing.hasCustomFile && canonicalLocaleIdentity(existing.bcp47).split('-')[0] === 'en'
        ? existing
        : mergeIcmLocalePack(null);
    return { locale: pack, generatedOnTheFly: false, tokensUsed: 0 };
  }

  if (existing.hasCustomFile) {
    const existingId = canonicalLocaleIdentity(existing.bcp47);
    const matchesExact = existingId === detectedId;
    const matchesPrimaryWithoutExplicitOverride =
      !options?.forceBcp47 && existingId.split('-')[0] === detectedPrimary;
    if (matchesExact || matchesPrimaryWithoutExplicitOverride) {
      return {
        locale: existing,
        generatedOnTheFly: false,
        localePath: resolveWorkspaceLocalePath(workspacePath),
        tokensUsed: 0,
      };
    }
  }

  if (options?.dryRun || !process.env.GEMINI_API_KEY) {
    return {
      locale: mergeIcmLocalePack({ bcp47: detectedBcp47 }),
      generatedOnTheFly: false,
      tokensUsed: 0,
    };
  }

  try {
    console.log(
      `[Stage 1 Locale Synthesis]: Generating Layer 3 locale pack for ${detectedBcp47} -> _config/locale.json...`
    );
    const rawIdentityText =
      typeof options?.workspaceIdentityText === 'string'
        ? options.workspaceIdentityText
        : [
            fs.existsSync(path.join(workspacePath, 'GEMINI.md'))
              ? fs.readFileSync(path.join(workspacePath, 'GEMINI.md'), 'utf-8')
              : '',
            fs.existsSync(path.join(workspacePath, 'CONTEXT.md'))
              ? fs.readFileSync(path.join(workspacePath, 'CONTEXT.md'), 'utf-8')
              : '',
          ]
            .filter(Boolean)
            .join('\n\n');
    const identityExcerpt = rawIdentityText.trim().slice(0, 4_000);
    const attestedAbbreviations = extractAttestedDottedAbbreviations(
      [sampleText, rawIdentityText].filter(Boolean).join('\n\n')
    );
    const promptText = [
      `Translate the following ICM / OKF v0.3 / A2UI v1.0 Studio UI & TTS Prosody Locale Pack from English into natural, idiomatic ${detectedBcp47}.`,
      'Return ONLY a single valid JSON object with top-level keys ("bcp47", "languageName", "visualContext", "ui", "prosody") and exact nested property keys.',
      'STRICT RULES:',
      `1. Set "bcp47" to "${detectedBcp47}" and "languageName" to the English name of the exact language/standard corresponding to "${detectedBcp47}".`,
      '2. Preserve EVERY {placeholder} token verbatim (such as {count}, {id}, {title}, {label}, {parent}, {value}, {options}, {basis}, {question}, {n}, {completed}, {total}, {pct}, {level}, {steps}, {queries}, {input}, {thoughts}, {output}, {sec}, {version}, {desc}, {voices}, {lang}, {correct}, {answered}, {visible}, {cli}, {list}, {resolved}, {deferred}, and [^{id}]).',
      '3. Preserve leading emoji / symbol cues (such as ←, 🚀, 📚, 🔎, 🕸️, 📋, ✅, 🎓, 📊, ⚖️, 🧪, ⬇, 🔊, ⏹, 🎙️, ⚠️, ✓, ↺, ⚡, 🛡️, 🚫, 🔀, ➕, 👁, ✏️, 💻) and Markdown formatting (**bold**, *italic*, `code`) where present.',
      '4. Keep CLI flags (--replace-source, --reject-source, --add-source, --resolve, --defer, --note, cli:verify, research_summary.md, a2ui.html, Stage 1, Stage 2, OKF v0.3, A2UI) intact inside agy* templates.',
      '5. DOMAIN SENSE DISAMBIGUATION: "Intermission" in UI banners ("intermissionBannerStage1", "intermissionBannerFull") means a human-in-the-loop review checkpoint / pause between pipeline stages (Stage 1 -> Stage 2) — translate it using the target-language term for a review checkpoint, stage pause, or intermission (NEVER mistranslate "Intermission" as a historical era such as the Middle Ages).',
      '6. In "prosody", provide natural spoken words in the target language for numbers ("cardinals" as a JSON object mapping "0" through "20", plus "30", "40", "50", "60", "70", "80", "90", and "100", to invariant spoken citation numerals used after § and in invariant prose counts), "cardinalTensJoiner" (string: "" for direct concatenation, "-" for hyphenated tens-units, or " <conjunction> " when a spoken conjunction joins tens and units), "cardinalHundredJoiner" (string: " " when hundreds join directly to 1..99 without a conjunction, or " <conjunction> " when the target language requires a spoken conjunction between hundreds and 1..99 such as 104 -> "hundred <conjunction> four"), "cardinalUnitBeforeTen" (boolean: true when units are spoken before tens like "one-and-twenty", otherwise false), "cardinalsInflect" (boolean: true ONLY when 2-digit cardinals 10..99 inflect by grammatical case or noun gender in running prose, otherwise false), units, "section" and "sections" (the spoken words for singular "§" and plural "§§" when placed immediately before specific cited section numbers like "§ 5", "§§ 3, 4", or "§§ 4–10" — always use the idiomatic definite plural citation form in languages where definite plural is standard before numbered section lists or ranges rather than bare indefinite plural), "divisions" (array of 16 target-language document-division nouns in the same order as the reference pack used immediately before ISO 2145 numbered subdivisions like "3.1" or "4.2", translating chapter, subchapter, section, subsection, article, clause, paragraph, part, point, item, table, figure, annex, appendix, module, and number — include ONLY genuine document-division nouns, never prepositions or articles), "or", "numberSign" (the natural spoken word for "#" before item numbers like "#13"), "atSign" (the natural spoken word for "@" in email addresses), "dot" (the natural spoken word for "." in email/domain addresses), currency magnitudes, 10–24 common target-language prose, clock-time, elevation/unit, legislative/parliamentary bill or proposition, and legal/cadastral/registry abbreviations in "abbreviations" (as a JSON object mapping shortForm -> spokenExpansion, e.g. target-language equivalents of "e.g.", "i.e.", "etc.", clock/number prefixes, parliamentary proposition/report prefixes, and every genuine dotted abbreviation attested in the sample tokens below), and "lexicon" (a W3C PLS 1.0 case-sensitive JSON object mapping ONLY genuine letter-by-letter initialisms explicitly attested in the Workspace Identity / Regional Context that happen to spell ordinary words or proper nouns to hyphenated letter-by-letter forms like "XYZ" -> "X-Y-Z"; leave "lexicon" as {} when none are attested, and NEVER add ordinary all-caps words or lexicalized acronyms pronounced as whole words such as RAM, NATO, UNESCO, or PIN).',
      `7. In "prosody.voicePersonas" ("warmGuideFemale", "warmGuideMale", "calmSpecialistMale", "calmSpecialistFemale"), write EVERY ONE of the 4 concise 1-sentence (<= 235 chars) studio Voice Design persona descriptions 100% IN THE TARGET LANGUAGE (${detectedBcp47}) using an active speaking clause ("who speaks...") focused strictly on immutable vocal traits: age, gender, warm/calm vocal timbre, BOTH the explicit target language / written-standard variety name AND its canonical supra-regional/capital standard broadcast pronunciation corresponding to ${detectedBcp47} (mandatory in all 4 personas — never omit the specific standard variety name when a language has multiple standards or strong regional dialects), and crisp, verbatim/word-exact formal broadcast articulation (explicitly include the target-language word for verbatim / word-for-word accuracy in all 4 personas) without colloquial dialectal contractions, regional inflections, or alternate-standard word substitutions, at steady broadcast pacing without hesitation fillers. Do NOT include transcript-reading or numeral-reading meta-instructions inside voicePersonas, NEVER mix foreign Unicode scripts (such as Cyrillic homoglyphs inside Latin words), and NEVER include BCP-47 tags or parenthetical English glosses inside non-English voicePersonas strings.`,
      `8. Set top-level "visualContext" to 1 concise English art-direction sentence describing the authentic everyday geographic landscape, seasonal natural light, vernacular architecture and outdoor structures, and practical contemporary everyday/working attire (with subtle everyday regional textile or craft accents where culturally natural) typical of the named sub-national locality in the Workspace Identity / Regional Context (or the broader ${detectedBcp47} speech community when no specific locality is named) — do NOT place open water bodies, coastlines, or mountain landmarks directly outside buildings unless explicitly stated in the Workspace Identity / Regional Context (depict ordinary inland/neighborhood surroundings by default), explicitly avoid ceremonial, festive, or folkloric costume stereotypes during ordinary work, and specify zero embedded text or signage.`,
      ...(attestedAbbreviations.length > 0
        ? [
            '',
            `ATTESTED DOTTED TOKENS IN STAGE 1 / WORKSPACE PROSE (include every genuine ${detectedBcp47} abbreviation below in "prosody.abbreviations" with its natural spoken expansion; omit any ordinary non-abbreviated word):`,
            attestedAbbreviations.join(', '),
          ]
        : []),
      ...(identityExcerpt
        ? [
            '',
            'WORKSPACE IDENTITY / REGIONAL CONTEXT (Layer 0 / Layer 1):',
            identityExcerpt,
          ]
        : []),
      '',
      'REFERENCE ENGLISH PACK:',
      JSON.stringify(DEFAULT_ICM_LOCALE, null, 2),
    ].join('\n');

    const localeStack = resolveOksModelStack({ workspaceRoot: workspacePath });
    const { result, usedModel: localeModel } = await executeWithRetryAndFallback(
      {
        model: localeStack.lightModel,
        promptText,
        thinkingLevel: 'LOW',
        maxOutputTokens: 16384,
        includeThoughts: false,
        useGoogleSearch: false,
        outputFormat: 'json',
      },
      1,
      'LOW'
    );

    const parsed = JSON.parse(extractJsonObjectText(result.text)) as Record<string, any>;
    const merged = mergeIcmLocalePack({
      ...parsed,
      bcp47: detectedBcp47,
    });
    const savedPath = saveWorkspaceLocale(workspacePath, merged);
    console.log(
      `[Stage 1 Locale Synthesis]: Saved Layer 3 locale pack (${merged.bcp47} — ${merged.languageName}) via ${localeModel} -> ${savedPath} (${result.usage.totalTokens} tokens)`
    );
    return {
      locale: merged,
      generatedOnTheFly: true,
      localePath: savedPath,
      tokensUsed: result.usage.totalTokens,
    };
  } catch (err: any) {
    console.warn(
      `[Stage 1 Locale Synthesis Warning]: Falling back to built-in English UI labels (${err?.message || String(err)})`
    );
    return {
      locale: mergeIcmLocalePack({ bcp47: detectedBcp47 }),
      generatedOnTheFly: false,
      tokensUsed: 0,
    };
  }
}

// 1. Standalone Stage 1 Research Runner (Stops at the Human-in-the-Loop Intermission Gate)
export async function runStage1Flow(input: {
  workspaceRoot: string;
  runId: string;
  topic: string;
  model?: string;
  thinkingLevel?: ThinkingLevel | string;
  store?: boolean;
  previousInteractionId?: string;
  systemInstruction?: string;
  systemInput?: MidConversationSystemInput;
  autoResolveGaps?: boolean;
  dryRun?: boolean;
}): Promise<{
  success: boolean;
  runId: string;
  outputPath: string;
  bundleConceptId?: string;
  model?: string;
  interactionId?: string;
  dryRun?: boolean;
}> {
  const workspacePath = path.resolve(input.workspaceRoot);
  const runDir = path.join(workspacePath, 'runs', input.runId);
  const stage1Dir = path.join(runDir, 'stages/01_research');
  const researchFileTarget = path.join(stage1Dir, 'output/research_summary.md');
  const researchStreamTarget = path.join(stage1Dir, 'output/research_stream.md');
  if (!input.dryRun) {
    getApiKey();
  }
  fs.mkdirSync(path.dirname(researchFileTarget), { recursive: true });

  const { globalIdentity, workspaceContext, bundleContext } =
    await loadWorkspaceLayersWithDecisionRanking(workspacePath, input.topic, {
      stageDir: stage1Dir,
      dryRun: input.dryRun,
    });

  const contract = loadStagePromptContract('01_research');
  const hasExplicitModelOverride = Boolean(input.model && !/^auto$/i.test(input.model));
  const hasExplicitThinkingOverride = Boolean(
    input.thinkingLevel && !/^auto$/i.test(String(input.thinkingLevel))
  );
  const routeRes = await routeStageComputeWithDecision({
    stage: '01_research',
    contractModel: hasExplicitModelOverride
      ? normalizeGemini4ModelId(input.model)
      : contract.model,
    isAutoModel: !hasExplicitModelOverride && Boolean(contract.isAutoModel),
    isAutoThinking: !hasExplicitThinkingOverride && Boolean(contract.isAutoThinking),
    explicitThinkingLevel: hasExplicitThinkingOverride
      ? normalizeThinkingLevel(String(input.thinkingLevel), contract.thinkingLevel)
      : contract.thinkingLevel,
    defaultTier: 'deep',
    minTier: contract.minTier || 'standard',
    minThinkingLevel: 'HIGH',
    contextSummary: [
      `Stage: 01_research (Grounded Web Research & OKF v0.3 Concept Authoring)`,
      `Topic: ${input.topic}`,
      workspaceContext ? `Workspace Context:\n${workspaceContext.slice(0, 2500)}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    workspaceRoot: workspacePath,
    stageDir: stage1Dir,
    dryRun: input.dryRun,
  });
  const stage1Model = routeRes.model;
  const stage1ThinkingLevel = routeRes.thinkingLevel;

  console.log(
    `--- Executing Stage 1: Research [model: ${stage1Model}, tier: ${routeRes.tier} (${routeRes.routedBy}), thinkingLevel: ${stage1ThinkingLevel}${input.dryRun ? ', DRY-RUN' : ''}] ---`
  );

  // Assemble Layer 0 + Layer 1 + Layer 2 + Layer 3 (OKF Bundle Index) prompt and persist to stages/01_research/input/prompt_assembled.md
  const assembledPrompt = renderPromptTemplate(contract.template, {
    topic: input.topic,
    globalIdentity,
    workspaceContext,
    bundleContext,
  });

  const assembledInputPath = writeStageAssembledInput(
    stage1Dir,
    {
      stage: '01_research',
      model: stage1Model,
      thinkingLevel: stage1ThinkingLevel,
      routedTier: routeRes.tier,
      routedBy: routeRes.routedBy,
      maxOutputTokens: contract.maxOutputTokens,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat,
    },
    assembledPrompt
  );

  if (input.dryRun) {
    const metaPath = path.join(runDir, 'meta.json');
    try {
      const meta: Record<string, any> = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : {
            runId: input.runId,
            topic: input.topic,
            model: stage1Model,
            researchThinkingLevel: stage1ThinkingLevel,
            createdAt: new Date().toISOString(),
          };
      meta.status = 'stage1_dry_run';
      meta.dryRun = true;
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    } catch {
      // Ignore metadata update errors
    }
    printDryRunPreview('01_research', assembledInputPath, assembledPrompt, {
      model: stage1Model,
      thinkingLevel: stage1ThinkingLevel,
      maxOutputTokens: contract.maxOutputTokens,
      includeThoughts: contract.includeThoughts,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat === 'json' ? 'json' : 'text',
    });
    return {
      success: true,
      runId: input.runId,
      outputPath: assembledInputPath,
      model: stage1Model,
      dryRun: true,
    };
  }

  const startTimeMs = Date.now();
  let latestStreamedText = '';

  const updateLiveStreamFile = (allThoughts: string[], bodyText: string) => {
    const latestThought =
      allThoughts.length > 0
        ? `> **${stage1Model} Thinking (${allThoughts.length} steps):**\n> ${allThoughts[allThoughts.length - 1].replace(/\n/g, '\n> ')}\n\n---\n\n`
        : `> **${stage1Model} is researching and verifying sources via Google Search...**\n\n---\n\n`;
    const liveBody = bodyText || '_Synthesizing findings from grounded search results..._';
    try {
      fs.writeFileSync(researchStreamTarget, `${latestThought}${liveBody}`, 'utf-8');
    } catch {
      // Ignore transient file write errors during live stream preview
    }
  };

  const {
    result: stage1Response,
    usedModel,
    usedThinkingLevel,
  } = await executeWithRetryAndFallback(
    {
      model: stage1Model,
      systemInstruction: input.systemInstruction,
      systemInput: input.systemInput,
      store:
        input.store ??
        Boolean(contract.useGoogleSearch && supportsMidConversationSystemInput(stage1Model)),
      previousInteractionId: input.previousInteractionId,
      promptText: assembledPrompt,
      thinkingLevel: stage1ThinkingLevel,
      maxOutputTokens: contract.maxOutputTokens,
      includeThoughts: contract.includeThoughts,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat === 'json' ? 'json' : 'text',
      onThought: (thoughtStep, allThoughts) => {
        const previewSnippet = thoughtStep.replace(/\s+/g, ' ').slice(0, 120);
        console.log(`[Stage 1 Thought]: ${previewSnippet}...`);
        updateLiveStreamFile(allThoughts, latestStreamedText);
      },
      onSearchQuery: (queries) => {
        console.log(`[Stage 1 Google Search]: ${queries.join(' | ')}`);
      },
      onTextDelta: (_delta, accumulatedText) => {
        latestStreamedText = accumulatedText;
      },
    },
    1,
    routeRes.fallbackThinkingLevel,
    routeRes.fallbackModel
  );

  if (!stage1Response.text || stage1Response.text.trim() === '') {
    throw new Error(
      'Research summary output was empty. This is typically caused by safety/privacy filters blocking search queries about private individuals, or Google Grounding returning no results.'
    );
  }

  const cspBlockedPdfSources: Array<{ id: string; resource: string; title?: string }> = [];
  const recordCspBlockedPdf = (info: { id: string; resource: string; title?: string }) => {
    if (!cspBlockedPdfSources.some((existing) => existing.id === info.id)) {
      cspBlockedPdfSources.push(info);
    }
  };
  const deadLinkSources: Array<{
    id: string;
    resource: string;
    httpStatus: number;
    title?: string;
  }> = [];
  const recordDeadLink = (info: {
    id: string;
    resource: string;
    httpStatus: number;
    title?: string;
  }) => {
    if (!deadLinkSources.some((existing) => existing.id === info.id)) {
      deadLinkSources.push(info);
    }
  };
  let finalCleanedText = await cleanGroundingLinks(stage1Response.text, stage1Response.steps, {
    topic: input.topic,
    model: usedModel,
    workspaceRoot: workspacePath,
    onCspBlockedPdf: recordCspBlockedPdf,
    onDeadLink: recordDeadLink,
  });
  if (fs.existsSync(researchStreamTarget)) {
    try {
      fs.unlinkSync(researchStreamTarget);
    } catch {
      // Ignore cleanup errors
    }
  }

  let stage1Doc = parseOkfDocument(finalCleanedText);
  const activeStack = resolveOksModelStack({ workspaceRoot: workspacePath });
  const aggUsage = {
    inputTokens: stage1Response.usage.inputTokens,
    thoughtsTokens: stage1Response.usage.thoughtsTokens,
    outputTokens: stage1Response.usage.outputTokens,
    totalTokens: stage1Response.usage.totalTokens,
  };
  const allSearchQueries = [...stage1Response.searchQueries];
  const allThoughts = [...stage1Response.thoughts];

  // Checkpoint 1.5 — Automated Public Conflict & Gap-Resolution Pass (`gemini-decision-2` + Turn-2 `system_input`)
  let gapResolutionSummary: Stage1GapResolutionTelemetry | undefined;
  if (contract.useGoogleSearch && input.autoResolveGaps !== false) {
    try {
      const gapPass = await executeStage1PublicGapPass({
        workspacePath,
        stage1Dir,
        topic: input.topic,
        baseMarkdown: finalCleanedText,
        stage1Doc,
        model: usedModel,
        systemInstruction: input.systemInstruction,
        previousInteractionId: stage1Response.id,
        workspaceContext,
        bundleContext,
        onCspBlockedPdf: recordCspBlockedPdf,
        onDeadLink: recordDeadLink,
      });
      if (gapPass.summary) {
        gapResolutionSummary = gapPass.summary;
        aggUsage.inputTokens += gapPass.usage.inputTokens;
        aggUsage.thoughtsTokens += gapPass.usage.thoughtsTokens;
        aggUsage.outputTokens += gapPass.usage.outputTokens;
        aggUsage.totalTokens += gapPass.usage.totalTokens;
        for (const q of gapPass.searchQueries) {
          allSearchQueries.push(q);
        }
        for (const th of gapPass.thoughts) {
          allThoughts.push(th);
        }
        if (gapPass.summary.resolvedGapIds.length > 0) {
          finalCleanedText = gapPass.markdown;
          stage1Doc = parseOkfDocument(finalCleanedText);
        }
      }
    } catch {
      // Non-fatal: remaining open-gap / select-value items stay available for Intermission adjudication
    }
  }

  fs.writeFileSync(researchFileTarget, finalCleanedText, 'utf-8');

  const stage1SampleText = `${stage1Doc.frontmatter.title || input.topic}\n${stage1Doc.body}`;
  const inferredStage1Bcp47 = inferBcp47LanguageCode(stage1SampleText);
  const explicitLayerBcp47 = extractCompatibleExplicitBcp47(
    `${globalIdentity || ''}\n${workspaceContext || ''}\n${contract.template || ''}`,
    inferredStage1Bcp47,
    stage1SampleText
  );
  const localeRes = await ensureWorkspaceLocaleConfig(workspacePath, stage1SampleText, {
    ...(explicitLayerBcp47 ? { forceBcp47: explicitLayerBcp47 } : {}),
    workspaceIdentityText: [globalIdentity, workspaceContext].filter(Boolean).join('\n\n'),
  });
  const syncedBundle = syncRunToBundle(workspacePath, input.runId);

  const durationMs = Date.now() - startTimeMs;
  const usage = aggUsage;

  // Checkpoint 2 — Post-Stage-1 Decision Provenance & Currency Audit (`0` output tokens, batched across all sources including Turn-2 gap additions)
  let decisionAuditSummary:
    | { flaggedSupersededIds: string[]; decisionTokens: number; provider: string }
    | undefined;
  const allStage1Sources = Array.isArray(stage1Doc.frontmatter.sources)
    ? stage1Doc.frontmatter.sources
    : [];
  if (
    allStage1Sources.length > 0 &&
    (activeStack.decisionProvider === 'google' ||
      activeStack.decisionProvider === 'jev' ||
      activeStack.decisionProvider === 'openai')
  ) {
    try {
      const PROVENANCE_AUDIT_BATCH_SIZE = 25;
      const flaggedSupersededIds: string[] = [];
      let totalProvDecisionTokens = 0;
      let resolvedProvProvider: string = activeStack.decisionProvider;

      for (
        let batchStart = 0;
        batchStart < allStage1Sources.length;
        batchStart += PROVENANCE_AUDIT_BATCH_SIZE
      ) {
        const batchSources = allStage1Sources.slice(
          batchStart,
          batchStart + PROVENANCE_AUDIT_BATCH_SIZE
        );
        const provQuestions: Record<string, DecisionQuestionSpec> = {};
        for (let i = 0; i < batchSources.length; i++) {
          const src = batchSources[i];
          const globalIdx = batchStart + i;
          const sid = String(src.id || `src_${globalIdx}`);
          provQuestions[`superseded_${globalIdx}`] = {
            type: 'noul',
            instructions: `Is source [${sid}] ("${src.title || src.resource}", url: ${src.resource}${src.last_modified ? `, last_modified: ${src.last_modified}` : ''}) an outdated/superseded archive snapshot or repealed draft being cited where a current active authority is expected?`,
            trueDescription: 'Repealed, archived, or superseded historical snapshot.',
            falseDescription: 'Current active primary/secondary source or accurately dated historical record.',
          };
          provQuestions[`tier_${globalIdx}`] = {
            type: 'score',
            instructions: `Rate the epistemic authority tier of source [${sid}] ("${src.title || src.resource}", url: ${src.resource}).`,
            criteria: [
              'unverified_forum_or_blog',
              'secondary_directory_or_media',
              'official_agency_guidance',
              'primary_statute_standard_or_registry',
            ],
          };
        }
        const provBatch = await evaluateDecisions({
          workspaceRoot: workspacePath,
          stageDir: stage1Dir,
          checkpoint: '01_research_provenance_audit',
          allowGenerativeFallback: false,
          input: `Topic: ${input.topic}\n\nSources:\n${JSON.stringify(batchSources, null, 2)}\n\nBody Excerpt:\n${stage1Doc.body.slice(0, 8000)}`,
          questions: provQuestions,
        });
        resolvedProvProvider = provBatch.provider;
        totalProvDecisionTokens += provBatch.usage.totalTokens;
        for (let i = 0; i < batchSources.length; i++) {
          const globalIdx = batchStart + i;
          const prob = provBatch.answers[`superseded_${globalIdx}`]?.noul ?? 0;
          if (prob >= 0.8) {
            const fid = String(batchSources[i].id || `src_${globalIdx}`);
            if (!flaggedSupersededIds.includes(fid)) {
              flaggedSupersededIds.push(fid);
            }
          }
        }
      }
      decisionAuditSummary = {
        flaggedSupersededIds,
        decisionTokens: totalProvDecisionTokens,
        provider: resolvedProvProvider,
      };
    } catch {
      // Non-fatal: deterministic provenance checks in `src/okf/provenance.ts` remain active
    }
  }

  // Persist Gemini 4 reasoning chain & search queries to stages/01_research/output/thinking_trace.md
  writeStageThinkingTrace(stage1Dir, {
    stage: '01_research',
    model: usedModel,
    thinkingLevel: usedThinkingLevel,
    routedTier: routeRes.tier,
    routedBy: routeRes.routedBy,
    durationMs,
    usage,
    thoughts: allThoughts,
    searchQueries: allSearchQueries,
  });

  const activeFinalSourceIds = new Set(
    (Array.isArray(stage1Doc.frontmatter.sources) ? stage1Doc.frontmatter.sources : [])
      .map((s) => String(s?.id || '').trim())
      .filter(Boolean)
  );
  const cspBlockedSourceIds = cspBlockedPdfSources
    .map((s) => s.id)
    .filter((id) => activeFinalSourceIds.has(id));
  const deadSourceIds = Array.from(
    new Set([
      ...deadLinkSources.map((s) => s.id).filter((id) => activeFinalSourceIds.has(id)),
      ...(Array.isArray(stage1Doc.frontmatter.sources) ? stage1Doc.frontmatter.sources : [])
        .filter((s) => s?.['x-okstudio-http-status'] === 404 || s?.['x-okstudio-http-status'] === 410)
        .map((s) => String(s?.id || '').trim())
        .filter(Boolean),
    ])
  );
  const finalSourcesCount = Array.isArray(stage1Doc.frontmatter.sources)
    ? stage1Doc.frontmatter.sources.length
    : 0;
  console.log(
    `[Stage 1 Telemetry]: model=${usedModel}, input=${usage.inputTokens}, thoughts=${usage.thoughtsTokens}, output=${usage.outputTokens}, total=${usage.totalTokens} tokens (${(durationMs / 1000).toFixed(1)}s)`
  );
  console.log(
    `[Stage 1 Provenance Summary]: sources=${finalSourcesCount}, deadSourceIds=[${deadSourceIds.join(', ')}], cspBlockedPdfIds=[${cspBlockedSourceIds.join(', ')}], decisionFlaggedSupersededIds=[${(decisionAuditSummary?.flaggedSupersededIds || []).join(', ')}]`
  );
  console.log(`Stage 1 complete. Output written to: ${researchFileTarget}`);
  if (syncedBundle) {
    console.log(
      `[OKF Bundle Sync]: Synced concept '${syncedBundle.conceptId}' -> ${syncedBundle.bundleFilePath}`
    );
  }

  const metaPath = path.join(runDir, 'meta.json');
  try {
    const meta: Record<string, any> = fs.existsSync(metaPath)
      ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
      : {
          runId: input.runId,
          topic: input.topic,
          model: usedModel,
          researchThinkingLevel: usedThinkingLevel,
          createdAt: new Date().toISOString(),
          status: 'stage1_completed',
        };
    meta.model = usedModel;
    if (stage1Response.id) {
      meta.stage1InteractionId = stage1Response.id;
    }
    if (
      !meta.status ||
      meta.status === 'running' ||
      meta.status === 'stage1_running' ||
      meta.status === 'stage1_dry_run'
    ) {
      meta.status = 'stage1_completed';
    }
    const trustTier = getOkfTrustTier(stage1Doc.frontmatter);
    const stale = isOkfStale(stage1Doc.frontmatter);
    const sourcesCount = Array.isArray(stage1Doc.frontmatter.sources)
      ? stage1Doc.frontmatter.sources.length
      : 0;
    meta.stage1Telemetry = {
      model: usedModel,
      computeTier: routeRes.tier,
      routedBy: routeRes.routedBy,
      ...(routeRes.usage.totalTokens > 0 ? { routerTokens: routeRes.usage.totalTokens } : {}),
      ...(gapResolutionSummary ? { gapResolution: gapResolutionSummary } : {}),
      ...(decisionAuditSummary ? { decisionAudit: decisionAuditSummary } : {}),
      thinkingLevel: usedThinkingLevel,
      thoughtSteps: allThoughts.length,
      searchQueries: allSearchQueries,
      inputTokens: usage.inputTokens,
      thoughtsTokens: usage.thoughtsTokens,
      outputTokens: usage.outputTokens,
      totalTokens: usage.totalTokens,
      durationMs,
      trust_tier: trustTier,
      is_stale: stale,
      sourcesCount,
      cspBlockedSourceIds,
      ...(deadSourceIds.length > 0 ? { deadSourceIds } : {}),
      ...(localeRes.tokensUsed > 0
        ? {
            localeSynthesisTokens: localeRes.tokensUsed,
            localeBcp47: localeRes.locale.bcp47,
          }
        : {}),
    };
    meta.okf = {
      type: stage1Doc.frontmatter.type || 'Research Concept',
      title: stage1Doc.frontmatter.title || input.topic,
      status: stage1Doc.frontmatter.status || 'draft',
      trust_tier: trustTier,
      is_stale: stale,
      stale_after: stage1Doc.frontmatter.stale_after,
      generated: stage1Doc.frontmatter.generated,
      verified: normalizeVerified(stage1Doc.frontmatter),
      sourcesCount,
      bundleConceptId: syncedBundle?.conceptId,
    };
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
  } catch {
    // Ignore metadata update errors
  }

  try {
    const bundleDir = path.join(workspacePath, 'bundle');
    if (fs.existsSync(bundleDir)) {
      const vizRes = generateBundleVisualization(bundleDir);
      console.log(`[OKF Graph Viz]: ${vizRes.outputPath}`);
    }
    if (!process.argv.includes('--test')) {
      await hydrateWorkspacePdfPreviews(workspacePath, input.runId);
    }
    const a2uiRes = generateA2uiSurface(input.runId, { workspaceRoot: workspacePath });
    console.log(
      `[Stage 1 Intermission A2UI Review]: ${a2uiRes.htmlOutputPath}${a2uiRes.bundleHtmlPath ? ` (bundle mirror: ${a2uiRes.bundleHtmlPath})` : ''}`
    );
  } catch (err: any) {
    console.warn(`[Stage 1 A2UI Review Warning]: ${err?.message || String(err)}`);
  }

  return {
    success: true,
    runId: input.runId,
    outputPath: researchFileTarget,
    bundleConceptId: syncedBundle?.conceptId,
    model: usedModel,
    ...(stage1Response.id ? { interactionId: stage1Response.id } : {}),
  };
}

export interface Stage1GapResolutionTelemetry {
  candidateGaps: number;
  solvableGaps: number;
  resolvedGapIds: string[];
  addedSourcesCount: number;
  decisionTokens: number;
  searchTokens: number;
}

function matchesRequestedGapItemKey(item: OkfAdjudicationItem, rawFilter: string): boolean {
  const f = String(rawFilter || '').trim().toLowerCase();
  if (!f) return false;
  if (item.id.toLowerCase() === f) return true;
  if (item.number !== undefined) {
    const n = String(item.number);
    if (f === n || f === `item-${n}`) return true;
    if (f.startsWith(`item-${n}-`) && item.id.toLowerCase().startsWith(f)) return true;
  }
  return item.id.toLowerCase().includes(f) || item.title.toLowerCase().includes(f);
}

function formatAdjudicationCandidateContext(
  item: OkfAdjudicationItem,
  sourceById: Map<string, OKFSource>
): string {
  if (item.kind === 'select-value' && Array.isArray(item.options) && item.options.length >= 2) {
    const optsSummary = item.options
      .map((opt, idx) => {
        const sids = Array.isArray(opt.sourceIds) ? opt.sourceIds.filter(Boolean) : [];
        const srcText =
          sids.length > 0
            ? ` [sources: ${sids
                .map((sid) => {
                  const s = sourceById.get(sid);
                  return s?.title ? `${sid} ("${s.title}")` : sid;
                })
                .join(', ')}]`
            : '';
        return `Option ${idx + 1}: "${opt.value}"${srcText}`;
      })
      .join(' vs. ');
    return `Conflicting public values discovered in Stage 1: ${optsSummary}.${item.summary ? ` Clarification needed: ${item.summary}` : ''}`;
  }
  return item.summary || item.title;
}

export function selectStage1GapCandidates(
  doc: OKFDocument,
  options?: { itemIds?: string[]; includeResolved?: boolean; maxItems?: number }
): OkfAdjudicationItem[] {
  const requestedIds = Array.isArray(options?.itemIds)
    ? options!.itemIds.map((s) => String(s || '').trim()).filter(Boolean)
    : [];
  const allItems = extractIntermissionAdjudications(doc).filter(
    (it) => it.kind === 'open-gap' || it.kind === 'select-value'
  );
  const filtered =
    requestedIds.length > 0
      ? allItems.filter((it) => requestedIds.some((req) => matchesRequestedGapItemKey(it, req)))
      : allItems.filter((it) => (options?.includeResolved ? true : it.status !== 'resolved'));
  return filtered.slice(0, options?.maxItems ?? 12);
}

async function executeStage1PublicGapPass(options: {
  workspacePath: string;
  stage1Dir: string;
  topic: string;
  baseMarkdown: string;
  stage1Doc: OKFDocument;
  model: string;
  systemInstruction?: string;
  previousInteractionId?: string;
  workspaceContext?: string;
  bundleContext?: string;
  itemIds?: string[];
  includeResolved?: boolean;
  hint?: string;
  forceAllCandidates?: boolean;
  onCspBlockedPdf?: (info: { id: string; resource: string; title?: string }) => void;
  onDeadLink?: (info: { id: string; resource: string; httpStatus: number; title?: string }) => void;
}): Promise<{
  markdown: string;
  summary?: Stage1GapResolutionTelemetry;
  usage: { inputTokens: number; thoughtsTokens: number; outputTokens: number; totalTokens: number };
  searchQueries: string[];
  thoughts: string[];
}> {
  const zeroUsage = { inputTokens: 0, thoughtsTokens: 0, outputTokens: 0, totalTokens: 0 };
  const candidateItems = selectStage1GapCandidates(options.stage1Doc, {
    itemIds: options.itemIds,
    includeResolved: options.includeResolved,
  });

  const activeStack = resolveOksModelStack({ workspaceRoot: options.workspacePath });
  const hasExplicitFilter =
    Boolean(options.forceAllCandidates) ||
    (Array.isArray(options.itemIds) && options.itemIds.length > 0);
  const canUseDecisionGate =
    activeStack.decisionProvider === 'google' || activeStack.decisionProvider === 'openai';

  if (!hasExplicitFilter && !canUseDecisionGate) {
    return {
      markdown: options.baseMarkdown,
      usage: zeroUsage,
      searchQueries: [],
      thoughts: [],
    };
  }

  const sourceById = new Map<string, OKFSource>();
  for (const s of Array.isArray(options.stage1Doc.frontmatter?.sources)
    ? options.stage1Doc.frontmatter.sources
    : []) {
    if (s?.id) sourceById.set(String(s.id), s);
  }

  let solvableItems: OkfAdjudicationItem[] = [];
  let decisionTokens = 0;
  let traversedRecords: TraversedChildRecord[] = [];
  let unrenderedSpaTargets: UnrenderedSpaChildTarget[] = [];

  if (!hasExplicitFilter && sourceById.size > 0) {
    try {
      const traversal = await traverseVerifiedSourceGraph({
        workspaceRoot: options.workspacePath,
        stage1Dir: options.stage1Dir,
        topic: options.topic,
        sources: Array.from(sourceById.values()),
        openGapSummaries: candidateItems.map(
          (g) => `${g.title}: ${formatAdjudicationCandidateContext(g, sourceById)}`
        ),
        mode: 'facts',
      });
      decisionTokens += traversal.decisionTokens;
      traversedRecords = traversal.traversedRecords;
      unrenderedSpaTargets = traversal.unrenderedSpaTargets;
      if (traversedRecords.length > 0) {
        console.log(
          `[Stage 1 Source Traversal]: Extracted ${traversedRecords.length} verified 1-hop child record(s) from ${traversal.parentsInspected} parent source(s) (${traversal.candidateChildLinksFound} child links discovered).`
        );
      }
    } catch {
      // Non-fatal top-down traversal pass
    }
  }

  if (candidateItems.length === 0 && traversedRecords.length === 0) {
    return {
      markdown: options.baseMarkdown,
      usage: zeroUsage,
      searchQueries: [],
      thoughts: [],
    };
  }

  if (candidateItems.length > 0 && canUseDecisionGate && !options.forceAllCandidates) {
    try {
      const gapQuestions: Record<string, DecisionQuestionSpec> = {};
      const questionKeyByCandidateIdx: string[] = [];
      let conflictIdx = 0;
      let openGapIdx = 0;
      for (let i = 0; i < candidateItems.length; i++) {
        const g = candidateItems[i];
        const detail = formatAdjudicationCandidateContext(g, sourceById);
        const qKey =
          g.kind === 'select-value' ? `conflict_${conflictIdx++}` : `solvable_${openGapIdx++}`;
        questionKeyByCandidateIdx.push(qKey);
        gapQuestions[qKey] =
          g.kind === 'select-value'
            ? {
                type: 'noul',
                instructions: `Source Discrepancy [${g.id}] ("${g.title}"): ${detail}\nCould targeted Google Search across official registries, national directories, municipal/institutional regulations or bylaws, council/board records, or dated public publications determine which conflicting value is currently authoritative (or clarify the effective transition date or distinct role of each value)?`,
                trueDescription:
                  'Conflicting public values (such as operating hours, phone numbers, capacities, dates, thresholds, or statutory figures) where official registries, directories, bylaws, or dated public documents can tie-break or clarify the discrepancy.',
                falseDescription:
                  'Purely private internal dispute with zero presence on any public registry, directory, or official domain.',
              }
            : {
                type: 'noul',
                instructions: `Open item [${g.id}] ("${g.title}"): ${detail}\nCould part or all of this open item (such as official classification codes, standards numbers, named municipal/organizational digital platforms, quality or incident-reporting software, governance committee structure, national registry statistics, or public utility/regulatory status) be verified via targeted Google Search on official public domains, rather than being 100% restricted internal floor plans, physical room/shelf storage, or unindexed internal inspection logs?`,
                trueDescription:
                  'Contains standards, classification codes, institutional, municipal, software-platform, governance, or public-registry facts discoverable on official public web pages.',
                falseDescription:
                  'Strictly private internal floor plan, physical cupboard/room storage, unindexed local inspection/radon log, or internal shift assignment.',
              };
      }
      const gapBatch = await evaluateDecisions({
        workspaceRoot: options.workspacePath,
        stageDir: options.stage1Dir,
        checkpoint: '01_research_gap_solvability',
        allowGenerativeFallback: false,
        input: `Topic: ${options.topic}\n\nCandidate Discrepancies & Open Items:\n${candidateItems
          .map(
            (g, idx) =>
              `${idx + 1}. [${g.id}] (${g.kind}) ${g.title}: ${formatAdjudicationCandidateContext(g, sourceById)}`
          )
          .join('\n')}`,
        questions: gapQuestions,
      });
      decisionTokens = gapBatch.usage.totalTokens;
      solvableItems = candidateItems.filter(
        (_, idx) =>
          hasExplicitFilter ||
          (gapBatch.answers[questionKeyByCandidateIdx[idx]]?.noul ?? 0) >= 0.5
      );
    } catch {
      if (hasExplicitFilter) {
        solvableItems = [...candidateItems];
      }
    }
  } else if (candidateItems.length > 0) {
    solvableItems = [...candidateItems];
  }

  if (solvableItems.length === 0 && traversedRecords.length === 0) {
    return {
      markdown: options.baseMarkdown,
      summary: {
        candidateGaps: candidateItems.length,
        solvableGaps: 0,
        resolvedGapIds: [],
        addedSourcesCount: 0,
        decisionTokens,
        searchTokens: 0,
      },
      usage: zeroUsage,
      searchQueries: [],
      thoughts: [],
    };
  }

  const conflictCount = solvableItems.filter((it) => it.kind === 'select-value').length;
  const openGapCount = solvableItems.length - conflictCount;
  console.log(
    `[Stage 1 Gap & Traversal Pass]: ${solvableItems.length}/${candidateItems.length} gap item(s) (${conflictCount} conflict(s), ${openGapCount} open gap(s)) + ${traversedRecords.length} traversed 1-hop child record(s) -> synthesizing...`
  );

  const gapSystemDirective = [
    'POST-DISCOVERY PUBLIC CONFLICT, GAP-RESOLUTION & 1-HOP SOURCE DEEPENING DIRECTIVE:',
    'Using the exact entities, identifiers, conflicting candidate values, and pre-fetched 1-hop child records discovered from Stage 1 primary sources, execute targeted synthesis (and targeted Google searches on official institutional, municipal, agency, directory, or registry domains when needed) to:',
    '(1) tie-break or explain `[CONFLICTING VALUES]` discrepancies (checking official national directories, statutory/municipal regulations or bylaws, council/board amendments with effective transition dates, or distinct switchboard vs. unit/manager contact roles),',
    '(2) verify ONLY the publicly discoverable facts among `[OPEN GAP]` items (such as official classification codes, standards numbers, named municipal digital platforms, quality/incident software, governance committees, or national registry metrics), and',
    '(3) distill up to 3 high-value technical, statutory, or empirical findings from any `VERIFIED 1-HOP PRIMARY CHILD RECORDS` provided below that materially deepen the top-level research.',
    'Cite ONLY official primary statutory, registry, agency, or institutional/municipal domains (and the exact pre-verified `[^child-source-id]` IDs for 1-hop child records)—never cite third-party job-board aggregators, commercial business-directory scrapers, or social media mirrors.',
    'Never guess or fabricate internal on-site details that do not appear in retrieved public pages.',
    'Output ONLY a compact OKF v0.3 mini-document (YAML frontmatter `---` with `type: Reference`, `title`, `status: draft`, and `sources:` containing exact retrieved URLs, followed by Markdown bullets in the exact same language as Stage 1, and matching `[^source-id]: Source Title` definitions at the bottom).',
    'For `[CONFLICTING VALUES]` items, format each verified bullet as: `- [GAP:<exact-item-id>] [SELECT:<exact winning option string if one candidate is the single current authoritative primary value, or NONE if both values hold distinct valid roles>] **<Item Title>:** <concise verified finding stating the authoritative value, any effective transition date or role distinction, citing [^source-id]>`.',
    'For `[OPEN GAP]` items, format each verified bullet as: `- [GAP:<exact-item-id>] **<Item Title>:** <concise verified public finding citing [^source-id]>` (if an open item also contains a strictly local on-site sub-question not on public pages, note briefly that the local sub-question remains for on-site verification).',
    'For `VERIFIED 1-HOP PRIMARY CHILD RECORDS` findings (not already covered by a `[GAP:...]` bullet), format up to 3 bullets as: `- [DEEP:<child-source-id>] **<Concise Finding Title>:** <specific grounded finding from the child record citing [^<child-source-id>]>`.',
    'Omit any item where targeted search or child traversal yields no authoritative public evidence.',
  ].join(' ');

  const canChainTurn2 = Boolean(
    options.previousInteractionId && supportsMidConversationSystemInput(options.model)
  );
  const existingSourcesDigest = Array.from(sourceById.values())
    .slice(0, 40)
    .map((s) => `- [^${s.id}]: ${s.title || s.resource} (${s.resource})`)
    .join('\n');
  const standaloneContextBlocks = canChainTurn2
    ? []
    : [
        gapSystemDirective,
        '',
        `Topic: ${options.topic}`,
        ...(options.workspaceContext
          ? ['', `Workspace Context:\n${options.workspaceContext.slice(0, 2500)}`]
          : []),
        ...(options.bundleContext
          ? ['', `Bundle References:\n${options.bundleContext.slice(0, 4000)}`]
          : []),
        ...(options.stage1Doc.body
          ? ['', `Stage 1 Research Excerpt:\n${options.stage1Doc.body.slice(0, 5000)}`]
          : []),
        ...(existingSourcesDigest
          ? ['', `Already Retrieved Stage 1 Sources:\n${existingSourcesDigest}`]
          : []),
        '',
      ];

  const traversedContextBlocks =
    traversedRecords.length > 0
      ? [
          'VERIFIED 1-HOP PRIMARY CHILD RECORDS (Pre-Fetched HTTP 200 — Cite directly via [^<id>] and include in YAML `sources:`):',
          ...traversedRecords.map(
            (r) =>
              `### Child Source [^${r.source.id}] — ${r.source.title}\n- URL: ${r.source.resource}\n- Mime: ${r.source.mime_type}\n- Excerpt:\n${r.excerpt.slice(0, 1800)}`
          ),
          '',
        ]
      : [];
  const spaCueBlocks =
    unrenderedSpaTargets.length > 0
      ? [
          'CLIENT-RENDERED CHILD RECORD CUES (Unrendered JS pages linked from primary sources; search official public archives for these identifiers if relevant to open gaps):',
          ...unrenderedSpaTargets
            .slice(0, 5)
            .map((t) => `- ${t.contextLabel}: ${t.url}`),
          '',
        ]
      : [];

  const gapPrompt = [
    ...standaloneContextBlocks,
    ...(options.hint ? [`Additional Investigation Context / Hint: ${options.hint.trim()}`, ''] : []),
    ...traversedContextBlocks,
    ...spaCueBlocks,
    ...(solvableItems.length > 0
      ? [
          'Resolve publicly verifiable source conflicts and open items below (preserve the exact document language from Stage 1):',
          ...solvableItems.map((g) => {
            const tag = g.kind === 'select-value' ? '[CONFLICTING VALUES]' : '[OPEN GAP]';
            return `- Item ID \`${g.id}\` ${tag} ("${g.title}"): ${formatAdjudicationCandidateContext(g, sourceById)}`;
          }),
        ]
      : [
          'Distill up to 3 high-value grounded `[DEEP:<child-source-id>]` findings from the VERIFIED 1-HOP PRIMARY CHILD RECORDS above (preserve the exact document language from Stage 1):',
        ]),
  ].join('\n');

  const gapTurnRes = await executeWithRetryAndFallback(
    {
      model: options.model,
      systemInstruction: options.systemInstruction,
      ...(canChainTurn2
        ? {
            previousInteractionId: options.previousInteractionId,
            systemInput: { text: gapSystemDirective },
          }
        : {}),
      store: false,
      promptText: gapPrompt,
      thinkingLevel: 'MEDIUM',
      maxOutputTokens: 24576,
      includeThoughts: true,
      useGoogleSearch: true,
      outputFormat: 'text',
      onSearchQuery: (queries) => {
        console.log(`[Stage 1 Gap Search]: ${queries.join(' | ')}`);
      },
    },
    1,
    'LOW'
  );

  let updatedMarkdown = options.baseMarkdown;
  let resolvedGapIds: string[] = [];
  let addedSourcesCount = 0;

  if (gapTurnRes.result.text && gapTurnRes.result.text.trim().length > 0) {
    const cleanedAddendum = await cleanGroundingLinks(
      gapTurnRes.result.text,
      gapTurnRes.result.steps,
      {
        topic: options.topic,
        model: gapTurnRes.usedModel,
        workspaceRoot: options.workspacePath,
        onCspBlockedPdf: options.onCspBlockedPdf,
        onDeadLink: options.onDeadLink,
      }
    );
    const mergedGap = mergeStage1PublicGapAddendum(
      options.baseMarkdown,
      cleanedAddendum,
      solvableItems,
      gapTurnRes.usedModel,
      undefined,
      traversedRecords.map((r) => r.source)
    );
    if (mergedGap.resolvedGapIds.length > 0 || mergedGap.deepFindingsCount > 0) {
      updatedMarkdown = mergedGap.markdown;
      resolvedGapIds = mergedGap.resolvedGapIds;
      addedSourcesCount = mergedGap.addedSourcesCount;
      console.log(
        `[Stage 1 Gap & Traversal Pass]: Auto-resolved ${resolvedGapIds.length} gap item(s) and added ${mergedGap.deepFindingsCount} 1-hop child finding(s) (+${addedSourcesCount} child source(s)).`
      );
    }
  }

  return {
    markdown: updatedMarkdown,
    summary: {
      candidateGaps: candidateItems.length,
      solvableGaps: solvableItems.length,
      resolvedGapIds,
      addedSourcesCount,
      decisionTokens,
      searchTokens: gapTurnRes.result.usage.totalTokens,
    },
    usage: gapTurnRes.result.usage,
    searchQueries: gapTurnRes.result.searchQueries,
    thoughts: gapTurnRes.result.thoughts.map((t) => `[Gap Resolver] ${t}`),
  };
}

export interface ResolveStage1PublicGapsInput {
  workspaceRoot?: string;
  runId?: string;
  itemIds?: string[];
  hint?: string;
  includeResolved?: boolean;
  forceAllCandidates?: boolean;
  model?: string;
  artifactDir?: string;
  openBrowser?: boolean;
  dryRun?: boolean;
}

/**
 * Re-runs targeted public conflict tie-breaking (`select-value`) and gap verification (`open-gap`)
 * on an existing Stage 1 run (`research_summary.md`) using the concrete entity IDs, conflicting values,
 * and `workspace/bundle/references/` context already accumulated on disk—without re-running Stage 1.
 */
export async function resolveStage1PublicGapsFlow(
  input: ResolveStage1PublicGapsInput
): Promise<{
  success: boolean;
  runId: string;
  outputPath: string;
  candidateCount: number;
  candidateIds: string[];
  resolvedGapIds: string[];
  addedSourcesCount: number;
  totalTokens: number;
  bundleConceptId?: string;
  a2uiHtmlPath?: string;
  artifactHtmlPath?: string;
  dryRun?: boolean;
}> {
  const workspacePath = path.resolve(input.workspaceRoot || './workspace');
  const runsRoot = path.join(workspacePath, 'runs');
  const requested = String(input.runId || '').trim();
  let resolvedRunId = requested;

  if (requested) {
    const exactResearch = path.join(
      runsRoot,
      requested,
      'stages/01_research/output/research_summary.md'
    );
    if (!fs.existsSync(exactResearch) && fs.existsSync(runsRoot)) {
      const match = fs
        .readdirSync(runsRoot, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== '_dry_run')
        .map((d) => d.name)
        .find(
          (name) =>
            (name.endsWith(`-${requested}`) || name.includes(requested)) &&
            fs.existsSync(
              path.join(runsRoot, name, 'stages/01_research/output/research_summary.md')
            )
        );
      if (match) resolvedRunId = match;
    }
  } else if (fs.existsSync(runsRoot)) {
    const candidates = fs
      .readdirSync(runsRoot, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== '_dry_run')
      .map((d) => {
        const resFile = path.join(
          runsRoot,
          d.name,
          'stages/01_research/output/research_summary.md'
        );
        if (!fs.existsSync(resFile)) return null;
        return { name: d.name, mtimeMs: fs.statSync(resFile).mtimeMs };
      })
      .filter((x): x is { name: string; mtimeMs: number } => x !== null)
      .sort((a, b) => b.mtimeMs - a.mtimeMs);
    if (candidates.length > 0) {
      resolvedRunId = candidates[0].name;
    }
  }

  if (!resolvedRunId) {
    throw new Error(`No completed Stage 1 run found under ${runsRoot}`);
  }

  const runDir = path.join(runsRoot, resolvedRunId);
  const stage1Dir = path.join(runDir, 'stages/01_research');
  const researchFileTarget = path.join(stage1Dir, 'output/research_summary.md');
  if (!fs.existsSync(researchFileTarget)) {
    throw new Error(`Stage 1 research_summary.md not found at ${researchFileTarget}`);
  }

  const baseMarkdown = fs.readFileSync(researchFileTarget, 'utf-8');
  const stage1Doc = parseOkfDocument(baseMarkdown);
  const metaPath = path.join(runDir, 'meta.json');
  const meta: Record<string, any> = fs.existsSync(metaPath)
    ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
    : { runId: resolvedRunId };
  const topic = String(meta.topic || stage1Doc.frontmatter?.title || resolvedRunId);
  const activeStack = resolveOksModelStack({ workspaceRoot: workspacePath });
  const resolvedModel = normalizeGemini4ModelId(
    input.model || meta.stage1Telemetry?.model || meta.model || activeStack.standardModel
  );

  const candidates = selectStage1GapCandidates(stage1Doc, {
    itemIds: input.itemIds,
    includeResolved: input.includeResolved,
  });

  if (input.dryRun) {
    console.log(
      `[DRY-RUN] Stage 1 Conflict & Gap Re-Run (${resolvedRunId}, model=${resolvedModel}): ${candidates.length} candidate item(s)`
    );
    for (const c of candidates) {
      const optsInfo =
        c.kind === 'select-value' && c.options?.length
          ? ` [options: ${c.options.map((o) => `"${o.value}"`).join(' vs. ')}]`
          : '';
      console.log(`  - [${c.id}] (${c.kind}, status=${c.status}) ${c.title}${optsInfo}`);
    }
    if (input.hint) {
      console.log(`  Hint: ${input.hint}`);
    }
    console.log(`[DRY-RUN] Network calls skipped. Zero tokens spent.`);
    return {
      success: true,
      runId: resolvedRunId,
      outputPath: researchFileTarget,
      candidateCount: candidates.length,
      candidateIds: candidates.map((c) => c.id),
      resolvedGapIds: [],
      addedSourcesCount: 0,
      totalTokens: 0,
      dryRun: true,
    };
  }

  getApiKey();
  const { workspaceContext, bundleContext } = await loadWorkspaceLayersWithDecisionRanking(
    workspacePath,
    topic,
    { stageDir: stage1Dir, dryRun: false }
  );

  const gapPass = await executeStage1PublicGapPass({
    workspacePath,
    stage1Dir,
    topic,
    baseMarkdown,
    stage1Doc,
    model: resolvedModel,
    workspaceContext,
    bundleContext,
    itemIds: input.itemIds,
    includeResolved: input.includeResolved,
    hint: input.hint,
    forceAllCandidates:
      input.forceAllCandidates ??
      Boolean((input.itemIds && input.itemIds.length > 0) || (input.hint && input.hint.trim())),
  });

  const resolvedGapIds = gapPass.summary?.resolvedGapIds || [];
  const addedSourcesCount = gapPass.summary?.addedSourcesCount || 0;
  const totalTokens =
    (gapPass.summary?.decisionTokens || 0) + (gapPass.summary?.searchTokens || 0);

  let syncedBundle: { conceptId: string; bundleFilePath: string } | null = null;
  let a2uiHtmlPath: string | undefined;
  let artifactHtmlPath: string | undefined;

  if (resolvedGapIds.length > 0) {
    fs.writeFileSync(researchFileTarget, gapPass.markdown, 'utf-8');
    syncedBundle = syncRunToBundle(workspacePath, resolvedRunId);
    const updatedDoc = parseOkfDocument(gapPass.markdown);
    const sourcesCount = Array.isArray(updatedDoc.frontmatter?.sources)
      ? updatedDoc.frontmatter.sources.length
      : 0;
    meta.stage1Telemetry = {
      ...(meta.stage1Telemetry || {}),
      inputTokens: (meta.stage1Telemetry?.inputTokens || 0) + gapPass.usage.inputTokens,
      thoughtsTokens: (meta.stage1Telemetry?.thoughtsTokens || 0) + gapPass.usage.thoughtsTokens,
      outputTokens: (meta.stage1Telemetry?.outputTokens || 0) + gapPass.usage.outputTokens,
      totalTokens: (meta.stage1Telemetry?.totalTokens || 0) + gapPass.usage.totalTokens,
      searchQueries: [
        ...(Array.isArray(meta.stage1Telemetry?.searchQueries)
          ? meta.stage1Telemetry.searchQueries
          : []),
        ...gapPass.searchQueries,
      ],
      sourcesCount,
      gapResolution: gapPass.summary,
    };
    if (meta.okf) {
      meta.okf.sourcesCount = sourcesCount;
    }
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');

    const bundleDir = path.join(workspacePath, 'bundle');
    if (fs.existsSync(bundleDir)) {
      generateBundleVisualization(bundleDir);
    }
    if (input.artifactDir) {
      process.env.AGY_ARTIFACT_DIR = input.artifactDir;
    }
    if (!process.argv.includes('--test')) {
      await hydrateWorkspacePdfPreviews(workspacePath, resolvedRunId);
    }
    const a2uiRes = generateA2uiSurface(resolvedRunId, {
      workspaceRoot: workspacePath,
      openBrowser: input.openBrowser,
    });
    a2uiHtmlPath = a2uiRes.htmlOutputPath;
    artifactHtmlPath = a2uiRes.artifactHtmlPath;
  }

  return {
    success: true,
    runId: resolvedRunId,
    outputPath: researchFileTarget,
    candidateCount: candidates.length,
    candidateIds: candidates.map((c) => c.id),
    resolvedGapIds,
    addedSourcesCount,
    totalTokens,
    ...(syncedBundle?.conceptId ? { bundleConceptId: syncedBundle.conceptId } : {}),
    ...(a2uiHtmlPath ? { a2uiHtmlPath } : {}),
    ...(artifactHtmlPath ? { artifactHtmlPath } : {}),
  };
}

function normalizeVerifierActor(actor?: string): string {
  return normalizeOkfActor(actor, 'human');
}

export interface VerifyOkfOptions {
  workspaceRoot?: string;
  artifactDir?: string;
  by?: string;
  at?: string;
  rejectSourceIds?: string[];
  replaceSourceMap?: Record<string, string>;
  addSources?: CurateOkfSourcesOptions['addSources'];
  resolveMap?: Record<string, string>;
  deferIds?: string[];
  noteMap?: Record<string, string>;
}

/**
 * Stamps OKF v0.3 `verified: [{ by, at }]` onto a Stage 1 `research_summary.md` (by `<runId>`)
 * or a bundle concept `.md` file, optionally curating sources (`rejectSourceIds`, `replaceSourceMap`, `addSources`)
 * and adjudicating Intermission conflicts/gaps (`resolveMap`, `deferIds`, `noteMap`),
 * updates `meta.json`, syncs to `workspace/bundle/`, and refreshes `viz.html` & `a2ui.html`.
 * Per OKF v0.3 (`SPEC.md` §§5.2–5.4 & §7), `human:<id>` sign-off sets `trust_tier: human-reviewed` and
 * transitions `status: stable` (`meta.status: stage1_verified`), whereas non-`human:` actors
 * (`icm-co-architect/gemini-4`, `team:<id>`, `process:<id>`) record `trust_tier: machine-confirmed`
 * while preserving `status: draft` on Stage-1 drafts (`meta.status: stage1_completed`).
 */
export function verifyOkfConcept(
  runIdOrPath: string,
  options?: VerifyOkfOptions
): {
  filePath: string;
  runId?: string;
  bundleConceptId?: string;
  status: string;
  trust_tier: TrustTier;
  is_stale: boolean;
  verified: OKFActorEvent[];
  rejectedIds: string[];
  replacedMap: Record<string, string>;
  addedSources: OKFSource[];
  orphanClaimLines: string[];
  adjudications?: OkfAdjudicationItem[];
  vizOutputPath?: string;
  a2uiOutputPath?: string;
  artifactHtmlPath?: string;
  artifactVizPath?: string;
} {
  const workspacePath = path.resolve(options?.workspaceRoot || './workspace');
  const actor = normalizeVerifierActor(options?.by);

  const candidateRunDir = path.join(workspacePath, 'runs', runIdOrPath);
  const candidateRunResearch = path.join(
    candidateRunDir,
    'stages/01_research/output/research_summary.md'
  );

  let targetFilePath = '';
  let detectedRunId: string | undefined;

  if (fs.existsSync(candidateRunResearch)) {
    targetFilePath = candidateRunResearch;
    detectedRunId = runIdOrPath;
  } else if (fs.existsSync(path.resolve(runIdOrPath))) {
    targetFilePath = path.resolve(runIdOrPath);
  } else {
    const runsRoot = path.join(workspacePath, 'runs');
    if (fs.existsSync(runsRoot)) {
      const matchingRun = fs
        .readdirSync(runsRoot, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== '_dry_run')
        .map((d) => d.name)
        .find((name) => name.endsWith(`-${runIdOrPath}`) || name.includes(runIdOrPath));
      if (matchingRun) {
        const matchedResearch = path.join(
          runsRoot,
          matchingRun,
          'stages/01_research/output/research_summary.md'
        );
        if (fs.existsSync(matchedResearch)) {
          targetFilePath = matchedResearch;
          detectedRunId = matchingRun;
        }
      }
    }
    if (!targetFilePath) {
      const bundleCandidate = path.join(
        workspacePath,
        'bundle',
        runIdOrPath.endsWith('.md') ? runIdOrPath : `${runIdOrPath}.md`
      );
      if (fs.existsSync(bundleCandidate)) {
        targetFilePath = bundleCandidate;
      } else {
        throw new Error(
          `Could not find Stage 1 research artifact or OKF concept for "${runIdOrPath}".`
        );
      }
    }
  }

  let raw = fs.readFileSync(targetFilePath, 'utf-8');
  const initialGeneratedMs = parseOkfTimestampMs(parseOkfDocument(raw).frontmatter?.generated?.at);
  let resolvedAtIso = options?.at
    ? normalizeIsoTimestamp(options.at)
    : new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  if (!options?.at && initialGeneratedMs !== undefined) {
    const candidateMs = parseOkfTimestampMs(resolvedAtIso);
    if (candidateMs !== undefined && candidateMs < initialGeneratedMs) {
      resolvedAtIso = new Date(initialGeneratedMs).toISOString();
    }
  }

  const effectiveReplaceMap: Record<string, string> = {
    ...(options?.replaceSourceMap || {}),
  };
  const hasResolveEntries =
    Boolean(options?.resolveMap) && Object.keys(options?.resolveMap || {}).length > 0;
  const hasDeferEntries = Boolean(options?.deferIds && options.deferIds.length > 0);
  const hasNoteEntries =
    Boolean(options?.noteMap) && Object.keys(options?.noteMap || {}).length > 0;
  let adjudicatedItems: OkfAdjudicationItem[] | undefined;

  const hasAutoDeferredGaps =
    /^human:/i.test(actor) &&
    extractIntermissionAdjudications(parseOkfDocument(raw)).some(
      (it) => it.status === 'check-later' || it.status === 'resolved'
    );

  if (hasResolveEntries || hasDeferEntries || hasNoteEntries || hasAutoDeferredGaps) {
    const adjRes = applyIntermissionAdjudications(raw, {
      resolveMap: options?.resolveMap,
      deferIds: options?.deferIds,
      noteMap: options?.noteMap,
      actor,
      nowIso: resolvedAtIso,
    });
    raw = adjRes.markdown;
    adjudicatedItems = adjRes.items;
    for (const [oldId, newTarget] of Object.entries(adjRes.autoReplaceSources || {})) {
      const cleanOld = String(oldId || '')
        .trim()
        .replace(/^\[\^/, '')
        .replace(/\]$/, '')
        .trim();
      const cleanTarget = String(newTarget || '').trim();
      if (
        cleanOld &&
        cleanTarget &&
        !Object.prototype.hasOwnProperty.call(effectiveReplaceMap, cleanOld)
      ) {
        effectiveReplaceMap[cleanOld] = cleanTarget;
      }
    }
  }

  let rejectedIds: string[] = [];
  let replacedMap: Record<string, string> = {};
  let addedSources: OKFSource[] = [];
  let orphanClaimLines: string[] = [];
  const hasReplaceMap = Object.keys(effectiveReplaceMap).length > 0;

  if (
    (options?.rejectSourceIds && options.rejectSourceIds.length > 0) ||
    hasReplaceMap ||
    (options?.addSources && options.addSources.length > 0)
  ) {
    const curated = curateOkfSources(raw, {
      rejectSourceIds: options?.rejectSourceIds,
      replaceSourceMap: effectiveReplaceMap,
      addSources: options?.addSources,
    });
    raw = curated.markdown;
    rejectedIds = curated.rejectedIds;
    replacedMap = curated.replacedMap;
    addedSources = curated.addedSources;
    orphanClaimLines = curated.orphanClaimLines;
    if (options?.rejectSourceIds && options.rejectSourceIds.length > 0) {
      for (const reqId of options.rejectSourceIds) {
        const cleanId = String(reqId || '')
          .trim()
          .replace(/^\[\^/, '')
          .replace(/\]$/, '')
          .trim();
        if (cleanId && !rejectedIds.includes(cleanId)) {
          rejectedIds.push(cleanId);
        }
      }
    }
  }

  const doc = parseOkfDocument(raw);
  if (
    adjudicatedItems &&
    adjudicatedItems.length > 0 &&
    !Array.isArray(doc.frontmatter['x-okstudio-adjudications'])
  ) {
    doc.frontmatter['x-okstudio-adjudications'] = adjudicatedItems;
  }
  if (!doc.frontmatter.type) {
    doc.frontmatter.type = 'Research Concept';
  }
  if (
    typeof doc.frontmatter.stale_after === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(doc.frontmatter.stale_after.trim())
  ) {
    doc.frontmatter.stale_after = `${doc.frontmatter.stale_after.trim()}T00:00:00Z`;
  }
  if (
    doc.frontmatter.generated &&
    typeof doc.frontmatter.generated === 'object' &&
    typeof doc.frontmatter.generated.at === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(doc.frontmatter.generated.at.trim())
  ) {
    doc.frontmatter.generated = {
      ...doc.frontmatter.generated,
      at: `${doc.frontmatter.generated.at.trim()}T00:00:00Z`,
    };
  }

  const workspaceDefaultActor = normalizeOkfActor(
    loadWorkspaceLocale(workspacePath).ui.defaultVerifierActor,
    'human'
  );
  const defaultPlaceholders = new Set(['human:reviewer', workspaceDefaultActor]);
  const generatedMs = parseOkfTimestampMs(doc.frontmatter?.generated?.at);
  if (!options?.at && generatedMs !== undefined) {
    const candidateMs = parseOkfTimestampMs(resolvedAtIso);
    if (candidateMs !== undefined && candidateMs < generatedMs) {
      resolvedAtIso = new Date(generatedMs).toISOString();
    }
  }
  let existingVerified = normalizeVerified(doc.frontmatter);
  if (!defaultPlaceholders.has(actor)) {
    existingVerified = existingVerified.filter((v) => !defaultPlaceholders.has(v.by));
  }
  const existingActorIdx = existingVerified.findIndex((v) => v.by === actor);
  if (existingActorIdx >= 0) {
    existingVerified[existingActorIdx] = { by: actor, at: resolvedAtIso };
  } else {
    existingVerified.push({ by: actor, at: resolvedAtIso });
  }
  doc.frontmatter.verified = existingVerified;
  const trustTier = getOkfTrustTier(doc.frontmatter);
  if (trustTier === 'human-reviewed') {
    doc.frontmatter.status = 'stable';
  } else if (!doc.frontmatter.status) {
    doc.frontmatter.status = 'draft';
  }

  const serialized = serializeOkfDocument(doc);
  fs.writeFileSync(targetFilePath, serialized, 'utf-8');

  // Auto-deprecate any pre-synced `bundle/references/*.md` concept whose `sources[]` are all rejected
  const allRejectedSourceIds = new Set<string>();
  const recordRejectedSourceId = (rawId: unknown) => {
    const clean = String(rawId || '')
      .trim()
      .replace(/^\[\^/, '')
      .replace(/\]$/, '')
      .trim();
    if (clean) allRejectedSourceIds.add(clean);
  };
  for (const reqId of options?.rejectSourceIds || []) recordRejectedSourceId(reqId);
  for (const rejId of rejectedIds) recordRejectedSourceId(rejId);
  for (const [oldKey, newTarget] of Object.entries({ ...effectiveReplaceMap, ...replacedMap })) {
    const cleanOld = String(oldKey || '')
      .trim()
      .replace(/^\[\^/, '')
      .replace(/\]$/, '')
      .trim();
    const cleanNew = String(newTarget || '')
      .trim()
      .replace(/^\[\^/, '')
      .replace(/\]$/, '')
      .trim();
    if (cleanOld && cleanOld !== cleanNew) {
      allRejectedSourceIds.add(cleanOld);
    }
  }
  for (const adjItem of Array.isArray(doc.frontmatter['x-okstudio-adjudications'])
    ? doc.frontmatter['x-okstudio-adjudications']
    : []) {
    if (adjItem?.status === 'resolved' && typeof adjItem.selected === 'string') {
      const m = adjItem.selected.trim().match(/^replace:([^=\s]+)=(.+)$/i);
      if (m) {
        const cleanOld = m[1].trim().replace(/^\[\^/, '').replace(/\]$/, '').trim();
        const cleanNew = m[2].trim().replace(/^\[\^/, '').replace(/\]$/, '').trim();
        if (cleanOld && cleanOld !== cleanNew) {
          allRejectedSourceIds.add(cleanOld);
        }
      }
    }
  }

  const deprecatedReferenceRelIds: string[] = [];
  if (allRejectedSourceIds.size > 0) {
    const bundleRefsDir = path.join(workspacePath, 'bundle', 'references');
    if (fs.existsSync(bundleRefsDir) && fs.statSync(bundleRefsDir).isDirectory()) {
      const resolvedTarget = path.resolve(targetFilePath);
      const scanReferencesForDeprecation = (dir: string) => {
        const entries = fs
          .readdirSync(dir, { withFileTypes: true })
          .sort((a, b) => a.name.localeCompare(b.name));
        for (const entry of entries) {
          if (entry.name.startsWith('.')) continue;
          const refFull = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            scanReferencesForDeprecation(refFull);
          } else if (
            entry.isFile() &&
            entry.name.endsWith('.md') &&
            !RESERVED_OKF_FILENAMES.has(entry.name) &&
            path.resolve(refFull) !== resolvedTarget
          ) {
            try {
              const refDoc = parseOkfDocument(fs.readFileSync(refFull, 'utf-8'));
              if (!isOkfConceptDocument(refDoc)) continue;
              const refType = String(refDoc.frontmatter.type || 'Reference')
                .trim()
                .toLowerCase();
              const refStatus = String(refDoc.frontmatter.status || 'stable')
                .trim()
                .toLowerCase();
              const refSources = Array.isArray(refDoc.frontmatter.sources)
                ? refDoc.frontmatter.sources
                : [];
              if (
                refType === 'reference' &&
                refStatus !== 'deprecated' &&
                refSources.length > 0 &&
                refSources.every((s) => {
                  const sid = String(s?.id || '')
                    .trim()
                    .replace(/^\[\^/, '')
                    .replace(/\]$/, '')
                    .trim();
                  return Boolean(sid) && allRejectedSourceIds.has(sid);
                })
              ) {
                refDoc.frontmatter.status = 'deprecated';
                fs.writeFileSync(refFull, serializeOkfDocument(refDoc), 'utf-8');
                const relCid = path
                  .relative(path.join(workspacePath, 'bundle'), refFull)
                  .replace(/\\/g, '/')
                  .replace(/\.md$/i, '');
                deprecatedReferenceRelIds.push(relCid);
              }
            } catch {
              // Ignore unreadable reference files
            }
          }
        }
      };
      scanReferencesForDeprecation(bundleRefsDir);
    }
  }
  if (deprecatedReferenceRelIds.length > 0) {
    const bundleDir = path.join(workspacePath, 'bundle');
    if (fs.existsSync(bundleDir)) {
      regenerateBundleIndexes(bundleDir);
    }
  }

  const stale = isOkfStale(doc.frontmatter);
  let bundleConceptId: string | undefined;
  let vizOutputPath: string | undefined;
  let a2uiOutputPath: string | undefined;
  let artifactHtmlPath: string | undefined;
  let artifactVizPath: string | undefined;

  if (detectedRunId) {
    const synced = syncRunToBundle(workspacePath, detectedRunId, {
      actionOverride: trustTier === 'human-reviewed' ? 'Verification' : 'Update',
      allowDestructiveOverwrite: true,
    });
    bundleConceptId = synced?.conceptId;

    const resolvedRunDir = path.join(workspacePath, 'runs', detectedRunId);
    const metaPath = path.join(resolvedRunDir, 'meta.json');
    try {
      const meta: Record<string, any> = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : {
            runId: detectedRunId,
            topic: doc.frontmatter.title || detectedRunId,
            model: DEFAULT_GEMINI_DEEP_MODEL,
            createdAt: new Date().toISOString(),
            status: trustTier === 'human-reviewed' ? 'stage1_verified' : 'stage1_completed',
          };
      const sourcesCount = Array.isArray(doc.frontmatter.sources)
        ? doc.frontmatter.sources.length
        : 0;
      if (
        trustTier === 'human-reviewed' &&
        (!meta.status ||
          meta.status === 'running' ||
          meta.status === 'stage1_running' ||
          meta.status === 'stage1_completed')
      ) {
        meta.status = 'stage1_verified';
      } else if (
        trustTier !== 'human-reviewed' &&
        (!meta.status || meta.status === 'running' || meta.status === 'stage1_running')
      ) {
        meta.status = 'stage1_completed';
      }
      meta.okf = {
        ...(meta.okf || {}),
        type: doc.frontmatter.type,
        title: doc.frontmatter.title,
        status: doc.frontmatter.status,
        trust_tier: trustTier,
        is_stale: stale,
        stale_after: doc.frontmatter.stale_after,
        generated: doc.frontmatter.generated,
        verified: existingVerified,
        sourcesCount,
        bundleConceptId: bundleConceptId || meta.okf?.bundleConceptId,
      };
      if (meta.stage1Telemetry) {
        meta.stage1Telemetry.trust_tier = trustTier;
        meta.stage1Telemetry.is_stale = stale;
        meta.stage1Telemetry.sourcesCount = sourcesCount;
      }
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    } catch {
      // Ignore meta update errors
    }

    try {
      const a2uiRes = generateA2uiSurface(detectedRunId, {
        workspaceRoot: workspacePath,
        artifactDir: options?.artifactDir,
      });
      a2uiOutputPath = a2uiRes.htmlOutputPath;
      vizOutputPath = a2uiRes.bundleVizPath;
      artifactHtmlPath = a2uiRes.artifactHtmlPath;
      artifactVizPath = a2uiRes.artifactVizPath;
      if (!vizOutputPath) {
        const bundleDir = path.join(workspacePath, 'bundle');
        if (fs.existsSync(bundleDir)) {
          vizOutputPath = generateBundleVisualization(bundleDir).outputPath;
        }
      }
    } catch {
      // Ignore visualization/A2UI refresh errors during verification
    }
  } else {
    const bundleRoot = path.join(workspacePath, 'bundle');
    if (targetFilePath.startsWith(bundleRoot)) {
      const relCid = path
        .relative(bundleRoot, targetFilePath)
        .replace(/\\/g, '/')
        .replace(/\.md$/i, '');
      bundleConceptId = relCid;
      regenerateBundleIndexes(bundleRoot);
      appendBundleLog(
        bundleRoot,
        trustTier === 'human-reviewed' ? 'Verification' : 'Update',
        relCid,
        String(doc.frontmatter.title || relCid),
        `verified by ${actor}, status: ${doc.frontmatter.status}, trust_tier: ${trustTier}`
      );
      try {
        vizOutputPath = generateBundleVisualization(bundleRoot).outputPath;
      } catch {
        // Ignore visualization errors
      }
    }
  }

  const replacedSummary = Object.entries(replacedMap)
    .map(([k, v]) => `${k}->${v}`)
    .join(', ');
  console.log(
    `[OKF Verification Gate]: ${trustTier === 'human-reviewed' ? 'Verified' : 'Curated'} ${targetFilePath} (by: ${actor}, status: ${doc.frontmatter.status}, trust_tier: ${trustTier}, is_stale: ${stale}${rejectedIds.length > 0 ? `, rejected: [${rejectedIds.join(', ')}]` : ''}${replacedSummary ? `, replaced: [${replacedSummary}]` : ''}${addedSources.length > 0 ? `, added: [${addedSources.map((s) => s.id).join(', ')}]` : ''})`
  );
  if (orphanClaimLines.length > 0) {
    console.warn(
      `[OKF Source Curation Notice]: ${orphanClaimLines.length} claim line(s) were backed solely by rejected source(s): ${JSON.stringify(orphanClaimLines)}`
    );
  }

  return {
    filePath: targetFilePath,
    runId: detectedRunId,
    bundleConceptId,
    status: String(doc.frontmatter.status),
    trust_tier: trustTier,
    is_stale: stale,
    verified: existingVerified,
    rejectedIds,
    replacedMap,
    addedSources,
    orphanClaimLines,
    ...(Array.isArray(doc.frontmatter['x-okstudio-adjudications'])
      ? { adjudications: doc.frontmatter['x-okstudio-adjudications'] }
      : {}),
    ...(vizOutputPath ? { vizOutputPath } : {}),
    ...(a2uiOutputPath ? { a2uiOutputPath } : {}),
    ...(artifactHtmlPath ? { artifactHtmlPath } : {}),
    ...(artifactVizPath ? { artifactVizPath } : {}),
  };
}

const STAGE2_CITATION_EXEMPT_KEYS = new Set([
  'title',
  'subtitle',
  'targetaudience',
  'category',
  'moduletitle',
  'legalbasis',
  'visualprompt',
  'overviewvisualprompt',
  'imageprompt',
  'illustrationprompt',
  'scenefocus',
  'spokenscript',
  'spokennarration',
  'spokenactionitem',
  'actionitemspoken',
  'options',
  'quizoptions',
  'question',
  'quizquestion',
  'headline',
  'badgelabel',
  'statuslabel',
  'requirement',
]);

/**
 * Strips raw URLs (`https://...`), Markdown links (`[label](url)` and internal `[label](/concept.md)`),
 * `verified-source:...` tokens, and unverified OKF footnote tags (`[^id]`) from script text.
 * When `allowedSourceIds` is supplied (for Stage 2 visual/read-along JSON prose), preserves verified
 * `[^id]` tags present in `allowedSourceIds` (and upgrades `[label](verified-source:<id>)` or matching
 * verified URLs to `[^id]`), while stripping all unknown `[^id]` tags and raw URLs.
 */
export function sanitizeSpokenScript(
  text: string,
  allowedSourceIds?: ReadonlySet<string>,
  urlToSourceId?: ReadonlyMap<string, string>
): string {
  if (!text) return '';
  const hasAllowed = Boolean(allowedSourceIds && allowedSourceIds.size > 0);
  const resolveUrlCitation = (rawUrl: string): string => {
    if (!hasAllowed || !urlToSourceId) return '';
    const cleaned = rawUrl.replace(/[.,;:!?)]+$/, '').trim();
    const matched = urlToSourceId.get(cleaned);
    return matched && allowedSourceIds!.has(matched) ? `[^${matched}]` : '';
  };

  let out = sanitizeDominantScriptBpeOutliers(text)
    .replace(
      /\s*\(\s*(?<!\!)\[([^\]]+)\]\((?:(https?:\/\/[^\s)]+)|verified-source:([A-Za-z0-9_\-]+))\)\s*\)/g,
      (_m, _lbl: string, httpUrl?: string, vsId?: string) => {
        if (hasAllowed && vsId && allowedSourceIds!.has(vsId)) return `[^${vsId}]`;
        if (httpUrl) return resolveUrlCitation(httpUrl);
        return '';
      }
    )
    .replace(
      /(?<!\!)\[([^\]]+)\]\((?:(https?:\/\/[^\s)]+)|verified-source:([A-Za-z0-9_\-]+)|(?:\/|\.\.?\/|[^)\s]+\.md)[^\s)]*)\)/g,
      (_m, lbl: string, httpUrl?: string, vsId?: string) => {
        if (hasAllowed && vsId && allowedSourceIds!.has(vsId)) return `${lbl}[^${vsId}]`;
        if (httpUrl) return `${lbl}${resolveUrlCitation(httpUrl)}`;
        return lbl;
      }
    )
    .replace(/\[\^[A-Za-z0-9_\-]+\]:\s*.*$/gm, '')
    .replace(/\s*\(\s*((?:\[\^[A-Za-z0-9_\-]+\][\s,;]*)+)\)/g, (_m, group: string) => {
      if (!hasAllowed) return '';
      const kept = Array.from(group.matchAll(/\[\^([A-Za-z0-9_\-]+)\]/g))
        .map((m) => m[1])
        .filter((id) => allowedSourceIds!.has(id))
        .map((id) => `[^${id}]`)
        .join('');
      return kept;
    })
    .replace(/\[\^([A-Za-z0-9_\-]+)\]/g, (_m, id: string) =>
      hasAllowed && allowedSourceIds!.has(id) ? `[^${id}]` : ''
    )
    .replace(/\s*\(\s*(https?:\/\/[^\s)]+|verified-source:[A-Za-z0-9_\-]+)\s*\)/g, (_m, tok: string) => {
      if (hasAllowed && tok.startsWith('verified-source:')) {
        const id = tok.slice('verified-source:'.length);
        return allowedSourceIds!.has(id) ? `[^${id}]` : '';
      }
      if (tok.startsWith('http')) return resolveUrlCitation(tok);
      return '';
    })
    .replace(/(?:https?:\/\/|verified-source:)\S+/g, '')
    .replace(/\s*\(\s*[,;:\s]*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]+([.,;!?])/g, '$1');

  if (hasAllowed) {
    // Deduplicate adjacent identical `[^a][^a]` markers and snap trailing sentence punctuation after `[^id]`
    out = out
      .replace(/(\[\^[A-Za-z0-9_\-]+\])(?:\s*\1)+/g, '$1')
      .replace(/[ \t]+(\[\^[A-Za-z0-9_\-]+\])/g, '$1');
  }

  return out.replace(/\n{3,}/g, '\n\n').trim();
}

const STAGE2_HEADING_ARTIFACT_KEYS = new Set([
  'title',
  'heading',
  'subtitle',
  'grouptitle',
  'category',
  'pillar',
  'label',
  'module',
  'sectiontitle',
  'slottitle',
]);

/**
 * Strips stray trailing structured-JSON list/property delimiter fragments (such as `','`, `","`,
 * `,'`, or `',`) and unmatched trailing single underscores occasionally leaked onto Stage 2 title
 * or heading fields by LLM structured output decoding, while preserving legitimate balanced quotes.
 */
export function stripTrailingJsonDelimiterLeak(text: string): string {
  if (!text) return '';
  let cleaned = text.trim();
  cleaned = cleaned.replace(/(?:['"]\s*,\s*['"]|,\s*['"]|['"]\s*,)+\s*$/g, '').trim();
  if (/_$/.test(cleaned) && (cleaned.match(/_/g) || []).length === 1) {
    cleaned = cleaned.replace(/_+$/, '').trim();
  }
  return cleaned;
}

/**
 * Heals a dropped closing `)` on a single-line Stage 2 string when structured-JSON decoding omits
 * the final `)` of a short trailing parenthetical qualifier (such as `"...klimatilpasning (SuDS"`
 * or `"...i middelalderbyen (§ 8"`), without altering multi-line diagrams, numbered lists, or emoticons.
 */
export function healTrailingUnclosedParenthesis(text: string): string {
  if (!text || /[\r\n]/.test(text)) return text;
  const openCount = (text.match(/\(/g) || []).length;
  const closeCount = (text.match(/\)/g) || []).length;
  if (openCount !== closeCount + 1) return text;
  const tailMatch = text.match(
    /^(.*\(\s*(?:[\p{L}\p{N}§]|[\p{L}\p{N}§][^()\r\n]{0,34}?[\p{L}\p{N}%°²³]))((?:\[\^[A-Za-z0-9_\-]+\])*)$/u
  );
  if (!tailMatch) return text;
  return `${tailMatch[1]})${tailMatch[2]}`;
}

const DIAGRAM_SCHEMA_KEYS = new Set([
  'diagram',
  'overviewdiagram',
  'flowdiagram',
  'architecturediagram',
  'mermaid',
]);

/**
 * Recursively applies `sanitizeSpokenScript()` across all string values in a parsed Stage 2 JSON
 * payload. When `allowedSourceIds` is provided, keeps verified Stage 1 `[^id]` citations on prose
 * and explanation fields while keeping titles, Stage 3 visual prompts, quiz options, and explicit
 * `spoken*` fields completely citation-free.
 */
export function sanitizeSpokenJson<T>(
  value: T,
  allowedSourceIds?: ReadonlySet<string>,
  urlToSourceId?: ReadonlyMap<string, string>,
  currentKey?: string
): T {
  const keyLower = (currentKey || '').toLowerCase();
  const effectiveIds =
    keyLower && STAGE2_CITATION_EXEMPT_KEYS.has(keyLower) ? undefined : allowedSourceIds;
  const effectiveUrlMap = effectiveIds ? urlToSourceId : undefined;

  if (typeof value === 'string') {
    const sanitized = sanitizeSpokenScript(value, effectiveIds, effectiveUrlMap);
    const stripped =
      keyLower && STAGE2_HEADING_ARTIFACT_KEYS.has(keyLower)
        ? stripTrailingJsonDelimiterLeak(sanitized)
        : sanitized;
    const finalized = DIAGRAM_SCHEMA_KEYS.has(keyLower)
      ? stripped
      : healTrailingUnclosedParenthesis(stripped);
    return finalized as unknown as T;
  }
  if (Array.isArray(value)) {
    return value.map((item) =>
      sanitizeSpokenJson(item, effectiveIds, effectiveUrlMap, currentKey)
    ) as unknown as T;
  }
  if (value && typeof value === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = sanitizeSpokenJson(v, effectiveIds, effectiveUrlMap, k);
    }
    return out as T;
  }
  return value;
}

export interface Stage2TruncatedProseField {
  slotKey: string;
  kind: 'overview' | 'module';
  arrayKey?: string;
  index?: number;
  fieldKey: string;
  title: string;
  currentText: string;
  cuesContext: string;
  targetMinChars: number;
}

/**
 * Deterministically detects Stage 2 structured-JSON prose fields (`scriptBody`, `spokenScript`,
 * or module/pillar `narration` / `spokenNarration`) that closed prematurely mid-sentence
 * (e.g. ending in a dangling comma/colon/hyphen `"Under federal law,"` or an abrupt fragment
 * `< 18%` of the sibling module narration median).
 */
export function findTruncatedStage2ProseFields(
  payload: unknown
): Stage2TruncatedProseField[] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return [];
  const root = payload as Record<string, any>;
  const out: Stage2TruncatedProseField[] = [];

  const stripTrailingFootnotes = (s: string): string =>
    s.replace(/(?:\s*\[\^[A-Za-z0-9_\-]+\])+\s*$/g, '').trim();

  const isTruncatedProse = (
    raw: string,
    siblingMedianLen: number,
    siblingCount: number
  ): boolean => {
    const core = stripTrailingFootnotes(raw);
    if (!core) return false;
    if (/[,;:\u2013\u2014\-]$/.test(core)) return true;
    const hasTerminalPunct = /[.!?…\u3002\uFF01\uFF1F»”"')\]\p{Pf}]$/u.test(core);
    if (!hasTerminalPunct) {
      if (core.length < 360) return true;
      if (siblingCount >= 3 && siblingMedianLen >= 800 && core.length < siblingMedianLen * 0.35) {
        return true;
      }
    }
    if (
      core.length < 240 &&
      siblingCount >= 3 &&
      siblingMedianLen >= 1000 &&
      core.length < siblingMedianLen * 0.18
    ) {
      return true;
    }
    return false;
  };

  for (const ovKey of ['scriptBody', 'spokenScript'] as const) {
    const val = root[ovKey];
    if (typeof val === 'string' && val.trim().length > 0) {
      if (isTruncatedProse(val, 1200, 1)) {
        const hl = Array.isArray(root.highlights) ? root.highlights.join(' | ') : '';
        out.push({
          slotKey: `overview.${ovKey}`,
          kind: 'overview',
          fieldKey: ovKey,
          title: String(root.title || 'Overview'),
          currentText: val,
          cuesContext: hl,
          targetMinChars: 900,
        });
      }
    }
  }

  for (const arrKey of ['trainingModules', 'modules', 'pillars'] as const) {
    const list = root[arrKey];
    if (!Array.isArray(list) || list.length === 0) continue;
    for (const fKey of ['narration', 'spokenNarration'] as const) {
      const lengths = list
        .map((m) => (m && typeof m[fKey] === 'string' ? stripTrailingFootnotes(m[fKey]).length : 0))
        .filter((n) => n > 0)
        .sort((a, b) => a - b);
      if (lengths.length === 0) continue;
      const medianLen = lengths[Math.floor(lengths.length / 2)];
      const targetMin = Math.max(800, Math.min(2200, Math.round(medianLen * 0.75)));

      list.forEach((mod, idx) => {
        if (!mod || typeof mod !== 'object') return;
        const val = mod[fKey];
        if (typeof val !== 'string' || val.trim().length === 0) return;
        if (isTruncatedProse(val, medianLen, lengths.length)) {
          const cues = [
            mod.legalBasis || mod.subtitle || '',
            ...(Array.isArray(mod.slideCues)
              ? mod.slideCues
              : Array.isArray(mod.keyPoints)
                ? mod.keyPoints
                : Array.isArray(mod.bullets)
                  ? mod.bullets
                  : []),
            mod.actionItem || '',
          ]
            .filter(Boolean)
            .join('\n- ');
          out.push({
            slotKey: `${arrKey}[${idx}].${fKey}`,
            kind: 'module',
            arrayKey: arrKey,
            index: idx,
            fieldKey: fKey,
            title: String(mod.title || mod.moduleTitle || `Module ${idx + 1}`),
            currentText: val,
            cuesContext: cues,
            targetMinChars: targetMin,
          });
        }
      });
    }
  }

  return out;
}

function formatResearchForStage2Prompt(doc: OKFDocument, rawText: string): string {
  if (!doc.frontmatter || Object.keys(doc.frontmatter).length === 0) {
    return rawText;
  }
  const sanitizedFm: OKFFrontmatter = {
    ...doc.frontmatter,
  };
  if (Array.isArray(sanitizedFm.sources)) {
    sanitizedFm.sources = sanitizedFm.sources.map((s) => ({
      id: s.id,
      resource: s.title ? `verified-source:${s.id || 'ref'}` : s.resource,
      title: s.title || s.id || 'Verified Source',
      ...(s.retrieved_at ? { retrieved_at: s.retrieved_at } : {}),
      ...(s.last_modified ? { last_modified: s.last_modified } : {}),
      ...(s.author ? { author: s.author } : {}),
      ...(s.usage_count !== undefined ? { usage_count: s.usage_count } : {}),
      ...(s.usage_window ? { usage_window: s.usage_window } : {}),
    }));
  }
  return serializeOkfDocument({
    frontmatter: sanitizedFm,
    body: doc.body,
  });
}

export function buildStage2AdjudicationsPreamble(doc: OKFDocument): string {
  const rawItems = doc.frontmatter?.['x-okstudio-adjudications'];
  if (!Array.isArray(rawItems) || rawItems.length === 0) return '';
  const lines: string[] = [];
  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const title = String(item.title || item.id || '').trim();
    if (!title) continue;
    const note = typeof item.note === 'string' ? item.note.trim() : '';
    if (item.status === 'resolved') {
      const selected = String(item.selected ?? note ?? '').trim();
      const noteSuffix =
        note && note !== selected && !/^replace:/i.test(note) ? ` (${note})` : '';
      const replaceMatch = selected.match(/^replace:([^=\s]+)=(.+)$/i);
      if (replaceMatch) {
        const oldId = replaceMatch[1]
          .trim()
          .replace(/^\[\^/, '')
          .replace(/\]$/, '')
          .trim();
        const rawNew = replaceMatch[2].trim();
        const idPref = rawNew.match(/^id=([A-Za-z0-9_\-]+)\|/i);
        const newId = idPref
          ? idPref[1].trim()
          : rawNew.replace(/^\[\^/, '').replace(/\]$/, '').trim();
        lines.push(
          `- [RESOLVED] ${title}: Cite verified source [^${newId}] in place of rejected source [^${oldId}]${noteSuffix}; do not cite or rely on rejected source [^${oldId}].`
        );
      } else {
        lines.push(
          `- [RESOLVED] ${title}: Use "${selected}"${noteSuffix} as the verified authoritative value; do not hedge with rejected alternatives.`
        );
      }
    } else if (item.status === 'check-later') {
      lines.push(
        `- [CHECK LATER] ${title}${note ? ` (${note})` : ''}: Treat as unconfirmed locally; do not state unverified figures as settled fact, and include a concrete local verification item in checklistGroups.`
      );
    }
  }
  if (lines.length === 0) return '';
  return ['VERIFIED INTERMISSION ADJUDICATIONS:', ...lines, ''].join('\n');
}

// 2. Standalone Stage 2 Scriptwriting Runner (Reads Verified Stage 1 Artifact from Disk)
export async function runStage2Flow(input: {
  workspaceRoot: string;
  runId: string;
  model?: string;
  thinkingLevel?: ThinkingLevel | string;
  store?: boolean;
  previousInteractionId?: string;
  systemInstruction?: string;
  systemInput?: MidConversationSystemInput;
  dryRun?: boolean;
}): Promise<{
  success: boolean;
  outputPath: string;
  trust_tier: TrustTier;
  is_stale: boolean;
  model?: string;
  interactionId?: string;
  dryRun?: boolean;
}> {
  const workspacePath = path.resolve(input.workspaceRoot);
  const runDir = path.join(workspacePath, 'runs', input.runId);
  const researchFileTarget = path.join(runDir, 'stages/01_research/output/research_summary.md');
  const stage2Dir = path.join(runDir, 'stages/02_script');
  const scriptOutputTarget = path.join(stage2Dir, 'output/script_draft.json');

  const contract = loadStagePromptContract('02_script');
  const { globalIdentity, workspaceContext, toneGuide } = loadWorkspaceLayers(workspacePath);

  if (!fs.existsSync(researchFileTarget)) {
    throw new Error(`Research summary not found for run ${input.runId}`);
  }

  if (!input.dryRun) {
    getApiKey();
    await closeActiveA2uiPingPongListener({
      reason: 'stage2',
      workspaceRoot: workspacePath,
      runId: input.runId,
    });
  }

  fs.mkdirSync(path.dirname(scriptOutputTarget), { recursive: true });

  const startTimeMs = Date.now();
  const activeResearchData = fs.readFileSync(researchFileTarget, 'utf-8');
  const researchDoc = parseOkfDocument(activeResearchData);
  const trustTier = getOkfTrustTier(researchDoc.frontmatter);
  const stale = isOkfStale(researchDoc.frontmatter);
  const docStatus = String(researchDoc.frontmatter.status || 'stable');
  const sourcesCount = Array.isArray(researchDoc.frontmatter.sources)
    ? researchDoc.frontmatter.sources.length
    : 0;

  const hasExplicitModelOverride = Boolean(input.model && !/^auto$/i.test(input.model));
  const hasExplicitThinkingOverride = Boolean(
    input.thinkingLevel && !/^auto$/i.test(String(input.thinkingLevel))
  );
  const schemaPropCount = Object.keys(contract.outputJsonSchema?.properties || {}).length;
  const routeRes = await routeStageComputeWithDecision({
    stage: '02_script',
    contractModel: hasExplicitModelOverride
      ? normalizeGemini4ModelId(input.model)
      : contract.model,
    isAutoModel: !hasExplicitModelOverride && Boolean(contract.isAutoModel),
    isAutoThinking: !hasExplicitThinkingOverride && Boolean(contract.isAutoThinking),
    explicitThinkingLevel: hasExplicitThinkingOverride
      ? normalizeThinkingLevel(String(input.thinkingLevel), contract.thinkingLevel)
      : contract.thinkingLevel,
    defaultTier: 'standard',
    minTier: contract.minTier || 'light',
    contextSummary: [
      `Stage: 02_script (Structured Synthesis from Verified OKF v0.3 Research)`,
      `Title: ${researchDoc.frontmatter.title || input.runId}`,
      `Sources: ${sourcesCount}, Schema Top-Level Properties: ${schemaPropCount}`,
      `Research Excerpt:\n${researchDoc.body.slice(0, 4000)}`,
    ].join('\n\n'),
    workspaceRoot: workspacePath,
    stageDir: stage2Dir,
    dryRun: input.dryRun,
  });
  const stage2Model = routeRes.model;
  // Cap `auto` thinking at MEDIUM on schema-constrained Stage 2 JSON synthesis so deep-tier models
  // (`gemini-4-carbon`) never exhaust shared `thoughts + output` token budgets on JSON formatting minutiae.
  const stage2ThinkingLevel: ThinkingLevel =
    !hasExplicitThinkingOverride &&
    Boolean(contract.isAutoThinking) &&
    (routeRes.thinkingLevel === 'HIGH' || routeRes.thinkingLevel === 'XHIGH')
      ? 'MEDIUM'
      : routeRes.thinkingLevel;

  console.log(
    `--- Executing Stage 2: Scriptwriting for Run: ${input.runId} [model: ${stage2Model}, tier: ${routeRes.tier} (${routeRes.routedBy}), thinkingLevel: ${stage2ThinkingLevel}${input.dryRun ? ', DRY-RUN' : ''}] ---`
  );
  console.log(
    `[Stage 2 OKF Gate]: status=${docStatus}, trust_tier=${trustTier}, is_stale=${stale}, sources=${sourcesCount}`
  );
  if (stale) {
    console.warn(
      `[Stage 2 OKF Warning]: Source concept is STALE (stale_after: ${researchDoc.frontmatter.stale_after}). Consider refreshing Stage 1.`
    );
  } else if (trustTier === 'unverified') {
    console.log(
      `[Stage 2 OKF Advisory]: Consuming unverified Stage 1 artifact (run 'npm run cli:verify -- ${input.runId}' to stamp human-reviewed sign-off).`
    );
  }

  const stage2BaseResearch = formatResearchForStage2Prompt(researchDoc, activeResearchData);
  const adjudicationsPreamble = buildStage2AdjudicationsPreamble(researchDoc);
  const stage2ResearchInput = adjudicationsPreamble
    ? `${adjudicationsPreamble}\n${stage2BaseResearch}`
    : stage2BaseResearch;

  // Assemble Layer 0 + Layer 1 + Layer 2 + Layer 3 + Layer 4 prompt and persist to stages/02_script/input/prompt_assembled.md
  const assembledPrompt = renderPromptTemplate(contract.template, {
    researchFile: stage2ResearchInput,
    toneRules: toneGuide,
    voiceGuide: toneGuide,
    adjudications: adjudicationsPreamble,
    globalIdentity,
    workspaceContext,
  });

  const assembledInputPath = writeStageAssembledInput(
    stage2Dir,
    {
      stage: '02_script',
      model: stage2Model,
      thinkingLevel: stage2ThinkingLevel,
      routedTier: routeRes.tier,
      routedBy: routeRes.routedBy,
      maxOutputTokens: contract.maxOutputTokens,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat,
    },
    assembledPrompt
  );

  const updateMetaWithStage2Okf = (telemetryExtra?: Record<string, any>) => {
    const metaPath = path.join(runDir, 'meta.json');
    try {
      const meta: Record<string, any> = fs.existsSync(metaPath)
        ? JSON.parse(fs.readFileSync(metaPath, 'utf-8'))
        : {
            runId: input.runId,
            topic: researchDoc.frontmatter.title || input.runId,
            model: stage2Model,
            scriptThinkingLevel: stage2ThinkingLevel,
            createdAt: new Date().toISOString(),
            status: input.dryRun ? 'stage2_dry_run' : 'completed',
          };
      if (
        !input.dryRun &&
        telemetryExtra &&
        (!meta.status ||
          meta.status === 'running' ||
          meta.status === 'stage1_completed' ||
          meta.status === 'stage1_verified' ||
          meta.status === 'stage2_running' ||
          meta.status === 'stage2_dry_run')
      ) {
        meta.status = 'completed';
      }
      meta.okf = {
        ...(meta.okf || {}),
        type: researchDoc.frontmatter.type || 'Research Concept',
        title: researchDoc.frontmatter.title || meta.topic,
        status: docStatus,
        trust_tier: trustTier,
        is_stale: stale,
        stale_after: researchDoc.frontmatter.stale_after,
        generated: researchDoc.frontmatter.generated,
        verified: normalizeVerified(researchDoc.frontmatter),
        sourcesCount,
      };
      meta.stage2Telemetry = {
        ...(meta.stage2Telemetry || {}),
        trust_tier: trustTier,
        is_stale: stale,
        sourceStatus: docStatus,
        sourcesCount,
        ...(telemetryExtra || {}),
      };
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf-8');
    } catch {
      // Ignore metadata update errors
    }
  };

  if (input.dryRun) {
    updateMetaWithStage2Okf();
    printDryRunPreview('02_script', assembledInputPath, assembledPrompt, {
      model: stage2Model,
      thinkingLevel: stage2ThinkingLevel,
      maxOutputTokens: contract.maxOutputTokens,
      includeThoughts: contract.includeThoughts,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat === 'json' ? 'json' : 'text',
      outputJsonSchema: contract.outputJsonSchema,
    });
    return {
      success: true,
      outputPath: assembledInputPath,
      trust_tier: trustTier,
      is_stale: stale,
      model: stage2Model,
      dryRun: true,
    };
  }

  const {
    result: stage2Response,
    usedModel,
    usedThinkingLevel,
  } = await executeWithRetryAndFallback(
    {
      model: stage2Model,
      systemInstruction: input.systemInstruction,
      systemInput: input.systemInput,
      store: input.store,
      previousInteractionId: input.previousInteractionId,
      promptText: assembledPrompt,
      thinkingLevel: stage2ThinkingLevel,
      maxOutputTokens: contract.maxOutputTokens,
      includeThoughts: contract.includeThoughts,
      useGoogleSearch: contract.useGoogleSearch,
      outputFormat: contract.outputFormat === 'json' ? 'json' : 'text',
      outputJsonSchema: contract.outputJsonSchema,
      onThought: (thoughtStep) => {
        const previewSnippet = thoughtStep.replace(/\s+/g, ' ').slice(0, 120);
        console.log(`[Stage 2 Thought]: ${previewSnippet}...`);
      },
    },
    2,
    routeRes.fallbackThinkingLevel,
    routeRes.fallbackModel
  );

  if (contract.outputFormat === 'json') {
    const verifiedSourceIds = new Set<string>();
    const urlToSourceId = new Map<string, string>();
    for (const s of researchDoc.frontmatter.sources || []) {
      const sid = String(s?.id || '').trim();
      if (!sid) continue;
      verifiedSourceIds.add(sid);
      const sUrl = String(s?.resource || '').trim();
      if (sUrl && !urlToSourceId.has(sUrl)) {
        urlToSourceId.set(sUrl, sid);
      }
    }
    const parsedJson = sanitizeSpokenJson(
      JSON.parse(stage2Response.text),
      verifiedSourceIds,
      urlToSourceId
    ) as Record<string, any>;

    const truncatedProseFields = findTruncatedStage2ProseFields(parsedJson);
    if (truncatedProseFields.length > 0) {
      console.warn(
        `[Stage 2 Prose Completeness Gate]: Detected ${truncatedProseFields.length} prematurely truncated prose field(s) (${truncatedProseFields.map((f) => f.slotKey).join(', ')}) -> running targeted LOW-thinking JSON completion repair...`
      );
      try {
        const repairPrompt = [
          'One or more prose narration fields in the Stage 2 JSON closed prematurely mid-sentence.',
          'Complete each listed field into a full, multi-paragraph spoken studio narration grounded strictly in the verified Stage 1 OKF research below.',
          'RULES:',
          '- Preserve the opening sentence(s) from `currentText` and finish the thought + cover every bullet in `cuesContext` across 2–3 natural paragraphs ending in complete terminal sentence punctuation.',
          '- Meet or exceed `targetMinChars` characters per repaired field.',
          '- For non-`spoken*` fields (`scriptBody`, `narration`), retain inline `[^id]` footnotes strictly from the verified Stage 1 source IDs; for `spoken*` fields, omit footnote brackets.',
          ...(toneGuide ? [`\nVOICE & TONE GUIDE:\n${toneGuide}`] : []),
          `\nTRUNCATED FIELDS TO COMPLETE:\n${JSON.stringify(truncatedProseFields, null, 2)}`,
          `\nVERIFIED STAGE 1 RESEARCH:\n${stage2ResearchInput}`,
        ].join('\n');

        const { result: repairRes } = await executeWithRetryAndFallback(
          {
            model: usedModel,
            promptText: repairPrompt,
            thinkingLevel: 'LOW',
            maxOutputTokens: 16384,
            includeThoughts: false,
            useGoogleSearch: false,
            outputFormat: 'json',
            outputJsonSchema: {
              type: 'object',
              properties: {
                repairs: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      slotKey: { type: 'string' },
                      fullText: { type: 'string' },
                    },
                    required: ['slotKey', 'fullText'],
                  },
                },
              },
              required: ['repairs'],
            },
            store: false,
          },
          1
        );

        stage2Response.usage.inputTokens += repairRes.usage.inputTokens;
        stage2Response.usage.thoughtsTokens += repairRes.usage.thoughtsTokens;
        stage2Response.usage.outputTokens += repairRes.usage.outputTokens;
        stage2Response.usage.totalTokens += repairRes.usage.totalTokens;

        const parsedRepair = JSON.parse(repairRes.text) as {
          repairs?: Array<{ slotKey?: string; fullText?: string }>;
        };
        const repairByKey = new Map<string, string>();
        for (const item of parsedRepair?.repairs || []) {
          if (item?.slotKey && typeof item.fullText === 'string' && item.fullText.trim()) {
            repairByKey.set(item.slotKey.trim(), item.fullText);
          }
        }

        for (const tf of truncatedProseFields) {
          const candidateRaw = repairByKey.get(tf.slotKey);
          if (!candidateRaw) continue;
          const sanitizedCandidate = sanitizeSpokenJson(
            candidateRaw,
            verifiedSourceIds,
            urlToSourceId,
            tf.fieldKey
          );
          if (
            typeof sanitizedCandidate === 'string' &&
            sanitizedCandidate.length > tf.currentText.length + 120 &&
            !/[,;:\u2013\u2014\-]$/.test(
              sanitizedCandidate.replace(/(?:\s*\[\^[A-Za-z0-9_\-]+\])+\s*$/g, '').trim()
            )
          ) {
            if (tf.kind === 'overview') {
              parsedJson[tf.fieldKey] = sanitizedCandidate;
            } else if (
              tf.arrayKey &&
              typeof tf.index === 'number' &&
              Array.isArray(parsedJson[tf.arrayKey]) &&
              parsedJson[tf.arrayKey][tf.index]
            ) {
              parsedJson[tf.arrayKey][tf.index][tf.fieldKey] = sanitizedCandidate;
            }
            console.log(
              `[Stage 2 Prose Completeness Gate]: Repaired ${tf.slotKey} (${tf.currentText.length} -> ${sanitizedCandidate.length} chars).`
            );
          }
        }
      } catch (repairErr: any) {
        console.warn(
          `[Stage 2 Prose Completeness Warning]: Targeted prose repair skipped: ${repairErr?.message || String(repairErr)}`
        );
      }
    }

    fs.writeFileSync(scriptOutputTarget, JSON.stringify(parsedJson, null, 2), 'utf-8');
  } else {
    fs.writeFileSync(scriptOutputTarget, sanitizeSpokenScript(stage2Response.text), 'utf-8');
  }

  const durationMs = Date.now() - startTimeMs;
  const usage = stage2Response.usage;

  // Persist Gemini 4 Stage 2 reasoning chain to stages/02_script/output/thinking_trace.md
  writeStageThinkingTrace(stage2Dir, {
    stage: '02_script',
    model: usedModel,
    thinkingLevel: usedThinkingLevel,
    routedTier: routeRes.tier,
    routedBy: routeRes.routedBy,
    durationMs,
    usage,
    thoughts: stage2Response.thoughts,
  });

  console.log(
    `[Stage 2 Telemetry]: model=${usedModel}, input=${usage.inputTokens}, thoughts=${usage.thoughtsTokens}, output=${usage.outputTokens}, total=${usage.totalTokens} tokens (${(durationMs / 1000).toFixed(1)}s)`
  );
  console.log(`Stage 2 complete. Output written to: ${scriptOutputTarget}`);

  updateMetaWithStage2Okf({
    model: usedModel,
    computeTier: routeRes.tier,
    routedBy: routeRes.routedBy,
    ...(stage2Response.id ? { stage2InteractionId: stage2Response.id } : {}),
    ...(routeRes.usage.totalTokens > 0 ? { routerTokens: routeRes.usage.totalTokens } : {}),
    thinkingLevel: usedThinkingLevel,
    thoughtSteps: stage2Response.thoughts.length,
    inputTokens: usage.inputTokens,
    thoughtsTokens: usage.thoughtsTokens,
    outputTokens: usage.outputTokens,
    totalTokens: usage.totalTokens,
    durationMs,
  });

  try {
    if (!process.argv.includes('--test')) {
      await hydrateWorkspacePdfPreviews(workspacePath, input.runId);
    }
    const a2uiRes = generateA2uiSurface(input.runId, { workspaceRoot: workspacePath });
    console.log(
      `[Stage 2 A2UI Studio]: ${a2uiRes.htmlOutputPath}${a2uiRes.bundleHtmlPath ? ` (bundle mirror: ${a2uiRes.bundleHtmlPath})` : ''}`
    );
  } catch (err: any) {
    console.warn(`[Stage 2 A2UI Warning]: ${err?.message || String(err)}`);
  }

  return {
    success: true,
    outputPath: scriptOutputTarget,
    trust_tier: trustTier,
    is_stale: stale,
    model: usedModel,
    ...(stage2Response.id ? { interactionId: stage2Response.id } : {}),
  };
}
