import { useState } from 'react';

import { adjustMemberPoints } from '../../api/membersApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { formatNumber } from '../../utils/format.js';
import Modal from '../Modal.jsx';
import '../../styles/adjustments.css';

const MAX_POINTS = 100000;
const MAX_REASON = 200;

// One-tap reasons, so common corrections are quick to log
const QUICK_REASONS = {
  add: ['Goodwill bonus', 'Birthday bonus', 'Promotion'],
  remove: ['Wrong amount entered', 'Duplicate entry', 'Bonus given by mistake'],
};

/*
 * Lets a manager or owner add or remove points with a reason.
 *   member  -> { id, fullName, pointsBalance }
 *   onSaved -> called with the backend result after a successful change
 */
export default function AdjustPointsModal({ member, onClose, onSaved }) {
  const [mode, setMode] = useState('add'); // 'add' | 'remove'
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);

  const points = Number(amount) || 0;
  const newBalance = member.pointsBalance + (mode === 'add' ? points : -points);

  const clearError = (name) => {
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    if (alert) setAlert('');
  };

  const handleAmountChange = (event) => {
    // Digits only, so "5a0" or "-5" can never be typed (the toggle sets the sign)
    setAmount(event.target.value.replace(/\D/g, '').slice(0, 6));
    clearError('points');
  };

  const handleReasonChange = (event) => {
    setReason(event.target.value);
    clearError('reason');
  };

  const validate = () => {
    const found = {};

    if (!points) found.points = 'Enter a number of points greater than zero';
    else if (points > MAX_POINTS) found.points = 'You can adjust at most 100,000 points at a time';
    else if (mode === 'remove' && points > member.pointsBalance) {
      found.points = `${member.fullName} only has ${formatNumber(member.pointsBalance)} points`;
    }

    if (!reason.trim()) found.reason = 'Please give a reason';

    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setAlert('');

    try {
      const result = await adjustMemberPoints(member.id, {
        points: mode === 'add' ? points : -points,
        reason: reason.trim(),
      });
      onSaved(result);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setAlert(getErrorMessage(err, 'Could not adjust the points. Please try again.'));
      setSaving(false);
    }
  };

  return (
    <Modal title="Adjust Points" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <p className="modal-text">
            <strong>{member.fullName}</strong> currently has <strong>{formatNumber(member.pointsBalance)}</strong>{' '}
            points.
          </p>

          <div className="segmented" role="group" aria-label="Adjustment type">
            <button
              type="button"
              className={mode === 'add' ? 'segmented-btn is-add is-active' : 'segmented-btn is-add'}
              aria-pressed={mode === 'add'}
              onClick={() => setMode('add')}
              disabled={saving}
            >
              + Add points
            </button>
            <button
              type="button"
              className={mode === 'remove' ? 'segmented-btn is-remove is-active' : 'segmented-btn is-remove'}
              aria-pressed={mode === 'remove'}
              onClick={() => setMode('remove')}
              disabled={saving}
            >
              − Remove points
            </button>
          </div>

          <div className="field">
            <label htmlFor="adjust-points">Points *</label>
            <input
              id="adjust-points"
              className={errors.points ? 'input input-error' : 'input'}
              inputMode="numeric"
              value={amount}
              onChange={handleAmountChange}
              placeholder="50"
              autoComplete="off"
              aria-invalid={errors.points ? 'true' : 'false'}
              disabled={saving}
            />
            {errors.points && <p className="field-error">{errors.points}</p>}
          </div>

          <div className="field">
            <label htmlFor="adjust-reason">Reason *</label>
            <textarea
              id="adjust-reason"
              className={errors.reason ? 'input input-error textarea' : 'input textarea'}
              value={reason}
              onChange={handleReasonChange}
              placeholder="Why are you changing this balance?"
              rows={2}
              maxLength={MAX_REASON}
              aria-invalid={errors.reason ? 'true' : 'false'}
              disabled={saving}
            />
            {errors.reason ? (
              <p className="field-error">{errors.reason}</p>
            ) : (
              <p className="field-hint char-count">
                {reason.length}/{MAX_REASON} · shown in the member&apos;s history
              </p>
            )}

            <div className="reason-chips">
              {QUICK_REASONS[mode].map((text) => (
                <button
                  key={text}
                  type="button"
                  className="reason-chip"
                  onClick={() => {
                    setReason(text);
                    clearError('reason');
                  }}
                  disabled={saving}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          {points > 0 && (
            <div className="adjust-preview" aria-live="polite">
              <span>New balance</span>
              <strong className={newBalance < 0 ? 'is-negative' : ''}>{formatNumber(newBalance)} points</strong>
            </div>
          )}

          <p className="field-hint">
            {mode === 'add'
              ? 'Added points expire like normal earned points. The tier does not change.'
              : 'Points are taken from those closest to expiring. The tier does not change.'}
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button
            type="submit"
            className={mode === 'remove' ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={saving}
          >
            {saving ? 'Saving...' : mode === 'remove' ? 'Remove Points' : 'Add Points'}
          </button>
        </div>
      </form>
    </Modal>
  );
}