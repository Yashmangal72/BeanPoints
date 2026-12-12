import { useEffect, useRef, useState } from 'react';

import { fetchMembers } from '../../api/membersApi.js';
import { SearchIcon } from '../Icons.jsx';
import TierBadge from '../members/TierBadge.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import { formatNumber, initialsOf } from '../../utils/format.js';

/*
 * Search for a member by name, phone or email and pick one.
 *   value    -> the chosen member (or null)
 *   onChange -> called with the member when one is picked, with null when "Change" is clicked
 */
export default function MemberPicker({ value, onChange, error, disabled = false }) {
  const [text, setText] = useState('');
  const debounced = useDebounce(text.trim(), 300);

  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // highlighted row, for the arrow keys
  const boxRef = useRef(null);

  // Search whenever the person pauses typing
  useEffect(() => {
    if (value || debounced === '') {
      setResults([]);
      setStatus('idle');
      return undefined;
    }

    let cancelled = false;
    setStatus('loading');

    fetchMembers({ search: debounced, tier: 'ALL', sort: 'name', page: 0, size: 6 })
      .then((data) => {
        if (cancelled) return;
        setResults(data.content);
        setActive(0);
        setStatus('done');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, value]);

  // Close the list when clicking anywhere outside the picker
  useEffect(() => {
    const onDocumentClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocumentClick);
    return () => document.removeEventListener('mousedown', onDocumentClick);
  }, []);

  const choose = (member) => {
    setText('');
    setOpen(false);
    onChange(member);
  };

  const handleKeyDown = (event) => {
    if (!open || results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault(); // don't submit the form
      choose(results[active]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  // A member is chosen: show their card instead of the search box
  if (value) {
    return (
      <div className="picked-member">
        <span className="avatar">{initialsOf(value.fullName)}</span>
        <div className="picked-text">
          <strong>{value.fullName}</strong>
          <span className="muted">{value.phone}</span>
        </div>
        <div className="picked-points">
          <TierBadge tier={value.tier} />
          <span>{formatNumber(value.pointsBalance)} points</span>
        </div>
        {!disabled && (
          <button type="button" className="link-btn" onClick={() => onChange(null)}>
            Change
          </button>
        )}
      </div>
    );
  }

  const showList = open && debounced !== '';

  return (
    <div className="picker" ref={boxRef}>
      <label className={error ? 'search-box input-error' : 'search-box'}>
        <SearchIcon size={16} />
        <input
          type="search"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search by name, phone or email..."
          aria-label="Search member"
          role="combobox"
          aria-expanded={showList}
          aria-controls="member-picker-list"
          autoComplete="off"
          disabled={disabled}
        />
      </label>

      {showList && (
        <ul className="picker-list" id="member-picker-list" role="listbox">
          {status === 'loading' && results.length === 0 && <li className="picker-note">Searching...</li>}
          {status === 'error' && <li className="picker-note">Could not search. Try again.</li>}
          {status === 'done' && results.length === 0 && <li className="picker-note">No members found.</li>}

          {results.map((member, index) => (
            <li
              key={member.id}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'picker-item is-active' : 'picker-item'}
              // mousedown (not click) so the choice happens before the input loses focus
              onMouseDown={(event) => {
                event.preventDefault();
                choose(member);
              }}
              onMouseEnter={() => setActive(index)}
            >
              <span className="avatar avatar-sm">{initialsOf(member.fullName)}</span>
              <span className="picker-item-text">
                <strong>{member.fullName}</strong>
                <small className="muted">{member.phone}</small>
              </span>
              <TierBadge tier={member.tier} />
            </li>
          ))}
        </ul>
      )}

      {error && <p className="field-error">{error}</p>}
    </div>
  );
}