import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchPurchases } from '../api/purchasesApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import ExportButton from '../components/ExportButton.jsx';
import { PlusIcon } from '../components/members/MemberIcons.jsx';
import Pagination from '../components/Pagination.jsx';
import { csvDateTime, fetchAllRows, todayStamp } from '../utils/csv.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatAmount, formatDate, formatNumber, initialsOf } from '../utils/format.js';
import '../styles/members.css';
import '../styles/purchases.css';
import { ReceiptIcon } from '../components/Icons.jsx';
import VoidPurchaseModal from '../components/purchases/VoidPurchaseModal.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import '../styles/void.css';

const PAGE_SIZE = 10;

// Small "stop" icon for the void button
function VoidIcon({ size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m5.6 5.6 12.8 12.8" />
    </svg>
  );
}

// "2026-11-07T10:30:00" -> "10:30 AM"
const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

// Every purchase, newest first, as CSV rows
async function loadPurchasesForExport() {
  const purchases = await fetchAllRows((page) => fetchPurchases({ page, size: 50 }));

  return {
    headers: ['Receipt no.', 'Date', 'Member ID', 'Member', 'Amount (INR)', 'Points earned'],
    rows: purchases.map((p) => [
      `P-${String(p.id).padStart(6, '0')}`,
      csvDateTime(p.createdAt),
      p.memberId,
      p.memberName,
      p.amount,
      p.pointsEarned,
    ]),
  };
}

export default function PurchasesPage() {
  const { user } = useAuth();
  const canVoid = user.role !== 'STAFF'; // only owners and managers can void

  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [receipt, setReceipt] = useState(null); // the purchase shown in the receipt dialog
  const [voiding, setVoiding] = useState(null); // the purchase being voided
  const [flash, setFlash] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchPurchases({ page, size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, 'Could not load purchases.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, reloadKey]);

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Purchases</h1>
          <p>Every purchase recorded at your café</p>
        </div>
        <div className="page-head-actions">
          <ExportButton
            filename={`purchases-${todayStamp()}.csv`}
            load={loadPurchasesForExport}
            disabled={!result || result.totalElements === 0}
          />
          <Link to="/purchases/new" className="btn btn-primary">
            <PlusIcon size={16} /> Record Purchase
          </Link>
        </div>
      </div>

      {flash && (
        <div className="flash" role="status">
          <span>{flash}</span>
          <button type="button" className="flash-close" onClick={() => setFlash('')} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !result ? (
        <div className="skeleton skeleton-table" />
      ) : (
        <section className={loading ? 'card table-card is-refreshing' : 'card table-card'}>
          {result.content.length === 0 ? (
            <div className="table-empty">
              <p>No purchases yet. Record the first one to start earning points.</p>
              <Link to="/purchases/new" className="btn btn-primary btn-sm">
                Record Purchase
              </Link>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th className="col-right">Amount</th>
                    <th className="col-right">Points Earned</th>
                    <th aria-label="Receipt" />
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((purchase) => (
                    <tr key={purchase.id} className={purchase.voided ? 'is-voided' : undefined}>
                      <td>
                        {formatDate(purchase.createdAt)}
                        <span className="muted"> · {formatTime(purchase.createdAt)}</span>
                        {purchase.voided && (
                          <span className="void-pill" title={purchase.voidReason || undefined}>
                            Voided
                          </span>
                        )}
                      </td>

                      <td>
                        <Link to={`/members/${purchase.memberId}`} className="member-cell">
                          <span className="avatar avatar-sm">
                            {initialsOf(purchase.memberName)}
                          </span>
                          <span className="member-name">{purchase.memberName}</span>
                        </Link>
                      </td>

                      <td className="col-right">
                        <span className="void-strike">{formatAmount(purchase.amount)}</span>
                      </td>

                      <td className="col-right">
                        <span className={purchase.voided ? 'void-strike' : 'points-gain'}>
                          +{formatNumber(purchase.pointsEarned)}
                        </span>
                      </td>

                      {/* Receipt and void buttons */}
                      <td className="col-right">
                        <span className="row-actions">
                        <button
                          type="button"
                          className="icon-link"
                          onClick={() => setReceipt(purchase)}
                          aria-label={`Receipt for ${purchase.memberName}`}
                          title="View receipt"
                        >
                          <ReceiptIcon size={17} />
                        </button>
                        {canVoid && !purchase.voided && (
                          <button
                            type="button"
                            className="icon-link icon-danger"
                            onClick={() => setVoiding(purchase)}
                            aria-label={`Void purchase by ${purchase.memberName}`}
                            title="Void purchase"
                          >
                            <VoidIcon />
                          </button>
                        )}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {result.totalElements > 0 && (
            <div className="table-footer">
              <span className="muted">
                {formatNumber(result.totalElements)} purchase{result.totalElements === 1 ? '' : 's'} in total
              </span>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
            </div>
          )}
        </section>
      )}
      {receipt && <ReceiptModal kind="purchase" data={receipt} onClose={() => setReceipt(null)} />}

      {voiding && (
        <VoidPurchaseModal
          purchase={voiding}
          onClose={() => setVoiding(null)}
          onVoided={(result) => {
            setVoiding(null);
            setFlash(
              `Purchase voided. ${formatNumber(result.pointsRemoved)} points were taken back from ${result.memberName}. ` +
                `New balance: ${formatNumber(result.pointsBalance)}.`
            );
            setReloadKey((k) => k + 1);
          }}
        />
      )}
    </>
  );
}