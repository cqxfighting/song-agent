/**
 * Open Agentic Web MVP Spec 0.3 — Registered Site Actions
 * Each action has a name, effect ("read" | "write"), requiresConsent flag,
 * JSON Schema input validation, and an execute(args, context) handler.
 */

export function validateActionArgs(schema, args) {
  if (!schema || schema.type !== 'object') return { ok: true };
  if (!args || typeof args !== 'object' || Array.isArray(args)) {
    return { ok: false, reason: 'Arguments must be a JSON object.' };
  }
  for (const req of schema.required || []) {
    if (args[req] === undefined || args[req] === null || args[req] === '') {
      return { ok: false, reason: `Missing required field "${req}".` };
    }
  }
  const props = schema.properties || {};
  for (const [key, val] of Object.entries(args)) {
    if (val === undefined) continue;
    const spec = props[key];
    if (!spec) {
      if (schema.additionalProperties === false) {
        return { ok: false, reason: `Unexpected argument "${key}".` };
      }
      continue;
    }
    if (spec.type === 'number' || spec.type === 'integer') {
      if (typeof val !== 'number' || Number.isNaN(val)) {
        return { ok: false, reason: `"${key}" must be a valid number.` };
      }
      if (spec.type === 'integer' && !Number.isInteger(val)) {
        return { ok: false, reason: `"${key}" must be an integer.` };
      }
      if (spec.minimum !== undefined && val < spec.minimum) {
        return { ok: false, reason: `"${key}" must be >= ${spec.minimum}.` };
      }
      if (spec.maximum !== undefined && val > spec.maximum) {
        return { ok: false, reason: `"${key}" must be <= ${spec.maximum}.` };
      }
    }
    if (spec.type === 'string' && typeof val !== 'string') {
      return { ok: false, reason: `"${key}" must be a string.` };
    }
    if (spec.enum && !spec.enum.includes(val)) {
      return { ok: false, reason: `"${key}" must be one of: ${spec.enum.join(', ')}.` };
    }
  }
  return { ok: true };
}

/**
 * Deterministic diminishing-returns & burnout calculator used by the agent runtime.
 */
export function computeEffortTelemetryAnalysis(telemetry, calibration, priorRounds = []) {
  const { hoursWorked, tensionLevel, qualityGain, sleepHours } = telemetry;
  const strictness = calibration?.interventionStrictness ?? 1.0;
  const stamina = calibration?.staminaBaseline ?? 1.0;

  // Tension index (0-100): rises steeply above tension 6 or long hours
  const rawTension =
    ((tensionLevel - 1) / 9) * 65 +
    Math.max(0, hoursWorked - 4 * stamina) * 6.5;
  const tensionIndex = Math.round(Math.max(0, Math.min(100, rawTension)));

  // Recovery debt (0-100): sleep deficit + cumulative fatigue from prior rounds
  const sleepDeficit = Math.max(0, 7.5 - sleepHours) * 14;
  const priorFatigue = priorRounds
    .slice(-2)
    .reduce((acc, r) => acc + Math.max(0, r.telemetry.hoursWorked - 5) * 3.5, 0);
  const recoveryDebt = Math.round(
    Math.max(0, Math.min(100, sleepDeficit + priorFatigue + Math.max(0, tensionLevel - 6) * 4))
  );

  // Marginal yield per hour worked, penalized by strictness & tension
  const effectiveHours = Math.max(0.5, hoursWorked);
  const marginalYield = Number((qualityGain / effectiveHours).toFixed(2));
  const effortYieldRatio = Number(
    ((tensionIndex * 0.6 + recoveryDebt * 0.4) / Math.max(1, qualityGain + 12)).toFixed(2)
  );

  // Strictness-adjusted burnout score
  const burnoutPressure =
    (tensionIndex * 0.45 + recoveryDebt * 0.35 + Math.max(0, 3 - marginalYield) * 10) *
    strictness;

  let recommendedVerdict = 'MAINTAIN';
  if (qualityGain <= 0 || burnoutPressure >= 72 || (tensionLevel >= 8 && marginalYield <= 1.0)) {
    recommendedVerdict = 'STOP_NOW';
  } else if (burnoutPressure >= 52 || marginalYield < 1.6 || recoveryDebt >= 45) {
    recommendedVerdict = 'EASE_OFF';
  } else if (burnoutPressure <= 30 && marginalYield >= 2.8 && tensionLevel <= 5) {
    recommendedVerdict = 'PUSH';
  }

  return {
    marginalYield,
    tensionIndex,
    recoveryDebt,
    effortYieldRatio,
    burnoutPressure: Number(burnoutPressure.toFixed(1)),
    recommendedVerdict
  };
}

export function createSiteActionsRegistry({ getState, setState }) {
  const actions = {
    read_agent_state: {
      name: 'read_agent_state',
      effect: 'read',
      requiresConsent: false,
      description: 'Read current goal, subtasks, effort curve, round history, calibration, and trace.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false
      },
      execute: async () => {
        const s = getState();
        return {
          ok: true,
          state: {
            goal: s.goal,
            subtasksCount: s.subtasks.length,
            roundsCount: s.rounds.length,
            overridesCount: s.overrides.length,
            calibration: s.calibration,
            lastRound: s.rounds[s.rounds.length - 1] || null,
            lastOverride: s.overrides[s.overrides.length - 1] || null
          }
        };
      }
    },

    analyze_effort_telemetry: {
      name: 'analyze_effort_telemetry',
      effect: 'read',
      requiresConsent: false,
      description: 'Calculate marginalYield, tensionIndex, recoveryDebt, effortYieldRatio, and recommendedVerdict.',
      inputSchema: {
        type: 'object',
        required: ['hoursWorked', 'tensionLevel', 'qualityGain', 'sleepHours'],
        properties: {
          hoursWorked: { type: 'number', minimum: 0, maximum: 24 },
          tensionLevel: { type: 'number', minimum: 1, maximum: 10 },
          qualityGain: { type: 'number', minimum: -50, maximum: 100 },
          sleepHours: { type: 'number', minimum: 0, maximum: 16 }
        },
        additionalProperties: false
      },
      execute: async (args) => {
        const s = getState();
        const analysis = computeEffortTelemetryAnalysis(args, s.calibration, s.rounds);
        return { ok: true, analysis };
      }
    },

    check_external_peer_manifest: {
      name: 'check_external_peer_manifest',
      effect: 'read',
      requiresConsent: true,
      description: 'Fetch an external peer Open Agentic Web site agent-manifest.json over HTTPS/CORS.',
      inputSchema: {
        type: 'object',
        required: ['manifestUrl'],
        properties: {
          manifestUrl: { type: 'string' }
        },
        additionalProperties: false
      },
      execute: async ({ manifestUrl }) => {
        try {
          const parsedUrl = new URL(manifestUrl, window.location.origin);
          if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
            return { ok: false, reason: 'Only HTTP/HTTPS manifest URLs are permitted.' };
          }
          const resp = await fetch(parsedUrl.toString(), { method: 'GET' });
          if (!resp.ok) {
            return { ok: false, reason: `HTTP ${resp.status} while fetching peer manifest.` };
          }
          const data = await resp.json();
          return {
            ok: true,
            peer: {
              url: parsedUrl.toString(),
              brand: data.brand || 'Unknown Brand',
              specProfile: data.spec_profile || 'untagged',
              networks: (data.networks || []).map((n) => ({
                name: n.name,
                front_man: n.front_man,
                description: n.description
              }))
            }
          };
        } catch (err) {
          return {
            ok: false,
            reason: `Fetch failed (CORS or network): ${err?.message || String(err)}`
          };
        }
      }
    },

    commit_round_decision: {
      name: 'commit_round_decision',
      effect: 'write',
      requiresConsent: true,
      description: 'Persist an evaluated round verdict and updated reflection calibration to browser JSON state.',
      inputSchema: {
        type: 'object',
        required: ['roundIndex', 'verdict', 'confidence'],
        properties: {
          roundIndex: { type: 'integer', minimum: 1 },
          verdict: { type: 'string', enum: ['PUSH', 'MAINTAIN', 'EASE_OFF', 'STOP_NOW'] },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
          telemetry: { type: 'object' },
          analysis: { type: 'object' },
          reasons: { type: 'array' },
          nextStepPrescription: { type: 'string' },
          reflectionApplied: { type: 'boolean' },
          reflectionNote: { type: 'string' },
          newCalibration: { type: 'object' }
        },
        additionalProperties: true
      },
      execute: async (args) => {
        const s = getState();
        const roundRecord = {
          roundIndex: args.roundIndex,
          timestamp: new Date().toISOString(),
          telemetry: args.telemetry,
          analysis: args.analysis,
          verdict: args.verdict,
          confidence: args.confidence,
          reasons: args.reasons,
          nextStepPrescription: args.nextStepPrescription,
          reflectionApplied: Boolean(args.reflectionApplied),
          ...(args.reflectionNote ? { reflectionNote: args.reflectionNote } : {})
        };

        const updatedSubtasks = s.subtasks.map((task, idx) => {
          if (args.verdict === 'STOP_NOW' && task.status === 'active') {
            return { ...task, status: 'paused_for_rest' };
          }
          if (args.verdict !== 'STOP_NOW' && idx === Math.min(s.rounds.length, s.subtasks.length - 1)) {
            return { ...task, status: 'active' };
          }
          return task;
        });

        setState((prev) => ({
          ...prev,
          subtasks: updatedSubtasks,
          rounds: [...prev.rounds, roundRecord],
          calibration: args.newCalibration || prev.calibration
        }));

        return { ok: true, committedRound: args.roundIndex, verdict: args.verdict };
      }
    },

    record_user_override: {
      name: 'record_user_override',
      effect: 'write',
      requiresConsent: true,
      description: 'Record a human override of the agent verdict so the Reflection Auditor recalibrates the next round.',
      inputSchema: {
        type: 'object',
        required: ['roundIndex', 'agentVerdict', 'humanChoice', 'rationale'],
        properties: {
          roundIndex: { type: 'integer', minimum: 1 },
          agentVerdict: { type: 'string', enum: ['PUSH', 'MAINTAIN', 'EASE_OFF', 'STOP_NOW'] },
          humanChoice: { type: 'string', enum: ['PUSH', 'MAINTAIN', 'EASE_OFF', 'STOP_NOW'] },
          rationale: { type: 'string' }
        },
        additionalProperties: false
      },
      execute: async (args) => {
        const entry = {
          id: `ovr-${Date.now()}`,
          roundIndex: args.roundIndex,
          timestamp: new Date().toISOString(),
          agentVerdict: args.agentVerdict,
          humanChoice: args.humanChoice,
          rationale: args.rationale.trim()
        };
        setState((prev) => ({
          ...prev,
          overrides: [...prev.overrides, entry]
        }));
        return { ok: true, overrideId: entry.id };
      }
    }
  };

  return actions;
}
