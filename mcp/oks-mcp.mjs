#!/usr/bin/env node
/**
 * Zero-dependency Open Knowledge Studio MCP Server (`mcp/oks-mcp.mjs`).
 * Implements the A2UI MCP Extension v1.0 (`a2ui://` layout & run surface resources with
 * `application/a2ui+json` + `_meta["org.a2ui/ui"]` tool linkage) alongside zero-token
 * ICM + OKF v0.3 + A2UI v1.0 workspace initialization, status inspection, 5-layer ICM
 * contract validation, OKF v0.3 bundle validation, live HTTP source-drift checking,
 * bundle inventory, `<50ms` source curation/verification, Studio compilation, and
 * 3-pillar upstream spec checks over stdio JSON-RPC 2.0 without any `node_modules`.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      specifier.endsWith('.js') &&
      context.parentURL
    ) {
      const parentPath = fileURLToPath(context.parentURL);
      const candidateTs = path.resolve(path.dirname(parentPath), `${specifier.slice(0, -3)}.ts`);
      if (fs.existsSync(candidateTs)) {
        return nextResolve(pathToFileURL(candidateTs).href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

// Redirect engine diagnostic console.log calls to stderr so stdout remains pure stdio JSON-RPC 2.0
console.log = (...args) => console.error(...args);

const engine = await import('../src/index.ts');

const SERVER_INFO = {
  name: 'open-knowledge-studio',
  version: '2.0.0',
};

const A2UI_MIME_TYPE = 'application/a2ui+json';
const A2UI_BASIC_CATALOG_ID = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';
const STATUS_CARD_RESOURCE_URI = 'a2ui://status-card';

const STATUS_CARD_TEMPLATE_MESSAGES = [
  {
    version: '1.0',
    createSurface: {
      surfaceId: 'oks-status-card',
      catalogId: A2UI_BASIC_CATALOG_ID,
    },
  },
  {
    version: '1.0',
    updateComponents: {
      surfaceId: 'oks-status-card',
      components: [
        {
          id: 'root',
          component: 'Card',
          child: 'status_col',
        },
        {
          id: 'status_col',
          component: 'Column',
          children: ['status_heading', 'model_stack_line', 'bundle_summary_line', 'runs_summary_line'],
        },
        {
          id: 'status_heading',
          component: 'Text',
          text: { '@path': '/heading' },
          variant: 'h3',
        },
        {
          id: 'model_stack_line',
          component: 'Text',
          text: { '@path': '/modelStackSummary' },
          variant: 'caption',
        },
        {
          id: 'bundle_summary_line',
          component: 'Text',
          text: { '@path': '/bundleSummary' },
        },
        {
          id: 'runs_summary_line',
          component: 'Text',
          text: { '@path': '/runsSummary' },
        },
      ],
    },
  },
];

const knownWorkspaceRoots = new Set([path.resolve(process.cwd(), 'workspace')]);

function resolveWorkspaceDir(rawWs) {
  let ws;
  if (rawWs && String(rawWs).trim()) {
    const resolved = path.resolve(String(rawWs).trim());
    if (
      path.basename(resolved).toLowerCase() !== 'workspace' &&
      fs.existsSync(path.join(resolved, 'workspace'))
    ) {
      ws = path.join(resolved, 'workspace');
    } else {
      ws = resolved;
    }
  } else {
    ws = path.resolve(process.cwd(), 'workspace');
  }
  knownWorkspaceRoots.add(ws);
  return ws;
}

function sanitizeDeclarativeSurfaceMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages.filter(
    (m) =>
      m &&
      typeof m === 'object' &&
      ('createSurface' in m ||
        'updateComponents' in m ||
        'updateDataModel' in m ||
        'deleteSurface' in m) &&
      !('callRendererFunction' in m) &&
      !('agentFunctionResponse' in m)
  );
}

function resolveExistingRunSurfacePath(runDir) {
  const candidates = [
    path.join(runDir, 'a2ui_surface.json'),
    path.join(runDir, 'stages', '02_script', 'output', 'a2ui_surface.json'),
    path.join(runDir, 'stages', '01_research', 'output', 'a2ui_surface.json'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[0];
}

function discoverAvailableRunSurfaces() {
  const found = [];
  const seenRunIds = new Set();
  for (const wsRoot of Array.from(knownWorkspaceRoots)) {
    const runsDir = path.join(wsRoot, 'runs');
    if (!fs.existsSync(runsDir) || !fs.statSync(runsDir).isDirectory()) continue;
    for (const entry of fs.readdirSync(runsDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === '_dry_run' || seenRunIds.has(entry.name)) continue;
      const runDir = path.join(runsDir, entry.name);
      const surfaceJsonPath = resolveExistingRunSurfacePath(runDir);
      const s1MdPath = path.join(runDir, 'stages', '01_research', 'output', 'research_summary.md');
      if (fs.existsSync(surfaceJsonPath) || fs.existsSync(s1MdPath)) {
        seenRunIds.add(entry.name);
        found.push({
          runId: entry.name,
          wsRoot,
          runDir,
          surfaceJsonPath,
          mtimeMs: fs.statSync(runDir).mtimeMs,
        });
      }
    }
  }
  found.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return found;
}

function readA2uiResourceMessages(uri) {
  if (uri === STATUS_CARD_RESOURCE_URI) {
    return {
      uri: STATUS_CARD_RESOURCE_URI,
      messages: STATUS_CARD_TEMPLATE_MESSAGES,
      ttlMs: 300000,
      cacheScope: 'public',
    };
  }
  const available = discoverAvailableRunSurfaces();
  let targetEntry = null;
  if (uri === 'a2ui://surface/latest') {
    targetEntry = available[0] || null;
  } else {
    const runMatch = String(uri || '').match(/^a2ui:\/\/runs\/([^/]+)\/surface$/);
    if (runMatch) {
      const targetRunId = decodeURIComponent(runMatch[1]);
      targetEntry = available.find((e) => e.runId === targetRunId) || null;
    }
  }
  if (!targetEntry) return null;

  let resolvedJsonPath = resolveExistingRunSurfacePath(targetEntry.runDir);
  if (!fs.existsSync(resolvedJsonPath)) {
    const generated = engine.generateA2uiSurface({
      workspaceRoot: targetEntry.wsRoot,
      runId: targetEntry.runId,
    });
    resolvedJsonPath =
      generated?.surfaceJsonPath && fs.existsSync(generated.surfaceJsonPath)
        ? generated.surfaceJsonPath
        : resolveExistingRunSurfacePath(targetEntry.runDir);
  }
  if (!fs.existsSync(resolvedJsonPath)) return null;
  const parsed = JSON.parse(fs.readFileSync(resolvedJsonPath, 'utf-8'));
  const messages = sanitizeDeclarativeSurfaceMessages(
    Array.isArray(parsed) ? parsed : parsed?.messages
  );
  if (messages.length === 0) return null;
  return {
    uri,
    messages,
    ttlMs: 0,
    cacheScope: 'private',
  };
}

const TOOLS = [
  {
    name: 'oks_init_workspace',
    description:
      'Initialize a clean Open Knowledge Studio workspace (prompts/01_research.md, prompts/02_script.md, workspace/GEMINI.md, workspace/CONTEXT.md, workspace/_config/voice_guide.md, workspace/bundle/index.md, workspace/bundle/log.md, .gitignore) in a target directory without copying engine source code.',
    inputSchema: {
      type: 'object',
      properties: {
        targetDir: {
          type: 'string',
          description: 'Target project directory to initialize (defaults to current working directory).',
        },
        overwrite: {
          type: 'boolean',
          description: 'Overwrite existing starter files if true (defaults to false).',
        },
      },
    },
  },
  {
    name: 'oks_status',
    description:
      'Inspect ICM + OKF v0.3 + A2UI v1.0 pipeline status, bundle concepts, trust tiers, staleness, and token telemetry at zero LLM token cost.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceRoot: {
          type: 'string',
          description: 'Path to the workspace directory (e.g., "<project>/workspace").',
        },
        runId: {
          type: 'string',
          description: 'Optional run ID filter.',
        },
        format: {
          type: 'string',
          enum: ['ascii', 'json'],
          description: 'Output format: "ascii" dashboard (default) or "json".',
        },
      },
    },
    _meta: {
      'org.a2ui/ui': {
        resourceUri: STATUS_CARD_RESOURCE_URI,
        mimeType: A2UI_MIME_TYPE,
        visibility: ['model', 'app'],
      },
    },
  },
  {
    name: 'oks_validate_bundle',
    description:
      'Validate an OKF v0.3 knowledge bundle directory against SPEC.md §11 conformance and extraction-integrity rules (E002, E004-E007, W101-W108, W110, W115-W118, W120, W122-W123, W125, I201, I203-I205, X-OKS-W01..W02) with zero Python/PyYAML dependency.',
    inputSchema: {
      type: 'object',
      properties: {
        bundleRoot: {
          type: 'string',
          description: 'Path to the OKF v0.3 bundle directory (e.g., "<project>/workspace/bundle").',
        },
        strict: {
          type: 'boolean',
          description: 'Treat warnings as failures when true (defaults to true).',
        },
      },
      required: ['bundleRoot'],
    },
  },
  {
    name: 'oks_validate_icm',
    description:
      'Validate the 5-Layer ICM workspace (workspace/GEMINI.md, workspace/CONTEXT.md, prompts/01_research.md..04_audio.md YAML frontmatter/schema/Handlebars placeholders/<=80-char Stage 4 body anti-drift rule, _config/voice_guide.md, and _config/locale.json placeholder parity) at zero LLM token cost.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceRoot: {
          type: 'string',
          description: 'Path to the workspace directory (defaults to "./workspace").',
        },
        promptsDir: {
          type: 'string',
          description: 'Optional path to the prompts directory (defaults to "<project>/prompts").',
        },
        strict: {
          type: 'boolean',
          description: 'Treat warnings as failures when true (defaults to true).',
        },
      },
    },
  },
  {
    name: 'oks_check_drift',
    description:
      'Audit live external HTTP sources across an OKF v0.3 bundle for link rot (HTTP 404/410/network failure) and content drift (SHA-256, ETag, Last-Modified) at zero LLM token cost, optionally stamping x-okstudio-content-sha256 digests.',
    inputSchema: {
      type: 'object',
      properties: {
        bundleRoot: {
          type: 'string',
          description: 'Path to the OKF v0.3 bundle directory (defaults to "./workspace/bundle").',
        },
        strict: {
          type: 'boolean',
          description: 'Treat modified sources as failures in addition to unreachable sources (defaults to false).',
        },
        stamp: {
          type: 'boolean',
          description: 'Persist x-okstudio-content-sha256 and x-okstudio-etag metadata onto reachable sources without altering generated.at.',
        },
        concurrency: {
          type: 'number',
          description: 'Maximum parallel HTTP probes (1-24, defaults to 6).',
        },
        timeoutMs: {
          type: 'number',
          description: 'Per-source HTTP timeout in milliseconds (defaults to 6000).',
        },
      },
    },
  },
  {
    name: 'oks_inventory',
    description:
      'Generate a zero-token structural inventory of an OKF v0.3 bundle: concept counts by type/status/trust_tier, tag and frontmatter histograms, source-authority domain distribution, cross-concept source overlap, unreferenced references/* files, and near-duplicate concept titles.',
    inputSchema: {
      type: 'object',
      properties: {
        bundleRoot: {
          type: 'string',
          description: 'Path to the OKF v0.3 bundle directory (defaults to "./workspace/bundle").',
        },
        duplicateThreshold: {
          type: 'number',
          description: 'Jaccard title similarity threshold for near-duplicate concept detection (0-1, defaults to 0.6).',
        },
        format: {
          type: 'string',
          enum: ['json', 'ascii'],
          description: 'Output format: "json" (default) or "ascii" summary.',
        },
      },
    },
  },
  {
    name: 'oks_verify_sources',
    description:
      'Execute <50ms zero-token OKF v0.3 source curation (--reject-source, --replace-source, --add-source) and Intermission conflict/gap adjudication (--resolve, --defer, --note), stamping machine-confirmed or human-reviewed verification onto a Stage 1 run or bundle concept and automatically refreshing a2ui.html and viz.html.',
    inputSchema: {
      type: 'object',
      properties: {
        runIdOrPath: {
          type: 'string',
          description: 'Stage 1 runId or path to an OKF concept .md file.',
        },
        workspaceRoot: {
          type: 'string',
          description: 'Path to the workspace directory (e.g., "<project>/workspace").',
        },
        by: {
          type: 'string',
          description:
            'OKF v0.3 verifier actor (<producer>/<version> such as "icm-co-architect/gemini-4" for machine-confirmed, or "human:<id>" for human-reviewed).',
        },
        rejectSourceIds: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of source IDs to reject.',
        },
        replaceSourceMap: {
          type: 'object',
          additionalProperties: { type: 'string' },
          description: 'Optional map of { oldSourceId: newSourceIdOrCanonicalUrl } to re-anchor citations.',
        },
        addSources: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              url: { type: 'string' },
              title: { type: 'string' },
              id: { type: 'string' },
            },
            required: ['url'],
          },
          description: 'Optional list of canonical sources to add.',
        },
        resolveMap: {
          type: 'object',
          additionalProperties: { type: 'string' },
          description:
            'Optional map of { adjudicationIdOrNumber: selectedAuthoritativeValue } to resolve Intermission conflicts or source switches (--resolve <id=val>).',
        },
        deferIds: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Optional list of Intermission adjudication IDs or item numbers to mark as check-later (--defer <id>).',
        },
        noteMap: {
          type: 'object',
          additionalProperties: { type: 'string' },
          description:
            'Optional map of { adjudicationIdOrNumber: noteText } to attach reviewer notes to Intermission items (--note <id=text>).',
        },
        artifactDir: {
          type: 'string',
          description: 'Optional Antigravity brain/<conversation-id> directory to sync a2ui_studio.html and okf_viz_studio.html.',
        },
      },
      required: ['runIdOrPath'],
    },
  },
  {
    name: 'oks_compile_studio',
    description:
      'Compile declarative A2UI v1.0 surface artifacts (a2ui_surface.json, a2ui.html) and the standalone Cytoscape OKF v0.3 knowledge graph explorer (viz.html) at zero LLM token cost.',
    inputSchema: {
      type: 'object',
      properties: {
        workspaceRoot: {
          type: 'string',
          description: 'Path to the workspace directory (e.g., "<project>/workspace").',
        },
        runId: {
          type: 'string',
          description: 'Optional run ID (defaults to latest run in workspace/runs/).',
        },
        artifactDir: {
          type: 'string',
          description: 'Optional Antigravity brain/<conversation-id> directory to sync a2ui_studio.html and okf_viz_studio.html.',
        },
      },
    },
  },
  {
    name: 'oks_spec_check',
    description:
      'Check live upstream specification parity across all three open pillars: ICM (RinDig/Interpretable-Context-Methodology), OKF v0.3 (open-knowledge-format/open-knowledge-format), and A2UI v1.0 (google/A2UI).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

async function handleToolCall(name, args = {}) {
  switch (name) {
    case 'oks_init_workspace': {
      const target = args.targetDir || process.cwd();
      const res = engine.initOksWorkspace(target, {
        overwrite: Boolean(args.overwrite),
      });
      resolveWorkspaceDir(path.join(res.targetDir, 'workspace'));
      return { text: JSON.stringify(res, null, 2) };
    }
    case 'oks_status': {
      const wsDir = resolveWorkspaceDir(args.workspaceRoot);
      const report = engine.getIcmPipelineStatus({
        workspaceRoot: wsDir,
        runId: args.runId ? String(args.runId) : undefined,
      });
      const text =
        args.format === 'json'
          ? JSON.stringify(report, null, 2)
          : engine.formatIcmPipelineStatus(report);
      const totalConcepts = Array.isArray(report.bundleConcepts) ? report.bundleConcepts.length : 0;
      const totalRuns = Array.isArray(report.runs) ? report.runs.length : 0;
      const stack = report.modelStack || {};
      return {
        text,
        _meta: {
          'org.a2ui/ui': {
            resourceUri: STATUS_CARD_RESOURCE_URI,
            mimeType: A2UI_MIME_TYPE,
            messages: [
              {
                version: '1.0',
                updateDataModel: {
                  surfaceId: 'oks-status-card',
                  path: '/',
                  value: {
                    heading: `Open Knowledge Studio — ${path.basename(path.dirname(wsDir)) || 'Workspace'}`,
                    modelStackSummary: `Models: ${stack.lightModel || 'gemini-4-hydrogen'} · ${stack.standardModel || 'gemini-4-neon'} · ${stack.deepModel || 'gemini-4-carbon'} (${stack.decisionModel || 'gemini-decision-2'})`,
                    bundleSummary: `OKF v0.3 Bundle: ${totalConcepts} concept(s)`,
                    runsSummary: `ICM Pipeline Runs: ${totalRuns} run(s)`,
                  },
                },
              },
            ],
          },
        },
      };
    }
    case 'oks_validate_bundle': {
      const strict = args.strict !== undefined ? Boolean(args.strict) : true;
      const bundlePath = String(args.bundleRoot || './workspace/bundle');
      resolveWorkspaceDir(path.dirname(path.resolve(bundlePath)));
      const report = engine.validateOkfBundle(bundlePath, { strict });
      return { text: JSON.stringify(report, null, 2) };
    }
    case 'oks_validate_icm': {
      const wsDir = resolveWorkspaceDir(args.workspaceRoot);
      const strict = args.strict !== undefined ? Boolean(args.strict) : true;
      const report = engine.validateIcmWorkspace({
        workspaceRoot: wsDir,
        promptsDir: args.promptsDir ? String(args.promptsDir) : undefined,
        strict,
      });
      return { text: JSON.stringify(report, null, 2) };
    }
    case 'oks_check_drift': {
      const bundlePath = String(args.bundleRoot || './workspace/bundle');
      resolveWorkspaceDir(path.dirname(path.resolve(bundlePath)));
      const report = await engine.checkOkfBundleDrift(bundlePath, {
        strict: Boolean(args.strict),
        stamp: Boolean(args.stamp),
        concurrency:
          typeof args.concurrency === 'number' && Number.isFinite(args.concurrency)
            ? args.concurrency
            : undefined,
        timeoutMs:
          typeof args.timeoutMs === 'number' && Number.isFinite(args.timeoutMs)
            ? args.timeoutMs
            : undefined,
      });
      return { text: JSON.stringify(report, null, 2) };
    }
    case 'oks_inventory': {
      const bundlePath = String(args.bundleRoot || './workspace/bundle');
      resolveWorkspaceDir(path.dirname(path.resolve(bundlePath)));
      const report = engine.getOkfBundleInventory(bundlePath, {
        duplicateThreshold:
          typeof args.duplicateThreshold === 'number' && Number.isFinite(args.duplicateThreshold)
            ? args.duplicateThreshold
            : undefined,
      });
      const text =
        args.format === 'ascii'
          ? engine.formatOkfBundleInventory(report)
          : JSON.stringify(report, null, 2);
      return { text };
    }
    case 'oks_verify_sources': {
      const wsDir = resolveWorkspaceDir(args.workspaceRoot);
      const toStringRecord = (obj) => {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
        const out = {};
        for (const [k, v] of Object.entries(obj)) {
          if (v !== undefined && v !== null) out[String(k)] = String(v);
        }
        return out;
      };
      const res = engine.verifyOkfConcept(String(args.runIdOrPath), {
        workspaceRoot: wsDir,
        by: args.by ? String(args.by) : undefined,
        rejectSourceIds: Array.isArray(args.rejectSourceIds)
          ? args.rejectSourceIds.map(String)
          : undefined,
        replaceSourceMap: toStringRecord(args.replaceSourceMap),
        addSources: Array.isArray(args.addSources) ? args.addSources : undefined,
        resolveMap: toStringRecord(args.resolveMap),
        deferIds: Array.isArray(args.deferIds) ? args.deferIds.map(String) : undefined,
        noteMap: toStringRecord(args.noteMap),
        artifactDir: args.artifactDir ? String(args.artifactDir) : undefined,
      });
      if (res.status === 'stable') {
        await engine.closeActiveA2uiPingPongListener?.({
          reason: 'verified',
          workspaceRoot: wsDir,
          runId: res.runId || String(args.runIdOrPath),
        });
      }
      const meta =
        res.runId && readA2uiResourceMessages(`a2ui://runs/${encodeURIComponent(res.runId)}/surface`)
          ? {
              'org.a2ui/ui': {
                resourceUri: `a2ui://runs/${encodeURIComponent(res.runId)}/surface`,
                mimeType: A2UI_MIME_TYPE,
              },
            }
          : undefined;
      return {
        text: JSON.stringify(res, null, 2),
        ...(meta ? { _meta: meta } : {}),
      };
    }
    case 'oks_compile_studio': {
      const wsDir = resolveWorkspaceDir(args.workspaceRoot);
      const a2uiRes = engine.generateA2uiSurface({
        workspaceRoot: wsDir,
        runId: args.runId ? String(args.runId) : undefined,
        artifactDir: args.artifactDir ? String(args.artifactDir) : undefined,
      });
      const vizRes = a2uiRes.bundleVizPath ? { outputPath: a2uiRes.bundleVizPath } : null;
      const runResourceUri = a2uiRes.runId
        ? `a2ui://runs/${encodeURIComponent(a2uiRes.runId)}/surface`
        : undefined;
      const hasReadableRunSurface =
        runResourceUri && Boolean(readA2uiResourceMessages(runResourceUri));
      return {
        text: JSON.stringify({ a2ui: a2uiRes, viz: vizRes }, null, 2),
        ...(hasReadableRunSurface
          ? {
              _meta: {
                'org.a2ui/ui': {
                  resourceUri: runResourceUri,
                  mimeType: A2UI_MIME_TYPE,
                },
              },
            }
          : {}),
      };
    }
    case 'oks_spec_check': {
      const res = await engine.checkUpstreamSpecs();
      return { text: JSON.stringify(res, null, 2) };
    }
    default:
      throw new Error(`Unknown MCP tool: ${name}`);
  }
}

let useContentLengthFraming = false;

function sendRpcMessage(obj) {
  const json = JSON.stringify(obj);
  if (useContentLengthFraming) {
    const byteLen = Buffer.byteLength(json, 'utf8');
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
  } else {
    process.stdout.write(`${json}\n`);
  }
}

async function dispatchRpc(msg) {
  if (!msg || typeof msg !== 'object') return;
  const { id, method, params } = msg;

  // Notifications have no `id`
  if (id === undefined || id === null) {
    return;
  }

  try {
    if (method === 'initialize') {
      const clientProto = String(params?.protocolVersion || '2024-11-05');
      sendRpcMessage({
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: clientProto,
          capabilities: {
            tools: {},
            resources: {},
          },
          serverInfo: SERVER_INFO,
        },
      });
      return;
    }

    if (method === 'ping') {
      sendRpcMessage({ jsonrpc: '2.0', id, result: {} });
      return;
    }

    if (method === 'tools/list') {
      sendRpcMessage({
        jsonrpc: '2.0',
        id,
        result: { tools: TOOLS },
      });
      return;
    }

    if (method === 'resources/list') {
      const resources = [
        {
          uri: STATUS_CARD_RESOURCE_URI,
          name: 'oks_status_card',
          title: 'Open Knowledge Studio Status Card',
          description:
            'Declarative A2UI v1.0 workspace status card template bound to /heading, /modelStackSummary, /bundleSummary, and /runsSummary.',
          mimeType: A2UI_MIME_TYPE,
        },
      ];
      const runs = discoverAvailableRunSurfaces();
      if (runs.length > 0) {
        resources.push({
          uri: 'a2ui://surface/latest',
          name: 'oks_latest_surface',
          title: `Latest ICM Run Surface (${runs[0].runId})`,
          description: 'Declarative A2UI v1.0 surface message list for the most recent ICM run.',
          mimeType: A2UI_MIME_TYPE,
        });
      }
      for (const r of runs) {
        resources.push({
          uri: `a2ui://runs/${encodeURIComponent(r.runId)}/surface`,
          name: `oks_run_${r.runId}`,
          title: `ICM Run Surface (${r.runId})`,
          description: `Declarative A2UI v1.0 surface message list for run ${r.runId}.`,
          mimeType: A2UI_MIME_TYPE,
        });
      }
      sendRpcMessage({
        jsonrpc: '2.0',
        id,
        result: { resources },
      });
      return;
    }

    if (method === 'resources/templates/list') {
      sendRpcMessage({
        jsonrpc: '2.0',
        id,
        result: {
          resourceTemplates: [
            {
              uriTemplate: 'a2ui://runs/{runId}/surface',
              name: 'oks_run_surface',
              title: 'Open Knowledge Studio Run Surface',
              description:
                'Declarative A2UI v1.0 surface envelope list (createSurface, updateComponents, updateDataModel) for an ICM run.',
              mimeType: A2UI_MIME_TYPE,
            },
          ],
        },
      });
      return;
    }

    if (method === 'resources/read') {
      const reqUri = String(params?.uri || '').trim();
      const resolved = reqUri ? readA2uiResourceMessages(reqUri) : null;
      if (!resolved) {
        sendRpcMessage({
          jsonrpc: '2.0',
          id,
          error: {
            code: -32602,
            message: `Unknown or unavailable A2UI resource URI: ${reqUri || '(empty)'}`,
          },
        });
        return;
      }
      sendRpcMessage({
        jsonrpc: '2.0',
        id,
        result: {
          contents: [
            {
              uri: resolved.uri,
              mimeType: A2UI_MIME_TYPE,
              text: JSON.stringify(resolved.messages),
            },
          ],
          ttlMs: resolved.ttlMs,
          cacheScope: resolved.cacheScope,
        },
      });
      return;
    }

    if (method === 'tools/call') {
      const toolName = String(params?.name || '');
      const toolArgs = params?.arguments || {};
      try {
        const out = await handleToolCall(toolName, toolArgs);
        sendRpcMessage({
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: out.text }],
            ...(out._meta ? { _meta: out._meta } : {}),
          },
        });
      } catch (toolErr) {
        sendRpcMessage({
          jsonrpc: '2.0',
          id,
          result: {
            content: [
              {
                type: 'text',
                text: `Error executing ${toolName}: ${toolErr?.message || String(toolErr)}`,
              },
            ],
            isError: true,
          },
        });
      }
      return;
    }

    sendRpcMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    });
  } catch (err) {
    sendRpcMessage({
      jsonrpc: '2.0',
      id,
      error: { code: -32603, message: err?.message || String(err) },
    });
  }
}

let rawBuffer = Buffer.alloc(0);
let rpcQueue = Promise.resolve();

function enqueueRpc(parsed) {
  rpcQueue = rpcQueue.then(() => dispatchRpc(parsed)).catch(() => {});
}

process.stdin.on('data', (chunk) => {
  rawBuffer = Buffer.concat([rawBuffer, Buffer.from(chunk)]);
  while (rawBuffer.length > 0) {
    const preview = rawBuffer.subarray(0, Math.min(rawBuffer.length, 64)).toString('utf8');
    if (/^Content-Length:/i.test(preview)) {
      useContentLengthFraming = true;
      const headerEnd = rawBuffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) break;
      const headerStr = rawBuffer.subarray(0, headerEnd).toString('utf8');
      const lenMatch = headerStr.match(/Content-Length:\s*(\d+)/i);
      if (!lenMatch) {
        rawBuffer = rawBuffer.subarray(headerEnd + 4);
        continue;
      }
      const bodyLen = parseInt(lenMatch[1], 10);
      const totalNeeded = headerEnd + 4 + bodyLen;
      if (rawBuffer.length < totalNeeded) break;
      const bodyStr = rawBuffer.subarray(headerEnd + 4, totalNeeded).toString('utf8');
      rawBuffer = rawBuffer.subarray(totalNeeded);
      try {
        enqueueRpc(JSON.parse(bodyStr));
      } catch {
        // Ignore malformed frame
      }
    } else {
      const nlIdx = rawBuffer.indexOf('\n');
      if (nlIdx === -1) break;
      const lineStr = rawBuffer.subarray(0, nlIdx).toString('utf8').trim();
      rawBuffer = rawBuffer.subarray(nlIdx + 1);
      if (!lineStr) continue;
      try {
        enqueueRpc(JSON.parse(lineStr));
      } catch {
        // Ignore non-JSON line
      }
    }
  }
});
