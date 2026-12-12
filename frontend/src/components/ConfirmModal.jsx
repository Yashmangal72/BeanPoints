import { useState } from 'react';

import { getErrorMessage } from '../utils/errors.js';
import Modal from './Modal.jsx';

// Asks "are you sure?" before a risky action.
// onConfirm should return a promise; if it throws, the message is shown here and the dialog stays open.
export default function ConfirmModal({ title, children, confirmLabel, busyLabel, danger = false, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const handleConfirm = async () => {
    setBusy(true);
    setProblem('');

    try {
      await onConfirm();
    } catch (err) {
      setProblem(getErrorMessage(err, 'Something went wrong. Please try again.'));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} busy={busy}>
      <div className="modal-body">
        {problem && (
          <div className="form-alert" role="alert">
            {problem}
          </div>
        )}
        <div className="modal-text">{children}</div>
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>
          Cancel
        </button>
        <button
          type="button"
          className={danger ? 'btn btn-danger' : 'btn btn-primary'}
          onClick={handleConfirm}
          disabled={busy}
        >
          {busy ? busyLabel || 'Please wait...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}