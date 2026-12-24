# Open Knowledge Studio — Live Showcases & Architecture Overview (`ICM` · `OKF v0.3` · `A2UI v1.0`)

**Open Knowledge Studio** is an enterprise **OKF Factory**: **100% pure Google Gemini & Antigravity at build time, producing 100% vendor-neutral, portable knowledge bundles and self-contained interactive studios at consume time.**

> **Repository Scope:** This public repository serves as the **architecture overview & live client showcase hub** for Open Knowledge Studio deliverables. Every manufactured output bundle (`OKF v0.3` Markdown, `llms.txt`, `CONTEXT.md`, `viz.html`, and self-contained offline `A2UI v1.0` Studio HTML) uses open, inspectable standards with **zero vendor lock-in**, while the underlying factory engine and domain production playbooks are maintained privately.

Open Knowledge Studio unites three open architectural pillars:

1. **Interpretable Context Methodology (`ICM` — [`RinDig/Interpretable-Context-Methodology`](https://github.com/RinDig/Interpretable-Context-Methodology), Jake Van Clief, [`arXiv:2603.16021`](https://arxiv.org/abs/2603.16021)):** A declarative, filesystem-first multi-stage production methodology where every context layer, reasoning trace, zero-output-token System-1 decision gate, and stage handoff is auditable plain text or standard media.
2. **Open Knowledge Format (`OKF v0.3` — [`open-knowledge-format/open-knowledge-format`](https://github.com/open-knowledge-format/open-knowledge-format) · [Field Notes — Discussion #49](https://github.com/open-knowledge-format/open-knowledge-format/discussions/49)):** Primary-registry & geospatial Open-Data hydration, cryptographic SHA-256 provenance (`retrieved_at`, `last_modified`), structural domain-mismatch auditing, human-adjudicated conflict quarantine (`unverified` → `machine-confirmed` → `human-reviewed`), and compounding knowledge graphs (`viz.html`).
3. **Agent-to-UI (`A2UI v1.0` — [`google/A2UI`](https://github.com/google/A2UI)):** Declarative RFC 6901 JSON Pointer surfaces compiled into zero-CDN, single-file offline HTML studios (`a2ui.html`) featuring inline PDF/statutory verification, visual-QA-verified `16:9` editorial illustrations, locked single/dual-voice studio narration, verdict scorecards, interactive checklists, case simulators, and knowledge graphs.

```mermaid
flowchart LR
  OD["Primary Registries & Exhibits<br/>OKF v0.3 References"] --> S1["Grounded Research<br/>Search + URL Context"]
  S1 --> INT["Human Intermission Gate<br/>Source & Conflict Sign-Off"]
  INT --> S2["Sealed Structured Synthesis<br/>Zero Open-Web Drift"]
  S2 --> MM["Visual & Prosody QA Gates<br/>16:9 Visuals + Locked Audio"]
  MM --> OUT["Portable Client Deliverable<br/>a2ui.html + viz.html + OKF Bundle"]
```

---

## Live Public Showcases (Self-Contained `A2UI v1.0` + Portable `OKF v0.3`)

Explore four end-to-end knowledge studios compiled autonomously (zero hand-edited prose, `100%` live-verified primary sources, text-free `16:9` illustrations, locked studio voice narration, interactive architecture diagrams, and inline PDF source verification):

| Domain & Locale | Live Interactive Studio (`A2UI v1.0`) | Live Provenance Graph (`OKF v0.3`) | Output Bundle Repository & Primary Registries |
| :--- | :--- | :--- | :--- |
| **Northern Lights CO₂ Terminal Øygarden** (`nb-NO` · Industrial CCS & STEM) | [🚀 Open Live Studio](https://catopaus.github.io/northern-lights-co2-terminal-oygarden/) | [🕸️ Knowledge Graph](https://catopaus.github.io/northern-lights-co2-terminal-oygarden/viz.html) | [`CatoPaus/northern-lights-co2-terminal-oygarden`](https://github.com/CatoPaus/northern-lights-co2-terminal-oygarden) — Lovdata, Brreg, Kartverket LiDAR, Havtil, Miljødirektoratet (`46` sources, `14.5 min` `nb-NO` audio) |
| **Bryggen in Bergen — UNESCO World Heritage** (`nb-NO` · Cultural Heritage Law) | [🚀 Open Live Studio](https://catopaus.github.io/bryggen-bergen-kulturminne/) | [🕸️ Knowledge Graph](https://catopaus.github.io/bryggen-bergen-kulturminne/viz.html) | [`CatoPaus/bryggen-bergen-kulturminne`](https://github.com/CatoPaus/bryggen-bergen-kulturminne) — Lovdata (*Kulturminneloven*), Brreg, Kartverket LiDAR, Riksantikvaren, Commons/Openverse (`34` sources, `18.3 min` dual-voice `nb-NO` audio) |
| **EU AI Act Open-Source & GPAI Guide** (`en-US` · Supra-National Software Law) | [🚀 Open Live Studio](https://catopaus.github.io/eu-ai-act-oss-guide/) | [🕸️ Knowledge Graph](https://catopaus.github.io/eu-ai-act-oss-guide/viz.html) | [`CatoPaus/eu-ai-act-oss-guide`](https://github.com/CatoPaus/eu-ai-act-oss-guide) — EU Cellar REST API (`Regulation (EU) 2024/1689` & `2026/1744`), European Commission `C(2025) 5045`, OSI `OSAID 1.0` (`34` sources, `13.4 min` dual-voice audio) |
| **Yosemite Valley Visitor & Backcountry Safety** (`en-US` · Federal Wilderness Safety) | [🚀 Open Live Studio](https://catopaus.github.io/yosemite-valley-safety/) | [🕸️ Knowledge Graph](https://catopaus.github.io/yosemite-valley-safety/viz.html) | [`CatoPaus/yosemite-valley-safety`](https://github.com/CatoPaus/yosemite-valley-safety) — `36 CFR`, NPS Superintendent's Compendium, USGS Pohono Gage, NOAA CNRFC, Commons/Openverse (`45` sources, `13.9 min` dual-voice audio) |

### Zero Lock-In Agent & LLM Consumption (`llms.txt` + `OKF v0.3`)

Every published showcase ships a crawler-ready **`/llms.txt`**, an **`ICM` routing map (`/bundle/CONTEXT.md`)**, and raw **`OKF v0.3` Markdown (`/bundle/index.md`)** so **any** downstream AI agent, IDE, or model (Gemini, Claude, ChatGPT, Grok, Cursor, or local Gemma/Llama) can ingest verified domain knowledge with full citation provenance intact:

- `https://catopaus.github.io/northern-lights-co2-terminal-oygarden/llms.txt`
- `https://catopaus.github.io/bryggen-bergen-kulturminne/llms.txt`
- `https://catopaus.github.io/eu-ai-act-oss-guide/llms.txt`
- `https://catopaus.github.io/yosemite-valley-safety/llms.txt`

---

## For AI Architects, Executives & Decision-Makers — Trust, Compliance & ROI

Most enterprise AI initiatives stall between prototype and customer delivery for one reason: **executives, compliance officers, and B2B buyers cannot stake legal liability or brand reputation on a black-box chatbot that silently guesses.**

Open Knowledge Studio turns AI synthesis into an **auditable manufacturing line for high-trust knowledge & diagnostic deliverables**:

| Business Dimension | Manual SME & Agency Production | Standard Chatbots / Black-Box RAG | Open Knowledge Studio (`ICM` + `OKF` + `A2UI`) |
| :--- | :--- | :--- | :--- |
| **Customer & Auditor Trust** | High, but static PDFs/slides go stale quickly | **Low** — opaque answers, broken links, silent hallucinations | **Verifiable by click** — every claim, diagram & spoken figure links inline to its primary statute, registry, or PDF page |
| **Liability & Compliance Risk** | Human-reviewed, slow to update | **High** — silently averages conflicting rules | **Controlled** — conflicts are quarantined for explicit sign-off (`human-reviewed`); downstream synthesis is sealed off from the open web |
| **Turnaround & Economics** | `4–8 weeks` · `$15,000–$50,000` | Cheap per chat turn, **not shippable** as a certified deliverable | **Minutes** to compile verified research, visuals, locked studio narration & offline interactive web app |
| **Multilingual Delivery** | Separate legal check & voice studio per country | Ad-hoc translation frequently alters regulated numbers & terms | **Deterministic localization** — regional UI, strict number/date/section speech rules & locked voices in any locale |
| **Regulatory Drift Monitoring** | Expensive periodic manual re-audits | **Silent decay** until a client catches outdated advice | **Cryptographic `SHA-256` drift detection** flags the exact upstream statute or registry record that changed |
| **Client Ownership & Portability** | Scattered slide decks & agency files | Locked inside proprietary SaaS seats & vector DBs | **100% portable `OKF v0.3` Markdown + single-file offline HTML** hosted anywhere (public web, intranet, or air-gapped archive) |

---

## Epistemic Chain of Custody — Five "Zero Silent Invention" Gates

1. **Primary-Registry & Open-Data Hydration (`OKF v0.3` References):** Official statutory archives, legal-entity hierarchies, sectoral REST/OpenAPI feeds, cadastral parcels, and LiDAR elevation endpoints are queried directly, verified against OpenAPI schemas, and stamped with normalized `SHA-256` digests before synthesis begins.
2. **Algorithmic Provenance, Liveness & Supersession Auditing:** Every claim binds to a live `HTTP 2xx` source audited for DNS-to-publisher mismatches, link rot, `last_modified` metadata, and historical-archive supersession.
3. **Explicit Conflict Quarantine & Mandatory Human Sign-Off (`human-reviewed`):** When primary authorities disagree in definition or effective period—or when a fact depends on unpublished local evidence—conflicts and open items are quarantined for explicit human adjudication rather than averaged or guessed.
4. **Cross-Modal Schema, Visual & Prosody Locks:** Downstream deliverables synthesize strictly inside a web-sealed schema bound to human-verified sources; illustrations pass multimodal embedded-text QA; and numbers, dates, currency amounts, and statutory sections are deterministically compiled for verbatim 1:1 read-along narration.
5. **Post-Publication Cryptographic Drift & Staleness Tracking (`stale_after` + `SHA-256`):** Machine-readable freshness boundaries and content hashes detect upstream regulatory changes at zero LLM token cost.

---

## Open Specifications

- **Open Knowledge Format (`OKF v0.3`):** Included in [`SPEC.md`](./SPEC.md) ([`open-knowledge-format/open-knowledge-format`](https://github.com/open-knowledge-format/open-knowledge-format))
- **Interpretable Context Methodology (`ICM`):** [`RinDig/Interpretable-Context-Methodology`](https://github.com/RinDig/Interpretable-Context-Methodology) ([`arXiv:2603.16021`](https://arxiv.org/abs/2603.16021))
- **Agent-to-UI Protocol (`A2UI v1.0`):** [`google/A2UI`](https://github.com/google/A2UI)

## License

Documentation and open specification files in this portfolio repository are licensed under the [MIT License](./LICENSE).
