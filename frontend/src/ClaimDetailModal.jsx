import { useEffect, useRef } from "react";
import ScoreGauge from "./ScoreGauge.jsx";
import SuggestedOfferHighlight from "./SuggestedOfferHighlight.jsx";
import {
  buildSnapshotItems,
  impactLabel,
  parseFactorImpact,
  settlementName,
} from "./claimFormat.js";

function TriageFlagIcon() {
  return (
    <svg className="claim-action-banner__icon" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <path d="M4.5 2.5v13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M4.5 3.5h8.2l-1.8 2.3 1.8 2.4H4.5V3.5z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SectionHeader({ step, title, subtitle }) {
  return (
    <header className="claim-section__header">
      {step != null && <span className="claim-section__step">{step}</span>}
      <div className="claim-section__titles">
        <h4>{title}</h4>
        {subtitle && <p className="claim-section__subtitle">{subtitle}</p>}
      </div>
    </header>
  );
}

export default function ClaimDetailModal({ claim, onClose }) {
  const panelRef = useRef(null);
  const category = claim.carbon_category.toLowerCase();
  const topAlternative = claim.greener_alternatives?.[0];
  const recommended = claim.settlement_co2_options.find((o) => o.is_recommended);
  const maxCo2 = Math.max(...claim.settlement_co2_options.map((o) => o.co2_avoided_kg), 1);
  const topSaving = topAlternative?.estimated_co2_savings_kg ?? recommended?.co2_avoided_kg ?? 0;
  const topFactors = claim.score_factors.slice(0, 3);
  const snapshotItems = buildSnapshotItems(claim);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", onKeyDown);
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="claim-modal" role="presentation">
      <button type="button" className="claim-modal__backdrop" onClick={onClose} aria-label="Close claim details" />

      <div
        ref={panelRef}
        className={`claim-modal__panel claim-modal__panel--${category}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`claim-modal-title-${claim.claim_id}`}
        tabIndex={-1}
      >
        <header className="claim-modal__header">
          <div className="claim-modal__header-main">
            <div className="claim-modal__score">
              <ScoreGauge score={claim.green_score} size="sm" label="Planet score" />
            </div>
            <div className="claim-modal__intro">
              <p className="claim-modal__eyebrow">{claim.claim_id}</p>
              <h2 id={`claim-modal-title-${claim.claim_id}`} className="claim-modal__title">
                {claim.asset_type}
              </h2>
            </div>
            <span className={`claim-card__badge claim-card__badge--${category}`}>
              {impactLabel(claim.carbon_category)}
            </span>
          </div>
          <button type="button" className="claim-modal__close" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
              <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        <section className="claim-modal__facts" aria-label="Claim snapshot">
          <div className="claim-modal__facts-head">
            <h3 className="claim-modal__facts-title">Claim snapshot</h3>
            <span className="claim-modal__facts-hint">Key details for this handler decision</span>
          </div>
          <dl className="claim-modal__facts-grid">
            {snapshotItems.map((item) => (
              <div key={item.label} className="claim-modal__fact">
                <dt className="claim-modal__fact-label">{item.label}</dt>
                <dd className="claim-modal__fact-value">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="claim-modal__body">
          {claim.is_high_carbon && (
            <div className="claim-action-banner claim-modal__banner" role="status">
              <TriageFlagIcon />
              <div className="claim-action-banner__copy">
                <strong>Flagged for triage</strong>
                <span>Recommend a greener settlement path to cut portfolio carbon.</span>
              </div>
            </div>
          )}

          <section className="claim-section claim-section--offer">
            {topAlternative ? (
              <SuggestedOfferHighlight
                variant="modal"
                title={topAlternative.title}
                description={topAlternative.description}
                savingKg={topAlternative.estimated_co2_savings_kg ?? 0}
              />
            ) : (
              <>
                <SectionHeader step="1" title="What to offer the customer" subtitle="Greener alternative for this claim" />
                <div className="claim-section__content">
                  <p className="claim-section__lead">On track</p>
                  <p className="claim-section__text">
                    This claim is already on a low-carbon settlement — no greener substitution needed.
                  </p>
                </div>
              </>
            )}
          </section>

          <div className="claim-card__columns">
            <section className="claim-section">
              <SectionHeader step="2" title="Compare settlement choices" subtitle="Higher CO₂ avoided is better" />
              <div className="claim-section__content">
                <div className="claim-settlements__head" aria-hidden="true">
                  <span>Option</span>
                  <span>CO₂ avoided / yr</span>
                </div>
                <ul className="claim-settlements">
                  {claim.settlement_co2_options.map((option) => (
                    <li
                      key={option.settlement_type}
                      className={`claim-settlement ${option.is_current ? "claim-settlement--current" : ""} ${option.is_recommended ? "claim-settlement--best" : ""}`}
                    >
                      <div className="claim-settlement__row">
                        <div className="claim-settlement__label">
                          <span className="claim-settlement__name">{settlementName(option.settlement_type)}</span>
                          <div className="claim-settlement__tags">
                            {option.is_current && <span className="claim-settlement__tag">Current</span>}
                            {option.is_recommended && (
                              <span className="claim-settlement__tag claim-settlement__tag--best">Best</span>
                            )}
                          </div>
                        </div>
                        <div className="claim-settlement__track">
                          <div className="claim-settlement__bar">
                            <span
                              className={`claim-settlement__fill ${option.is_current ? "claim-settlement__fill--current" : ""} ${option.is_recommended ? "claim-settlement__fill--best" : ""}`}
                              style={{ width: `${Math.max(8, (option.co2_avoided_kg / maxCo2) * 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className="claim-settlement__value">{option.co2_avoided_kg.toLocaleString()} kg</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="claim-section claim-section--score">
              <SectionHeader step="3" title="Why this score was given" subtitle="Top factors affecting planet score" />
              <div className="claim-section__content">
                <div className="claim-score-panel">
                  <div className="claim-score-panel__main">
                    <span className="claim-score-panel__label">Planet score</span>
                    <div className="claim-score-panel__value-row">
                      <span className="claim-score-panel__value">{claim.green_score}</span>
                      <span className="claim-score-panel__max">/ 100</span>
                    </div>
                    <span className="claim-score-panel__hint">100 is best for the planet</span>
                  </div>
                  <span className={`claim-score-panel__badge claim-card__badge claim-card__badge--${category}`}>
                    {impactLabel(claim.carbon_category)}
                  </span>
                </div>
                <ul className="claim-factors">
                  {topFactors.map((factor) => {
                    const { delta, detail } = parseFactorImpact(factor.impact);
                    const deltaClass =
                      delta &&
                      (delta.startsWith("+")
                        ? "claim-factor__delta--pos"
                        : delta.startsWith("−") || delta.startsWith("-")
                          ? "claim-factor__delta--neg"
                          : "");
                    return (
                      <li key={factor.factor} className="claim-factor">
                        <div className="claim-factor__head">
                          <strong>{factor.factor}</strong>
                          {delta && <span className={`claim-factor__delta ${deltaClass}`}>{delta}</span>}
                        </div>
                        <p className="claim-factor__detail">{detail}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          </div>
        </div>

        {topAlternative && topSaving > 0 && (
          <footer className="claim-modal__footer claim-modal__footer--offer">
            <SuggestedOfferHighlight
              variant="footer"
              title={topAlternative.title}
              savingKg={topSaving}
            />
          </footer>
        )}
      </div>
    </div>
  );
}
