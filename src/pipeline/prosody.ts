import * as fs from 'fs';
import * as path from 'path';

import {
  DEFAULT_ICM_LOCALE,
  type IcmLocalePack,
  type IcmProsodyLocale,
  type IcmUiLocale,
  inferBcp47LanguageCode,
  loadWorkspaceLocale,
  mergeIcmLocalePack,
  unwrapUtteranceFinalParenthetical,
} from '../interactions/index.js';
import { sanitizeSpokenScript } from './stages-text.js';

/**
 * Resolves a requested `<runId>` (exact, suffix, or substring match) or automatically selects
 * the latest run in `workspace/runs/` that has a completed Stage 2 `script_draft.json`.
 */
export function resolveDownstreamRunId(workspaceRoot: string, requestedRunId?: string): string {
  const workspacePath = path.resolve(workspaceRoot || './workspace');
  const runsRoot = path.join(workspacePath, 'runs');
  const trimmed = String(requestedRunId || '').trim();
  if (trimmed) {
    const exactDir = path.join(runsRoot, trimmed);
    if (fs.existsSync(exactDir)) return trimmed;
    if (fs.existsSync(runsRoot)) {
      const matched = fs
        .readdirSync(runsRoot, { withFileTypes: true })
        .filter((d) => d.isDirectory() && d.name !== '_dry_run')
        .map((d) => d.name)
        .find((name) => name.endsWith(`-${trimmed}`) || name.includes(trimmed));
      if (matched) return matched;
    }
    return trimmed;
  }

  if (!fs.existsSync(runsRoot)) {
    throw new Error(`No workspace/runs directory found at ${runsRoot}`);
  }
  const candidates = fs
    .readdirSync(runsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== '_dry_run')
    .map((d) => {
      const fullPath = path.join(runsRoot, d.name);
      const hasStage2 = fs.existsSync(
        path.join(fullPath, 'stages', '02_script', 'output', 'script_draft.json')
      );
      const tsMatch = d.name.match(/-(\d{10,})$/);
      const sortKey = tsMatch ? Number(tsMatch[1]) : fs.statSync(fullPath).mtimeMs;
      return { name: d.name, hasStage2, sortKey };
    })
    .filter((c) => c.hasStage2)
    .sort((a, b) => b.sortKey - a.sortKey || b.name.localeCompare(a.name));

  if (candidates.length === 0) {
    throw new Error(
      `No completed Stage 2 run (stages/02_script/output/script_draft.json) found in ${runsRoot}. Run Stage 2 first via 'npm run cli:stage2 -- <runId>'.`
    );
  }
  return candidates[0].name;
}

function canonicalProsodyBaseLang(tagOrLang: string): string {
  const base = String(tagOrLang || '')
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .split('-')[0];
  if (base === 'nb' || base === 'nn' || base === 'no') return 'no';
  if (base === 'cmn' || base === 'yue' || base === 'zh') return 'zh';
  return base || 'en';
}

/**
 * Queries ECMA-402 / Unicode CLDR (`UTS #35` `Intl.PluralRules`) at runtime to detect whether a
 * BCP-47 locale exhibits dual (`two`) or paucal (`few`) cardinal inflection categories, without
 * hardcoding any language list.
 */
function hasCldrDualOrPaucalCardinals(bcp47Tag: string): boolean {
  if (typeof Intl === 'undefined' || typeof Intl.PluralRules !== 'function') {
    return false;
  }
  try {
    const categories = new Intl.PluralRules(bcp47Tag || 'en', {
      type: 'cardinal',
    }).resolvedOptions().pluralCategories;
    return categories.includes('two') || categories.includes('few');
  } catch {
    return false;
  }
}

/**
 * Queries ECMA-402 / Unicode CLDR (`UTS #35` `Intl.NumberFormat.prototype.formatToParts`) at runtime
 * to resolve the target BCP-47 locale's canonical decimal sign and thousands-grouping separator
 * (ISO 80000-1 §7.3.2) without hardcoding any language list.
 */
function resolveCldrNumberSeparators(bcp47Tag: string): { decimal: string; group: string } {
  if (typeof Intl === 'undefined' || typeof Intl.NumberFormat !== 'function') {
    return { decimal: '.', group: ',' };
  }
  try {
    const parts = new Intl.NumberFormat(bcp47Tag || 'en').formatToParts(10000.5);
    const decimal = parts.find((pt) => pt.type === 'decimal')?.value || '.';
    const group = parts.find((pt) => pt.type === 'group')?.value || ',';
    return { decimal, group };
  } catch {
    return { decimal: '.', group: ',' };
  }
}

const LATIN_QTY_RELATOR_ABBR_RE = /^(?:ca|c|approx|vs|v|cf|incl|excl|max|min)\.$/i;

/**
 * Normalizes raw JSON/API dot-decimal quantities (`4.9` -> `4,9`, `437.6` -> `437,6`, `0.00` -> `0,00`)
 * into the target BCP-47 locale's CLDR decimal sign (`','`) per ISO 80000-1 §7.3.2 & ECMA-402 `Intl.NumberFormat`
 * so neural TTS decoders never verbalize decimal points literally, while preserving multi-dot dates/versions/IPs
 * (`14.09.2026`, `1.2.3`), CLDR dot-grouped thousands (`1.000`, `25.000`), dotted 24-hour clock times (`16.30`,
 * `7.00–16.30`), Layer-3 localized ISO 2145 division/section/clause designators (`prosody.divisions`, `prosody.section`,
 * `prosody.abbreviations`), and uppercase/proper-noun standard or product version identifiers (`NLOD 2.0`, `WFS 2.0`, `Gemini 3.8`).
 */
function normalizeLocaleDecimalSeparators(
  input: string,
  bcp47Tag: string,
  prosody: IcmProsodyLocale | null,
  ui?: Partial<IcmUiLocale> | null
): string {
  const seps = resolveCldrNumberSeparators(bcp47Tag);
  if (seps.decimal !== ',') return input;

  const uiPrefixNouns = [
    ui?.modulePrefix,
    ui?.pillarPrefix,
    ui?.casePrefix,
    ui?.scenarioPrefix,
    ui?.groupPrefix,
  ]
    .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
    .map((w) => w.replace(/\{[a-zA-Z0-9_]+\}/g, ' ').trim().split(/[\s:.,;-]+/)[0] || '')
    .filter((w) => /^[\p{L}-]{2,}$/u.test(w));

  const sectionTokensLower = new Set<string>(
    ['§', '§§', prosody?.section, prosody?.sections, ...(prosody?.divisions || []), ...uiPrefixNouns]
      .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      .map((w) => w.trim().toLocaleLowerCase())
  );
  const approxWordLower = String(prosody?.approximately || '')
    .trim()
    .toLocaleLowerCase();
  const approxAbbrevsLower = new Set<string>(
    Object.entries(prosody?.abbreviations || {})
      .filter(
        ([k, v]) =>
          Boolean(k && v) &&
          Boolean(approxWordLower) &&
          String(v).trim().toLocaleLowerCase() === approxWordLower
      )
      .map(([k]) => String(k).trim().toLocaleLowerCase())
  );
  const clockWordsLower = new Set<string>();
  for (const [k, v] of Object.entries(prosody?.abbreviations || {})) {
    const trimmedKey = String(k || '').trim();
    const trimmedVal = String(v || '').trim();
    if (/^(?:kl|hr|h)\.?$/i.test(trimmedKey) && trimmedVal) {
      clockWordsLower.add(trimmedKey.toLocaleLowerCase());
      clockWordsLower.add(trimmedVal.toLocaleLowerCase());
    }
  }
  const localizedUnitLeadsLower = new Set<string>(
    [
      prosody?.percent,
      prosody?.degrees,
      prosody?.degreesCelsius,
      prosody?.degreesFahrenheit,
      prosody?.decibels,
      prosody?.squareMeters,
      prosody?.cubicMeters,
      prosody?.squareKilometers,
      prosody?.kilograms,
      prosody?.centimeters,
      prosody?.millimeters,
      prosody?.meter,
      prosody?.meters,
      prosody?.micrometers,
      prosody?.gramsPerCm3,
      prosody?.kgPerM3,
      prosody?.kmPerS,
      prosody?.mPerS2,
      prosody?.mPerS,
      prosody?.wattsPerM2,
      prosody?.kwPerKg,
      prosody?.dollarSingular,
      prosody?.dollarPlural,
      ...Object.values(prosody?.magnitudes || {}),
    ]
      .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      .map((w) => w.trim().split(/\s+/)[0].toLocaleLowerCase())
  );
  const abbrDivisionTokensLower = new Set<string>();
  for (const [abbrKey, abbrVal] of Object.entries(prosody?.abbreviations || {})) {
    const trimmedKey = String(abbrKey || '').trim();
    const trimmedVal = String(abbrVal || '').trim();
    const firstWord = trimmedVal.split(/\s+/)[0]?.toLocaleLowerCase();
    if (trimmedKey && firstWord && localizedUnitLeadsLower.has(firstWord)) {
      localizedUnitLeadsLower.add(trimmedKey.toLocaleLowerCase());
      continue;
    }
    const keyLower = trimmedKey.toLocaleLowerCase();
    const valLower = trimmedVal.toLocaleLowerCase();
    if (
      trimmedKey.endsWith('.') &&
      (trimmedKey.match(/\./g) || []).length === 1 &&
      trimmedVal &&
      !/\s/u.test(trimmedVal) &&
      !approxAbbrevsLower.has(keyLower) &&
      !clockWordsLower.has(keyLower) &&
      !clockWordsLower.has(valLower) &&
      !localizedUnitLeadsLower.has(valLower) &&
      !LATIN_QTY_RELATOR_ABBR_RE.test(trimmedKey)
    ) {
      abbrDivisionTokensLower.add(valLower);
    }
  }

  return input.replace(
    /(?<![\p{L}\p{N}.,:/_§@$])(0|[1-9]\d*)\.(\d+)(?![\p{L}\p{N}_@-]|\.\d)/gu,
    (match, intPart: string, fracPart: string, offset: number, fullStr: string) => {
      const str = String(fullStr);
      const numOff = Number(offset);

      // 1. Preserve CLDR dot-grouped thousands (`1.000`, `25.000` when `group === '.'`, or `X.000` integer triads)
      if (
        intPart !== '0' &&
        intPart.length <= 3 &&
        fracPart.length === 3 &&
        (seps.group === '.' || fracPart === '000')
      ) {
        return match;
      }

      // 2. Reject range/code hyphens (`19.–30.07`, `A-4.1`) while allowing unary sign (`-2.5`, `(-0.5)`)
      if (numOff > 0 && /[-–—−+]/.test(str[numOff - 1])) {
        if (numOff - 1 > 0 && !/[\s([{"«“'=<>≤≥±≈:]/.test(str[numOff - 2])) {
          return match;
        }
      }

      const beforeTrim = str.slice(0, numOff).replace(/[ \t]+$/, '');
      const afterSlice = str.slice(numOff + match.length);

      // 3. Preserve dotted 24-hour clock times (`kl. 16.30`, `klokken 16.30`, `7.00–16.30`, `7.00 til 16.30`)
      const intNum = Number(intPart);
      const fracNum = Number(fracPart);
      if (fracPart.length === 2 && intNum >= 0 && intNum <= 23 && fracNum <= 59) {
        const prevClockMatch = beforeTrim.match(/([\p{L}.]+)$/u);
        if (prevClockMatch && clockWordsLower.has(prevClockMatch[1].toLocaleLowerCase())) {
          return match;
        }
        const pairedClockAfter =
          /^(?:[ \t]*[–—-][ \t]*|[ \t]+\p{Ll}{1,5}[ \t]+)(?:[01]?\d|2[0-3])\.(?:00|15|30|45)\b/iu.test(
            afterSlice
          );
        const pairedClockBefore =
          /\b(?:[01]?\d|2[0-3])\.(?:00|15|30|45)(?:[ \t]*[–—-]|[ \t]+\p{Ll}{1,5})$/iu.test(
            beforeTrim
          );
        if (intNum >= 1 && (pairedClockAfter || pairedClockBefore)) {
          return match;
        }
      }

      // Check whether the number is immediately followed by `%`, `°`, or an SI / localized unit
      const hasTrailingQuantityUnit =
        /^[ \t]*(?:%|°[CF]?|dB(?:\(A\))?(?![A-Za-z0-9])|k?m(?:²|³|\^[23])(?![A-Za-z0-9])|(?:km|kg|mg|cm|mm|µm|μm|m|g|ms|s|Hz|kHz|MHz|GHz|kW|MW|GW|W|kWh|MWh|Wh|ppm|ppb|Bq)(?=\.(?:[\s)\]]|$)|[,;:!?)/\s\]]|$))/u.test(
          afterSlice
        ) ||
        (() => {
          const nextTok = afterSlice.match(/^[ \t]+([\p{L}.]+)(?=[.,;:!?)/\s\]]|$)/u);
          return Boolean(nextTok && localizedUnitLeadsLower.has(nextTok[1].toLocaleLowerCase()));
        })();

      // 4. Check preceding word for ISO 2145 division/section designators, structural abbreviations, uppercase acronyms, or proper-noun versions
      const prevWordMatch = beforeTrim.match(/([\p{L}\p{N}.§_-]+)$/u);
      if (prevWordMatch) {
        const prevWord = prevWordMatch[1];
        const prevLower = prevWord.toLocaleLowerCase();
        if (
          prevWord.includes('§') ||
          sectionTokensLower.has(prevLower) ||
          (!hasTrailingQuantityUnit && abbrDivisionTokensLower.has(prevLower))
        ) {
          return match;
        }
        if (prevWord.endsWith('.')) {
          const dotCount = (prevWord.match(/\./g) || []).length;
          if (
            !hasTrailingQuantityUnit &&
            dotCount < 2 &&
            !approxAbbrevsLower.has(prevLower) &&
            !LATIN_QTY_RELATOR_ABBR_RE.test(prevWord)
          ) {
            return match;
          }
        } else if (!hasTrailingQuantityUnit) {
          if (/^(?=.*\p{Lu})[\p{Lu}\p{N}_-]{2,}$/u.test(prevWord)) {
            return match;
          }
          if (/^\p{Lu}[\p{Ll}-]+$/u.test(prevWord)) {
            const prevWordStart = beforeTrim.length - prevWord.length;
            const beforePrevWord = beforeTrim.slice(0, prevWordStart);
            const prevWordAtSentenceStart =
              /^\s*$/u.test(beforePrevWord) ||
              /(?:[.!?]["'”’)\]]*\s+|\n\s*|:\s+)$/u.test(beforePrevWord);
            if (!prevWordAtSentenceStart) {
              return match;
            }
          }
        }
      }

      return `${intPart},${fracPart}`;
    }
  );
}

/**
 * Domain-neutral multilingual prosody & Markdown normalizer for Stage 4 neural TTS (`gemini-3.8-flash-tts`).
 * Preserves `\n\n` paragraph breaks while converting Markdown lead-ins (`**Heading:**` -> `Heading.`) and stripping
 * URLs/footnotes across all 130+ supported TTS languages. Applies symbol/unit/section verbalization using either the
 * built-in English default (`DEFAULT_ICM_LOCALE.prosody`) or a matching Layer 3 `workspace/_config/locale.json` pack,
 * preserving native symbols (`%`, `§`, `°C`, `m²`) untouched for unlocalized non-English languages so the neural TTS
 * engine pronounces them natively without splicing English words into non-English prose.
 */
export function prepareTextForStudioTts(
  text: string,
  langOrLocale?: string | Partial<IcmLocalePack>,
  workspaceRoot?: string
): string {
  const raw = String(text || '');
  if (!raw.trim()) return '';

  let targetTag = '';
  let explicitPack: Partial<IcmLocalePack> | undefined;
  if (langOrLocale && typeof langOrLocale === 'object') {
    explicitPack = langOrLocale;
    targetTag = String(langOrLocale.bcp47 || '');
  } else if (typeof langOrLocale === 'string' && langOrLocale.trim()) {
    targetTag = langOrLocale.trim();
  }
  if (!targetTag) {
    targetTag = inferBcp47LanguageCode(raw);
  }
  const targetBase = canonicalProsodyBaseLang(targetTag);

  let prosody: IcmProsodyLocale | null = null;
  let uiLocale: Partial<IcmUiLocale> | null = null;
  if (explicitPack && explicitPack.prosody) {
    const mergedExplicit = mergeIcmLocalePack(explicitPack);
    prosody = mergedExplicit.prosody;
    if (explicitPack.ui || !/^en(?:-|$)/i.test(mergedExplicit.bcp47) === false) {
      uiLocale = explicitPack.ui || mergedExplicit.ui;
    }
  } else if (workspaceRoot) {
    const wsLocale = loadWorkspaceLocale(workspaceRoot);
    if (wsLocale.hasCustomFile && canonicalProsodyBaseLang(wsLocale.bcp47) === targetBase) {
      prosody = wsLocale.prosody;
      uiLocale = wsLocale.ui;
    }
  }
  if (!prosody && targetBase === 'en') {
    prosody = DEFAULT_ICM_LOCALE.prosody;
    uiLocale = DEFAULT_ICM_LOCALE.ui;
  }

  const withoutFences = raw.replace(/^```[\s\S]*?^```\s*$/gm, ' ');
  let s = sanitizeSpokenScript(withoutFences)
    .replace(/(?<!\!)\[([^\]]+)\]\(mailto:[^\s)]+\)/gi, '$1')
    // Strip parenthetical date-serial registry codes — both standalone `(REG-2020-05-01-42)` and comma/semicolon-joined
    // `(NFPA 72, REG-2020-05-01-42)` -> `(NFPA 72)` — while preserving standalone non-parenthetical codes used as nouns
    .replace(/[ \t]*\(\s*[A-Z]{2,5}-\d{4}-\d{2}-\d{2}-\d+\s*\)/g, '')
    .replace(/(\([^()\r\n]*?)(?:,\s*|;\s*)[A-Z]{2,5}-\d{4}-\d{2}-\d{2}-\d+\s*(?=\))/g, '$1')
    .replace(/\(\s*[A-Z]{2,5}-\d{4}-\d{2}-\d{2}-\d+\s*(?:,\s*|;\s*)(?=[^()\r\n]+\))/g, '(')
    // Convert ATX Markdown headings to clean sentence lines
    .replace(/^\s*#{1,6}\s+([^\r\n]+?)\s*$/gm, (_m, h: string) => {
      const trimmedH = h.replace(/[:\s]+$/, '').trim();
      if (!trimmedH) return '';
      return /[.!?]$/.test(trimmedH) ? trimmedH : `${trimmedH}.`;
    })
    // Convert bold topic lead-ins with trailing colon (**Heading:** or **Heading**:) into crisp sentence pauses
    .replace(/\*\*\s*([^*\r\n]*?\S):\s*\*\*[ \t]*/g, '$1. ')
    .replace(/\*\*\s*([^*\r\n]*?\S)\s*\*\*:[ \t]*/g, '$1. ')
    // Strip Markdown list bullets (preserving line-initial ordinal dates like `25. august 2025`), inline code backticks, and remaining bold/italic wrappers
    .replace(/^\s*(?:[-*+]|\d+\)|\d+\.(?!\s+\p{Ll}))\s+/gmu, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*\*\s*([^*\r\n]+?)\s*\*\*\*/g, (_m, inner: string) => inner.trim())
    .replace(/\*\*\s*([^*\r\n]+?)\s*\*\*/g, (_m, inner: string) => inner.trim())
    .replace(/\*(?!\s)([^*\r\n]+?)\*/g, (_m, inner: string) => inner.trim());

  const separateAcronymHyphenCompounds = (input: string): string =>
    input
      .replace(
        /(?<![\p{L}\p{N}_-])(?<!(?<!-)\/)([\p{Lu}]{2,6})-([\p{Ll}]{2,})(?![\p{L}\p{N}_-]*\d)/gu,
        (full, acro: string, word: string) =>
          acro.slice(-1).toLocaleLowerCase() === word[0].toLocaleLowerCase()
            ? full
            : `${acro} ${word}`
      )
      // Separate lowercase prefix + all-uppercase >=3-letter initialisms (`non-GPAI` -> `non GPAI`, `pre-GPAI` -> `pre GPAI`)
      // so neural TTS spells out the initialism (`G-P-A-I`) instead of coining a pseudo-word (`"non-G-pass"`).
      .replace(
        /(?<![\p{L}\p{N}_-])(non|pre|post|sub|anti|cross|multi|inter|intra|co)-([\p{Lu}]{3,6})(?![\p{L}\p{N}_-])/gu,
        '$1 $2'
      )
      // Separate Titlecase proper-noun + single-letter or numbered phase/stage designator + hyphenated lowercase noun compounds
      // (`Oseberg A-plattformen` -> `Oseberg A plattformen`, `Fase 2-skipene` -> `Fase 2 skipene`)
      // while preserving statutory section numerals (`to A-fire`), measure adjectives (`12-tommers`), and word-initial prefixes (`E-post`).
      .replace(
        /(?<=\b\p{Lu}\p{Ll}{1,24}[ \t]+)(\p{Lu})-([\p{Ll}]{3,})(?![\p{L}\p{N}_-])/gu,
        '$1 $2'
      )
      .replace(
        /\b((?:fase|phase|trinn|steg|stage|del|part|modul|module|kai|jetty|type|klasse|nivå)[ \t]+\d{1,2})-([\p{Ll}]{3,})(?![\p{L}\p{N}_-])/giu,
        '$1 $2'
      );

  // Unwrap parenthesized 2..5 uppercase-letter jurisdiction codes before YYYY/NNNN statutory act serials
  // (`Regulation (EU) 2024/1689` -> `Regulation EU 2024, 1689`, `Decision (CFSP) 2024/28` -> `Decision CFSP 2024, 28`),
  // institutional act series with parenthesized years (`C(2025) 5045 final` -> `C 2025, 5045 final`, `COM(2025) 123` -> `COM 2025, 123`),
  // parliamentary/docket hyphen-serial + slash-year codes (`E-002819/26` -> `E 002819, 26`, `A9-0188/2024` -> `A9 0188, 2024`),
  // and uppercase catalog scheme prefixes (`CELEX:02024R1689-20260727` -> `CELEX 02024R1689, 2026-07-27`)
  // so neural TTS decoders never verbalize literal parentheses, slashes, colons, or dashes on legal act identifiers.
  const unwrapJurisdictionActSerials = (input: string): string =>
    input
      .replace(
        /\(([A-Z]{2,5})\)[ \t]+(19\d{2}|20\d{2})\/(\d{1,5})\b(?![/\p{L}\p{N}-])/gu,
        '$1 $2, $3'
      )
      .replace(
        /(?<![\p{L}\p{N}_-])([A-Z]{1,6})\((19\d{2}|20\d{2})\)[ \t]+(\d{1,6})\b(?![/\p{L}\p{N}-])/gu,
        '$1 $2, $3'
      )
      .replace(
        /(?<![:/\p{L}\p{N}_-])([A-Z]{1,5}\d?)-(\d{3,7})\/(19\d{2}|20\d{2}|\d{2})\b(?![/\p{L}\p{N}-])/gu,
        '$1 $2, $3'
      )
      .replace(
        /(?<![:/\p{L}\p{N}])([A-Z]{3,8}):(?=[A-Z0-9]{4,}\b)/gu,
        '$1 '
      )
      .replace(
        /\b(\d{5}[A-Z]{1,3}\d{3,5})-(19\d{2}|20\d{2})(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\b/g,
        '$1, $2-$3-$4'
      );

  const ROMAN_SUBCLAUSE_LOWER_SET = new Set([
    'ii',
    'iii',
    'iv',
    'vi',
    'vii',
    'viii',
    'ix',
    'xi',
    'xii',
    'xiii',
    'xiv',
    'xv',
  ]);

  const formatStatutorySubclauseToken = (rawInner: string): string => {
    const clean = rawInner.trim();
    if (/^\d+$/.test(clean)) return clean;
    const digitLetter = clean.match(/^(\d{1,2})([a-zA-Z]{1,2})$/);
    if (digitLetter) {
      const letters = digitLetter[2];
      const formattedLetters =
        letters.length === 1
          ? letters.toUpperCase()
          : Array.from(letters.toUpperCase()).join(' ');
      return `${digitLetter[1]} ${formattedLetters}`;
    }
    const lower = clean.toLowerCase();
    if (clean.length === 1 || ROMAN_SUBCLAUSE_LOWER_SET.has(lower)) {
      return clean.toUpperCase();
    }
    return Array.from(clean.toUpperCase()).join(' ');
  };

  // Unwrap statutory/regulatory sub-clauses attached directly to section digits or Roman numerals
  // (`Article 51(1)(b)` -> `Article 51 1 B`, `Article 53(1)(c)–(d)` -> `Article 53 1 C to D`,
  // `Article 50(3)–(5)` -> `Article 50, 3 to 5`, `Article 25(2) and (4)` -> `Article 25 2 and 4`,
  // `36 CFR 2.10(b)(9)` -> `36 CFR 2.10 B 9`, `Annex III(4)` -> `Annex III 4`,
  // `Article 5(1)(ba) and (bb)` -> `Article 5 1 B A and B B`, `Article 99(4)(da)` -> `Article 99 4 D A`)
  // using space separation (with a prosodic comma only on decade bases like `Article 50(2)` -> `Article 50, 2`
  // so `"fifty"` + `"two"` never fuses into `"fifty-two"`) while preserving `f(x)`, `dB(A)`, and `401(k)`.
  const unwrapAttachedStatutorySubclauses = (input: string, rangeToWord?: string): string => {
    const joinRange = rangeToWord && rangeToWord.trim() ? ` ${rangeToWord.trim()} ` : '–';
    return input.replace(
      /(?:(?<![\p{L}\p{N}_+])(\d+(?:[.-]\d+)*)|(?<=^|[\s([{"«“])(X{0,2}(?:IX|IV|V?I{1,3})|X{1,3}))((?:\((?:\d{1,3}|\d{1,2}[a-zA-Z]{1,2}|[a-zA-Z]{1,4})\)){1,5})(?:[ \t]*[–—-][ \t]*\((\d{1,3}|\d{1,2}[a-zA-Z]{1,2}|[a-zA-Z]{1,4})\))?(?:([ \t]+\p{Ll}{1,5}[ \t]+)\((\d{1,3}|[a-z]{1,3})\))?(?![\p{L}\p{N}_(])/gu,
      (
        full,
        digitBase: string | undefined,
        romanBase: string | undefined,
        chain: string,
        rangeEnd: string | undefined,
        coordJoiner: string | undefined,
        coordSub: string | undefined,
        offset: number,
        fullStr: string
      ) => {
        const base = digitBase ?? romanBase ?? '';
        if (!base) return full;
        const rawParts = Array.from(chain.matchAll(/\(([^()]+)\)/g), (m) => m[1].trim());
        if (rawParts.length === 0) return full;

        const allCheck = rangeEnd ? [...rawParts, rangeEnd.trim()] : rawParts;
        for (const pt of allCheck) {
          if (/^[A-Z]{2,}$/.test(pt)) return full;
          if (/^[A-Z]$/.test(pt) && rawParts.length < 2) return full;
        }

        // Preserve standalone retirement/plan codes like `a 401(k) plan` (bare integer + single lowercase letter
        // with no range and no preceding `§`, abbreviation dot, or >=3-letter capitalized statutory lead).
        if (
          digitBase &&
          /^\d+$/.test(digitBase) &&
          rawParts.length === 1 &&
          !rangeEnd &&
          !coordSub &&
          /^[a-z]$/.test(rawParts[0])
        ) {
          const beforeSlice = String(fullStr).slice(Math.max(0, Number(offset) - 56), Number(offset));
          const hasStatutoryContext =
            /§/.test(beforeSlice) ||
            /\p{L}\.[ \t]*$/u.test(beforeSlice) ||
            /\b\p{Lu}[\p{L}-]{2,}\b/u.test(beforeSlice);
          if (!hasStatutoryContext) return full;
        }

        const formattedChain = rawParts.map(formatStatutorySubclauseToken).join(' ');
        const withRange = rangeEnd
          ? `${formattedChain}${joinRange}${formatStatutorySubclauseToken(rangeEnd)}`
          : formattedChain;
        const withCoord =
          coordJoiner && coordSub
            ? `${withRange}${coordJoiner}${formatStatutorySubclauseToken(coordSub)}`
            : withRange;
        const needsDecadeUnitBoundary =
          Boolean(digitBase && /^[2-9]0$/.test(digitBase)) && /^[1-9]\b/.test(withCoord);
        return needsDecadeUnitBoundary ? `${base}, ${withCoord}` : `${base} ${withCoord}`;
      }
    );
  };

  // Convert slash separators between paired labeled identifiers (`<label> <id> / <label> <id>`, e.g. parcel, registry,
  // or clause pairs) into a clean prosodic comma pause so neural TTS never verbalizes standalone `/` literally,
  // while leaving fractions (`60/72`), ratios, URLs, and unit rates (`m/s`, `400 kr/mnd`) untouched.
  const replacePairedIdentifierSlashes = (input: string): string =>
    input.replace(
      /([\p{L}][\p{L}.]*[ \t]+\d(?:[\p{L}\p{N}-]*[\p{L}\p{N}])?)[ \t]*\/[ \t]*(?=[\p{L}][\p{L}.]*[ \t]+\d)/gu,
      '$1, '
    );

  // Separate hyphenated uppercase technical/scenario/standard codes with trailing dot-decimals
  // (`SSP3-7.0` -> `SSP3 7,0` / `SSP3 7.0`, `RCP-8.5` -> `RCP 8,5`) so neural TTS never verbalizes `-` as a dash/hyphen word,
  // while preserving single-letter ISO annex clauses (`A-4.1`), statute sections (`§ 4-1`), and multi-segment dates.
  const separateTechnicalCodeHyphenDecimals = (input: string): string => {
    const decChar = resolveCldrNumberSeparators(targetTag).decimal;
    return input.replace(
      /(?<![\p{L}\p{N}_-])([\p{Lu}]{2,6}\d{0,2})-(\d+)\.(\d+)(?![\p{L}\p{N}_-]|\.\d)/gu,
      (_m, code: string, intP: string, fracP: string) => `${code} ${intP}${decChar}${fracP}`
    );
  };

  s = unwrapJurisdictionActSerials(s);
  s = unwrapAttachedStatutorySubclauses(s, prosody?.to);
  s = replacePairedIdentifierSlashes(s);
  s = separateTechnicalCodeHyphenDecimals(s);

  if (!prosody) {
    s = s.replace(
      /(?<![\p{L}\p{N}-])\b(\d{1,4})-(0\d{1,5})\b(?![-\p{L}\p{N}])/gu,
      (_m, pre: string, zSeq: string) => `${pre}, ${Array.from(zSeq).join(' ')}`
    );
    s = normalizeLocaleDecimalSeparators(s, targetTag, null);
    s = separateAcronymHyphenCompounds(s);
    s = unwrapUtteranceFinalParenthetical(s);
    return s
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]*\r?\n[ \t]*/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  const p = prosody;
  const cardinalsMap =
    p.cardinals && typeof p.cardinals === 'object' ? p.cardinals : {};
  const resolveCardinal = (numStr: string): string | null => {
    const cleanNum = String(numStr || '').trim();
    if (Object.prototype.hasOwnProperty.call(cardinalsMap, cleanNum) && cardinalsMap[cleanNum]) {
      return cardinalsMap[cleanNum];
    }
    if (!/^\d+$/.test(cleanNum)) return null;
    const n = Number(cleanNum);
    if (n >= 21 && n <= 99) {
      const tensWord = cardinalsMap[String(Math.floor(n / 10) * 10)];
      const unitWord = cardinalsMap[String(n % 10)];
      if (!tensWord || !unitWord) return null;
      const joiner = typeof p.cardinalTensJoiner === 'string' ? p.cardinalTensJoiner : '';
      return p.cardinalUnitBeforeTen
        ? `${unitWord}${joiner}${tensWord}`
        : `${tensWord}${joiner}${unitWord}`;
    }
    if (n >= 100 && n <= 999) {
      const hundreds = Math.floor(n / 100);
      const rem = n % 100;
      let hundredsWord = cardinalsMap[String(hundreds * 100)] || '';
      if (!hundredsWord && hundreds > 1 && cardinalsMap[String(hundreds)]) {
        for (let k = 2; k <= 9 && !hundredsWord; k++) {
          const ck = cardinalsMap[String(k)];
          const ck100 = cardinalsMap[String(k * 100)];
          if (!ck || !ck100) continue;
          if (ck100.toLowerCase().startsWith(`${ck.toLowerCase()} `)) {
            hundredsWord = `${cardinalsMap[String(hundreds)]} ${ck100.slice(ck.length).trim()}`;
          } else if (ck100.toLowerCase().startsWith(ck.toLowerCase())) {
            hundredsWord = `${cardinalsMap[String(hundreds)]}${ck100.slice(ck.length)}`;
          }
        }
      }
      if (!hundredsWord && cardinalsMap['100']) {
        const c100 = cardinalsMap['100'];
        const c1 = String(cardinalsMap['1'] || '');
        if (hundreds === 1) {
          hundredsWord = c100;
        } else if (cardinalsMap[String(hundreds)]) {
          const ch = cardinalsMap[String(hundreds)];
          const c100Lower = c100.toLowerCase();
          const c1Lower = c1.toLowerCase();
          const firstSpace = c100.search(/\s/);
          if (c1Lower && c100Lower.startsWith(`${c1Lower} `)) {
            hundredsWord = `${ch} ${c100.slice(c1.length).trim()}`;
          } else if (c1Lower && c100Lower.startsWith(c1Lower)) {
            hundredsWord = `${ch}${c100.slice(c1.length)}`;
          } else if (
            c1Lower.length >= 4 &&
            firstSpace < 0 &&
            c100Lower.startsWith(c1Lower.slice(0, -1)) &&
            c100.length > c1Lower.length
          ) {
            // Fused compound where '100' drops the final char of '1' in attributive position
            hundredsWord = `${ch}${c100.slice(c1Lower.length - 1)}`;
          } else if (c1Lower.length >= 3 && firstSpace > 0) {
            const firstTok = c100Lower.slice(0, firstSpace);
            let common = 0;
            while (
              common < c1Lower.length &&
              common < firstTok.length &&
              c1Lower[common] === firstTok[common]
            ) {
              common++;
            }
            if (common >= Math.max(2, Math.max(c1Lower.length, firstTok.length) - 2)) {
              hundredsWord = `${ch} ${c100.slice(firstSpace).trim()}`;
            } else {
              hundredsWord = `${ch} ${c100}`;
            }
          } else {
            hundredsWord = `${ch} ${c100}`;
          }
        }
      }
      if (!hundredsWord) return null;
      if (rem === 0) return hundredsWord;
      const remWord = resolveCardinal(String(rem));
      const hundredJoiner =
        typeof p.cardinalHundredJoiner === 'string' && p.cardinalHundredJoiner.length > 0
          ? p.cardinalHundredJoiner
          : ' ';
      return remWord ? `${hundredsWord}${hundredJoiner}${remWord}` : null;
    }
    return null;
  };
  const canVerbalizeProseCardinals =
    Object.keys(cardinalsMap).length > 0 &&
    p.cardinalsInflect !== true &&
    !hasCldrDualOrPaucalCardinals(targetTag);
  const resolveClockHourMinuteSpoken = (hhStr: string, mmStr: string): string | null => {
    if (!canVerbalizeProseCardinals) return null;
    const hourWord = resolveCardinal(String(Number(hhStr)));
    if (!hourWord) return null;
    let minWord: string | null = null;
    if (mmStr.startsWith('0')) {
      const zeroWord = cardinalsMap['0'];
      const unitWord = resolveCardinal(mmStr.slice(1));
      minWord = zeroWord && unitWord ? `${zeroWord} ${unitWord}` : null;
    } else {
      minWord = resolveCardinal(mmStr);
    }
    return minWord ? `${hourWord} ${minWord}` : null;
  };
  const abbrClockTokensLower = new Set<string>(
    Object.entries(p.abbreviations || {})
      .flatMap(([k, v]) => [String(k || '').trim(), String(v || '').trim()])
      .filter(Boolean)
      .map((tok) => tok.toLocaleLowerCase())
  );
  const expandSectionNumeral = (tok: string): string => {
    const clean = String(tok || '').trim();
    const direct = resolveCardinal(clean);
    if (direct) {
      return direct;
    }
    const chapLetterHyph = clean.match(/^(\d+)(\s*[A-Za-z])[-–](\d+)([A-Za-z]?)$/);
    if (chapLetterHyph) {
      const left = resolveCardinal(chapLetterHyph[1]);
      const right = resolveCardinal(chapLetterHyph[3]);
      if (left || right) {
        const suffix = chapLetterHyph[4] ? ` ${chapLetterHyph[4]}` : '';
        return `${left || chapLetterHyph[1]}${chapLetterHyph[2]}-${right || chapLetterHyph[3]}${suffix}`;
      }
    }
    const hyph = clean.match(/^(\d+)[-–](\d+)([A-Za-z]?)$/);
    if (hyph) {
      const left = resolveCardinal(hyph[1]);
      const right = resolveCardinal(hyph[2]);
      if (left && right) {
        const suffix = hyph[3] ? ` ${hyph[3]}` : '';
        return `${left}-${right}${suffix}`;
      }
    }
    const numWithSuffix = clean.match(/^(\d+)([A-Za-z])$/);
    if (numWithSuffix) {
      const baseWord = resolveCardinal(numWithSuffix[1]);
      if (baseWord) {
        return `${baseWord} ${numWithSuffix[2]}`;
      }
    }
    return clean;
  };

  // Expand section symbols and labels (preserving hyphenated compound identifiers like <N>-<M>)
  const escapedToWord = (p.to || 'to').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedSectionWord = (p.section || 'section').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const escapedSectionsWord = (p.sections || 'sections').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const formatSectionLead = (
    baseWord: string,
    matchedLead: string,
    fullStr: string,
    offset: number
  ): string => {
    const word = String(baseWord || '');
    if (!word) return word;
    const startsUppercase = /^\p{Lu}/u.test(matchedLead);
    const atStringStart =
      offset === 0 || (offset <= 64 && /^\s*$/u.test(fullStr.slice(0, offset)));
    const preceding = fullStr.slice(Math.max(0, offset - 32), offset);
    const atSentenceStart =
      atStringStart || /(?:[.!?]["'”’)\]]*\s+|\n\s*|:\s+)$/u.test(preceding);
    if (startsUppercase || (matchedLead.startsWith('§') && atSentenceStart)) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }
    return word;
  };
  const secTokPat = '\\d+(?:[A-Za-z]|\\s+[A-Z](?=-\\d))?(?:-\\d+[A-Za-z]?)?';
  s = s
    .replace(
      new RegExp(
        `(§§|\\b${escapedSectionsWord})\\s*(${secTokPat})(?:\\s*[–—]\\s*|\\s+-\\s+|\\s+${escapedToWord}\\s+)(${secTokPat})`,
        'giu'
      ),
      (_m, lead: string, a: string, b: string, offset: number, str: string) =>
        `${formatSectionLead(p.sections, lead, String(str), Number(offset))} ${expandSectionNumeral(a)} ${p.to} ${expandSectionNumeral(b)}`
    )
    .replace(
      new RegExp(
        `(§|\\b${escapedSectionWord})\\s*(${secTokPat})(?:\\s*[–—]\\s*|\\s+-\\s+|\\s+${escapedToWord}\\s+)(${secTokPat})`,
        'giu'
      ),
      (_m, lead: string, a: string, b: string, offset: number, str: string) =>
        `${formatSectionLead(p.section, lead, String(str), Number(offset))} ${expandSectionNumeral(a)} ${p.to} ${expandSectionNumeral(b)}`
    )
    .replace(
      new RegExp(
        `(§§|\\b${escapedSectionsWord})\\s*(${secTokPat}(?:\\s*,\\s+${secTokPat})*(?:(?:\\s*,)?\\s+[\\p{Ll}]{1,5}\\s+${secTokPat}|\\s*,\\s+${secTokPat}))\\b(?![.,]\\d|[A-Za-z])`,
        'giu'
      ),
      (_m, lead: string, listPart: string, offset: number, str: string) => {
        const expandedList = String(listPart).replace(new RegExp(secTokPat, 'g'), (tok) =>
          expandSectionNumeral(tok)
        );
        return `${formatSectionLead(p.sections, lead, String(str), Number(offset))} ${expandedList}`;
      }
    )
    .replace(/§§\s*(\d+)-(\d+)\b/g, (full, a, b, offset, str) => {
      const fullStr = String(str);
      const numOffset = Number(offset);
      const before = fullStr.slice(Math.max(0, numOffset - 28), numOffset);
      const rest = fullStr.slice(numOffset + full.length);
      const secsWord = formatSectionLead(p.sections, '§§', fullStr, numOffset);
      if (
        /\b(?:[\p{Lu}]{2,8}\s*\d+|[\p{L}]{2,6}\.)\s*$/u.test(before) ||
        /^\s*(?:,|[^\d\s,.]{1,8}\s+)\d+-/u.test(rest) ||
        Number(a) >= Number(b)
      ) {
        return `${secsWord} ${expandSectionNumeral(`${a}-${b}`)}`;
      }
      return `${secsWord} ${expandSectionNumeral(a)} ${p.to} ${expandSectionNumeral(b)}`;
    })
    .replace(
      new RegExp(`(§§|\\b${escapedSectionsWord})\\s*(${secTokPat})\\b(?![.,]\\d|[A-Za-z])`, 'giu'),
      (_m, lead: string, n: string, offset: number, str: string) =>
        `${formatSectionLead(p.sections, lead, String(str), Number(offset))} ${expandSectionNumeral(n)}`
    )
    .replace(
      new RegExp(`(§|\\b${escapedSectionWord})\\s*(${secTokPat})\\b(?![.,]\\d|[A-Za-z])`, 'giu'),
      (_m, lead: string, n: string, offset: number, str: string) =>
        `${formatSectionLead(p.section, lead, String(str), Number(offset))} ${expandSectionNumeral(n)}`
    )
    .replace(
      /§§\s*(?=\d)/g,
      (_m, offset: number, str: string) =>
        `${formatSectionLead(p.sections, '§§', String(str), Number(offset))} `
    )
    .replace(
      /§\s*(?=\d)/g,
      (_m, offset: number, str: string) =>
        `${formatSectionLead(p.section, '§', String(str), Number(offset))} `
    )
    // ISO 8601-1 §5.3.1 24-hour clock times & intervals (`hh:mm–hh:mm`, `07:00 <to|and> 16:30`, or standalone `07:00` / `16:30`),
    // verbalizing non-zero-minute 24-hour clock tokens (`16:30` -> `<cardinal 16> <cardinal 30>`, `08:05` -> `<8> <0> <5>`) when
    // invariant locale cardinals are present so neural TTS decoders never misconvert 24-hour `:15/:30/:45` times into off-by-one
    // 12-hour half-hour idioms (e.g. `16:30` -> `"halv fire"` = `15:30`), and stripping leading zero on `01:00..09:00`
    .replace(
      /\b((?:[01]?\d|2[0-3]):[0-5]\d)\s*[–—]\s*((?:[01]?\d|2[0-3]):[0-5]\d)\b/g,
      (_m, a: string, b: string) =>
        a.includes(':') && (a.length >= 5 || b.length >= 5) ? `${a} ${p.to} ${b}` : _m
    )
    // Expand 4-digit calendar, planning, and academic/fiscal year spans (`2021–2025`, `(2026–2027)`, `2021-2025`, `2026/2027`, `2026/27`)
    .replace(
      /\b(1\d{3}|20\d{2})\s*[–—]\s*(1\d{3}|20\d{2})\b/g,
      (full, a: string, b: string) => {
        const y1 = Number(a);
        const y2 = Number(b);
        return y2 > y1 && y2 - y1 <= 200 ? `${a} ${p.to} ${b}` : full;
      }
    )
    .replace(
      /(?<![\p{L}\p{N}-])\b(1\d{3}|20\d{2})-(1\d{3}|20\d{2})\b(?![\p{L}\p{N}-])/gu,
      (full, a: string, b: string) => {
        const y1 = Number(a);
        const y2 = Number(b);
        return y2 > y1 && y2 - y1 <= 200 ? `${a} ${p.to} ${b}` : full;
      }
    )
    .replace(
      /(?<![:/\p{L}\p{N}-])\b(19\d{2}|20\d{2})\/(19\d{2}|20\d{2}|\d{2,5})\b(?![:/\p{L}\p{N}-])/gu,
      (full, a: string, b: string) => {
        const y1 = Number(a);
        if (b.length === 2 || b.length === 4) {
          const y2 = b.length === 2 ? Math.floor(y1 / 100) * 100 + Number(b) : Number(b);
          if (y2 === y1 + 1) {
            return `${a} ${p.to} ${y2}`;
          }
        }
        if (b.length >= 3 && !(y1 % 100 === 0 && Number(b) % 100 === 0)) {
          return `${a}, ${b}`;
        }
        return full;
      }
    )
    // Expand dotted ordinal day ranges before month/word tokens (`19.–30. juli` -> `19. til 30. juli`, `3.–7. Oktober` -> `3. bis 7. Oktober`),
    // letter-suffixed parcel/unit en-dash ranges (`1a–1b`, `2A–2C`), and 1..3-digit numeric ranges (collapsing degenerate `29–29` -> `29`)
    .replace(/\b(\d{1,2}\.)\s*[–—]\s*(\d{1,2}\.)(?=\s+\p{L})/gu, (_m, a: string, b: string) =>
      a === b ? a : `${a} ${p.to} ${b}`
    )
    .replace(/\b(\d{1,3}[A-Za-z])\s*[–—]\s*(\d{1,3}[A-Za-z])\b/g, (_m, a, b) =>
      a === b ? a : `${a} ${p.to} ${b}`
    )
    .replace(/\b(\d{1,3})\s*[–—]\s*(\d{1,3})\b/g, (_m, a, b) =>
      a === b ? a : `${a} ${p.to} ${b}`
    )
    .replace(
      /(?<![:\p{L}\p{N}.-])\b([01]\d|2[0-3]):(0[1-9]|[1-5]\d)\b(?![:\p{L}\p{N}-])/gu,
      (match, hh: string, mm: string, offset: number, fullStr: string) => {
        if (hh === '16' && mm === '10') {
          const numOff = Number(offset);
          const ctx = String(fullStr).slice(
            Math.max(0, numOff - 24),
            numOff + match.length + 24
          );
          if (/\b(?:aspect|ratio|display|screen|monitor|format|px)\b/i.test(ctx)) {
            return match;
          }
        }
        return resolveClockHourMinuteSpoken(hh, mm) || match;
      }
    )
    .replace(
      /(?<![:\p{L}\p{N}.-])\b([1-9]):(0[1-9]|[1-5]\d)\b(?![:\p{L}\p{N}-])/gu,
      (match, h: string, mm: string, offset: number, fullStr: string) => {
        const str = String(fullStr);
        const numOff = Number(offset);
        const beforeTrim = str.slice(0, numOff).replace(/[ \t]+$/, '');
        const afterSlice = str.slice(numOff + match.length);
        const prevTokMatch = beforeTrim.match(/([\p{L}.]+)$/u);
        const hasClockPrefix = Boolean(
          prevTokMatch && abbrClockTokensLower.has(prevTokMatch[1].toLocaleLowerCase())
        );
        const pairedWithClockAfter = new RegExp(
          `^[ \\t]+${escapedToWord}[ \\t]+(?:(?:[01]\\d|2[0-3]):[0-5]\\d|\\p{L}+)`,
          'iu'
        ).test(afterSlice);
        const pairedWithClockBefore = new RegExp(
          `(?:[01]?\\d|2[0-3]):00[ \\t]+${escapedToWord}$`,
          'iu'
        ).test(beforeTrim);
        if (!hasClockPrefix && !pairedWithClockAfter && !pairedWithClockBefore) {
          return match;
        }
        return resolveClockHourMinuteSpoken(h, mm) || match;
      }
    )
    .replace(/(?<![:\p{L}\p{N}-])\b0([1-9]:[0-5]\d)\b(?![:\p{L}\p{N}-])/gu, '$1');

  // Expand zero-padded hyphenated serial/component identifiers (`59-001` -> `59, null null en` / `59, 0 0 1`)
  // so neural TTS never reads the hyphen as subtraction (`minus`) and never fuses `59 001` as 59,001.
  const hasAllDigitWordsForSerial = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].every((d) =>
    Boolean(cardinalsMap[d])
  );
  s = s.replace(
    /(?<![\p{L}\p{N}-])\b(\d{1,4})-(0\d{1,5})\b(?![-\p{L}\p{N}])/gu,
    (_m, prefix: string, zeroSeq: string) => {
      const spokenZeroSeq = hasAllDigitWordsForSerial
        ? Array.from(zeroSeq, (d) => cardinalsMap[d]).join(' ')
        : Array.from(zeroSeq).join(' ');
      return `${prefix}, ${spokenZeroSeq}`;
    }
  );

  // Expand hash-prefixed item/ordinal designators (`#13`, `(#13)`) using Layer 3 localized number word
  // (`prosody.numberSign`, `prosody.abbreviations["nr."|"no."]`, or `prosody.divisions` fallback) so TTS never reads `#13` as bare digits `"1 3"`.
  const localizedNumberWord = (() => {
    if (typeof p.numberSign === 'string' && p.numberSign.trim()) {
      return p.numberSign.trim();
    }
    for (const [ak, av] of Object.entries(p.abbreviations || {})) {
      const cleanK = String(ak || '').trim();
      const cleanV = String(av || '').trim();
      if (cleanV && /^(?:nr|no|núm|num)\.?$|^n[°º]$/i.test(cleanK)) {
        return cleanV;
      }
    }
    const defDivLen = DEFAULT_ICM_LOCALE.prosody.divisions?.length || 16;
    if (Array.isArray(p.divisions) && p.divisions.length === defDivLen) {
      const tailDiv = String(p.divisions[defDivLen - 1] || '').trim();
      if (tailDiv) return tailDiv;
    }
    return targetBase === 'en' ? 'number' : '';
  })();
  if (localizedNumberWord) {
    s = s.replace(
      /(?<=^|[\s([{"«“])#(\d{1,6})\b(?![\p{L}\p{N}_-])/gu,
      (_m, digits: string) => {
        const n = Number(digits);
        const spokenNum =
          canVerbalizeProseCardinals &&
          !digits.startsWith('0') &&
          n >= 1 &&
          n <= 99 &&
          (n !== 1 || p.cardinalOneInvariant)
            ? resolveCardinal(String(n)) || digits
            : digits;
        return `${localizedNumberWord} ${spokenNum}`;
      }
    );
  }

  // Normalize raw JSON/API dot-decimal quantities (`4.9` -> `4,9`, `437.6` -> `437,6`) to CLDR comma decimals
  // for comma-decimal BCP-47 locales before `%`, abbreviation, and unit verbalization (ISO 80000-1 §7.3.2 & ISO 2145).
  s = normalizeLocaleDecimalSeparators(s, targetTag, p, uiLocale);

  // Expand unary minus before signed temperatures, percentages, and physical/industrial units
  // (`-26 °C` -> `minus 26 °C` -> `minus tjueseks grader celsius`) without touching hyphenated ranges or codes
  if (typeof p.minus === 'string' && p.minus.trim()) {
    const minusWord = p.minus.trim();
    s = s.replace(
      /(?<=^|[\s([{"«“:=])[-−](\d+(?:[.,]\d+)?)(?=\s*(?:%|°[CF]\b|(?:barg|bar|km|m|cm|mm|kg|g|kW|MW|GW|kWh|MWh|GWh|dB)\b))/gu,
      (_m, num: string) => `${minusWord} ${num}`
    );
  }

  // Expand percentages, inequalities, and temperatures
  s = s
    .replace(/(\d+(?:[.,]\d+)?)\s*%/g, (_m, n) => `${n} ${p.percent}`)
    .replace(/≤\s*(\d)/g, (_m, d) => `${p.atMost} ${d}`)
    .replace(/≥\s*(\d)/g, (_m, d) => `${p.atLeast} ${d}`)
    .replace(/≤/g, ` ${p.lessOrEqual} `)
    .replace(/≥/g, ` ${p.greaterOrEqual} `)
    .replace(/±/g, ` ${p.plusOrMinus} `)
    .replace(/≈/g, ` ${p.approximately} `)
    .replace(/°C\b/g, ` ${p.degreesCelsius}`)
    .replace(/°F\b/g, ` ${p.degreesFahrenheit}`);

  // Verbalize IETF RFC 5322 §3.4.1 `addr-spec` email addresses (`local.part@sub.domain.tld`) into
  // whitespace-separated spoken words (`local <dot> part <atSign> sub <dot> domain <dot> tld`) so
  // neural TTS BPE tokenizers never compress or corrupt interior multi-label DNS segments.
  if (typeof p.atSign === 'string' && p.atSign.trim() && typeof p.dot === 'string' && p.dot.trim()) {
    const atWord = p.atSign.trim();
    const dotWord = p.dot.trim();
    s = s.replace(
      /(?<![\p{L}\p{N}._%+-])([\p{L}\p{N}_%+-]+(?:\.[\p{L}\p{N}_%+-]+)*)@([\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)(?![\p{L}\p{N}-])/gu,
      (_m, localPart: string, domainPart: string) => {
        const spokenLocal = localPart.split('.').join(` ${dotWord} `);
        const spokenDomain = domainPart.split('.').join(` ${dotWord} `);
        return `${spokenLocal} ${atWord} ${spokenDomain}`;
      }
    );
  }

  // Expand configured locale abbreviations (longest keys first)
  const abbrEntries = Object.entries(p.abbreviations || {})
    .filter(([k, v]) => Boolean(k && v))
    .sort((a, b) => b[0].length - a[0].length);
  for (const [abbr, expansion] of abbrEntries) {
    const escaped = abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const leadBoundary = /^[\p{L}\p{N}]/u.test(abbr) ? '(?<![\\p{L}\\p{N}])' : '';
    const re = new RegExp(`${leadBoundary}${escaped}(?=\\s|$|[/),;:!?\\]])`, 'giu');
    const preserveLineFinalDot = abbr.endsWith('.') && !/[.!?]$/.test(expansion);
    const isBareStParliamentaryCollision =
      /^st\.$/i.test(abbr.trim()) && /storting/i.test(expansion);
    s = s.replace(re, (match, offset: number, fullStr: string) => {
      if (isBareStParliamentaryCollision) {
        const prev = fullStr.slice(Math.max(0, offset - 10), offset);
        if (/\bmeld\.\s*$/i.test(prev)) {
          return 'til Stortinget';
        }
      }
      if (preserveLineFinalDot) {
        const after = fullStr.slice(offset + match.length);
        if (/^[ \t]*(?:$|\r?\n)/.test(after)) {
          return `${expansion}.`;
        }
      }
      return expansion;
    });
  }

  // Apply W3C Pronunciation Lexicon Specification (PLS 1.0) `<grapheme> -> <alias>` substitutions when configured
  const lexiconEntries = Object.entries(p.lexicon || {})
    .filter(([k, v]) => Boolean(k && v))
    .sort((a, b) => b[0].length - a[0].length);
  for (const [grapheme, alias] of lexiconEntries) {
    const escaped = grapheme.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const leadBoundary = /^[\p{L}\p{N}]/u.test(grapheme) ? '(?<![\\p{L}\\p{N}])' : '';
    const tailBoundary = /[\p{L}\p{N}]$/u.test(grapheme) ? '(?![\\p{L}\\p{N}])' : '';
    const flags = /\p{Lu}/u.test(grapheme) ? 'gu' : 'giu';
    s = s.replace(new RegExp(`${leadBoundary}${escaped}${tailBoundary}`, flags), alias);
  }

  // Expand compound word slashes (e.g. "foam-/water" -> "foam- or water", "washer/dryer" -> "washer or dryer")
  if (p.or && p.or.trim()) {
    const orWord = p.or.trim();
    s = s
      .replace(/([\p{L}]{2,})-\/([\p{L}]{2,})/gu, (_m, a: string, b: string) => `${a}- ${orWord} ${b}`)
      .replace(
        /(?<![:/\p{L}\p{N}$.])([\p{L}]{3,})\/([\p{L}]{3,})(?![/\p{L}\p{N}])/gu,
        (_m, a: string, b: string) => `${a} ${orWord} ${b}`
      );
  }

  // Separate uppercase acronym-hyphenated lowercase compounds (e.g. "API-key" -> "API key") for cleaner TTS prosody
  s = separateAcronymHyphenCompounds(s);

  // Disambiguate all-uppercase parenthetical defining initialisms (`word1 [conj] word2 ... (ABC)`) when the
  // exact letter sequence also appears as a Titlecase word (`Abc`) in the same passage (case-only proper-noun homograph),
  // expanding `ABC` -> `A-B-C` so neural TTS spells out the initialism instead of reading the proper-noun homograph.
  const homographInitialisms = new Set<string>();
  for (const m of s.matchAll(/\(([\p{Lu}]{2,5})\)/gu)) {
    const acro = m[1];
    if (homographInitialisms.has(acro)) continue;
    const titleHomograph = `${acro[0]}${acro.slice(1).toLowerCase()}`;
    const escapedHomograph = titleHomograph.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!new RegExp(`(?<![\\p{L}\\p{N}])${escapedHomograph}(?![\\p{L}\\p{N}])`, 'gu').test(s)) {
      continue;
    }
    const matchIdx = m.index ?? 0;
    const leadText = s.slice(Math.max(0, matchIdx - 120), matchIdx);
    const clauseTail = leadText.split(/[.!?:;,\n()[\]]/).pop() || '';
    const words = Array.from(clauseTail.matchAll(/[\p{L}][\p{L}-]*/gu), (wm) => wm[0]);
    if (words.length < acro.length) continue;

    let pos = acro.length - 1;
    let skippedShort = 0;
    for (let wIdx = words.length - 1; wIdx >= 0 && pos >= 0; wIdx--) {
      const w = words[wIdx];
      if (w[0].toLocaleUpperCase() === acro[pos].toLocaleUpperCase()) {
        pos--;
        skippedShort = 0;
      } else if (pos < acro.length - 1 && /^\p{Ll}{1,3}$/u.test(w) && skippedShort < 2) {
        skippedShort++;
      } else {
        break;
      }
    }
    if (pos < 0) {
      homographInitialisms.add(acro);
    }
  }
  for (const acro of homographInitialisms) {
    const escapedAcro = acro.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hyphenated = Array.from(acro).join('-');
    s = s.replace(
      new RegExp(`(?<![\\p{L}\\p{N}-])${escapedAcro}(?![\\p{L}\\p{N}-])`, 'gu'),
      hyphenated
    );
  }

  // Expand Norwegian registry all-caps dotless `AVD` (`NORTHERN LIGHTS JV DA AVD RONG` -> `... avdeling RONG`)
  if (targetBase === 'nb' || targetBase === 'nn' || targetBase === 'no') {
    s = s.replace(/\bAVD\b(?=[ \t]+\p{Lu}{2,})/gu, 'avdeling');
  }

  // Convert bare numeric cadastral parcel lists (`parcellene 241/180, 241/237 og 241/257` or `gårdsnummer eller bruksnummer 241/194`)
  // into prosodic comma pauses (`241, 180`) only when directly governed by a cadastral lead noun (preserving `har 60/72 svar` ratios).
  s = s.replace(
    /(\b(?:(?:gårdsnummer|gnr\.?)[ \t]*(?:\/|,|[ \t]+(?:eller|og))[ \t]*(?:bruksnummer|bnr\.?)|parsell(?:er|ene|en)?|parcell(?:er|ene|en)?|matrikkelnummer)\b[ \t:]*)(\d{1,5}\/\d{1,5}(?:(?:[ \t]*,[ \t]*|[ \t]+(?:og|eller|and|or)[ \t]+)\d{1,5}\/\d{1,5})*)(?![/.\d-])/giu,
    (_m, lead: string, list: string) => `${lead}${list.replace(/(\d{1,5})\/(\d{1,5})/g, '$1, $2')}`
  );

  // Verbalize Roman numeral division/criterion numbers (`kapittel VIII` -> `kapittel åtte`, `kulturkriterium (iii)` -> `kulturkriterium tre`)
  // when a full non-inflecting Layer 3 cardinal pack is active
  if (canVerbalizeProseCardinals) {
    const romanMap: Record<string, string> = {
      i: '1',
      ii: '2',
      iii: '3',
      iv: '4',
      v: '5',
      vi: '6',
      vii: '7',
      viii: '8',
      ix: '9',
      x: '10',
      xi: '11',
      xii: '12',
    };
    s = s.replace(
      /(\b[\p{L}-]*(?:kriteri\w*|criteri\w*))[ \t]+\((i|ii|iii|iv|v|vi|vii|viii|ix|x)\)/giu,
      (full, noun: string, rom: string) => {
        const num = romanMap[rom.toLowerCase()];
        if (!num || (num === '1' && !p.cardinalOneInvariant)) return full;
        const word = resolveCardinal(num);
        return word ? `${noun} ${word}` : full;
      }
    );
    const divNouns = (p.divisions || [])
      .map((d) => String(d || '').trim())
      .filter((d) => /^[\p{L}-]{3,}$/u.test(d))
      .map((d) => d.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (divNouns.length > 0 && targetBase !== 'en') {
      const divRe = new RegExp(
        `\\b(${divNouns.join('|')})[ \\t]+(XII|XI|IX|VIII|VII|VI|IV|X|V|III|II)\\b`,
        'giu'
      );
      s = s.replace(divRe, (full, divWord: string, rom: string) => {
        const num = romanMap[rom.toLowerCase()];
        const word = num ? resolveCardinal(num) : null;
        return word ? `${divWord} ${word}` : full;
      });
    }
  }

  // Expand physical & industrial STEM units following numeric quantities
  const derivedKmPlural =
    String(p.kmPerS || '')
      .trim()
      .split(/\s+/)[0] || 'kilometers';
  const formatKmWord = (n: string): string =>
    n === '1' && targetBase === 'en' ? derivedKmPlural.replace(/s$/i, '') : derivedKmPlural;
  const formatPowerOrEnergyUnit = (rawUnit: string | undefined, fallback: string, n: string): string => {
    const base = String(rawUnit || fallback).trim();
    if (!base || n === '1') return base || fallback;
    if (targetBase === 'en' && !/s$/i.test(base)) return `${base}s`;
    if ((targetBase === 'nb' || targetBase === 'nn' || targetBase === 'no' || targetBase === 'da') && /time$/i.test(base)) {
      return `${base}r`;
    }
    return base;
  };
  const formatMillionMagnitude = (n: string): string => {
    const baseM = String(p.magnitudes?.M || 'million').trim();
    if (n === '1') return baseM;
    if ((targetBase === 'nb' || targetBase === 'nn' || targetBase === 'no' || targetBase === 'da') && /^million$/i.test(baseM)) {
      return `${baseM}er`;
    }
    if (targetBase === 'sv' && /^miljon$/i.test(baseM)) return `${baseM}er`;
    if (targetBase === 'de' && /^million$/i.test(baseM)) return `${baseM}en`;
    return baseM;
  };
  const formatTonUnit = (n: string): string => {
    const baseT = String(p.unitSlashes?.t || 'metric ton').trim();
    if (n !== '1' && targetBase === 'en' && !/s$/i.test(baseT)) return `${baseT}s`;
    return baseT;
  };
  const yearUnitWord = String(p.unitSlashes?.yr || p.unitSlashes?.year || 'year').trim();
  const thousandMagWord = String(p.magnitudes?.K || 'thousand').trim();
  const perUnitWord = String(p.per || 'per').trim();
  const bargSuffix =
    targetBase === 'nb' || targetBase === 'nn' || targetBase === 'no' || targetBase === 'da'
      ? 'bar overtrykk'
      : targetBase === 'sv'
        ? 'bar övertryck'
        : targetBase === 'de'
          ? 'Bar Überdruck'
          : 'bar gauge';

  s = s
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*Mt\s*CO(?:₂|2)\s*\/\s*(?:år|yr|year|a)\b/gu,
      (_m, n: string) =>
        `${n} ${formatMillionMagnitude(n)} ${formatTonUnit(n)} CO₂ ${perUnitWord} ${yearUnitWord}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*Mt\s*\/\s*(?:år|yr|year|a)\b/gu,
      (_m, n: string) =>
        `${n} ${formatMillionMagnitude(n)} ${formatTonUnit(n)} ${perUnitWord} ${yearUnitWord}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*kt\s*(CO(?:₂|2))?\s*\/\s*(?:år|yr|year|a)\b/gu,
      (_m, n: string, co2?: string) =>
        `${n} ${thousandMagWord} ${formatTonUnit(n)}${co2 ? ' CO₂' : ''} ${perUnitWord} ${yearUnitWord}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s+Mt(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n: string) => `${n} ${formatMillionMagnitude(n)} ${formatTonUnit(n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*barg(?=[.,;:!?)\]\s]|$)/g,
      (_m, n: string) => `${n} ${bargSuffix}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*MWh(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n: string) => `${n} ${formatPowerOrEnergyUnit(p.unitSlashes?.mwh, 'megawatt-hour', n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*kWh(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n: string) => `${n} ${formatPowerOrEnergyUnit(p.unitSlashes?.kwh, 'kilowatt-hour', n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*MW(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n: string) => `${n} ${formatPowerOrEnergyUnit(p.unitSlashes?.mw, 'megawatt', n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*kW(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n: string) => `${n} ${formatPowerOrEnergyUnit(p.unitSlashes?.kw, 'kilowatt', n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*dB(?:\(A\))?(?![A-Za-z0-9])/g,
      (_m, n) => `${n} ${p.decibels}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*km(?:²|\^2)(?![A-Za-z0-9])/g,
      (_m, n) => `${n} ${p.squareKilometers}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*m(?:²|\^2)(?![A-Za-z0-9])/g,
      (_m, n) => `${n} ${p.squareMeters}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*m(?:³|\^3)(?![A-Za-z0-9])/g,
      (_m, n) => `${n} ${p.cubicMeters}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s+km(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n) => `${n} ${formatKmWord(n)}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s+kg(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n) => `${n} ${p.kilograms}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s+cm(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n) => `${n} ${p.centimeters}`
    )
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s+mm(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n) => `${n} ${p.millimeters}`
    )
    .replace(
      /(?<!\$)(\b\d+(?:[.,]\d+)?)\s+m(?=[.,;:!?)\]\s]|$)(?!\s*\/)/g,
      (_m, n) => `${n} ${n === '1' ? p.meter : p.meters}`
    );

  s = unwrapUtteranceFinalParenthetical(s);

  // Compile-time W3C SSML 1.1 `say-as="digits"` verbalization for standalone unspaced 7..15-digit
  // registry, organization, account, or serial identifiers (excluding round `0000`+ quantities,
  // ISO 80000-1 thin-space triads, decimals, and unit/currency values) so neural TTS decoders
  // never drop or transpose interior digits on long unspaced codes.
  const hasAllSingleDigitCardinals = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].every((d) =>
    Boolean(cardinalsMap[d])
  );
  const unitAndCurrencyFollowers = new Set<string>(
    [
      'km',
      'kg',
      'mg',
      'hz',
      'khz',
      'mhz',
      'ghz',
      'wh',
      'kwh',
      'mwh',
      'gwh',
      'bytes',
      'kb',
      'mb',
      'gb',
      'tb',
      'ppm',
      'ppb',
      p.percent,
      p.meter,
      p.meters,
      p.kilograms,
      p.centimeters,
      p.millimeters,
      p.decibels,
      p.squareMeters,
      p.cubicMeters,
      p.dollarSingular,
      p.dollarPlural,
      ...Object.values(p.magnitudes || {}),
    ]
      .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
      .map((w) => w.trim().split(/\s+/)[0].toLowerCase())
  );
  s = s.replace(/\b(\d{7,15})\b/g, (match, digits: string, offset: number, fullStr: string) => {
    if (/0{4,}$/.test(digits)) return match;
    const prevChar = offset > 0 ? fullStr[offset - 1] : '';
    const nextIdx = offset + digits.length;
    const nextChar = nextIdx < fullStr.length ? fullStr[nextIdx] : '';
    if (prevChar && /[\p{L}\p{N}.,:/\-–—§#$€£¥+±≤≥≈<>^_]/u.test(prevChar)) {
      return match;
    }
    if (nextChar && /[\p{L}\p{N}:/\-–—%_²³°]/u.test(nextChar)) {
      return match;
    }
    if ((nextChar === '.' || nextChar === ',') && /^\d/.test(fullStr.slice(nextIdx + 1))) {
      return match;
    }
    const beforeSlice = fullStr.slice(Math.max(0, offset - 16), offset);
    const afterSlice = fullStr.slice(nextIdx);
    if (/\d[\s\u00A0\u202F]+$/.test(beforeSlice) || /^[\s\u00A0\u202F]+\d/.test(afterSlice)) {
      return match;
    }
    const nextWordMatch = afterSlice.match(/^[ \t]+([\p{L}$€£¥]{1,16})\b/u);
    if (nextWordMatch) {
      const nextWord = nextWordMatch[1];
      if (
        /^[A-Z]{3}$/.test(nextWord) ||
        unitAndCurrencyFollowers.has(nextWord.toLowerCase())
      ) {
        return match;
      }
    }
    return hasAllSingleDigitCardinals
      ? Array.from(digits, (d) => cardinalsMap[d]).join(' ')
      : Array.from(digits).join(' ');
  });

  // Compile-time W3C SSML 1.1 `say-as="cardinal"` verbalization for standalone 2-digit prose counts (`10..99`),
  // guarded by Unicode CLDR (`UTS #35` `Intl.PluralRules`) inflection categories and ISO 80000-1 §7 numeric/grouping syntax
  // so neural TTS decoders never hallucinate compound tens-units while ordinals, decimals, grouped thousands,
  // space-separated phone/registry codes, and proper-noun/standard identifiers remain intact.
  if (canVerbalizeProseCardinals) {
    s = s.replace(/\b([1-9]\d)\b/g, (match, digits: string, offset: number, fullStr: string) => {
      const n = Number(digits);
      if (!(n >= 10 && n <= 99)) return match;
      if (n > 20 && n % 10 === 1 && !p.cardinalOneInvariant) return match;

      const prevChar = offset > 0 ? fullStr[offset - 1] : '';
      const nextIdx = offset + digits.length;
      const nextChar = nextIdx < fullStr.length ? fullStr[nextIdx] : '';

      if (prevChar && /[\p{L}\p{N}.,:/\-–—§#$€£¥+±≤≥≈<>^_]/u.test(prevChar)) {
        return match;
      }
      if (nextChar && /[\p{L}\p{N}:/\-–—%_²³°]/u.test(nextChar)) {
        return match;
      }
      if (nextChar === '.' || nextChar === ',') {
        const afterPunct = fullStr.slice(nextIdx + 1);
        if (/^\d/.test(afterPunct)) return match;
        if (nextChar === '.' && /^\s*\p{Ll}/u.test(afterPunct)) return match;
      }

      const beforeSlice = fullStr.slice(Math.max(0, offset - 16), offset);
      const afterSlice = fullStr.slice(nextIdx);
      if (/\d[\s\u00A0\u202F]+$/.test(beforeSlice) || /^[\s\u00A0\u202F]+\d/.test(afterSlice)) {
        return match;
      }

      const beforeTrim = fullStr.slice(0, offset).replace(/[ \t]+$/, '');
      const prevWordMatch = beforeTrim.match(/([\p{L}\p{N}.-]+)$/u);
      if (prevWordMatch) {
        const prevWord = prevWordMatch[1];
        if (/^[\p{Lu}\p{N}-]{2,}$/u.test(prevWord) || /\.$/.test(prevWord)) {
          return match;
        }
        if (/^\p{Lu}[\p{L}-]*$/u.test(prevWord)) {
          const prevWordStart = beforeTrim.length - prevWord.length;
          const beforePrevWord = beforeTrim.slice(0, prevWordStart);
          const prevWordAtSentenceStart =
            /^\s*$/u.test(beforePrevWord) ||
            /(?:[.!?]["'”’)\]]*\s+|\n\s*|:\s+)$/u.test(beforePrevWord);
          if (!prevWordAtSentenceStart) {
            return match;
          }
        }
      }

      const followedByProseWord =
        /^[ \t]+\p{L}{2,}/u.test(afterSlice) ||
        /^[ \t]+\p{Ll}[ \t]+(?:\d|\p{L})/u.test(afterSlice);
      const followedByClauseEndAfterLowerWord =
        Boolean(prevWordMatch && /^\p{Ll}{2,}$/u.test(prevWordMatch[1])) &&
        /^(?:[,;:!?)\]}"»”']|\.(?:\s*$|[\s)\]}"»”']+(?:[\p{Lu}"“«'(\[]|$)))/u.test(afterSlice);
      if (!followedByProseWord && !followedByClauseEndAfterLowerWord) {
        return match;
      }

      return resolveCardinal(digits) || match;
    });

    // Verbalize 4-digit 2000..2099 calendar years (`2028.` -> `to tusen og tjueåtte.`) when a full
    // Layer 3 cardinal + thousand-magnitude pack is active (`cardinals["2"]`, `cardinals["20"]`, `magnitudes["K"]`).
    // Prevents neural TTS EOS frame starvation on utterance-final years (where 4 ASCII digits expand to 7 syllables),
    // century dropping (`29. oktober 2025` -> `"tjuefem"`), and intra-year register mixing (`"tjue åtteogtyve"`).
    const rawThousandWord = String(p.magnitudes?.K || '').trim();
    if (
      cardinalsMap['2'] &&
      cardinalsMap['20'] &&
      rawThousandWord &&
      /^[\p{L}-]+$/u.test(rawThousandWord) &&
      rawThousandWord.toLowerCase() !== 'thousand'
    ) {
      const twoThousandPrefix = `${cardinalsMap['2']} ${rawThousandWord}`;
      const yearHundredJoiner =
        typeof p.cardinalHundredJoiner === 'string' && p.cardinalHundredJoiner.length > 0
          ? p.cardinalHundredJoiner
          : ' ';
      // First verbalize hyphen-suffixed calendar-year noun compounds (`i 2026-kroner` -> `i to tusen og tjueseks kroner`, `2025-nivå` -> `to tusen og tjuefem nivå`)
      s = s.replace(
        /(?<![\p{L}\p{N}.,:/\-–—§#$€£¥_])\b(20\d{2})-([\p{Ll}]{3,})\b/gu,
        (full, digits: string, noun: string) => {
          const rem = Number(digits) - 2000;
          if (rem === 0) return `${twoThousandPrefix} ${noun}`;
          if (rem === 1 && !p.cardinalOneInvariant) return full;
          const remWord = resolveCardinal(String(rem));
          return remWord ? `${twoThousandPrefix}${yearHundredJoiner}${remWord} ${noun}` : full;
        }
      );
      s = s.replace(/\b(20\d{2})\b/g, (match, digits: string, offset: number, fullStr: string) => {
        const prevChar = offset > 0 ? fullStr[offset - 1] : '';
        const nextIdx = offset + digits.length;
        const nextChar = nextIdx < fullStr.length ? fullStr[nextIdx] : '';
        if (prevChar && /[\p{L}\p{N}.,:/\-–—§#$€£¥+±≤≥≈<>^_]/u.test(prevChar)) {
          return match;
        }
        if (nextChar && /[\p{L}\p{N}:/\-–—%_²³°]/u.test(nextChar)) {
          return match;
        }
        if ((nextChar === '.' || nextChar === ',') && /^\d/.test(fullStr.slice(nextIdx + 1))) {
          return match;
        }
        const beforeSlice = fullStr.slice(Math.max(0, offset - 16), offset);
        const afterSlice = fullStr.slice(nextIdx);
        if (/\d[\s\u00A0\u202F]+$/.test(beforeSlice) || /^[\s\u00A0\u202F]+\d/.test(afterSlice)) {
          return match;
        }
        const nextWordMatch = afterSlice.match(/^[ \t]+([\p{L}$€£¥]{1,18})\b/u);
        if (nextWordMatch) {
          const nw = nextWordMatch[1];
          if (
            /^[A-Z]{3}$/.test(nw) ||
            unitAndCurrencyFollowers.has(nw.toLowerCase()) ||
            /^(?:kroner|kr|euro|eur|nok|usd|tonn|tons?|tonnes?|meter|meters|kilometer|kilometers|megawatt|kilowatt|bar|ansatte|personer|besøkende)$/iu.test(
              nw
            )
          ) {
            return match;
          }
        }
        const rem = Number(digits) - 2000;
        if (rem === 0) return twoThousandPrefix;
        if (rem === 1 && !p.cardinalOneInvariant) return match;
        const remWord = resolveCardinal(String(rem));
        if (!remWord) return match;
        return `${twoThousandPrefix}${yearHundredJoiner}${remWord}`;
      });
    }
  }

  return s
    .replace(/(?<!\.)\.\.(?!\.)/g, '.')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]*\r?\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
