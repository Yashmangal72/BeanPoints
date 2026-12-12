import { formatNumber } from '../../utils/format.js';

const TIERS = [
  { key: 'BRONZE', label: 'Bronze', color: '#c0701f' },
  { key: 'SILVER', label: 'Silver', color: '#b3aea8' },
  { key: 'GOLD', label: 'Gold', color: '#e3ae2f' },
  { key: 'PLATINUM', label: 'Platinum', color: '#6f5ab0' },
];

const SIZE = 168;
const STROKE = 24;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// `distribution` looks like { BRONZE: 12, SILVER: 5, GOLD: 2, PLATINUM: 1 }
export default function TierDonut({ distribution }) {
  const total = TIERS.reduce((sum, tier) => sum + (distribution?.[tier.key] ?? 0), 0);

  let offset = 0;
  const arcs = TIERS.map((tier) => {
    const count = distribution?.[tier.key] ?? 0;
    const length = total > 0 ? (count / total) * CIRCUMFERENCE : 0;
    const arc = { ...tier, count, length, offset };
    offset += length;
    return arc;
  });

  return (
    <div className="donut-wrap">
      <div className="donut">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Member tiers: ${arcs.map((a) => `${a.label} ${a.count}`).join(', ')}`}
        >
          {/* Grey track, visible when there are no members yet */}
          <circle
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="#eadfd1"
            strokeWidth={STROKE}
          />
          <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
            {arcs
              .filter((arc) => arc.length > 0)
              .map((arc) => (
                <circle
                  key={arc.key}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth={STROKE}
                  strokeDasharray={`${arc.length} ${CIRCUMFERENCE - arc.length}`}
                  strokeDashoffset={-arc.offset}
                />
              ))}
          </g>
        </svg>
        <div className="donut-center">
          <strong>{formatNumber(total)}</strong>
          <span>Members</span>
        </div>
      </div>

      <ul className="legend">
        {arcs.map((arc) => (
          <li key={arc.key}>
            <span className="legend-dot" style={{ background: arc.color }} />
            <span className="legend-name">{arc.label}</span>
            <span className="legend-value">
              {total > 0 ? Math.round((arc.count / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}