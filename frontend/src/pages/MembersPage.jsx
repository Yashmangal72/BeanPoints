import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchMembers, fetchTierCounts } from '../api/membersApi.js';
import ErrorBox from '../components/ErrorBox.jsx';
import ExportButton from '../components/ExportButton.jsx';
import { EyeIcon, SearchIcon } from '../components/Icons.jsx';
import { PencilIcon, PlusIcon } from '../components/members/MemberIcons.jsx';
import TierBadge from '../components/members/TierBadge.jsx';
import Pagination from '../components/Pagination.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { csvDate, csvDateTime, fetchAllRows, todayStamp } from '../utils/csv.js';
import { getErrorMessage } from '../utils/errors.js';
import { formatDate, formatNumber, initialsOf } from '../utils/format.js';
import '../styles/members.css';

const PAGE_SIZE = 10;

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'BRONZE', label: 'Bronze' },
  { key: 'SILVER', label: 'Silver' },
  { key: 'GOLD', label: 'Gold' },
  { key: 'PLATINUM', label: 'Platinum' },
];

const SORTS = [
  { key: 'newest', label: 'Newest first' },
  { key: 'oldest', label: 'Oldest first' },
  { key: 'name', label: 'Name A–Z' },
  { key: 'points', label: 'Most points' },
];

// Every member matching the current search / tier / sort, as CSV rows
async function loadMembersForExport(query) {
  const members = await fetchAllRows((page) => fetchMembers({ ...query, page, size: 50 }));

  return {
    headers: ['ID', 'Name', 'Phone', 'Email', 'Date of birth', 'Tier', 'Points balance', 'Lifetime points', 'Joined'],
    rows: members.map((m) => [
      m.id,
      m.fullName,
      m.phone,
      m.email,
      csvDate(m.dateOfBirth),
      m.tier,
      m.pointsBalance,
      m.lifetimePoints,
      csvDateTime(m.createdAt),
    ]),
  };
}

export default function MembersPage() {
  // What the person types, and the same text once they pause (so we don't call the API per keystroke)
  const [searchText, setSearchText] = useState('');
  const debouncedSearch = useDebounce(searchText.trim(), 350);

  // Everything that decides which members to load. One object, so changing a filter
  // and going back to page 0 happens in a single update (and a single request).
  const [query, setQuery] = useState({ search: '', tier: 'ALL', sort: 'newest', page: 0 });
  const [reloadKey, setReloadKey] = useState(0);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [counts, setCounts] = useState(null);

  // When the debounced search text changes, apply it and return to the first page
  useEffect(() => {
    setQuery((q) => (q.search === debouncedSearch ? q : { ...q, search: debouncedSearch, page: 0 }));
  }, [debouncedSearch]);

  // Load the members for the current query
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetchMembers({ ...query, size: PAGE_SIZE })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getErrorMessage(err, 'Could not load members.'));
        setLoading(false);
      });

    // If the filters change again quickly, ignore the older answer
    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  // Tier tab numbers (All 1,284 / Bronze 526 ...). If this fails the tabs just show no numbers.
  useEffect(() => {
    let cancelled = false;
    fetchTierCounts()
      .then((data) => {
        if (!cancelled) setCounts(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const setTier = (tier) => setQuery((q) => ({ ...q, tier, page: 0 }));
  const setSort = (sort) => setQuery((q) => ({ ...q, sort, page: 0 }));
  const setPage = (page) => setQuery((q) => ({ ...q, page }));
  const clearFilters = () => {
    setSearchText('');
    setQuery((q) => ({ ...q, search: '', tier: 'ALL', page: 0 }));
  };

  const filtering = query.search !== '' || query.tier !== 'ALL';
  const first = result && result.totalElements > 0 ? result.page * result.size + 1 : 0;
  const last = result ? result.page * result.size + result.content.length : 0;

  return (
    <>
      <div className="page-head page-head-row">
        <div>
          <h1>Members</h1>
          <p>Manage your café members</p>
        </div>
        <div className="page-head-actions">
          <ExportButton
            filename={`members-${todayStamp()}.csv`}
            load={() => loadMembersForExport(query)}
            disabled={!result || result.totalElements === 0}
          />
          <Link to="/members/new" className="btn btn-primary">
            <PlusIcon size={16} /> Add Member
          </Link>
        </div>
      </div>

      <div className="toolbar">
        <label className="search-box">
          <SearchIcon size={16} />
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search by name, phone or email..."
            aria-label="Search members"
          />
        </label>

        <select
          className="select"
          value={query.sort}
          onChange={(event) => setSort(event.target.value)}
          aria-label="Sort members"
        >
          {SORTS.map((sort) => (
            <option key={sort.key} value={sort.key}>
              {sort.label}
            </option>
          ))}
        </select>
      </div>

      <div className="tier-tabs" role="tablist" aria-label="Filter by tier">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={query.tier === tab.key}
            className={query.tier === tab.key ? 'tier-tab is-active' : 'tier-tab'}
            onClick={() => setTier(tab.key)}
          >
            {tab.label}
            {counts && <span className="tier-tab-count">{formatNumber(counts[tab.key])}</span>}
          </button>
        ))}
      </div>

      {error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !result ? (
        <div className="skeleton skeleton-table" />
      ) : (
        <section className={loading ? 'card table-card is-refreshing' : 'card table-card'}>
          {result.content.length === 0 ? (
            <div className="table-empty">
              {filtering ? (
                <>
                  <p>No members match your search.</p>
                  <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
                    Clear filters
                  </button>
                </>
              ) : (
                <>
                  <p>No members yet. Add your first member to get started.</p>
                  <Link to="/members/new" className="btn btn-primary btn-sm">
                    Add Member
                  </Link>
                </>
              )}
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="col-num">#</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th className="col-email">Email</th>
                    <th>Tier</th>
                    <th className="col-right">Points</th>
                    <th className="col-join">Join Date</th>
                    <th className="col-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.content.map((member, index) => (
                    <tr key={member.id}>
                      <td className="col-num">{first + index}</td>
                      <td>
                        <Link to={`/members/${member.id}`} className="member-cell">
                          <span className="avatar avatar-sm">{initialsOf(member.fullName)}</span>
                          <span className="member-name">{member.fullName}</span>
                        </Link>
                      </td>
                      <td>{member.phone}</td>
                      <td className="col-email">{member.email || <span className="muted">—</span>}</td>
                      <td>
                        <TierBadge tier={member.tier} />
                      </td>
                      <td className="col-right">{formatNumber(member.pointsBalance)}</td>
                      <td className="col-join">{formatDate(member.createdAt)}</td>
                      <td className="col-right">
                        <span className="row-actions">
                          <Link
                            to={`/members/${member.id}`}
                            className="icon-link"
                            aria-label={`View ${member.fullName}`}
                            title="View"
                          >
                            <EyeIcon size={16} />
                          </Link>
                          <Link
                            to={`/members/${member.id}/edit`}
                            className="icon-link"
                            aria-label={`Edit ${member.fullName}`}
                            title="Edit"
                          >
                            <PencilIcon size={16} />
                          </Link>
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
                Showing {formatNumber(first)}–{formatNumber(last)} of {formatNumber(result.totalElements)} members
              </span>
              <Pagination page={result.page} totalPages={result.totalPages} onChange={setPage} />
            </div>
          )}
        </section>
      )}
    </>
  );
}