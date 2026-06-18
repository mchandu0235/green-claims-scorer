import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchHealth, scoreLargeClaims, scoreSampleClaims, uploadClaimsFile } from "./api.js";
import ClaimCard from "./ClaimCard.jsx";
import Heatmap from "./Heatmap.jsx";
import StatCard from "./StatCard.jsx";

export default function App() {
  const [health, setHealth] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [useOllama, setUseOllama] = useState(true);
  const [useExternalData, setUseExternalData] = useState(false);
  const [filter, setFilter] = useState("all");
  const [dataset, setDataset] = useState("sample");
  const [expandedId, setExpandedId] = useState(null);
  const skipToggleRescore = useRef(true);

  const runSampleScore = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const scoreFn = dataset === "large" ? scoreLargeClaims : scoreSampleClaims;
      const data = await scoreFn(useOllama, useExternalData);
      setResult(data);
      const firstHigh = data.claims.find((c) => c.is_high_carbon);
      setExpandedId(firstHigh?.claim_id ?? data.claims[0]?.claim_id ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [useOllama, useExternalData, dataset]);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: "down", ollama_available: false }));
    runSampleScore();
  }, []);

  useEffect(() => {
    if (skipToggleRescore.current) {
      skipToggleRescore.current = false;
      return;
    }
    runSampleScore();
  }, [useExternalData, useOllama, dataset, runSampleScore]);

  async function onUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const data = await uploadClaimsFile(file, useOllama, useExternalData);
      setResult(data);
      setExpandedId(data.claims[0]?.claim_id ?? null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      event.target.value = "";
    }
  }

  const filteredClaims = useMemo(() => {
    if (!result) return [];
    if (filter === "high") return result.claims.filter((c) => c.is_high_carbon);
    return result.claims;
  }, [result, filter]);

  const statusLabel =
    health?.status === "ok"
      ? health.ollama_available
        ? "API + Ollama"
        : "API · rules fallback"
      : "Backend offline";

  return (
    <div className="app-shell">
      <div className="bg-glow bg-glow--left" />
      <div className="bg-glow bg-glow--right" />

      <header className="topbar">
        <div className="brand">
          <div className="brand__icon">🌿</div>
          <div>
            <span className="brand__eyebrow">Carbon Triage System</span>
            <h1>Green Claims Scorer</h1>
          </div>
        </div>
        <div className={`status-badge ${health?.status === "ok" ? "status-badge--ok" : "status-badge--warn"}`}>
          <span className="status-dot" />
          {statusLabel}
        </div>
      </header>

      <section className="toolbar panel">
        <div className="toolbar__actions">
          <button className="btn btn--primary" onClick={runSampleScore} disabled={loading}>
            {loading ? "Scoring…" : dataset === "large" ? "Score large dataset (200)" : "Score sample (10)"}
          </button>
          <label className="btn btn--ghost upload-btn">
            Upload CSV / JSON
            <input type="file" accept=".csv,.json" onChange={onUpload} hidden />
          </label>
          <select
            className="dataset-select"
            value={dataset}
            onChange={(e) => setDataset(e.target.value)}
          >
            <option value="sample">Sample dataset (10 claims)</option>
            <option value="large">Large dataset (200 claims)</option>
          </select>
        </div>
        <div className="toolbar__toggles">
          <label className="toggle">
            <input
              type="checkbox"
              checked={useOllama}
              onChange={(e) => setUseOllama(e.target.checked)}
            />
            <span>Use Ollama when available</span>
          </label>
          <label className="toggle">
            <input
              type="checkbox"
              checked={useExternalData}
              onChange={(e) => setUseExternalData(e.target.checked)}
            />
            <span>Use external data (Postcodes.io · Carbon Intensity · GHG factors)</span>
          </label>
        </div>
      </section>

      {loading && (
        <div className="loading-panel panel">
          <div className="spinner" />
          <p>{useExternalData ? "Fetching external data and scoring claims…" : "Scoring claims…"}</p>
        </div>
      )}

      {result?.external_data_enabled && !loading && (
        <div className="external-banner panel">
          <strong>External data active — all scored claims enriched</strong>
          <span>
            Works on the sample 10 claims automatically. No new claims needed. Expand C003 or C010 for heating profile, or any claim for region + grid carbon + GHG benchmark.
          </span>
        </div>
      )}

      {error && <div className="alert alert--error">{error}</div>}

      {result && (
        <main className={`dashboard ${loading ? "dashboard--dimmed" : ""}`}>
          <section className="stats-row">
            <StatCard label="Total claims" value={result.summary.total_claims} accent="slate" />
            <StatCard
              label="High-carbon flagged"
              value={result.summary.high_carbon_claims}
              hint={`${Math.round((result.summary.high_carbon_claims / result.summary.total_claims) * 100)}% of portfolio`}
              accent="red"
            />
            <StatCard label="Avg green score" value={result.summary.average_green_score} accent="amber" />
            <StatCard
              label="CO₂ reduction potential"
              value={`${result.summary.reduction_potential_pct}%`}
              hint={`${result.summary.total_estimated_co2_savings_kg.toLocaleString()} kg CO₂e`}
              accent="green"
            />
          </section>

          <Heatmap regions={result.heatmap} />

          <section className="claims-section panel">
            <div className="panel__header">
              <div>
                <h2>Claim-level scores</h2>
                <p>
                  Top interventions:{" "}
                  <strong>{result.summary.top_intervention_claims.join(", ") || "None"}</strong>
                </p>
              </div>
              <div className="filter-tabs">
                <button
                  type="button"
                  className={`filter-tab ${filter === "all" ? "filter-tab--active" : ""}`}
                  onClick={() => setFilter("all")}
                >
                  All ({result.claims.length})
                </button>
                <button
                  type="button"
                  className={`filter-tab ${filter === "high" ? "filter-tab--active" : ""}`}
                  onClick={() => setFilter("high")}
                >
                  High-carbon ({result.summary.high_carbon_claims})
                </button>
              </div>
            </div>

            <div className="claims-list">
              {filteredClaims.map((claim) => (
                <ClaimCard
                  key={claim.claim_id}
                  claim={claim}
                  expanded={expandedId === claim.claim_id}
                  onToggle={() =>
                    setExpandedId((current) => (current === claim.claim_id ? null : claim.claim_id))
                  }
                />
              ))}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
