import { useState } from 'react';

import { downloadCsv, toCsv } from '../utils/csv.js';
import { getErrorMessage } from '../utils/errors.js';
import '../styles/export.css';

function DownloadIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 21h14" />
    </svg>
  );
}

/*
 * A button that downloads a CSV file.
 *   filename -> e.g. "members-2026-12-12.csv"
 *   load     -> async function returning { headers: [...], rows: [[...], ...] }
 *               (called on click, so it always exports the filters showing right now)
 */
export default function ExportButton({ filename, load, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleClick = async () => {
    setBusy(true);
    setError('');

    try {
      const { headers, rows } = await load();
      downloadCsv(filename, toCsv(headers, rows));
    } catch (err) {
      setError(getErrorMessage(err, 'Export failed. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="export-wrap">
      <button type="button" className="btn btn-outline" onClick={handleClick} disabled={disabled || busy}>
        <DownloadIcon /> {busy ? 'Exporting...' : 'Export CSV'}
      </button>
      {error && (
        <span className="export-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
