import { ChevronLeftIcon, ChevronRightIcon } from './members/MemberIcons.jsx';

// 1 2 3 4 5 … 215   |   1 … 8 9 10 … 215   |   1 … 211 212 213 214 215
function pageItems(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, 'gap-end', total];
  if (current >= total - 3) return [1, 'gap-start', total - 4, total - 3, total - 2, total - 1, total];
  return [1, 'gap-start', current - 1, current, current + 1, 'gap-end', total];
}

// `page` is zero-based (as the backend sends it); the buttons show it from 1.
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;
  const current = page + 1;

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="page-btn"
        onClick={() => onChange(page - 1)}
        disabled={page === 0}
        aria-label="Previous page"
      >
        <ChevronLeftIcon size={16} />
      </button>

      {pageItems(current, totalPages).map((item) =>
        typeof item === 'string' ? (
          <span key={item} className="page-gap">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            className={item === current ? 'page-btn is-active' : 'page-btn'}
            onClick={() => onChange(item - 1)}
            aria-current={item === current ? 'page' : undefined}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        className="page-btn"
        onClick={() => onChange(page + 1)}
        disabled={current >= totalPages}
        aria-label="Next page"
      >
        <ChevronRightIcon size={16} />
      </button>
    </nav>
  );
}