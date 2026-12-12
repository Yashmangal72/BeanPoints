import { useEffect, useState } from 'react';

import { FormField, PasswordField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { initialsOf } from '../utils/format.js';
import '../styles/members.css';
import '../styles/profile.css';

const titleCase = (text = '') => text.charAt(0) + text.slice(1).toLowerCase();

const ROLE_ABOUT = {
  OWNER: 'Full access, including staff and invites.',
  MANAGER: 'Members, purchases, redemptions and rewards.',
  STAFF: 'Members, purchases and redemptions.',
};

// Same rule as the backend: 10-128 characters with a letter and a number
const rulesFor = (password) => [
  { label: 'At least 10 characters', met: password.length >= 10 },
  { label: 'Contains a letter', met: /[A-Za-z]/.test(password) },
  { label: 'Contains a number', met: /\d/.test(password) },
];

const EMPTY_FORM = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function ProfilePage() {
  const { user, changePassword } = useAuth();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(''), 6000);
    return () => clearTimeout(timer);
  }, [flash]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    if (alert) setAlert('');
  };

  const rules = rulesFor(form.newPassword);
  const allRulesMet = rules.every((rule) => rule.met);

  const validate = () => {
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password';
    if (!form.newPassword) found.newPassword = 'Enter a new password';
    else if (!allRulesMet) found.newPassword = 'Use at least 10 characters, with a letter and a number';
    else if (form.newPassword === form.currentPassword) found.newPassword = 'Choose a password you have not used here';
    if (form.confirmPassword !== form.newPassword) found.confirmPassword = 'Passwords do not match';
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
      await changePassword(form.currentPassword, form.newPassword);
      setForm(EMPTY_FORM);
      setFlash('Password changed. You were signed out on every other device.');
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setAlert(getErrorMessage(err, 'Could not change the password. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Profile</h1>
        <p>Your account and password</p>
      </div>

      {user.mustChangePassword && (
        <div className="form-alert" role="alert">
          For security, please set a new password before you continue.
        </div>
      )}

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
        </div>
      )}

      <div className="account-layout">
        <section className="card account-card">
          <span className="avatar avatar-xl">{initialsOf(user.fullName)}</span>
          <h2>{user.fullName}</h2>
          <p className="muted">{user.email}</p>
          <span className={`role-badge role-badge-${user.role.toLowerCase()}`}>{titleCase(user.role)}</span>
          <p className="account-about">{ROLE_ABOUT[user.role]}</p>
          <p className="account-note">To change your name or email, ask the café owner.</p>
        </section>

        <section className="card">
          <h3>Change Password</h3>

          <form onSubmit={handleSubmit} noValidate>
            {alert && (
              <div className="form-alert" role="alert">
                {alert}
              </div>
            )}

            <PasswordField
              label="Current Password"
              id="currentPassword"
              name="currentPassword"
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={handleChange}
              error={errors.currentPassword}
              disabled={saving}
            />

            <PasswordField
              label="New Password"
              id="newPassword"
              name="newPassword"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={handleChange}
              error={errors.newPassword}
              disabled={saving}
            />

            <ul className="rule-list" aria-label="Password requirements">
              {rules.map((rule) => (
                <li key={rule.label} className={rule.met ? 'is-met' : ''}>
                  <span aria-hidden="true">{rule.met ? '✓' : '○'}</span> {rule.label}
                </li>
              ))}
            </ul>

            <PasswordField
              label="Confirm New Password"
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              disabled={saving}
            />

            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Update Password'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}