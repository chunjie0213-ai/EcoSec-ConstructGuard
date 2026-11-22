import React from 'react';

const REMEDIATION_CONFIG = {
  AUTO_EXECUTE: {
    label: 'AUTO_EXECUTE',
    badge: 'badge-auto',
    description: 'Config change, zero production impact',
    actionLabel: 'Auto-Execute Fix',
    btnClass: 'btn-auto-remediate',
  },
  PENDING_APPROVAL: {
    label: 'PENDING_APPROVAL',
    badge: 'badge-pending',
    description: 'May affect workloads — requires approval',
    actionLabel: 'Approve & Execute',
    btnClass: 'btn-pending-approval',
  },
  NEVER_AUTO: {
    label: 'NEVER_AUTO',
    badge: 'badge-never',
    description: 'Behavior anomaly — human judgment required',
    actionLabel: 'Resolve Alert',
    btnClass: 'btn-never-auto',
  },
};

export function RemediationCard({ scenario, onInject, onRemediate, onOpenAlertModal }) {
  const {
    id,
    name,
    category,
    status,
    severity,
    description,
    remediation_type,
    saving_potential,
    security_deduction,
    energy_deduction,
    cost_monthly,
    oncall_status,
    identity_context,
  } = scenario;

  const isActive = status === 'active';
  const isRemediated = status === 'remediated';
  const remConfig = REMEDIATION_CONFIG[remediation_type] || REMEDIATION_CONFIG.PENDING_APPROVAL;

  let cardClass = 'scenario-card glass-panel';
  if (isActive) cardClass += ` active pulse-${severity.toLowerCase()}`;
  else if (isRemediated) cardClass += ' remediated';

  const getSeverityBadge = () => {
    const colors = { Critical: 'badge-critical', High: 'badge-high', Medium: 'badge-medium', Low: 'badge-low' };
    return <span className={`badge ${colors[severity] || 'badge-low'}`}>{severity}</span>;
  };

  const renderActions = () => {
    if (isRemediated) {
      return (
        <div className="remediation-status success">
          <svg viewBox="0 0 24 24" className="icon-check">
            <path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
          </svg>
          <span>Remediated</span>
        </div>
      );
    }

    if (!isActive) {
      return (
        <button className="btn btn-inject" onClick={() => onInject(id)}>
          Inject Scenario
        </button>
      );
    }

    if (remediation_type === 'NEVER_AUTO') {
      return (
        <button
          className={`btn btn-remediate ${remConfig.btnClass}`}
          onClick={() => onOpenAlertModal(scenario)}
        >
          🚨 {remConfig.actionLabel}
        </button>
      );
    }

    return (
      <button
        className={`btn btn-remediate ${remConfig.btnClass}`}
        onClick={() => onRemediate(id)}
      >
        {remediation_type === 'AUTO_EXECUTE' ? '⚡ ' : '✅ '}{remConfig.actionLabel}
      </button>
    );
  };

  return (
    <div className={cardClass}>
      <div className="scenario-card-header">
        <span className="scenario-id">{id}</span>
        <div className="scenario-badges">
          <span className={`badge badge-${category.toLowerCase()}`}>{category}</span>
          {getSeverityBadge()}
        </div>
      </div>

      <h4 className="scenario-title">{name}</h4>
      <p className="scenario-desc">{description}</p>

      {/* Identity context for S006 NEVER_AUTO */}
      {isActive && identity_context && (
        <div className="identity-context-box">
          <div className="identity-header">
            <span className="identity-label">IDENTITY CONTEXT</span>
            <span className={`risk-hint risk-${identity_context.risk_hint?.toLowerCase()}`}>
              {identity_context.risk_hint} RISK
            </span>
          </div>
          <div className="identity-row">
            <span className="id-key">Account</span>
            <span className="id-val">{identity_context.account}</span>
          </div>
          <div className="identity-row">
            <span className="id-key">IP</span>
            <span className="id-val">{identity_context.ip}
              {identity_context.ip_seen_before && <span className="ip-seen-tag"> ✓ seen before</span>}
            </span>
          </div>
          <div className="identity-row">
            <span className="id-key">Last Login</span>
            <span className="id-val">{identity_context.last_login}</span>
          </div>
          <div className="identity-row">
            <span className="id-key">Action</span>
            <span className="id-val">{identity_context.action}</span>
          </div>
        </div>
      )}

      <div className="scenario-impact-stats">
        {security_deduction < 0 && (
          <div className="stat-pill risk">
            <span>Security: {security_deduction}</span>
          </div>
        )}
        {energy_deduction < 0 && (
          <div className="stat-pill energy">
            <span>Energy: {energy_deduction}</span>
          </div>
        )}
        {saving_potential > 0 && (
          <div className="stat-pill co2">
            <span>CO2 Save: {saving_potential} kg/day</span>
          </div>
        )}
        {cost_monthly > 0 && (
          <div className="stat-pill cost">
            <span>Save: ${cost_monthly}/mo</span>
          </div>
        )}
        <div className={`stat-pill type-pill ${remConfig.badge}`}>
          <span>{remConfig.label}</span>
        </div>
      </div>

      <div className="scenario-card-actions">
        {renderActions()}
      </div>
    </div>
  );
}
export default RemediationCard;
