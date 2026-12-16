import { useState } from 'react';
import { Link } from 'react-router-dom';

import AuthShell from '../components/AuthShell.jsx';
import { FormField, PasswordField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showForgotNote, setShowForgotNote] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  const validate = () => {
    const found = {};
    if (!form.email.trim()) found.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(form.email.trim())) found.email = 'Enter a valid email address';
    if (!form.password) found.password = 'Password is required';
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
      await login(form.email.trim(), form.password);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setFormError(getErrorMessage(error, 'Login failed. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      heroTitle={
        <>
          Turn every sip
          <br />
          into rewards
        </>
      }
      heroText="A loyalty program that brings people back."
      cardTitle="Welcome Back"
      cardSubtitle="Login to your staff account"
    >
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="form-alert" role="alert">
            {formError}
          </div>
        )}

        <FormField
          label="Email"
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="staff@beancafe.com"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          autoFocus
        />

        <PasswordField
          label="Password"
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          rightLabel={
            <button
              type="button"
              className="link-btn"
              onClick={() => setShowForgotNote((shown) => !shown)}
            >
              Forgot password?
            </button>
          }
        />

        {showForgotNote && (
          <p className="form-note">Please ask your café owner to reset your password.</p>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Login'}
        </button>
      </form>

      <p className="auth-switch">
        Don&apos;t have an account? <Link to="/register">Register</Link>
      </p>
      <p className="auth-switch">
        Are you a member? <Link to="/lookup">Check your points</Link>
      </p>
    </AuthShell>
  );
}