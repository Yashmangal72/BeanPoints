import { useState } from 'react';

import { createInvite } from '../../api/staffApi.js';
import Modal from '../Modal.jsx';
import { getErrorMessage } from '../../utils/errors.js';
import { formatDate } from '../../utils/format.js';

const ROLES = [
  { value: 'STAFF', label: 'Staff', hint: 'Members, purchases and redemptions' },
  { value: 'MANAGER', label: 'Manager', hint: 'Everything Staff can do, plus rewards' },
];

const EXPIRY_OPTIONS = [1, 3, 7, 14, 30];

// Two steps in one dialog: choose the role and expiry, then show the code once.
export default function CreateInviteModal({ onClose, onCreated }) {
  const [role, setRole] = useState('STAFF');
  const [days, setDays] = useState(7);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState('');
  const [invite, setInvite] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setAlert('');

    try {
      const created = await createInvite({ role, expiresInDays: days });
      setInvite(created);
      onCreated();
    } catch (err) {
      setAlert(getErrorMessage(err, 'Could not create the invite. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(invite.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (e.g. non-secure page); the code is still selectable on screen
      setAlert('Could not copy automatically. Select the code and copy it by hand.');
    }
  };

  if (invite) {
    return (
      <Modal title="Invite created" onClose={onClose}>
        <div className="modal-body">
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <p className="modal-text">
            Share this code with the new <strong>{invite.role.toLowerCase()}</strong>. It works once and expires on{' '}
            {formatDate(invite.expiresAt)}.
          </p>

          <div className="invite-code" aria-label="Invite code">
            {invite.code}
          </div>

          <p className="form-note">
            This is the only time the code is shown. They sign up at <strong>{window.location.origin}/register</strong>.
          </p>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={handleCopy}>
            {copied ? 'Copied ✓' : 'Copy Code'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="Create Invite" onClose={onClose} busy={saving}>
      <form onSubmit={handleCreate}>
        <div className="modal-body">
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <fieldset className="role-options">
            <legend>Role</legend>
            {ROLES.map((option) => (
              <label key={option.value} className={role === option.value ? 'role-option is-selected' : 'role-option'}>
                <input
                  type="radio"
                  name="invite-role"
                  value={option.value}
                  checked={role === option.value}
                  onChange={() => setRole(option.value)}
                  disabled={saving}
                />
                <span>
                  <strong>{option.label}</strong>
                  <small>{option.hint}</small>
                </span>
              </label>
            ))}
          </fieldset>

          <div className="field">
            <label htmlFor="invite-days">Code expires after</label>
            <select
              id="invite-days"
              className="select"
              value={days}
              onChange={(event) => setDays(Number(event.target.value))}
              disabled={saving}
            >
              {EXPIRY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option} {option === 1 ? 'day' : 'days'}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Creating...' : 'Create Invite'}
          </button>
        </div>
      </form>
    </Modal>
  );
}