import { useEffect, useState } from 'react';

import {
  fetchMemberPurchases,
  fetchMemberRedemptions,
  fetchMemberTransactions,
} from '../../api/membersApi.js';
import { getErrorMessage } from '../../utils/errors.js';
import { formatAmount, formatDate, formatNumber } from '../../utils/format.js';
import ErrorBox from '../ErrorBox.jsx';
import Pagination from '../Pagination.jsx';
import { transactionTypeLabel } from '../../utils/labels.js';
import '../../styles/void.css';


const signed = (n) => `${n >= 0 ? '+' : '-'}${formatNumber(Math.abs(n))}`;
const pointsClass = (n) => (n >= 0 ? 'points-gain' : 'points-loss');

// One config per kind of history: where to load it, its columns, and the empty message.
const KINDS = {
  purchases: {
    load: fetchMemberPurchases,
    empty: 'No purchases yet.',
    columns: [
      {
        key: 'date',
        label: 'Date',
        render: (row) => (
          <>
            {formatDate(row.createdAt)}
            {row.voided && <span className="void-pill">Voided</span>}
          </>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        render: (row) => <span className={row.voided ? 'void-strike' : undefined}>{formatAmount(row.amount)}</span>,
      },
      {
        key: 'points',
        label: 'Points Earned',
        render: (row) => (
          <span className={row.voided ? 'void-strike' : 'points-gain'}>+{formatNumber(row.pointsEarned)}</span>
        ),
      },
    ],
  },
  redemptions: {
    load: fetchMemberRedemptions,
    empty: 'No redemptions yet.',
    columns: [
      { key: 'date', label: 'Date', render: (row) => formatDate(row.createdAt) },
      { key: 'reward', label: 'Reward', render: (row) => row.rewardName },
      {
        key: 'points',
        label: 'Points',
        render: (row) => <span className="points-loss">-{formatNumber(row.pointsSpent)}</span>,
      },
    ],
  },
  transactions: {
    load: fetchMemberTransactions,
    empty: 'No point transactions yet.',
    columns: [
      { key: 'date', label: 'Date', render: (row) => formatDate(row.createdAt) },
      { key: 'type', label: 'Type', render: (row) => transactionTypeLabel(row.type, row.description) },
      {
        key: 'points',
        label: 'Points',
        render: (row) => <span className={pointsClass(row.pointsDelta)}>{signed(row.pointsDelta)}</span>,
      },
      { key: 'description', label: 'Description', render: (row) => row.description },
    ],
  },
};

/*
 * A small table of one member's purchases, redemptions or point transactions.
 *   compact  -> first `size` rows only, with a "View All" link (Overview tab)
 *   otherwise -> full table with page buttons (the Purchases / Redemptions / Transactions tabs)
 */
export default function HistoryTable({ kind, memberId, size = 10, compact = false, onViewAll }) {
  const config = KINDS[kind];

  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError('');

    config
      .load(memberId, { page, size })
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load this list.'));
      });

    return () => {
      cancelled = true;
    };
  }, [config, memberId, page, size, reloadKey]);

  if (error) return <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />;
  if (!result) return <div className="skeleton skeleton-table" />;

  return (
    <div>
      {result.content.length === 0 ? (
        <p className="panel-empty">{config.empty}</p>
      ) : (
        <div className="table-scroll">
          <table className="data-table data-table-sm">
            <thead>
              <tr>
                {config.columns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {result.content.map((row) => (
                <tr key={row.id} className={row.voided ? 'is-voided' : undefined}>
                  {config.columns.map((column) => (
                    <td key={column.key}>{column.render(row)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {compact && result.totalElements > size && (
        <div className="history-more">
          <button type="button" className="link-btn" onClick={onViewAll}>
            View All →
          </button>
        </div>
      )}

      {!compact && <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />}
    </div>
  );
}