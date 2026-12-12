import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { createMember, fetchMember, updateMember } from '../api/membersApi.js';
import { fetchEarningRules } from '../api/purchasesApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import { FormField } from '../components/FormField.jsx';
import { UserIcon } from '../components/members/MemberIcons.jsx';
import TierBadge from '../components/members/TierBadge.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { formatNumber } from '../utils/format.js';
import '../styles/members.css';

const PHONE_PATTERN = /^[6-9]\d{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const todayIso = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

// Same rules as the backend, so mistakes show up before anything is sent.
function validate(form) {
  const errors = {};
  const name = form.fullName.trim();

  if (!name) errors.fullName = 'Full name is required';
  else if (name.length > 100) errors.fullName = 'Full name must not exceed 100 characters';

  if (!form.phone.trim()) errors.phone = 'Phone number is required';
  else if (!PHONE_PATTERN.test(form.phone.trim())) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number (starts with 6-9)';
  }

  const email = form.email.trim();
  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Email must be valid';
  else if (email.length > 150) errors.email = 'Email must not exceed 150 characters';

  if (form.dateOfBirth && form.dateOfBirth > todayIso()) {
    errors.dateOfBirth = 'Date of birth cannot be in the future';
  }

  return errors;
}

/*
 * One page for both "Add Member" (/members/new) and "Edit Member" (/members/:id/edit).
 * The URL decides: if it has an :id we are editing.
 */
export default function MemberFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({ fullName: '', phone: '', email: '', dateOfBirth: '' });
  const [member, setMember] = useState(null); // the member being edited
  const [loadState, setLoadState] = useState(isEdit ? 'loading' : 'ready'); // loading | ready | notfound | error
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);
  const [welcomeBonus, setWelcomeBonus] = useState(null); // points a new member starts with

  // Edit mode: load the member and fill the form
  useEffect(() => {
    if (!isEdit) return undefined;
    let cancelled = false;
    setLoadState('loading');

    fetchMember(id)
      .then((data) => {
        if (cancelled) return;
        setMember(data);
        setForm({
          fullName: data.fullName ?? '',
          phone: data.phone ?? '',
          email: data.email ?? '',
          dateOfBirth: data.dateOfBirth ?? '',
        });
        setLoadState('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status === 404) {
          setLoadState('notfound');
        } else {
          setLoadError(getErrorMessage(err, 'Could not load this member.'));
          setLoadState('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEdit, reloadKey]);

    // Add mode: ask the backend how many welcome points a new member gets
  useEffect(() => {
      if (isEdit) return undefined;
      let cancelled = false;
      fetchEarningRules()
        .then((rules) => {
          if (!cancelled) setWelcomeBonus(rules.welcomeBonusPoints);
        })
        .catch(() => {}); // the note below just falls back to a general message
      return () => {
        cancelled = true;
      };
    }, [isEdit]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    // Phone: digits only, at most 10
    const next = name === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;

    setForm((current) => ({ ...current, [name]: next }));
    // Clear the message for this field as soon as the person edits it
    if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
    if (alert) setAlert('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      dateOfBirth: form.dateOfBirth || null,
    };

    setSaving(true);
    setAlert('');

    try {
      const saved = isEdit ? await updateMember(id, payload) : await createMember(payload);
      navigate(`/members/${saved.id}`, {
        state: { flash: isEdit ? 'Member details updated.' : 'Member registered successfully.' },
      });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      const message = getErrorMessage(err, 'Could not save the member. Please try again.');

      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else if (err?.response?.status === 409) {
        // "A member with this phone number already exists" -> show it under the phone field
        const lower = message.toLowerCase();
        if (lower.includes('phone')) setErrors({ phone: message });
        else if (lower.includes('email')) setErrors({ email: message });
        else setAlert(message);
      } else {
        setAlert(message);
      }
      setSaving(false);
    }
  };

  const backTo = isEdit ? `/members/${id}` : '/members';

  if (loadState === 'loading') {
    return <div className="skeleton skeleton-form" />;
  }
  if (loadState === 'notfound') {
    return (
      <div className="card empty-card">
        <p>This member does not exist.</p>
        <Link to="/members" className="btn btn-primary btn-sm">
          Back to members
        </Link>
      </div>
    );
  }
  if (loadState === 'error') {
    return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  return (
    <>
      <div className="page-head">
        <h1>{isEdit ? 'Edit Member' : 'Register New Member'}</h1>
        <p>{isEdit ? `Update the details of ${member.fullName}` : 'Add a new customer to the loyalty program'}</p>
      </div>

      <div className="form-layout">
        <form className="card form-card" onSubmit={handleSubmit} noValidate>
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <div className="form-grid">
            <FormField
              label="Full Name *"
              id="fullName"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              error={errors.fullName}
              placeholder="Enter customer name"
              maxLength={100}
              autoComplete="off"
              autoFocus
            />
            <FormField
              label="Phone Number *"
              id="phone"
              name="phone"
              type="tel"
              inputMode="numeric"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              placeholder="10-digit mobile number"
              autoComplete="off"
            />
            <FormField
              label="Email"
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={errors.email}
              placeholder="Enter email (optional)"
              maxLength={150}
              autoComplete="off"
            />
            <FormField
              label="Date of Birth"
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={handleChange}
              error={errors.dateOfBirth}
              max={todayIso()}
              hint="Optional"
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Member'}
            </button>
            <Link to={backTo} className="btn btn-outline">
              Cancel
            </Link>
          </div>
        </form>

        <aside className="card form-aside">
          <span className="aside-icon">
            <UserIcon size={26} />
          </span>
          {isEdit ? (
            <>
              <p>
                <TierBadge tier={member.tier} /> &nbsp;{formatNumber(member.pointsBalance)} points
              </p>
              <p className="muted">Points and tier change automatically with purchases and redemptions.</p>
            </>
          ) : (
                        <p>
                          {welcomeBonus === null
                            ? 'This member starts on the Bronze tier with a welcome bonus.'
                            : welcomeBonus > 0
                              ? `This member will start on the Bronze tier with ${formatNumber(welcomeBonus)} welcome points.`
                              : 'This member will start with 0 points on the Bronze tier.'}
                        </p>
          )}
        </aside>
      </div>
    </>
  );
}