import { useEffect, useState } from 'react';

import { fetchRewards } from '../api/rewardsApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import { PlusIcon } from '../components/members/MemberIcons.jsx';
import DeleteRewardModal from '../components/rewards/DeleteRewardModal.jsx';
import RewardCard from '../components/rewards/RewardCard.jsx';
import RewardFormModal from '../components/rewards/RewardFormModal.jsx';
import { getErrorMessage } from '../utils/errors.js';
import '../styles/members.css';
import '../styles/rewards.css';

// Keep the list in the same order the backend uses: cheapest first
const byCost = (a, b) => a.pointsCost - b.pointsCost || a.id - b.id;

export default function RewardsPage() {
  const { user } = useAuth();
  // The backend only lets OWNER and MANAGER change rewards, so STAFF just browse
  const canManage = user.role !== 'STAFF';

  const [rewards, setRewards] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [formFor, setFormFor] = useState(null); // 'new' | a reward being edited | null
  const [deleting, setDeleting] = useState(null); // the reward in the delete dialog
  const [flash, setFlash] = useState('');

  useEffect(() => {
    let cancelled = false;
    setError('');

    fetchRewards()
      .then((data) => {
        if (!cancelled) setRewards(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load rewards.'));
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // The flash message fades away on its own
  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(''), 4000);
    return () => clearTimeout(timer);
  }, [flash]);

  const handleSaved = (saved, wasEdit) => {
    setRewards((current) => {
      const rest = current.filter((item) => item.id !== saved.id);
      return [...rest, saved].sort(byCost);
    });
    setFormFor(null);
    setFlash(wasEdit ? 'Reward updated.' : 'Reward added.');
  };

  const handleDeleted = (reward) => {
    setRewards((current) => current.filter((item) => item.id !== reward.id));
    setDeleting(null);
    setFlash(`"${reward.name}" was deleted.`);
  };

  const handleDeactivated = (saved) => {
    setRewards((current) => current.map((item) => (item.id === saved.id ? saved : item)));
    setDeleting(null);
    setFlash(`"${saved.name}" is now inactive.`);
  };

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Rewards</h1>
          <p>Manage available rewards for members</p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary" onClick={() => setFormFor('new')}>
            <PlusIcon size={16} /> Add Reward
          </button>
        )}
      </div>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
        </div>
      )}

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !rewards ? (
        <div className="reward-grid" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <div key={n} className="skeleton skeleton-reward" />
          ))}
        </div>
      ) : rewards.length === 0 ? (
        <section className="card table-empty">
          <p>
            {canManage
              ? 'No rewards yet. Add your first reward so members have something to redeem their points for.'
              : 'No rewards yet. A manager can add some.'}
          </p>
          {canManage && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setFormFor('new')}>
              Add Reward
            </button>
          )}
        </section>
      ) : (
        <div className="reward-grid">
          {rewards.map((reward) => (
            <RewardCard
              key={reward.id}
              reward={reward}
              canManage={canManage}
              onEdit={setFormFor}
              onDelete={setDeleting}
            />
          ))}
        </div>
      )}

      {formFor && (
        <RewardFormModal
          reward={formFor === 'new' ? null : formFor}
          onClose={() => setFormFor(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <DeleteRewardModal
          reward={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={handleDeleted}
          onDeactivated={handleDeactivated}
        />
      )}
    </>
  );
}