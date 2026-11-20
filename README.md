# Open Knowledge Studio (`ICM` · `OKF v0.3` · `A2UI v1.0`)

**Open Knowledge Studio** (`open-knowledge-studio`) is a zero-dependency grounded research, compounding knowledge graph, and interactive surface engine built in TypeScript and Node.js. It unites three open architectural pillars on top of the **Google AI Interactions & Decisions APIs (`/v1beta/interactions` · `/v1beta/decisions`)** and the **Google Gemini 4 Tier Architecture (`gemini-4-hydrogen` · `gemini-4-neon` · `gemini-4-carbon` + `gemini-decision-2`)**—with **zero runtime `npm` dependencies** and **zero external AI orchestration framework bloat**:

1. **Interpretable Context Methodology (`ICM` — [`RinDig/Interpretable-Context-Methodology`](https://github.com/RinDig/Interpretable-Context-Methodology), Jake Van Clief, [`arXiv:2603.16021`](https://arxiv.org/abs/2603.16021)):** A declarative, filesystem-first 4-stage pipeline architecture (`01_research` → `02_script` → `03_visuals` → `04_audio`) where every context layer (`Layers 0–4`), assembled input prompt (`prompt_assembled.md`), reasoning/search trace (`thinking_trace.md`), zero-output-token System-1 decision log (`decision_trace.json`), and handoff artifact lives as plain Markdown, JSON, JPEG/PNG, or WAV on disk, paired with zero-token pipeline status inspection (`npm run cli:status`).
2. **Open Knowledge Format (`OKF v0.3` — [`open-knowledge-format/open-knowledge-format`](https://github.com/open-knowledge-format/open-knowledge-format) · [Field Notes — Discussion #49](https://github.com/open-knowledge-format/open-knowledge-format/discussions/49)):** Dual-axis primary-registry & cadastral Open-Data reference hydration (`bundle/references/`), grounded provenance (`retrieved_at`, HTTP/HTML/PDF `last_modified`, `CSP: object-src 'none'` inline-viewer detection), structural domain-mismatch auditing, autonomous Turn-2 public evidence-gap resolution (`system_input`), interactive Intermission conflict adjudication (`x-okstudio-adjudications` via `cli:verify` at `<50ms` / `0` tokens), current-only `trust_tier` gating (`unverified` → `machine-confirmed` → `human-reviewed`), and a compounding multi-concept knowledge graph (`viz.html`).
3. **Agent-to-UI (`A2UI v1.0` — [`google/A2UI`](https://github.com/google/A2UI)) & Interactive Co-Architect Studio:** Compiles verified artifacts into declarative RFC 6901 JSON Pointer surfaces (`a2ui_surface.json` / `.jsonl` using `@path`, `@call`, and multi-catalog `@catalogId` bindings) and a self-contained, zero-CDN offline Studio (`a2ui.html`) featuring Stage-1 Intermission source curation & conflict cards with reactive loopback wakeup (`cli:ping-pong`), on-the-fly any-language UI & prosody localization (`_config/locale.json`), visual-QA-verified `16:9` editorial illustrations, locked single/dual-voice studio narration, interactive checklists, case simulators, quizzes, and live knowledge graphs.

```mermaid
flowchart LR
  OD["Dual-Axis Open Data<br/>bundle/references/*.md"] --> S1["Stage 1: 01_research<br/>neon / carbon + Search"]
  S1 --> GR["Turn-2 Gap Resolver<br/>decision-2 + system_input"]
  GR --> INT["Intermission Studio<br/>cli:ping-pong + cli:verify"]
  INT --> S2["Stage 2: 02_script<br/>Sealed JSON Synthesis"]
  S2 --> S3["Stage 3: 03_visuals<br/>nano-banana-3 + Visual QA"]
  S2 --> S4["Stage 4: 04_audio<br/>Voice Director + Voice Lock"]
  S3 --> UI["A2UI v1.0 Offline Studio<br/>a2ui.html + viz.html"]
  S4 --> UI
```

---

## Live Public Showcases (Self-Contained `A2UI v1.0` + `OKF v0.3`)

Explore four end-to-end knowledge studios generated autonomously from this template (zero hand-edited content, `100%` live-verified primary sources, text-free `16:9` illustrations, locked studio voice narration, interactive `FlowDiagram` ASTs, and zero-dependency ISO 32000-1 PDF source verification):

| Domain & Locale | Live Interactive Studio (`A2UI v1.0`) | Live Provenance Graph (`OKF v0.3`) | Source Repository & Primary Registries |
| :--- | :--- | :--- | :--- |
| **Northern Lights CO₂ Terminal Øygarden** (`nb-NO` · Industrial CCS & STEM) | [🚀 Open Live Studio](https://catopaus.github.io/northern-lights-co2-terminal-oygarden/) | [🕸️ Knowledge Graph](https://catopaus.github.io/northern-lights-co2-terminal-oygarden/viz.html) | [`CatoPaus/northern-lights-co2-terminal-oygarden`](https://github.com/CatoPaus/northern-lights-co2-terminal-oygarden) — Lovdata, Brreg, Kartverket LiDAR, Havtil, Miljødirektoratet (`43` sources, `11.8 min` locked `nb-NO` audio) |
| **Bryggen in Bergen — UNESCO World Heritage** (`nb-NO` · Cultural Heritage Law) | [🚀 Open Live Studio](https://catopaus.github.io/bryggen-bergen-kulturminne/) | [🕸️ Knowledge Graph](https://catopaus.github.io/bryggen-bergen-kulturminne/viz.html) | [`CatoPaus/bryggen-bergen-kulturminne`](https://github.com/CatoPaus/bryggen-bergen-kulturminne) — Lovdata (*Kulturminneloven*), Brreg, Kartverket LiDAR, Riksantikvaren, Commons/Openverse (`56` sources, `19.9 min` dual-voice `nb-NO` audio) |
| **EU AI Act Open-Source & GPAI Guide** (`en-US` · Supra-National Software Law) | [🚀 Open Live Studio](https://catopaus.github.io/eu-ai-act-oss-guide/) | [🕸️ Knowledge Graph](https://catopaus.github.io/eu-ai-act-oss-guide/viz.html) | [`CatoPaus/eu-ai-act-oss-guide`](https://github.com/CatoPaus/eu-ai-act-oss-guide) — EU Cellar REST API (`Regulation (EU) 2024/1689` & `2026/1744`), European Commission `C(2025) 5045`, OSI `OSAID 1.0` (`31` sources, `14.6 min` dual-voice audio) |
| **Yosemite Valley Visitor & Backcountry Safety** (`en-US` · Federal Wilderness Safety) | [🚀 Open Live Studio](https://catopaus.github.io/yosemite-valley-safety/) | [🕸️ Knowledge Graph](https://catopaus.github.io/yosemite-valley-safety/viz.html) | [`CatoPaus/yosemite-valley-safety`](https://github.com/CatoPaus/yosemite-valley-safety) — `36 CFR`, NPS Superintendent's Compendium, USGS Pohono Gage, NOAA CNRFC, Commons/Openverse (`59` sources, `11.3 min` dual-voice audio) |

> **1-Click GitHub Pages Deployment Built In:** Every repository created from this template includes [`.github/workflows/pages.yml`](./.github/workflows/pages.yml). Once you push a completed run (`workspace/bundle/a2ui.html`) and set **Settings → Pages → Build and deployment → Source: GitHub Actions**, GitHub automatically serves your self-contained Studio at `/`, Provenance Graph at `/viz.html`, and raw `OKF v0.3` Markdown bundle at `/bundle/index.md` with **zero duplicate megabytes in Git** (see our production field notes in [`open-knowledge-format` Discussion #49](https://github.com/open-knowledge-format/open-knowledge-format/discussions/49)).

---

## For AI Architects, Executives & Shareholders — Business Case, Customer Trust & ROI

Most enterprise AI initiatives stall between prototype and revenue for one reason: **company owners, compliance officers, and B2B customers cannot bet their reputation or legal liability on a black-box chatbot that silently guesses.** When two documents disagree, a statute updates, or a neural voice/image model renders a number, standard RAG and single-prompt agents routinely blend facts, invent links, or drift out of compliance without warning.

**Open Knowledge Studio** solves the business-trust bottleneck by turning AI synthesis into an **auditable, repeatable manufacturing line for high-trust knowledge products**:

| Business Dimension | Manual SME & Agency Production | Standard Chatbots / Black-Box RAG | Open Knowledge Studio (`ICM` + `OKF` + `A2UI`) |
| :--- | :--- | :--- | :--- |
| **Customer & Auditor Trust** | High, but static PDFs/slides go stale quickly | **Low** — opaque answers, broken links, silent hallucinations | **Verifiable by click** — every claim, diagram & spoken figure links inline to its primary statute, registry, or PDF page |
| **Liability & Compliance Risk** | Human-reviewed, slow to audit across updates | **High** — silently averages conflicting rules; hard to defend under EU AI Act / sector audits | **Controlled** — conflicts are quarantined for explicit sign-off (`human-reviewed`); downstream synthesis is sealed off from the open web |
| **Time & Cost per Deliverable** | `4–8 weeks` · `$15,000–$50,000` (SME + writer + designer + voice talent + web dev) | Cheap per chat turn, but **not shippable** as a certified customer product | **`~10 minutes` · `~$1.50` in API compute** for research, verified citations, visuals, dual-voice audio & interactive web app |
| **Multilingual Market Expansion** | Separate translation, legal check & voice studio per country | Ad-hoc chat translation frequently alters regulated numerals & terms | **Instant localization** — auto-synthesizes regional UI, deterministic number/date speech rules & locked studio voices in any locale |
| **Regulatory Drift & Maintenance** | Expensive periodic manual re-audits | **Silent decay** until a customer reports wrong advice | **Zero-token drift alerts** — cryptographic `SHA-256` checks flag the exact upstream source that changed so you re-compile in minutes |
| **IP Ownership & Vendor Lock-In** | Scattered slide decks & agency source files | Locked inside proprietary SaaS seats, vector DBs & framework churn | **100% company-owned Git IP** — `0` runtime dependencies, `0` SaaS subscriptions, MIT-licensed Markdown + single-file offline HTML |

1. **Unlock Revenue in High-Trust Markets:** Sell interactive compliance portals, customer onboarding studios, technical certifications, due-diligence briefings, and sales-enablement hubs into regulated B2B sectors (energy, legal, finance, industrial safety, healthcare, public sector) where buyers reject unverifiable AI summaries.
2. **Protect Brand Equity & Reduce Regulatory Exposure:** Every published studio carries a machine- and human-verifiable chain of custody — what is verified in primary registries is cited verbatim, and what requires internal sign-off is explicitly flagged rather than guessed.
3. **Compress Production Economics by >99%:** Ship complete multimodal products (grounded text, interactive checklists, case simulators, architecture diagrams, editorial illustrations, and studio voice narration) on demand instead of waiting weeks on external agencies.
4. **Build Compounding Knowledge Equity, Not Disposable Chats:** Every verified run enriches a permanent, Git-versioned knowledge graph (`workspace/bundle/`) that your organization owns outright and can deploy anywhere — from public GitHub Pages to air-gapped enterprise intranets.

---

## Core Philosophy & Vision

This setup is a **filesystem-first, human-in-the-loop intelligence and production workbench** built on the **Interpretable Context Methodology (ICM)** rather than a black-box multi-agent framework:

### 1. The Filesystem *Is* the State Machine & Trace Log (ICM Layers 0–4)
Instead of trapping intermediate agent state inside in-memory framework closures or external telemetry daemons, every boundary in the pipeline is a **numbered folder and an inspectable file on disk** under `workspace/runs/<runId>/`:
* **Layer 0 & 1 (`workspace/GEMINI.md` + `workspace/CONTEXT.md`):** Global epistemic rules (strict fact-grounding, automatic language matching) and pipeline awareness injected into every stage.
* **Layer 2 (`prompts/01_research.md`, `prompts/02_script.md`):** Strict stage contracts and schemas parsed directly from Markdown files on disk.
* **Layer 3 (`workspace/_config/voice_guide.md`):** Reusable domain/style rules decoupled from the prompt logic.
* **Layer 4 (`research_summary.md`, `script_draft.json`):** Concrete artifacts that act as the *only* handoff between stages, paired with the exact assembled input prompt (`input/prompt_assembled.md`) and reasoning trace (`output/thinking_trace.md`) in every stage folder.

### 2. Dynamic System-1 -> System-2 Cognitive Allocation (`gemini-decision-2` + Gemini 4 Trio)
Instead of hardcoding one expensive frontier model across every task, stage contracts declare `model: auto` and `thinkingLevel: auto` with an optional `minTier` safety floor (`light | standard | deep`), letting **`gemini-decision-2`** (`POST /v1beta/decisions`, `0` output tokens, logged per stage in `decision_trace.json`) route and audit every stage across the Gemini 4 family:
* **System-1 Decision Router, Gap Scorer, Visual QA & Voice Director (`gemini-decision-2` — `0` output tokens):** Evaluates `noul`, `choice`, and `score` checkpoints across 6 pipeline gates: **(1)** Stage 1/2 compute-tier & web-search routing, **(2)** `>6` reference bundle relevance ranking, **(3)** Stage 1 `open-gap` public-solvability scoring (`01_research_gap_solvability`), **(4)** post-Stage-1 superseded-source & authority-tier provenance auditing (`01_research_provenance_audit`), **(5)** Stage 3 multimodal embedded-text & pseudo-text scribble QA (`03_visuals_qa_*`), and **(6)** Stage 4 semantic dual-voice speaker-register routing (`04_audio_voice_director`)—with provider-abstract `OKS_DECISION_PROVIDER=google|jev|openai|auto` support and automatic `gemini-4-hydrogen` `LOW` fallback.
* **Stage 1 (`01_research` — `minTier: standard` -> `gemini-4-neon` or `gemini-4-carbon` + Google Search + Turn-2 `system_input` Gap Resolver):** Scales dynamically from `gemini-4-neon` to `gemini-4-carbon` (`HIGH` thinking, `65,536` output budget) with byte-accurate inline citation weaving (`cleanGroundingLinks`), then automatically runs a targeted Turn-2 `system_input` (`previous_interaction_id`) grounded search pass to resolve publicly verifiable institutional/platform gaps before Intermission while auto-deferring strictly internal site items (`status: "check-later"`).
* **Stage 2 (`02_script` — `minTier: light` -> `gemini-4-hydrogen` / `neon` / `carbon` + zero web access):** Operates in a sealed sandbox (`MEDIUM` thinking auto-cap for deterministic structured JSON within the `65,536` streaming ceiling) using *only* the verified Stage 1 artifact, persisted `x-okstudio-adjudications` decisions, and Layer 3 `voice_guide.md`—and supports `/v1beta/interactions` **`system_input`** (`mid-conversation-instructions` + `added_tools` / `removed_tools`) for stateful multi-turn refinement.

### 3. Frictionless Human-in-the-Loop Iteration
Because every run lives in plain Markdown and JSON files on disk (`workspace/runs/<runId>/`), you can:
1. Preview the assembled 5-layer prompt at zero token cost (`--dry-run`) and run deep Stage 1 research once (`npm run cli:stage1`).
2. Curate and verify `research_summary.md` at `<50ms` and zero LLM token cost (`npm run cli:verify`) or refine `voice_guide.md` on disk.
3. Re-run Stage 2 (or downstream stages) standalone in seconds (`npm run cli:stage2 -- <runId>`) without re-running or paying for Stage 1 research again.

### 4. Declarative A2UI v1.0 Studio Out-of-the-Box + Optional Bespoke Domain UI
* **Zero-CDN A2UI Studio & OKF Graph Compiler (`src/a2ui/` & `src/viz/`):** Every Stage 1 and Stage 2 run automatically compiles declarative **A2UI v1.0** surface artifacts (`a2ui_surface.json` / `.jsonl`) and self-contained, offline-capable HTML apps (`a2ui.html` and `workspace/bundle/viz.html`) with built-in GFM Markdown, interactive SVG + Cytoscape knowledge graphs, 1-click source curation, and multi-run switching—at **`0` runtime npm dependencies**.
* **Optional Bespoke UI in Phase 5:** Because the engine (`bin/oks.mjs` + `src/`) ships zero framework bloat, once your pipeline stages (`01_research`, `02_script`, `03_...`, `04_...`) and real verified artifacts exist on disk, you can keep the built-in A2UI Studio / headless CLI pipeline or have the **Co-Architect** (`.agents/rules/icm-co-architect.md` & `skills/icm-co-architect/SKILL.md`) generate a bespoke domain web app tailored to your exact schema.

### 5. Epistemic Chain of Custody & "Zero Silent Invention"
Standard RAG and single-pass agent pipelines routinely fail in regulated or high-stakes domains through silent failure modes: missing client-rendered public-registry SPAs, averaging or silently picking one value when two official sources disagree, citing dead or spoofed URLs, hallucinating illegible text inside generated visuals, mutating numerals or clock times during neural TTS synthesis, and decaying silently when upstream statutes or registries change. Open Knowledge Studio enforces **Zero Silent Invention** across five independent, machine-auditable gates:

1. **Pre-LLM Primary-Registry Hydration & SHA-256 Stamping (`bundle/references/*.md`):** Keyless statutory archives, legal-entity hierarchies, sectoral REST/OpenAPI feeds, `OGC WFS 2.0` / `OGC API - Features` cadastres, and LiDAR terrain/surface endpoints are queried directly over HTTP, validated against OpenAPI schemas, distilled into `type: Reference` OKF v0.3 files, and stamped with normalized `x-okstudio-content-sha256` digests (`cli:drift -- --stamp`) *before* Stage 1 runs.
2. **Algorithmic Provenance, Liveness & Supersession Auditing (`src/okf/` + `gemini-decision-2`):** Every Stage 1 factual claim binds to a live `HTTP 2xx` `sources[]` entry audited for DNS-to-publisher mismatches (`inspectSourceDomainProvenance`), `HTTP 404/410` link rot, HTTP/HTML/PDF/XMP `last_modified` timestamps, `CSP: object-src 'none'` inline-viewer blocks, and `gemini-decision-2` supersession scoring.
3. **Explicit Conflict Quarantine & Mandatory Human-Signed Intermission (`x-okstudio-adjudications`):** Rather than forcing artificial consensus when primary registries differ in measurement definition or effective date, Stage 1 isolates conflicts and unverified local items into structured Intermission Studio cards and **blocks Stage 2** until a human reviewer signs off (`cli:verify --by human:<id>` -> `status: stable`, `trust_tier: human-reviewed`).
4. **Cross-Modal Schema, Visual & Semiotic Prosody Locks (Stages 2–4):** Stage 2 synthesizes strictly inside a web-sealed JSON Schema sandbox bound to `x-okstudio-adjudications`; Stage 3 gates every `16:9` illustration through `gemini-decision-2` multimodal `noul` QA to reject embedded-text hallucinations; and Stage 4 deterministically compiles numbers, 24-hour clock intervals, locale decimal separators, ISO 2145 division designators, and paired identifiers (`prepareTextForStudioTts`) so neural TTS cannot alter facts in speech.
5. **Post-Publication Cryptographic Drift & Staleness Evidence (`cli:drift`):** `x-okstudio-content-sha256`, `x-okstudio-etag`, `last_modified`, and `stale_after` validators detect upstream regulatory or registry mutations at zero LLM token cost.

> **Epistemic Boundary:** No automated system can guarantee that an *official upstream primary record itself* reflects unpublished local ground truth on a given day (for example, an annual census snapshot vs. today's headcount, or an internal site log) or override an explicit human mis-adjudication at Intermission. What Open Knowledge Studio guarantees is **tamper-evident provenance and zero silent invention**: every number, visual cue, and spoken phrase traces to a verifiable primary URI, and any fact absent from the public record is explicitly quarantined as a local verification item rather than guessed.

---

## Using as an Upstream Base / Template Repository

This repository is designed to serve as an **untouched upstream base template** (`CatoPaus/open-knowledge-studio`) for specialized downstream projects (e.g., `oks-course-studio`, `oks-legal-review`, `oks-podcast-studio`, `oks-equity-research`). Runtime outputs (`workspace/runs/`, `.cache/`) are excluded via `.gitignore` so the base repository remains clean.

### Starting a New Specialized Project

> **Important — Name Your Project Folder After Your Target Domain:**
> When you clone this template (`git clone https://github.com/CatoPaus/open-knowledge-studio.git <project-folder-name>`), the **Antigravity 2.0 Co-Architect** automatically reads your project directory name at `SessionStart` (via `.agents/hooks.json`) and uses it as an immediate semantic signal to pre-populate domain-specific recommendations and multiple-choice options during setup.
> * Example: Naming your folder `oks-course-studio` or `course-studio` automatically steers the Co-Architect's first interactive question and `(Recommended)` options toward online course creation.
> * Example: Naming your folder `podcast-studio`, `legal-review`, or `competitor-intel` automatically tailors its Layer 0–3, Stage 1–4, and Phase 5 UI recommendations to those domains.

```bash
# 1. Create a repo via GitHub's "Use this template" button (or clone directly into a topic-named folder)
git clone https://github.com/CatoPaus/open-knowledge-studio.git oks-course-studio
cd oks-course-studio

# 2. (If cloned directly) Rename 'origin' to 'upstream' and point 'origin' to your new repository
git remote rename origin upstream
git remote add origin https://github.com/CatoPaus/oks-course-studio.git
git push -u origin main

# 3. Configure your Gemini API key (runs natively on Node.js v22.15+ / v24+ with zero npm install;
#    optionally run `npm install` for local `tsc --noEmit` IDE/typecheck tooling)
echo 'GEMINI_API_KEY="your-gemini-api-key"' > .env.local
```

### Copy-Paste Starter Prompts (Open in Google Antigravity)

Open your topic-named project folder in **Google Antigravity** (`GEMINI.md` + `.agents/` activate the **ICM Co-Architect** automatically, or install globally via `agy plugin install https://github.com/CatoPaus/open-knowledge-studio#feat/antigravity-plugin`) and paste **one** of these three starter prompts:

1. **Interactive Co-Architect Mode (Guided Step-by-Step with `(Recommended)` Choices):**
   ```text
   Initialize this Open Knowledge Studio project.
   ```
   *(Reads your folder name at `SessionStart`, probes public Open-Data / `robots.txt` feeds, and guides you one stage at a time with domain-tailored `(Recommended)` multiple-choice options — pausing at Stage 1 Intermission for interactive source review.)*

2. **Pre-Approved `(Recommended)` Mode + Human Source Review Gate:**
   ```text
   Initialize and run this Open Knowledge Studio project. I approve all (Recommended) options in advance (pause at Stage 1 Intermission for my source review). Output is English.
   ```
   *(Auto-selects every `(Recommended)` Open-Data MCP, schema, visual, and voice option, runs Stage 1 + dead-link/CSP remediation, and pauses at the interactive A2UI Intermission Studio until you click **`🚀 Approve & Send to AGY`**.)*

3. **Full Unattended End-to-End Cold Run (Exact Prompt Style Used for the 4 Live Showcases Above):**
   ```text
   Initialize and run this Open Knowledge Studio project end-to-end. I approve all (Recommended) options in advance, and you may skip the Stage 1 Intermission pause and verify sources on my behalf (--by "human:Cato-Paus-Skrede") after completing your full pre-verification source audit and remediation. Output is English.
   ```
   *(Replace `"human:Cato-Paus-Skrede"` with your reviewer handle and `"Output is English."` with any target language such as `"Output is Norwegian."` — non-English pipelines auto-synthesize `workspace/_config/locale.json`, localized prosody rules, and locked regional/Open-TTS voices while keeping the compiled self-contained `a2ui.html` Studio under 15 MB.)*

### Pulling Future Engine Upgrades into Specialized Projects
```bash
git fetch upstream
git checkout upstream/main -- bin/ src/ specification/
```

---

## Model, Decision Router & Mid-Conversation Instruction Architecture (`gemini-4` + `gemini-decision-2`)

All legacy text models (`gemini-2.5-*`, `gemini-3.5-pro/flash`, etc.) and deprecated sampling parameters (`temperature`, `topP`, `topK`) have been replaced by dynamic **Gemini 4 Tier Routing** (`model: auto` + `thinkingLevel: auto`), **`gemini-decision-2`** zero-output-token scoring (`POST /v1beta/decisions`), and **`system_input`** mid-conversation instructions (`POST /v1beta/interactions`):

| Pipeline Stage / Runner | Model & Thinking Tier | `maxOutputTokens` | Context Window | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **System-1 Cognitive Router & QA** (`decisions.ts`) | `gemini-decision-2` (`noul`, `choice`, `score`) | `0` *(score-only)* | `262,144` | Zero-output-token compute-tier routing, `>6` reference ranking, Stage 1 gap-solvability scoring, provenance QA, Stage 3 visual scribble QA (`>= 0.65`), and Stage 4 dual-voice register assignment (`decision_trace.json`). |
| **Stage 1: Grounded Research + Gap Resolver** (`prompts/01_research.md`) | `model: auto` (`minTier: standard` -> `gemini-4-neon` or `gemini-4-carbon` `HIGH`) | `65536` *(max streaming)* | `1,048,576` | Google Search grounding with verbatim citations + Turn-2 `system_input` (`previous_interaction_id`) public gap auto-resolution and on-the-fly non-English `_config/locale.json` synthesis (`gemini-4-hydrogen`). |
| **Stage 2+: Structured Synthesis** (`prompts/02_script.md`) | `model: auto` (`minTier: light` -> `gemini-4-hydrogen` / `neon` / `carbon`) | `65536` *(max streaming)* | `1,048,576` | Matches reasoning tier to schema density (`MEDIUM` auto-cap for JSON synthesis), propagates resolved Intermission `x-okstudio-adjudications` & `check-later` verification items, and supports multi-turn `system_input` steering. |
| **Multimodal Stages** (`03_visuals.md`, `04_audio.md`) | `gemini-nano-banana-3` (`16:9` visuals)<br>`gemini-3.8-flash-tts` + `/v1beta/voices` (`24 kHz` WAV) | N/A | `131,072` | Text/scribble-free editorial illustrations with `gemini-decision-2` multimodal QA + semantic dual-voice narration with `/v1beta/voices` persona locking (`voice_locks.json`) or pluggable `ttsProvider: "http"` Open-TTS. |

### Token Limits & 1M Context Window Reference (`gemini-4-hydrogen` · `neon` · `carbon`)
* **Unified 1M Context Window (`1,048,576` tokens):** Shared across **Input + Thinking + Output**. Any stage can ingest up to ~1M tokens of source documents, transcripts, or prior-stage artifacts without code changes.
* **Thinking Levels per Model:** `gemini-4-hydrogen` and `gemini-4-neon` support `LOW`, `MEDIUM`, `HIGH`, and `XHIGH`; `gemini-4-carbon` supports `LOW`, `MEDIUM`, and `HIGH` (`clampThinkingLevelForModel` automatically clamps `XHIGH` -> `HIGH` on `carbon`).
* **Standard / Streaming Output Ceiling (`65,536` tokens):** When using standard synchronous or SSE streaming requests (`background: false` on `/v1beta/interactions`), `max_output_tokens` caps combined thinking + output at **`65,536` tokens (64K)** per turn (setting `> 65536` without background mode returns HTTP `400`).
* **Long Decode (`> 65,536` up to `1,048,576` output tokens):** When a single turn needs more than 64K output tokens, Gemini 4 supports **Long Decode** on `/v1beta/interactions` via `background: true` (`262,144` to `1,048,576 - inputTokens`).

---

## Key Architectural & Reliability Features

1. **Full 5-Layer ICM Context Injection & Self-Documenting Stage Folders**
   * **Layer 0 (`workspace/GEMINI.md`):** Global identity, epistemic rigor, automatic language alignment, and Markdown citation rules.
   * **Layer 1 (`workspace/CONTEXT.md`):** Workspace pipeline routing and stage boundary awareness.
   * **Layer 2 (`prompts/01_research.md` & `prompts/02_script.md`):** Markdown stage contracts (YAML frontmatter + template) parsed directly by `loadStagePromptContract()` and `parseFrontmatterOutputSchema()` in `src/interactions/contracts.ts` (supporting flat scalars, scalar arrays like `string[]`, nested object arrays like `slides(array):`, and inline JSON Schema).
   * **Layer 3 (`workspace/_config/voice_guide.md`):** Global voice and pacing rules.
   * **Layer 4 (`workspace/runs/<runId>/stages/...`):** Every stage persists its exact assembled input prompt (`input/prompt_assembled.md`), its full reasoning & search trace (`output/thinking_trace.md`), and its final output artifact (`output/research_summary.md`, `output/script_draft.json`), plus token/latency telemetry in `workspace/runs/<runId>/meta.json`.
2. **Direct Interactions API SSE Streaming, `system_input` Steering & Cross-Tier Fallback (`streamGemini4Interaction`)**
   * Both Stage 1 and Stage 2 execute directly over native Node.js `fetch` SSE streaming (`stream: true` on `https://generativelanguage.googleapis.com/v1beta/interactions`), preventing 300-second `headersTimeout` disconnects during deep `HIGH`-thinking + Google Search turns, and supporting `system_input` (`mid-conversation-instructions`) with `added_tools` / `removed_tools` when `previousInteractionId` is supplied.
   * Built-in `executeWithRetryAndFallback` automatically retries transient network/503/429 errors, lowers thinking levels (`XHIGH` -> `HIGH` -> `MEDIUM`), and cascades across Gemini 4 tiers (`carbon` -> `neon` -> `hydrogen`) if a model tier is throttled.
3. **Sub-Second Grounding Provenance, Autonomous Gap Resolution & Zero-Token Intermission Adjudication (`src/okf/`)**
   * **Dual-Axis Open-Data & Cadastral Reference Hydration (`bundle/references/*.md`):** Pre-flight checks both **Axis 1** normative/statutory registries (`robots.txt` + bulk OpenAPI archives) and **Axis 2** legal-entity hierarchies (`sub-unit -> parent unit -> legal owner`), `OGC WFS 2.0` (`CRS:84`) parcel building footprints/points, and LiDAR `DTM`/`DSM` (`DSM − DTM` roof-height) feeds, distilling verified `type: Reference` files (`machine-confirmed`) into Stage 1 Layer 2 context with strict sentence/table boundary checks (`X-OKS-W01` / `X-OKS-W02`).
   * **Redirect & Provenance Engine (`resolveRedirect` & `cleanGroundingLinks`):** Resolves `vertexaisearch.cloud.google.com/grounding-api-redirect/...` `302 Location` headers in ~0.5s, captures HTTP/HTML/PDF `last_modified` + `retrieved_at` UTC timestamps, flags `CSP: object-src 'none'` inline-blocked PDFs (`cspBlockedSourceIds` in `meta.json`), and weaves `url_citation` byte offsets inline as `[^id]` footnotes.
   * **Turn-2 Public Gap Auto-Resolver & Collapsible Intermission Cards (`extractIntermissionAdjudications` & `mergeStage1PublicGapAddendum`):** Automatically resolves publicly verifiable institutional/platform gaps via `gemini-decision-2` + Turn-2 `system_input` search (`<!-- okf:gap-addendum-start -->`), extracts `select-value` source conflicts (from numbered/bulleted lists and GFM tables) and `source-switch` upgrades as 1-click Intermission Studio cards, groups remaining internal site items in a collapsed `Check later` drawer, and persists human decisions into `x-okstudio-adjudications` at `<50ms` and `0` LLM tokens (`cli:verify --resolve / --defer / --note`).
   * **On-the-Fly Multilingual Localization, Multimodal Visual QA & Locked Dual-Voice Prosody (`locale.ts` & `stages-multimodal.ts`):** Automatically synthesizes `workspace/_config/locale.json` (`140+` UI strings, localized TTS prosody rules, standard broadcast `voicePersonas`, and inland/coastal-aware `visualContext`) for any non-English BCP-47 locale; gates Stage 3 illustrations with `gemini-decision-2` multimodal scribble QA (`visualQa: true`); and locks native regional voices via `POST /v1beta/voices` (`voice_locks.json`) with semantic dual-speaker direction.
4. **Dual-Mode Agent Plugin & Workspace Template (`.antigravity-plugin/plugin.json`, `mcp_config.json`, `skills/`, `.agents/`)**
   * **Installable Plugin Mode (`agy plugin install` / Claude Code / Codex CLI):** Ships `.antigravity-plugin/plugin.json`, `mcp_config.json` (`mcp/oks-mcp.mjs` zero-`node_modules` stdio MCP server exposing `oks_init_workspace`, `oks_status`, `oks_validate_bundle`, `oks_verify_sources`, `oks_compile_studio`, and `oks_spec_check`), `bin/oks.mjs` (native Node.js v22.15+/v24+ TypeScript type-stripping launcher), `rules/AGENTS.md`, `hooks.json` (`scripts/icm-hooks.mjs`), and progressive-disclosure skills (`skills/icm-co-architect/` & `skills/okf-bundle/`).
   * **Cloned Workspace Mode (`.agents/`):** Automatically activates `.agents/rules/icm-co-architect.md`, `.agents/skills.json`, and `.agents/hooks.json` when cloned directly as a standalone project repository.

---

## Directory Architecture

The workspace layout maps abstract context layers directly to disk directories:

```
.
├── .gitattributes               # Enforces clean LF line endings across Windows, macOS, and Linux
├── CITATION.cff                 # Citation File Format (CFF v1.2.0) metadata (GitHub "Cite this repository")
├── LICENSE                      # MIT License
├── .antigravity-plugin/
│   └── plugin.json              # Antigravity Plugin Manifest (agy plugin install / validate)
├── .claude-plugin/
│   └── marketplace.json         # Claude Code Plugin Marketplace Manifest
├── assets/
│   └── logo.svg                 # 128x128 Plugin Icon
├── bin/
│   └── oks.mjs                  # Zero-node_modules Node.js v22.15+/v24+ TypeScript CLI Launcher
├── mcp/
│   └── oks-mcp.mjs              # Zero-node_modules stdio JSON-RPC 2.0 MCP Server
├── mcp_config.json              # Plugin MCP Server Declaration (open-knowledge-studio)
├── hooks.json                   # Workspace-Scoped Plugin Lifecycle Hooks
├── rules/
│   └── AGENTS.md                # Workspace-Scoped Plugin Rules
├── skills/                      # Progressive-Disclosure Agent Skills (<24 KB per SKILL.md)
│   ├── icm-co-architect/        # Interactive 5-phase ICM + OKF v0.3 + A2UI v1.0 Co-Architect Playbook
│   └── okf-bundle/              # Standalone OKF v0.3 Authoring, Validation & Consumption Skill
├── SPEC.md                      # Open Knowledge Format (OKF v0.3) Upstream Specification
├── specification/               # Vendored A2UI v1.0 Schemas, Catalogs & 3-Pillar Upstream Lock
│   ├── STANDARDS_AND_REFERENCES.md # Normative ISO/RFC/W3C/IANA standards & provenance registry map
│   ├── UPSTREAM_LOCK.json       # Pinned ICM, OKF v0.3 & A2UI v1.0 upstream commits & versions
│   ├── versions.json            # Official A2UI protocol version registry
│   └── v1_0/                    # A2UI v1.0 Protocol Spec (docs/a2ui_protocol.md), Schemas & Catalogs
├── .agents/                     # Cloned Workspace Customizations (rules, skills.json, hooks.json)
├── package.json                 # Zero runtime dependencies (dev-only typescript & @types/node)
├── tsconfig.json
├── src/                         # Modular Zero-Dependency ICM + OKF v0.3 + A2UI v1.0 Engine
│   ├── CONTEXT.md               # Progressive-disclosure engine routing map & strict topological DAG
│   ├── index.ts                 # Public barrel re-exports + headless CLI flag dispatcher
│   ├── interactions/            # Google AI /v1beta/{interactions,decisions,voices} clients, YAML contracts & WAV codecs
│   ├── okf/                     # OKF v0.3 YAML parser/serializer, provenance, grounding & bundle sync
│   ├── viz/                     # Cytoscape.js bundle graph compiler + standalone client/viz.{css,js}
│   ├── a2ui/                    # A2UI v1.0 compiler, RFC 6901 pointers, Ping-Pong & client/studio.{css,js}
│   ├── ops/                     # 3-pillar upstream spec:check & zero-token cli:status dashboard
│   ├── pipeline/                # 5-layer context loader, bilingual prosody & Stage 1–4 runners
│   └── tests/                   # Lazy-loaded zero-token self-test suite (--test)
├── prompts/                     # Layer 2: Stage Contracts (Markdown + YAML frontmatter)
│   ├── 01_research.md           # Stage 1 contract (model: auto, minTier: standard, thinkingLevel: auto)
│   └── 02_script.md             # Stage 2 contract (model: auto, minTier: light, thinkingLevel: auto)
└── workspace/                   # Scoped Workspace Sandbox
    ├── GEMINI.md                # Layer 0: Global Identity Guide (OKF v0.3 Provenance)
    ├── CONTEXT.md               # Layer 1: Workspace Route Context
    ├── _config/                 # Layer 3: Global Voice, Locale & Voice-Lock Configuration
    │   ├── voice_guide.md       # Global brand voice & 1:1 read-along pacing rules
    │   ├── locale.json          # Auto-synthesized non-English UI, TTS prosody & visualContext pack
    │   └── voice_locks.json     # Cached /v1beta/voices locked regional studio voice IDs
    ├── bundle/                  # Layer 3: Persistent OKF v0.3 Knowledge Bundle (Git-Tracked)
    │   ├── index.md             # Progressive disclosure directory listing (okf_version: "0.3")
    │   ├── log.md               # Chronological audit log (## YYYY-MM-DD)
    │   ├── viz.html             # Self-contained Cytoscape.js + Marked graph explorer (--viz)
    │   ├── a2ui.html            # Latest multi-run A2UI v1.0 offline Studio mirror
    │   ├── references/          # Pre-synced Axis 1/2 Open-Data OKF Reference files (<slug>.md)
    │   └── research/            # Promoted OKF v0.3 concept documents (<concept>.md)
    └── runs/                    # Per-run isolated stage execution directories
        └── <runId>/
            ├── meta.json        # Stage 1–4 token/latency/search, gapResolution, visualQa & OKF telemetry
            ├── a2ui.html        # Self-contained A2UI v1.0 offline Studio for this run
            └── stages/
                ├── 01_research/ # prompt_assembled.md, thinking_trace.md, decision_trace.json, research_summary.md
                ├── 02_script/   # prompt_assembled.md, thinking_trace.md, decision_trace.json, script_draft.json, a2ui_surface.json
                ├── 03_visuals/  # prompt_assembled.md, decision_trace.json, visuals_manifest.json, *.jpg/*.png
                └── 04_audio/    # prompt_assembled.md, decision_trace.json, audio_manifest.json, *.wav
```

---

## Setup & Installation (Plugin Mode or Cloned Workspace Mode)

### Option A — Install Globally as an Agent Plugin (Zero `npm install` Needed on Node.js 22.15+ / 24+)

Install the `icm-co-architect` and `okf-bundle` skills, zero-dependency `open-knowledge-studio` MCP server, and `bin/oks.mjs` engine into Antigravity, Claude Code, or Codex CLI:

| Tool | Install |
| :--- | :--- |
| **Antigravity CLI** (`1.3.2+`) | `agy plugin install https://github.com/CatoPaus/open-knowledge-studio` |
| **Claude Code** | `/plugin marketplace add CatoPaus/open-knowledge-studio`, then `/plugin install open-knowledge-studio@open-knowledge-studio` |
| **Codex CLI** | `codex plugin marketplace add CatoPaus/open-knowledge-studio`, then `codex plugin add open-knowledge-studio@open-knowledge-studio` |

Once installed as a plugin, open **any** empty project folder, set `GEMINI_API_KEY` in `.env.local` (or `~/.gemini/.env`), and ask the agent to initialize a studio (`oks_init_workspace` scaffolds only `prompts/` + `workspace/`, keeping your project folder completely free of engine source code).

### Option B — Clone as a Standalone Project Template

1. **Prerequisites:** Ensure you have **Node.js v22.15+ / v24+** installed (runs `bin/oks.mjs` directly with zero `node_modules`; run `npm install` only if you want local TypeScript IDE/typecheck tooling).
2. **API Key & Optional Tier-Router Overrides:** Create `.env.local` at the root of the project:
   ```env
   GEMINI_API_KEY="your-gemini-api-key"
   # Optional overrides (defaults shown):
   # OKS_DECISION_PROVIDER="auto"        # google | jev | openai | auto
   # OKS_MODEL_LIGHT="gemini-4-hydrogen"
   # OKS_MODEL_STANDARD="gemini-4-neon"
   # OKS_MODEL_DEEP="gemini-4-carbon"
   ```

---

## Running the ICM + OKF v0.3 + A2UI v1.0 Pipeline (`cli:status`, `cli:validate`, `cli:validate-icm`, `cli:inventory`, `cli:drift`, `cli:stage1`, `cli:resolve-gaps`, `cli:ping-pong`, `cli:verify`, `cli:stage2`, `cli:viz`, `cli:a2ui`, `spec:check`, `cli`, `--dry-run`)

Because the ICM state lives in plain Markdown and JSON files on disk (`workspace/runs/<runId>/` and `workspace/bundle/`) and `bin/oks.mjs` + `src/` use pure cross-platform Node.js with zero external dependencies, you can run every stage standalone from any Windows, macOS, or Linux terminal, SSH session, Docker container, or cron job:

1. **Inspect current pipeline, 5-layer ICM contracts, OKF v0.3 bundle conformance, inventory, and live source drift at zero token cost (`cli:status`, `cli:validate`, `cli:validate-icm`, `cli:inventory`, `cli:drift`):**
   ```bash
   npm run cli:status
   npm run cli:validate -- --strict
   npm run cli:validate-icm -- --strict
   npm run cli:inventory
   npm run cli:drift -- --stamp
   ```
   *(Scans `workspace/bundle/`, `workspace/runs/`, and `prompts/`, prints an ASCII pipeline flow dashboard `[01_research] ---> [OKF Gate] ---> [02_script] ---> [A2UI v1.0]`, validates strict OKF v0.3 bundle conformance and 5-layer ICM stage contracts, summarizes concept/tag/domain inventory and cross-concept source overlap, and probes live HTTP sources for link rot or content drift via `ETag`/`Last-Modified`/`SHA-256`; pass `-- --json` for machine-readable JSON.)*
2. **Preview the assembled 5-layer prompt and Interactions API request at zero token cost (`--dry-run`):**
   ```bash
   npm run cli:stage1 -- --dry-run "Cloud Native Architecture in 2026"
   ```
   *(Writes `workspace/runs/_dry_run/stages/01_research/input/prompt_assembled.md` and prints the exact HTTP request headers and body with credentials redacted.)*
3. **Run Stage 1 only (recommended when testing/tuning `01_research.md` before Stage 2):**
   ```bash
   npm run cli:stage1 -- "Cloud Native Architecture in 2026"
   ```
   *(Stops at the Human-in-the-Loop Intermission gate after writing `input/prompt_assembled.md`, `output/thinking_trace.md`, `output/research_summary.md` with OKF v0.3 frontmatter + `[^id]` footnotes, syncing to `workspace/bundle/`, and logging token + OKF telemetry to `meta.json`.)*
4. **Curate sources, re-probe targeted gaps, & adjudicate conflicts at Intermission (`cli:resolve-gaps`, `cli:verify` & `cli:ping-pong`):**
   ```bash
   # Optional targeted Turn-2 re-probe after syncing new references or hints (without re-running Stage 1):
   # npm run cli:resolve-gaps -- <runId> --item item-1-hours --hint "Check updated municipal schedule"
   npm run cli:ping-pong -- <runId>
   npm run cli:verify -- <runId> --by human:reviewer
   # Optional <50ms zero-token citation curation & conflict/gap adjudication:
   # npm run cli:verify -- <runId> --replace-source old-id=https://example.gov/statute --reject-source weak-id --add-source "https://example.gov/guide|Official Guide" --resolve "1=07:00-17:00" --defer item-3-local-plan --note "item-3-local-plan=Confirm onsite" --by human:reviewer
   ```
   *(Listens for interactive Studio **`🚀 Approve & Send to AGY`** Ping-Pong sign-off or curates citations and conflict/gap adjudications directly on disk, persisting `x-okstudio-adjudications`, stamping `verified: [{ by: "human:reviewer", at: "..." }]` and `status: stable`, and upgrading `trust_tier` to `human-reviewed` across both `research_summary.md` and `workspace/bundle/`.)*
5. **Run or re-run Stage 2 standalone after reviewing/verifying Stage 1 (supports `--dry-run`, `--verify`, and `--a2ui`):**
   ```bash
   npm run cli:stage2 -- --dry-run <runId>
   npm run cli:stage2 -- <runId>
   ```
6. **Generate the zero-dependency interactive OKF Knowledge Graph Explorer (`cli:viz`):**
   ```bash
   npm run cli:viz
   ```
   *(Walks `workspace/bundle/` and writes a self-contained single-file `workspace/bundle/viz.html` with Cytoscape.js force-directed graph, trust-tier & staleness badges, and bidirectional backlinks.)*
7. **Compile the Declarative A2UI v1.0 Surface & Bi-Directional Studio (`cli:a2ui`):**
   ```bash
   npm run cli:a2ui -- <runId>
   ```
   *(Compiles the run's Stage 1 OKF v0.3 Markdown, Stage 2 JSON, and OKF Bundle into declarative **A2UI v1.0** surface artifacts (`workspace/runs/<runId>/stages/02_script/output/a2ui_surface.json` and `a2ui_surface.jsonl` with `version: "1.0"`, `createSurface`, `updateComponents`, and `updateDataModel` bound via `@path` RFC 6901 JSON Pointers and `@call` functions) plus a self-contained **A2UI Studio HTML app** (`workspace/runs/<runId>/a2ui.html` and `workspace/bundle/a2ui.html`) implementing both **Tier 1 Basic Catalog Primitives** (`Tabs`, `Card`, `Row`, `Column`, `List`, `Text`, `CheckBox`, `ChoicePicker`, `TextField`, `DateTimeInput`, `Slider`, `Button`, `AudioPlayer`, `Video`, `Image`, `Icon`, `Divider`, `Modal`) and **`@catalogId`-scoped Tier 2 ICM + OKF Domain Components** (`Badge`, `SpeechPlayer`, `OkfMarkdown`, `OkfKnowledgeGraph`, `FlowDiagram`, `InteractiveChecklist`, `ModuleCarousel`, `QuizRunner`, `CaseSimulator`). See [`specification/v1_0/docs/a2ui_protocol.md`](./specification/v1_0/docs/a2ui_protocol.md) for the upstream A2UI v1.0 protocol specification.)*
8. **Or run the full pipeline (Stage 1 + Stage 2) in one pass:**
   ```bash
   npm run cli -- "Cloud Native Architecture in 2026"
   ```
9. **Read the final Stage 2 output:**
   ```bash
   cat workspace/runs/<runId>/stages/02_script/output/script_draft.json
   ```
10. **Check all three upstream open pillars (`ICM`, `OKF v0.3`, `A2UI v1.0`) against live GitHub commits & versions (`spec:check`):**
   ```bash
   npm run spec:check
   ```
   *(Compares [`specification/UPSTREAM_LOCK.json`](./specification/UPSTREAM_LOCK.json) against `RinDig/Interpretable-Context-Methodology`, `open-knowledge-format/open-knowledge-format`, and `google/A2UI` so new protocol releases or upstream convention updates are detected deterministically.)*

### Private Document & `google/langextract` Span-Grounded Ingestion (`cli:ingest`)

To ground Stage 1 research in **private offline PDFs, contracts, SOPs, Markdown specs**, or existing Python **[`google/langextract`](https://github.com/google/langextract)** (`AnnotatedDocument` `.jsonl` / `.json`) exports before running Stage 1, run `npm run cli:ingest`:

```bash
# 1. Preview chunking plan on a private PDF or folder at 0 token cost (--dry-run)
npm run cli:ingest -- ./docs/engineering_spec.pdf --dry-run

# 2. Extract verbatim character-grounded spans via Gemini 4 + DP Token-LCS alignment
#    (any non-verbatim hallucination with charInterval === null is dropped automatically)
npm run cli:ingest -- ./docs/engineering_spec.pdf --title "Engineering Spec v4.2" --focus "Safety limits and pressure ratings"

# 3. Bridge an existing Python google/langextract .jsonl export at 0 LLM tokens (<50ms)
npm run cli:ingest -- ./extractions.jsonl --title "Clinical Protocol Extractions"
```

Every verified span is written into `workspace/bundle/references/<slug>.md` (`type: Reference`, `status: stable`, RFC 5147 `#char=<start>,<end>`, `x-okstudio-char-interval`, `x-okstudio-page`, `x-okstudio-quote`, `x-okstudio-content-sha256`) and cached in `workspace/_config/ingested_previews.json` so clicking any citation in `a2ui.html` **auto-jumps straight to `[Page N]` and highlights the exact `<mark>` character span**.

### Multimodal Stage Expansion (`cli:stage3`, `cli:stage4`, `gemini-nano-banana-3`, `gemini-3.8-flash-tts`, Open-TTS & `gemini-api` CLI)
`src/pipeline/` and `src/interactions/` ship with pre-wired Phase 4 multimodal runners (`runStage3Flow` / `npm run cli:stage3` with `visualQa: true` `gemini-decision-2` scribble gating, and single- or semantic dual-speaker `runStage4Flow` / `npm run cli:stage4` with `/v1beta/voices` persona locking + `ttsProvider: "http"` regional Open-TTS support), Layer 3 `workspace/_config/locale.json` prosody normalization (`prepareTextForStudioTts`), magic-byte binary MIME/extension detection (`detectMediaMimeAndExtension`), and automatic A2UI v1.0 media hydration (`overview_hero_image`, `ModuleCarousel` `16:9` figures, and `SpeechPlayer` studio `<audio>` controls — keeping lossless `1K` JPEG/PNG and `24 kHz` PCM16 WAV masters untouched on disk while non-destructively compacting inline media inside `a2ui_studio.html` to `< 15 MB` via `image/webp` + `audio/mpeg` when `ffmpeg` is on `PATH`, falling back transparently to raw JPEG/WAV inlining when absent, and keeping `a2ui_surface.json` lightweight). Simply add `prompts/03_visuals.md` (`output.format: image`, `visualQa: true`) or `prompts/04_audio.md` (`output.format: audio`, using `voice` for single-speaker or `dialogueMode: "semantic"` + `primaryVoice`/`secondaryVoice` for dual-speaker studio narration) and run:
```bash
# Optional (0 LLM tokens): harvest machine-verified Public Domain / CC0 / CC-BY / open WMS reference seeds
# into workspace/assets/open_license_manifest.json with SHA-256 provenance & automatic <figcaption> credit
npm run cli:open-media -- --run <runId>

npm run cli:stage3 -- --dry-run <runId>
npm run cli:stage3 -- <runId>

npm run cli:stage4 -- --dry-run <runId>
npm run cli:stage4 -- <runId>
```

For ad-hoc media generation, generative video (`gemini-omni-1.2-flash`), or pre-Stage-1 PDF/video corpus analysis, you can also use Google AI Studio's stateless **`gemini-api` CLI** (`google-gemini/gemini-api-cli`):
* **Install `gemini-api`:**
  * **Linux / macOS:**
    ```bash
    curl -fsSL https://raw.githubusercontent.com/google-gemini/gemini-api-cli/main/scripts/install.sh | bash
    ```
  * **Windows (Direct GitHub Release ZIP — avoids Defender AMSI false-positives on `iwr | iex`):**
    Download `gemini-api_Windows_x86_64.zip` from [github.com/google-gemini/gemini-api-cli/releases/latest](https://github.com/google-gemini/gemini-api-cli/releases/latest) and extract `gemini-api.exe` into your `PATH` (e.g., `%LOCALAPPDATA%\Programs\gemini-api`).
* **Example Multimodal Stage Commands (Writing Directly into ICM Stage Folders):**
  ```bash
  # Stage 3 Visuals: Generate slide or illustration assets (gemini-nano-banana-3)
  gemini-api image "Minimalist architectural diagram of a cloud-native mesh" \
    --out workspace/runs/<runId>/stages/03_visuals/output/overview.jpg

  # Stage 4 Audio: Generate spoken voiceover from Stage 2 script (gemini-3.8-flash-tts)
  gemini-api tts "Welcome to Module 1..." \
    --out workspace/runs/<runId>/stages/04_audio/output/overview.wav

  # Pre-Stage 1 Local Corpus Analysis: Analyze local PDFs or videos into Stage 1 input
  gemini-api analyze -i ./workspace/_config/reference.pdf "Extract all regulatory requirements"
  ```

---

## Standards, Specifications & Normative References

Every formal specification, ISO / IETF RFC / W3C / IANA standard, recognized standards-body prefix (`ISO`, `IEC`, `IEEE`, `RFC`, `CVE`, etc.), shared government umbrella portal, and external runtime API or progressive-enhancement script used by Open Knowledge Studio is cataloged and cross-linked to its implementation files in [`specification/STANDARDS_AND_REFERENCES.md`](./specification/STANDARDS_AND_REFERENCES.md) (alongside [`SPEC.md`](./SPEC.md), [`specification/v1_0/docs/a2ui_protocol.md`](./specification/v1_0/docs/a2ui_protocol.md), and [`specification/UPSTREAM_LOCK.json`](./specification/UPSTREAM_LOCK.json)).

---

## Cleaning Up the Workspace

To clean up and reset the workspace (deleting all active stage outputs and cached telemetry files), run:
```bash
npm run clean
```

---

## Citation

If you use **Open Knowledge Studio** or build upon this template in your research, publications, educational courses, or derivative projects, please cite **Cato Paus Skrede** (machine-readable metadata is available in [`CITATION.cff`](./CITATION.cff) and via GitHub's **"Cite this repository"** sidebar widget):

**APA:**
> Skrede, C. P. (2026). *Open Knowledge Studio* (Version 2.0.0) [Computer software]. https://github.com/CatoPaus/open-knowledge-studio

**BibTeX:**
```bibtex
@software{skrede2026openknowledgestudio,
  author       = {Skrede, Cato Paus},
  title        = {{Open Knowledge Studio: Grounded Research, Compounding OKF v0.3 Knowledge Graphs, and Interactive A2UI v1.0 Surfaces via Interpretable Context Methodology}},
  version      = {2.0.0},
  year         = {2026},
  url          = {https://github.com/CatoPaus/open-knowledge-studio},
  license      = {MIT}
}
```

---

## License

Released under the [MIT License](./LICENSE). Copyright © 2026 Cato Paus Skrede and Open Knowledge Studio Contributors.

