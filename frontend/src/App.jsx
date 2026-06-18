import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchHealth, scoreLargeClaims, scoreSampleClaims, uploadClaimsFile } from "./api.js";
import { buildSingleClaimView, findClaimByQuery } from "./claimView.js";
import ClaimCard from "./ClaimCard.jsx";
import Heatmap from "./Heatmap.jsx";
import StatCard from "./StatCard.jsx";

export default function App() {
  const [health, setHealth] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [useOllama, setUseOllama] = useState(true);
  const [useExternalData, setUseExternalData] = useState(false);
  const [filter, setFilter] = useState("all");
  const [claimSearch, setClaimSearch] = useState("");
  const [focusedClaimId, setFocusedClaimId] = useState(null);
  const [dataset, setDataset] = useState("sample");
  const [expandedId, setExpandedId] = useState(null);
  const skipToggleRescore = useRef(true);

  const runSampleScore = useCallback(async () => {
    setLoading(true);
    setError("");
    setSearchError("");
    setFocusedClaimId(null);
    setClaimSearch("");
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
    setSearchError("");
    setFocusedClaimId(null);
    setClaimSearch("");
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

  const focusedClaim = useMemo(() => {
    if (!result || !focusedClaimId) return null;
    return result.claims.find((claim) => claim.claim_id === focusedClaimId) ?? null;
  }, [result, focusedClaimId]);

  const displayResult = useMemo(() => {
    if (!result) return null;
    if (focusedClaim) return buildSingleClaimView(result, focusedClaim);
    return result;
  }, [result, focusedClaim]);

  const filteredClaims = useMemo(() => {
    if (!displayResult) return [];
    if (focusedClaim) return displayResult.claims;
    if (filter === "high") {
      return displayResult.claims.filter((claim) => claim.is_high_carbon);
    }
    return displayResult.claims;
  }, [displayResult, filter, focusedClaim]);

  function handleClaimSearch(event) {
    event.preventDefault();
    if (!result) return;
    const match = findClaimByQuery(result.claims, claimSearch);
    if (!match) {
      setSearchError(`No claim found for “${claimSearch.trim()}”.`);
      setFocusedClaimId(null);
      return;
    }
    setSearchError("");
    setFocusedClaimId(match.claim_id);
    setClaimSearch(match.claim_id);
    setExpandedId(match.claim_id);
    setFilter("all");
  }

  function clearClaimSearch() {
    setClaimSearch("");
    setFocusedClaimId(null);
    setSearchError("");
  }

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

      <form className="global-search panel" onSubmit={handleClaimSearch}>
        <div className="global-search__copy">
          <strong>Find a claim</strong>
          <span>Search by ID to focus the full dashboard on one claim</span>
        </div>
        <input
          type="text"
          className="claim-search__input"
          placeholder="Claim ID — e.g. C001, L042"
          value={claimSearch}
          onChange={(e) => setClaimSearch(e.target.value)}
        />
        <button type="submit" className="btn btn--primary claim-search__btn" disabled={!result || loading}>
          Show claim
        </button>
        {focusedClaimId && (
          <button type="button" className="btn btn--ghost" onClick={clearClaimSearch}>
            Show all claims
          </button>
        )}
      </form>

      {searchError && <div className="alert alert--error">{searchError}</div>}

      {focusedClaim && !loading && (
        <div className="focus-banner panel">
          <strong>Focused view: {focusedClaim.claim_id}</strong>
          <span>
            {focusedClaim.asset_type} · {focusedClaim.location} · green score {focusedClaim.green_score} ·{" "}
            {focusedClaim.carbon_category} carbon
          </span>
        </div>
      )}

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

      {result?.external_data_enabled && !loading && !focusedClaim && (
        <div className="external-banner panel">
          <strong>External data active — all scored claims enriched</strong>
          <span>
            Expand any claim for region, grid carbon, GHG benchmark, and heating profile.
          </span>
        </div>
      )}

      {error && <div className="alert alert--error">{error}</div>}

      {displayResult && (
        <main className={`dashboard ${loading ? "dashboard--dimmed" : ""}`}>
          <section className="stats-row">
            <StatCard label="Total claims" value={displayResult.summary.total_claims} accent="slate" />
            <StatCard
              label="High-carbon flagged"
              value={displayResult.summary.high_carbon_claims}
              hint={
                focusedClaim
                  ? focusedClaim.is_high_carbon
                    ? "This claim is high-carbon"
                    : "This claim is not high-carbon"
                  : `${Math.round((displayResult.summary.high_carbon_claims / displayResult.summary.total_claims) * 100)}% of portfolio`
              }
              accent="red"
            />
            <StatCard label="Avg green score" value={displayResult.summary.average_green_score} accent="amber" />
            <StatCard
              label="CO₂ reduction potential"
              value={`${displayResult.summary.reduction_potential_pct}%`}
              hint={`${displayResult.summary.total_estimated_co2_savings_kg.toLocaleString()} kg CO₂e`}
              accent="green"
            />
          </section>

          <Heatmap regions={displayResult.heatmap} />

          <section className="claims-section panel">
            <div className="panel__header">
              <div>
                <h2>{focusedClaim ? "Claim details" : "Claim-level scores"}</h2>
                <p>
                  {focusedClaim ? (
                    <>
                      Viewing <strong>{focusedClaim.claim_id}</strong> only — click Show all claims to reset
                    </>
                  ) : (
                    <>
                      Top interventions:{" "}
                      <strong>{displayResult.summary.top_intervention_claims.join(", ") || "None"}</strong>
                    </>
                  )}
                </p>
              </div>
              {!focusedClaim && (
                <div className="filter-tabs">
                  <button
                    type="button"
                    className={`filter-tab ${filter === "all" ? "filter-tab--active" : ""}`}
                    onClick={() => setFilter("all")}
                  >
                    All ({displayResult.claims.length})
                  </button>
                  <button
                    type="button"
                    className={`filter-tab ${filter === "high" ? "filter-tab--active" : ""}`}
                    onClick={() => setFilter("high")}
                  >
                    High-carbon ({result.summary.high_carbon_claims})
                  </button>
                </div>
              )}
            </div>

            <div className="claims-list">
              {filteredClaims.map((claim) => (
                <ClaimCard
                  key={claim.claim_id}
                  claim={claim}
                  expanded={focusedClaim ? true : expandedId === claim.claim_id}
                  highlighted={focusedClaim?.claim_id === claim.claim_id}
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
