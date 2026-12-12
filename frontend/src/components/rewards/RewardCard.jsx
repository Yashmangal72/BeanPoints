import { formatNumber } from '../../utils/format.js';
import RewardImage from './RewardImage.jsx';

export default function RewardCard({ reward, canManage = true, onEdit, onDelete }) {
  return (
    <article className={reward.active ? 'card reward-card' : 'card reward-card is-inactive'}>
      <RewardImage src={reward.imageUrl} alt={reward.name} />

      <div className="reward-body">
        <div className="reward-title-row">
          <h3 title={reward.name}>{reward.name}</h3>
          <span className={reward.active ? 'status-pill status-active' : 'status-pill status-inactive'}>
            {reward.active ? 'Active' : 'Inactive'}
          </span>
        </div>

        <p className="reward-points">{formatNumber(reward.pointsCost)} points</p>
        {reward.description && <p className="reward-desc">{reward.description}</p>}

        {canManage && (
          <div className="reward-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => onEdit(reward)}>
              Edit
            </button>
            <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => onDelete(reward)}>
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}