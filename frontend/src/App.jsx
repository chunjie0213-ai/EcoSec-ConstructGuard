import { useState, useEffect, useCallback, useRef } from "react"
import {
  getContext, getUres, getUresHistory,
  getAlerts, getRecommendations, getSavings,
  injectScenario, resetDemo, setMode,
} from "./api"

import Sidebar from "./components/Sidebar"
import AuthPortal from "./pages/AuthPortal"
import Dashboard from "./pages/Dashboard"
import SecurityMonitoring from "./pages/SecurityMonitoring"
import EnergyMonitoring from "./pages/EnergyMonitoring"
import Investigations from "./pages/Investigations"
import ServerControlCenter from "./pages/ServerControlCenter"
import AuditLogs from "./pages/AuditLogs"
import Settings from "./pages/Settings"
import ReportPage from "./pages/ReportPage"

const SECURE_PAGES = ["investigations", "server-control"]

export default function App() {
  const [page, setPage] = useState("dashboard")
  const [pendingPage, setPendingPage] = useState(null)
  const [showAuth, setShowAuth] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  const [context, setContext] = useState(null)
  const [ures, setUres] = useState(null)
  const [history, setHistory] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [recs, setRecs] = useState(null)
  const [savings, setSavings] = useState(null)
  const [injecting, setInjecting] = useState(null)

  const [auditLogs, setAuditLogs] = useState(() => [
    {
      id: 1,
      timestamp: new Date(Date.now() - 320000).toISOString(),
      userId: "System",
      actionType: "SYSTEM_START",
      status: "SUCCESS",
      description: "ConstructGuard monitoring service initialized — all sensors active",
    },
    {
      id: 2,
      timestamp: new Date(Date.now() - 300000).toISOString(),
      userId: "System",
      actionType: "SECURITY_ALERT",
      status: "WARNING",
      description: "Security monitoring active — ap-southeast-1 region under continuous watch",
    },
    {
      id: 3,
      timestamp: new Date(Date.now() - 280000).toISOString(),
      userId: "System",
      actionType: "ENERGY_RECOMMENDATION",
      status: "INFO",
      description: "Energy waste detected: 3 idle BIM GPU nodes consuming 1,220W off-hours",
    },
    {
      id: 4,
      timestamp: new Date(Date.now() - 260000).toISOString(),
      userId: "System",
      actionType: "CARBON_OPTIMIZATION",
      status: "INFO",
      description: "Carbon impact assessment: 9.37 kgCO₂/day at risk across 6 active scenarios",
    },
  ])

  const addLog = useCallback((actionType, description, status = "SUCCESS", userId = "System") => {
    setAuditLogs(prev => [{
      id: Date.now() + Math.random(),
      timestamp: new Date().toISOString(),
      userId,
      actionType,
      status,
      description,
    }, ...prev].slice(0, 500))
  }, [])

  const prevAlertIdsRef = useRef(new Set())

  const fetchAll = useCallback(async () => {
    try {
      const [ctx, u, h, al, r, s] = await Promise.all([
        getContext(), getUres(), getUresHistory(),
        getAlerts(), getRecommendations(), getSavings(),
      ])
      setContext(ctx.data)
      setUres(u.data)
      setHistory(h.data)
      setAlerts(al.data)
      setRecs(r.data)
      setSavings(s.data)

      // Log newly appeared alerts
      const currentIds = new Set(al.data.map(a => a.id))
      al.data.forEach(alert => {
        if (!prevAlertIdsRef.current.has(alert.id)) {
          addLog(
            "SECURITY_ALERT",
            `New alert detected: ${alert.title} [${alert.severity}] — ${alert.recommendation?.slice(0, 80)}`,
            "WARNING",
            "System"
          )
        }
      })
      prevAlertIdsRef.current = currentIds
    } catch (e) {
      console.error("Fetch error:", e)
    }
  }, [addLog])

  useEffect(() => {
    fetchAll()
    const t = setInterval(fetchAll, 5000)
    return () => clearInterval(t)
  }, [fetchAll])

  const navigate = (targetPage) => {
    if (SECURE_PAGES.includes(targetPage) && !isAuthenticated) {
      setPendingPage(targetPage)
      setShowAuth(true)
    } else {
      setPage(targetPage)
    }
  }

  const onAuthSuccess = () => {
    setIsAuthenticated(true)
    setShowAuth(false)
    const target = pendingPage || "investigations"
    setPage(target)
    setPendingPage(null)
    addLog("LOGIN_SUCCESS", "Employee credentials verified — session established", "SUCCESS", "HLT-SG-04821")
    addLog("MFA_VERIFIED", "Multi-factor authentication completed: Face ID + Fingerprint verified", "SUCCESS", "HLT-SG-04821")
  }

  const handleInject = async (id) => {
    setInjecting(id)
    try { await injectScenario(id) } catch (e) { console.error(e) }
    await fetchAll()
    setInjecting(null)
  }

  const [dutyToggling, setDutyToggling] = useState(false)
  const [dutyError, setDutyError] = useState("")

  const handleToggleDuty = async () => {
    if (dutyToggling) return
    setDutyToggling(true)
    setDutyError("")
    const nextMode = context?.mode === "DUTY" ? "OFF_DUTY" : "DUTY"
    try {
      await setMode(nextMode)
      await fetchAll()
    } catch (e) {
      console.error("[duty toggle]", e.message)
      setDutyError("Toggle failed — is the backend running?")
    }
    setDutyToggling(false)
  }

  const handleReset = async () => {
    try { await resetDemo() } catch (e) { console.error(e) }
    addLog("SYSTEM_START", "Demo reset — all 6 scenarios reactivated", "INFO", "System")
    await fetchAll()
  }

  const renderPage = () => {
    switch (page) {
      case "dashboard":
        return <Dashboard context={context} ures={ures} history={history} alerts={alerts} savings={savings} onRefresh={fetchAll} onNavigate={navigate} />
      case "security":
        return <SecurityMonitoring alerts={alerts} />
      case "energy":
        return <EnergyMonitoring ures={ures} alerts={alerts} />
      case "investigations":
        return <Investigations recs={recs} onRefresh={fetchAll} addLog={addLog} />
      case "server-control":
        return <ServerControlCenter addLog={addLog} />
      case "carbon":
        return <ReportPage />
      case "audit":
        return <AuditLogs logs={auditLogs} />
      case "settings":
        return <Settings onInject={handleInject} onReset={handleReset} injecting={injecting} />
      default:
        return <Dashboard context={context} ures={ures} history={history} alerts={alerts} savings={savings} onRefresh={fetchAll} onNavigate={navigate} />
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans">
      {showAuth && (
        <AuthPortal
          targetPage={pendingPage}
          onSuccess={onAuthSuccess}
          onCancel={() => { setShowAuth(false); setPendingPage(null) }}
        />
      )}

      <Sidebar
        page={page}
        onNavigate={navigate}
        isAuthenticated={isAuthenticated}
      />

      <main className="flex-1 overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="font-semibold text-slate-800">ConstructGuard</span>
            <svg className="w-3 h-3 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
            <span className="capitalize">{page.replace("-", " ")}</span>
          </div>

          <div className="flex items-center gap-3">
            {context && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleToggleDuty}
                  disabled={dutyToggling}
                  title="Click to toggle Duty / Off-Duty mode"
                  className={`relative w-14 h-7 rounded-full p-1 border transition-colors disabled:opacity-60 ${context.mode === "DUTY"
                      ? "bg-emerald-500 border-emerald-600"
                      : "bg-amber-500 border-amber-600"
                    }`}
                >
                  <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-300 ${context.mode === "DUTY" ? "translate-x-7" : "translate-x-0"
                    }`} />
                </button>
                <span className="text-xs font-semibold text-slate-600">
                  {dutyToggling ? "Switching..." : context.mode === "DUTY" ? "Duty" : "Off Duty"}
                </span>
                {dutyError && (
                  <span className="text-xs text-red-600 font-medium">{dutyError}</span>
                )}
              </div>
            )}

            {ures && (
              <span className={`text-xs font-bold px-3 py-1.5 rounded-full border ${ures.rating === "HEALTHY" ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : ures.rating === "MODERATE" ? "bg-amber-50 border-amber-200 text-amber-700"
                    : ures.rating === "HIGH RISK" ? "bg-orange-50 border-orange-200 text-orange-700"
                      : "bg-red-50 border-red-200 text-red-700"
                }`}>
                URES {ures.ures} · {ures.rating}
              </span>
            )}

            {isAuthenticated && (
              <span className="text-xs bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1.5 rounded-full font-medium">
                MFA Verified
              </span>
            )}

            {alerts.length > 0 && (
              <button
                onClick={() => navigate("investigations")}
                className="relative w-8 h-8 rounded-full flex items-center justify-center bg-white border border-slate-200 hover:border-red-300 transition-colors"
              >
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeWidth={2} strokeLinecap="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {alerts.length}
                </span>
              </button>
            )}
          </div>
        </div>

        {renderPage()}
      </main>
    </div>
  )
}
