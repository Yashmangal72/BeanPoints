import RewardImage from '../rewards/RewardImage.jsx';
import { formatNumber } from '../../utils/format.js';

export default function RewardPicker({ rewards, member, value, onChange, error, disabled = false }) {
  if (rewards.length === 0) {
    return <p className="muted">There are no active rewards. Add or activate a reward first.</p>;
  }

  return (
    <div>
      <div className="reward-options" role="radiogroup" aria-label="Reward">
        {rewards.map((reward) => {
          const shortBy = member ? reward.pointsCost - member.pointsBalance : 0;
          const locked = shortBy > 0;
          const selected = value?.id === reward.id;
          const className = ['reward-option', selected ? 'is-selected' : '', locked ? 'is-locked' : '']
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={reward.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={className}
              onClick={() => onChange(reward)}
              disabled={disabled || locked}
            >
              <RewardImage src={reward.imageUrl} alt="" className="reward-thumb" />
              <span className="reward-option-text">
                <strong>{reward.name}</strong>
                <span className="muted">{formatNumber(reward.pointsCost)} points</span>
                {locked && <small className="reward-need">Needs {formatNumber(shortBy)} more points</small>}
              </span>
              <span className="reward-radio" aria-hidden="true" />
            </button>
          );
        })}
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}