import { Link } from 'react-router-dom';

import { formatNumber, initialsOf, timeAgo } from '../../utils/format.js';
import { transactionTypeLabel } from '../../utils/labels.js';

export default function RecentActivity({ items }) {
  return (
    <section className="card panel">
      <div className="panel-head">
        <h3>Recent Activity</h3>
        <Link to="/transactions" className="panel-link">
          View All →
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="panel-empty">No activity yet. Record a purchase to get started.</p>
      ) : (
        <ul className="activity-list">
          {items.map((item) => (
            <li key={item.id}>
              <span className="avatar avatar-sm">{initialsOf(item.memberName)}</span>
              <span className="activity-name">{item.memberName}</span>
              <span className={item.pointsDelta >= 0 ? 'activity-points gain' : 'activity-points loss'}>
                {item.pointsDelta >= 0 ? '+' : '-'}
                {formatNumber(Math.abs(item.pointsDelta))} points
              </span>
              <span className="activity-type">{transactionTypeLabel(item.type, item.description)}</span>
              <span className="activity-time">{timeAgo(item.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}