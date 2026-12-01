/**
 * Open Agentic Web MVP Spec 0.3 — Network & Manifest Validator
 * Runs in the browser BEFORE any LLM inference call (§3.1 Parse & Validate).
 */

export function validateManifestAndNetwork(manifest, network) {
  const errors = [];

  if (!manifest || typeof manifest !== 'object') {
    errors.push('agent-manifest.json is missing or invalid JSON.');
  } else {
    if (!manifest.brand) errors.push('Manifest missing "brand".');
    if (!Array.isArray(manifest.networks) || manifest.networks.length === 0) {
      errors.push('Manifest must declare at least one entry in "networks".');
    } else {
      const primary = manifest.networks[0];
      if (!primary.name || !primary.front_man || !primary.hocon) {
        errors.push('Primary network entry must define name, front_man, and hocon.');
      }
    }
    if (!manifest.llm_router || (!manifest.llm_router.byok_router && typeof manifest.deployment?.direct_byok !== 'boolean')) {
      errors.push('Manifest missing valid "llm_router" BYOK configuration.');
    }
  }

  if (!network || typeof network !== 'object') {
    errors.push('song_agent.network.json is missing or invalid JSON.');
  } else {
    if (!Array.isArray(network.tools) || network.tools.length === 0) {
      errors.push('Network definition must include a non-empty "tools" array.');
    } else {
      const names = new Set();
      for (const tool of network.tools) {
        if (!tool.name || !tool.instructions || !tool.function?.description) {
          errors.push(`Agent node "${tool?.name || 'unknown'}" is missing required fields.`);
        }
        if (names.has(tool.name)) {
          errors.push(`Duplicate agent node "${tool.name}" detected.`);
        }
        names.add(tool.name);
      }

      const frontMan = manifest?.networks?.[0]?.front_man;
      if (frontMan && !names.has(frontMan)) {
        errors.push(`Declared front_man "${frontMan}" does not exist in network.tools.`);
      }

      const declaredSiteTools = new Set(
        (manifest?.actions?.agentTools || []).map((t) => `website_${t}`)
      );

      for (const tool of network.tools) {
        for (const ref of tool.tools || []) {
          if (typeof ref === 'string') {
            const isInternal = names.has(ref);
            const isSiteTool = declaredSiteTools.has(ref);
            const isPeerUrl = ref.startsWith('http://') || ref.startsWith('https://');
            if (!isInternal && !isSiteTool && !isPeerUrl) {
              errors.push(`Agent "${tool.name}" references unknown tool "${ref}".`);
            }
          }
        }
      }
    }

    if (typeof network.max_steps !== 'number' || network.max_steps < 1 || network.max_steps > 32) {
      errors.push('Network "max_steps" must be a bounded integer between 1 and 32.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    agentCount: Array.isArray(network?.tools) ? network.tools.length : 0,
    frontMan: manifest?.networks?.[0]?.front_man || null,
    maxSteps: network?.max_steps ?? 12,
    specProfile: manifest?.spec_profile || 'unknown'
  };
}
