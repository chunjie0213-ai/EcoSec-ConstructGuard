import { useState } from "react"

const COLORS = {
  HEALTHY:   { text: "text-emerald-600", bg: "bg-emerald-50",  border: "border-emerald-200", ring: "#059669" },
  MODERATE:  { text: "text-amber-600",   bg: "bg-amber-50",    border: "border-amber-200",   ring: "#d97706" },
  "HIGH RISK": { text: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200",  ring: "#ea580c" },
  CRITICAL:  { text: "text-red-600",     bg: "bg-red-50",      border: "border-red-200",     ring: "#dc2626" },
}

function InfoTooltip({ text }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative inline-block ml-1 align-middle">
      <button
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="w-4 h-4 rounded-full bg-slate-200 text-slate-500 text-[10px] font-bold flex items-center justify-center hover:bg-slate-300 transition-colors"
      >
        i
      </button>
      {show && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 bg-slate-900 text-white text-xs rounded-lg p-3 shadow-xl z-50 leading-relaxed">
          {text}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
        </div>
      )}
    </span>
  )
}

export default function UresGauge({ ures }) {
  const rating = ures?.rating ?? "..."
  const c = COLORS[rating] ?? COLORS["MODERATE"]
  const score = ures?.ures ?? "--"
  const sec = ures?.security_score ?? "--"
  const eng = ures?.energy_score ?? "--"

  const pct = typeof score === "number" ? score : 50
  const circumference = 2 * Math.PI * 52
  const dash = (pct / 100) * circumference

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 h-full flex flex-col items-center shadow-sm">
      <div className="flex items-center gap-1 text-slate-500 text-xs font-medium tracking-wide uppercase mb-4">
        Unified Risk-Energy Score
        <InfoTooltip text="Calculated as: Security Score × 0.6 + Energy Score × 0.4. Security measures exposure, IAM posture, encryption, and anomalous behaviour. Energy measures waste from idle resources, off-hours compute, and unnecessary egress. Multiplied by duty-status context factor." />
      </div>

      {/* Radial gauge */}
      <div className="relative mb-4">
        <svg width="140" height="140" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#e2e8f0" strokeWidth="10" />
          <circle
            cx="60" cy="60" r="52"
            fill="none"
            stroke={c.ring}
            strokeWidth="10"
            strokeDasharray={`${dash} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            style={{ transition: "stroke-dasharray 0.8s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className={`text-4xl font-black leading-none ${c.text}`}>{score}</div>
          <div className={`text-xs font-bold mt-1 tracking-wide ${c.text}`}>{rating}</div>
        </div>
      </div>

      {/* Sub-scores */}
      <div className="w-full grid grid-cols-2 gap-3 mt-2">
        <div className={`rounded-lg p-3 border ${c.bg} ${c.border}`}>
          <div className="flex items-center gap-1 text-slate-500 text-xs font-medium mb-1">
            Security
            <InfoTooltip text="Security Score starts at 100. Each active security finding deducts score_impact × duty-status multiplier (×0.8 ON DUTY, ×1.5 OFF DUTY). Higher = fewer security issues." />
          </div>
          <div className={`text-2xl font-black ${c.text}`}>{sec}</div>
          <div className="text-slate-400 text-xs">weight ×0.6</div>
        </div>
        <div className={`rounded-lg p-3 border ${c.bg} ${c.border}`}>
          <div className="flex items-center gap-1 text-slate-500 text-xs font-medium mb-1">
            Energy
            <InfoTooltip text="Energy Score starts at 100. Each active energy finding deducts score_impact × carbon_multiplier × duty-status multiplier (×0.5 ON DUTY, ×2.0 OFF DUTY). Higher = less energy waste." />
          </div>
          <div className={`text-2xl font-black ${c.text}`}>{eng}</div>
          <div className="text-slate-400 text-xs">weight ×0.4</div>
        </div>
      </div>
    </div>
  )
}
