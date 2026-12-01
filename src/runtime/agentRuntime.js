/**
 * Song Agent Browser Runtime
 * Orchestrates Plan -> Delegate -> ToolCall -> Consent -> Reflection -> Verdict
 * with bounded max_steps execution and persistent JSON state.
 */

import { validateActionArgs } from './siteActions.js';
import { callByokCompletion } from './llmRouter.js';

export function buildInitialState(goalTitle = 'Deliver a 10-minute keynote speech in 14 days', horizonDays = 14) {
  const { subtasks, effortCurve } = deterministicPlan(goalTitle, horizonDays);
  return {
    schemaVersion: '1.0.0',
    sessionId: `song-sess-${Date.now()}`,
    goal: {
      title: goalTitle,
      horizonDays,
      createdAt: new Date().toISOString()
    },
    subtasks,
    effortCurve,
    rounds: [],
    overrides: [],
    calibration: {
      staminaBaseline: 1.0,
      interventionStrictness: 1.0,
      reflectionHistory: []
    },
    trace: []
  };
}

export function deterministicPlan(goalTitle, horizonDays = 14) {
  const lower = goalTitle.toLowerCase();
  let labels;
  if (lower.includes('tai chi') || lower.includes('qishi') || lower.includes('太极')) {
    labels = [
      'Unclench shoulders & establish 10s breath anchor',
      'Standing posture alignment (no mirror / no metrics)',
      'Breath-coupled micro-weight shift',
      'Consolidate calm without score fixation'
    ];
  } else if (lower.includes('mvp') || lower.includes('hackathon') || lower.includes('ship')) {
    labels = [
      'Lock core user loop & Open Agentic Web manifest',
      'Implement deterministic tool contracts & consent gate',
      'Integrate live UI, telemetry chart & reflection trace',
      'Freeze scope, record demo & protect sleep before deadline'
    ];
  } else {
    labels = [
      'Clarify core thesis & 3-sentence spine',
      'Draft narrative arc with natural pauses',
      'Vocal rehearsal at conversational pace',
      'Rest & cognitive consolidation before stage'
    ];
  }

  const totalRounds = Math.max(4, Math.min(7, Math.round(horizonDays / 2)));
  const subtasks = labels.map((title, idx) => ({
    id: `task-${idx + 1}`,
    title,
    targetPhase: idx + 1,
    effortCapHours: Number((4.5 - idx * 0.6).toFixed(1)),
    status: idx === 0 ? 'active' : 'pending'
  }));

  // Tapered effort curve that intentionally peaks early and leaves room for recovery
  const effortCurve = Array.from({ length: totalRounds }, (_, i) => {
    const r = i + 1;
    const progress = i / Math.max(1, totalRounds - 1);
    const plannedIntensity = Math.round(78 - progress * 34);
    const expectedYield = Math.round(82 - progress * 22);
    const stopThreshold = Math.round(52 - progress * 10);
    return { round: r, plannedIntensity, expectedYield, stopThreshold };
  });

  return { subtasks, effortCurve };
}

export function deterministicReflect(state, currentTelemetry) {
  if (!state.overrides.length || !state.rounds.length) {
    return {
      applied: false,
      deltaStrictness: 0,
      newStrictness: state.calibration.interventionStrictness,
      observation: 'No prior human overrides to audit.'
    };
  }

  const lastOverride = state.overrides[state.overrides.length - 1];
  const prevRound = state.rounds.find((r) => r.roundIndex === lastOverride.roundIndex) ||
    state.rounds[state.rounds.length - 1];

  const pushedPastWarning =
    (lastOverride.agentVerdict === 'STOP_NOW' || lastOverride.agentVerdict === 'EASE_OFF') &&
    (lastOverride.humanChoice === 'PUSH' || lastOverride.humanChoice === 'MAINTAIN');

  let delta = 0;
  let observation = '';

  if (pushedPastWarning) {
    const yieldDropped = currentTelemetry.qualityGain <= prevRound.telemetry.qualityGain;
    const tensionSpiked = currentTelemetry.tensionLevel >= prevRound.telemetry.tensionLevel;
    if (yieldDropped || tensionSpiked) {
      delta = 0.18;
      observation = `Override audit on Round #${lastOverride.roundIndex}: User chose ${lastOverride.humanChoice} over agent ${lastOverride.agentVerdict}, and subsequent yield (${currentTelemetry.qualityGain}%) / tension (${currentTelemetry.tensionLevel}/10) confirmed diminishing returns. Strictness tightened (+0.18).`;
    } else {
      delta = -0.08;
      observation = `Override audit on Round #${lastOverride.roundIndex}: User pushed past warning and achieved higher gain (+${currentTelemetry.qualityGain}%) cleanly. Strictness slightly relaxed (-0.08).`;
    }
  } else {
    observation = `Override audit on Round #${lastOverride.roundIndex}: User opted for extra caution (${lastOverride.humanChoice}). Calibration remains anchored.`;
  }

  const newStrictness = Number(
    Math.max(0.65, Math.min(1.85, state.calibration.interventionStrictness + delta)).toFixed(2)
  );

  return {
    applied: true,
    deltaStrictness: delta,
    newStrictness,
    observation
  };
}

export function deterministicVerdictSynthesis({ analysis, telemetry, reflection, roundIndex }) {
  const verdict = analysis.recommendedVerdict;
  const reasons = [];

  if (analysis.marginalYield <= 1.2) {
    reasons.push(
      `Marginal yield dropped to ${analysis.marginalYield}% quality gain per hour (${telemetry.qualityGain}% across ${telemetry.hoursWorked}h) — pushing harder buys noise, not craft.`
    );
  } else {
    reasons.push(
      `Current marginal yield is ${analysis.marginalYield}%/hr across ${telemetry.hoursWorked}h of focus.`
    );
  }

  if (analysis.tensionIndex >= 55 || telemetry.tensionLevel >= 7) {
    reasons.push(
      `Tension Index hit ${analysis.tensionIndex}/100 (self-reported tension ${telemetry.tensionLevel}/10), crossing the over-effort threshold.`
    );
  } else {
    reasons.push(
      `Tension Index remains controlled at ${analysis.tensionIndex}/100.`
    );
  }

  if (analysis.recoveryDebt >= 30 || telemetry.sleepHours < 6.5) {
    reasons.push(
      `Recovery Debt climbed to ${analysis.recoveryDebt}/100 with ${telemetry.sleepHours}h sleep — cognitive consolidation requires stepping away.`
    );
  }

  let nextStepPrescription = '';
  if (verdict === 'STOP_NOW') {
    nextStepPrescription =
      'Close the workspace for 12 hours. Zero optimization, zero metrics. Sleep and resume only after Recovery Debt drops.';
  } else if (verdict === 'EASE_OFF') {
    nextStepPrescription =
      'Cap the next block at 90 minutes of low-friction review, then take an unmeasured walk.';
  } else if (verdict === 'MAINTAIN') {
    nextStepPrescription =
      'Hold steady pace for one more 2-hour block; stop immediately if tension rises above 6/10.';
  } else {
    nextStepPrescription =
      'High yield with low tension detected. One focused sprint (2–3 hours) is sustainable before tapering.';
  }

  const confidence = Number(
    Math.min(0.96, 0.72 + (Math.abs(analysis.burnoutPressure - 50) / 100) + (reflection.applied ? 0.05 : 0)).toFixed(2)
  );

  return {
    roundIndex,
    verdict,
    confidence,
    reasons,
    nextStepPrescription
  };
}

export class SongAgentRuntime {
  constructor({ manifest, network, actionsRegistry, getState, setState, requestConsent, getRouterConfig }) {
    this.manifest = manifest;
    this.network = network;
    this.actions = actionsRegistry;
    this.getState = getState;
    this.setState = setState;
    this.requestConsent = requestConsent;
    this.getRouterConfig = getRouterConfig;
    this.maxSteps = network?.max_steps || 12;
  }

  appendTrace(step, agent, type, summary, payload = undefined) {
    const entry = {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      step,
      agent,
      type,
      summary,
      ...(payload ? { payload } : {})
    };
    this.setState((prev) => ({
      ...prev,
      trace: [...prev.trace, entry]
    }));
  }

  async invokeAction(step, agent, actionName, args) {
    const action = this.actions[actionName];
    if (!action) {
      this.appendTrace(step, agent, 'Error', `Unknown site action "${actionName}".`);
      return { ok: false, reason: `Unknown action ${actionName}` };
    }

    const validation = validateActionArgs(action.inputSchema, args);
    if (!validation.ok) {
      this.appendTrace(step, agent, 'Error', `Schema validation failed for ${actionName}: ${validation.reason}`);
      return { ok: false, reason: validation.reason };
    }

    this.appendTrace(step, agent, 'ToolCall', `Calling website_${actionName}`, { args });

    if (action.requiresConsent) {
      this.appendTrace(step, agent, 'Consent', `Waiting for visitor consent on ${actionName} (${action.effect})`, {
        action: actionName,
        args
      });
      const approved = await this.requestConsent({
        actionName,
        effect: action.effect,
        description: action.description,
        args
      });
      if (!approved) {
        this.appendTrace(step, agent, 'Error', `Visitor declined ${actionName}. Nothing changed.`);
        return { ok: false, status: 'cancelled', reason: 'Visitor declined action.' };
      }
    }

    const result = await action.execute(args);
    this.appendTrace(step, agent, 'ToolResult', `website_${actionName} completed (ok=${result.ok})`, result);
    return result;
  }

  async planGoal(goalTitle, horizonDays) {
    let step = (this.getState().trace.length || 0) + 1;
    this.appendTrace(step++, 'song_orchestrator', 'Delegate', `Delegating goal decomposition to effort_planner`, {
      goalTitle,
      horizonDays
    });

    const routerConfig = this.getRouterConfig();
    const res = await callByokCompletion({
      routerConfig,
      systemPrompt:
        'You are effort_planner inside Song Agent. Return JSON { "subtasks": [{"title": string, "effortCapHours": number}] } with 4 bounded subtasks that respect rest.',
      userPrompt: `Goal: "${goalTitle}", horizonDays: ${horizonDays}`,
      fallbackFn: () => deterministicPlan(goalTitle, horizonDays)
    });

    const basePlan = deterministicPlan(goalTitle, horizonDays);
    const subtasks = Array.isArray(res.data?.subtasks) && res.data.subtasks.length >= 3
      ? res.data.subtasks.slice(0, 5).map((t, i) => ({
          id: `task-${i + 1}`,
          title: String(t.title || basePlan.subtasks[i]?.title || `Phase ${i + 1}`),
          targetPhase: i + 1,
          effortCapHours: Number(t.effortCapHours || 3.5),
          status: i === 0 ? 'active' : 'pending'
        }))
      : basePlan.subtasks;

    this.setState((prev) => ({
      ...prev,
      goal: {
        title: goalTitle,
        horizonDays,
        createdAt: new Date().toISOString()
      },
      subtasks,
      effortCurve: basePlan.effortCurve,
      rounds: [],
      overrides: [],
      calibration: {
        staminaBaseline: 1.0,
        interventionStrictness: 1.0,
        reflectionHistory: []
      }
    }));

    this.appendTrace(
      step++,
      'effort_planner',
      'Plan',
      `Planned ${subtasks.length} bounded subtasks & ${basePlan.effortCurve.length}-round tapered curve (${res.mode}).`,
      { mode: res.mode }
    );
  }

  async evaluateRound(telemetry) {
    const startState = this.getState();
    const roundIndex = startState.rounds.length + 1;
    let step = startState.trace.length + 1;
    const stepBudgetStart = step;

    // Step 1: Read current state
    await this.invokeAction(step++, 'song_orchestrator', 'read_agent_state', {});

    // Step 2: Reflection audit if prior overrides exist
    const reflection = deterministicReflect(this.getState(), telemetry);
    if (reflection.applied) {
      this.appendTrace(step++, 'reflection_auditor', 'Reflection', reflection.observation, reflection);
      this.setState((prev) => ({
        ...prev,
        calibration: {
          ...prev.calibration,
          interventionStrictness: reflection.newStrictness,
          reflectionHistory: [
            ...prev.calibration.reflectionHistory,
            {
              roundIndex,
              deltaStrictness: reflection.deltaStrictness,
              observation: reflection.observation
            }
          ]
        }
      }));
    }

    // Step 3: Delegate to rest_arbiter & call real deterministic telemetry tool
    this.appendTrace(step++, 'song_orchestrator', 'Delegate', `Delegating Round #${roundIndex} evaluation to rest_arbiter`);
    const toolOut = await this.invokeAction(step++, 'rest_arbiter', 'analyze_effort_telemetry', telemetry);
    if (!toolOut.ok) return toolOut;

    const analysis = toolOut.analysis;
    const routerConfig = this.getRouterConfig();

    const synthesisRes = await callByokCompletion({
      routerConfig,
      systemPrompt:
        'You are rest_arbiter in Song Agent. Given analysis metrics, return JSON { "reasons": [string, string], "nextStepPrescription": string }. Never invent metrics.',
      userPrompt: JSON.stringify({ roundIndex, telemetry, analysis, reflection }),
      fallbackFn: () => deterministicVerdictSynthesis({ analysis, telemetry, reflection, roundIndex })
    });

    const fallbackSynth = deterministicVerdictSynthesis({ analysis, telemetry, reflection, roundIndex });
    const reasons = Array.isArray(synthesisRes.data?.reasons) && synthesisRes.data.reasons.length > 0
      ? synthesisRes.data.reasons.map(String)
      : fallbackSynth.reasons;
    const nextStepPrescription = synthesisRes.data?.nextStepPrescription
      ? String(synthesisRes.data.nextStepPrescription)
      : fallbackSynth.nextStepPrescription;

    // Enforce bounded execution check per MVP Spec §3.1
    if (step - stepBudgetStart >= this.maxSteps) {
      this.appendTrace(step++, 'song_orchestrator', 'Error', `Execution bounded at max_steps=${this.maxSteps}.`);
      return { ok: false, reason: 'max_steps exceeded' };
    }

    this.appendTrace(
      step++,
      'rest_arbiter',
      'Verdict',
      `Round #${roundIndex} Verdict: ${analysis.recommendedVerdict} (confidence ${fallbackSynth.confidence}, mode=${synthesisRes.mode})`,
      { verdict: analysis.recommendedVerdict, analysis }
    );

    // Step 4: Write decision (requires user consent!)
    const commitRes = await this.invokeAction(step++, 'rest_arbiter', 'commit_round_decision', {
      roundIndex,
      verdict: analysis.recommendedVerdict,
      confidence: fallbackSynth.confidence,
      telemetry,
      analysis,
      reasons,
      nextStepPrescription,
      reflectionApplied: reflection.applied,
      ...(reflection.applied ? { reflectionNote: reflection.observation } : {})
    });

    return commitRes;
  }

  async submitOverride({ roundIndex, agentVerdict, humanChoice, rationale }) {
    const step = this.getState().trace.length + 1;
    return this.invokeAction(step, 'song_orchestrator', 'record_user_override', {
      roundIndex,
      agentVerdict,
      humanChoice,
      rationale
    });
  }

  async inspectPeerManifest(manifestUrl) {
    const step = this.getState().trace.length + 1;
    return this.invokeAction(step, 'song_orchestrator', 'check_external_peer_manifest', { manifestUrl });
  }
}
