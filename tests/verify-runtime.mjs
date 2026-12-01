import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { validateManifestAndNetwork } from '../src/runtime/networkValidator.js';
import { createSiteActionsRegistry } from '../src/runtime/siteActions.js';
import { buildInitialState, SongAgentRuntime } from '../src/runtime/agentRuntime.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'public', 'agent-manifest.json'), 'utf8'));
const network = JSON.parse(fs.readFileSync(path.join(rootDir, 'public', 'song_agent.network.json'), 'utf8'));
const schema = JSON.parse(fs.readFileSync(path.join(rootDir, 'agent-state.schema.json'), 'utf8'));

// 1. Validate Open Agentic Web MVP Spec 0.3 manifest & network
const report = validateManifestAndNetwork(manifest, network);
assert.equal(report.valid, true, `Spec validation failed: ${report.errors.join('; ')}`);
assert.equal(report.agentCount, 4, 'Expected 4 cooperating agents in network');
assert.equal(report.frontMan, 'song_orchestrator');
assert.ok(schema.$schema.includes('2020-12'), 'Expected JSON Schema Draft 2020-12');

// 2. Run multi-round Plan -> Evaluate(STOP_NOW) -> Consent -> Override -> Reflection loop
let state = buildInitialState('Deliver a 10-minute keynote speech in 14 days', 14);
const getState = () => state;
const setState = (updater) => {
  state = typeof updater === 'function' ? updater(state) : updater;
};

const actionsRegistry = createSiteActionsRegistry({ getState, setState });
const consentLog = [];
const runtime = new SongAgentRuntime({
  manifest,
  network,
  actionsRegistry,
  getState,
  setState,
  requestConsent: async (details) => {
    consentLog.push(details.actionName);
    return true;
  },
  getRouterConfig: () => ({ providerId: 'deterministic' })
});

await runtime.planGoal('Ship an Open Agentic Web MVP in 48 hours', 2);
assert.equal(state.subtasks.length, 4);
assert.ok(state.trace.some((t) => t.type === 'Plan'));

// Round 1: burnout spike -> STOP_NOW
const r1 = await runtime.evaluateRound({
  hoursWorked: 7.5,
  tensionLevel: 9,
  qualityGain: 1,
  sleepHours: 5.0
});
assert.equal(r1.ok, true);
assert.equal(r1.verdict, 'STOP_NOW');
assert.equal(state.rounds.length, 1);
assert.ok(consentLog.includes('commit_round_decision'));

// User overrides STOP_NOW -> PUSH
const ovr = await runtime.submitOverride({
  roundIndex: 1,
  agentVerdict: 'STOP_NOW',
  humanChoice: 'PUSH',
  rationale: 'Testing reflection recalibration'
});
assert.equal(ovr.ok, true);
assert.equal(state.overrides.length, 1);

// Round 2: pushing made yield worse -> Reflection tightens strictness
const r2 = await runtime.evaluateRound({
  hoursWorked: 9.0,
  tensionLevel: 10,
  qualityGain: 0,
  sleepHours: 4.5
});
assert.equal(r2.ok, true);
assert.equal(r2.verdict, 'STOP_NOW');
assert.equal(state.rounds.length, 2);
assert.equal(state.rounds[1].reflectionApplied, true);
assert.ok(state.calibration.interventionStrictness > 1.0, 'Strictness should increase after bad override');
assert.ok(state.trace.some((t) => t.type === 'Reflection'));

// 3. Test schema rejection on invalid site action args
const badCall = await runtime.invokeAction(99, 'rest_arbiter', 'analyze_effort_telemetry', {
  hoursWorked: 99,
  tensionLevel: 5,
  qualityGain: 10,
  sleepHours: 7
});
assert.equal(badCall.ok, false);

console.log('PASS: Open Agentic Web Spec 0.3 validation, consent gate, STOP_NOW arbitration, and reflection loop verified.');
