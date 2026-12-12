// The "Last 30 days" dropdown. `value` is a number of days.
const OPTIONS = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
];

export default function RangeSelect({ value, onChange, label = 'Time range' }) {
  return (
    <select
      className="select"
      value={value}
      aria-label={label}
      onChange={(event) => onChange(Number(event.target.value))}
    >
      {OPTIONS.map((option) => (
        <option key={option.days} value={option.days}>
          {option.label}
        </option>
      ))}
    </select>
  );
}