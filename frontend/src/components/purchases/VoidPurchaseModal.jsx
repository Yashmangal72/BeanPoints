import { useEffect, useState } from 'react';

import { fetchVoidPreview, voidPurchase } from '../../api/purchasesApi.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { formatAmount, formatNumber } from '../../utils/format.js';
import Modal from '../Modal.jsx';
import '../../styles/adjustments.css';
import '../../styles/void.css';

const MAX_REASON = 150;
const QUICK_REASONS = ['Wrong amount entered', 'Duplicate entry', 'Customer cancelled'];

/*
 * Confirms and records the void of one purchase.
 *   purchase -> the row from the purchases list ({ id, memberName, amount, ... })
 *   onVoided -> called with the backend result once it is done
 */
export default function VoidPurchaseModal({ purchase, onClose, onVoided }) {
  const [preview, setPreview] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);

  // Ask the server what would happen, so the warning shows real numbers
  useEffect(() => {
    let cancelled = false;

    fetchVoidPreview(purchase.id)
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Could not check this purchase.'));
      });

    return () => {
      cancelled = true;
    };
  }, [purchase.id]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!reason.trim()) {
      setFieldError('Please give a reason');
      return;
    }

    setSaving(true);
    setAlert('');

    try {
      onVoided(await voidPurchase(purchase.id, reason.trim()));
    } catch (err) {
      const fields = getFieldErrors(err);
      if (fields.reason) setFieldError(fields.reason);
      else setAlert(getErrorMessage(err, 'Could not void this purchase. Please try again.'));
      setSaving(false);
    }
  };

  const blocked = loadError || preview?.alreadyVoided;

  return (
    <Modal title="Void Purchase" onClose={onClose} busy={saving}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {(alert || loadError) && (
            <div className="form-alert" role="alert">
              {alert || loadError}
            </div>
          )}

          <p className="modal-text">
            Void the <strong>{formatAmount(purchase.amount)}</strong> purchase by <strong>{purchase.memberName}</strong>?
            It stays in the history, marked as voided, and no longer counts as revenue.
          </p>

          {!preview && !loadError && <div className="skeleton void-skeleton" />}

          {preview?.alreadyVoided && <p className="field-hint">This purchase was already voided.</p>}

          {preview && !preview.alreadyVoided && (
            <div className="void-summary" aria-live="polite">
              <div>
                <span>Points from this purchase</span>
                <strong>{formatNumber(preview.pointsEarned)}</strong>
              </div>
              <div>
                <span>Taken back from the balance</span>
                <strong className="void-minus">-{formatNumber(preview.pointsRemovable)}</strong>
              </div>
              {preview.pointsAlreadyUsed > 0 && (
                <p className="void-note">
                  {formatNumber(preview.pointsAlreadyUsed)} points were already spent or have expired, so they stay as
                  they are. The balance never goes below zero.
                </p>
              )}
              <p className="void-note">The member&apos;s tier is not lowered.</p>
            </div>
          )}

          {!blocked && (
            <div className="field">
              <label htmlFor="void-reason">Reason *</label>
              <textarea
                id="void-reason"
                className={fieldError ? 'input input-error textarea' : 'input textarea'}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setFieldError('');
                }}
                rows={2}
                maxLength={MAX_REASON}
                placeholder="Why is this purchase being voided?"
                aria-invalid={fieldError ? 'true' : 'false'}
                disabled={saving}
              />
              {fieldError ? (
                <p className="field-error">{fieldError}</p>
              ) : (
                <p className="field-hint char-count">
                  {reason.length}/{MAX_REASON}
                </p>
              )}

              <div className="reason-chips">
                {QUICK_REASONS.map((text) => (
                  <button
                    key={text}
                    type="button"
                    className="reason-chip"
                    onClick={() => {
                      setReason(text);
                      setFieldError('');
                    }}
                    disabled={saving}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            {blocked ? 'Close' : 'Cancel'}
          </button>
          {!blocked && (
            <button type="submit" className="btn btn-danger" disabled={saving || !preview}>
              {saving ? 'Voiding...' : 'Void Purchase'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
}