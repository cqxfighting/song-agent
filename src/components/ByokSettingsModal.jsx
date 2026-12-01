import React, { useState } from 'react';
import { PROVIDER_PRESETS } from '../runtime/llmRouter.js';

export default function ByokSettingsModal({ open, config, onSave, onDeleteSetup, onClose }) {
  const [providerId, setProviderId] = useState(config.providerId || 'deterministic');
  const [baseUrl, setBaseUrl] = useState(config.baseUrl || 'local://deterministic');
  const [model, setModel] = useState(config.model || 'song-local-arbiter-v1');
  const [apiKey, setApiKey] = useState(config.apiKey || '');

  if (!open) return null;

  const handleProviderChange = (nextId) => {
    setProviderId(nextId);
    const preset = PROVIDER_PRESETS.find((p) => p.id === nextId);
    if (preset) {
      setBaseUrl(preset.baseUrl);
      setModel(preset.model);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="byok-title">
      <div className="modal">
        <div className="panel-head">
          <h3 id="byok-title" className="panel-title">
            AI Model Settings (BYOK)
          </h3>
          <button className="btn ghost sm" type="button" onClick={onClose}>
            Close
          </button>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          Per Open Agentic Web principles, inference runs directly from your browser. Keep the
          default <strong>Built-in Deterministic Engine</strong> for zero-key operation, or bring your
          own Mozilla Otari / OpenAI / OpenRouter / Ollama key (kept in memory only).
        </p>

        <div style={{ display: 'grid', gap: 10 }}>
          <div>
            <label className="field-label" htmlFor="byok-provider">Provider</label>
            <select
              id="byok-provider"
              value={providerId}
              onChange={(e) => handleProviderChange(e.target.value)}
            >
              {PROVIDER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {providerId !== 'deterministic' && (
            <>
              <div>
                <label className="field-label" htmlFor="byok-url">Provider Base URL</label>
                <input
                  id="byok-url"
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="byok-model">Model Name</label>
                <input
                  id="byok-model"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </div>
              <div>
                <label className="field-label" htmlFor="byok-key">API Key (never sent to Song Agent host)</label>
                <input
                  id="byok-key"
                  type="password"
                  placeholder="sk-... or otari-..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, gap: 10 }}>
          <button
            className="btn warn sm"
            type="button"
            onClick={() => {
              onDeleteSetup();
              onClose();
            }}
          >
            Delete setup
          </button>
          <button
            className="btn"
            type="button"
            onClick={() => {
              onSave({ providerId, baseUrl, model, apiKey });
              onClose();
            }}
          >
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
}
