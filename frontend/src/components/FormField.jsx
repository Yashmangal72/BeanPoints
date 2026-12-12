import { useState } from 'react';

import { EyeIcon, EyeOffIcon } from './Icons.jsx';

/*
 * A label + input + error message, so every form looks the same.
 * Pass any normal <input> props (type, value, onChange, placeholder...).
 */
export function FormField({ label, id, error, hint, rightLabel, ...inputProps }) {
  return (
    <div className="field">
      <div className="field-label-row">
        <label htmlFor={id}>{label}</label>
        {rightLabel}
      </div>
      <input
        id={id}
        className={error ? 'input input-error' : 'input'}
        aria-invalid={error ? 'true' : 'false'}
        {...inputProps}
      />
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}

/* Same as FormField, with a show/hide eye button. */
export function PasswordField({ label, id, error, hint, rightLabel, ...inputProps }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field">
      <div className="field-label-row">
        <label htmlFor={id}>{label}</label>
        {rightLabel}
      </div>
      <div className="input-wrap">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className={error ? 'input input-error has-toggle' : 'input has-toggle'}
          aria-invalid={error ? 'true' : 'false'}
          {...inputProps}
        />
        <button
          type="button"
          className="input-toggle"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
        </button>
      </div>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}