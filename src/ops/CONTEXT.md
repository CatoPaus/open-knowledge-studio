# Upstream Spec Lock, Pipeline Status & Zero-Token Bundle Diagnostics (`src/ops/CONTEXT.md`)

Operational diagnostics for upstream 3-pillar specification parity (`npm run spec:check`), zero-token 5-layer ICM contract verification (`npm run cli:validate-icm`), live HTTP source-drift & link-rot auditing (`npm run cli:drift`), OKF v0.3 bundle inventory (`npm run cli:inventory`), and pipeline inspection (`npm run cli:status`).

---

## Chunk Map

| File | Responsibility | Key Exports |
| :--- | :--- | :--- |
| [`spec-check.ts`](./spec-check.ts) | Compares [`specification/UPSTREAM_LOCK.json`](../../specification/UPSTREAM_LOCK.json) against live GitHub commits and protocol versions across `RinDig/Interpretable-Context-Methodology` (`icm`), `open-knowledge-format/open-knowledge-format` (`okf`), and `google/A2UI` (`a2ui`). | `UpstreamPillarCheckResult`, `checkUpstreamSpecs` |
| [`status.ts`](./status.ts) | Walks `workspace/bundle/` and `workspace/runs/` at zero token cost, aggregating active model-tier stack (`resolveOksModelStack`), Stage 1–4 status, trust tiers, staleness, source counts, downstream token telemetry, and ASCII/JSON pipeline dashboards. | `IcmBundleConceptStatus`, `IcmRunStageNodeStatus`, `IcmRunPipelineStatus`, `IcmPipelineStatusReport`, `getIcmPipelineStatus`, `formatIcmPipelineStatus` |
| [`icm-check.ts`](./icm-check.ts) | Zero-token, zero-network static validator for the 5-layer ICM workspace (`workspace/GEMINI.md`, `workspace/CONTEXT.md`, `prompts/01_research.md`..`04_audio.md` YAML frontmatter/schema/Handlebars variables/`<=80`-char `04_audio.md` anti-drift guard, `_config/voice_guide.md`, and `_config/locale.json` `{token}` placeholder parity). | `IcmValidationFinding`, `IcmWorkspaceValidationReport`, `validateIcmWorkspace`, `formatIcmWorkspaceValidation` |
| [`drift.ts`](./drift.ts) | Zero-token parallel HTTP `HEAD`/`Range` source-drift and link-rot auditor across `workspace/bundle/` with per-host concurrency pacing (`maxPerHostConcurrency`), polite `HTTP 429` `Retry-After` retry, and RFC 9111 `Date - Age` CDN origin-cache clock-echo filtering, comparing HTTP status, `ETag`, `Last-Modified`, and optional `x-okstudio-content-sha256` normalized SHA-256 digests (with `--stamp` support). | `OkfSourceDriftVerdict`, `OkfSourceDriftItem`, `OkfBundleDriftOptions`, `OkfBundleDriftReport`, `computeNormalizedSourceSha256`, `checkOkfBundleDrift`, `formatOkfBundleDrift` |
| [`inventory.ts`](./inventory.ts) | Zero-token structural inventory of an OKF v0.3 bundle: counts by `type`, `status`, and `trust_tier`, tag & frontmatter key histograms, source-authority domain distribution, cross-concept source overlap, unreferenced `references/*` detection, and near-duplicate concept title pairs. | `OkfInventoryConceptEntry`, `OkfBundleInventoryReport`, `getOkfBundleInventory`, `formatOkfBundleInventory` |
| [`init-workspace.ts`](./init-workspace.ts) | Scaffolds clean `prompts/` + `workspace/` starter files into any target directory when running Open Knowledge Studio as an installed Antigravity plugin (`--init` / `oks_init_workspace`). | `InitOksWorkspaceOptions`, `InitOksWorkspaceResult`, `initOksWorkspace` |
| [`index.ts`](./index.ts) | Public barrel re-exporting all `ops` modules. | `*` |

---

## Invariants
- **Allowed Imports:** Node.js built-ins + `../interactions/index.js`, `../okf/index.js`, `../viz/index.js`, and `../a2ui/index.js`. Never import from `pipeline`.
- **Path Resolution:** [`spec-check.ts`](./spec-check.ts) resolves `specification/UPSTREAM_LOCK.json` via `process.cwd()` first and `new URL('../../specification/UPSTREAM_LOCK.json', import.meta.url)` second so it works regardless of working directory.
