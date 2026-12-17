import * as fs from 'fs';
import * as path from 'path';

import { DEFAULT_ICM_UI_LOCALE, loadStagePromptContract } from '../interactions/index.js';

export interface IcmValidationFinding {
  path: string;
  line: number | null;
  level: 'error' | 'warning' | 'info';
  code: string;
  message: string;
}

export interface IcmWorkspaceValidationReport {
  workspaceRoot: string;
  promptsDir: string;
  layersChecked: number;
  contractsChecked: string[];
  errors: number;
  warnings: number;
  info: number;
  passed: boolean;
  findings: IcmValidationFinding[];
}

const FORBIDDEN_MODEL_RE =
  /\b(?:gemini-1\.5[\w.-]*|gemini-2\.[\w.-]*|gemini-3\.0[\w.-]*|gemini-3\.5[\w.-]*|gemini-4-(?!(?:hydrogen|neon|carbon)\b)[\w.-]*)\b/i;
const FORBIDDEN_SAMPLING_KEY_RE = /^\s*(temperature|topP|top_p|topK|top_k)\s*:/m;
const STAGE4_MAX_BODY_CHARS = 80;

const STAGE_RUNTIME_VARS: Record<string, Set<string>> = {
  '01_research': new Set(['topic', 'globalIdentity', 'workspaceContext', 'bundleContext']),
  '02_script': new Set([
    'researchFile',
    'toneRules',
    'voiceGuide',
    'globalIdentity',
    'workspaceContext',
    'adjudications',
  ]),
  '03_visuals': new Set([
    'courseTitle',
    'title',
    'subtitle',
    'visualSlot',
    'slotId',
    'slotKind',
    'moduleNumber',
    'slotTitle',
    'itemTitle',
    'moduleTitle',
    'subtitleOrBasis',
    'visualPrompt',
    'prompt',
    'sceneFocus',
    'visualBrief',
    'visualContext',
    'narration',
    'slideCues',
    'bullets',
    'actionItem',
    'targetAudience',
    'aspectRatio',
    'voiceGuide',
    'globalIdentity',
    'workspaceContext',
  ]),
  '04_audio': new Set([
    'courseTitle',
    'title',
    'subtitle',
    'subtitleOrBasis',
    'audioSlot',
    'slotId',
    'slotKind',
    'moduleNumber',
    'slotTitle',
    'itemTitle',
    'moduleTitle',
    'spokenText',
    'text',
    'narration',
    'dialogueTranscript',
    'style',
    'speaker',
    'primarySpeaker',
    'primaryVoice',
    'secondarySpeaker',
    'secondaryVoice',
    'voice',
    'languageCode',
    'targetAudience',
    'voiceGuide',
    'toneRules',
    'globalIdentity',
    'workspaceContext',
  ]),
};

function extractInputSchemaVars(frontmatter: string): Set<string> {
  const vars = new Set<string>();
  const inputBlockMatch = frontmatter.match(/(?:^|\r?\n)input:\s*[\r\n]+([\s\S]*?)(?=\r?\n\S|$)/);
  if (!inputBlockMatch) return vars;
  for (const line of inputBlockMatch[1].split(/\r?\n/)) {
    const m = line.match(/^\s{2,}([a-zA-Z0-9_]+)\??\s*:/);
    if (m && m[1] !== 'schema') {
      vars.add(m[1]);
    }
  }
  return vars;
}

function extractLocaleTokens(templateStr: string): Set<string> {
  const tokens = new Set<string>();
  for (const m of templateStr.matchAll(/\{([a-zA-Z0-9_]+)\}/g)) {
    tokens.add(m[1]);
  }
  return tokens;
}

/**
 * Zero-token, zero-network static validator for the 5-Layer Interpretable Context Methodology (ICM)
 * workspace (`workspace/GEMINI.md`, `workspace/CONTEXT.md`, `prompts/01_research.md`..`04_audio.md`,
 * `workspace/_config/voice_guide.md`, and `workspace/_config/locale.json`).
 */
export function validateIcmWorkspace(options?: {
  workspaceRoot?: string;
  promptsDir?: string;
  strict?: boolean;
}): IcmWorkspaceValidationReport {
  const workspaceRoot = path.resolve(options?.workspaceRoot || './workspace');
  const promptsDir = path.resolve(
    options?.promptsDir || path.join(path.dirname(workspaceRoot), 'prompts')
  );
  const projectRoot = path.dirname(workspaceRoot);
  const findings: IcmValidationFinding[] = [];
  const contractsChecked: string[] = [];
  let layersChecked = 0;

  const relDisplay = (targetPath: string): string => {
    const rel = path.relative(projectRoot, targetPath).replace(/\\/g, '/');
    return rel && !rel.startsWith('..') ? rel : targetPath.replace(/\\/g, '/');
  };

  const addFinding = (
    targetPath: string,
    line: number | null,
    level: 'error' | 'warning' | 'info',
    code: string,
    message: string
  ) => {
    findings.push({
      path: relDisplay(targetPath),
      line,
      level,
      code,
      message,
    });
  };

  const checkMarkdownLayerLinks = (mdPath: string, rawText: string) => {
    let fence: string | null = null;
    rawText.split(/\r?\n/).forEach((lineText, idx) => {
      const stripped = lineText.trimStart();
      if (fence === null && (stripped.startsWith('```') || stripped.startsWith('~~~'))) {
        fence = stripped.slice(0, 3);
        return;
      }
      if (fence !== null) {
        if (stripped.startsWith(fence)) fence = null;
        return;
      }
      const noInlineCode = lineText.replace(/`[^`]*`/g, '');
      for (const lm of noInlineCode.matchAll(/(?<!!)\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
        const rawTarget = lm[1].split('#')[0].split('?')[0].trim();
        if (!rawTarget) continue;
        if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawTarget) || rawTarget.startsWith('//')) continue;
        if (/[<>*{}]/.test(rawTarget)) continue;
        const candidate = rawTarget.startsWith('/')
          ? path.join(workspaceRoot, 'bundle', rawTarget.replace(/^\/+/, ''))
          : path.resolve(path.dirname(mdPath), rawTarget);
        const fallbackRootCandidate = rawTarget.startsWith('/')
          ? path.join(projectRoot, rawTarget.replace(/^\/+/, ''))
          : candidate;
        if (!fs.existsSync(candidate) && !fs.existsSync(fallbackRootCandidate)) {
          addFinding(
            mdPath,
            idx + 1,
            'warning',
            'ICM-W102',
            `broken relative workspace link ${JSON.stringify(lm[1])}`
          );
        }
      }
    });
  };

  // Layer 0: workspace/GEMINI.md
  const layer0Path = path.join(workspaceRoot, 'GEMINI.md');
  if (!fs.existsSync(layer0Path) || !fs.statSync(layer0Path).isFile()) {
    addFinding(layer0Path, null, 'error', 'ICM-E001', 'missing Layer 0 global identity file (workspace/GEMINI.md)');
  } else {
    layersChecked++;
    const rawL0 = fs.readFileSync(layer0Path, 'utf-8');
    if (!rawL0.trim()) {
      addFinding(layer0Path, 1, 'error', 'ICM-E001', 'Layer 0 workspace/GEMINI.md is empty');
    } else {
      checkMarkdownLayerLinks(layer0Path, rawL0);
    }
  }

  // Layer 1: workspace/CONTEXT.md
  const layer1Path = path.join(workspaceRoot, 'CONTEXT.md');
  if (!fs.existsSync(layer1Path) || !fs.statSync(layer1Path).isFile()) {
    addFinding(layer1Path, null, 'error', 'ICM-E002', 'missing Layer 1 workspace routing map (workspace/CONTEXT.md)');
  } else {
    layersChecked++;
    const rawL1 = fs.readFileSync(layer1Path, 'utf-8');
    if (!rawL1.trim()) {
      addFinding(layer1Path, 1, 'error', 'ICM-E002', 'Layer 1 workspace/CONTEXT.md is empty');
    } else {
      checkMarkdownLayerLinks(layer1Path, rawL1);
    }
  }

  // Layer 2: Stage contracts (01_research, 02_script required; 03_visuals, 04_audio optional)
  const stageDefinitions: Array<{ name: string; required: boolean }> = [
    { name: '01_research', required: true },
    { name: '02_script', required: true },
    { name: '03_visuals', required: false },
    { name: '04_audio', required: false },
  ];

  let anyContractChecked = false;
  for (const stageDef of stageDefinitions) {
    const contractPath = path.join(promptsDir, `${stageDef.name}.md`);
    if (!fs.existsSync(contractPath) || !fs.statSync(contractPath).isFile()) {
      if (stageDef.required) {
        addFinding(
          contractPath,
          null,
          'error',
          'ICM-E003',
          `missing required Stage contract prompts/${stageDef.name}.md`
        );
      }
      continue;
    }

    anyContractChecked = true;
    contractsChecked.push(stageDef.name);
    const rawContract = fs.readFileSync(contractPath, 'utf-8');
    const fmMatch = rawContract.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n([\s\S]*))?$/);
    if (!fmMatch) {
      addFinding(
        contractPath,
        1,
        'error',
        'ICM-E003',
        `prompts/${stageDef.name}.md must begin with a YAML frontmatter block delimited by ---`
      );
      continue;
    }

    const frontmatter = fmMatch[1];
    const body = (fmMatch[2] ?? '').trim();

    const samplingHit = frontmatter.match(FORBIDDEN_SAMPLING_KEY_RE);
    if (samplingHit) {
      addFinding(
        contractPath,
        1,
        'error',
        'ICM-E004',
        `forbidden sampling parameter "${samplingHit[1]}" in frontmatter; control reasoning strictly via thinkingConfig.thinkingLevel`
      );
    }

    const modelLineMatch = frontmatter.match(/^\s*model:\s*([^\r\n#]+)/m);
    const rawModelVal = modelLineMatch?.[1]?.trim().replace(/^['"]|['"]$/g, '') || '';
    if (rawModelVal && FORBIDDEN_MODEL_RE.test(rawModelVal)) {
      addFinding(
        contractPath,
        1,
        'error',
        'ICM-E005',
        `legacy or retired model "${rawModelVal}" in prompts/${stageDef.name}.md; use model: auto or active Gemini 4 / multimodal models`
      );
    }

    const rawMaxTokensMatch = frontmatter.match(/maxOutputTokens:\s*(-?\d+)/);
    if (rawMaxTokensMatch) {
      const maxTok = parseInt(rawMaxTokensMatch[1], 10);
      if (maxTok <= 0 || maxTok > 65536) {
        addFinding(
          contractPath,
          1,
          'error',
          'ICM-E006',
          `maxOutputTokens (${maxTok}) must be between 1 and 65536 for standard Interactions SSE streaming`
        );
      }
    }

    const rawThinkLine = frontmatter.match(/thinkingLevel:\s*([^\r\n#]+)/);
    if (rawThinkLine) {
      const thinkVal = rawThinkLine[1].trim().replace(/^['"]|['"]$/g, '');
      if (!/^(?:auto|LOW|MEDIUM|HIGH|XHIGH)$/i.test(thinkVal)) {
        addFinding(
          contractPath,
          1,
          'error',
          'ICM-E006',
          `invalid thinkingLevel "${thinkVal}"; expected auto, LOW, MEDIUM, HIGH, or XHIGH`
        );
      }
    }

    const parsedContract = loadStagePromptContract(stageDef.name, promptsDir);
    if (stageDef.name === '02_script') {
      const props = parsedContract.outputJsonSchema?.properties;
      if (
        parsedContract.outputFormat !== 'json' ||
        !props ||
        typeof props !== 'object' ||
        !('title' in props) ||
        !('scriptBody' in props)
      ) {
        addFinding(
          contractPath,
          1,
          'error',
          'ICM-E007',
          'prompts/02_script.md must declare output.format: json and an output.schema containing at least title and scriptBody'
        );
      }
    }

    if (stageDef.name === '04_audio') {
      if (body.length > STAGE4_MAX_BODY_CHARS) {
        addFinding(
          contractPath,
          1,
          'warning',
          'ICM-W104',
          `prompts/04_audio.md body is ${body.length} chars (keep <= ${STAGE4_MAX_BODY_CHARS} chars or empty to prevent TTS prosody/stage-direction drift)`
        );
      }
      if (
        parsedContract.ttsProvider === 'http' &&
        (!parsedContract.ttsEndpoint || !/^https?:\/\//i.test(parsedContract.ttsEndpoint))
      ) {
        addFinding(
          contractPath,
          1,
          'warning',
          'ICM-W105',
          'prompts/04_audio.md sets ttsProvider: http without a valid http(s):// ttsEndpoint'
        );
      }
    }

    // Validate Handlebars {{#if ...}} balance and {{placeholder}} variable allowlist
    const allowedVars = new Set<string>([
      ...(STAGE_RUNTIME_VARS[stageDef.name] || []),
      ...extractInputSchemaVars(frontmatter),
    ]);
    const openIfCount = (body.match(/\{\{#if\s+[a-zA-Z0-9_]+\}\}/g) || []).length;
    const closeIfCount = (body.match(/\{\{\/if\}\}/g) || []).length;
    if (openIfCount !== closeIfCount) {
      addFinding(
        contractPath,
        1,
        'warning',
        'ICM-W103',
        `unbalanced Handlebars conditionals in prompts/${stageDef.name}.md (${openIfCount} {{#if}} vs ${closeIfCount} {{/if}})`
      );
    }

    const strippedFences = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
    const unknownVars = new Set<string>();
    for (const m of strippedFences.matchAll(/\{\{#if\s+([a-zA-Z0-9_]+)\}\}|\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)) {
      const varName = m[1] || m[2];
      if (varName && !allowedVars.has(varName)) {
        unknownVars.add(varName);
      }
    }
    if (unknownVars.size > 0) {
      addFinding(
        contractPath,
        1,
        'warning',
        'ICM-W103',
        `undeclared template placeholder(s) in prompts/${stageDef.name}.md: ${Array.from(unknownVars)
          .sort()
          .map((v) => `{{${v}}}`)
          .join(', ')}`
      );
    }
  }
  if (anyContractChecked) layersChecked++;

  // Layer 3: workspace/_config/voice_guide.md & optional locale.json
  const voiceGuidePath = path.join(workspaceRoot, '_config', 'voice_guide.md');
  if (!fs.existsSync(voiceGuidePath) || !fs.statSync(voiceGuidePath).isFile()) {
    addFinding(
      voiceGuidePath,
      null,
      'warning',
      'ICM-W106',
      'missing Layer 3 voice guide (workspace/_config/voice_guide.md)'
    );
  } else {
    layersChecked++;
    if (!fs.readFileSync(voiceGuidePath, 'utf-8').trim()) {
      addFinding(voiceGuidePath, 1, 'warning', 'ICM-W106', 'workspace/_config/voice_guide.md is empty');
    }
  }

  const localePath = path.join(workspaceRoot, '_config', 'locale.json');
  if (fs.existsSync(localePath) && fs.statSync(localePath).isFile()) {
    try {
      const parsedLocale = JSON.parse(fs.readFileSync(localePath, 'utf-8'));
      const uiSection =
        parsedLocale && typeof parsedLocale.ui === 'object' && parsedLocale.ui
          ? parsedLocale.ui
          : parsedLocale;
      if (uiSection && typeof uiSection === 'object' && !Array.isArray(uiSection)) {
        const defaultUiRecord = DEFAULT_ICM_UI_LOCALE as unknown as Record<string, string>;
        for (const [uiKey, uiVal] of Object.entries(uiSection)) {
          if (typeof uiVal !== 'string' || !(uiKey in defaultUiRecord)) continue;
          const expectedTokens = extractLocaleTokens(defaultUiRecord[uiKey]);
          const actualTokens = extractLocaleTokens(uiVal);
          const missing = Array.from(expectedTokens).filter((t) => !actualTokens.has(t));
          const extra = Array.from(actualTokens).filter((t) => !expectedTokens.has(t));
          if (missing.length > 0 || extra.length > 0) {
            const parts: string[] = [];
            if (missing.length > 0) parts.push(`missing {${missing.join('}, {')}}`);
            if (extra.length > 0) parts.push(`unexpected {${extra.join('}, {')}}`);
            addFinding(
              localePath,
              1,
              'warning',
              'ICM-W107',
              `locale.json ui.${uiKey} placeholder mismatch (${parts.join('; ')})`
            );
          }
        }
      }
    } catch (err: any) {
      addFinding(
        localePath,
        1,
        'error',
        'ICM-E008',
        `workspace/_config/locale.json is not valid JSON: ${String(err?.message || err)}`
      );
    }
  }

  // Optional workspace Open-Data MCP plugins (.agents/plugins/*/mcp/*.mjs): ensure JSON-RPC 2.0 stdio server fallback exists
  const pluginsDir = path.join(projectRoot, '.agents', 'plugins');
  if (fs.existsSync(pluginsDir) && fs.statSync(pluginsDir).isDirectory()) {
    for (const pEntry of fs.readdirSync(pluginsDir, { withFileTypes: true })) {
      if (!pEntry.isDirectory() || pEntry.name.startsWith('.')) continue;
      const mcpDir = path.join(pluginsDir, pEntry.name, 'mcp');
      if (!fs.existsSync(mcpDir) || !fs.statSync(mcpDir).isDirectory()) continue;
      for (const mEntry of fs.readdirSync(mcpDir, { withFileTypes: true })) {
        if (!mEntry.isFile() || !/\.(?:mjs|js)$/i.test(mEntry.name)) continue;
        const mcpScriptPath = path.join(mcpDir, mEntry.name);
        const scriptSrc = fs.readFileSync(mcpScriptPath, 'utf-8');
        if (!/\binitialize\b/.test(scriptSrc) || !/tools\/list/.test(scriptSrc)) {
          addFinding(
            mcpScriptPath,
            1,
            'warning',
            'ICM-W108',
            `workspace MCP server script is missing JSON-RPC 2.0 stdio handlers ("initialize" / "tools/list") alongside "--sync"`
          );
        }
      }
    }
  }

  const errors = findings.filter((f) => f.level === 'error').length;
  const warnings = findings.filter((f) => f.level === 'warning').length;
  const info = findings.filter((f) => f.level === 'info').length;
  const passed = errors === 0 && (!options?.strict || warnings === 0);

  return {
    workspaceRoot,
    promptsDir,
    layersChecked,
    contractsChecked,
    errors,
    warnings,
    info,
    passed,
    findings,
  };
}

export function formatIcmWorkspaceValidation(report: IcmWorkspaceValidationReport): string {
  const lines: string[] = [];
  for (const f of report.findings) {
    const loc = f.line ? `${f.path}:${f.line}` : f.path;
    lines.push(`${loc}: ${f.level} ${f.code} ${f.message}`);
  }
  const verdict = report.errors === 0 ? 'valid' : 'invalid';
  lines.push(
    `ICM 5-Layer Check (${report.layersChecked} layers, contracts: [${report.contractsChecked.join(', ')}]): ${report.errors} errors, ${report.warnings} warnings, ${report.info} info. Workspace is ${verdict}.`
  );
  return lines.join('\n');
}
