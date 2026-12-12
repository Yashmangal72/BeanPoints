// One of the four number cards at the top of the dashboard.
// `tone` picks the icon colour: amber | gold | green | red
export default function StatCard({ icon, tone, value, label, sub }) {
  return (
    <div className="stat-card">
      <span className={`stat-icon tone-${tone}`}>{icon}</span>
      <div className="stat-body">
        <strong className="stat-value">{value}</strong>
        <span className="stat-label">{label}</span>
        {sub && <small className="stat-sub">{sub}</small>}
      </div>
    </div>
  );
}