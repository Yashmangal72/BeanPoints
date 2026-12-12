import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { fetchMemberOverview } from '../api/membersApi.js';
import StatCard from '../components/dashboard/StatCard.jsx';
import ErrorBox from '../components/ErrorBox.jsx';
import AdjustPointsModal from '../components/members/AdjustPointsModal.jsx';
import HistoryTable from '../components/members/HistoryTable.jsx';
import {
  CalendarIcon,
  CartIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
} from '../components/members/MemberIcons.jsx';
import { CashIcon, GiftIcon, StarIcon } from '../components/StatIcons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../utils/errors.js';
import { formatAmount, formatDate, formatNumber, initialsOf, tierLabel } from '../utils/format.js';
import '../styles/members.css';

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'purchases', label: 'Purchases' },
  { key: 'redemptions', label: 'Redemptions' },
  { key: 'transactions', label: 'Transactions' },
];

export default function MemberDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canAdjust = user.role !== 'STAFF'; // only owners and managers can change balances

  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState('overview');
  const [adjusting, setAdjusting] = useState(false);

  // The form pages send us here with a message like "Member registered successfully."
  const [flash, setFlash] = useState(location.state?.flash || '');
  useEffect(() => {
    // Remove it from the browser history entry so a page refresh doesn't show it again
    if (location.state?.flash) navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError('');
    setNotFound(false);

    fetchMemberOverview(id)
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.response?.status === 404) setNotFound(true);
        else setError(getErrorMessage(err, 'Could not load this member.'));
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (notFound) {
    return (
      <div className="card empty-card">
        <p>This member does not exist.</p>
        <Link to="/members" className="btn btn-primary btn-sm">
          Back to members
        </Link>
      </div>
    );
  }
  if (error) return <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!overview) return <div className="skeleton skeleton-form" />;

  const { member } = overview;
  const tierClass = `tier-${member.tier.toLowerCase()}`;

  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/members">Members</Link>
        <span aria-hidden="true">›</span>
        <span>{member.fullName}</span>
      </nav>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
          <button type="button" className="flash-close" onClick={() => setFlash('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {/* ---------- Profile + tier ---------- */}
      <div className="profile-row">
        <section className="card profile-card">
          <span className="avatar avatar-lg">{initialsOf(member.fullName)}</span>
          <div className="profile-text">
            <h1>{member.fullName}</h1>
            <p className="muted">Member since {formatDate(member.createdAt)}</p>
            <ul className="profile-contacts">
              <li>
                <PhoneIcon size={15} /> {member.phone}
              </li>
              {member.email && (
                <li>
                  <MailIcon size={15} /> {member.email}
                </li>
              )}
              {member.dateOfBirth && (
                <li>
                  <CalendarIcon size={15} /> Born {formatDate(member.dateOfBirth)}
                </li>
              )}
            </ul>
          </div>
          <div className="profile-edit profile-actions">
            <Link to={`/purchases/new?member=${member.id}`} className="btn btn-primary btn-sm">
              <CartIcon size={14} /> Record Purchase
            </Link>
            {/* Opens the redeem page with this member already selected */}
            <Link to={`/redemptions/new?member=${member.id}`} className="btn btn-outline btn-sm">
              <GiftIcon size={14} /> Redeem
            </Link>
            {canAdjust && (
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setAdjusting(true)}>
                <StarIcon size={14} /> Adjust Points
              </button>
            )}
            <Link to={`/members/${member.id}/edit`} className="btn btn-outline btn-sm">
              <PencilIcon size={14} /> Edit
            </Link>
          </div>
        </section>

        <section className={`tier-card ${tierClass}`}>
          <div className="tier-card-top">
            <span className="tier-card-name">
              <StarIcon size={18} /> {tierLabel(member.tier)} Member
            </span>
          </div>
          <div className="tier-card-points">
            <strong>{formatNumber(member.pointsBalance)}</strong>
            <span>Points</span>
          </div>
          <div
            className="progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={overview.tierProgressPercent}
          >
            <span style={{ width: `${overview.tierProgressPercent}%` }} />
          </div>
          <small>
            {overview.nextTier
              ? `${formatNumber(overview.pointsToNextTier)} points to ${tierLabel(overview.nextTier)}`
              : 'Top tier reached'}
          </small>
        </section>
      </div>

      {/* ---------- Tabs ---------- */}
      <div className="tabs" role="tablist">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={tab === item.key ? 'tab is-active' : 'tab'}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="stat-grid">
            <StatCard
              icon={<CartIcon size={22} />}
              tone="green"
              value={formatNumber(overview.totalPurchases)}
              label="Total Purchases"
              sub={overview.lastPurchaseAt ? `Last visit ${formatDate(overview.lastPurchaseAt)}` : 'No visits yet'}
            />
            <StatCard
              icon={<CashIcon />}
              tone="amber"
              value={formatAmount(overview.totalSpent)}
              label="Total Spent"
            />
            <StatCard
              icon={<StarIcon />}
              tone="gold"
              value={formatNumber(overview.pointsEarned)}
              label="Points Earned"
            />
            <StatCard
              icon={<GiftIcon />}
              tone="red"
              value={formatNumber(overview.pointsRedeemed)}
              label="Points Redeemed"
              sub={`${formatNumber(overview.totalRedemptions)} redemption${overview.totalRedemptions === 1 ? '' : 's'}`}
            />
          </div>

          <div className="two-col">
            <section className="card panel">
              <div className="panel-head">
                <h3>Recent Purchases</h3>
              </div>
              <HistoryTable
                kind="purchases"
                memberId={member.id}
                size={5}
                compact
                onViewAll={() => setTab('purchases')}
              />
            </section>
            <section className="card panel">
              <div className="panel-head">
                <h3>Recent Redemptions</h3>
              </div>
              <HistoryTable
                kind="redemptions"
                memberId={member.id}
                size={5}
                compact
                onViewAll={() => setTab('redemptions')}
              />
            </section>
          </div>
        </>
      )}

      {tab !== 'overview' && (
        <section className="card panel">
          {/* key = remount (fresh page 0) when switching tabs or after an adjustment */}
          <HistoryTable key={`${tab}-${reloadKey}`} kind={tab} memberId={member.id} size={10} />
        </section>
      )}

      {adjusting && (
        <AdjustPointsModal
          member={member}
          onClose={() => setAdjusting(false)}
          onSaved={(result) => {
            setAdjusting(false);
            setFlash(
              `${result.pointsDelta > 0 ? 'Added' : 'Removed'} ${formatNumber(Math.abs(result.pointsDelta))} points. ` +
                `New balance: ${formatNumber(result.pointsBalance)}.`
            );
            setReloadKey((k) => k + 1); // reload the totals and history
          }}
        />
      )}
    </>
  );
}