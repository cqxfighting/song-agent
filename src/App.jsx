import React, { useEffect, useMemo, useRef, useState } from 'react';
import { validateManifestAndNetwork } from './runtime/networkValidator.js';
import { createSiteActionsRegistry } from './runtime/siteActions.js';
import { buildInitialState, SongAgentRuntime } from './runtime/agentRuntime.js';
import EffortChart from './components/EffortChart.jsx';
import ConsentModal from './components/ConsentModal.jsx';
import ByokSettingsModal from './components/ByokSettingsModal.jsx';

const STORAGE_KEY = 'song_agent_state_v1';

const GOAL_PRESETS = [
  { title: 'Deliver a 10-minute keynote speech in 14 days', days: 14 },
  { title: 'Ship an Open Agentic Web MVP in 48 hours', days: 2 },
  { title: 'Practice Tai Chi Qishi without forcing tension', days: 10 }
];

const TELEMETRY_PRESETS = [
  {
    label: 'Burnout Spike (Should Trigger STOP_NOW)',
    hoursWorked: 7.5,
    tensionLevel: 9,
    qualityGain: 1,
    sleepHours: 5.0
  },
  {
    label: 'Steady Flow (MAINTAIN / PUSH)',
    hoursWorked: 2.5,
    tensionLevel: 4,
    qualityGain: 14,
    sleepHours: 8.0
  },
  {
    label: 'Mild Fatigue (EASE_OFF)',
    hoursWorked: 5.5,
    tensionLevel: 7,
    qualityGain: 4,
    sleepHours: 6.2
  }
];

function loadSavedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.goal && Array.isArray(parsed.rounds)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage
  }
  return buildInitialState();
}

export default function App() {
  const [agentState, setAgentState] = useState(loadSavedState);
  const stateRef = useRef(agentState);
  const updateAgentState = (updater) => {
    const next = typeof updater === 'function' ? updater(stateRef.current) : updater;
    stateRef.current = next;
    setAgentState(next);
  };
  useEffect(() => {
    stateRef.current = agentState;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(agentState));
    } catch {
      // ignore quota errors
    }
  }, [agentState]);

  const [specReport, setSpecReport] = useState({
    loading: true,
    valid: false,
    errors: [],
    manifest: null,
    network: null
  });

  const [routerConfig, setRouterConfig] = useState({
    providerId: 'deterministic',
    baseUrl: 'local://deterministic',
    model: 'song-local-arbiter-v1',
    apiKey: ''
  });
  const routerRef = useRef(routerConfig);
  useEffect(() => {
    routerRef.current = routerConfig;
  }, [routerConfig]);

  const [goalInput, setGoalInput] = useState(agentState.goal.title);
  const [horizonInput, setHorizonInput] = useState(agentState.goal.horizonDays);
  const [telemetry, setTelemetry] = useState({
    hoursWorked: 7.5,
    tensionLevel: 9,
    qualityGain: 1,
    sleepHours: 5.0
  });

  const [overrideChoice, setOverrideChoice] = useState('PUSH');
  const [overrideRationale, setOverrideRationale] = useState(
    'Deadline is close — I want to push one more sprint despite fatigue.'
  );
  const [peerUrl, setPeerUrl] = useState('./agent-manifest.json');
  const [peerOutput, setPeerOutput] = useState(null);
  const [inspectorTab, setInspectorTab] = useState('trace');
  const [byokOpen, setByokOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Consent promise queue per Open Agentic Web §3.1
  const [pendingConsent, setPendingConsent] = useState(null);
  const consentResolverRef = useRef(null);

  const requestConsent = (details) =>
    new Promise((resolve) => {
      consentResolverRef.current = resolve;
      setPendingConsent(details);
    });

  const resolveConsent = (approved) => {
    setPendingConsent(null);
    if (consentResolverRef.current) {
      consentResolverRef.current(approved);
      consentResolverRef.current = null;
    }
  };

  useEffect(() => {
    let active = true;
    async function loadSpec() {
      try {
        const [mRes, nRes] = await Promise.all([
          fetch('./agent-manifest.json'),
          fetch('./song_agent.network.json')
        ]);
        const manifest = await mRes.json();
        const network = await nRes.json();
        const check = validateManifestAndNetwork(manifest, network);
        if (active) {
          setSpecReport({ loading: false, ...check, manifest, network });
        }
      } catch (err) {
        if (active) {
          setSpecReport({
            loading: false,
            valid: false,
            errors: [err?.message || 'Failed to load Open Agentic Web manifest/network.'],
            manifest: null,
            network: null
          });
        }
      }
    }
    loadSpec();
    return () => {
      active = false;
    };
  }, []);

  const runtime = useMemo(() => {
    const actionsRegistry = createSiteActionsRegistry({
      getState: () => stateRef.current,
      setState: updateAgentState
    });
    return new SongAgentRuntime({
      manifest: specReport.manifest,
      network: specReport.network,
      actionsRegistry,
      getState: () => stateRef.current,
      setState: updateAgentState,
      requestConsent,
      getRouterConfig: () => routerRef.current
    });
  }, [specReport.manifest, specReport.network]);

  const handlePlan = async (e) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    setBusy(true);
    try {
      await runtime.planGoal(goalInput.trim(), Number(horizonInput) || 14);
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluateRound = async () => {
    setBusy(true);
    try {
      await runtime.evaluateRound({
        hoursWorked: Number(telemetry.hoursWorked),
        tensionLevel: Number(telemetry.tensionLevel),
        qualityGain: Number(telemetry.qualityGain),
        sleepHours: Number(telemetry.sleepHours)
      });
    } finally {
      setBusy(false);
    }
  };

  const latestRound = agentState.rounds[agentState.rounds.length - 1] || null;
  const latestOverrideOnLatestRound = latestRound
    ? agentState.overrides.find((o) => o.roundIndex === latestRound.roundIndex)
    : null;

  const handleOverride = async () => {
    if (!latestRound || !overrideRationale.trim()) return;
    setBusy(true);
    try {
      await runtime.submitOverride({
        roundIndex: latestRound.roundIndex,
        agentVerdict: latestRound.verdict,
        humanChoice: overrideChoice,
        rationale: overrideRationale
      });
    } finally {
      setBusy(false);
    }
  };

  const handleInspectPeer = async () => {
    setBusy(true);
    try {
      const res = await runtime.inspectPeerManifest(peerUrl);
      setPeerOutput(res);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    const fresh = buildInitialState(goalInput.trim() || GOAL_PRESETS[0].title, Number(horizonInput) || 14);
    updateAgentState(fresh);
    setPeerOutput(null);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-group">
          <span className="brand-dot" />
          <div>
            <div className="brand-title">Song Agent</div>
            <div className="brand-sub">The Agent That Knows When You Should Stop Pushing</div>
          </div>
        </div>

        <div className="topbar-pills">
          <span className={`pill ${specReport.valid ? 'ok' : specReport.loading ? '' : 'err'}`}>
            {specReport.loading
              ? 'Validating Open Agentic Web Spec...'
              : specReport.valid
                ? `Spec 0.3 Valid · ${specReport.agentCount} Agents (max_steps=${specReport.maxSteps})`
                : `Spec Error (${specReport.errors.length})`}
          </span>
          <span className="pill">
            Strictness: {agentState.calibration.interventionStrictness.toFixed(2)}×
          </span>
          <span className="pill">
            Engine:{' '}
            {routerConfig.providerId === 'deterministic' || !routerConfig.apiKey
              ? 'Deterministic Demo'
              : `BYOK (${routerConfig.providerId})`}
          </span>
          <button className="btn sm" type="button" onClick={() => setByokOpen(true)}>
            AI Model Settings (BYOK)
          </button>
        </div>
      </header>

      <main className="main-grid">
        {/* LEFT COLUMN: Goal Decomposition & Round Telemetry */}
        <section className="col">
          <div className="panel">
            <div className="panel-head">
              <h2 className="panel-title">1. Goal & Effort Planner</h2>
              <button className="btn ghost sm" type="button" onClick={handleReset}>
                Reset State
              </button>
            </div>

            <form onSubmit={handlePlan}>
              <label className="field-label" htmlFor="goal-input">Target Goal</label>
              <input
                id="goal-input"
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
              />

              <div className="preset-row">
                {GOAL_PRESETS.map((p) => (
                  <button
                    key={p.title}
                    type="button"
                    className="preset-chip"
                    onClick={() => {
                      setGoalInput(p.title);
                      setHorizonInput(p.days);
                    }}
                  >
                    {p.title.slice(0, 26)}...
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="horizon-input">Horizon (Days)</label>
                  <input
                    id="horizon-input"
                    type="number"
                    min="1"
                    max="365"
                    value={horizonInput}
                    onChange={(e) => setHorizonInput(e.target.value)}
                  />
                </div>
                <button className="btn" type="submit" disabled={busy || !specReport.valid}>
                  Plan Effort Curve
                </button>
              </div>
            </form>

            <div className="subtask-list">
              {agentState.subtasks.map((task) => (
                <div key={task.id} className="subtask-item">
                  <div>
                    <div style={{ fontWeight: 500 }}>{task.title}</div>
                    <div className="muted">Phase {task.targetPhase} · Cap {task.effortCapHours}h</div>
                  </div>
                  <span className={`status-tag ${task.status}`}>{task.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2 className="panel-title">2. Round Progress Telemetry</h2>
              <span className="muted">Round #{agentState.rounds.length + 1}</span>
            </div>

            <div className="preset-row" style={{ marginTop: 0 }}>
              {TELEMETRY_PRESETS.map((tp) => (
                <button
                  key={tp.label}
                  type="button"
                  className="preset-chip"
                  onClick={() =>
                    setTelemetry({
                      hoursWorked: tp.hoursWorked,
                      tensionLevel: tp.tensionLevel,
                      qualityGain: tp.qualityGain,
                      sleepHours: tp.sleepHours
                    })
                  }
                >
                  {tp.label}
                </button>
              ))}
            </div>

            <div className="telemetry-grid">
              <div>
                <label className="field-label" htmlFor="t-hours">Hours Worked Today</label>
                <input
                  id="t-hours"
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={telemetry.hoursWorked}
                  onChange={(e) => setTelemetry({ ...telemetry, hoursWorked: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="t-tension">Tension Level (1–10)</label>
                <input
                  id="t-tension"
                  type="number"
                  min="1"
                  max="10"
                  value={telemetry.tensionLevel}
                  onChange={(e) => setTelemetry({ ...telemetry, tensionLevel: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="t-gain">Quality Gain (%)</label>
                <input
                  id="t-gain"
                  type="number"
                  min="-50"
                  max="100"
                  value={telemetry.qualityGain}
                  onChange={(e) => setTelemetry({ ...telemetry, qualityGain: e.target.value })}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="t-sleep">Last Sleep (Hours)</label>
                <input
                  id="t-sleep"
                  type="number"
                  step="0.5"
                  min="0"
                  max="16"
                  value={telemetry.sleepHours}
                  onChange={(e) => setTelemetry({ ...telemetry, sleepHours: e.target.value })}
                />
              </div>
            </div>

            <button
              className="btn"
              id="btnEvaluateRound"
              type="button"
              style={{ width: '100%' }}
              disabled={busy || !specReport.valid}
              onClick={handleEvaluateRound}
            >
              Run Agent Arbitration (Round #{agentState.rounds.length + 1})
            </button>
          </div>
        </section>

        {/* CENTER COLUMN: Effort Chart + Decision Timeline & Override Loop */}
        <section className="col">
          <EffortChart effortCurve={agentState.effortCurve} rounds={agentState.rounds} />

          <div className="panel">
            <div className="panel-head">
              <h2 className="panel-title">3. Decision Timeline & Override Reflection</h2>
              <span className="muted">
                {agentState.rounds.length} round(s) · {agentState.overrides.length} override(s)
              </span>
            </div>

            {agentState.rounds.length === 0 ? (
              <p className="muted">
                No rounds evaluated yet. Pick a telemetry preset (e.g. <em>Burnout Spike</em>) and
                click <strong>Run Agent Arbitration</strong> to watch the multi-agent pipeline decide
                whether you should push or stop.
              </p>
            ) : (
              <div>
                {[...agentState.rounds].reverse().map((r) => {
                  const ovr = agentState.overrides.find((o) => o.roundIndex === r.roundIndex);
                  return (
                    <div key={r.roundIndex} className="round-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong>Round #{r.roundIndex}</strong>
                        <span className={`verdict-badge verdict-${r.verdict}`}>
                          {r.verdict} · {Math.round(r.confidence * 100)}% conf
                        </span>
                      </div>

                      <div className="round-metrics">
                        <span>Yield: {r.analysis.marginalYield}%/hr</span>
                        <span>TensionIdx: {r.analysis.tensionIndex}/100</span>
                        <span>RecoveryDebt: {r.analysis.recoveryDebt}/100</span>
                        <span>BurnoutScore: {r.analysis.burnoutPressure}</span>
                      </div>

                      {r.reflectionApplied && r.reflectionNote && (
                        <div className="reflection-banner">
                          <strong>Reflection Applied:</strong> {r.reflectionNote}
                        </div>
                      )}

                      <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: 13 }}>
                        {r.reasons.map((reason, idx) => (
                          <li key={idx} style={{ marginBottom: 4 }}>{reason}</li>
                        ))}
                      </ul>

                      <div className="muted" style={{ color: 'var(--jade)' }}>
                        <strong>Prescription:</strong> {r.nextStepPrescription}
                      </div>

                      {ovr && (
                        <div className="reflection-banner" style={{ borderLeftColor: 'var(--warn)', background: 'var(--warn-bg)' }}>
                          <strong>Human Override Logged:</strong> Chose <code>{ovr.humanChoice}</code> over{' '}
                          <code>{ovr.agentVerdict}</code> — “{ovr.rationale}”. Next round will audit this outcome.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {latestRound && !latestOverrideOnLatestRound && (
              <div
                style={{
                  borderTop: '1px solid var(--line)',
                  paddingTop: 14,
                  marginTop: 8
                }}
              >
                <div className="panel-head" style={{ marginBottom: 8 }}>
                  <strong style={{ fontSize: 13 }}>Override Round #{latestRound.roundIndex} Verdict?</strong>
                  <span className="muted">Feeds Reflection Auditor on next round</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: 10, marginBottom: 10 }}>
                  <select
                    aria-label="Human Override Choice"
                    value={overrideChoice}
                    onChange={(e) => setOverrideChoice(e.target.value)}
                  >
                    <option value="PUSH">PUSH (Keep Going)</option>
                    <option value="MAINTAIN">MAINTAIN</option>
                    <option value="EASE_OFF">EASE_OFF</option>
                    <option value="STOP_NOW">STOP_NOW</option>
                  </select>
                  <input
                    type="text"
                    aria-label="Override Rationale"
                    value={overrideRationale}
                    onChange={(e) => setOverrideRationale(e.target.value)}
                    placeholder="Why are you overriding the agent?"
                  />
                </div>
                <button
                  className="btn warn sm"
                  id="btnSubmitOverride"
                  type="button"
                  disabled={busy}
                  onClick={handleOverride}
                >
                  Log Human Override (Triggers Reflection)
                </button>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: Live Trace, Peer Manifest & JSON State */}
        <section className="col">
          <div className="panel">
            <div className="panel-head">
              <h2 className="panel-title">4. Trace & Spec Inspector</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn sm ${inspectorTab === 'trace' ? '' : 'ghost'}`}
                  type="button"
                  onClick={() => setInspectorTab('trace')}
                >
                  Trace ({agentState.trace.length})
                </button>
                <button
                  className={`btn sm ${inspectorTab === 'json' ? '' : 'ghost'}`}
                  type="button"
                  onClick={() => setInspectorTab('json')}
                >
                  State JSON
                </button>
              </div>
            </div>

            {inspectorTab === 'trace' ? (
              <div className="trace-list">
                {agentState.trace.length === 0 ? (
                  <p className="muted">Reasoning steps, tool calls, consent gates, and reflections appear here in real time.</p>
                ) : (
                  [...agentState.trace].reverse().map((tr) => (
                    <div key={tr.id} className="trace-item">
                      <div className="trace-meta">
                        <span>#{tr.step} · {tr.agent}</span>
                        <span style={{ color: tr.type === 'Reflection' ? 'var(--gold)' : 'var(--jade)' }}>
                          {tr.type}
                        </span>
                      </div>
                      <div>{tr.summary}</div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="code-block">{JSON.stringify(agentState, null, 2)}</div>
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2 className="panel-title">Peer Agent Site Discovery</h2>
              <span className="muted">MVP §3.2</span>
            </div>
            <label className="field-label" htmlFor="peer-url">Peer agent-manifest.json URL</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="peer-url"
                type="text"
                value={peerUrl}
                onChange={(e) => setPeerUrl(e.target.value)}
              />
              <button className="btn sm" type="button" disabled={busy} onClick={handleInspectPeer}>
                Inspect
              </button>
            </div>
            {peerOutput && (
              <div className="code-block" style={{ marginTop: 10, maxHeight: 160 }}>
                {JSON.stringify(peerOutput, null, 2)}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <a className="btn ghost sm" href="./agent-manifest.json" target="_blank" rel="noreferrer">
                agent-manifest.json
              </a>
              <a className="btn ghost sm" href="./song_agent.network.json" target="_blank" rel="noreferrer">
                network.json
              </a>
              <a className="btn ghost sm" href="./agent-state.schema.json" target="_blank" rel="noreferrer">
                state.schema.json
              </a>
            </div>
          </div>
        </section>
      </main>

      <ConsentModal pendingConsent={pendingConsent} onResolve={resolveConsent} />
      <ByokSettingsModal
        open={byokOpen}
        config={routerConfig}
        onSave={setRouterConfig}
        onDeleteSetup={() =>
          setRouterConfig({
            providerId: 'deterministic',
            baseUrl: 'local://deterministic',
            model: 'song-local-arbiter-v1',
            apiKey: ''
          })
        }
        onClose={() => setByokOpen(false)}
      />
    </div>
  );
}
