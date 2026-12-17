# Phase 1 Step A.5 Open-Data MCP Scaffolding & Phase 2 Intermission Audit Reference

## 1. Dual-Axis Pre-Flight Primary-Registry & Open-Data MCP Plugin Scaffolding

Many official statutory, corporate/establishment, cadastre, securities, clinical, patent, and standards registries either split `robots.txt` rules (allowing partial `googlebot` routes at the top while setting `User-agent: *`, `GPTBot`, `Google-Extended`, or `ChatGPT-User` `Disallow: /` in lower stanzas, or blocking `/eli/`, `/search`, `/api` paths) **or** serve entity portals as unindexed JS SPAs while publishing official **keyless Open Data archives or REST/JSON OpenAPI endpoints**.

### Dual-Axis Pre-Flight Sequence (~3s, Zero LLM Tokens)
1. **Axis 1 — Normative & Domain Registries (Always Active):**
   - Check `search_marketplace` (when available) for an existing MCP plugin.
   - Inspect **both HTTP status/headers and the entire body** of `https://<primary-registry>/robots.txt` top-to-bottom (`curl.exe -sSi "https://<primary-registry>/robots.txt"` or checking `.StatusCode`, headers, and body length—**never** pipe `Invoke-WebRequest | Select-Object -ExpandProperty Content` alone, which masks an empty `HTTP 202` `x-amzn-waf-action: challenge` or `HTTP 403`/`503` bot-wall as blank output, and never stop at the first `User-agent: googlebot` stanza). Treat any `HTTP 202`/`403`/`503` or `0`-byte WAF/JS bot challenge on `robots.txt` or primary statute pages (for example AWS CloudFront Bot Control on `eur-lex.europa.eu`, whose official machine-readable XHTML/Formex/RDF records are served keyless via EU Publications Office CELLAR `https://publications.europa.eu/resource/celex/<CELEX>`) **as an active crawler restriction** triggering Step A.5 `workspace/bundle/references/` hydration.
   - Run 1 targeted `search_web("<registry> open data API OR OpenAPI")` query (in the target language + English) and inspect discovered OpenAPI/Swagger/developer docs to distinguish **keyless public Open Data feeds/archives** (`.tar.bz2`, `.tar.gz`, `.zip`, `.xml`, `.json`) from **`API_KEY`-gated `/search` or `/ai/` endpoints** (and check reuse license). When probing content-negotiated legal or linked-data repositories (such as EU Publications Office Cellar `https://publications.europa.eu/resource/celex/<CELEX>`), always probe with `GET` (`curl.exe -sL -D - -o NUL` or bounded `fetch`, **never** `HEAD` / `curl -I`) and pass `Accept: application/xhtml+xml, application/xml;q=0.9, application/json;q=0.9, text/html;q=0.8` (plus `Accept-Language`, e.g., `eng`), since content-negotiation resolvers frequently reject `HEAD` or narrow `Accept: text/html` probes with `HTTP 404` or `406`.
2. **Axis 2 — Named-Entity, Establishment & Physical-Site Registries (When Anchored to an Organization, Facility, or Street Address):**
   - Triggered automatically whenever the project folder name, user prompt, or Layer 0/1 (`workspace/GEMINI.md` / `CONTEXT.md`) identifies a **specific organization, institution, company, facility, or physical street address / locality** (skip silently on generic non-entity topics).
   - Run 1 targeted `search_web("<jurisdiction> official business entity register OR address cadastre open data REST API")` query (and/or inspect the jurisdiction's national entity/establishment and geocoding/cadastre/sectoral-facility OpenAPIs).
   - **Establishment-to-Owner Hierarchy Walk:** Operating sites (schools, clinics, plants, branches) are typically registered as **sub-entities / establishments** under a **parent operating unit** and an **ultimate legal entity** (municipality, trust, parent company). Probe 1 live JSON record first to verify exact field names (e.g., physical site address vs legal postal address), then follow parent-entity links recursively up to the ultimate legal owner so organization IDs, legal forms, industry/activity codes, headcount, start/ownership dates, street address, and administrative/municipality codes come 100% from first-party registry JSON rather than third-party business-directory scrapers.
   - **Sectoral & Regulatory Facility-Facts JSON/REST APIs (Client-Rendered Official Portals):** Once the establishment's official registration/organization ID is resolved, check whether an official public-sector or regulatory facility-facts portal for that sector (e.g., education, childcare, healthcare, environmental, energy, or financial-supervision portals, which frequently render unit dashboards as client-side JS SPAs whose full tables and sub-indicators are omitted from web search snippets) exposes a keyless, `robots.txt`-permitted per-unit JSON/REST endpoint keyed by that official registration/facility ID (e.g., `/api/<unit-type>/<registration-id>`). When available, hydrate those structured operational indicators (enrollment/capacity, headcount/ranges, staffing and qualification ratios, floor/site area, survey or inspection sub-scores, regulated fees) directly into `workspace/bundle/references/` before Stage 1 runs rather than leaving structured unit tables to partial web search snippets:
     - **Complete Non-Null Field Harvest (`Object.keys` Inspection):** Inspect all non-null top-level and nested indicator keys of the unit JSON payload before writing the Markdown template so unit headcount fields and complete `100%` compositional breakdowns (all category shares, not just the top 1–2 roles) are preserved.
     - **Sibling Regional / National Benchmark Endpoint Check:** When a per-unit JSON response includes unit and local/municipality benchmarks (along with a jurisdiction/region code) while omitting national/macro benchmarks, check the portal's OpenAPI spec or public SPA route table for a lightweight keyless sibling aggregate endpoint keyed by that jurisdiction code (e.g., `/api/<municipality-or-region>/<code>`) so all `[Unit | Local/Regional | National]` benchmark columns are hydrated deterministically at zero LLM search tokens.
   - **Public Cadastral Building & Dual-Layer Terrain/Surface Enrichment (Atomic Physical-Site Triple When Address/Coordinates Present):** Once geocoding resolves the parcel ID and coordinates, whenever keyless **open-licensed** cadastral building (`OGC WFS` / `OGC API - Features` / INSPIRE Buildings) and airborne LiDAR elevation (`DTM` + `DSM`/`DOM`) services exist for the jurisdiction, wire **all three together** (never stopping after `DTM` ground elevation alone) so macro-exterior site facts append into the **same** `references/<entity-slug>.md` file (`+~10` lines, `0` extra files):
     - **Parcel Building Sweep (`OGC WFS` / `OGC API`):** On `OGC WFS 2.0`, pass `bbox=minLon,minLat,maxLon,maxLat,CRS:84` in `lon,lat` axis order, inspect 1 returned `<wfs:member>` / GeoJSON feature before writing selectors (cadastral WFS features often join via internal address/parcel foreign-key IDs rather than human parcel numbers, and `<gml:Point srsName="...">` under `EPSG::4258`/`4326` encodes `<gml:pos>` as `lat lon`), and harvest all parcel structures (structure count, building IDs, official building-use classification codes, and heritage flags).
     - **Paired `DTM` Ground + `DSM`/`DOM` Surface Elevation (`DSM − DTM` Roof Height):** Sample **both** `DTM` (ground elevation above sea level + terrain/land-cover class) and `DSM`/`DOM` (first-return surface elevation) at the cadastral building-point/footprint coordinates on the parcel (rather than an open yard/driveway road-address pin where `DSM − DTM ≈ 0 m`) to compute **`DSM − DTM` approximate roof height above ground** (e.g., `~4 m` single-story pavilion vs. multi-story block). **Always verify the elevation service's `/openapi.json` / `GetCapabilities` path vs. query parameters (e.g., `/datasources/{layer}/point`) and assert in `--sync` that the `DSM`/`DOM` response's dataset/layer identifier and elevation value differ from `DTM` (`X-OKS-W04` rejects `DOM − DTM = 0.00 m` / shared query-only base paths)**, since many elevation REST endpoints return `HTTP 200` with default `DTM` ground data while silently ignoring unrecognized query parameters.
     - **Strict Licensing, Privacy & ToS Red Lines:** **Only** query keyless public open-data feeds (`NLOD` / `CC BY` / `CC0` / `ODbL` / statutory open-government terms, attributed in `x-okstudio-license` + `sources[]`). **Never** scrape or ingest proprietary street-view, 3D-tile, or aerial imagery (Google Street View / Maps / Earth, Apple Look Around, Bing, restricted orthophotos), **never** probe login-gated cadastral APIs or municipal building-permit blueprints, and **never** extract private residential interiors or facility security/evacuation floor plans.
   - **Unified or Per-Registry Plugin Choice:** When both Axis 1 and Axis 2 match, you may expose both normative-record and entity/site sync tools inside a single unified workspace plugin (`.agents/plugins/<workspace>-open-data-mcp/`) or separate per-registry plugins (`.agents/plugins/<registry>-mcp/`), writing `workspace/bundle/references/<entity-slug>.md` (`~2–4 KB`) alongside normative references within the 6-file / `36,000`-char Layer 2 hydration budget.

### Reusable Workspace MCP Plugin Layout (`.agents/plugins/<registry>-mcp/`)
Never write disposable Python/shell scripts in `scratch/`. Scaffold a zero-dependency Node.js workspace plugin:
- `.agents/plugins/<registry>-mcp/plugin.json`:
  Include standard Antigravity manifest fields (`name`, `displayName`, `description`, `author`, `homepage`, `repository`). Keep MCP servers in `mcp_config.json`, never inside `plugin.json` (and omit unsupported keys like `license`).
- `.agents/plugins/<registry>-mcp/mcp_config.json`:
  Use a globally unique prefixed server key (`"<registry>-open-data"`) and plugin-relative `"args": ["mcp/index.mjs"]`.
- `.agents/plugins/<registry>-mcp/mcp/index.mjs`:
  Resolve `REPO_ROOT = path.resolve(import.meta.dirname, '../../../..')` so both Antigravity (`mcp/index.mjs` from plugin root) and CLI sync (`node .agents/plugins/<registry>-mcp/mcp/index.mjs --sync`) resolve `workspace/bundle/references/` cleanly. Cache downloaded archives in gitignored `.cache/open-data/` using `curl.exe -sLo <file>` or Node `fetch()` to disk first, then extract via `tar -xf <file>` (**never** pipe binary `curl.exe | tar` in Windows PowerShell 5.1, which corrupts binary streams as UTF-16 text).
  Guard CLI sync behind `if (process.argv.includes('--sync')) { ... process.exit(0); }` and run a zero-dependency dual-framing JSON-RPC 2.0 stdio MCP fallback otherwise (never write diagnostics to `stdout` in MCP mode—use `console.error`):
  ```js
  if (process.argv.includes('--sync')) { await syncAll(); process.exit(0); }

  let useContentLengthFraming = false, rawBuffer = Buffer.alloc(0);
  const sendRpc = (obj) => {
    const json = JSON.stringify(obj);
    process.stdout.write(useContentLengthFraming ? `Content-Length: ${Buffer.byteLength(json, 'utf8')}\r\n\r\n${json}` : `${json}\n`);
  };
  const dispatchRpc = async (msg) => {
    if (!msg || typeof msg !== 'object' || msg.id == null) return;
    const { id, method, params } = msg;
    try {
      if (method === 'initialize') return sendRpc({ jsonrpc: '2.0', id, result: { protocolVersion: String(params?.protocolVersion || '2024-11-05'), capabilities: { tools: {} }, serverInfo: SERVER_INFO } });
      if (method === 'ping') return sendRpc({ jsonrpc: '2.0', id, result: {} });
      if (method === 'tools/list') return sendRpc({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
      if (method === 'tools/call') return sendRpc({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: await handleToolCall(String(params?.name || ''), params?.arguments || {}) }] } });
      sendRpc({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
    } catch (err) {
      sendRpc({ jsonrpc: '2.0', id, error: { code: -32603, message: err?.message || String(err) } });
    }
  };
  process.stdin.on('data', (chunk) => {
    rawBuffer = Buffer.concat([rawBuffer, Buffer.from(chunk)]);
    while (rawBuffer.length > 0) {
      if (/^Content-Length:/i.test(rawBuffer.subarray(0, 64).toString('utf8'))) {
        useContentLengthFraming = true;
        const hdrEnd = rawBuffer.indexOf('\r\n\r\n');
        if (hdrEnd === -1) break;
        const lenMatch = rawBuffer.subarray(0, hdrEnd).toString('utf8').match(/Content-Length:\s*(\d+)/i);
        if (!lenMatch) { rawBuffer = rawBuffer.subarray(hdrEnd + 4); continue; }
        const total = hdrEnd + 4 + parseInt(lenMatch[1], 10);
        if (rawBuffer.length < total) break;
        const body = rawBuffer.subarray(hdrEnd + 4, total).toString('utf8');
        rawBuffer = rawBuffer.subarray(total);
        try { void dispatchRpc(JSON.parse(body)); } catch {}
      } else {
        const nl = rawBuffer.indexOf('\n');
        if (nl === -1) break;
        const line = rawBuffer.subarray(0, nl).toString('utf8').trim();
        rawBuffer = rawBuffer.subarray(nl + 1);
        if (line) { try { void dispatchRpc(JSON.parse(line)); } catch {} }
      }
    }
  });
  ```
- **OKF v0.3 `type: Reference` Distillation (`workspace/bundle/references/<slug>.md` — Zero `src/` Reads Needed):**
  Write plain UTF-8 Markdown files directly to `workspace/bundle/references/<slug>.md` without importing `src/`. `loadWorkspaceLayers()` automatically hydrates up to **6 top-ranked** `references/*.md` files into Stage 1 `{{bundleContext}}` within a **`<= 12,000`-char (`~12 KB`) per-file cap AND a `36,000`-char (`~36 KB`) combined total budget** across all hydrated references—so when distilling 5–6 reference files, average **`<= 5.5–6 KB` per file** (focused on complete target chapters/sections rather than full multi-MB statutes):
  - **MANDATORY EXTRACTION INTEGRITY RULES (Enforced by `X-OKS-W01`..`X-OKS-W04` in `--validate-bundle --strict` & `ICM-W108` in `--validate-icm`):**
    1. **Inspect DOM/Schema First:** Always inspect 1 extracted XML/JSON record's actual element tags (e.g., `<article>` vs `<section>` vs `<entry>`) before writing element selectors.
    2. **Match Multi-Record Archive Entries by `<title>` Metadata (Never Guess Filename Date Prefixes):** When selecting records from multi-record bulk archives (`.tar.bz2`, `.tar.gz`, `.zip`, etc.), **never** guess filename date prefixes—always locate target records by searching `<title>` metadata inside the archive and populate the `Reference` frontmatter `title` directly from the extracted record's own `<title>` element rather than a hardcoded string.
    3. **Preserve Table Row Boundaries:** Convert HTML/XML `<tr>`/`<th>`/`<td>` tables into Markdown pipe rows (`| col1 | col2 |`) before stripping remaining tags—never flatten tables into whitespace where adjacent row values merge.
    4. **Fail Fast on `0` Matches, Guard Statute Section Boundaries, and Drop Trailing Unpunctuated Subheadings (`X-OKS-W01`/`X-OKS-W02`):** If an element filter matches `0` nodes, `throw new Error(...)` immediately—**never** fall back to `rawText.slice(0, maxChars)` (which dumps preambles/tables of contents mid-word and triggers strict `X-OKS-W01`/`X-OKS-W02` failures). When matching target statute section numbers (e.g., `§ 26`), guard with `(?![-\d])` rather than `\b` so cross-references to hyphenated sections in other acts (`§ 1-3`, `§ 26-1`) do not match as false positives. Always truncate only at complete unit/paragraph boundaries (discarding any trailing unpunctuated commentary subheading such as `<i>Til § 1 tredje ledd</i>` if its body paragraph did not fit within `maxChars`), and guard optional JSON fields against `undefined`/`null` before interpolating into Markdown bullets.
    5. **Zero Parametric Claims in `Reference` Frontmatter:** Keep `title` and `description` strictly neutral descriptions of the document/unit scope—**never** hardcode unverified classifications, categories, or numeric thresholds from parametric memory inside `title` or `description`.
    6. **Record Only Exact `HTTP 200`- & Schema-Verified `sources[].resource` URLs (Never Synthesize Untested or Silently Ignored Query Parameters):** Every `sources[].resource` URI written by `--sync` must be an exact URL (plus optional `#<entry-path>` fragment for archives) that was actually fetched, returned `HTTP 200`, and matches the endpoint's documented OpenAPI / Swagger / `GetCapabilities` path and parameter schema. Never assume an unprobed query parameter took effect solely because the server returned `HTTP 200` (many REST APIs silently ignore unknown query parameters and return default layer/entity data; when querying distinct layers such as `DSM` vs. `DTM`, check `/openapi.json` for path routes like `/datasources/{layer}/...` and assert the returned payload's layer identifier or value differs). Use a per-ID REST self-URI (e.g., `/entities/<id>`) **only** when that exact self-URI was fetched with `HTTP 200`; if an API only exposes a search/filter endpoint (e.g., `/search?...`), record the exact `HTTP 200` request URL—**never** invent untested query parameters or paths from JSON response fields.
  - `type: Reference`, `title`, `description`, `tags`, `status: stable`, optional `x-okstudio-license` (never put `okf_version` or unprefixed `license` on individual concepts—`okf_version: "0.3"` and `license` belong only on bundle-root `workspace/bundle/index.md` per `SPEC.md` §§4.1 & 8.1; always namespace any custom producer extension keys on concepts or `sources[]` under `x-okstudio-*`, e.g., `x-okstudio-license`, rather than bare single-prefix `x-*` keys).
  - `generated: { by: "<registry>-open-data-sync/1.0", at: "<RFC3339>" }`
  - `verified: [{ by: "<registry>-open-data-sync/1.0", at: "<RFC3339>" }]` (yields `trust_tier: machine-confirmed`)
  - `stale_after: "<RFC3339>"`
  - `sources: [{ id, resource, title, mime_type, retrieved_at, last_modified }]`—use `mime_type: "application/xml"` for XML/XHTML-namespaced records (appending `#<entry-path>`, e.g., `https://.../archive.tar.bz2#path/to/record.xml`, whenever multiple records come from the same bulk archive so cross-source deduplication preserves each record distinctly) and `mime_type: "application/json"` with each record's **exact `HTTP 200`-fetched REST URI** (preferring a verified `/entities/<id>` self-URI when fetched directly, or the exact `HTTP 200` query URL when no per-ID endpoint exists—never construct unprobed URLs) for Axis 2 entity/establishment/site OpenAPI records.
  - Run `npm run cli:viz` (or `oks_compile_studio` / `--viz`), `npm run cli:validate -- --strict` (or `oks_validate_bundle` — checks OKF v0.3 `E002, E004–E007`, `W101–W108, W110, W115–W118, W120, W122–W123, W125`, `I201, I203–I204`, plus `X-OKS-W01` mid-sentence truncation and `X-OKS-W02` missing scoped title targets), and `node bin/oks.mjs --check-drift --stamp workspace/bundle/references` (or `oks_check_drift` with `stamp: true` — confirms `0` `unreachable` `HTTP 4xx/5xx` URLs and stamps `x-okstudio-content-sha256` / `x-okstudio-etag` onto `sources[]` without mutating `generated.at` per `SPEC.md` §5.2, giving dynamic `Cache-Control: no-cache` JSON endpoints a deterministic cryptographic baseline) AND spot-check the generated `references/*.md` files to verify complete extracted units before running Stage 1.

---

## 2. Stage 1 Pure ICM + OKF v0.3 Audit & Intermission Checklist

After `--stage1` completes:
1. **Verify Filesystem Traces & Read Full `research_summary.md` End-to-End:**
   - `workspace/runs/<runId>/meta.json` (`stage1Telemetry`: `thinkingLevel`, `thoughtSteps`, `searchQueries`, `inputTokens`, `thoughtsTokens`, `outputTokens`, `totalTokens`, `durationMs`).
   - `stages/01_research/input/prompt_assembled.md` & `stages/01_research/output/thinking_trace.md`.
   - Read the **entire** `stages/01_research/output/research_summary.md` to true EOF through the bottom Discrepancies / Source Conflicts / Intermission / Footnotes section right after Stage 1 finishes—if `read_file` truncates at `800` lines or `46,080` bytes, immediately call `read_file` again with `StartLine` / `ByteOffset` until EOF, **before** the turn that launches `cli:ping-pong` (never batch a partial top-of-file read in the same turn as `cli:ping-pong`)—alongside `workspace/bundle/` (`index.md`, `log.md`, `research/<slug>.md`).
2. **Source-Domain Provenance, Dead-Link (`HTTP 404`/`410`), Broken-Archive Mismatch & CSP Auto-Remediation (`machine-confirmed` — Before `cli:ping-pong`):**
   - Cross-check each source's `id`, `title`, `mime_type`, unwrapped `resource` URL, `x-okstudio-http-status`, and `last_modified` timestamp (HTTP `Last-Modified` + W3C HTML `<meta>`/JSON-LD + ISO 32000 PDF `/ModDate` & XMP).
   - Verify formal alphanumeric IDs appear verbatim in grounded sources rather than echoed from search queries.
   - If any source triggered `[Provenance Dead-Link Warning]` (`deadSourceIds` / `x-okstudio-http-status: 404` or `410` — replace with an active canonical authority page via `--replace-source`, or remove via `--reject-source` when co-cited/redundant), if Stage 1's body or bottom Discrepancies/Intermission section flags a broken archive/source mismatch (e.g., an archive `#<entry-path>` or hydrated `references/*.md` pointing to the wrong record), or if any source is an unambiguously superseded archive snapshot on a current-rule claim, triggered `[Provenance CSP Warning]` (`application/pdf` with `Content-Security-Policy: object-src 'none'`, causing `ERR_BLOCKED_BY_CLIENT` in Chromium inline viewers) when an equivalent canonical `text/html` authority page exists, or is a secondary business/directory aggregator when an official per-entity REST OpenAPI or registry page exists, complete `machine-confirmed` auto-remediation **before** launching `cli:ping-pong` and presenting Intermission Studio (re-syncing any mis-targeted `references/<slug>.md` by `<title>` metadata if applicable; `verifyOkfConcept` also automatically marks any `workspace/bundle/references/<slug>.md` whose `sources[]` are all rejected as `status: deprecated` so `loadWorkspaceLayers()` omits it on future runs):
     ```bash
     npm run cli:verify -- <runId> --by "icm-co-architect/gemini-4" --replace-source <oldId=activeId_or_canonical_URL> [--reject-source <oldId>] --artifact-dir "<artifactDir>"
     # (or in Plugin Mode: node "<pluginRoot>/bin/oks.mjs" --cwd "<projectDir>" --verify <runId> ...)
     ```
   - **Targeted Post-Context Conflict & Gap Re-Run (`cli:resolve-gaps`):** Stage 1 automatically runs Checkpoint 1.5 across both `select-value` source conflicts and `open-gap` items using Turn 1's discovered identifiers and conflicting values. Whenever unresolved public discrepancies or open gaps still remain after adding new `bundle/references/*.md` records or spotting extra context during pre-Intermission review, re-run ONLY the targeted conflict/gap resolver (~15s, ~6k–10k tokens instead of re-running Stage 1):
     ```bash
     npm run cli:resolve-gaps -- <runId> [--item <id1,id2>] [--hint "<targeted lookup context>"] --artifact-dir "<artifactDir>"
     # (or in Plugin Mode: node "<pluginRoot>/bin/oks.mjs" --cwd "<projectDir>" --resolve-gaps <runId> ...)
     ```
3. **Post-Intermission Source Curation & Conflict Adjudication (`human-reviewed`):**
   - In Intermission Studio (`a2ui_studio.html`), interactive Section 6 conflict/discrepancy cards allow the human reviewer to approve source switches (`source-switch`), select the authoritative value between conflicting sources (`select-value`), or mark open gaps to check later (`open-gap` -> `check-later`) with optional reviewer notes.
   - When Ping-Pong wakes up from **`🚀 Approve & Send to AGY`**, apply all curated source and adjudication flags in `<50ms` at zero LLM token cost:
     ```bash
     npm run cli:verify -- <runId> --by "human:<reviewer>" [--replace-source <oldId=newIdOrUrl>] [--reject-source <id1,id2>] [--add-source "<url>[|<title>]"] [--resolve "<id=val>"] [--defer <id1,id2>] [--note "<id=text>"] --artifact-dir "<artifactDir>"
     # (or in Plugin Mode via `oks_verify_sources` with `replaceSourceMap`, `rejectSourceIds`, `addSources`, `resolveMap`, `deferIds`, `noteMap`, or `node "<pluginRoot>/bin/oks.mjs" --cwd "<projectDir>" --verify <runId> ...`)
     ```
   - Persists `x-okstudio-adjudications` in `research_summary.md` and `workspace/bundle/research/<slug>.md` (`status: stable`, `trust_tier: human-reviewed`), automatically feeding `VERIFIED INTERMISSION ADJUDICATIONS` (`[RESOLVED]` authoritative values and `[CHECK LATER]` local verification items) into Stage 2.
4. **Strict OKF v0.3 Actor Hygiene (`SPEC.md` §7 `W103`):**
   - Actor strings (`generated.by`, `verified[].by`, `sources[].author`) must match `<producer>/<version>` or `<scheme>:<id>` with **no whitespace** (e.g., `icm-co-architect/gemini-4`, `human:ana-lindqvist`, `team:safety-ops`). `verifyOkfConcept()` normalizes spaces to hyphens automatically.
