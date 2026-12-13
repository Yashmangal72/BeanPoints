import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { fetchNotifications } from '../api/notificationsApi.js';
import { BellIcon } from './Icons.jsx';
import { GiftIcon, StarIcon } from './StatIcons.jsx';
import '../styles/notifications.css';

const SEEN_KEY = 'bp_seen_notifications';
const REFRESH_MS = 5 * 60 * 1000; // look again every 5 minutes

// Which alerts this browser has already opened the bell for.
// Wrapped in try/catch because storage can be blocked (private windows).
const loadSeen = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(SEEN_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const saveSeen = (ids) => {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(ids));
  } catch {
    // ignore: the badge just comes back next time
  }
};

function ClockIcon({ size = 18 }) {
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
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

const TYPE_ICONS = {
  EXPIRING: ClockIcon,
  BIRTHDAY: GiftIcon,
  TIER: StarIcon,
};

export default function NotificationBell() {
  const [items, setItems] = useState([]);
  const [seen, setSeen] = useState(loadSeen);
  const [open, setOpen] = useState(false);
  const [newIds, setNewIds] = useState([]); // alerts that were unread when the panel opened
  const [status, setStatus] = useState('loading'); // loading | ok | error
  const boxRef = useRef(null);

  const load = useCallback(() => {
    fetchNotifications()
      .then((data) => {
        setItems(data);
        setStatus('ok');
      })
      .catch(() => setStatus((current) => (current === 'ok' ? 'ok' : 'error')));
  }, []);

  // Load now, then every few minutes and whenever the tab is focused again
  useEffect(() => {
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener('focus', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  // Close on a click outside or on Escape
  useEffect(() => {
    if (!open) return undefined;

    const onMouseDown = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const unread = items.filter((item) => !seen.includes(item.id));

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }

    // Opening counts as reading: remember the highlights, then clear the badge
    setNewIds(unread.map((item) => item.id));
    const ids = items.map((item) => item.id); // only current ids, so the list never grows
    setSeen(ids);
    saveSeen(ids);
    setOpen(true);
    load();
  };

  return (
    <div className="bell" ref={boxRef}>
      <button
        type="button"
        className="icon-btn bell-btn"
        onClick={toggle}
        aria-label={unread.length > 0 ? `Notifications, ${unread.length} new` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <BellIcon size={19} />
        {unread.length > 0 && <span className="bell-badge">{unread.length > 9 ? '9+' : unread.length}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="region" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            {unread.length === 0 && items.length > 0 && <span className="bell-note">{items.length} today</span>}
          </div>

          {status === 'error' && items.length === 0 ? (
            <div className="bell-empty">
              <p>Could not load notifications.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={load}>
                Try again
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="bell-empty">You&apos;re all caught up.</p>
          ) : (
            <ul className="bell-list">
              {items.map((item) => {
                const TypeIcon = TYPE_ICONS[item.type] || StarIcon;

                return (
                  <li key={item.id}>
                    <Link
                      to={item.link}
                      className={newIds.includes(item.id) ? 'bell-item is-new' : 'bell-item'}
                      onClick={() => setOpen(false)}
                    >
                      <span className={`bell-icon bell-${item.type.toLowerCase()}`}>
                        <TypeIcon size={18} />
                      </span>
                      <span className="bell-text">
                        <strong>{item.title}</strong>
                        <small>{item.message}</small>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}