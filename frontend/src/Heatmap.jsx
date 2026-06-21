import { useMemo } from "react";
import MapView from "./MapView.jsx";

function intensityClass(index) {
  return `heat-cell--${Math.min(5, Math.floor(index / 20))}`;
}

function regionCategoryCounts(claims, postcodeArea) {
  const inRegion = (claims || []).filter((claim) => claim.postcode_area === postcodeArea);
  return {
    HIGH: inRegion.filter((c) => c.carbon_category === "HIGH").length,
    MEDIUM: inRegion.filter((c) => c.carbon_category === "MEDIUM").length,
    LOW: inRegion.filter((c) => c.carbon_category === "LOW").length,
  };
}

export default function Heatmap({ regions, claims, selectedPostcode, onSelectPostcode, variant = "default", embedded = false }) {
  const ordered = useMemo(() => {
    return [...(regions || [])].sort((a, b) => a.carbon_intensity_index - b.carbon_intensity_index);
  }, [regions]);

  if (!ordered.length) return null;

  const hottest = [...ordered].sort((a, b) => b.carbon_intensity_index - a.carbon_intensity_index)[0];
  const coolest = [...ordered].sort((a, b) => a.carbon_intensity_index - b.carbon_intensity_index)[0];
  const totalClaims = ordered.reduce((sum, region) => sum + region.claim_count, 0);
  const avgIntensity = ordered.reduce((sum, region) => sum + region.carbon_intensity_index, 0) / ordered.length;

  const selected = selectedPostcode
    ? ordered.find((region) => region.postcode_area === selectedPostcode)
    : null;

  const selectedCategories = selected ? regionCategoryCounts(claims, selected.postcode_area) : null;

  function toggleRegion(postcodeArea) {
    if (selectedPostcode === postcodeArea) {
      onSelectPostcode?.(null);
      return;
    }
    onSelectPostcode?.(postcodeArea);
  }

  const panelClass = [
    "heatmap-panel",
    variant === "command" ? "heatmap-panel--command" : "",
    embedded ? "heatmap-panel--embedded" : "panel",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <section className={panelClass}>
      <div className="panel__header">
        <div>
          <h2>{variant === "command" ? "Regional carbon map" : "Postcode carbon heatmap"}</h2>
          <p>
            {variant === "command"
              ? "Select a region to filter the claim queue below"
              : "Click a bubble or card to filter claims · click again to clear · hover for detail"}
          </p>
        </div>
        {selectedPostcode && (
          <button type="button" className="btn btn--ghost btn--tiny" onClick={() => onSelectPostcode?.(null)}>
            Clear map selection
          </button>
        )}
      </div>

      <div className="heatmap-summary">
        <div className="heatmap-chip">
          <span>Regions</span>
          <strong>{ordered.length}</strong>
        </div>
        <div className="heatmap-chip">
          <span>Claims mapped</span>
          <strong>{totalClaims}</strong>
        </div>
        <div className="heatmap-chip">
          <span>Avg intensity</span>
          <strong>{avgIntensity.toFixed(0)}</strong>
        </div>
        <div className="heatmap-chip heatmap-chip--cool">
          <span>Coolest</span>
          <strong>{coolest.region_label}</strong>
        </div>
        <div className="heatmap-chip heatmap-chip--hot">
          <span>Hottest</span>
          <strong>{hottest.region_label}</strong>
        </div>
      </div>

      <div className="heatmap-layout heatmap-layout--interactive">
        <MapView regions={ordered} selectedArea={selectedPostcode} onSelect={toggleRegion} />

        <div className="heatmap-scale">
          {selected ? (
            <div className="heatmap-detail" aria-live="polite">
              <div className="heatmap-detail__head">
                <strong>{selected.region_label}</strong>
                <span
                  className={`heatmap-intensity-badge heatmap-intensity-badge--${intensityClass(selected.carbon_intensity_index).replace("heat-cell--", "")}`}
                >
                  Intensity {selected.carbon_intensity_index.toFixed(0)}
                </span>
              </div>
              <div className="heatmap-detail__metrics">
                <span>{selected.claim_count} claims</span>
                <span>Avg green score {selected.avg_green_score}</span>
                <span>{selected.total_co2_at_risk_kg.toLocaleString()} kg CO₂e at risk</span>
              </div>
              {selectedCategories && (
                <div className="heatmap-category-row">
                  <span className="heatmap-cat heatmap-cat--high">High {selectedCategories.HIGH}</span>
                  <span className="heatmap-cat heatmap-cat--medium">Medium {selectedCategories.MEDIUM}</span>
                  <span className="heatmap-cat heatmap-cat--low">Low {selectedCategories.LOW}</span>
                </div>
              )}
              <div className="heatmap-intensity-track">
                <div
                  className="heatmap-intensity-fill"
                  style={{ width: `${Math.min(100, selected.carbon_intensity_index)}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="heatmap-detail heatmap-detail--overview">
              <strong>Portfolio map overview</strong>
              <span>
                Select a region to filter the claim queue below. {ordered.length} postcode areas · {totalClaims}{" "}
                claims.
              </span>
            </div>
          )}

          <div className="heatmap-legend">
            <span>Lower risk</span>
            <div className="heatmap-legend__bar" />
            <span>Higher risk</span>
          </div>

          <div className="heatmap-grid">
            {ordered.map((region) => {
              const isSelected = selectedPostcode === region.postcode_area;
              const isDimmed = selectedPostcode && !isSelected;
              const cats = regionCategoryCounts(claims, region.postcode_area);
              return (
                <button
                  type="button"
                  key={region.postcode_area}
                  className={`heat-cell ${intensityClass(region.carbon_intensity_index)} ${
                    isSelected ? "heat-cell--selected" : ""
                  } ${isDimmed ? "heat-cell--dimmed" : ""}`}
                  onClick={() => toggleRegion(region.postcode_area)}
                  title={`${region.region_label}: intensity ${region.carbon_intensity_index.toFixed(0)} · High ${cats.HIGH} · Medium ${cats.MEDIUM} · Low ${cats.LOW}`}
                >
                  <div className="heat-cell__top">
                    <strong>{region.region_label}</strong>
                    <span className="heat-cell__index">{region.carbon_intensity_index.toFixed(0)}</span>
                  </div>
                  <div className="heat-cell__bar">
                    <span style={{ width: `${Math.min(100, region.carbon_intensity_index)}%` }} />
                  </div>
                  <div className="heat-cell__stats">
                    <span>{region.claim_count} claims</span>
                    <span>Avg {region.avg_green_score}</span>
                  </div>
                  <div className="heat-cell__cats">
                    <span className="heat-cell__cat heat-cell__cat--high">H {cats.HIGH}</span>
                    <span className="heat-cell__cat heat-cell__cat--medium">M {cats.MEDIUM}</span>
                    <span className="heat-cell__cat heat-cell__cat--low">L {cats.LOW}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
