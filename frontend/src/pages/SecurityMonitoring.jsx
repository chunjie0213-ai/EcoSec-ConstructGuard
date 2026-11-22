const SEV_COLOR = { CRITICAL: "#dc2626", HIGH: "#ea580c", MEDIUM: "#d97706", LOW: "#2563eb" }
const SEV_STYLE = {
  CRITICAL: "bg-red-50 border-red-200 text-red-700",
  HIGH:     "bg-orange-50 border-orange-200 text-orange-700",
  MEDIUM:   "bg-amber-50 border-amber-200 text-amber-700",
  LOW:      "bg-blue-50 border-blue-200 text-blue-700",
}

const CIS_FRAMEWORK_DEF = [
  { id: "2.1",  title: "S3 Public Access Block",      scenarios: ["S002"], warnScenarios: [] },
  { id: "1.4",  title: "IAM Least Privilege",          scenarios: ["S003"], warnScenarios: [] },
  { id: "2.3",  title: "RDS Encryption at Rest",       scenarios: ["S004"], warnScenarios: [] },
  { id: "3.11", title: "CloudTrail Log Monitoring",    scenarios: [],       warnScenarios: ["S006"] },
  { id: "4.1",  title: "Security Scan Schedule",       scenarios: [],       warnScenarios: ["S005"] },
  { id: "5.4",  title: "VPC Flow Logs",                scenarios: [],       warnScenarios: [] },
]

export default function SecurityMonitoring({ alerts }) {
  const bySeverity = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }
  alerts?.forEach(a => { if (bySeverity[a.severity] !== undefined) bySeverity[a.severity]++ })
  const total = alerts?.length ?? 0

  const activeIds = new Set(alerts?.map(a => a.id) ?? [])
  const CIS_FRAMEWORK = CIS_FRAMEWORK_DEF.map(c => {
    const failing = c.scenarios.some(s => activeIds.has(s))
    const warning = c.warnScenarios.some(s => activeIds.has(s))
    return { ...c, status: failing ? "FAILING" : warning ? "WARNING" : "ACTIVE" }
  })

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-slate-900 text-xl font-bold">Security Monitoring</div>
        <div className="text-slate-400 text-sm mt-0.5">Real-time threat visibility · CIS AWS Benchmark coverage · Read-only view</div>
      </div>

      {/* Severity breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(bySeverity).map(([sev, count]) => (
          <div key={sev} className={`rounded-xl border p-4 shadow-sm ${SEV_STYLE[sev]}`}>
            <div className="text-3xl font-black">{count}</div>
            <div className="text-xs font-semibold tracking-wide mt-1">{sev}</div>
            <div className="text-xs opacity-70 mt-0.5">{count === 1 ? "incident" : "incidents"}</div>
          </div>
        ))}
      </div>

      {/* Active Threats Detail */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="text-slate-700 font-semibold text-sm">Active Security Incidents ({total})</div>
          <div className="text-slate-400 text-xs">Navigate to Investigations to take action</div>
        </div>
        {total === 0 ? (
          <div className="px-5 py-12 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-emerald-600 font-medium text-sm">No active threats</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {alerts?.map(sc => (
              <div key={sc.id} className="px-5 py-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-slate-400 text-xs font-mono">{sc.id}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${SEV_STYLE[sc.severity]}`}>
                        {sc.severity}
                      </span>
                      <span className="text-[10px] text-slate-400 border border-slate-200 px-1.5 py-0.5 rounded-full">
                        {sc.action_type.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div className="text-slate-800 font-semibold text-sm">{sc.title}</div>
                    <div className="text-slate-500 text-xs font-mono mt-0.5">{sc.resource}</div>
                    <div className="text-slate-400 text-xs mt-1.5 leading-relaxed">{sc.recommendation}</div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-slate-700 text-sm font-bold">${sc.savings_usd}<span className="text-slate-400 font-normal text-xs">/mo</span></div>
                    <div className="text-teal-600 text-xs font-medium">{sc.savings_co2} kgCO₂/d</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CIS Benchmark */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <div className="text-slate-700 font-semibold text-sm">CIS AWS Foundations Benchmark v2.0</div>
          <div className="text-slate-400 text-xs mt-0.5">Compliance posture against key security controls</div>
        </div>
        <div className="divide-y divide-slate-50">
          {CIS_FRAMEWORK.map(c => (
            <div key={c.id} className="px-5 py-3 flex items-center gap-4">
              <div className="text-slate-400 text-xs font-mono w-8 shrink-0">{c.id}</div>
              <div className="flex-1 text-slate-700 text-sm">{c.title}</div>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                c.status === "ACTIVE"  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : c.status === "FAILING" ? "bg-red-50 text-red-700 border-red-200"
                : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                {c.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
