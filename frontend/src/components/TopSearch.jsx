import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { fetchMembers } from '../api/membersApi.js';
import useDebounce from '../hooks/useDebounce.js';
import { formatNumber, initialsOf } from '../utils/format.js';
import { SearchIcon } from './Icons.jsx';
import TierBadge from './members/TierBadge.jsx';

// Top-bar search: type a name, phone or email, then jump straight to that member
export default function TopSearch() {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const debounced = useDebounce(text.trim(), 300);

  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0); // highlighted row for the arrow keys
  const boxRef = useRef(null);

  useEffect(() => {
    if (debounced === '') {
      setResults([]);
      setStatus('idle');
      return undefined;
    }

    // `cancelled` stops an older, slower response from overwriting a newer one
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
  }, [debounced]);

  // Close the list when clicking anywhere outside the search box
  useEffect(() => {
    const onDocumentClick = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocumentClick);
    return () => document.removeEventListener('mousedown', onDocumentClick);
  }, []);

  const goTo = (member) => {
    setText('');
    setOpen(false);
    navigate(`/members/${member.id}`);
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (!open || results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      goTo(results[active]);
    }
  };

  // Esc in a search input also clears the text, so hide the list at once
  const showList = open && text.trim() !== '' && debounced !== '';

  return (
    <div className="topbar-search" ref={boxRef}>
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
        placeholder="Search members by name or phone..."
        aria-label="Search members"
        role="combobox"
        aria-expanded={showList}
        aria-controls="topsearch-list"
        autoComplete="off"
      />

      {showList && (
        <ul className="topsearch-list" id="topsearch-list" role="listbox">
          {status === 'loading' && results.length === 0 && <li className="topsearch-note">Searching...</li>}
          {status === 'error' && <li className="topsearch-note">Could not search. Try again.</li>}
          {status === 'done' && results.length === 0 && <li className="topsearch-note">No members found.</li>}

          {results.map((member, index) => (
            <li
              key={member.id}
              role="option"
              aria-selected={index === active}
              className={index === active ? 'topsearch-item is-active' : 'topsearch-item'}
              // mousedown (not click) so it fires before the input loses focus
              onMouseDown={(event) => {
                event.preventDefault();
                goTo(member);
              }}
              onMouseEnter={() => setActive(index)}
            >
              <span className="avatar avatar-sm">{initialsOf(member.fullName)}</span>
              <span className="topsearch-text">
                <strong>{member.fullName}</strong>
                <small>
                  {member.phone} · {formatNumber(member.pointsBalance)} pts
                </small>
              </span>
              <TierBadge tier={member.tier} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}