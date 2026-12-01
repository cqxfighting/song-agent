# Song Agent Architecture

## 1. Multi-Agent Network Topology

`Song Agent` implements a 4-agent portable network defined declaratively in [`public/song_agent.network.json`](../public/song_agent.network.json) and indexed in [`public/agent-manifest.json`](../public/agent-manifest.json):

1. **`song_orchestrator` (Front Agent)**: Receives user goals/telemetry, validates execution step budgets (`max_steps = 12`), delegates to specialized agents, and enforces consent gates.
2. **`effort_planner`**: Decomposes the goal into 4–5 bounded subtasks (`effortCapHours`) and constructs a tapered `effortCurve`.
3. **`reflection_auditor`**: Triggered automatically whenever `state.overrides.length > 0`. Compares prior human overrides against subsequent round telemetry and updates `calibration.interventionStrictness`.
4. **`rest_arbiter`**: Invokes `website_analyze_effort_telemetry`, synthesizes explainable reasons, and requests consent for `website_commit_round_decision`.

## 2. Data & Control Flow

```mermaid
sequenceDiagram
    participant User as Visitor (Browser)
    participant UI as React Dashboard
    participant RT as SongAgentRuntime
    participant Tools as SiteActions Registry
    participant Modal as ConsentModal

    User->>UI: Submit Round Telemetry
    UI->>RT: evaluateRound(telemetry)
    RT->>Tools: website_read_agent_state (read)
    alt Prior Override Exists
        RT->>RT: reflection_auditor recalibrates strictness
    end
    RT->>Tools: website_analyze_effort_telemetry (read)
    Tools-->>RT: marginalYield, tensionIndex, recoveryDebt, recommendedVerdict
    RT->>Modal: Request Consent for website_commit_round_decision (write)
    User->>Modal: Approve & Execute
    Modal-->>RT: approved = true
    RT->>Tools: commit_round_decision -> update agentState + localStorage
    RT-->>UI: Render Verdict Card, Chart Update & Live Trace
```

## 3. Trust Boundaries (MVP Spec 0.3 §3.1)

- **Pre-Inference Validation**: `validateManifestAndNetwork()` validates manifest fields, `front_man` existence, agent tool references, and `max_steps` bounds before any model call.
- **Schema-Checked Site Actions**: Every site action verifies arguments against JSON Schema before `execute()`.
- **Explicit Visitor Consent**: Both state-mutating writes (`commit_round_decision`, `record_user_override`) and external HTTPS/CORS peer fetches (`check_external_peer_manifest`) pause on `ConsentModal`, displaying exact JSON arguments to the visitor.
- **Zero Server Liability (BYOK)**: API keys live solely in client memory (`routerConfig`) and call the user-selected provider endpoint directly from the browser.
