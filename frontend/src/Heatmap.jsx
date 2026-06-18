import UkMap from "./UkMap.jsx";

function intensityClass(index) {
  return `heat-cell--${Math.min(5, Math.floor(index / 20))}`;
}

export default function Heatmap({ regions }) {
  if (!regions?.length) return null;

  const ordered = [...regions].sort(
    (a, b) => a.carbon_intensity_index - b.carbon_intensity_index,
  );
  const hottest = ordered[ordered.length - 1];

  return (
    <section className="panel heatmap-panel">
      <div className="panel__header">
        <div>
          <h2>Postcode carbon heatmap</h2>
          <p>UK map + regional cards — ordered low to high risk (left → right)</p>
        </div>
        {hottest && (
          <div className="heatmap-highlight">
            <span>Highest intensity</span>
            <strong>{hottest.region_label}</strong>
          </div>
        )}
      </div>

      <div className="heatmap-layout">
        <UkMap regions={regions} />

        <div className="heatmap-scale">
          <div className="heatmap-legend">
            <span>Lower risk</span>
            <div className="heatmap-legend__bar" />
            <span>Higher risk</span>
          </div>

          <div className="heatmap-grid">
            {ordered.map((region) => (
              <div
                key={region.postcode_area}
                className={`heat-cell ${intensityClass(region.carbon_intensity_index)}`}
                title={`${region.region_label}: intensity ${region.carbon_intensity_index}`}
              >
                <div className="heat-cell__top">
                  <strong>{region.region_label}</strong>
                  <span className="heat-cell__index">{region.carbon_intensity_index.toFixed(0)}</span>
                </div>
                <div className="heat-cell__stats">
                  <span>{region.high_carbon_count}/{region.claim_count} high-carbon</span>
                  <span>Avg score {region.avg_green_score}</span>
                  <span>{region.total_co2_at_risk_kg.toLocaleString()} kg at risk</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
