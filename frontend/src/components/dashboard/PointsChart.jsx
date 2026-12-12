import { useState } from 'react';

import useElementWidth from '../../hooks/useElementWidth.js';
import { formatNumber } from '../../utils/format.js';

const HEIGHT = 240;
const PAD = { top: 16, right: 14, bottom: 30, left: 46 };
const EARNED_COLOR = '#d9962b';
const REDEEMED_COLOR = '#6a432d';

// Picks round axis numbers (0, 50, 100, 150...) for any maximum value.
function niceScale(maxValue) {
  if (maxValue <= 0) return { max: 4, step: 1 };
  const rough = maxValue / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / power;
  const step = (fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10) * power;
  return { max: step * Math.ceil(maxValue / step), step };
}

const parseDate = (value) => new Date(`${value}T00:00:00`);
const weekday = (value) => parseDate(value).toLocaleDateString('en-IN', { weekday: 'short' });
const dayMonth = (value) => parseDate(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const fullDate = (value) =>
  parseDate(value).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/*
 * A hand-drawn SVG line chart (no chart library). `data` is a list like
 * [{ date: '2026-11-01', pointsEarned: 120, pointsRedeemed: 0 }, ...]
 */
export default function PointsChart({ data }) {
  const [ref, width] = useElementWidth();
  const [hover, setHover] = useState(null); // index of the hovered day

  const innerWidth = Math.max(width - PAD.left - PAD.right, 40);
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;
  const count = data.length;

  const highest = Math.max(0, ...data.map((d) => Math.max(d.pointsEarned, d.pointsRedeemed)));
  const { max, step } = niceScale(highest);
  const ticks = [];
  for (let value = 0; value <= max; value += step) ticks.push(value);

  const xAt = (index) => PAD.left + (count > 1 ? (index / (count - 1)) * innerWidth : innerWidth / 2);
  const yAt = (value) => PAD.top + innerHeight - (value / max) * innerHeight;
  const baseY = PAD.top + innerHeight;

  const linePath = (key) =>
    data.map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${yAt(d[key]).toFixed(1)}`).join(' ');

  const earnedLine = linePath('pointsEarned');
  const earnedArea =
    count > 0 ? `${earnedLine} L${xAt(count - 1).toFixed(1)} ${baseY} L${xAt(0).toFixed(1)} ${baseY} Z` : '';

  // Show every day for a week; for longer ranges show about 6 labels
  const labelEvery = count <= 7 ? 1 : Math.ceil(count / 6);
  const labelOf = (value) => (count <= 7 ? weekday(value) : dayMonth(value));

  const handleMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const index = Math.round(((x - PAD.left) / innerWidth) * (count - 1));
    setHover(Math.min(count - 1, Math.max(0, index)));
  };

  const hovered = hover !== null ? data[hover] : null;
  const tooltipLeft = hover !== null ? Math.min(Math.max(xAt(hover), 90), width - 90) : 0;

  return (
    <div className="chart" ref={ref}>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label="Points earned and redeemed per day"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="earnedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={EARNED_COLOR} stopOpacity="0.32" />
            <stop offset="100%" stopColor={EARNED_COLOR} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines + y-axis numbers */}
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PAD.left} x2={width - PAD.right} y1={yAt(tick)} y2={yAt(tick)} className="chart-grid" />
            <text x={PAD.left - 8} y={yAt(tick) + 4} textAnchor="end" className="chart-axis">
              {formatNumber(tick)}
            </text>
          </g>
        ))}

        {/* x-axis labels */}
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.date} x={xAt(i)} y={HEIGHT - 8} textAnchor="middle" className="chart-axis">
              {labelOf(d.date)}
            </text>
          ) : null
        )}

        {count > 0 && (
          <>
            <path d={earnedArea} fill="url(#earnedFill)" />
            <path d={linePath('pointsRedeemed')} className="chart-line" stroke={REDEEMED_COLOR} strokeDasharray="5 4" />
            <path d={earnedLine} className="chart-line" stroke={EARNED_COLOR} />
          </>
        )}

        {hovered && (
          <g>
            <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD.top} y2={baseY} className="chart-guide" />
            <circle cx={xAt(hover)} cy={yAt(hovered.pointsEarned)} r="4.5" fill={EARNED_COLOR} className="chart-dot" />
            <circle cx={xAt(hover)} cy={yAt(hovered.pointsRedeemed)} r="4" fill={REDEEMED_COLOR} className="chart-dot" />
          </g>
        )}
      </svg>

      {hovered && (
        <div className="chart-tooltip" style={{ left: tooltipLeft }}>
          <strong>{fullDate(hovered.date)}</strong>
          <span>
            <i style={{ background: EARNED_COLOR }} /> Earned {formatNumber(hovered.pointsEarned)}
          </span>
          <span>
            <i style={{ background: REDEEMED_COLOR }} /> Redeemed {formatNumber(hovered.pointsRedeemed)}
          </span>
        </div>
      )}

      <div className="chart-key">
        <span>
          <i style={{ background: EARNED_COLOR }} /> Points earned
        </span>
        <span>
          <i className="dashed" style={{ borderColor: REDEEMED_COLOR }} /> Points redeemed
        </span>
      </div>
    </div>
  );
}