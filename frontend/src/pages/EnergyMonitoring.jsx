import { useState, useEffect } from "react"

const ENERGY_RULES = [
  { id: "S001", label: "Idle BIM GPU Nodes",       kwh: 9.94,  co2: 4.97,  multiplier: "×5.0", type: "gpu_idle",  color: "bg-red-100 text-red-700 border-red-200" },
  { id: "S005", label: "Duty-Hour Vuln Scan",      kwh: 4.18,  co2: 1.80,  multiplier: "×1.5", type: "cpu_spike", color: "bg-orange-100 text-orange-700 border-orange-200" },
  { id: "S006", label: "Off-Hours Egress Anomaly", kwh: 2.55,  co2: 1.10,  multiplier: "×1.0", type: "egress",    color: "bg-amber-100 text-amber-700 border-amber-200" },
  { id: "S002", label: "Bot Crawler Egress (S3)",  kwh: 1.86,  co2: 0.80,  multiplier: "×1.0", type: "egress",    color: "bg-amber-100 text-amber-700 border-amber-200" },
  { id: "S004", label: "Compliance Scan Overhead", kwh: 0.93,  co2: 0.40,  multiplier: "×1.2", type: "cpu_idle",  color: "bg-blue-100 text-blue-700 border-blue-200" },
  { id: "S003", label: "Excess IAM API Calls",     kwh: 0.70,  co2: 0.30,  multiplier: "×1.0", type: "api",       color: "bg-blue-100 text-blue-700 border-blue-200" },
]

const WASTE_SOURCES = [
  { label: "Idle Compute (GPU/CPU)",       pct: 52, color: "bg-red-400" },
  { label: "Unnecessary Egress",           pct: 25, color: "bg-amber-400" },
  { label: "Duty-Hour Workload Collision", pct: 14, color: "bg-orange-400" },
  { label: "Compliance Overhead",          pct: 9,  color: "bg-blue-400" },
]

const TIMEFRAME = [
  { key: "day",   label: "Per Day",   multiplier: 1 },
  { key: "month", label: "Per Month", multiplier: 30 },
  { key: "year",  label: "Per Year",  multiplier: 365 },
]

export default function EnergyMonitoring({ ures, alerts }) {
  const [tick, setTick] = useState(0)
  const [lastUpdated, setLastUpdated] = useState(new Date())
  const [timeframe, setTimeframe] = useState("day")

  // 5-second refresh pulse
  useEffect(() => {
    const t = setInterval(() => {
      setTick(n => n + 1)
      setLastUpdated(new Date())
    }, 5000)
    return () => clearInterval(t)
  }, [])

  // Derive active scenario IDs from live alerts
  const activeIds = new Set(alerts?.map(a => a.id) ?? ENERGY_RULES.map(r => r.id))

  // Rules filtered to only active (non-remediated) scenarios
  const activeRules = ENERGY_RULES.filter(r => activeIds.has(r.id))

  const tf = TIMEFRAME.find(t => t.key === timeframe) ?? TIMEFRAME[0]
  const mult = tf.multiplier

  const totalCo2Active = activeRules.reduce((a, r) => a + r.co2, 0)
  const totalKwhActive = activeRules.reduce((a, r) => a + r.kwh, 0)
  const totalCo2All    = ENERGY_RULES.reduce((a, r) => a + r.co2, 0)

  const savedCo2 = Math.max(0, totalCo2All - totalCo2Active)
  const savedPct = totalCo2All > 0 ? Math.round((savedCo2 / totalCo2All) * 100) : 0

  const fmt = (val, decimals = 2) => (val * mult).toFixed(decimals)
  const tfLabel = timeframe === "day" ? "/day" : timeframe === "month" ? "/mo" : "/yr"

  const timeStr = lastUpdated.toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-slate-900 text-xl font-bold">Energy Monitoring</div>
          <div className="text-slate-400 text-sm mt-0.5">Infrastructure energy waste analysis · Carbon impact tracking · IEA 2023 methodology</div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
            {TIMEFRAME.map(t => (
              <button
                key={t.key}
                onClick={() => setTimeframe(t.key)}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  timeframe === t.key
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live · {timeStr}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Energy Score",
            value: ures?.energy_score != null ? Math.round(ures.energy_score) : "--",
            accent: "bg-blue-50 border-blue-100 text-blue-700",
          },
          {
            label: `Active CO₂${tfLabel}`,
            value: `${fmt(totalCo2Active)} kg`,
            accent: "bg-red-50 border-red-100 text-red-700",
          },
          {
            label: `Wasted Power${tfLabel}`,
            value: `${fmt(totalKwhActive)} kWh`,
            accent: "bg-amber-50 border-amber-100 text-amber-700",
          },
          {
            label: `CO₂ Saved${tfLabel}`,
            value: savedPct > 0 ? `${fmt(savedCo2)} kg` : "0 kg",
            accent: savedPct > 0 ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-slate-50 border-slate-200 text-slate-600",
          },
        ].map(k => (
          <div key={k.label} className={`rounded-xl border p-4 shadow-sm ${k.accent}`}>
            <div className="text-2xl font-black leading-none">{k.value}</div>
            <div className="text-xs font-semibold mt-1">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Progress toward zero waste */}
      {savedPct > 0 && (
        <div className="bg-white rounded-xl border border-emerald-200 shadow-sm p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-slate-700 font-semibold text-sm">Carbon Reduction Progress</div>
            <span className="text-emerald-700 font-bold text-sm">{savedPct}% eliminated</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-700"
              style={{ width: `${savedPct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-slate-400 mt-1.5">
            <span>{fmt(savedCo2)} kgCO₂{tfLabel} saved</span>
            <span>{fmt(totalCo2Active)} kgCO₂{tfLabel} remaining</span>
          </div>
        </div>
      )}

      {/* Energy Waste by Source */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Breakdown table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="text-slate-700 font-semibold text-sm">Carbon Impact by Incident</div>
            <span className="text-xs text-slate-400">{activeRules.length} active</span>
          </div>
          <div className="divide-y divide-slate-50">
            {ENERGY_RULES.map(r => {
              const isActive = activeIds.has(r.id)
              const barPct = totalCo2All > 0 ? (r.co2 / totalCo2All) * 100 : 0
              return (
                <div key={r.id} className={`px-5 py-3 ${isActive ? "" : "opacity-40"}`}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400 text-xs font-mono">{r.id}</span>
                      <span className={`text-slate-700 text-sm font-medium ${!isActive ? "line-through" : ""}`}>{r.label}</span>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <span className={`text-sm font-bold ${isActive ? "text-slate-800" : "text-slate-400"}`}>{(r.co2 * mult).toFixed(2)} kg</span>
                      <span className="text-slate-400 text-xs">{tfLabel}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${isActive ? "bg-blue-500" : "bg-slate-300"}`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded border ${r.color}`}>cm {r.multiplier}</span>
                    {!isActive && <span className="text-[10px] text-emerald-600 font-semibold">✓ fixed</span>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Waste category breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="text-slate-700 font-semibold text-sm mb-4">Waste by Category</div>
          <div className="space-y-4">
            {[
              {
                label: "Idle Compute (GPU/CPU)", pct: 52, color: "bg-red-400",
                scenarios: "S001, S004",
                detect: "CPU utilisation < 10% sustained > 4 hours while instance is running at near-full power draw",
                example: "BIM GPU nodes 01/02 at 1–2% CPU, consuming 412W and 408W overnight with no active render jobs (S001). Compliance scan process occupying CPU on RDS with no business traffic (S004).",
              },
              {
                label: "Unnecessary Egress", pct: 25, color: "bg-amber-400",
                scenarios: "S002, S006",
                detect: "Outbound data transfer > 3σ from 30-day baseline during 18:00–06:00, OR traffic originating from unauthenticated / bot user-agents",
                example: "S3 bucket set to public — bots scraping structural-floor-B2.ifc (8.2 GB) and MEP files (1.1 GB) with no authorised requestor (S002). 2.55 kWh wasted on transferring data that should never have been public (S006).",
              },
              {
                label: "Duty-Hour Workload Collision", pct: 14, color: "bg-orange-400",
                scenarios: "S005",
                detect: "CPU-intensive batch or scan process scheduled during 09:00–17:00 while primary workload CPU simultaneously exceeds 80%",
                example: "Nessus vulnerability scanner cron set to 09:00 — collides with BIM rendering workload. Both compete for CPU on the same host, degrading render times and inflating energy draw by ×1.5 during duty hours.",
              },
              {
                label: "Compliance Overhead", pct: 9, color: "bg-blue-400",
                scenarios: "S003, S004",
                detect: "Compute / API calls generated by compliance tooling rather than business logic — triggered and repeated because an underlying resource remains non-compliant",
                example: "AWS Config re-scans unencrypted RDS every 5 min = 288 wasted scan cycles/day (S004). IAM audit tool calls iam:GetRolePolicy 50× per check cycle because the role has 50 attached policies instead of the minimum required (S003).",
              },
            ].map(w => (
              <div key={w.label}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${w.color}`} />
                    <span className="text-slate-700 font-semibold">{w.label}</span>
                    {/* Info tooltip */}
                    <div className="relative group">
                      <button className="w-4 h-4 rounded-full bg-slate-200 text-slate-500 text-[9px] font-black flex items-center justify-center hover:bg-blue-100 hover:text-blue-700 transition-colors cursor-help">!</button>
                      <div className="absolute left-5 top-0 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl p-3 z-50 pointer-events-none opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-150 text-xs">
                        <div className="font-bold text-slate-800 mb-2">{w.label} <span className="text-slate-400 font-mono font-normal text-[10px]">({w.scenarios})</span></div>
                        <div className="space-y-1.5">
                          <div><span className="text-slate-400 font-semibold">Detected by: </span><span className="text-slate-700">{w.detect}</span></div>
                          <div className="border-t border-slate-100 pt-1.5"><span className="text-slate-400 font-semibold">Real example: </span><span className="text-slate-600">{w.example}</span></div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="font-bold text-slate-700">{w.pct}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${w.color}`} style={{ width: `${w.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="text-slate-500 text-xs font-semibold tracking-wide mb-3 uppercase">Duty-Status Context Multipliers</div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { mode: "ON DUTY",  em: "×0.5", sm: "×0.8", cls: "bg-emerald-50 border-emerald-200" },
                { mode: "OFF DUTY", em: "×2.0", sm: "×1.5", cls: "bg-amber-50 border-amber-200" },
              ].map(m => (
                <div key={m.mode} className={`rounded-lg border p-3 text-xs ${m.cls}`}>
                  <div className="font-bold text-slate-700 mb-1">{m.mode}</div>
                  <div className="text-slate-500">Energy: <span className="font-semibold text-slate-700">{m.em}</span></div>
                  <div className="text-slate-500">Security: <span className="font-semibold text-slate-700">{m.sm}</span></div>
                </div>
              ))}
            </div>
          </div>

          {/* Grid emission factor */}
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Grid Emission Factor</span>
              <span className="font-bold text-slate-700">0.431 kgCO₂e/kWh</span>
            </div>
            <div className="text-slate-400 text-xs mt-0.5">SG EMA 2023 · Uptime Institute PUE 1.2</div>
          </div>
        </div>
      </div>

      {/* Methodology note */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 leading-relaxed">
        <span className="font-semibold text-slate-700">Carbon Methodology: </span>
        IEA World Energy Outlook 2023 · Singapore EMA grid emission factor 0.431 kgCO₂e/kWh ·
        Uptime Institute PUE 1.2 (data centre overhead) · Carbon multiplier applied per incident type to reflect GPU vs CPU vs network emission ratios.
        <span className="ml-2 text-slate-400">Auto-refreshes every 5s · Last updated: {timeStr}</span>
      </div>
    </div>
  )
}
