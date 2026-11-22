import { useEffect, useCallback, useState } from "react"
import { getContext, getUres, getUresHistory, getAlerts, getSavings } from "../api"

const TIMEFRAME = [
  { key: "day", label: "Per Day", multiplier: 1 },
  { key: "month", label: "Per Month", multiplier: 30 },
  { key: "year", label: "Per Year", multiplier: 365 },
]
import UresGauge from "../components/UresGauge"
import UresTrendChart from "../components/UresTrendChart"
import AlertFeed from "../components/AlertFeed"
import SavingsSummary from "../components/SavingsSummary"

const RATING_COLOR = {
  HEALTHY: "text-emerald-600 bg-emerald-50 border-emerald-200",
  MODERATE: "text-amber-600 bg-amber-50 border-amber-200",
  "HIGH RISK": "text-orange-600 bg-orange-50 border-orange-200",
  CRITICAL: "text-red-600 bg-red-50 border-red-200",
}

function KpiCard({ label, value, icon, accent }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${accent}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-slate-500 text-xs font-medium tracking-wide uppercase mb-1">{label}</div>
        <div className="text-2xl font-black text-slate-900 leading-none">{value}</div>
      </div>
    </div>
  )
}

export default function Dashboard({ context, ures, history, alerts, savings, onRefresh, onNavigate }) {
  const [timeframe, setTimeframe] = useState("day")

  const critCount = alerts?.filter(a => a.severity === "CRITICAL").length ?? 0
  const activeCount = ures?.active_count ?? "--"

  const tf = TIMEFRAME.find(t => t.key === timeframe) ?? TIMEFRAME[0]
  const mult = tf.multiplier

  // mock savings_usd reads monthly, so day = sum/30, year = sum*12.2.
  // co2 reads daily, so day = sum, month = sum*30, year = sum*365.
  const costMult = timeframe === "day" ? 1 / 30 : timeframe === "month" ? 1 : 12.2

  const tfLabel = timeframe === "day" ? "/day" : timeframe === "month" ? "/mo" : "/yr"

  const kpis = [
    {
      label: "Active Threats",
      value: activeCount,
      accent: critCount > 0 ? "bg-red-50" : "bg-slate-50",
      icon: <svg className={`w-5 h-5 ${critCount > 0 ? "text-red-500" : "text-slate-400"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth={2} strokeLinecap="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>,
    },
    {
      label: "CO₂ at Risk",
      value: `${(alerts?.reduce((a, s) => a + (s.savings_co2 ?? 0), 0) * mult).toFixed(1)} kg${tfLabel}`,
      accent: "bg-teal-50",
      icon: <svg className="w-5 h-5 text-teal-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth={2} strokeLinecap="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064" /></svg>,
    },
    {
      label: "Cost Exposure",
      value: `RM ${Math.round((alerts?.reduce((a, s) => a + (s.savings_usd ?? 0), 0) ?? 0) * costMult)}${tfLabel}`,
      accent: "bg-amber-50",
      icon: <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth={2} strokeLinecap="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="text-slate-900 text-xl font-bold">Security Overview</div>
            {/* URES methodology tooltip */}
            <div className="relative group">
              <button className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black flex items-center justify-center hover:bg-blue-200 transition-colors cursor-help">!</button>
              <div className="absolute left-0 top-7 w-[480px] bg-white border border-slate-200 rounded-xl shadow-2xl p-4 z-50 pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150">
                <div className="text-slate-800 font-bold text-xs mb-3">URES Scoring Methodology — How every point is calculated</div>
                <div className="space-y-3">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                    <div className="text-blue-700 text-[10px] font-bold uppercase mb-1">Core Formula</div>
                    <div className="font-mono text-blue-900 text-sm font-bold mb-1">URES = Security × 0.6 + Energy × 0.4</div>
                    <div className="text-blue-600 text-xs">Both scores start at 100. Each active finding deducts points. Security weighted 60% (direct business risk) · Energy 40% (cost + carbon).</div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-50 rounded-lg p-3 text-xs">
                      <div className="text-emerald-700 font-bold mb-1">ON DUTY</div>
                      <div className="text-slate-600">Security penalty <span className="font-bold text-slate-800">×0.8</span> — team online</div>
                      <div className="text-slate-600">Energy penalty <span className="font-bold text-slate-800">×0.5</span> — load justified</div>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 text-xs">
                      <div className="text-amber-700 font-bold mb-1">OFF DUTY</div>
                      <div className="text-slate-600">Security penalty <span className="font-bold text-red-600">×1.5</span> — no staff</div>
                      <div className="text-slate-600">Energy penalty <span className="font-bold text-red-600">×2.0</span> — no justification</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-[10px]">
                    {[
                      { label: "HEALTHY", range: "≥ 75", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
                      { label: "MODERATE", range: "50–74", cls: "bg-amber-100 text-amber-700 border-amber-200" },
                      { label: "HIGH RISK", range: "25–49", cls: "bg-orange-100 text-orange-700 border-orange-200" },
                      { label: "CRITICAL", range: "< 25", cls: "bg-red-100 text-red-700 border-red-200" },
                    ].map(r => (
                      <div key={r.label} className={`rounded-lg border p-2 text-center ${r.cls}`}>
                        <div className="font-bold">{r.label}</div>
                        <div className="font-mono opacity-80">{r.range}</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-slate-400 text-[10px]">Finding deductions: Security −5 to −20 pts · Energy −3 to −10 pts (before context multiplier applied)</div>
                </div>
              </div>
            </div>
          </div>
          <div className="text-slate-400 text-sm mt-0.5">Read-only monitoring dashboard · Actions require secure authorization</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
            {TIMEFRAME.map(t => (
              <button
                key={t.key}
                onClick={() => setTimeframe(t.key)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${timeframe === t.key
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {ures?.rating && (
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${RATING_COLOR[ures.rating] ?? ""}`}>
              {ures.rating}
            </span>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {kpis.map(k => <KpiCard key={k.label} {...k} />)}
      </div>

      {/* Main Content Row */}
      <div className="grid grid-cols-12 gap-5">
        {/* Gauge */}
        <div className="col-span-12 md:col-span-3">
          <UresGauge ures={ures} />
        </div>
        {/* Trend Chart */}
        <div className="col-span-12 md:col-span-9">
          <UresTrendChart history={history} />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-12 gap-5">
        {/* Alert Feed */}
        <div className="col-span-12 md:col-span-7">
          <AlertFeed
            alerts={alerts}
            onNavigateInvestigations={() => onNavigate("investigations")}
          />
        </div>
        {/* Savings */}
        <div className="col-span-12 md:col-span-5">
          <SavingsSummary savings={savings} ures={ures} />
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeWidth={2} strokeLinecap="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div>
          <div className="text-blue-800 text-sm font-semibold">Dashboard is read-only</div>
          <div className="text-blue-600 text-xs mt-0.5">
            To take action on alerts, navigate to <button onClick={() => onNavigate("investigations")} className="underline font-medium">Investigations</button> or{" "}
            <button onClick={() => onNavigate("server-control")} className="underline font-medium">Server Control Center</button>. Multi-factor authentication is required.
          </div>
        </div>
      </div>
    </div>
  )
}
