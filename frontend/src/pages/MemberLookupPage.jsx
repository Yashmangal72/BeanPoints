import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { lookupMember } from '../api/publicApi.js';
import Logo from '../components/Logo.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { formatDate, formatNumber, tierLabel } from '../utils/format.js';
import '../styles/lookup.css';

// The result clears itself so a member's points are not left on a shared screen
const CLEAR_AFTER_SECONDS = 90;

const todayText = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export default function MemberLookupPage() {
  const [phone, setPhone] = useState('');
  const [dob, setDob] = useState('');
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(CLEAR_AFTER_SECONDS);

  const reset = () => {
    setResult(null);
    setPhone('');
    setDob('');
    setErrors({});
    setAlert('');
  };

  // Count down while a result is on screen, then clear it
  useEffect(() => {
    if (!result) return undefined;

    setSecondsLeft(CLEAR_AFTER_SECONDS);
    const timer = setInterval(() => {
      setSecondsLeft((left) => {
        if (left <= 1) {
          clearInterval(timer);
          setResult(null);
          setPhone('');
          setDob('');
          return CLEAR_AFTER_SECONDS;
        }
        return left - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [result]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (!/^[6-9]\d{9}$/.test(phone)) found.phone = 'Enter your 10-digit mobile number';
    if (!dob) found.dateOfBirth = 'Enter your date of birth';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    setAlert('');

    try {
      setResult(await lookupMember({ phone, dateOfBirth: dob }));
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setAlert(getErrorMessage(err, 'Something went wrong. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lookup-page">
      <header className="lookup-top">
        <Logo />
      </header>

      <main className="lookup-main">
        {!result ? (
          <section className="card lookup-card">
            <h1>Check your points</h1>
            <p className="muted">Enter your mobile number and date of birth to see your BeanPoints.</p>

            <form onSubmit={handleSubmit} noValidate>
              {alert && (
                <div className="form-alert" role="alert">
                  {alert}
                </div>
              )}

              <div className="field">
                <label htmlFor="lookup-phone">Mobile number</label>
                <input
                  id="lookup-phone"
                  className={errors.phone ? 'input input-error' : 'input'}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value.replace(/\D/g, '').slice(0, 10));
                    setErrors((current) => ({ ...current, phone: undefined }));
                  }}
                  aria-invalid={errors.phone ? 'true' : 'false'}
                  disabled={loading}
                />
                {errors.phone && <p className="field-error">{errors.phone}</p>}
              </div>

              <div className="field">
                <label htmlFor="lookup-dob">Date of birth</label>
                <input
                  id="lookup-dob"
                  type="date"
                  className={errors.dateOfBirth ? 'input input-error' : 'input'}
                  max={todayText()}
                  value={dob}
                  onChange={(event) => {
                    setDob(event.target.value);
                    setErrors((current) => ({ ...current, dateOfBirth: undefined }));
                  }}
                  aria-invalid={errors.dateOfBirth ? 'true' : 'false'}
                  disabled={loading}
                />
                {errors.dateOfBirth && <p className="field-error">{errors.dateOfBirth}</p>}
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Checking...' : 'Check my points'}
              </button>
            </form>

            <p className="lookup-foot">
              No date of birth on file? Ask at the counter and we will add it. Café staff can{' '}
              <Link to="/login">log in here</Link>.
            </p>
          </section>
        ) : (
          <>
            <section className={`tier-card tier-${result.tier.toLowerCase()} lookup-hero`}>
              <p className="lookup-hello">Hi, {result.fullName.split(' ')[0]}!</p>
              <div className="tier-card-points">
                <strong>{formatNumber(result.pointsBalance)}</strong>
                <span>Points</span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={result.tierProgressPercent}
              >
                <span style={{ width: `${result.tierProgressPercent}%` }} />
              </div>
              <small>
                {tierLabel(result.tier)} member ·{' '}
                {result.nextTier
                  ? `${formatNumber(result.pointsToNextTier)} points to ${tierLabel(result.nextTier)}`
                  : 'Top tier reached'}
              </small>
            </section>

            {result.expiringPoints30Days > 0 && (
              <div className="lookup-expiry" role="status">
                <strong>{formatNumber(result.expiringPoints30Days)} points</strong> expire in the next 30 days, the
                first on {formatDate(result.firstExpiryDate)}. Use them before then!
              </div>
            )}

            <section className="card lookup-section">
              <h2>Rewards you can get</h2>
              {result.rewards.length === 0 ? (
                <p className="muted">No rewards are available right now.</p>
              ) : (
                <ul className="lookup-list">
                  {result.rewards.map((reward) => (
                    <li key={reward.id}>
                      <span className="lookup-item-text">
                        <strong>{reward.name}</strong>
                        <small>
                          {formatNumber(reward.pointsCost)} points
                          {reward.canAfford
                            ? ''
                            : ` · ${formatNumber(reward.pointsCost - result.pointsBalance)} more to go`}
                        </small>
                      </span>
                      {reward.canAfford && <span className="lookup-ready">Ready to claim</span>}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card lookup-section">
              <h2>Recent activity</h2>
              {result.recentActivity.length === 0 ? (
                <p className="muted">Nothing yet. Your first purchase will show up here.</p>
              ) : (
                <ul className="lookup-list">
                  {result.recentActivity.map((item, index) => (
                    <li key={`${item.createdAt}-${index}`}>
                      <span className="lookup-item-text">
                        <strong>{item.label}</strong>
                        <small>{formatDate(item.createdAt)}</small>
                      </span>
                      <span className={item.pointsDelta >= 0 ? 'points-gain' : 'points-loss'}>
                        {item.pointsDelta >= 0 ? '+' : '-'}
                        {formatNumber(Math.abs(item.pointsDelta))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="lookup-done">
              <button type="button" className="btn btn-outline" onClick={reset}>
                Done
              </button>
              <p className="muted">This screen clears in {secondsLeft}s</p>
            </div>
          </>
        )}
      </main>
    </div>
  );
}