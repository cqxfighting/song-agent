// Public Site Actions Descriptor for Open Agentic Web MVP Spec 0.3
// Lists the site-local actions registered by Song Agent's browser runtime
// (implemented in src/runtime/siteActions.js).

export const SITE_ACTION_DESCRIPTORS = [
  {
    name: "read_agent_state",
    effect: "read",
    requiresConsent: false,
    description: "Reads the current goal, subtasks, effort curve, round history, calibration, and trace."
  },
  {
    name: "analyze_effort_telemetry",
    effect: "read",
    requiresConsent: false,
    description: "Computes marginalYield, tensionIndex, recoveryDebt, effortYieldRatio, and recommendedVerdict from round telemetry."
  },
  {
    name: "check_external_peer_manifest",
    effect: "read",
    requiresConsent: true,
    description: "Fetches a peer Open Agentic Web site's agent-manifest.json over HTTPS/CORS after explicit visitor consent."
  },
  {
    name: "commit_round_decision",
    effect: "write",
    requiresConsent: true,
    description: "Commits a new evaluated round verdict and updated calibration into persistent browser JSON state."
  },
  {
    name: "record_user_override",
    effect: "write",
    requiresConsent: true,
    description: "Logs a human override decision and rationale to trigger reflection recalibration in the next round."
  }
];
