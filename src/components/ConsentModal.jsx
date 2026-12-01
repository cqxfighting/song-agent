import React from 'react';

export default function ConsentModal({ pendingConsent, onResolve }) {
  if (!pendingConsent) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="consent-title">
      <div className="modal">
        <div className="panel-head" style={{ marginBottom: 10 }}>
          <h3 id="consent-title" className="panel-title" style={{ color: 'var(--gold)' }}>
            Action Consent Required (Open Agentic Web §3.1)
          </h3>
          <span className="pill">{pendingConsent.effect.toUpperCase()}</span>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          The browser runtime is requesting permission to execute{' '}
          <strong style={{ color: 'var(--ink)' }}>website_{pendingConsent.actionName}</strong>:
        </p>
        <p style={{ fontSize: 13.5, marginBottom: 10 }}>{pendingConsent.description}</p>

        <div className="code-block" style={{ maxHeight: 190, marginBottom: 14 }}>
          {JSON.stringify(pendingConsent.args, null, 2)}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="btn ghost" type="button" onClick={() => onResolve(false)}>
            Decline
          </button>
          <button className="btn" type="button" id="btnApproveConsent" onClick={() => onResolve(true)}>
            Approve & Execute
          </button>
        </div>
      </div>
    </div>
  );
}
