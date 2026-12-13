import { Link } from 'react-router-dom';

import { formatDate, formatNumber, initialsOf } from '../../utils/format.js';

// "today" / "tomorrow" / "in 12 days", counted in calendar days
function expiresIn(value) {
  const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((startOfDay(new Date(value)) - startOfDay(new Date())) / 86400000);

  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

// "5 members" / "1 member"
const membersText = (count) => `${formatNumber(count)} member${count === 1 ? '' : 's'}`;

export default function ExpiringSoon({ data }) {
  const empty = data.points30Days === 0;

  return (
    <section className="card panel">
      <div className="panel-head">
        <h3>Points Expiring Soon</h3>
        <span className="panel-note">Not yet expired</span>
      </div>

      <div className="expiry-tiles">
        <div className="expiry-tile">
          <span className="expiry-label">Next 7 days</span>
          <strong>{formatNumber(data.points7Days)}</strong>
          <small>points · {membersText(data.members7Days)}</small>
        </div>
        <div className="expiry-tile">
          <span className="expiry-label">Next 30 days</span>
          <strong>{formatNumber(data.points30Days)}</strong>
          <small>points · {membersText(data.members30Days)}</small>
        </div>
      </div>

      {empty ? (
        <p className="panel-empty">No points are due to expire in the next 30 days.</p>
      ) : (
        <ul className="insight-list">
          {data.soonest.map((item) => (
            <li key={item.memberId}>
              <span className="avatar avatar-sm">{initialsOf(item.memberName)}</span>
              <span className="insight-text">
                <Link to={`/members/${item.memberId}`} className="insight-name">
                  {item.memberName}
                </Link>
                <small>
                  First expiry {expiresIn(item.firstExpiry)} · {formatDate(item.firstExpiry)}
                </small>
              </span>
              <span className="insight-value expiring">{formatNumber(item.points)} pts</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}