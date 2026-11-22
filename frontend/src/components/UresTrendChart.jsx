import ReactApexChart from "react-apexcharts"

export default function UresTrendChart({ history }) {
  const timeline = history?.timeline ?? []

  const annotations = timeline
    .filter(d => d.annotation)
    .map(d => ({
      x: d.hour,
      borderColor: "#3b82f6",
      label: {
        style: { color: "#fff", background: "#2563eb", fontSize: "10px", fontFamily: "Inter, sans-serif" },
        text: d.annotation,
      },
    }))

  const options = {
    chart: {
      type: "area",
      background: "transparent",
      toolbar: { show: false },
      animations: { enabled: true, speed: 600 },
      fontFamily: "Inter, sans-serif",
    },
    theme: { mode: "light" },
    stroke: { curve: "smooth", width: 2.5, colors: ["#2563eb"] },
    fill: {
      type: "gradient",
      gradient: {
        shadeIntensity: 0.5,
        opacityFrom: 0.15,
        opacityTo: 0.01,
        stops: [0, 100],
        colorStops: [
          { offset: 0, color: "#2563eb", opacity: 0.15 },
          { offset: 100, color: "#2563eb", opacity: 0.01 },
        ],
      },
    },
    colors: ["#2563eb"],
    xaxis: {
      categories: timeline.map(d => d.hour),
      labels: { style: { colors: "#94a3b8", fontSize: "11px" } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      max: 100,
      labels: { style: { colors: "#94a3b8", fontSize: "11px" } },
    },
    grid: { borderColor: "#f1f5f9", strokeDashArray: 4, padding: { left: 0, right: 0 } },
    tooltip: {
      theme: "light",
      x: { show: true },
      y: { formatter: v => `${v} URES` },
    },
    annotations: { xaxis: annotations },
    dataLabels: { enabled: false },
    markers: { size: 0, hover: { size: 4 } },
  }

  const series = [{ name: "URES Score", data: timeline.map(d => d.ures ?? null) }]

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 h-full shadow-sm">
      <div className="flex items-center justify-between mb-1">
        <div className="text-slate-700 text-sm font-semibold">URES Health Trend — 24h</div>
        <div className="text-slate-400 text-xs">Auto-refreshes every 5s</div>
      </div>
      <ReactApexChart options={options} series={series} type="area" height={220} />
    </div>
  )
}
