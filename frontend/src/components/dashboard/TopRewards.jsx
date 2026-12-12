import { CupIcon } from '../StatIcons.jsx';
import { formatNumber } from '../../utils/format.js';

export default function TopRewards({ items, days }) {
  return (
    <section className="card panel">
      <div className="panel-head">
        <h3>Top Rewards</h3>
        <span className="panel-note">Last {days} days</span>
      </div>

      {items.length === 0 ? (
        <p className="panel-empty">No rewards redeemed in this period.</p>
      ) : (
        <ul className="reward-list">
          {items.map((reward) => (
            <li key={reward.rewardId}>
              <span className="reward-thumb">
                <CupIcon size={22} />
              </span>
              <span className="reward-text">
                <strong>{reward.name}</strong>
                <small>
                  {formatNumber(reward.redemptions)} redemption{reward.redemptions === 1 ? '' : 's'}
                </small>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}