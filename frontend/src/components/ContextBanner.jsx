export default function ContextBanner({ context }) {
  const mode = context?.mode ?? "DUTY"
  const isOnDuty = mode === "DUTY"

  return (
    <div className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-lg border text-sm font-medium ${
      isOnDuty
        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
        : "bg-amber-50 border-amber-200 text-amber-700"
    }`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${isOnDuty ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
      <span>{context?.label ?? mode}</span>
      <span className="text-slate-300 mx-1">·</span>
      <span className="text-slate-500 text-xs">{context?.current_time ?? "--:--"}</span>
      {isOnDuty
        ? <span className="ml-1 text-xs bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full font-medium">Auto-remediation safe</span>
        : <span className="ml-1 text-xs bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full font-medium">Elevated risk window</span>
      }
    </div>
  )
}
