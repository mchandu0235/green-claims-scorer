import ScoreGauge from "./ScoreGauge.jsx";

function formatCurrency(value) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function ClaimCard({ claim, expanded, highlighted, onToggle }) {
  const maxCo2 = Math.max(...claim.settlement_co2_options.map((o) => o.co2_avoided_kg), 1);
  const enrichment = claim.external_enrichment;

  return (
    <article
      id={`claim-${claim.claim_id}`}
      className={`claim-card ${claim.is_high_carbon ? "claim-card--alert" : ""} ${highlighted ? "claim-card--highlight" : ""}`}
    >
      <button type="button" className="claim-card__header" onClick={onToggle}>
        <div className="claim-card__id-block">
          <span className="claim-id">{claim.claim_id}</span>
          <span className="claim-location">{claim.location}</span>
          {enrichment?.enabled && (
            <span className="tag tag--enriched">
              {enrichment.region || enrichment.admin_district || "Enriched"}
              {enrichment.grid_carbon_gco2_kwh != null && ` · ${enrichment.grid_carbon_gco2_kwh} gCO₂/kWh`}
            </span>
          )}
        </div>

        <div className="claim-card__asset">
          <strong>{claim.asset_type}</strong>
          <span>{formatCurrency(claim.repair_cost)} · {claim.settlement_type}</span>
        </div>

        <div className="claim-card__metrics">
          <span className={`badge badge--${claim.carbon_category.toLowerCase()}`}>
            {claim.carbon_category}
          </span>
          <ScoreGauge score={claim.green_score} />
        </div>

        <span className={`chevron ${expanded ? "chevron--open" : ""}`} aria-hidden="true">
          ▾
        </span>
      </button>

      {expanded && (
        <div className="claim-card__body">
          <div className="claim-card__grid">
            <section>
              <h4>Settlement CO₂ impact</h4>
              <div className="co2-bars">
                {claim.settlement_co2_options.map((option) => (
                  <div key={option.settlement_type} className="co2-bar-row">
                    <div className="co2-bar-label">
                      <span>{option.settlement_type}</span>
                      <span>{option.co2_avoided_kg.toLocaleString()} kg avoided</span>
                    </div>
                    <div className="co2-bar-track">
                      <div
                        className={`co2-bar-fill ${option.is_recommended ? "co2-bar-fill--best" : ""} ${option.is_current ? "co2-bar-fill--current" : ""}`}
                        style={{ width: `${(option.co2_avoided_kg / maxCo2) * 100}%` }}
                      />
                    </div>
                    <div className="co2-bar-tags">
                      {option.is_current && <span className="tag tag--current">Current</span>}
                      {option.is_recommended && <span className="tag tag--best">Recommended</span>}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h4>Greener alternatives</h4>
              <ul className="detail-list">
                {claim.greener_alternatives.map((alt) => (
                  <li key={alt.title}>
                    <strong>{alt.title}</strong>
                    <p>{alt.description}</p>
                    {alt.estimated_co2_savings_kg != null && (
                      <span className="tag tag--co2">
                        {alt.estimated_co2_savings_kg.toLocaleString()} kg CO₂e saved
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h4>Why this score — top 3 factors</h4>
              <ol className="factor-list">
                {claim.score_factors.map((factor, index) => (
                  <li key={factor.factor}>
                    <span className="factor-index">{index + 1}</span>
                    <div>
                      <strong>{factor.factor}</strong>
                      <p>{factor.impact}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="meta-panel">
              <div><span>Postcode area</span><strong>{claim.postcode_area}</strong></div>
              <div><span>Leverage index</span><strong>{claim.sustainability_leverage}/100</strong></div>
              <div><span>Classifier</span><strong>{claim.classification_source}</strong></div>
              {claim.is_motor_claim && (
                <div className="meta-panel--wide">
                  <span>Motor profile</span>
                  <strong>
                    {claim.fuel_type || "unknown"} · {claim.vehicle_age_years ?? "n/a"} yrs ·{" "}
                    {claim.mileage?.toLocaleString() ?? "n/a"} mi
                  </strong>
                </div>
              )}
              {claim.external_enrichment?.enabled && (
                <div className="meta-panel--wide enrichment-panel">
                  <span>External data enrichment</span>
                  <div className="enrichment-grid">
                    {claim.external_enrichment.admin_district && (
                      <div><small>Area</small><strong>{claim.external_enrichment.admin_district}</strong></div>
                    )}
                    {claim.external_enrichment.region && (
                      <div><small>Region</small><strong>{claim.external_enrichment.region}</strong></div>
                    )}
                    {claim.external_enrichment.grid_carbon_gco2_kwh != null && (
                      <div>
                        <small>Grid carbon</small>
                        <strong>{claim.external_enrichment.grid_carbon_gco2_kwh} gCO₂/kWh</strong>
                      </div>
                    )}
                    {claim.external_enrichment.gov_ghg_factor_kg_co2e != null && (
                      <div>
                        <small>Gov GHG benchmark</small>
                        <strong>{claim.external_enrichment.gov_ghg_factor_kg_co2e.toLocaleString()} kg/yr</strong>
                      </div>
                    )}
                    {claim.external_enrichment.epc_main_heating && (
                      <div>
                        <small>Heating profile</small>
                        <strong>{claim.external_enrichment.epc_main_heating}</strong>
                      </div>
                    )}
                    {claim.external_enrichment.epc_energy_rating && (
                      <div>
                        <small>Energy rating</small>
                        <strong>{claim.external_enrichment.epc_energy_rating}</strong>
                      </div>
                    )}
                  </div>
                  <small className="enrichment-sources">
                    Sources: {claim.external_enrichment.sources.join(" · ")}
                  </small>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </article>
  );
}
