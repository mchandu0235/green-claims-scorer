export default function StatCard({ label, value, hint, accent = "default" }) {
  return (
    <article className={`stat-card stat-card--${accent}`}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {hint && <span className="stat-hint">{hint}</span>}
    </article>
  );
}
