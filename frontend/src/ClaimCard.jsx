import ScoreGauge from "./ScoreGauge.jsx";
import SuggestedOfferHighlight from "./SuggestedOfferHighlight.jsx";
import { formatCurrency, impactLabel } from "./claimFormat.js";

export default function ClaimCard({ claim, selected, onSelect, index = 0 }) {
  const topAlternative = claim.greener_alternatives?.[0];
  const category = claim.carbon_category.toLowerCase();
  const recommended = claim.settlement_co2_options.find((o) => o.is_recommended);
  const topSaving = topAlternative?.estimated_co2_savings_kg ?? recommended?.co2_avoided_kg ?? 0;

  return (
    <article
      id={`claim-${claim.claim_id}`}
      className={`claim-card claim-card--${category} ${claim.is_high_carbon ? "claim-card--flagged" : ""} ${selected ? "claim-card--selected" : ""}`}
      style={{ animationDelay: `${index * 0.04}s` }}
    >
      <div className="claim-card__accent" aria-hidden="true" />
      <button
        type="button"
        className="claim-card__header"
        onClick={() => onSelect(claim.claim_id)}
        aria-haspopup="dialog"
      >
        <div className="claim-card__score-wrap">
          <ScoreGauge score={claim.green_score} size="sm" label="Planet score" />
        </div>

        <div className="claim-card__main">
          <div className="claim-card__top">
            <h3 className="claim-card__title">
              <span className="claim-card__id">{claim.claim_id}</span>
              {claim.asset_type}
            </h3>
            <span className={`claim-card__badge claim-card__badge--${category}`}>
              {impactLabel(claim.carbon_category)}
            </span>
          </div>
          <div className="claim-card__meta-row">
            <div className="claim-chip">
              <span className="claim-chip__label">Location</span>
              <span className="claim-chip__value">{claim.location}</span>
            </div>
            <div className="claim-chip">
              <span className="claim-chip__label">Cost</span>
              <span className="claim-chip__value">{formatCurrency(claim.repair_cost)}</span>
            </div>
            <div className="claim-chip">
              <span className="claim-chip__label">Settlement</span>
              <span className="claim-chip__value">{claim.settlement_type}</span>
            </div>
          </div>
          {topAlternative && (
            <SuggestedOfferHighlight
              variant="card"
              title={topAlternative.title}
              savingKg={topSaving}
            />
          )}
        </div>

        <span className="claim-card__open" aria-hidden="true">
          <span className="claim-card__open-label">View</span>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path
              d="M5 3.5h5.5V9M10.5 3.5L3.5 10.5"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>
    </article>
  );
}
