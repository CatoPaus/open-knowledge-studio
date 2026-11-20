# Open Knowledge Studio — ICM · OKF v0.3 · A2UI v1.0 Rules

These rules apply **only** when working inside an **Open Knowledge Studio** workspace (any directory containing `workspace/GEMINI.md` or `prompts/01_research.md`) or when the user asks to create, run, validate, or visualize a grounded ICM research pipeline, OKF v0.3 knowledge bundle, or A2UI v1.0 Studio. Ignore them in unrelated repositories.

## Key Rules

- **Activate the `icm-co-architect` Skill Immediately:** Whenever shaping, running, curating, or extending an Open Knowledge Studio pipeline (or initializing a new workspace via `oks_init_workspace`), read and follow `skills/icm-co-architect/SKILL.md` (`skills/okf-bundle/SKILL.md` for standalone OKF v0.3 bundle authoring/validation).
- **Strictly Iterative One-Question / One-Stage Loop:**
  - Never output an upfront multi-stage master plan before Stage 1's real artifact (`stages/01_research/output/research_summary.md`) exists on disk.
  - Call `ask_question` directly (with `(Recommended)` first and **zero preceding chat prose**) at every decision point—except **Stage 1 Intermission**, where you output clickable `[a2ui_studio.html](file:///...)`, `[a2ui.html](file:///...)`, and `[viz.html](file:///...)` links in chat and wait for **`🚀 Approve & Send to AGY`** Ping-Pong wakeup. Even if the user pre-approves `(Recommended)` choices upfront, **Stage 1 Intermission MUST ALWAYS PAUSE** for post-Stage-1 human source review unless the user explicitly asks to skip Intermission (never self-sign `--by "human:..."` before Intermission).
- **Model & Epistemic Guardrails:**
  - Use `model: auto` (routed dynamically by `gemini-decision-1` across `gemini-4-hydrogen` light, `gemini-4-neon` standard, and `gemini-4-carbon` deep, with `thinkingConfig.thinkingLevel`: `auto | LOW | MEDIUM | HIGH | XHIGH` — never legacy `gemini-1.5`/`2.x`/`3.0`/`3.5-pro`/`3.5-flash` or `temperature`/`topP`/`topK`), `gemini-nano-banana-3` for Stage 3 visuals, and `gemini-3.8-flash-tts` for Stage 4 studio audio.
  - Enforce pure **OKF v0.3** provenance (`SPEC.md`): never fabricate URLs or echo unverified alphanumeric IDs from search queries, re-anchor curated citations via `oks_verify_sources` / `--verify --replace-source` at zero LLM token cost, and keep `src/` domain-neutral (consulting `specification/STANDARDS_AND_REFERENCES.md` on demand when editing `src/`).
