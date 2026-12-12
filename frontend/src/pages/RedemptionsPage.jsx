import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchRedemptions } from '../api/redemptionsApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import ExportButton from '../components/ExportButton.jsx';
import { PlusIcon } from '../components/members/MemberIcons.jsx';
import Pagination from '../components/Pagination.jsx';
import { csvDateTime, fetchAllRows, todayStamp } from '../utils/csv.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatDate, formatNumber, initialsOf } from '../utils/format.js';
import '../styles/members.css';
import '../styles/redemptions.css';
import { ReceiptIcon } from '../components/Icons.jsx';
import ReceiptModal from '../components/ReceiptModal.jsx';

const PAGE_SIZE = 10;

const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

// Every redemption, newest first, as CSV rows
async function loadRedemptionsForExport() {
  const items = await fetchAllRows((page) => fetchRedemptions({ page, size: 50 }));

  return {
    headers: ['Receipt no.', 'Date', 'Member ID', 'Member', 'Reward', 'Points spent'],
    rows: items.map((r) => [
      `R-${String(r.id).padStart(6, '0')}`,
      csvDateTime(r.createdAt),
      r.memberId,
      r.memberName,
      r.rewardName,
      r.pointsSpent,
    ]),
  };
}

export default function RedemptionsPage() {
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [receipt, setReceipt] = useState(null); // the redemption shown in the receipt dialog

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchRedemptions({ page, size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, 'Could not load redemptions.'));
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
          <h1>Redemptions</h1>
          <p>Every reward your members have redeemed</p>
        </div>
        <div className="page-head-actions">
          <ExportButton
            filename={`redemptions-${todayStamp()}.csv`}
            load={loadRedemptionsForExport}
            disabled={!result || result.totalElements === 0}
          />
          <Link to="/redemptions/new" className="btn btn-primary">
            <PlusIcon size={16} /> Redeem Reward
          </Link>
        </div>
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : !result ? (
        <div className="skeleton skeleton-table" />
      ) : (
        <section className={loading ? 'card table-card is-refreshing' : 'card table-card'}>
          {result.content.length === 0 ? (
            <div className="table-empty">
              <p>No redemptions yet. Redeem the first reward for a member.</p>
              <Link to="/redemptions/new" className="btn btn-primary btn-sm">
                Redeem Reward
              </Link>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Reward</th>
                    <th className="col-right">Points Spent</th>
                    <th aria-label="Receipt" />
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {formatDate(item.createdAt)}
                        <span className="muted"> · {formatTime(item.createdAt)}</span>
                      </td>
                      <td>
                        <Link to={`/members/${item.memberId}`} className="member-cell">
                          <span className="avatar avatar-sm">{initialsOf(item.memberName)}</span>
                          <span className="member-name">{item.memberName}</span>
                        </Link>
                      </td>
                      <td>{item.rewardName}</td>
                      <td className="col-right">
                        <span className="points-spent">-{formatNumber(item.pointsSpent)}</span>
                      </td>
                      <td className="col-right">
                        <button
                          type="button"
                          className="icon-link"
                          onClick={() => setReceipt(item)}
                          aria-label={`Receipt for ${item.memberName}`}
                          title="View receipt"
                        >
                          <ReceiptIcon size={17} />
                        </button>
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
                {formatNumber(result.totalElements)} redemption{result.totalElements === 1 ? '' : 's'} in total
              </span>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
            </div>
          )}
        </section>
      )}
      {receipt && <ReceiptModal kind="redemption" data={receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}