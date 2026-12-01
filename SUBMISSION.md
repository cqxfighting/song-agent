# Devpost Submission Draft — Open Agentic Web Challenge

> **Important Pre-Submission Check (Mainland China Eligibility)**:
> Based on public summaries, the Open Agentic Web Challenge is open globally excluding standard OFAC/trade-restricted regions (Cuba, Iran, North Korea, Russia, Syria, Crimea/Donetsk/Luhansk, plus localized exceptions such as Quebec/Brazil) — **Mainland China is not listed in the standard exclusions**. However, because Cloudflare bot verification blocked automated access to the Devpost Rules page, **please open `https://cognizant-agenticweb.devpost.com/rules` in your browser, pass the Cloudflare check, and verify the exact Excluded Territories legal clause before clicking Submit.**

---

## Devpost Form Fields (Copy & Paste Ready)

- **Project Name**:
  `Song Agent`

- **Tagline (Elevator Pitch, < 60 chars)**:
  `An Open Agentic Web arbiter that tells you when to stop.`

- **What it does / Full Project Description**:
```markdown
### Inspiration
Almost every AI productivity agent is built to push humans to do *more*: more tasks, more hours, more optimization. Yet in creative work, research, and craft, pushing past diminishing marginal returns destroys quality. Inspired by the Chinese principle of **Sōng (松)** — effortless release rather than rigid forcing — we built **Song Agent**: an agentic web application whose highest-value action is telling you **when to stop**.

### What It Does
- **Tapered Effort Planning (`effort_planner`)**: Breaks any goal into bounded subtasks and a tapered effort curve with explicit stop thresholds.
- **Deterministic Telemetry & Tool Calls (`rest_arbiter`)**: Evaluates hours worked, tension level (1–10), quality gain (%), and sleep hours via `website_analyze_effort_telemetry`, computing Marginal Yield, Tension Index, and Recovery Debt.
- **Explainable Verdicts (`PUSH` / `MAINTAIN` / `EASE_OFF` / `STOP_NOW`)**: Gives numeric reasons and concrete rest prescriptions, never inventing metrics.
- **Human Override & Self-Reflection (`reflection_auditor`)**: Users can override any agent verdict with a rationale. On the next round, the Reflection Auditor compares the human override against actual subsequent yield and tension, recalibrating `interventionStrictness` in persistent JSON state (`agent-state.schema.json`).
- **Open Agentic Web MVP Spec 0.3 Compliant**: Publishes `agent-manifest.json`, resolved `song_agent.network.json`, JSON-Schema-validated site actions, explicit visitor Consent Modals before state writes or peer manifest fetches, and Bring-Your-Own-Key (BYOK) LLM routing (Mozilla Otari, OpenAI, OpenRouter, Ollama) plus a zero-key deterministic demo mode.

### How We Built It
Built with **React + Vite** and a clean browser-native runtime (`networkValidator.js`, `siteActions.js`, `llmRouter.js`, `agentRuntime.js`) implementing Open Agentic Web MVP Spec 0.3 without requiring a backend server.
```

- **Built With (Tags)**:
  `javascript`, `react`, `vite`, `open-agentic-web`, `json-schema`, `byok`, `multi-agent`

- **Try It Out / Public Website URL**:
  `<Insert your GitHub Pages or Vercel URL after pushing, e.g. https://<username>.github.io/song-agent/>`

- **GitHub Repository URL**:
  `<Insert your public MIT-licensed GitHub repository URL>`

- **Demo Video URL (YouTube, < 2 minutes, narrated)**:
  `<Upload 2-min demo following docs/demo-script.md and paste YouTube link>`

- **Team Members**:
  `1 (Solo Entry)` — update Devpost handle after login.
