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
    // Strip Markdown list bullets, inline code backticks, and remaining bold/italic wrappers
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*\*\s*([^*\r\n]+?)\s*\*\*\*/g, (_m, inner: string) => inner.trim())
    .replace(/\*\*\s*([^*\r\n]+?)\s*\*\*/g, (_m, inner: string) => inner.trim())
    .replace(/\*(?!\s)([^*\r\n]+?)\*/g, (_m, inner: string) => inner.trim());

  const separateAcronymHyphenCompounds = (input: string): string =>
    input.replace(
      /(?<![\p{L}\p{N}_-])(?<!(?<!-)\/)([\p{Lu}]{2,6})-([\p{Ll}]{2,})(?![\p{L}\p{N}_-]*\d)/gu,
      (full, acro: string, word: string) =>
        acro.slice(-1).toLocaleLowerCase() === word[0].toLocaleLowerCase()
          ? full
          : `${acro} ${word}`
    );

  if (!prosody) {
    s = normalizeLocaleDecimalSeparators(s, targetTag, null);
    s = separateAcronymHyphenCompounds(s);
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
      return remWord ? `${hundredsWord} ${remWord}` : null;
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
    .replace(/\b(\d{1,3})\s*[–—]\s*(\d{1,3})\b/g, (_m, a, b) => `${a} ${p.to} ${b}`)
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

  // Normalize raw JSON/API dot-decimal quantities (`4.9` -> `4,9`, `437.6` -> `437,6`) to CLDR comma decimals
  // for comma-decimal BCP-47 locales before `%`, abbreviation, and unit verbalization (ISO 80000-1 §7.3.2 & ISO 2145).
  s = normalizeLocaleDecimalSeparators(s, targetTag, p, uiLocale);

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
    const re = new RegExp(`${leadBoundary}${escaped}(?=\\s|$|[),;:!?\\]])`, 'giu');
    const preserveLineFinalDot = abbr.endsWith('.') && !/[.!?]$/.test(expansion);
    s = s.replace(re, (match, offset: number, fullStr: string) => {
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

  // Expand physical units following numeric quantities
  s = s
    .replace(
      /(\b\d+(?:[.,]\d+)?)\s*dB(?:\(A\))?(?![A-Za-z0-9])/g,
      (_m, n) => `${n} ${p.decibels}`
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
  }

  return s
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/[ \t]*\r?\n[ \t]*/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
