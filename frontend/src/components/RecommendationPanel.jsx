import { useState, useEffect } from "react"
import { remediate, resolveOncall, getForensicData, executeConfirmed, legitimateConfirmed } from "../api"

const SEV_ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
const DLP_LABEL = { PEAK: "06:00–18:00", OFFPEAK: "18:00–22:00", DEEP_OFFPEAK: "22:00–06:00" }

function SeverityBadge({ severity }) {
  const styles = {
    CRITICAL: "bg-red-100 text-red-700 border-red-200",
    HIGH:     "bg-orange-100 text-orange-700 border-orange-200",
    MEDIUM:   "bg-amber-100 text-amber-700 border-amber-200",
    LOW:      "bg-blue-100 text-blue-700 border-blue-200",
  }
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${styles[severity] ?? "bg-slate-100 text-slate-600 border-slate-200"}`}>
      {severity}
    </span>
  )
}

function CalcFormula({ sc }) {
  const calc = sc.energy_findings?.[0]?.calculation
  if (!calc) return null
  return (
    <div className="mt-2.5 bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-xs text-blue-800 leading-relaxed">
      <span className="text-blue-500 font-semibold">CO₂ formula: </span>{calc}
    </div>
  )
}

function SavingsPills({ sc }) {
  return (
    <div className="flex items-center gap-2 mt-2">
      <span className="text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-100 rounded-full px-2.5 py-0.5">
        RM {sc.savings_usd}/mo
      </span>
      <span className="text-xs text-teal-700 font-medium bg-teal-50 border border-teal-100 rounded-full px-2.5 py-0.5">
        {sc.savings_co2} kgCO₂/day
      </span>
    </div>
  )
}

function DLPBlock({ dlp }) {
  if (!dlp) return null
  const over = ((dlp.actual_gb - dlp.threshold_gb) / dlp.threshold_gb * 100).toFixed(0)
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-3">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span className="text-red-700 text-xs font-bold tracking-wide uppercase">Context-Aware DLP — Threshold Breach</span>
        </div>
        <span className="bg-red-600 text-white px-2 py-0.5 rounded-full text-[10px] font-bold">BREACHED</span>
      </div>
      <div className="bg-white border border-red-100 rounded-lg p-2.5 mb-3 text-xs text-red-800 font-mono leading-relaxed">
        <span className="text-red-500 font-medium">rule: </span>{dlp.condition}
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs mb-3">
        <span className="text-slate-500">Context</span>
        <span className="text-red-600 font-bold">{dlp.context}</span>
        <span className="text-slate-500">Triggered at</span>
        <span className="text-slate-700 font-medium">{dlp.triggered_at}</span>
        <span className="text-slate-500">Allowed limit</span>
        <span className="text-emerald-600 font-semibold">{dlp.threshold_gb} GB</span>
        <span className="text-slate-500">Actual egress</span>
        <span className="text-red-600 font-bold">{dlp.actual_gb} GB <span className="text-red-500 font-normal">(+{over}% over limit)</span></span>
      </div>
    </div>
  )
}

// ── Single Confirm Approval Modal ──────────────────────────────────
function ConfirmApprovalModal({ sc, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200">
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <div className="text-slate-900 font-bold text-sm">Confirm Approval</div>
              <div className="text-slate-500 text-xs">{sc.id} · {sc.severity}</div>
            </div>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="text-slate-700 text-sm font-medium">{sc.title}</div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 leading-relaxed">
            {sc.recommendation}
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onCancel}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={() => onConfirm(sc.id)}
              className="flex-1 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold transition-colors">
              Approve
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Bulk Confirm Modal ─────────────────────────────────────────────
function BulkConfirmModal({ scenarios, label, accentClass, onConfirm, onCancel }) {
  const count        = scenarios.length
  const totalSavings = scenarios.reduce((sum, s) => sum + (s.savings_usd ?? 0), 0)
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200">
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <div className="text-slate-900 font-bold text-sm">
                Bulk {label} — {count} incident{count !== 1 ? "s" : ""}
              </div>
              <div className="text-slate-500 text-xs">All selected items will be processed</div>
            </div>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="space-y-1.5 max-h-44 overflow-y-auto">
            {scenarios.map(sc => (
              <div key={sc.id} className="flex items-center gap-2 bg-slate-50 border border-slate-100 rounded-lg px-3 py-2">
                <span className="font-mono text-slate-400 text-[10px] shrink-0">{sc.id}</span>
                <span className="text-slate-700 text-xs font-medium truncate flex-1">{sc.title}</span>
                <SeverityBadge severity={sc.severity} />
              </div>
            ))}
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 text-xs text-emerald-700 font-medium">
            Combined savings: RM {totalSavings}/mo
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onCancel}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={onConfirm}
              className={`flex-1 px-4 py-2.5 rounded-lg text-white text-sm font-semibold transition-colors ${accentClass}`}>
              {label} {count}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Confirm Legitimate Modal ───────────────────────────────────────
function ConfirmLegitimateModal({ sc, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200">
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="text-slate-900 font-bold text-sm">Confirm Legitimate</div>
              <div className="text-slate-500 text-xs">{sc.id} · {sc.severity}</div>
            </div>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="text-slate-700 text-sm font-medium">{sc.title}</div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800 leading-relaxed">
            You are confirming this activity is legitimate and poses no security threat. The incident will be closed with no further action.
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 font-medium">
            An email notification will be sent to record this decision.
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onCancel}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={onConfirm}
              className="flex-1 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors">
              Confirm Legitimate
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Confirm Execute Modal ──────────────────────────────────────────
function ConfirmExecuteModal({ sc, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200">
        <div className="px-6 pt-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <div className="text-slate-900 font-bold text-sm">Confirm Execute</div>
              <div className="text-slate-500 text-xs">{sc.id} · {sc.severity}</div>
            </div>
          </div>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="text-slate-700 text-sm font-medium">{sc.title}</div>
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800 leading-relaxed">
            {sc.recommendation}
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 font-medium">
            An email notification will be sent to record this action.
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onCancel}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button onClick={onConfirm}
              className="flex-1 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors">
              Confirm Execute
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── JIT Access Panel ───────────────────────────────────────────────
function JITPanel({ onClose }) {
  const [seconds, setSeconds] = useState(3600)
  useEffect(() => {
    const t = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [])
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0')
  const ss = String(seconds % 60).padStart(2, '0')
  const expireStr = new Date(Date.now() + seconds * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' MYT'

  return (
    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-3">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-emerald-200">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-emerald-700 font-bold text-xs tracking-wide uppercase">JIT Access Granted</span>
        </div>
        <span className="text-emerald-600 text-xs bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">Zero Standing Privilege</span>
      </div>
      <div className="bg-white border border-emerald-200 rounded-lg p-3 mb-3">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
          <span className="text-slate-500">Account</span>
          <span className="text-amber-700 font-semibold">ahmad.razif</span>
          <span className="text-slate-500">Granted scope</span>
          <span className="text-emerald-700 font-semibold">ReadOnly : S3 + CloudTrail</span>
          <span className="text-slate-500">Auto-revokes at</span>
          <span className="text-slate-700">{expireStr}</span>
          <span className="text-slate-500">Time remaining</span>
          <span className={`font-black text-lg leading-none ${seconds < 300 ? 'text-red-600' : 'text-emerald-600'}`}>{mm}:{ss}</span>
          <span className="text-slate-500">Write access</span>
          <span className="text-red-600 font-bold">NONE — enforced</span>
          <span className="text-slate-500">Audit trail</span>
          <span className="text-slate-600">CloudTrail + SIEM · real-time</span>
        </div>
      </div>
      <p className="text-slate-400 text-xs mb-3">No permanent permissions granted · Access auto-revokes at countdown zero</p>
      <button onClick={onClose}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors">
        Close — JIT Access Active
      </button>
    </div>
  )
}

// ── Forensic Panel ─────────────────────────────────────────────────
function ForensicPanel({ data, sc, onConfirm, loading }) {
  const [jitActive, setJitActive] = useState(false)
  if (!data) return null
  const { forensic_logs, session_summary, key_finding } = data
  const handleLegitimate = () => setJitActive(true)
  const handleJITClose   = () => onConfirm(sc.id, "MARK_LEGITIMATE")
  if (jitActive) return <JITPanel onClose={handleJITClose} />

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-3">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-amber-200">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-amber-700 font-bold text-xs tracking-wide uppercase">Forensic Investigation — Active</span>
        </div>
        <span className="text-slate-500 text-xs">CloudTrail export complete</span>
      </div>
      <div className="mb-3">
        <div className="text-slate-500 text-xs font-semibold tracking-wide mb-2 uppercase">API Calls — 02:17–02:19 MYT</div>
        <div className="bg-white border border-amber-100 rounded-lg overflow-hidden">
          {forensic_logs.map((log, i) => (
            <div key={i} className={`flex gap-3 px-3 py-2 text-xs border-b border-slate-50 last:border-0 ${log.suspicious ? 'bg-red-50' : ''}`}>
              <span className="text-slate-400 font-mono shrink-0">[{log.time}]</span>
              <span className={`w-44 shrink-0 font-medium ${log.suspicious ? 'text-red-700' : 'text-slate-600'}`}>{log.action}</span>
              <span className="text-slate-400 truncate">{log.resource}</span>
              <span className={`ml-auto shrink-0 ${log.suspicious ? 'text-red-600 font-semibold' : 'text-emerald-600'}`}>
                {log.suspicious ? '⚠ ' : '✓ '}{log.note}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 mb-3">
        {[
          { label: "Files",       value: session_summary.files_accessed,                         cls: "text-slate-800" },
          { label: "This session", value: `${session_summary.total_gb} GB`,                      cls: "text-red-600 font-bold" },
          { label: "30d baseline", value: `${session_summary.avg_session_mb} MB`,                cls: "text-emerald-600" },
          { label: "Deviation",   value: `+${session_summary.deviation_pct.toLocaleString()}%`, cls: "text-red-600 font-bold" },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-amber-100 rounded-lg p-2.5 text-center">
            <div className={`text-sm font-black ${stat.cls}`}>{stat.value}</div>
            <div className="text-slate-400 text-[10px] mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>
      <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-3">
        <div className="text-red-700 font-bold text-xs tracking-wide mb-1.5 uppercase">⚠ Key Finding</div>
        <div className="text-red-800 text-xs leading-relaxed">{key_finding}</div>
      </div>
      <button disabled={!!loading} onClick={handleLegitimate}
        className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors">
        Legitimate
      </button>
    </div>
  )
}

// ── MANUAL ACTION section — two-phase flow ────────────────────────
function ManualActionSection({ scenarios, onRefresh, addLog, showToast }) {
  const [investigated,    setInvestigated]    = useState(new Set())
  const [forensicData,    setForensicData]    = useState({})
  const [loadingMap,      setLoadingMap]      = useState({})
  const [confirmTarget,   setConfirmTarget]   = useState(null)
  const [legitimateTarget, setLegitimateTarget] = useState(null)

  const setLoading = (id, val) => setLoadingMap(l => ({ ...l, [id]: val }))

  const handleInvestigate = async (sc) => {
    setLoading(sc.id, "investigating")
    try {
      if (sc.action_type === "NEVER_AUTO") {
        const res = await getForensicData(sc.id)
        setForensicData(prev => ({ ...prev, [sc.id]: res.data.data }))
      }
      setInvestigated(prev => new Set([...prev, sc.id]))
    } catch (e) {
      showToast("Failed to load forensic data — try again")
    }
    setLoading(sc.id, null)
  }

  const handleLegitimateConfirm = async () => {
    if (!legitimateTarget) return
    setLoading(legitimateTarget.id, "legitimate")
    try {
      await legitimateConfirmed(legitimateTarget.id)
      addLog?.("LEGITIMATE_CONFIRMED", `${legitimateTarget.id} marked as legitimate by on-call engineer — email sent`, "SUCCESS", "HLT-SG-04821")
      showToast(`${legitimateTarget.id} marked as legitimate — email notification sent`)
      setLegitimateTarget(null)
      onRefresh()
    } catch (e) {
      showToast("Action failed — try again")
    }
    setLoading(legitimateTarget.id, null)
  }

  const handleExecute = async () => {
    if (!confirmTarget) return
    setLoading(confirmTarget.id, "executing")
    try {
      await executeConfirmed(confirmTarget.id)
      addLog?.("EXECUTE_CONFIRMED", `${confirmTarget.id} executed — email notification sent`, "SUCCESS", "HLT-SG-04821")
      showToast(`${confirmTarget.id} executed — email notification sent`)
      setConfirmTarget(null)
      onRefresh()
    } catch (e) {
      showToast("Execution failed — try again")
    }
    setLoading(confirmTarget.id, null)
  }

  return (
    <div>
      {legitimateTarget && (
        <ConfirmLegitimateModal
          sc={legitimateTarget}
          onConfirm={handleLegitimateConfirm}
          onCancel={() => setLegitimateTarget(null)}
        />
      )}
      {confirmTarget && (
        <ConfirmExecuteModal
          sc={confirmTarget}
          onConfirm={handleExecute}
          onCancel={() => setConfirmTarget(null)}
        />
      )}

      <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-slate-100">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        <span className="text-red-700 text-xs font-bold tracking-wide uppercase">Manual Action Required</span>
        <span className="text-slate-400 text-xs">— human judgment required</span>
        <span className="ml-auto text-[10px] bg-red-50 text-red-700 border border-red-200 px-2.5 py-0.5 rounded-full font-semibold">
          {scenarios.length} critical
        </span>
      </div>

      <div className="space-y-3">
        {scenarios.map(sc => {
          const ctx          = sc.oncall_context ?? {}
          const isInvestigated = investigated.has(sc.id)
          const forensic     = forensicData[sc.id]
          const loading      = loadingMap[sc.id]
          const isNeverAuto  = sc.action_type === "NEVER_AUTO"

          return (
            <div key={sc.id} className="bg-white border border-red-200 rounded-xl p-4 shadow-sm">
              {/* Card header */}
              <div className="flex items-center gap-2 mb-3">
                <span className="text-slate-400 text-xs font-mono">{sc.id}</span>
                <SeverityBadge severity={sc.severity} />
                <span className="text-slate-900 text-sm font-semibold">{sc.title}</span>
                {isInvestigated && (
                  <span className="ml-auto text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                    INVESTIGATED
                  </span>
                )}
              </div>

              {!isInvestigated ? (
                /* ── Phase 1: context + Legitimate / Investigate ── */
                <>
                  {isNeverAuto ? (
                    <>
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 mb-3">
                        <div className="text-slate-500 text-xs font-semibold tracking-wide mb-2.5 uppercase">On-Call Context — IP Reputation + Login History</div>
                        <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                          <span className="text-slate-500">Account</span>
                          <span className="text-amber-700 font-semibold">{ctx.account}</span>
                          <span className="text-slate-500">IP Address</span>
                          <span className="text-slate-800 font-mono">{ctx.ip}</span>
                          <span className="text-slate-500">Seen before</span>
                          <span className={ctx.ip_seen_before ? "text-emerald-700 font-semibold" : "text-red-700 font-semibold"}>
                            {ctx.ip_seen_before ? "Yes — known IP" : "No — first time"}
                          </span>
                          <span className="text-slate-500">Last login</span>
                          <span className="text-slate-700">{ctx.last_login}</span>
                          <span className="text-slate-500">Action</span>
                          <span className="text-slate-700">{ctx.action}</span>
                          <span className="text-slate-500">Risk hint</span>
                          <span className={`font-bold ${ctx.risk_hint === "LOW" ? "text-emerald-700" : "text-red-700"}`}>
                            {ctx.risk_hint}
                          </span>
                        </div>
                      </div>
                      <DLPBlock dlp={ctx.dlp_rule} />
                    </>
                  ) : (
                    <>
                      <div className="text-slate-500 text-xs mb-3 leading-relaxed">{sc.recommendation}</div>
                      <SavingsPills sc={sc} />
                      <CalcFormula sc={sc} />
                    </>
                  )}
                  <div className="flex gap-2 mt-3">
                    <button
                      disabled={!!loading}
                      onClick={() => setLegitimateTarget(sc)}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors"
                    >
                      {loading === "legitimate" ? "..." : "Legitimate"}
                    </button>
                    <button
                      disabled={!!loading}
                      onClick={() => handleInvestigate(sc)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors"
                    >
                      {loading === "investigating" ? "Investigating..." : "Investigate"}
                    </button>
                  </div>
                </>
              ) : (
                /* ── Phase 2: forensic evidence + Execute Now ── */
                <>
                  {forensic ? (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-3">
                      <div className="flex items-center justify-between mb-3 pb-2 border-b border-amber-200">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          <span className="text-amber-700 font-bold text-xs tracking-wide uppercase">Forensic Evidence — CloudTrail Export</span>
                        </div>
                        <span className="text-slate-500 text-xs">02:17–02:19 MYT</span>
                      </div>
                      <div className="bg-white border border-amber-100 rounded-lg overflow-hidden mb-3">
                        {forensic.forensic_logs.map((log, i) => (
                          <div key={i} className={`flex gap-3 px-3 py-2 text-xs border-b border-slate-50 last:border-0 ${log.suspicious ? 'bg-red-50' : ''}`}>
                            <span className="text-slate-400 font-mono shrink-0">[{log.time}]</span>
                            <span className={`w-44 shrink-0 font-medium ${log.suspicious ? 'text-red-700' : 'text-slate-600'}`}>{log.action}</span>
                            <span className="text-slate-400 truncate">{log.resource}</span>
                            <span className={`ml-auto shrink-0 ${log.suspicious ? 'text-red-600 font-semibold' : 'text-emerald-600'}`}>
                              {log.suspicious ? '⚠ ' : '✓ '}{log.note}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="grid grid-cols-4 gap-2 mb-3">
                        {[
                          { label: "Files",        value: forensic.session_summary.files_accessed,                              cls: "text-slate-800" },
                          { label: "This session", value: `${forensic.session_summary.total_gb} GB`,                           cls: "text-red-600 font-bold" },
                          { label: "30d baseline", value: `${forensic.session_summary.avg_session_mb} MB`,                     cls: "text-emerald-600" },
                          { label: "Deviation",    value: `+${forensic.session_summary.deviation_pct.toLocaleString()}%`,      cls: "text-red-600 font-bold" },
                        ].map(stat => (
                          <div key={stat.label} className="bg-white border border-amber-100 rounded-lg p-2.5 text-center">
                            <div className={`text-sm font-black ${stat.cls}`}>{stat.value}</div>
                            <div className="text-slate-400 text-[10px] mt-0.5">{stat.label}</div>
                          </div>
                        ))}
                      </div>
                      <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                        <div className="text-red-700 font-bold text-xs tracking-wide mb-1.5 uppercase">⚠ Key Finding</div>
                        <div className="text-red-800 text-xs leading-relaxed">{forensic.key_finding}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3 text-xs text-blue-700">
                      Investigation complete — no additional forensic data available for this incident type.
                    </div>
                  )}
                  <button
                    disabled={loading === "executing"}
                    onClick={() => setConfirmTarget(sc)}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors"
                  >
                    {loading === "executing" ? "Executing..." : "Execute Now"}
                  </button>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── PENDING_APPROVAL section with bulk ────────────────────────────
function ApprovalSection({ scenarios, onAction, selected, onToggle, onSelectAll, onBulkApprove }) {
  const [confirmTarget,   setConfirmTarget]   = useState(null)
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)

  const allSelected       = scenarios.length > 0 && scenarios.every(s => selected.has(s.id))
  const selectedInSection = scenarios.filter(s => selected.has(s.id))

  return (
    <div>
      {confirmTarget && (
        <ConfirmApprovalModal
          sc={confirmTarget}
          onConfirm={(id) => { onAction(id); setConfirmTarget(null) }}
          onCancel={() => setConfirmTarget(null)}
        />
      )}
      {showBulkConfirm && (
        <BulkConfirmModal
          scenarios={selectedInSection}
          label="Approve"
          accentClass="bg-amber-500 hover:bg-amber-600"
          onConfirm={() => { onBulkApprove(selectedInSection.map(s => s.id)); setShowBulkConfirm(false) }}
          onCancel={() => setShowBulkConfirm(false)}
        />
      )}

      <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-slate-100">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        <span className="text-amber-700 text-xs font-bold tracking-wide uppercase">Pending Approval</span>
        <span className="text-slate-400 text-xs">— requires sign-off · MTTR ~5 min</span>
        <span className="ml-auto text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full font-semibold">
          {scenarios.length} pending
        </span>
      </div>

      {scenarios.length > 1 && (
        <div className="flex items-center gap-2 mb-3">
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => onSelectAll(scenarios.map(s => s.id), !allSelected)}
              className="rounded border-slate-300"
            />
            Select all
          </label>
          {selectedInSection.length > 0 && (
            <button
              onClick={() => setShowBulkConfirm(true)}
              className="ml-auto text-xs bg-amber-500 hover:bg-amber-600 text-white px-3 py-1.5 rounded-lg font-semibold transition-colors"
            >
              Approve {selectedInSection.length} selected
            </button>
          )}
        </div>
      )}

      <div className="space-y-3">
        {scenarios.map(sc => (
          <div key={sc.id} className={`border rounded-xl p-4 shadow-sm hover:shadow-md transition-all ${
            selected.has(sc.id) ? "border-amber-400 bg-amber-50/40" : "bg-white border-slate-200 hover:border-amber-300"
          }`}>
            <div className="flex items-start gap-3">
              {scenarios.length > 1 && (
                <input
                  type="checkbox"
                  checked={selected.has(sc.id)}
                  onChange={() => onToggle(sc.id)}
                  className="mt-1 rounded border-slate-300 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-slate-400 text-xs font-mono">{sc.id}</span>
                  <SeverityBadge severity={sc.severity} />
                </div>
                <div className="text-slate-900 text-sm font-semibold leading-snug">{sc.title}</div>
                <div className="text-slate-500 text-xs mt-1 leading-relaxed">{sc.recommendation}</div>
                <SavingsPills sc={sc} />
                <CalcFormula sc={sc} />
              </div>
              <button
                onClick={() => setConfirmTarget(sc)}
                className="shrink-0 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap"
              >
                Approve
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── AUTO_EXECUTE section with bulk ────────────────────────────────
function AutoSection({ scenarios, onAction, selected, onToggle, onSelectAll, onBulkExecute }) {
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)

  const allSelected       = scenarios.length > 0 && scenarios.every(s => selected.has(s.id))
  const selectedInSection = scenarios.filter(s => selected.has(s.id))

  return (
    <div>
      {showBulkConfirm && (
        <BulkConfirmModal
          scenarios={selectedInSection}
          label="Execute"
          accentClass="bg-emerald-600 hover:bg-emerald-700"
          onConfirm={() => { onBulkExecute(selectedInSection.map(s => s.id)); setShowBulkConfirm(false) }}
          onCancel={() => setShowBulkConfirm(false)}
        />
      )}

      <div className="flex items-center gap-2 mb-3 pb-2.5 border-b border-slate-100">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        <span className="text-emerald-700 text-xs font-bold tracking-wide uppercase">Auto Execute</span>
        <span className="text-slate-400 text-xs">— zero-touch · MTTR &lt; 30s</span>
        <span className="ml-auto text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
          {scenarios.length} pending
        </span>
      </div>

      {scenarios.length > 1 && (
        <div className="flex items-center gap-2 mb-3">
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => onSelectAll(scenarios.map(s => s.id), !allSelected)}
              className="rounded border-slate-300"
            />
            Select all
          </label>
          {selectedInSection.length > 0 && (
            <button
              onClick={() => setShowBulkConfirm(true)}
              className="ml-auto text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg font-semibold transition-colors"
            >
              Execute {selectedInSection.length} selected
            </button>
          )}
        </div>
      )}

      <div className="space-y-3">
        {scenarios.map(sc => (
          <div key={sc.id} className={`border rounded-xl p-4 shadow-sm hover:shadow-md transition-all ${
            selected.has(sc.id) ? "border-emerald-400 bg-emerald-50/40" : "bg-white border-slate-200 hover:border-emerald-300"
          }`}>
            <div className="flex items-start gap-3">
              {scenarios.length > 1 && (
                <input
                  type="checkbox"
                  checked={selected.has(sc.id)}
                  onChange={() => onToggle(sc.id)}
                  className="mt-1 rounded border-slate-300 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-slate-400 text-xs font-mono">{sc.id}</span>
                  <SeverityBadge severity={sc.severity} />
                </div>
                <div className="text-slate-900 text-sm font-semibold leading-snug">{sc.title}</div>
                <div className="text-slate-500 text-xs mt-1 leading-relaxed">{sc.recommendation}</div>
                <SavingsPills sc={sc} />
                <CalcFormula sc={sc} />
              </div>
              <button
                onClick={() => onAction(sc.id)}
                className="shrink-0 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors shadow-sm whitespace-nowrap"
              >
                Execute
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Empty filter state ─────────────────────────────────────────────
function FilterEmptyState({ filter }) {
  const labels = { manual: "manual", approval: "approval", auto: "auto-execute" }
  return (
    <div className="py-12 flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
        <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <div className="text-emerald-700 font-semibold text-sm">Congratulations — no {labels[filter] ?? filter} incidents</div>
      <div className="text-slate-400 text-xs text-center max-w-xs">
        All {labels[filter] ?? filter} items are resolved. Select a different filter or clear it to view remaining incidents.
      </div>
    </div>
  )
}

// ── Main Export ────────────────────────────────────────────────────
export default function RecommendationPanel({ recs, onRefresh, addLog, filter, searchQuery = "", sortOrder = "severity" }) {
  const [toast,           setToast]           = useState(null)
  const [selectedAuto,    setSelectedAuto]    = useState(new Set())
  const [selectedPending, setSelectedPending] = useState(new Set())

  const allAuto    = recs?.auto_execute    ?? []
  const allPending = recs?.pending_approval ?? []
  const never      = recs?.never_auto       ?? []

  const criticalAuto    = allAuto.filter(s => s.severity === "CRITICAL")
  const criticalPending = allPending.filter(s => s.severity === "CRITICAL")
  const manualItems     = [...never, ...criticalAuto, ...criticalPending]
  const auto            = allAuto.filter(s => s.severity !== "CRITICAL")
  const pending         = allPending.filter(s => s.severity !== "CRITICAL")

  const total = allAuto.length + allPending.length + never.length

  // Search + sort pipeline
  const applySearch = (arr) => {
    if (!searchQuery.trim()) return arr
    const q = searchQuery.toLowerCase()
    return arr.filter(s => s.title?.toLowerCase().includes(q) || s.id?.toLowerCase().includes(q))
  }
  const applySort = (arr) => {
    const out = [...arr]
    if (sortOrder === "severity") out.sort((a, b) => (SEV_ORDER[a.severity] ?? 99) - (SEV_ORDER[b.severity] ?? 99))
    else if (sortOrder === "date")    out.sort((a, b) => new Date(b.detected_at ?? 0) - new Date(a.detected_at ?? 0))
    else if (sortOrder === "savings") out.sort((a, b) => (b.savings_usd ?? 0) - (a.savings_usd ?? 0))
    return out
  }
  const process = (arr) => applySort(applySearch(arr))

  const visibleManual  = process(manualItems)
  const visiblePending = process(pending)
  const visibleAuto    = process(auto)

  const showManual   = !filter || filter === "manual"
  const showApproval = !filter || filter === "approval"
  const showAuto     = !filter || filter === "auto"

  const hasVisibleItems =
    (showManual   && visibleManual.length > 0) ||
    (showApproval && visiblePending.length > 0) ||
    (showAuto     && visibleAuto.length > 0)

  // Bulk selection helpers
  const toggleAutoId    = (id) => setSelectedAuto(prev    => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const togglePendingId = (id) => setSelectedPending(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  const selectAllAuto    = (ids, on) => setSelectedAuto(on ? new Set(ids) : new Set())
  const selectAllPending = (ids, on) => setSelectedPending(on ? new Set(ids) : new Set())

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(null), 3000) }

  const handleRemediate = async (id) => {
    await remediate(id)
    setSelectedAuto(prev    => { const n = new Set(prev); n.delete(id); return n })
    setSelectedPending(prev => { const n = new Set(prev); n.delete(id); return n })
    addLog?.("REMEDIATION", `Remediation dispatched for ${id}`, "SUCCESS", "ConstructGuard")
    onRefresh()
  }

  const handleBulkAuto = async (ids) => {
    for (const id of ids) {
      await remediate(id)
      addLog?.("REMEDIATION", `Bulk auto-execute: ${id}`, "SUCCESS", "ConstructGuard")
    }
    setSelectedAuto(new Set())
    showToast(`${ids.length} incident${ids.length !== 1 ? "s" : ""} executed`)
    onRefresh()
  }

  const handleBulkApproval = async (ids) => {
    for (const id of ids) {
      await remediate(id)
      addLog?.("REMEDIATION", `Bulk approval: ${id}`, "SUCCESS", "HLT-SG-04821")
    }
    setSelectedPending(new Set())
    showToast(`${ids.length} incident${ids.length !== 1 ? "s" : ""} approved`)
    onRefresh()
  }

  const handleResolve = async (id, action) => {
    await resolveOncall(id, action)
    addLog?.("INVESTIGATION_RESOLVED", `${id} resolved: ${action}`, "SUCCESS", "HLT-SG-04821")
    onRefresh()
  }

  if (total === 0) return (
    <div className="p-10 flex flex-col items-center gap-3">
      <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
        <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <div className="text-emerald-700 font-semibold text-sm">All Recommendations Resolved</div>
      <div className="text-slate-400 text-xs text-center max-w-xs">
        System is operating at optimal security and energy efficiency
      </div>
    </div>
  )

  return (
    <div className="p-5 space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white text-xs px-4 py-3 rounded-xl shadow-2xl border border-slate-700">
          {toast}
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="text-slate-900 font-bold text-sm">Active Recommendations</div>
        <span className="text-xs bg-slate-100 text-slate-600 border border-slate-200 px-3 py-1 rounded-full font-medium">
          {total} pending
        </span>
      </div>

      {filter && !hasVisibleItems && <FilterEmptyState filter={filter} />}

      {showManual && visibleManual.length > 0 && (
        <ManualActionSection
          scenarios={visibleManual}
          onRefresh={onRefresh}
          addLog={addLog}
          showToast={showToast}
        />
      )}
      {showApproval && visiblePending.length > 0 && (
        <ApprovalSection
          scenarios={visiblePending}
          onAction={handleRemediate}
          selected={selectedPending}
          onToggle={togglePendingId}
          onSelectAll={selectAllPending}
          onBulkApprove={handleBulkApproval}
        />
      )}
      {showAuto && visibleAuto.length > 0 && (
        <AutoSection
          scenarios={visibleAuto}
          onAction={handleRemediate}
          selected={selectedAuto}
          onToggle={toggleAutoId}
          onSelectAll={selectAllAuto}
          onBulkExecute={handleBulkAuto}
        />
      )}
    </div>
  )
}
