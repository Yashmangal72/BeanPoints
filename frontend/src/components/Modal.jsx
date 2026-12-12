import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/*
 * A dialog box that sits on top of the page.
 *   - Escape or a click on the dark background closes it (unless `busy`)
 *   - focus moves into the dialog and goes back to the button that opened it
 *   - the page behind does not scroll while it is open
 */
export default function Modal({ title, onClose, busy = false, children }) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);

  // Keep the latest values without re-running the effect below on every render
  onCloseRef.current = onClose;
  busyRef.current = busy;

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the first field/button (not the close "x") so typing can start at once
    const first = dialogRef.current?.querySelector('input, textarea, select, .modal-body button, .modal-actions button');
    (first || dialogRef.current)?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !busyRef.current) onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={dialogRef} tabIndex={-1}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={busy} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}