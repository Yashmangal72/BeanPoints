import { Link } from 'react-router-dom';

import { formatNumber, initialsOf } from '../../utils/format.js';
import TierBadge from '../members/TierBadge.jsx';

export default function TopMembers({ items, days }) {
  return (
    <section className="card panel">
      <div className="panel-head">
        <h3>Top Members</h3>
        <span className="panel-note">Points earned · last {days} days</span>
      </div>

      {items.length === 0 ? (
        <p className="panel-empty">No purchases in this period yet.</p>
      ) : (
        <ol className="insight-list">
          {items.map((item, index) => (
            <li key={item.memberId}>
              <span className="insight-rank">{index + 1}</span>
              <span className="avatar avatar-sm">{initialsOf(item.memberName)}</span>
              <span className="insight-text">
                <Link to={`/members/${item.memberId}`} className="insight-name">
                  {item.memberName}
                </Link>
                <TierBadge tier={item.tier} />
              </span>
              <span className="insight-value">+{formatNumber(item.pointsEarned)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}