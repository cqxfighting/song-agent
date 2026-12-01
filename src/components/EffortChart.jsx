import React from 'react';

export default function EffortChart({ effortCurve, rounds }) {
  const width = 560;
  const height = 190;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const totalPoints = Math.max(effortCurve.length, rounds.length, 4);
  const xOf = (idx) => padL + (idx / Math.max(1, totalPoints - 1)) * plotW;
  const yOf = (val) => padT + (1 - Math.max(0, Math.min(100, val)) / 100) * plotH;

  const plannedPath = effortCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(pt.plannedIntensity).toFixed(1)}`)
    .join(' ');

  const thresholdPath = effortCurve
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xOf(i).toFixed(1)} ${yOf(pt.stopThreshold).toFixed(1)}`)
    .join(' ');

  const actualPoints = rounds.map((r, i) => ({
    x: xOf(i),
    yYield: yOf(Math.max(0, Math.min(100, 50 + r.analysis.marginalYield * 8))),
    yTension: yOf(r.analysis.tensionIndex),
    verdict: r.verdict,
    roundIndex: r.roundIndex
  }));

  const yieldPath = actualPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yYield.toFixed(1)}`)
    .join(' ');

  const tensionPath = actualPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.yTension.toFixed(1)}`)
    .join(' ');

  return (
    <div className="panel">
      <div className="panel-head">
        <h3 className="panel-title">Effort Intensity vs. Marginal Yield</h3>
        <span className="muted">Diminishing-Returns Monitor</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={padL}
              y1={yOf(tick)}
              x2={width - padR}
              y2={yOf(tick)}
              stroke="rgba(235,231,224,0.08)"
              strokeDasharray="3 3"
            />
            <text x={4} y={yOf(tick) + 4} fill="#959086" fontSize="10">
              {tick}
            </text>
          </g>
        ))}

        {plannedPath && (
          <path d={plannedPath} fill="none" stroke="rgba(124,167,217,0.55)" strokeWidth="2" strokeDasharray="5 4" />
        )}
        {thresholdPath && (
          <path d={thresholdPath} fill="none" stroke="rgba(201,179,126,0.5)" strokeWidth="1.5" strokeDasharray="2 3" />
        )}
        {yieldPath && <path d={yieldPath} fill="none" stroke="#7fb8a4" strokeWidth="2.5" />}
        {tensionPath && <path d={tensionPath} fill="none" stroke="#d47164" strokeWidth="2.2" />}

        {actualPoints.map((pt) => (
          <g key={pt.roundIndex}>
            <circle cx={pt.x} cy={pt.yYield} r="4.5" fill="#7fb8a4" />
            <circle
              cx={pt.x}
              cy={pt.yTension}
              r="4.5"
              fill={pt.verdict === 'STOP_NOW' ? '#d47164' : '#c9b37e'}
            />
            <text x={pt.x - 8} y={height - 8} fill="#959086" fontSize="10">
              R{pt.roundIndex}
            </text>
          </g>
        ))}

        {Array.from({ length: totalPoints }, (_, i) => i).map((i) =>
          i >= actualPoints.length ? (
            <text key={`lbl-${i}`} x={xOf(i) - 8} y={height - 8} fill="#666" fontSize="10">
              R{i + 1}
            </text>
          ) : null
        )}
      </svg>

      <div className="round-metrics" style={{ marginTop: 8, marginBottom: 0 }}>
        <span style={{ color: '#7ca7d9' }}>-- Planned Effort</span>
        <span style={{ color: '#c9b37e' }}>·· Song Stop Threshold</span>
        <span style={{ color: '#7fb8a4' }}>— Actual Marginal Yield</span>
        <span style={{ color: '#d47164' }}>— Tension Index</span>
      </div>
    </div>
  );
}
