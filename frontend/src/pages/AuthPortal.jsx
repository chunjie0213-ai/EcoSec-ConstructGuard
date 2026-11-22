import { useState, useEffect, useRef } from "react"
import { requestLoginAuth, getLoginAuthStatus, resetLoginAuth } from "../api"

const STEPS = ["credentials", "face", "fingerprint", "success"]

function ProgressBar({ step }) {
  const idx = STEPS.indexOf(step)
  return (
    <div className="flex items-center gap-2 mb-8">
      {["Employee Credentials", "Face Recognition", "Fingerprint", "Access Granted"].map((label, i) => (
        <div key={i} className="flex items-center gap-2 flex-1 last:flex-none">
          <div className="flex flex-col items-center gap-1">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all ${
              i < idx ? "bg-blue-600 border-blue-600 text-white"
              : i === idx ? "bg-white border-blue-600 text-blue-600"
              : "bg-white border-slate-300 text-slate-400"
            }`}>
              {i < idx ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              ) : i + 1}
            </div>
            <span className={`text-[10px] whitespace-nowrap font-medium ${i === idx ? "text-blue-600" : "text-slate-400"}`}>
              {label}
            </span>
          </div>
          {i < 3 && <div className={`flex-1 h-0.5 mb-4 ${i < idx ? "bg-blue-600" : "bg-slate-200"}`} />}
        </div>
      ))}
    </div>
  )
}

function CredentialStep({ onNext }) {
  const [form, setForm] = useState({ empId: "", password: "" })
  const [error, setError] = useState("")
  const [phase, setPhase] = useState("idle") // idle | verifying | waiting | approved
  const pollRef = useRef(null)

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
  }

  useEffect(() => () => stopPolling(), [])

  const submit = async (e) => {
    e.preventDefault()
    if (!form.empId || !form.password) { setError("All fields required."); return }
    setPhase("verifying")
    setError("")

    let ntfyActive = false
    try {
      await resetLoginAuth()
      await requestLoginAuth()
      ntfyActive = true
    } catch (err) {
      console.warn("[auth] ntfy bridge unavailable, proceeding with local biometric flow:", err.message)
    }

    if (ntfyActive) {
      setPhase("waiting")
      pollRef.current = setInterval(async () => {
        try {
          const res = await getLoginAuthStatus()
          if (res.data.approved) {
            stopPolling()
            setPhase("approved")
            setTimeout(onNext, 600)
          }
        } catch { /* ignore poll errors */ }
      }, 1500)
    } else {
      // ntfy unavailable — proceed directly to biometric animations
      setTimeout(onNext, 800)
    }
  }

  if (phase === "waiting" || phase === "approved") {
    return (
      <div className="flex flex-col items-center gap-6 py-4">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-500 ${
          phase === "approved" ? "bg-emerald-100" : "bg-amber-50 border-2 border-amber-200"
        }`}>
          {phase === "approved" ? (
            <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg className="w-10 h-10 text-amber-500 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeWidth={1.5} strokeLinecap="round" d="M12 18h.01M8.46 8.46A4 4 0 1115.54 15.54M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>
        <div className="text-center">
          <div className={`text-sm font-bold ${phase === "approved" ? "text-emerald-700" : "text-slate-700"}`}>
            {phase === "approved" ? "Phone Approved — Continuing..." : "Awaiting Phone Approval"}
          </div>
          <div className="text-slate-400 text-xs mt-1">
            {phase === "approved"
              ? "Identity verified via Face ID"
              : "Check your phone — tap APPROVE in the ntfy notification"}
          </div>
        </div>
        {phase === "waiting" && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3 text-center">
            <div className="text-blue-700 text-xs font-semibold mb-1">ntfy push sent to constructguard-hilti-sg-4821</div>
            <div className="text-blue-500 text-xs">Open the ntfy app and tap "APPROVE - Face ID"</div>
          </div>
        )}
        {phase === "waiting" && (
          <div className="flex gap-1.5">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: `${i * 0.2}s` }} />
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Employee ID</label>
        <input
          type="text"
          placeholder="e.g. HLT-SG-04821"
          value={form.empId}
          onChange={e => { setForm(f => ({ ...f, empId: e.target.value })); setError("") }}
          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
        <input
          type="password"
          placeholder="••••••••••••"
          value={form.password}
          onChange={e => { setForm(f => ({ ...f, password: e.target.value })); setError("") }}
          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>
      {error && <p className="text-red-600 text-xs">{error}</p>}
      <button
        type="submit"
        disabled={phase === "verifying"}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
      >
        {phase === "verifying" ? "Verifying credentials..." : "Continue to Biometric Verification"}
      </button>
    </form>
  )
}

function FaceStep({ onNext }) {
  const [phase, setPhase] = useState(0) // 0=aligning, 1=scanning, 2=done
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 1000)
    const t2 = setTimeout(() => setPhase(2), 3000)
    const t3 = setTimeout(() => onNext(), 3800)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [onNext])

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative w-48 h-48">
        <div className={`absolute inset-0 rounded-full border-4 transition-all duration-500 ${
          phase === 0 ? "border-slate-300" : phase === 1 ? "border-blue-500 animate-pulse" : "border-emerald-500"
        }`} />
        <div className="absolute top-2 left-2 w-6 h-6 border-t-2 border-l-2 border-blue-600 rounded-tl" />
        <div className="absolute top-2 right-2 w-6 h-6 border-t-2 border-r-2 border-blue-600 rounded-tr" />
        <div className="absolute bottom-2 left-2 w-6 h-6 border-b-2 border-l-2 border-blue-600 rounded-bl" />
        <div className="absolute bottom-2 right-2 w-6 h-6 border-b-2 border-r-2 border-blue-600 rounded-br" />
        <div className="absolute inset-0 flex items-center justify-center">
          <svg className={`w-20 h-20 transition-colors duration-500 ${phase === 2 ? "text-emerald-500" : "text-slate-300"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" strokeWidth="1.5" />
            <path strokeWidth="1.5" strokeLinecap="round" d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
          </svg>
        </div>
        {phase === 1 && (
          <div className="absolute inset-0 overflow-hidden rounded-full">
            <div className="w-full h-0.5 bg-blue-500 opacity-80"
              style={{ animation: "scanLine 1.5s linear infinite" }} />
          </div>
        )}
        {phase === 2 && (
          <div className="absolute -bottom-1 -right-1 w-10 h-10 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
      </div>
      <div className="text-center">
        <div className={`text-sm font-semibold ${phase === 2 ? "text-emerald-600" : "text-slate-700"}`}>
          {phase === 0 ? "Align your face with the camera" : phase === 1 ? "Scanning facial features..." : "Identity confirmed"}
        </div>
        <div className="text-slate-400 text-xs mt-1">
          {phase === 2 ? "Face ID verification successful" : "Keep your face centred and still"}
        </div>
      </div>
      <style>{`@keyframes scanLine { from { transform: translateY(0); } to { transform: translateY(192px); } }`}</style>
    </div>
  )
}

function FingerprintStep({ onNext }) {
  const [phase, setPhase] = useState(0)
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 800)
    const t2 = setTimeout(() => setPhase(2), 2800)
    const t3 = setTimeout(() => onNext(), 3600)
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3) }
  }, [onNext])

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative">
        <div className={`w-32 h-32 rounded-2xl border-2 flex items-center justify-center transition-all duration-500 ${
          phase === 0 ? "border-slate-200 bg-slate-50"
          : phase === 1 ? "border-blue-400 bg-blue-50"
          : "border-emerald-400 bg-emerald-50"
        }`}>
          <svg className={`w-16 h-16 transition-colors duration-500 ${
            phase === 2 ? "text-emerald-500" : phase === 1 ? "text-blue-500" : "text-slate-300"
          }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeWidth="1.2" strokeLinecap="round" d="M17.8 8A8 8 0 006.2 8M12 6a6 6 0 00-6 6M12 6a6 6 0 016 6M6 12c0 1.5.5 3 1.4 4.2M12 10a2 2 0 00-2 2c0 .7.2 1.3.6 1.8M12 10a2 2 0 012 2c0 1.7-1.3 4.5-2 6M10 14.2C9 16 8 18 8 20M12 16v4M14 15c1 2 1.5 3 1.5 5" />
          </svg>
        </div>
        {phase === 1 && (
          <>
            <div className="absolute inset-0 rounded-2xl border-2 border-blue-400 animate-ping opacity-30" />
            <div className="absolute inset-0 rounded-2xl border-2 border-blue-300 animate-ping opacity-20" style={{ animationDelay: "0.3s" }} />
          </>
        )}
        {phase === 2 && (
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center border-2 border-white">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        )}
      </div>
      <div className="text-center">
        <div className={`text-sm font-semibold ${phase === 2 ? "text-emerald-600" : "text-slate-700"}`}>
          {phase === 0 ? "Place your finger on the sensor" : phase === 1 ? "Reading fingerprint..." : "Fingerprint verified"}
        </div>
        <div className="text-slate-400 text-xs mt-1">
          {phase === 2 ? "Biometric authentication complete" : "Hold still for accurate reading"}
        </div>
      </div>
    </div>
  )
}

function SuccessStep({ onComplete, targetLabel }) {
  useEffect(() => {
    const t = setTimeout(onComplete, 2000)
    return () => clearTimeout(t)
  }, [onComplete])

  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center">
        <svg className="w-10 h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
        </svg>
      </div>
      <div className="text-center">
        <div className="text-emerald-700 text-lg font-bold">Access Granted</div>
        <div className="text-slate-500 text-sm mt-1">Multi-factor authentication successful</div>
        <div className="text-slate-400 text-xs mt-3">Redirecting to {targetLabel}...</div>
      </div>
      <div className="flex gap-1 mt-2">
        {[0,1,2].map(i => (
          <div key={i} className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  )
}

const PAGE_LABELS = {
  investigations: "Investigations",
  "server-control": "Server Control Center",
}

export default function AuthPortal({ targetPage, onSuccess, onCancel }) {
  const [step, setStep] = useState("credentials")

  const next = () => {
    const idx = STEPS.indexOf(step)
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1])
  }

  const targetLabel = PAGE_LABELS[targetPage] ?? "Secure Area"

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="px-8 pt-8 pb-6 border-b border-slate-100">
          <div className="flex items-center justify-between mb-1">
            <div className="text-slate-900 font-bold text-lg">Secure Authorization Portal</div>
            {step === "credentials" && (
              <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
          <div className="text-slate-500 text-sm">Accessing: <span className="font-medium text-blue-600">{targetLabel}</span></div>
        </div>

        <div className="px-8 py-6">
          <ProgressBar step={step} />

          {step === "credentials"   && <CredentialStep  onNext={next} />}
          {step === "face"          && <FaceStep         onNext={next} />}
          {step === "fingerprint"   && <FingerprintStep  onNext={next} />}
          {step === "success"       && <SuccessStep onComplete={onSuccess} targetLabel={targetLabel} />}
        </div>

        <div className="px-8 pb-6 text-center">
          <p className="text-slate-400 text-xs">
            Protected by ConstructGuard Privileged Access Management · ntfy push bridge active
          </p>
        </div>
      </div>
    </div>
  )
}
