export default function ValidationPanel({ validation }) {
  if (!validation) return null;

  const {
    passed,
    before_errors: beforeErrors = [],
    before_warnings: beforeWarnings = [],
    after_errors: afterErrors = [],
    after_warnings: afterWarnings = [],
  } = validation;

  const hasIssues =
    beforeErrors.length || beforeWarnings.length || afterErrors.length || afterWarnings.length;
  if (!hasIssues) return null;

  return (
    <div className={`validation-panel ${passed ? "validation-panel--warn" : "validation-panel--fail"} panel`}>
      <div className="validation-panel__head">
        <strong>{passed ? "Validation passed with warnings" : "Validation failed"}</strong>
        <span>Automatic checks on input data and scored output</span>
      </div>

      {beforeErrors.length > 0 && (
        <ValidationGroup title="Before scoring — errors (blocked)" items={beforeErrors} tone="error" />
      )}
      {beforeWarnings.length > 0 && (
        <ValidationGroup title="Before scoring — warnings" items={beforeWarnings} tone="warn" />
      )}
      {afterErrors.length > 0 && (
        <ValidationGroup title="After scoring — errors" items={afterErrors} tone="error" />
      )}
      {afterWarnings.length > 0 && (
        <ValidationGroup title="After scoring — warnings" items={afterWarnings} tone="warn" />
      )}
    </div>
  );
}

function ValidationGroup({ title, items, tone }) {
  return (
    <div className={`validation-group validation-group--${tone}`}>
      <span className="validation-group__title">{title}</span>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
