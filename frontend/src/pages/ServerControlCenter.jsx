import { useState, useEffect } from "react"

const LS_KEY = "cg_server_states"

function loadServerStates() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function applyStoredStates(servers, stored) {
  if (!stored) return servers
  return servers.map(s => {
    const saved = stored[s.id]
    return saved ? { ...s, ...saved } : s
  })
}

const MOCK_SERVERS = [
  { id: "i-0a1b2c3d", name: "BIM GPU Node 01", type: "g4dn.2xlarge", zone: "ap-se-1a", cpu: 2,  powerW: 412, status: "IDLE",    uptime: "14h 23m", canShutdown: true,  canRestart: false },
  { id: "i-0b2c3d4e", name: "BIM GPU Node 02", type: "g4dn.2xlarge", zone: "ap-se-1a", cpu: 1,  powerW: 408, status: "IDLE",    uptime: "14h 21m", canShutdown: true,  canRestart: false },
  { id: "i-0c3d4e5f", name: "BIM GPU Node 03", type: "g4dn.2xlarge", zone: "ap-se-1b", cpu: 76, powerW: 385, status: "ACTIVE",  uptime: "14h 18m", canShutdown: false, canRestart: false },
  { id: "rds-prod-1", name: "Project Database", type: "db.r6g.large", zone: "ap-se-1a", cpu: 11, powerW: 82,  status: "ACTIVE",  uptime: "31d 4h",  canShutdown: false, canRestart: false },
  { id: "scanner-01", name: "Vuln Scanner 01",  type: "c5.2xlarge",   zone: "ap-se-1c", cpu: 89, powerW: 215, status: "RUNNING", uptime: "3h 41m",  canShutdown: false, canRestart: false },
  { id: "cicd-main",  name: "CI/CD Pipeline",   type: "t3.medium",    zone: "ap-se-1a", cpu: 34, powerW: 28,  status: "ACTIVE",  uptime: "7d 12h",  canShutdown: false, canRestart: false },
  { id: "backup-01",  name: "Backup Server",     type: "m5.large",     zone: "ap-se-1b", cpu: 0,  powerW: 95,  status: "IDLE",    uptime: "22h 5m",  canShutdown: true,  canRestart: false },
]

const STATUS_STYLE = {
  IDLE:      { badge: "bg-red-100 text-red-700 border-red-200",       dot: "bg-red-400" },
  ACTIVE:    { badge: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-400 animate-pulse" },
  RUNNING:   { badge: "bg-blue-100 text-blue-700 border-blue-200",    dot: "bg-blue-400 animate-pulse" },
  SCHEDULED: { badge: "bg-amber-100 text-amber-700 border-amber-200", dot: "bg-amber-400" },
  OFF:       { badge: "bg-slate-100 text-slate-500 border-slate-200", dot: "bg-slate-300" },
}

function CpuBar({ pct }) {
  const color = pct < 10 ? "bg-red-400" : pct < 40 ? "bg-amber-400" : "bg-emerald-400"
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-slate-500 w-8 text-right tabular-nums">{pct}%</span>
    </div>
  )
}

export default function ServerControlCenter({ addLog }) {
  const [servers, setServers] = useState(() => applyStoredStates(MOCK_SERVERS, loadServerStates()))
  const [actionLog, setActionLog] = useState([])
  const [confirmAction, setConfirmAction] = useState(null) // { server, type }

  useEffect(() => {
    const toStore = {}
    servers.forEach(s => { toStore[s.id] = { status: s.status, canShutdown: s.canShutdown, canRestart: s.canRestart } })
    localStorage.setItem(LS_KEY, JSON.stringify(toStore))
  }, [servers])

  const idleServers      = servers.filter(s => s.status === "IDLE")
  const scheduledServers = servers.filter(s => s.status === "SCHEDULED")
  const activeServers    = servers.filter(s => !["IDLE", "SCHEDULED"].includes(s.status))

  const totalPowerW     = servers.filter(s => s.status !== "SCHEDULED").reduce((a, s) => a + s.powerW, 0)
  const idlePowerW      = idleServers.reduce((a, s) => a + s.powerW, 0)
  const scheduledPowerW = scheduledServers.reduce((a, s) => a + s.powerW, 0)

  // Potential savings from REMAINING idle servers (decreases as you action more)
  const potentialSavingsUsd = Math.max(0, Math.round(idlePowerW * 0.001 * 24 * 30 * 0.12))
  const potentialSavingsCo2 = Math.max(0, parseFloat((idlePowerW * 0.001 * 24 * 1.2 * 0.431).toFixed(2)))

  // Realized savings from SCHEDULED/off servers (increases as you take action)
  const realizedSavingsUsd = Math.max(0, Math.round(scheduledPowerW * 0.001 * 24 * 30 * 0.12))
  const realizedSavingsCo2 = Math.max(0, parseFloat((scheduledPowerW * 0.001 * 24 * 1.2 * 0.431).toFixed(2)))

  const shutdown = (id) => {
    const s = servers.find(x => x.id === id)
    setServers(prev => prev.map(x =>
      x.id === id ? { ...x, status: "SCHEDULED", canShutdown: false, canRestart: true } : x
    ))
    setActionLog(prev => [{
      id, name: s?.name, time: new Date().toLocaleTimeString("en-GB"), action: "Shutdown scheduled",
      powerW: s?.powerW, type: "shutdown"
    }, ...prev])
    addLog?.(
      "SERVER_SHUTDOWN",
      `Shutdown scheduled for ${s?.name} (${id}) — ${s?.powerW}W eliminated · RM ${Math.round((s?.powerW ?? 0) * 0.001 * 24 * 30 * 0.12)}/mo saved`,
      "SUCCESS",
      "HLT-SG-04821"
    )
  }

  const restart = (id) => {
    const s = servers.find(x => x.id === id)
    setServers(prev => prev.map(x =>
      x.id === id ? { ...x, status: "IDLE", canShutdown: true, canRestart: false } : x
    ))
    setActionLog(prev => [{
      id, name: s?.name, time: new Date().toLocaleTimeString("en-GB"), action: "Server restarted",
      powerW: s?.powerW, type: "restart"
    }, ...prev])
    addLog?.(
      "SERVER_RESTART",
      `Server ${s?.name} (${id}) restarted — back online as IDLE`,
      "INFO",
      "HLT-SG-04821"
    )
  }

  const kpis = [
    {
      label: "Total Servers",
      value: servers.length,
      sub: "in ap-southeast-1",
      accent: "bg-blue-50 border-blue-100 text-blue-700",
    },
    {
      label: "Idle / Wasting Power",
      value: idleServers.length,
      sub: `${idlePowerW}W currently wasted`,
      accent: idleServers.length > 0 ? "bg-red-50 border-red-100 text-red-700" : "bg-emerald-50 border-emerald-100 text-emerald-700",
    },
    {
      label: "Active Power Draw",
      value: `${(totalPowerW / 1000).toFixed(1)} kW`,
      sub: "across all instances",
      accent: "bg-amber-50 border-amber-100 text-amber-700",
    },
    {
      label: "Savings Realized",
      value: `RM ${realizedSavingsUsd}/mo`,
      sub: realizedSavingsUsd > 0 ? `${realizedSavingsCo2} kgCO₂/day eliminated` : "Shut down idle servers to save",
      accent: realizedSavingsUsd > 0 ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-slate-50 border-slate-200 text-slate-500",
    },
  ]

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-slate-900 text-xl font-bold">Server Control Center</div>
        <div className="text-slate-400 text-sm mt-0.5">Manage idle instances · Reduce energy waste · Schedule shutdowns</div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(k => (
          <div key={k.label} className={`bg-white rounded-xl border p-4 shadow-sm ${k.accent}`}>
            <div className="text-2xl font-black text-inherit leading-none">{k.value}</div>
            <div className="text-xs font-semibold mt-1">{k.label}</div>
            <div className="text-xs opacity-70 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Realized Savings Banner */}
      {scheduledServers.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="text-emerald-700 font-semibold text-sm">
              Realized Savings: RM {realizedSavingsUsd}/mo · {realizedSavingsCo2} kgCO₂/day
            </div>
            <div className="text-emerald-600 text-xs mt-0.5">
              {scheduledServers.length} server{scheduledServers.length > 1 ? "s" : ""} scheduled for shutdown — {scheduledPowerW}W being eliminated
            </div>
          </div>
          <div className="text-emerald-600 text-xs bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-full font-medium">
            Action Captured
          </div>
        </div>
      )}

      {/* Idle Alert Banner */}
      {idleServers.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center shrink-0">
            <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeWidth={2} strokeLinecap="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="flex-1">
            <div className="text-red-700 font-semibold text-sm">
              {idleServers.length} idle server{idleServers.length > 1 ? "s" : ""} detected — {idlePowerW}W wasted
            </div>
            <div className="text-red-500 text-xs mt-0.5">
              Potential savings: RM {potentialSavingsUsd}/mo · {potentialSavingsCo2} kgCO₂/day if shut down
            </div>
          </div>
        </div>
      )}

      {/* Server Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="text-slate-700 font-semibold text-sm">Cloud Infrastructure Inventory</div>
          <div className="text-slate-400 text-xs">ap-southeast-1 · ConstructGuard Read-Only View</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50">
                {["Server", "Type", "Zone", "CPU", "Power", "Uptime", "Status", "Action"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 tracking-wide uppercase">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {servers.map(s => {
                const st = STATUS_STYLE[s.status] ?? STATUS_STYLE.ACTIVE
                return (
                  <tr key={s.id} className={`border-b border-slate-50 hover:bg-slate-50 transition-colors ${s.status === "IDLE" ? "bg-red-50/30" : s.status === "SCHEDULED" ? "bg-emerald-50/30" : ""}`}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{s.name}</div>
                      <div className="text-slate-400 text-xs font-mono">{s.id}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs font-mono">{s.type}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{s.zone}</td>
                    <td className="px-4 py-3 w-32"><CpuBar pct={s.cpu} /></td>
                    <td className="px-4 py-3">
                      <div className={`text-xs font-bold ${s.status === "IDLE" ? "text-red-600" : s.status === "SCHEDULED" ? "text-amber-600 line-through" : "text-slate-700"}`}>
                        {s.powerW}W
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{s.uptime}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full border ${st.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {s.canShutdown && (
                          <button
                            onClick={() => setConfirmAction({ server: s, type: "shutdown" })}
                            className="text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-3 py-1.5 rounded-lg font-medium transition-colors"
                          >
                            Shutdown
                          </button>
                        )}
                        {s.canRestart && (
                          <button
                            onClick={() => setConfirmAction({ server: s, type: "restart" })}
                            className="text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 px-3 py-1.5 rounded-lg font-medium transition-colors"
                          >
                            Restart
                          </button>
                        )}
                        {!s.canShutdown && !s.canRestart && (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Log */}
      {actionLog.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="text-slate-700 font-semibold text-sm mb-3">Action Log — This Session</div>
          <div className="space-y-2">
            {actionLog.map((l, i) => (
              <div key={i} className={`flex items-center gap-3 text-xs rounded-lg px-4 py-2.5 border ${l.type === "shutdown" ? "bg-emerald-50 border-emerald-100" : "bg-blue-50 border-blue-100"}`}>
                <span className="text-slate-400 font-mono shrink-0">{l.time}</span>
                <span className={`font-semibold ${l.type === "shutdown" ? "text-emerald-700" : "text-blue-700"}`}>{l.action}</span>
                <span className="text-slate-700">{l.name}</span>
                {l.powerW && <span className="text-slate-500">{l.powerW}W</span>}
                <span className="ml-auto text-slate-400 font-mono">{l.id}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="px-6 pt-6 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3 mb-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${confirmAction.type === "shutdown" ? "bg-red-100" : "bg-blue-100"}`}>
                  {confirmAction.type === "shutdown" ? (
                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  )}
                </div>
                <div>
                  <div className="text-slate-900 font-bold text-base">
                    {confirmAction.type === "shutdown" ? "Confirm Server Shutdown" : "Confirm Server Restart"}
                  </div>
                  <div className="text-slate-400 text-xs">
                    {confirmAction.type === "shutdown" ? "This action will terminate the instance" : "This will reboot the instance"}
                  </div>
                </div>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <div className={`border rounded-xl p-3 text-xs leading-relaxed ${confirmAction.type === "shutdown" ? "bg-red-50 border-red-200 text-red-700" : "bg-blue-50 border-blue-200 text-blue-700"}`}>
                {confirmAction.type === "shutdown" ? (
                  <>
                    <span className="font-bold">Warning:</span> Shutting down <span className="font-bold">{confirmAction.server.name}</span> ({confirmAction.server.type}) will stop all running processes on this instance. Ensure no active workloads depend on this server before proceeding.
                  </>
                ) : (
                  <>
                    Restarting <span className="font-bold">{confirmAction.server.name}</span> ({confirmAction.server.type}) will temporarily disrupt any active connections. Server will come back online as IDLE.
                  </>
                )}
              </div>
              
              {confirmAction.type === "shutdown" && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 rounded-lg p-3">
                    <div className="text-slate-400 mb-0.5">Power eliminated</div>
                    <div className="text-slate-800 font-bold">{confirmAction.server.powerW}W</div>
                  </div>
                  <div className="bg-emerald-50 rounded-lg p-3">
                    <div className="text-slate-400 mb-0.5">Monthly saving</div>
                    <div className="text-emerald-700 font-bold">RM {Math.round(confirmAction.server.powerW * 0.001 * 24 * 30 * 0.12)}/mo</div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => setConfirmAction(null)}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors"
                >
                  No, cancel
                </button>
                <button
                  onClick={() => {
                    if (confirmAction.type === "shutdown") shutdown(confirmAction.server.id)
                    else restart(confirmAction.server.id)
                    setConfirmAction(null)
                  }}
                  className={`flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition-colors ${confirmAction.type === "shutdown" ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}`}
                >
                  {confirmAction.type === "shutdown" ? "Yes, shut down" : "Yes, restart"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Energy Optimisation Recommendations */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="text-slate-700 font-semibold text-sm mb-4">Energy Optimisation Recommendations</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: "Schedule GPU Auto-Shutdown",
              desc: "Configure auto-shutdown at 18:00 (OFF DUTY) and auto-start at 06:00 (ON DUTY) for BIM GPU nodes.",
              saving: "RM 140/mo · 4.97 kgCO₂/day",
              priority: "HIGH",
              color: "border-red-200 bg-red-50/50",
              badge: "bg-red-100 text-red-700 border-red-200",
            },
            {
              title: "Reschedule Vuln Scanner",
              desc: "Move Nessus scan from 09:00 → 02:00 to avoid CPU collision with business workloads.",
              saving: "RM 31/mo · 1.8 kgCO₂/day",
              priority: "MEDIUM",
              color: "border-amber-200 bg-amber-50/50",
              badge: "bg-amber-100 text-amber-700 border-amber-200",
            },
            {
              title: "Backup Server Off-Hours Policy",
              desc: "Backup server at 0% CPU during ON DUTY hours. Apply instance stop policy when idle > 4h.",
              saving: "RM 22/mo · 0.6 kgCO₂/day",
              priority: "MEDIUM",
              color: "border-amber-200 bg-amber-50/50",
              badge: "bg-amber-100 text-amber-700 border-amber-200",
            },
          ].map(r => (
            <div key={r.title} className={`rounded-xl border p-4 ${r.color}`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${r.badge}`}>{r.priority}</span>
              </div>
              <div className="text-slate-800 font-semibold text-sm mb-1.5">{r.title}</div>
              <div className="text-slate-600 text-xs mb-3 leading-relaxed">{r.desc}</div>
              <div className="text-emerald-700 text-xs font-semibold bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-1.5">
                Estimated saving: {r.saving}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
