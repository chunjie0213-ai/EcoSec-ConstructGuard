import React, { useState } from 'react';

export function CarbonChart({ timelineData }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  if (!timelineData || timelineData.length === 0) {
    return <div className="chart-placeholder">Loading chart data...</div>;
  }

  const width = 620;
  const height = 240;
  const paddingLeft = 50;
  const paddingRight = 50;
  const paddingTop = 20;
  const paddingBottom = 50;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const maxCarbon = Math.max(...timelineData.map(d => d.carbon_emissions), 60);

  const getX = (index) => paddingLeft + (index / (timelineData.length - 1)) * chartWidth;
  const getURES_Y = (score) => paddingTop + chartHeight - (score / 100) * chartHeight;
  const getCarbonY = (emissions) => paddingTop + chartHeight - (emissions / maxCarbon) * chartHeight;

  const uresPoints = timelineData.map((d, idx) => ({ x: getX(idx), y: getURES_Y(d.ures_score) }));
  const uresLinePath = uresPoints.length > 0
    ? `M ${uresPoints[0].x} ${uresPoints[0].y} ` + uresPoints.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')
    : '';
  const uresAreaPath = uresPoints.length > 0
    ? `${uresLinePath} L ${uresPoints[uresPoints.length - 1].x} ${paddingTop + chartHeight} L ${uresPoints[0].x} ${paddingTop + chartHeight} Z`
    : '';

  const gridLinesY = [0, 25, 50, 75, 100];

  // Context background bands
  const peakStart = getX(6);
  const peakEnd = getX(18);
  const offpeakEnd = getX(22);

  return (
    <div className="carbon-chart-card glass-panel">
      <div className="chart-header">
        <div className="chart-title-group">
          <h3>24-Hour Cloud Operations & Carbon Trend</h3>
          <p className="subtitle">Real-time simulation — context window affects anomaly severity</p>
        </div>
        <div className="chart-legend">
          <div className="legend-item">
            <span className="legend-dot carbon"></span>
            <span>Carbon (kgCO2e/hr)</span>
          </div>
          <div className="legend-item">
            <span className="legend-dot ures"></span>
            <span>URES Score</span>
          </div>
        </div>
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%">
          <defs>
            <linearGradient id="uresAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="barGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.3" />
            </linearGradient>
            <filter id="shadow">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#3B82F6" floodOpacity="0.5"/>
            </filter>
          </defs>

          {/* Context zone bands */}
          <rect x={peakStart} y={paddingTop} width={peakEnd - peakStart} height={chartHeight}
            fill="#10B98108" />
          <rect x={peakEnd} y={paddingTop} width={offpeakEnd - peakEnd} height={chartHeight}
            fill="#F59E0B08" />

          {/* Grid lines */}
          {gridLinesY.map((score, idx) => {
            const y = getURES_Y(score);
            return (
              <g key={idx}>
                <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="#2C313E" strokeDasharray="3,3" />
                <text x={paddingLeft - 10} y={y + 4} textAnchor="end" fill="#9CA3AF" fontSize="10" fontFamily="monospace">{score}</text>
                <text x={width - paddingRight + 10} y={y + 4} textAnchor="start" fill="#F59E0B" fontSize="10" fontFamily="monospace">
                  {Math.round((score / 100) * maxCarbon)}
                </text>
              </g>
            );
          })}

          {/* Carbon bars */}
          {timelineData.map((d, idx) => {
            const x = getX(idx);
            const barY = getCarbonY(d.carbon_emissions);
            const barHeight = paddingTop + chartHeight - barY;
            return (
              <rect key={idx} x={x - 3} y={barY} width={6} height={Math.max(2, barHeight)}
                fill="url(#barGrad)" rx="2" style={{ transition: 'all 0.5s ease' }} />
            );
          })}

          {/* URES gradient area */}
          <path d={uresAreaPath} fill="url(#uresAreaGrad)" style={{ transition: 'all 0.5s ease' }} />

          {/* URES line */}
          <path d={uresLinePath} fill="none" stroke="#3B82F6" strokeWidth="3"
            strokeLinecap="round" filter="url(#shadow)" style={{ transition: 'all 0.5s ease' }} />

          {/* Data points */}
          {timelineData.map((d, idx) => {
            const x = getX(idx);
            const y = getURES_Y(d.ures_score);
            const isHovered = hoveredIndex === idx;
            return (
              <circle key={idx} cx={x} cy={y} r={isHovered ? 6 : 3}
                fill={isHovered ? "#3B82F6" : "#FFFFFF"} stroke="#3B82F6"
                strokeWidth={isHovered ? 2 : 1} style={{ transition: 'all 0.2s ease', cursor: 'pointer' }} />
            );
          })}

          {/* X axis labels every 3h */}
          {timelineData.map((d, idx) => {
            if (idx % 3 !== 0) return null;
            return (
              <text key={idx} x={getX(idx)} y={height - paddingBottom + 16}
                textAnchor="middle" fill="#9CA3AF" fontSize="10">{d.time}</text>
            );
          })}

          <line x1={paddingLeft} y1={paddingTop + chartHeight} x2={width - paddingRight} y2={paddingTop + chartHeight} stroke="#374151" />

          {/* Hover zones */}
          {timelineData.map((d, idx) => {
            const x = getX(idx);
            const colW = chartWidth / (timelineData.length - 1);
            return (
              <rect key={idx} x={x - colW / 2} y={paddingTop} width={colW} height={chartHeight}
                fill="transparent" onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)} style={{ cursor: 'pointer' }} />
            );
          })}
        </svg>
      </div>

      {hoveredIndex !== null && (
        <div className="chart-tooltip glass-panel animate-fade-in">
          <div className="tooltip-time">{timelineData[hoveredIndex].time} — {timelineData[hoveredIndex].context || ''}</div>
          <div className="tooltip-metrics">
            <div className="tooltip-metric">
              <span className="tooltip-dot ures"></span>
              <span>URES Score: <strong>{timelineData[hoveredIndex].ures_score}</strong></span>
            </div>
            <div className="tooltip-metric">
              <span className="tooltip-dot carbon"></span>
              <span>Emissions: <strong>{timelineData[hoveredIndex].carbon_emissions} kgCO2e</strong></span>
            </div>
            <div className="tooltip-metric">
              <span className="tooltip-dot save"></span>
              <span>CO2 Saved: <strong>{timelineData[hoveredIndex].carbon_savings} kg</strong></span>
            </div>
          </div>
        </div>
      )}

      <div className="carbon-footnote">
        Carbon data: IEA 2023, Singapore grid (0.431 kgCO2e/kWh) · PUE 1.2 (Uptime Institute 2023) · vCPU 0.2kW
      </div>
    </div>
  );
}
export default CarbonChart;
