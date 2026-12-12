// Number, money and date helpers shared by the whole app.

const numberFormat = new Intl.NumberFormat('en-IN');
const currencyFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
// Whole rupees show without decimals, anything else with two: 320 -> "₹320", 320.5 -> "₹320.50"
const wholeFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const paiseFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

// 48920 -> "48,920"   (Indian grouping: 284320 -> "2,84,320")
export const formatNumber = (value) => numberFormat.format(value ?? 0);

// 284320 -> "₹2,84,320"
export const formatCurrency = (value) => currencyFormat.format(value ?? 0);

// 320 -> "₹320",  320.5 -> "₹320.50"
export const formatAmount = (value) => {
  const amount = Number(value ?? 0);
  return Number.isInteger(amount) ? wholeFormat.format(amount) : paiseFormat.format(amount);
};

// The backend sends dates without a timezone ("2026-11-06" or "2026-11-06T08:10:00").
// A date-only string is read as local midnight so it never shifts to the previous day.
function toDate(value) {
  if (!value) return null;
  const text = String(value);
  const date = new Date(text.length === 10 ? `${text}T00:00:00` : text);
  return Number.isNaN(date.getTime()) ? null : date;
}

// "2026-11-06T08:10:00" -> "6 Nov 2026"
export function formatDate(value) {
  const date = toDate(value);
  return date ? dateFormat.format(date) : '—';
}

// "2026-11-06T08:10:00" -> "5 minutes ago"
export function timeAgo(isoString) {
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) return '';

  const seconds = Math.max(0, Math.round((Date.now() - then) / 1000));
  if (seconds < 60) return 'Just now';

  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];

  for (const [name, size] of units) {
    if (seconds >= size) {
      const count = Math.floor(seconds / size);
      return `${count} ${name}${count === 1 ? '' : 's'} ago`;
    }
  }
  return 'Just now';
}

// "Rahul Mehta" -> "RM"
export function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

// "GOLD" -> "Gold"
export function tierLabel(tier = '') {
  return tier ? tier.charAt(0) + tier.slice(1).toLowerCase() : '';
}