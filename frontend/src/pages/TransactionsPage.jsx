import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchTransactions } from '../api/transactionsApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import ExportButton from '../components/ExportButton.jsx';
import { SearchIcon } from '../components/Icons.jsx';
import Pagination from '../components/Pagination.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { csvDateTime, fetchAllRows, todayStamp } from '../utils/csv.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatDate, formatNumber, initialsOf } from '../utils/format.js';
import { transactionKind, transactionTypeLabel } from '../utils/labels.js';
import '../styles/members.css';
import '../styles/transactions.css';

const PAGE_SIZE = 15;

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'PURCHASE', label: 'Purchases' },
  { key: 'WELCOME', label: 'Welcome bonus' },
  { key: 'REDEMPTION', label: 'Redemptions' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'ADJUSTMENT', label: 'Adjustments' },
];

const formatTime = (value) =>
  new Date(value).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

// Every transaction matching the current search / type / dates, as CSV rows
async function loadTransactionsForExport(query) {
  const items = await fetchAllRows((page) => fetchTransactions({ ...query, page, size: 50 }));

  return {
    headers: ['Date', 'Member ID', 'Member', 'Type', 'Description', 'Points'],
    rows: items.map((t) => [
      csvDateTime(t.createdAt),
      t.memberId,
      t.memberName,
      transactionTypeLabel(t.type, t.description),
      t.description,
      t.pointsDelta,
    ]),
  };
}

const EMPTY_QUERY = { search: '', kind: 'ALL', from: '', to: '', page: 0 };

export default function TransactionsPage() {
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText.trim(), 350);

  const [query, setQuery] = useState(EMPTY_QUERY);
  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setQuery((q) => (q.search === debouncedSearch ? q : { ...q, search: debouncedSearch, page: 0 }));
  }, [debouncedSearch]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchTransactions({ ...query, size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, 'Could not load transactions.'));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  const setKind = (kind) => setQuery((q) => ({ ...q, kind, page: 0 }));
  const setFrom = (from) => setQuery((q) => ({ ...q, from, page: 0 }));
  const setTo = (to) => setQuery((q) => ({ ...q, to, page: 0 }));
  const setPage = (page) => setQuery((q) => ({ ...q, page }));

  const clearFilters = () => {
    setSearchText('');
    setQuery(EMPTY_QUERY);
  };

  const filtering = query.search !== '' || query.kind !== 'ALL' || query.from !== '' || query.to !== '';
  const first = result && result.totalElements > 0 ? result.page * result.size + 1 : 0;
  const last = result ? result.page * result.size + result.content.length : 0;

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Transactions</h1>
          <p>Every point earned, spent or expired across all members</p>
        </div>
        <ExportButton
          filename={`transactions-${todayStamp()}.csv`}
          load={() => loadTransactionsForExport(query)}
          disabled={!result || result.totalElements === 0}
        />
      </div>

      <div className="toolbar">
        <label className="search-box">
          <SearchIcon size={16} />
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by member name or phone..."
            aria-label="Search transactions"
          />
        </label>

        <label className="date-filter">
          <span>From</span>
          <input
            type="date"
            className="date-input"
            value={query.from}
            max={query.to || undefined}
            onChange={(event) => setFrom(event.target.value)}
          />
        </label>

        <label className="date-filter">
          <span>To</span>
          <input
            type="date"
            className="date-input"
            value={query.to}
            min={query.from || undefined}
            onChange={(event) => setTo(event.target.value)}
          />
        </label>
      </div>

      <div className="tier-tabs" role="tablist" aria-label="Filter by type">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={query.kind === tab.key}
            className={query.kind === tab.key ? 'tier-tab is-active' : 'tier-tab'}
            onClick={() => setKind(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : !result ? (
        <div className="skeleton skeleton-table" />
      ) : (
        <section className={loading ? 'card table-card is-refreshing' : 'card table-card'}>
          {result.content.length === 0 ? (
            <div className="table-empty">
              <p>{filtering ? 'No transactions match these filters.' : 'No transactions yet.'}</p>
              {filtering && (
                <button type="button" className="btn btn-primary btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Member</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th className="col-right">Points</th>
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
                      <td>
                        <span className={`type-pill type-${transactionKind(item.type, item.description)}`}>
                          {transactionTypeLabel(item.type, item.description)}
                        </span>
                      </td>
                      <td className="tx-description">{item.description}</td>
                      <td className="col-right">
                        <span className={item.pointsDelta >= 0 ? 'points-gain' : 'points-loss'}>
                          {item.pointsDelta >= 0 ? '+' : '-'}
                          {formatNumber(Math.abs(item.pointsDelta))}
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
                Showing {formatNumber(first)}–{formatNumber(last)} of {formatNumber(result.totalElements)}
              </span>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
            </div>
          )}
        </section>
      )}
    </>
  );
}