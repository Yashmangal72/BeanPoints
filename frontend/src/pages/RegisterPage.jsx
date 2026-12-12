import { useState } from 'react';
import { Link } from 'react-router-dom';

import AuthShell from '../components/AuthShell.jsx';
import { FormField, PasswordField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Same rule as the backend: 10-128 characters, at least one letter and one number
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{10,128}$/;

export default function RegisterPage() {
  const { register } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    inviteCode: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    // Invite codes are upper case; typing lower case just works
    const nextValue = name === 'inviteCode' ? value.toUpperCase() : value;
    setForm((previous) => ({ ...previous, [name]: nextValue }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const validate = () => {
    const found = {};
    if (!form.fullName.trim()) found.fullName = 'Full name is required';
    if (!form.email.trim()) found.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(form.email.trim())) found.email = 'Enter a valid email address';
    if (!form.password) found.password = 'Password is required';
    else if (!PASSWORD_PATTERN.test(form.password)) {
      found.password = 'Use at least 10 characters, with a letter and a number';
    }
    if (form.confirmPassword !== form.password) found.confirmPassword = 'Passwords do not match';
    if (!form.inviteCode.trim()) found.inviteCode = 'Ask your café owner for an invite code';
    return found;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      // On success the route guard sends us to the dashboard automatically
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        inviteCode: form.inviteCode.trim(),
      });
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error, 'Could not create the account. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      heroTitle="Join the Team"
      heroText="Create your staff account to manage café rewards."
      cardTitle="Create Account"
      cardSubtitle="Fill in your details"
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="form-alert" role="alert">
            {formError}
          </div>
        )}

        <FormField
          label="Full Name"
          id="fullName"
          name="fullName"
          autoComplete="name"
          placeholder="Alex Johnson"
          value={form.fullName}
          onChange={handleChange}
          error={errors.fullName}
          autoFocus
        />

        <FormField
          label="Email"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="alex@beancafe.com"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <PasswordField
          label="Password"
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          hint="At least 10 characters, with a letter and a number"
        />

        <PasswordField
          label="Confirm Password"
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="••••••••"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <FormField
          label="Invite Code"
          id="inviteCode"
          name="inviteCode"
          autoComplete="off"
          placeholder="XXXX-XXXX-XXXX"
          value={form.inviteCode}
          onChange={handleChange}
          error={errors.inviteCode}
          hint="Given to you by your café owner"
        />

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Register'}
        </button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </AuthShell>
  );
}