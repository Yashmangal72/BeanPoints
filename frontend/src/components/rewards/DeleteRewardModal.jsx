import { useState } from 'react';

import { deleteReward, updateReward } from '../../api/rewardsApi.js';
import Modal from '../Modal.jsx';
import { getErrorMessage } from '../../utils/errors.js';

// Asks before deleting. A reward that was already redeemed cannot be deleted (the
// backend says so with 409); then we offer to mark it inactive instead.
export default function DeleteRewardModal({ reward, onClose, onDeleted, onDeactivated }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(''); // message from the backend
  const [canDeactivate, setCanDeactivate] = useState(false);

  const handleDelete = async () => {
    setBusy(true);
    setProblem('');

    try {
      await deleteReward(reward.id);
      onDeleted(reward);
    } catch (err) {
      setProblem(getErrorMessage(err, 'Could not delete the reward. Please try again.'));
      // 409 = the reward is part of redemption history
      setCanDeactivate(err?.response?.status === 409 && reward.active);
      setBusy(false);
    }
  };

  const handleDeactivate = async () => {
    setBusy(true);

    try {
      const saved = await updateReward(reward.id, {
        name: reward.name,
        description: reward.description ?? '',
        pointsCost: reward.pointsCost,
        imageUrl: reward.imageUrl ?? '',
        active: false,
      });
      onDeactivated(saved);
    } catch (err) {
      setProblem(getErrorMessage(err, 'Could not update the reward. Please try again.'));
      setCanDeactivate(false);
      setBusy(false);
    }
  };

  return (
    <Modal title="Delete reward?" onClose={onClose} busy={busy}>
      <div className="modal-body">
        {problem ? (
          <div className="form-alert" role="alert">
            {problem}
          </div>
        ) : (
          <p className="modal-text">
            <strong>{reward.name}</strong> will be removed from your rewards. This cannot be undone.
          </p>
        )}
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
          {problem ? 'Close' : 'Cancel'}
        </button>

        {canDeactivate ? (
          <button type="button" className="btn btn-primary" onClick={handleDeactivate} disabled={busy}>
            {busy ? 'Saving...' : 'Mark Inactive'}
          </button>
        ) : (
          !problem && (
            <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={busy}>
              {busy ? 'Deleting...' : 'Delete'}
            </button>
          )
        )}
      </div>
    </Modal>
  );
}