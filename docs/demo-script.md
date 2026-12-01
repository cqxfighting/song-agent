# Song Agent — 2-Minute Demo Video Script (115 Seconds)

> **Devpost Requirement**: Under 2 minutes, uploaded publicly to YouTube, showing the live app running in a browser and personally narrated by the creator.

---

| Time | On-Screen Action | Narration Script (English) |
| :--- | :--- | :--- |
| **0:00 – 0:15** | Show the **Song Agent** dashboard live at the public URL. Hover over the green `Spec 0.3 Valid · 4 Agents` status pill in the top bar. | “Most AI agents are obsessed with helping you do *more*. Today I’m presenting **Song Agent** — an Open Agentic Web app built to tell you when to *stop*.” |
| **0:15 – 0:35** | Click the `agent-manifest.json` and `song_agent.network.json` links, then open **AI Model Settings (BYOK)** briefly to show Mozilla Otari / OpenAI / Built-in Deterministic Engine. | “Under the hood, Song Agent strictly follows the Open Agentic Web MVP Spec 0.3. Everything — from the public `agent-manifest.json` and portable 4-agent network graph to the BYOK router — runs right in your browser.” |
| **0:35 – 0:55** | Select the preset goal *Deliver a 10-minute keynote speech in 14 days* and click **Plan Effort Curve**. Highlight the tapered curve in the SVG chart. | “First, the `effort_planner` agent decomposes your goal into bounded subtasks and a tapered effort curve with an explicit stop threshold.” |
| **0:55 – 1:20** | Click the **Burnout Spike** telemetry preset (`7.5h`, tension `9/10`, gain `+1%`, sleep `5h`). Click **Run Agent Arbitration**. When the **Consent Modal** appears, show the JSON payload and click **Approve & Execute**. | “Suppose you’ve worked 7.5 hours at tension 9 with only 1% quality gain. The `rest_arbiter` calls `analyze_effort_telemetry`, pauses for explicit user consent per Spec Section 3.1, and issues **`STOP_NOW`** with clear numeric reasons.” |
| **1:20 – 1:45** | Scroll to **Override Round #1 Verdict?**, choose `PUSH`, type a rationale, and approve consent. Now submit Round #2 with worse yield (`0%` gain, tension `10`). Point out the gold **Reflection Applied** banner and increased `Strictness: 1.18×` pill. | “If I stubbornly override the agent and keep pushing anyway, the next round triggers the `reflection_auditor` — it sees my override backfired, logs a Reflection trace, and tightens my intervention strictness to protect me sooner.” |
| **1:45 – 1:55** | Switch to the **State JSON** tab and run **Inspect** on Peer Agent Site Discovery, closing on the live dashboard. | “Full trace, persistent JSON state, zero server lock-in. That’s Song Agent — open source on GitHub. Thanks for watching!” |
