const SEV_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }

const SEV_STYLE = {
  CRITICAL: { bar: "bg-red-500", badge: "bg-red-100 text-red-700 border-red-200", row: "border-l-red-400" },
  HIGH: { bar: "bg-orange-500", badge: "bg-orange-100 text-orange-700 border-orange-200", row: "border-l-orange-400" },
  MEDIUM: { bar: "bg-amber-500", badge: "bg-amber-100 text-amber-700 border-amber-200", row: "border-l-amber-400" },
  LOW: { bar: "bg-blue-500", badge: "bg-blue-100 text-blue-700 border-blue-200", row: "border-l-blue-400" },
}

const ACTION_BADGE = {
  AUTO_EXECUTE: "bg-emerald-100 text-emerald-700 border-emerald-200",
  PENDING_APPROVAL: "bg-orange-100 text-orange-700 border-orange-200",
  NEVER_AUTO: "bg-red-100 text-red-700 border-red-200",
}

const ACTION_LABEL = {
  AUTO_EXECUTE: "Auto",
  PENDING_APPROVAL: "Pending",
  NEVER_AUTO: "Human",
}

export default function AlertFeed({ alerts, onNavigateInvestigations }) {
  if (!alerts?.length) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col items-center justify-center h-full shadow-sm gap-3">
        <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center">
          <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <span className="text-emerald-600 font-medium text-sm">No active alerts</span>
        <span className="text-slate-400 text-xs">All systems nominal</span>
      </div>
    )
  }

  // Top 4 by severity (CRITICAL→HIGH→…), ties broken by highest cost (RM/mo)
  const top = [...alerts]
    .sort((a, b) => {
      const sev = (SEV_ORDER[a.severity] ?? 99) - (SEV_ORDER[b.severity] ?? 99)
      if (sev !== 0) return sev
      return (b.savings_usd ?? 0) - (a.savings_usd ?? 0)
    })
    .slice(0, 4)

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 h-full flex flex-col shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-slate-700 text-sm font-semibold">Active Alerts</span>
          <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-medium border border-red-200">
            {alerts.length}
          </span>
        </div>
        {onNavigateInvestigations && (
          <button
            onClick={onNavigateInvestigations}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            Investigate
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2 flex-1">
        {top.map(sc => {
          const sev = sc.severity ?? "MEDIUM"
          const s = SEV_STYLE[sev] ?? SEV_STYLE.MEDIUM
          return (
            <div key={sc.id} className={`bg-white rounded-lg border border-slate-200 border-l-4 ${s.row} p-3 hover:bg-slate-50 transition-colors flex-1 flex flex-col justify-center`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${s.badge}`}>{sev}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${ACTION_BADGE[sc.action_type] ?? ACTION_BADGE.PENDING_APPROVAL}`}>
                      {ACTION_LABEL[sc.action_type]}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">{sc.id}</span>
                  </div>
                  <div className="text-slate-800 text-sm font-medium leading-snug">{sc.title}</div>
                  <div className="text-slate-400 text-xs font-mono mt-0.5 truncate">{sc.resource}</div>
                </div>
                <div className="shrink-0 text-right text-xs text-slate-400 leading-relaxed">
                  <div className="font-medium text-slate-600">RM {sc.savings_usd}/mo</div>
                  <div>{sc.savings_co2} kgCO₂/d</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {onNavigateInvestigations && (
        <button
          onClick={onNavigateInvestigations}
          className="mt-3 shrink-0 w-full text-xs text-center py-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
        >
          {alerts.length > 4 ? `View all ${alerts.length} in Investigations →` : "View all in Investigations →"}
        </button>
      )}
    </div>
  )
}
