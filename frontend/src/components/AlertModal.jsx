import React, { useState } from 'react';

export function AlertModal({ isOpen, scenario, onClose, onConfirmClear }) {
  const [selectedAction, setSelectedAction] = useState(null);

  if (!isOpen || !scenario) return null;

  const identity = scenario.identity_context || {};

  const actions = [
    {
      key: 'BLOCK_ACCOUNT',
      label: 'Block Account',
      icon: '🔒',
      color: 'action-danger',
      desc: 'Immediately suspend access. Use if IP history or timing is suspicious.',
    },
    {
      key: 'MARK_LEGITIMATE',
      label: 'Mark Legitimate',
      icon: '✅',
      color: 'action-success',
      desc: 'Verify as authorized access. Closes incident with no further action.',
    },
    {
      key: 'INVESTIGATE',
      label: 'Investigate',
      icon: '🔍',
      color: 'action-warning',
      desc: 'Flag account & export CloudTrail logs to S3 for forensic review.',
    },
  ];

  const handleSubmit = () => {
    if (selectedAction) {
      onConfirmClear(scenario.id, selectedAction);
      setSelectedAction(null);
      onClose();
    }
  };

  const handleClose = () => {
    setSelectedAction(null);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content glass-panel border-critical animate-shake">
        <div className="modal-header-banner never-auto-header">
          <div className="modal-alert-icon">🚨</div>
          <div>
            <h2>NEVER_AUTO — Human Judgment Required</h2>
            <p className="modal-subtitle">Cannot auto-determine: legitimate access vs data exfiltration</p>
          </div>
        </div>

        <div className="modal-body">
          <div className="modal-meta-row">
            <span className="modal-meta-label">ID:</span>
            <span className="modal-meta-val font-mono">{scenario.id}</span>
            <span className="modal-meta-label ml-4">Severity:</span>
            <span className="modal-meta-val text-red">{scenario.severity}</span>
          </div>

          <h3 className="modal-incident-title">{scenario.name}</h3>
          <p className="modal-incident-desc">{scenario.description}</p>

          {/* Identity context panel */}
          <div className="identity-panel">
            <div className="identity-panel-header">
              <span>IDENTITY CONTEXT</span>
              <span className={`risk-hint risk-${identity.risk_hint?.toLowerCase()}`}>
                {identity.risk_hint || 'UNKNOWN'} RISK
              </span>
            </div>

            <div className="identity-grid">
              <div className="id-row">
                <span className="id-key">Account</span>
                <span className="id-val">{identity.account || '—'}</span>
              </div>
              <div className="id-row">
                <span className="id-key">IP Address</span>
                <span className="id-val">
                  {identity.ip || '—'}
                  {identity.ip_seen_before
                    ? <span className="ip-badge ip-known"> ✓ Known IP (seen in last 30 logins)</span>
                    : <span className="ip-badge ip-new"> ⚠ New IP — never seen before</span>
                  }
                </span>
              </div>
              <div className="id-row">
                <span className="id-key">Last Login</span>
                <span className="id-val">{identity.last_login || '—'}</span>
              </div>
              <div className="id-row">
                <span className="id-key">Action</span>
                <span className="id-val">{identity.action || '—'}</span>
              </div>
            </div>
          </div>

          <div className="audit-reason-box">
            <strong>Why NEVER_AUTO?</strong>
            <p>
              ConstructGuard cannot distinguish between a remote engineer's after-hours
              legitimate download and a threat actor exfiltrating data.
              IP history and login correlation are provided to enable a 30-second human decision.
            </p>
          </div>

          {/* Action selection */}
          <div className="action-selection">
            <h4>Select Resolution Action</h4>
            <div className="action-options">
              {actions.map((a) => (
                <button
                  key={a.key}
                  className={`action-option ${a.color} ${selectedAction === a.key ? 'selected' : ''}`}
                  onClick={() => setSelectedAction(a.key)}
                >
                  <span className="action-icon">{a.icon}</span>
                  <span className="action-label">{a.label}</span>
                  <span className="action-desc">{a.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="modal-actions">
          <button className="btn btn-secondary" onClick={handleClose}>
            Cancel — Keep Monitoring
          </button>
          <button
            className={`btn btn-danger-action ${!selectedAction ? 'disabled' : ''}`}
            disabled={!selectedAction}
            onClick={handleSubmit}
          >
            Confirm Decision & Close Incident
          </button>
        </div>
      </div>
    </div>
  );
}
export default AlertModal;
