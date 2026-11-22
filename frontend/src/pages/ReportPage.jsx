import { useState, useEffect } from 'react'
import ReactApexChart from 'react-apexcharts'
import { getReport, getUresHistory } from '../api'

const SEVERITY_COLOR = {
  CRITICAL: '#ef4444',
  HIGH:     '#f97316',
  MEDIUM:   '#eab308',
}

const STATUS_STYLE = {
  RESOLVED: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  ACTIVE:   'text-red-700 bg-red-50 border-red-200',
}

const RATING_COLOR = {
  HEALTHY:    'text-emerald-600',
  MODERATE:   'text-amber-600',
  "HIGH RISK":'text-orange-600',
  CRITICAL:   'text-red-600',
}

function Delta({ current, previous, unit = "", lowerIsBetter = false }) {
  const diff = current - previous
  const pct  = previous !== 0 ? Math.abs(Math.round((diff / previous) * 100)) : 0
  const improved = lowerIsBetter ? diff < 0 : diff > 0
  if (diff === 0) return <span className="text-slate-400 text-xs">No change</span>
  return (
    <span className={`text-xs font-semibold flex items-center gap-1 ${improved ? "text-emerald-600" : "text-red-600"}`}>
      {improved ? "▲" : "▼"} {pct}% {unit}
    </span>
  )
}

const TIMEFRAME = [
  { key: "day", label: "Per Day", multiplier: 1 },
  { key: "month", label: "Per Month", multiplier: 30 },
  { key: "year", label: "Per Year", multiplier: 365 },
]

export default function ReportPage() {
  const [report, setReport]   = useState(null)
  const [history, setHistory] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(new Date())
  const [timeframe, setTimeframe] = useState("day")

  useEffect(() => {
    const fetchData = () => {
      Promise.all([getReport(), getUresHistory()])
        .then(([r, h]) => {
          setReport(r.data)
          setHistory(h.data)
          setLastRefresh(new Date())
        })
        .catch(console.error)
    }
    fetchData()
    const t = setInterval(fetchData, 5000)
    return () => clearInterval(t)
  }, [])

  if (!report) return (
    <div className="p-12 flex items-center justify-center">
      <span className="text-slate-400 text-sm">Generating report...</span>
    </div>
  )

  const { summary, energy_breakdown, compliance_flags, asr = {}, mttr = {}, cis = {} } = report

  // Donut chart
  const donutSeries  = energy_breakdown.map(e => e.kgco2_per_day)
  const donutOptions = {
    chart: { type: 'donut', background: 'transparent' },
    theme: { mode: 'light' },
    labels: energy_breakdown.map(e => `${e.id} ${e.title.slice(0, 18)}`),
    colors: energy_breakdown.map(e => SEVERITY_COLOR[e.severity] ?? '#6366f1'),
    legend: { position: 'bottom', fontSize: '11px', labels: { colors: '#64748b' } },
    plotOptions: {
      pie: {
        donut: {
          size: '65%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'kgCO₂/day',
              color: '#64748b',
              formatter: () => energy_breakdown.reduce((a, e) => a + e.kgco2_per_day, 0).toFixed(2),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
    tooltip: { theme: 'light', y: { formatter: v => `${v} kgCO₂/day` } },
  }

  // URES trend
  const timeline = history?.timeline ?? []
  const trendOptions = {
    chart: { type: 'area', background: 'transparent', toolbar: { show: false }, animations: { enabled: true, speed: 400 } },
    theme: { mode: 'light' },
    stroke: { curve: 'smooth', width: 2.5, colors: ['#2563eb'] },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.15, opacityTo: 0.02 } },
    colors: ['#2563eb'],
    xaxis: {
      categories: timeline.map(d => d.hour),
      labels: { style: { colors: '#94a3b8', fontSize: '10px' } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0, max: 100,
      labels: { style: { colors: '#94a3b8', fontSize: '10px' } },
    },
    grid: { borderColor: '#f1f5f9', strokeDashArray: 4 },
    tooltip: { theme: 'light', y: { formatter: v => `${v} URES` } },
    dataLabels: { enabled: false },
    annotations: {
      xaxis: timeline.filter(d => d.annotation).map(d => ({
        x: d.hour,
        borderColor: '#6366f1',
        label: {
          style: { color: '#fff', background: '#4f46e5', fontSize: '9px' },
          text: d.annotation,
        },
      })),
    },
  }

  // Session-aware figures from the backend — identical computation to the Dashboard's
  // /savings/summary, so the two pages always agree (excludes pre-remediated incidents).
  const totalCo2Baseline  = (summary.baseline_co2 ?? 0).toFixed(2)
  const totalCo2Risk      = (summary.current_co2  ?? 0).toFixed(2)
  const totalCostBaseline = summary.baseline_usd ?? 0
  const totalCostExposure = summary.current_usd  ?? 0

  const tf = TIMEFRAME.find(t => t.key === timeframe) ?? TIMEFRAME[0]
  const co2Mult = tf.multiplier
  const costMult = timeframe === "day" ? 1 / 30 : timeframe === "month" ? 1 : 12.2
  const tfLabel = timeframe === "day" ? "/day" : timeframe === "month" ? "/mo" : "/yr"

  const refreshStr = lastRefresh.toLocaleTimeString("en-SG", { hour: "2-digit", minute: "2-digit", second: "2-digit" })

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <div className="max-w-5xl mx-auto p-6 print:p-4">

        {/* Page Title */}
        <div className="mb-6 flex items-start justify-between">
          <div>
            <div className="text-slate-900 text-xl font-bold">Carbon Analytics</div>
            <div className="text-slate-400 text-sm mt-0.5">ESG reporting · CIS benchmark coverage · Energy impact by incident</div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 gap-0.5">
              {TIMEFRAME.map(t => (
                <button
                  key={t.key}
                  onClick={() => setTimeframe(t.key)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${timeframe === t.key ? "bg-white text-slate-800 shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 bg-white border border-slate-200 px-3 py-1.5 rounded-full shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live · {refreshStr}
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between mb-6 print:mb-4">
          <div>
            <div className="text-2xl font-black tracking-tight text-slate-900">
              CONSTRUCT<span className="text-blue-600 print:text-blue-700">GUARD</span>
            </div>
            <div className="text-slate-500 text-xs mt-1">
              Security-Aware Cloud Platform · Daily Incident &amp; Energy Report
            </div>
            <div className="text-slate-400 text-xs mt-0.5">
              {new Date(report.generated_at).toLocaleString('en-SG', { dateStyle: 'long', timeStyle: 'short' })}
            </div>
            <div className="text-slate-400 text-xs mt-0.5">Carbon source: {summary.carbon_source}</div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <button
              onClick={() => window.print()}
              className="print:hidden text-xs bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm transition-colors"
            >
              ↓ Export PDF
            </button>
          </div>
        </div>

        {/* Executive Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 print:gap-3">
          {[
            { label: 'URES Health',    value: summary.ures_current, unit: summary.ures_rating, valueClass: RATING_COLOR[summary.ures_rating] ?? 'text-blue-600' },
            { label: 'Incidents',      value: `${summary.resolved_today ?? 0} / ${energy_breakdown.length}`, unit: 'resolved today', valueClass: 'text-emerald-600' },
            { label: 'CO₂ at Risk',    value: `${(parseFloat(totalCo2Risk) * co2Mult).toFixed(2)}`, unit: `kgCO₂${tfLabel}`, valueClass: 'text-blue-600' },
            { label: 'Cost Exposure',  value: `RM ${Math.round(totalCostExposure * costMult)}`, unit: `total${tfLabel}`, valueClass: 'text-amber-600' },
          ].map(card => (
            <div key={card.label} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="text-slate-500 text-xs tracking-widest uppercase mb-2">{card.label}</div>
              <div className={`text-3xl font-black leading-none ${card.valueClass}`}>{card.value}</div>
              <div className="text-slate-500 text-xs mt-1">{card.unit}</div>
            </div>
          ))}
        </div>

        {/* Period Comparison Section */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 mb-6">
          <div className="text-slate-700 font-bold text-sm mb-1">Period Comparison — Before vs. After ConstructGuard</div>
          <div className="text-slate-400 text-xs mb-4">Current session vs. baseline (all incidents active, no remediations)</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                label: "URES Score",
                prev: summary.baseline_ures ?? summary.ures_current,
                curr: summary.ures_current,
                unit: "pts",
                lowerIsBetter: false,
                format: v => `${v}`,
              },
              {
                label: "CO₂/day at Risk",
                prev: parseFloat(totalCo2Baseline),
                curr: parseFloat(totalCo2Risk),
                unit: "kg",
                lowerIsBetter: true,
                format: v => `${v.toFixed(2)}`,
              },
              {
                label: "Cost Exposure",
                prev: totalCostBaseline,
                curr: totalCostExposure,
                unit: " RM/mo",
                lowerIsBetter: true,
                format: v => `RM ${v}`,
              },
            ].map(item => (
              <div key={item.label} className="bg-slate-50 rounded-xl border border-slate-200 p-3">
                <div className="text-slate-500 text-xs mb-2">{item.label}</div>
                <div className="flex items-end gap-2 mb-1">
                  <span className="text-slate-400 text-xs line-through">{item.format(item.prev)}{item.unit}</span>
                  <span className="text-slate-900 font-black text-lg leading-none">{item.format(item.curr)}<span className="text-slate-400 text-xs font-normal">{item.unit}</span></span>
                </div>
                <Delta current={item.curr} previous={item.prev} lowerIsBetter={item.lowerIsBetter} />
              </div>
            ))}
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-slate-600 text-xs tracking-widest uppercase mb-2 font-semibold">
              URES Health Score — 24h Trend
            </div>
            <ReactApexChart
              options={trendOptions}
              series={[{ name: 'URES', data: timeline.map(d => d.ures) }]}
              type="area"
              height={210}
              key={timeline.length}
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-slate-600 text-xs tracking-widest uppercase mb-2 font-semibold">
              Energy Impact by Incident (kgCO₂/day)
            </div>
            <ReactApexChart
              options={donutOptions}
              series={donutSeries}
              type="donut"
              height={210}
              key={donutSeries.join(",")}
            />
          </div>
        </div>

        {/* Compliance Alert Banner */}
        {compliance_flags.length > 0 && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
            <div className="text-amber-700 text-xs font-bold tracking-widest uppercase mb-1">
              Compliance Risk — Unresolved
            </div>
            <div className="text-amber-800 text-xs">
              Scenarios <strong>{compliance_flags.join(', ')}</strong> have active compliance findings
              (ISO 27001 / PDPA). Regulatory exposure until remediated.
            </div>
          </div>
        )}

        {/* CIS Compliance Coverage */}
        {cis.total_checks && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6 shadow-sm">
            <div className="text-slate-700 text-sm font-bold mb-4">
              CIS AWS Foundations Benchmark v2.0 — Compliance Coverage
            </div>
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="text-red-500 text-3xl font-black">{cis.before}<span className="text-slate-300 text-lg">/{cis.total_checks}</span></div>
                <div className="text-slate-400 text-xs mt-1">Before ({cis.pct_before}%)</div>
              </div>
              <div className="flex-1 flex flex-col gap-2">
                <div className="flex justify-between text-xs text-slate-400 mb-0.5">
                  <span>Baseline</span><span>Current</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3">
                  <div className="bg-red-400 h-3 rounded-full" style={{ width: `${cis.pct_before}%` }} />
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3">
                  <div className="bg-blue-500 h-3 rounded-full transition-all duration-700" style={{ width: `${cis.pct_after}%` }} />
                </div>
                <div className="text-slate-400 text-xs mt-1">{cis.framework} · Scope: {cis.total_checks} controls</div>
              </div>
              <div className="text-center">
                <div className="text-blue-600 text-3xl font-black">{cis.after}<span className="text-slate-300 text-lg">/{cis.total_checks}</span></div>
                <div className="text-slate-400 text-xs mt-1">After ({cis.pct_after}%)</div>
              </div>
            </div>
          </div>
        )}

        {/* ASR + MTTR */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {/* ASR table */}
          <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="text-slate-700 text-sm font-bold mb-4">Attack Surface Reduction</div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100">
                  {['Attack Vector', 'Before', 'After', 'Fixed'].map(h => (
                    <th key={h} className={`pb-2 font-semibold text-slate-500 ${h === 'Attack Vector' ? 'text-left' : 'text-center'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Public S3 Buckets',  key: 'public_buckets' },
                  { label: 'Overperm IAM Roles', key: 'overperm_iam' },
                  { label: 'Unencrypted DBs',    key: 'unencrypted_db' },
                  { label: 'Idle GPU Nodes',     key: 'idle_gpu_nodes' },
                  { label: 'Egress Anomalies',   key: 'egress_anomalies' },
                ].map(row => {
                  const d = asr[row.key] ?? { before: 0, after: 0, fixed: 0 }
                  return (
                    <tr key={row.key} className="border-b border-slate-50">
                      <td className="py-2.5 text-slate-700">{row.label}</td>
                      <td className="py-2.5 text-center text-red-500 font-bold tabular-nums">{d.before}</td>
                      <td className="py-2.5 text-center text-emerald-600 font-bold tabular-nums">{d.after}</td>
                      <td className="py-2.5 text-center">
                        {d.fixed > 0
                          ? <span className="text-emerald-600 font-bold">-{d.fixed} ✓</span>
                          : <span className="text-slate-300">—</span>}
                      </td>
                    </tr>
                  )
                })}
                <tr className="border-t border-slate-200">
                  <td className="pt-2.5 text-slate-600 font-bold">Total Exposed</td>
                  <td className="pt-2.5 text-center text-red-500 font-black tabular-nums">{asr.total_before ?? 0}</td>
                  <td className="pt-2.5 text-center text-emerald-600 font-black tabular-nums">{asr.total_after ?? 0}</td>
                  <td className="pt-2.5 text-center text-emerald-600 font-black">
                    -{(asr.total_before ?? 0) - (asr.total_after ?? 0)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* MTTR */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <div className="text-slate-700 text-sm font-bold mb-4">Mean Time to Remediate</div>
            <div className="flex flex-col gap-3">
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <div className="text-red-600 text-xs font-bold tracking-wide mb-1 uppercase">Industry Avg</div>
                <div className="text-red-600 text-2xl font-black">{mttr.industry_avg_hours ?? 72}h</div>
                <div className="text-red-400 text-xs">manual process</div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <div className="text-emerald-700 text-xs font-bold tracking-wide mb-1 uppercase">Auto Execute</div>
                <div className="text-emerald-600 text-2xl font-black">&lt;{mttr.auto_execute_seconds ?? 30}s</div>
                <div className="text-emerald-500 text-xs">{mttr.incidents_auto_fixed ?? 0} incidents fixed</div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
                <div className="text-amber-700 text-xs font-bold tracking-wide mb-1 uppercase">Pending Approval</div>
                <div className="text-amber-600 text-2xl font-black">~{mttr.pending_approval_minutes ?? 5}m</div>
                <div className="text-amber-500 text-xs">{mttr.incidents_approved ?? 0} incidents approved</div>
              </div>
              <div className="text-center bg-blue-50 border border-blue-100 rounded-xl p-2.5">
                <div className="text-blue-600 text-xs font-bold tracking-wide mb-1 uppercase">Hours Saved / Incident</div>
                <div className="text-blue-600 text-xl font-black">{mttr.hours_saved_per_incident ?? 71.99}h</div>
              </div>
            </div>
          </div>
        </div>

        {/* Incident Log Table */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6 shadow-sm overflow-x-auto">
          <div className="text-slate-700 text-sm font-bold mb-4">Incident Log — {report.report_date}</div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-100">
                {['ID', 'Incident', 'Severity', 'Type', 'kgCO₂/day', 'RM/month', 'Compliance', 'Status'].map(h => (
                  <th
                    key={h}
                    className={`pb-2 font-semibold text-slate-500 ${['kgCO₂/day', 'RM/month'].includes(h) ? 'text-right' : 'text-left'} ${h === 'Compliance' ? 'pl-4' : ''}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {energy_breakdown.map(e => (
                <tr key={e.id} className="border-b border-slate-50 hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 text-slate-400 font-mono">{e.id}</td>
                  <td className="py-3 text-slate-800 font-medium max-w-[200px] truncate pr-4">{e.title}</td>
                  <td className="py-3 font-bold text-xs" style={{ color: SEVERITY_COLOR[e.severity] }}>{e.severity}</td>
                  <td className="py-3 text-slate-400 text-xs">{e.action_type.replace(/_/g, ' ')}</td>
                  <td className="py-3 text-right text-blue-600 font-semibold tabular-nums">{e.kgco2_per_day}</td>
                  <td className="py-3 text-right text-amber-600 font-semibold tabular-nums">RM {e.savings_usd}</td>
                  <td className="py-3 pl-4">
                    {e.compliance
                      ? <span className="bg-purple-50 text-purple-700 border border-purple-200 px-1.5 py-0.5 rounded text-[10px] font-medium">{e.compliance}</span>
                      : <span className="text-slate-300">—</span>}
                  </td>
                  <td className="py-3 text-right">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${STATUS_STYLE[e.status]}`}>{e.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200">
                <td colSpan={4} className="pt-3 text-slate-500 font-semibold text-xs">Total</td>
                <td className="pt-3 text-right text-blue-600 font-black tabular-nums">{totalCo2Risk}</td>
                <td className="pt-3 text-right text-amber-600 font-black tabular-nums">RM {energy_breakdown.reduce((a, e) => a + e.savings_usd, 0)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Footer */}
        <div className="text-slate-400 text-xs text-center border-t border-slate-200 pt-4">
          ConstructGuard — Security Debt = Energy Waste ·
          Carbon methodology: IEA 2023 / Uptime Institute PUE 1.2 / EMA Singapore grid 0.431 kgCO₂e/kWh
        </div>

      </div>
    </div>
  )
}
