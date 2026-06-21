const FILTERS = [
  { id: "all", label: "All", tone: "all" },
  { id: "HIGH", label: "High", tone: "high" },
  { id: "MEDIUM", label: "Medium", tone: "medium" },
  { id: "LOW", label: "Low", tone: "low" },
];

export default function ClaimCategoryFilter({ active, counts, onChange, totalShown, totalAvailable, regionLabel }) {
  const scopeLabel = regionLabel ? `in ${regionLabel}` : "in portfolio";

  return (
    <div className="queue-filter">
      <p className="queue-filter__caption">
        <strong>{totalShown}</strong> of {totalAvailable} claims {scopeLabel}
      </p>

      <div className="queue-segment" role="tablist" aria-label="Filter claims by carbon category">
        {FILTERS.map((item) => {
          const selected = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`queue-segment__item queue-segment__item--${item.tone} ${selected ? "queue-segment__item--active" : ""}`}
              onClick={() => onChange(item.id)}
            >
              {item.label}
              <span className="queue-segment__count">{counts[item.id] ?? 0}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
