import { useState } from "react"
import RecommendationPanel from "../components/RecommendationPanel"

const FILTERS = [
  { key: "manual",   active: "bg-red-600 text-white border-red-600",       inactive: "bg-red-50 text-red-700 border-red-200 hover:bg-red-100",       zero: "bg-slate-50 text-slate-300 border-slate-200 cursor-default" },
  { key: "approval", active: "bg-amber-500 text-white border-amber-500",    inactive: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100", zero: "bg-slate-50 text-slate-300 border-slate-200 cursor-default" },
  { key: "auto",     active: "bg-emerald-600 text-white border-emerald-600", inactive: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100", zero: "bg-slate-50 text-slate-300 border-slate-200 cursor-default" },
]

const SORT_OPTIONS = [
  { key: "severity", label: "Severity" },
  { key: "date",     label: "Date" },
  { key: "savings",  label: "Savings" },
]

export default function Investigations({ recs, onRefresh, addLog }) {
  const [activeFilter, setActiveFilter] = useState(null)
  const [searchQuery, setSearchQuery]   = useState("")
  const [sortOrder, setSortOrder]       = useState("severity")

  const criticalAuto    = (recs?.auto_execute    ?? []).filter(s => s.severity === "CRITICAL").length
  const criticalPending = (recs?.pending_approval ?? []).filter(s => s.severity === "CRITICAL").length
  const manualCount     = (recs?.never_auto?.length ?? 0) + criticalAuto + criticalPending
  const pendingCount    = (recs?.pending_approval  ?? []).filter(s => s.severity !== "CRITICAL").length
  const autoCount       = (recs?.auto_execute      ?? []).filter(s => s.severity !== "CRITICAL").length

  const counts = { manual: manualCount, approval: pendingCount, auto: autoCount }

  const toggle = (key) => {
    if (counts[key] === 0) return
    setActiveFilter(prev => prev === key ? null : key)
  }

  return (
    <div className="p-6 space-y-5">
      <div>
        <div className="text-slate-900 text-xl font-bold">Investigations</div>
        <div className="text-slate-400 text-sm mt-0.5">
          Review and respond to security incidents · Multi-factor authentication required for critical actions
        </div>

        {/* Filter badges */}
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => toggle(f.key)}
              className={`text-xs px-2.5 py-0.5 rounded-full border font-semibold transition-colors capitalize ${
                counts[f.key] === 0
                  ? f.zero
                  : activeFilter === f.key
                    ? f.active
                    : f.inactive
              }`}
            >
              {counts[f.key]} {f.key}
            </button>
          ))}
        </div>

        {/* Search + Sort row */}
        <div className="flex items-center gap-2 mt-3">
          <div className="flex-1 relative">
            <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by title or ID..."
              className="w-full text-xs border border-slate-200 rounded-lg pl-7 pr-3 py-1.5 text-slate-700 placeholder-slate-400 focus:outline-none focus:border-slate-400 bg-white"
            />
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {SORT_OPTIONS.map(s => (
              <button
                key={s.key}
                onClick={() => setSortOrder(s.key)}
                className={`text-[11px] px-2.5 py-1.5 rounded-lg border font-medium transition-colors ${
                  sortOrder === s.key
                    ? "bg-slate-700 text-white border-slate-700"
                    : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <RecommendationPanel
          recs={recs}
          onRefresh={onRefresh}
          addLog={addLog}
          filter={activeFilter}
          searchQuery={searchQuery}
          sortOrder={sortOrder}
        />
      </div>
    </div>
  )
}
