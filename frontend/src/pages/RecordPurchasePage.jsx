import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { fetchMember } from '../api/membersApi.js';
import { fetchEarningRules, recordPurchase } from '../api/purchasesApi.js';
import { FormField } from '../components/FormField.jsx';
import TierBadge from '../components/members/TierBadge.jsx';
import MemberPicker from '../components/purchases/MemberPicker.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { formatAmount, formatNumber, tierLabel } from '../utils/format.js';
import { calculatePoints, formatMultiplier, sanitizeAmount, toPaise } from '../utils/points.js';
import '../styles/purchases.css';
import { ReceiptIcon } from '../components/Icons.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';

export default function RecordPurchasePage() {
  const [searchParams] = useSearchParams();
  const presetMemberId = searchParams.get('member'); // set by the "Record Purchase" button on a member's page

  const [member, setMember] = useState(null);
  const [amount, setAmount] = useState('');
  const [rules, setRules] = useState(null);
  const [rulesFailed, setRulesFailed] = useState(false);

  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null); // the saved purchase, once recorded

  const [showReceipt, setShowReceipt] = useState(false);
  
  // How points are earned (for the live preview)
  useEffect(() => {
    let cancelled = false;
    fetchEarningRules()
      .then((data) => {
        if (!cancelled) setRules(data);
      })
      .catch(() => {
        if (!cancelled) setRulesFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Opened from a member's page: pick that member automatically
  useEffect(() => {
    if (!presetMemberId) return undefined;
    let cancelled = false;
    fetchMember(presetMemberId)
      .then((data) => {
        if (!cancelled) setMember(data);
      })
      .catch(() => {}); // not found / failed: the person can search instead
    return () => {
      cancelled = true;
    };
  }, [presetMemberId]);

  // Without a chosen member the tier is unknown, so the preview shows the base rate only
  const result = calculatePoints(amount, rules, member ? member.tier : 'BRONZE');
  const points = result ? result.total : null;
  const hasAmount = toPaise(amount) !== null && toPaise(amount) > 0;
  const rate = rules ? `${formatNumber(rules.pointsPerBlock)} points per ₹${formatNumber(rules.amountPerBlock)}` : '';
  const minimum = rules ? formatAmount(Number(rules.minPurchaseAmount)) : '';

  const handleMemberChange = (picked) => {
    setMember(picked);
    if (errors.member) setErrors((current) => ({ ...current, member: undefined }));
    if (alert) setAlert('');
  };

  const handleAmountChange = (event) => {
    setAmount(sanitizeAmount(event.target.value));
    if (errors.amount) setErrors((current) => ({ ...current, amount: undefined }));
    if (alert) setAlert('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (!member) found.member = 'Select a member first';
    if (!hasAmount) found.amount = 'Enter an amount greater than zero';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setAlert('');

    try {
      const saved = await recordPurchase({ memberId: member.id, amount: Number(amount) });
      setDone(saved);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (fieldErrors.amount || fieldErrors.memberId) {
        setErrors({ amount: fieldErrors.amount, member: fieldErrors.memberId });
      } else {
        setAlert(getErrorMessage(err, 'Could not record the purchase. Please try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const startAnother = () => {
    setDone(null);
    setShowReceipt(false);
    setMember(null);
    setAmount('');
    setErrors({});
    setAlert('');
  };

  // ---------- Success screen ----------
  if (done) {
    return (
      <>
        <div className="page-head">
          <h1>Record New Purchase</h1>
          <p>Add a purchase and automatically calculate points</p>
        </div>

        <section className="card success-card" role="status">
          <span className="success-icon" aria-hidden="true">
            ✓
          </span>
          <h2>Purchase recorded</h2>
          <p>
            {formatAmount(done.amount)} for <strong>{done.memberName}</strong>
          </p>
          <p className="success-points">
            {done.pointsEarned > 0 ? `+${formatNumber(done.pointsEarned)} points added` : 'No points earned for this amount'}
          </p>
          <p className="muted">New balance: {formatNumber(done.pointsBalance)} points</p>

          <div className="form-actions success-actions">
            <button type="button" className="btn btn-primary" onClick={startAnother}>
              Record Another Purchase
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setShowReceipt(true)}>
              <ReceiptIcon size={16} /> Receipt
            </button>
            <Link to={`/members/${done.memberId}`} className="btn btn-outline">
              View Member
            </Link>
            <Link to="/purchases" className="btn btn-outline">
              All Purchases
            </Link>
          </div>
        </section>
        {showReceipt && <ReceiptModal kind="purchase" data={done} showBalance onClose={() => setShowReceipt(false)} />}
      </>
    );
  }

  // ---------- Form ----------
  const balanceAfter = member && points !== null ? member.pointsBalance + points : null;

  return (
    <>
      <div className="page-head">
        <h1>Record New Purchase</h1>
        <p>Add a purchase and automatically calculate points</p>
      </div>

      <form className="purchase-layout" onSubmit={handleSubmit} noValidate>
        <div className="purchase-main">
          {alert && (
            <div className="form-alert" role="alert">
              {alert}
            </div>
          )}

          <section className="card">
            <h3>Member Details</h3>
            <MemberPicker value={member} onChange={handleMemberChange} error={errors.member} disabled={saving} />
          </section>

          <section className="card">
            <h3>Purchase Details</h3>
            <FormField
              label="Order Amount (₹) *"
              id="amount"
              name="amount"
              inputMode="decimal"
              value={amount}
              onChange={handleAmountChange}
              error={errors.amount}
              placeholder="0.00"
              autoComplete="off"
              autoFocus={Boolean(presetMemberId)}
              disabled={saving}
            />
          </section>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Recording...' : 'Record Purchase'}
            </button>
            <Link to="/purchases" className="btn btn-outline">
              Cancel
            </Link>
          </div>
        </div>

        <aside className="card points-card">
          <h3>Points Calculation</h3>

          {rulesFailed ? (
            <p className="muted">The points preview is unavailable. Points are still calculated when you save.</p>
          ) : (
            <>
              <dl className="points-lines">
                <div>
                  <dt>Rate</dt>
                  <dd>{rate || '—'}</dd>
                </div>
                <div>
                  <dt>Minimum spend</dt>
                  <dd>{minimum || '—'}</dd>
                </div>
                <div>
                  <dt>Order amount</dt>
                  <dd>{hasAmount ? formatAmount(Number(amount)) : '—'}</dd>
                </div>
                <div>
                  <dt>Base points</dt>
                  <dd>{result ? formatNumber(result.base) : '—'}</dd>
                </div>
                {member && (
                  <div>
                    <dt>
                      {tierLabel(member.tier)} bonus ({formatMultiplier(result?.multiplier ?? 1)})
                    </dt>
                    <dd>{result ? `+${formatNumber(result.bonus)}` : '—'}</dd>
                  </div>
                )}
                {member && (
                  <div>
                    <dt>Current balance</dt>
                    <dd>{formatNumber(member.pointsBalance)}</dd>
                  </div>
                )}
              </dl>

              <div className="points-total">
                <span>Total Points to Add</span>
                <strong>{points === null ? '—' : `+${formatNumber(points)}`}</strong>
              </div>

              {balanceAfter !== null && (
                <p className="points-after">
                  New balance: <strong>{formatNumber(balanceAfter)}</strong> points <TierBadge tier={member.tier} />
                </p>
              )}

              {result?.belowMinimum && (
                <p className="form-note">
                  Purchases below {formatAmount(Number(rules.minPurchaseAmount))} don&apos;t earn points. You can still
                  record this one.
                </p>
              )}

              <p className="points-note">
                These points are added to the member&apos;s account automatically
                {rules ? ` and expire ${rules.expiryDays} days after the purchase.` : '.'}
              </p>
            </>
          )}
        </aside>
      </form>
    </>
  );
}