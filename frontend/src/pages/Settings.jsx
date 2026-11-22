

const INJECT_BTNS = [
  { id: "S001", label: "S001 — GPU Idle Nodes",     desc: "Injects off-hours idle GPU scenario",     color: "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100" },
  { id: "S002", label: "S002 — Public S3 Bucket",   desc: "Injects public BIM storage scenario",     color: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100" },
  { id: "S003", label: "S003 — IAM Overpermission",  desc: "Injects over-permissioned IAM role",     color: "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100" },
  { id: "S004", label: "S004 — Unencrypted Database",desc: "Injects RDS encryption-at-rest failure",  color: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100" },
  { id: "S005", label: "S005 — Vuln Scanner Spike",  desc: "Injects duty-hour vulnerability scan",   color: "border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100" },
  { id: "S006", label: "S006 — Egress Anomaly",     desc: "Injects off-duty data egress anomaly",    color: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100" },
  { id: "S007", label: "S007 — HTTP Flood Attack",  desc: "Injects API flood attack (S007) directly", color: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100" },
  { id: "S008", label: "S008 — TLS Cert Expiry",   desc: "Injects TLS certificate nearing expiry",   color: "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100" },
]

export default function Settings({ onInject, onReset, injecting }) {
  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-slate-900 text-xl font-bold">Settings</div>
        <div className="text-slate-400 text-sm mt-0.5">Platform configuration · Demo controls · System information</div>
      </div>

      {/* Demo Controls */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <div className="text-slate-700 font-semibold text-sm">Demo Scenario Controls</div>
          <div className="text-slate-400 text-xs mt-0.5">Inject or reset scenarios for demonstration purposes</div>
        </div>
        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {INJECT_BTNS.map(b => (
            <button
              key={b.id}
              onClick={() => onInject(b.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border text-left transition-colors ${b.color}`}
            >
              <div className="w-8 h-8 rounded-lg bg-white/60 flex items-center justify-center shrink-0 border border-current/20">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <div className="font-semibold text-sm">{b.label}</div>
                <div className="text-xs opacity-70">{b.desc}</div>
              </div>
            </button>
          ))}
        </div>
        <div className="px-5 pb-5">
          <button
            onClick={onReset}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors text-sm font-medium"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset All Scenarios to Default
          </button>
        </div>
      </div>

      {/* Platform Info */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="text-slate-700 font-semibold text-sm mb-4">Platform Information</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          {[
            ["Platform", "ConstructGuard Security Platform v1.0"],
            ["Client", "Hilti Group — Singapore Operations"],
            ["Cloud Region", "ap-southeast-1 (Singapore)"],
            ["IAM Role", "ConstructGuard-ReadOnly"],
            ["Permission Scope", "SecurityAudit + ViewOnlyAccess"],
            ["Write Access", "NONE — Zero-Write Enforced"],
            ["URES Formula", "Security × 0.6 + Energy × 0.4"],
            ["Duty Status", "DUTY 06:00–18:00 · OFF_DUTY 18:00–06:00"],
            ["Carbon Source", "IEA 2023 · SG EMA 0.431 kgCO₂e/kWh"],
            ["PUE Factor", "1.2 (Uptime Institute)"],
          ].map(([key, val]) => (
            <div key={key} className="flex gap-3">
              <span className="text-slate-400 text-xs w-32 shrink-0 pt-0.5">{key}</span>
              <span className="text-slate-700 text-xs font-medium">{val}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
