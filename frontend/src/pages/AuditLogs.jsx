import { useState, useMemo } from "react"

const ACTION_META = {
  LOGIN_SUCCESS:          { label: "Login",              badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  MFA_VERIFIED:           { label: "MFA",                badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  SECURITY_ALERT:         { label: "Security Alert",     badge: "bg-red-100 text-red-700 border-red-200" },
  INVESTIGATION_OPENED:   { label: "Investigation",      badge: "bg-amber-100 text-amber-700 border-amber-200" },
  INVESTIGATION_RESOLVED: { label: "Resolved",           badge: "bg-blue-100 text-blue-700 border-blue-200" },
  SERVER_SHUTDOWN:        { label: "Shutdown",           badge: "bg-orange-100 text-orange-700 border-orange-200" },
  SERVER_RESTART:         { label: "Restart",            badge: "bg-blue-100 text-blue-700 border-blue-200" },
  REMEDIATION:            { label: "Remediation",        badge: "bg-teal-100 text-teal-700 border-teal-200" },
  ENERGY_RECOMMENDATION:  { label: "Energy",             badge: "bg-amber-100 text-amber-700 border-amber-200" },
  CARBON_OPTIMIZATION:    { label: "Carbon",             badge: "bg-green-100 text-green-700 border-green-200" },
  SYSTEM_START:           { label: "System",             badge: "bg-slate-100 text-slate-600 border-slate-200" },
}

const STATUS_STYLE = {
  SUCCESS: "text-emerald-700 bg-emerald-50 border-emerald-200",
  WARNING: "text-amber-700 bg-amber-50 border-amber-200",
  INFO:    "text-blue-700 bg-blue-50 border-blue-200",
  ERROR:   "text-red-700 bg-red-50 border-red-200",
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  } catch {
    return iso
  }
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-SG", { month: "short", day: "numeric" })
  } catch {
    return ""
  }
}

const PAGE_SIZE = 15

export default function AuditLogs({ logs = [] }) {
  const [search, setSearch]   = useState("")
  const [filter, setFilter]   = useState("ALL")
  const [currentPage, setCurrentPage] = useState(1)

  const actionTypes = useMemo(() => {
    const types = new Set(logs.map(l => l.actionType))
    return ["ALL", ...Array.from(types)]
  }, [logs])

  const filtered = useMemo(() => {
    return logs.filter(l => {
      const matchesFilter = filter === "ALL" || l.actionType === filter
      const matchesSearch = !search ||
        l.description?.toLowerCase().includes(search.toLowerCase()) ||
        l.userId?.toLowerCase().includes(search.toLowerCase()) ||
        l.actionType?.toLowerCase().includes(search.toLowerCase())
      return matchesFilter && matchesSearch
    })
  }, [logs, search, filter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const counts = useMemo(() => ({
    total:    logs.length,
    security: logs.filter(l => l.actionType === "SECURITY_ALERT").length,
    auth:     logs.filter(l => ["LOGIN_SUCCESS", "MFA_VERIFIED"].includes(l.actionType)).length,
    actions:  logs.filter(l => ["REMEDIATION", "SERVER_SHUTDOWN", "SERVER_RESTART", "INVESTIGATION_RESOLVED"].includes(l.actionType)).length,
  }), [logs])

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-slate-900 text-xl font-bold">Audit Logs</div>
        <div className="text-slate-400 text-sm mt-0.5">Real-time activity log · All system events · Immutable record</div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Events",      value: counts.total,    sub: "this session",         accent: "bg-blue-50 border-blue-100 text-blue-700" },
          { label: "Security Alerts",   value: counts.security, sub: "require review",        accent: "bg-red-50 border-red-100 text-red-700" },
          { label: "Auth Events",       value: counts.auth,     sub: "login + MFA verified",  accent: "bg-emerald-50 border-emerald-100 text-emerald-700" },
          { label: "Actions Taken",     value: counts.actions,  sub: "remediations + server", accent: "bg-amber-50 border-amber-100 text-amber-700" },
        ].map(k => (
          <div key={k.label} className={`rounded-xl border p-4 shadow-sm ${k.accent}`}>
            <div className="text-2xl font-black leading-none">{k.value}</div>
            <div className="text-xs font-semibold mt-1">{k.label}</div>
            <div className="text-xs opacity-70 mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Zero-Write Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
          <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeWidth={2} strokeLinecap="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div>
          <div className="text-blue-800 font-semibold text-sm">Zero-Write Architecture Verified</div>
          <div className="text-blue-600 text-xs mt-0.5">
            ConstructGuard IAM Role: arn:aws:iam::971234567890:role/ConstructGuard-ReadOnly · Permissions: SecurityAudit + ViewOnlyAccess ·
            ExternalId protection: cg-a3f9e2b1-hilti-sg · Write access: NONE
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" strokeWidth={2} />
            <path strokeWidth={2} strokeLinecap="round" d="M21 21l-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search logs..."
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1) }}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={filter}
          onChange={e => { setFilter(e.target.value); setCurrentPage(1) }}
          className="text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 bg-white"
        >
          {actionTypes.map(t => (
            <option key={t} value={t}>{t === "ALL" ? "All Types" : (ACTION_META[t]?.label ?? t)}</option>
          ))}
        </select>
        <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Live · updates in real time
        </div>
        <button
          onClick={() => window.print()}
          className="text-xs bg-white hover:bg-slate-50 text-slate-700 px-3 py-2 rounded-lg border border-slate-200 font-medium transition-colors shrink-0"
        >
          Print Report
        </button>
      </div>

      {/* Log Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="text-slate-700 font-semibold text-sm">System Event Log</div>
          <div className="text-slate-400 text-xs">{filtered.length} of {logs.length} events</div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-slate-50 flex items-center justify-center">
              <svg className="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6M9 8h6M9 16h4M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z" />
              </svg>
            </div>
            <span className="text-slate-400 text-sm">No matching log entries</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  {["Timestamp", "User ID", "Action Type", "Status", "Description"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 tracking-wide uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((l, i) => {
                  const meta = ACTION_META[l.actionType] ?? { label: l.actionType, badge: "bg-slate-100 text-slate-600 border-slate-200" }
                  const statusCls = STATUS_STYLE[l.status] ?? STATUS_STYLE.INFO
                  return (
                    <tr key={l.id ?? i} className="border-b border-slate-50 hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-slate-600 text-xs font-mono">{formatTime(l.timestamp)}</div>
                        <div className="text-slate-400 text-[10px]">{formatDate(l.timestamp)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                          l.userId === "System"
                            ? "bg-slate-100 text-slate-600 border-slate-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                          {l.userId}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.badge}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusCls}`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs max-w-xs truncate" title={l.description}>
                        {l.description}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Page {currentPage} of {totalPages} · {filtered.length} events
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                ← Prev
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
