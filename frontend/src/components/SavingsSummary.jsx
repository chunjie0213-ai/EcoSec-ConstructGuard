function Arrow({ pct, inverse = false }) {
  const isUp     = pct >= 0
  const improved = inverse ? pct > 0 : pct < 0
  const display  = Math.abs(pct).toFixed(0)
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-bold ${improved ? "text-emerald-600" : "text-red-500"}`}>
      {isUp
        ? <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
        : <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
      }
      {display}%
    </span>
  )
}

function PeriodMetric({ label, before, after, pct, inverse, unit, beforeUnit }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
      <div className="text-slate-500 text-[10px] font-semibold tracking-wide uppercase mb-2">{label}</div>
      <div className="flex items-end gap-2 flex-wrap">
        <span className="text-slate-400 text-xs line-through font-mono">{before}{beforeUnit ?? unit}</span>
        <span className="text-slate-900 text-xl font-black leading-none">{after}<span className="text-slate-400 text-xs font-normal ml-0.5">{unit}</span></span>
      </div>
      <div className="mt-1.5">
        <Arrow pct={pct} inverse={inverse} />
      </div>
    </div>
  )
}

export default function SavingsSummary({ savings, ures }) {
  const total        = savings?.total_scenarios     ?? 0
  const todayFixed   = savings?.today_resolved      ?? 0
  const baselineUres = savings?.baseline_ures       ?? 0
  const currentUres  = ures?.ures                   ?? 0
  const baselineCo2  = savings?.baseline_co2        ?? 0
  const currentCo2   = savings?.current_co2_at_risk ?? 0
  const baselineUsd  = savings?.baseline_usd        ?? 0
  const currentUsd   = savings?.current_usd_at_risk ?? 0

  const uresPct  = baselineUres > 0 ? ((currentUres - baselineUres) / baselineUres) * 100 : 0
  const co2Pct   = baselineCo2  > 0 ? ((currentCo2  - baselineCo2)  / baselineCo2)  * 100 : 0
  const costPct  = baselineUsd  > 0 ? ((currentUsd  - baselineUsd)  / baselineUsd)  * 100 : 0

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 h-full flex flex-col shadow-sm">
      {/* Header */}
      <div className="mb-1">
        <div className="text-slate-800 text-sm font-bold">Remediation Impact</div>
        <div className="text-slate-400 text-xs mt-0.5">
          Current session vs. baseline (all incidents active)
        </div>
      </div>

      {/* Issues resolved today — top stat */}
      <div className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-xl p-3.5 my-3">
        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="flex-1">
          <div className="text-blue-900 text-xl font-black leading-none">{todayFixed}</div>
          <div className="text-blue-500 text-xs mt-0.5">of {total} scenarios</div>
        </div>
        <div className="text-slate-400 text-xs text-right">
          Issues Resolved<br />
          <span className="font-semibold text-blue-600">Today</span>
        </div>
      </div>

      {/* Period comparison metrics */}
      <div className="flex flex-col gap-2.5 flex-1">
        <PeriodMetric
          label="URES Score"
          before={baselineUres.toFixed(1)}
          after={currentUres.toFixed(1)}
          pct={uresPct}
          inverse={true}
          unit="pts"
        />
        <PeriodMetric
          label="CO₂/day at Risk"
          before={baselineCo2.toFixed(2)}
          after={currentCo2.toFixed(2)}
          pct={co2Pct}
          inverse={false}
          unit="kg"
        />
        <PeriodMetric
          label="Cost Exposure"
          before={`RM ${Math.round(baselineUsd)}`}
          after={`RM ${Math.round(currentUsd)}`}
          pct={costPct}
          inverse={false}
          unit=" RM/mo"
          beforeUnit=" RM/mo"
        />
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 text-slate-400 text-[10px] leading-relaxed">
        IEA 2023 · SG grid 0.431 kgCO₂e/kWh · PUE 1.2
      </div>
    </div>
  )
}
