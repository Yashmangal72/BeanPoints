import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { fetchMember } from '../api/membersApi.js';
import { redeemReward } from '../api/redemptionsApi.js';
import { fetchRewards } from '../api/rewardsApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import TierBadge from '../components/members/TierBadge.jsx';
import MemberPicker from '../components/purchases/MemberPicker.jsx';
import RewardPicker from '../components/redemptions/RewardPicker.jsx';
import { getErrorMessage, getFieldErrors } from '../utils/errors.js';
import { formatNumber } from '../utils/format.js';
import '../styles/members.css';
import '../styles/purchases.css';
import '../styles/rewards.css';
import '../styles/redemptions.css';
import { ReceiptIcon } from '../components/Icons.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';

export default function RedeemRewardPage() {
  const [searchParams] = useSearchParams();
  const presetMemberId = searchParams.get('member');

  const [member, setMember] = useState(null);
  const [reward, setReward] = useState(null);
  const [rewards, setRewards] = useState(null);
  const [rewardsError, setRewardsError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(null);
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setRewardsError('');

    fetchRewards()
      .then((data) => {
        if (!cancelled) setRewards(data.filter((item) => item.active));
      })
      .catch((err) => {
        if (!cancelled) setRewardsError(getErrorMessage(err, 'Could not load rewards.'));
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!presetMemberId) return undefined;
    let cancelled = false;

    fetchMember(presetMemberId)
      .then((data) => {
        if (!cancelled) setMember(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [presetMemberId]);

  const handleMemberChange = (picked) => {
    setMember(picked);
    if (picked && reward && reward.pointsCost > picked.pointsBalance) setReward(null);
    if (errors.member) setErrors((current) => ({ ...current, member: undefined }));
    if (alert) setAlert('');
  };

  const handleRewardChange = (picked) => {
    setReward(picked);
    if (errors.reward) setErrors((current) => ({ ...current, reward: undefined }));
    if (alert) setAlert('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (!member) found.member = 'Select a member first';
    if (!reward) found.reward = 'Choose a reward';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setAlert('');

    try {
      const saved = await redeemReward({ memberId: member.id, rewardId: reward.id });
      setDone(saved);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (fieldErrors.memberId || fieldErrors.rewardId) {
        setErrors({ member: fieldErrors.memberId, reward: fieldErrors.rewardId });
      } else {
        setAlert(getErrorMessage(err, 'Could not redeem the reward. Please try again.'));
      }

      fetchMember(member.id)
        .then((fresh) => {
          setMember(fresh);
          if (reward.pointsCost > fresh.pointsBalance) setReward(null);
        })
        .catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  const startAnother = () => {
    setDone(null);
    setShowReceipt(false);
    setMember(null);
    setReward(null);
    setErrors({});
    setAlert('');
    setReloadKey((key) => key + 1);
  };

  if (done) {
    return (
      <>
        <div className="page-head">
          <h1>Redeem Reward</h1>
          <p>Spend a member&apos;s points on a reward</p>
        </div>

        <section className="card success-card" role="status">
          <span className="success-icon" aria-hidden="true">
            ✓
          </span>
          <h2>Reward redeemed</h2>
          <p>
            <strong>{done.rewardName}</strong> for <strong>{done.memberName}</strong>
          </p>
          <p className="success-points loss-text">-{formatNumber(done.pointsSpent)} points</p>
          <p className="muted">New balance: {formatNumber(done.pointsBalance)} points</p>

          <div className="form-actions success-actions">
            <button type="button" className="btn btn-primary" onClick={startAnother}>
              Redeem Another
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setShowReceipt(true)}>
            <ReceiptIcon size={16} /> Receipt
            </button>
            <Link to={`/members/${done.memberId}`} className="btn btn-outline">
              View Member
            </Link>
            <Link to="/redemptions" className="btn btn-outline">
              All Redemptions
            </Link>
          </div>
        </section>
          {showReceipt && <ReceiptModal kind="redemption" data={done} showBalance onClose={() => setShowReceipt(false)} />}
      </>
    );
  }

  const balanceAfter = member && reward ? member.pointsBalance - reward.pointsCost : null;

  return (
    <>
      <div className="page-head">
        <h1>Redeem Reward</h1>
        <p>Spend a member&apos;s points on a reward</p>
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
            <h3>Choose Reward</h3>
            {rewardsError ? (
              <ErrorBox message={rewardsError} onRetry={() => setReloadKey((key) => key + 1)} />
            ) : !rewards ? (
              <div className="skeleton skeleton-form" />
            ) : (
              <RewardPicker
                rewards={rewards}
                member={member}
                value={reward}
                onChange={handleRewardChange}
                error={errors.reward}
                disabled={saving}
              />
            )}
          </section>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving || !rewards}>
              {saving ? 'Redeeming...' : 'Redeem Reward'}
            </button>
            <Link to="/redemptions" className="btn btn-outline">
              Cancel
            </Link>
          </div>
        </div>

        <aside className="card points-card">
          <h3>Redemption Summary</h3>

          <dl className="points-lines">
            <div>
              <dt>Member</dt>
              <dd>{member ? member.fullName : '—'}</dd>
            </div>
            <div>
              <dt>Reward</dt>
              <dd>{reward ? reward.name : '—'}</dd>
            </div>
            {member && (
              <div>
                <dt>Current balance</dt>
                <dd>{formatNumber(member.pointsBalance)}</dd>
              </div>
            )}
          </dl>

          <div className="points-total">
            <span>Points to Redeem</span>
            <strong>{reward ? `-${formatNumber(reward.pointsCost)}` : '—'}</strong>
          </div>

          {balanceAfter !== null && (
            <p className="points-after">
              New balance: <strong>{formatNumber(balanceAfter)}</strong> points <TierBadge tier={member.tier} />
            </p>
          )}

          <p className="form-note">
            Expired points cannot be spent, so the final balance check happens when you redeem.
          </p>
        </aside>
      </form>
    </>
  );
}