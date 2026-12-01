# Song Agent — The Agent That Knows When You Should Stop Pushing

> **An Open Agentic Web Challenge submission** built around a contrarian idea: most AI agents push you to do *more*; **Song Agent** detects diminishing marginal returns and tells you when to *stop* — with verifiable browser-native multi-agent execution, tool calls, consent gates, and override reflection.

---

## 1. Core Concept

Inspired by the Chinese martial-arts principle of **Sōng (松 — effortless release)**, **Song Agent** treats over-effort as a measurable systems failure.

1. **Plan (`effort_planner`)**: Decomposes any user goal into bounded subtasks and a **tapered effort-intensity curve** with explicit stop thresholds.
2. **Tool Evaluation (`rest_arbiter` + `website_analyze_effort_telemetry`)**: Calculates `marginalYield`, `tensionIndex`, `recoveryDebt`, and `burnoutPressure` from round telemetry.
3. **Explainable Arbitration**: Issues `PUSH`, `MAINTAIN`, `EASE_OFF`, or **`STOP_NOW`** with numeric reasons and a concrete recovery prescription.
4. **Human Override & Self-Correction (`reflection_auditor`)**: Users can override any verdict with a written rationale. In the next round, `reflection_auditor` audits whether the override actually improved yield or worsened tension, recalibrating `interventionStrictness` in persistent JSON state.
5. **Zero-Host-Cost Pluggable Inference (BYOK + Deterministic Engine)**: Works out of the box with zero API keys via the built-in deterministic engine, or seamlessly switches to **Mozilla Otari**, **OpenAI**, **OpenRouter**, or **Local Ollama** via the browser BYOK settings modal.

---

## 2. Architecture Overview

```mermaid
flowchart LR
    U[Visitor Browser UI] --> V[Network Validator\nMVP Spec 0.3]
    V -->|Parses| M[public/agent-manifest.json]
    V -->|Parses| N[public/song_agent.network.json]
    U --> O[song_orchestrator\nFront Agent]
    O --> P[effort_planner]
    O --> R[reflection_auditor]
    O --> A[rest_arbiter]
    A --> T1[website_analyze_effort_telemetry\nread]
    A -->|Consent Modal| T2[website_commit_round_decision\nwrite]
    O -->|Consent Modal| T3[website_record_user_override\nwrite]
    O -->|Consent Modal| T4[website_check_external_peer_manifest\npeer HTTPS/CORS]
    T2 --> S[(localStorage + agent-state.schema.json)]
    T3 --> S
    O -.->|Optional BYOK| L[Mozilla Otari / OpenAI / Ollama]
```

---

## 3. Open Agentic Web MVP Spec 0.3 Artifacts

| Artifact | Path | Purpose |
| :--- | :--- | :--- |
| **Agent Site Manifest** | [`public/agent-manifest.json`](./public/agent-manifest.json) | Machine-readable index declaring network, `front_man`, BYOK `llm_router`, peer policy, and registered site tools. |
| **Portable Agent Graph** | [`public/song_agent.network.json`](./public/song_agent.network.json) | Resolved data-only multi-agent JSON graph (`song_orchestrator`, `effort_planner`, `reflection_auditor`, `rest_arbiter`) with `max_steps: 12`. |
| **HOCON Reference** | [`public/song_agent.hocon`](./public/song_agent.hocon) | Human-readable HOCON network source matching the JSON bundle. |
| **State Machine Schema** | [`agent-state.schema.json`](./agent-state.schema.json) | Draft 2020-12 JSON Schema validating `goal`, `subtasks`, `effortCurve`, `rounds`, `overrides`, `calibration`, and `trace`. |
| **Site Actions Descriptor** | [`public/site-actions.js`](./public/site-actions.js) | Public catalog of the 5 browser-local site actions (`read` vs. `write`, consent requirements). |

---

## 4. Alignment with Devpost Official Judging Criteria

| Official Dimension | How **Song Agent** Satisfies It | Concrete Implementation |
| :--- | :--- | :--- |
| **Stage One: Conforming Open Agentic Website (Pass/Fail)** | Publishes `agent-manifest.json`, resolved `.network.json`, browser-native JS runtime, BYOK inference panel, and consent-gated site actions. | [`public/agent-manifest.json`](./public/agent-manifest.json), [`src/runtime/networkValidator.js`](./src/runtime/networkValidator.js), [`src/components/ConsentModal.jsx`](./src/components/ConsentModal.jsx), [`src/components/ByokSettingsModal.jsx`](./src/components/ByokSettingsModal.jsx) |
| **Technological Implementation & Specification Use** | Validates network integrity before model calls, enforces `max_steps` bounds, validates action inputs against JSON Schema, supports peer manifest inspection over HTTPS/CORS, and runs 4 cooperating agents in browser JS. | [`src/runtime/agentRuntime.js`](./src/runtime/agentRuntime.js), [`src/runtime/siteActions.js`](./src/runtime/siteActions.js), [`src/runtime/llmRouter.js`](./src/runtime/llmRouter.js) |
| **Design & Completeness** | Responsive 3-column dark editorial dashboard (mobile & desktop) with live Effort Intensity vs. Marginal Yield SVG chart, Decision Timeline, Override Reflection UI, and real-time Trace / JSON inspector. | [`src/App.jsx`](./src/App.jsx), [`src/components/EffortChart.jsx`](./src/components/EffortChart.jsx), [`src/index.css`](./src/index.css) |
| **Potential Impact** | Directly addresses AI-driven overwork & burnout; reusable open-source state schema (`agent-state.schema.json`) and zero-key demo mode let anyone audit or fork the diminishing-returns arbiter. | [`agent-state.schema.json`](./agent-state.schema.json), [`tests/verify-runtime.mjs`](./tests/verify-runtime.mjs) |
| **Quality of the Idea** | Inverts the dominant productivity-agent trope: instead of squeezing extra output, the agent proves mathematically when stopping produces higher quality. | [`src/runtime/siteActions.js`](./src/runtime/siteActions.js) (`computeEffortTelemetryAnalysis`) |

---

## 5. How to Run & Deploy

### Local Development & Verification

```bash
npm install
npm test        # Runs automated spec validation + multi-round STOP_NOW & Reflection test
npm run dev     # Starts local dev server
npm run build   # Builds static bundle into ./dist
```

### Deploy Free on GitHub Pages or Vercel

- **GitHub Pages**: Push to `main`; the included [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) automatically runs `npm test`, `npm run build`, and deploys `./dist` to GitHub Pages (with `base: './'` in `vite.config.js`).
- **Vercel**: Import the repository in Vercel with Framework Preset `Vite`, Build Command `npm run build`, Output Directory `dist`.

### Using BYOK Mode (Optional)

1. Click **AI Model Settings (BYOK)** in the top bar.
2. Select **Mozilla Otari**, **OpenAI**, **OpenRouter**, or **Local Ollama**.
3. Paste your API key (stored only in browser memory; click **Delete setup** anytime to wipe). Without a key, the app runs seamlessly on the **Built-in Deterministic Engine**.

---

## 6. License

MIT License — see [`LICENSE`](./LICENSE).
