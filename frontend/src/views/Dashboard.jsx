import React from 'react';
import UresGauge from '../components/UresGauge';
import CarbonChart from '../components/CarbonChart';
import RemediationCard from '../components/RemediationCard';
import hiltiLogo from '../assets/hilti_logo.svg';

export function Dashboard({
  scenarios,
  metrics,
  timeline,
  onInject,
  onRemediate,
  onSetHour,
  onReset,
  onOpenAlertModal
}) {
  const {
    ures_score,
    security_score,
    energy_score,
    active_count,
    simulated_hour,
    cloud_context,
    context_description,
    total_co2_saved,
    oncall_status,
    oncall_logs
  } = metrics;

  const formatHourStr = (hr) => {
    const period = hr >= 12 ? 'PM' : 'AM';
    const displayHr = hr % 12 === 0 ? 12 : hr % 12;
    return `${displayHr.toString().padStart(2, '0')}:00 ${period}`;
  };

  const contextColors = {
    PEAK: '#10B981',
    OFFPEAK: '#F59E0B',
    DEEP_OFFPEAK: '#EF4444',
  };
  const contextColor = contextColors[cloud_context] || '#9CA3AF';

  const remediated = scenarios.filter(s => s.status === 'remediated');
  const totalCostSaved = remediated.reduce((sum, s) => sum + (s.cost_monthly || 0), 0);

  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="dashboard-header glass-panel">
        <div className="header-brand">
          <img src={hiltiLogo} alt="Hilti Sponsor" className="hilti-logo" />
          <div className="brand-titles">
            <h1>ConstructGuard Command Center</h1>
            <p className="brand-tagline">
              Cloud Security Debt = Energy Waste · Agentless · Read-Only IAM · Real-time URES
            </p>
          </div>
        </div>

        <div className="header-controls">
          <div className="status-indicator">
            <span className="dot pulse-green"></span>
            <span>AGENTLESS · READ-ONLY IAM</span>
          </div>
          <button className="btn btn-reset-all" onClick={onReset}>
            Reset Simulation
          </button>
        </div>
      </header>

      {/* Main Grid */}
      <div className="dashboard-grid">

        {/* Left: Clock + Metrics */}
        <div className="grid-left-col">

          {/* Cloud Context Panel */}
          <div className="time-panel-card glass-panel">
            <div className="panel-header">
              <h3>Simulated Cloud Clock</h3>
            </div>

            <div className="time-slider-container">
              <div className="time-display font-mono">{formatHourStr(simulated_hour)}</div>
              <input
                type="range"
                min="0"
                max="23"
                value={simulated_hour}
                onChange={(e) => onSetHour(parseInt(e.target.value))}
                className="time-slider"
              />
              <div className="slider-axis">
                <span>00:00</span>
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>23:00</span>
              </div>
            </div>

            <p className="rhythm-desc">{context_description}</p>
          </div>

          {/* Metrics Grid */}
          <div className="metrics-cards-grid">
            <div className="metric-mini-card glass-panel">
              <span className="card-label">Active Findings</span>
              <span className="card-value text-red">{active_count}</span>
            </div>

            <div className="metric-mini-card glass-panel">
              <span className="card-label">CO2 Saved</span>
              <span className="card-value text-green">
                {total_co2_saved} <span className="unit">kg/day</span>
              </span>
            </div>

            <div className="metric-mini-card glass-panel">
              <span className="card-label">Security Index</span>
              <span className="card-value" style={{ color: security_score >= 80 ? '#10B981' : security_score >= 50 ? '#F59E0B' : '#EF4444' }}>
                {security_score}%
              </span>
            </div>

            <div className="metric-mini-card glass-panel">
              <span className="card-label">Energy Index</span>
              <span className="card-value" style={{ color: energy_score >= 80 ? '#10B981' : energy_score >= 50 ? '#F59E0B' : '#EF4444' }}>
                {energy_score}%
              </span>
            </div>
          </div>

          {/* Savings Summary */}
          {remediated.length > 0 && (
            <div className="savings-summary glass-panel">
              <h4>Savings Unlocked</h4>
              <div className="savings-row">
                <span>CO2 Avoided</span>
                <strong className="text-green">{total_co2_saved} kgCO2e/day</strong>
              </div>
              <div className="savings-row">
                <span>Monthly Cost Saved</span>
                <strong className="text-green">${totalCostSaved.toFixed(0)}/mo</strong>
              </div>
              <div className="savings-row">
                <span>Scenarios Closed</span>
                <strong>{remediated.length} / {scenarios.length}</strong>
              </div>
              <p className="carbon-source-hint">
                Carbon data: IEA 2023, Singapore grid (0.431 kgCO2e/kWh)
              </p>
            </div>
          )}
        </div>

        {/* Right: Gauge + Chart */}
        <div className="grid-right-col">
          <UresGauge
            uresScore={ures_score}
            securityScore={security_score}
            energyScore={energy_score}
          />

          <CarbonChart timelineData={timeline} />
        </div>
      </div>

      {/* On-Call Terminal (S006 NEVER_AUTO) */}
      {oncall_status && oncall_status !== 'none' && oncall_logs && oncall_logs.length > 0 && (
        <div className="oncall-terminal glass-panel animate-slide-up">
          <div className="terminal-header">
            <div className="terminal-badge pulse-red">NEVER_AUTO INTERCEPT</div>
            <span>🚨 S006 — On-Call Security Alert Dispatched</span>
          </div>
          <div className="terminal-feed">
            {oncall_logs.map((log, index) => (
              <div className="terminal-line" key={index}>
                <span className="log-time">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                <span className="log-event"> {log.event}</span>
                <div className="log-details">
                  <span className="log-meta">Channel: {log.channel} | Contact: {log.recipient}</span>
                  <p className="log-msg font-mono">"{log.message}"</p>
                </div>
              </div>
            ))}
          </div>
          <p className="oncall-hint">
            → Open the S006 card below and click "Resolve Alert" to make a human judgment decision.
          </p>
        </div>
      )}

      {/* Scenarios Section */}
      <section className="anomalies-section">
        <div className="section-header">
          <h2>Cloud Security Debt Findings (S001 – S006)</h2>
          <p>
            Each scenario maps Security Debt to Energy Waste. Inject to simulate real-time detection.
            AUTO_EXECUTE = zero-touch · PENDING_APPROVAL = human sign-off · NEVER_AUTO = behavior anomaly.
          </p>
        </div>

        <div className="scenarios-grid">
          {scenarios.map((scenario) => (
            <RemediationCard
              key={scenario.id}
              scenario={scenario}
              onInject={onInject}
              onRemediate={onRemediate}
              onOpenAlertModal={onOpenAlertModal}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
export default Dashboard;
