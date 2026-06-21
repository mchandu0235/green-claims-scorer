import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchHealth, importClaimsFromApi, scoreSampleClaims, uploadClaimsFile } from "./api.js";
import ImportApiPanel from "./ImportApiPanel.jsx";
import ClaimCard from "./ClaimCard.jsx";
import ClaimDetailModal from "./ClaimDetailModal.jsx";
import Heatmap from "./Heatmap.jsx";
import LoadingOverlay from "./LoadingOverlay.jsx";
import ValidationPanel from "./ValidationPanel.jsx";
import { getStoredTheme, toggleTheme } from "./theme.js";
import { LOADING_FADE_MS, wait, withLoadingDelay } from "./utils/loadingDelay.js";

const SOURCE_LABELS = {
  sample: "Sample data (10 claims)",
  upload: "CSV / JSON upload",
  api: "REST API import",
};

export default function App() {
  const [health, setHealth] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingExiting, setLoadingExiting] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Scoring claims…");
  const [error, setError] = useState("");
  const [selectedPostcode, setSelectedPostcode] = useState(null);
  const [selectedClaimId, setSelectedClaimId] = useState(null);
  const [dataSource, setDataSource] = useState(null);
  const [theme, setTheme] = useState(getStoredTheme);
  const claimsSectionRef = useRef(null);

  const backendOnline = health?.status === "ok";

  const applyScoreResult = useCallback((data, source) => {
    setResult(data);
    setDataSource(source);
    setSelectedPostcode(null);
    setError("");
    setSelectedClaimId(null);
  }, []);

  async function finishLoading(data, source) {
    applyScoreResult(data, source);
    setLoadingExiting(true);
    await wait(LOADING_FADE_MS);
    setLoading(false);
    setLoadingExiting(false);
  }

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: "down", ollama_available: false }));
  }, []);

  async function loadSampleData() {
    if (!backendOnline) {
      setError("Backend is offline. Start the API on port 8000, then try again.");
      return;
    }

    setLoadingMessage("Loading sample data…");
    setLoading(true);
    setLoadingExiting(false);
    setError("");
    try {
      const data = await withLoadingDelay(scoreSampleClaims());
      await finishLoading(data, "sample");
    } catch (err) {
      setError(err.message || "Failed to load sample data.");
      setLoading(false);
      setLoadingExiting(false);
    }
  }

  async function onUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!backendOnline) {
      setError("Backend is offline. Start the API on port 8000 before uploading.");
      event.target.value = "";
      return;
    }

    setLoadingMessage("Uploading and scoring…");
    setLoading(true);
    setLoadingExiting(false);
    setError("");
    try {
      const data = await withLoadingDelay(uploadClaimsFile(file));
      await finishLoading(data, "upload");
    } catch (err) {
      setError(err.message || "Upload failed. Use CSV/JSON with claim_id, asset_type, repair_cost, settlement_type, location.");
      setLoading(false);
      setLoadingExiting(false);
    } finally {
      event.target.value = "";
    }
  }

  async function onImportFromApi(url, apiToken) {
    if (!backendOnline) {
      setError("Backend is offline. Start the API on port 8000 before importing.");
      return;
    }

    setLoadingMessage("Importing from API…");
    setLoading(true);
    setLoadingExiting(false);
    setError("");
    try {
      const data = await withLoadingDelay(importClaimsFromApi(url, apiToken));
      await finishLoading(data, "api");
    } catch (err) {
      setError(err.message || "Import failed. Check the URL returns a JSON claims array.");
      setLoading(false);
      setLoadingExiting(false);
    }
  }

  const selectedClaim = useMemo(() => {
    if (!result || !selectedClaimId) return null;
    return result.claims.find((c) => c.claim_id === selectedClaimId) ?? null;
  }, [result, selectedClaimId]);

  const regionClaims = useMemo(() => {
    if (!result) return [];
    if (!selectedPostcode) return result.claims;
    return result.claims.filter((claim) => claim.postcode_area === selectedPostcode);
  }, [result, selectedPostcode]);

  const queueEmptyMessage = useMemo(() => {
    if (selectedPostcode) return `No claims found in ${selectedPostcode}.`;
    return "No claims to display.";
  }, [selectedPostcode]);

  const handleSelectPostcode = useCallback((postcodeArea) => {
    setSelectedPostcode((current) => (current === postcodeArea ? null : postcodeArea));
  }, []);

  useEffect(() => {
    if (!selectedPostcode || !result) return;
    claimsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [selectedPostcode, result]);

  const statusLabel = backendOnline ? "API ready" : "Backend offline";
  const themeLabel = theme === "forest" ? "Forest" : "Command";

  function handleThemeToggle() {
    setTheme(toggleTheme());
  }

  return (
    <div className="app-shell">
      <div className="bg-glow bg-glow--left" aria-hidden="true" />
      <div className="bg-glow bg-glow--right" aria-hidden="true" />

      <header className="topbar">
        <div className="brand">
          <button
            type="button"
            className="brand__icon"
            onClick={handleThemeToggle}
            title={`${themeLabel} theme · click to switch`}
            aria-label={`Switch color theme from ${themeLabel}`}
          >
            🌿
          </button>
          <div>
            <span className="brand__eyebrow">Carbon Triage System</span>
            <h1>Green Claims Scorer</h1>
          </div>
        </div>
        <div className="topbar__actions">
          <div className={`status-badge ${backendOnline ? "status-badge--ok" : "status-badge--warn"}`}>
            <span className="status-dot" />
            {statusLabel}
          </div>
        </div>
      </header>

      {!backendOnline && (
        <div className="alert alert--error backend-banner" role="alert">
          <strong>Backend offline</strong>
          <span>
            Start the API with{" "}
            <code>cd backend && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000</code>
          </span>
        </div>
      )}

      <section className="toolbar panel">
        <div className="toolbar__intro">
          <strong>Choose a data source</strong>
          <span>No claims are loaded until you pick one of the options below.</span>
        </div>
        <div className="toolbar__actions">
          <button
            type="button"
            className="btn btn--primary"
            onClick={loadSampleData}
            disabled={loading || !backendOnline}
          >
            {loading ? "Loading…" : "Load sample data"}
          </button>
          <label className={`btn btn--ghost upload-btn ${!backendOnline ? "btn--disabled" : ""}`}>
            Upload CSV / JSON
            <input type="file" accept=".csv,.json" onChange={onUpload} hidden disabled={!backendOnline || loading} />
          </label>
          <ImportApiPanel disabled={!backendOnline} loading={loading} onImport={onImportFromApi} />
        </div>
      </section>

      {(loading || loadingExiting) && <LoadingOverlay message={loadingMessage} exiting={loadingExiting} />}

      {error && <div className="alert alert--error">{error}</div>}

      {!result && !loading && backendOnline && (
        <section className="empty-state panel">
          <div className="empty-state__icon">📋</div>
          <h2>Ready to triage your portfolio</h2>
          <p>
            No claims loaded yet. Choose <strong>Load sample data</strong>, <strong>Upload CSV / JSON</strong>, or{" "}
            <strong>Import from API</strong> above.
          </p>
          <ul className="empty-state__list">
            <li>Sample data — 10 demo motor &amp; heating claims (C001–C010)</li>
            <li>Upload — use your own CSV or JSON file</li>
            <li>API — pull claims from another system&apos;s REST URL</li>
          </ul>
        </section>
      )}

      {!result && !loading && !backendOnline && (
        <section className="empty-state panel empty-state--offline">
          <div className="empty-state__icon">⚠️</div>
          <h2>Waiting for the API</h2>
          <p>Start the FastAPI backend, then choose a data source above.</p>
        </section>
      )}

      {result?.validation && !loading && <ValidationPanel validation={result.validation} />}

      {result && (
        <main className={`dashboard ${loading ? "dashboard--pending" : "dashboard--ready"}`}>
          <section className="hero-strip">
            <div className="hero-strip__primary">
              <span className="hero-strip__label">CO₂ reduction potential</span>
              <strong className="hero-strip__value">
                {result.summary.total_estimated_co2_savings_kg.toLocaleString()} kg
              </strong>
              <span className="hero-strip__sub">
                avoidable across {result.summary.high_carbon_claims} high-impact claims ·{" "}
                {result.summary.reduction_potential_pct}% portfolio reduction
              </span>
            </div>

            <div className="hero-strip__metrics">
              <div className="hero-metric hero-metric--slate">
                <span>Total claims</span>
                <strong>{result.summary.total_claims}</strong>
              </div>
              <div className="hero-metric hero-metric--red">
                <span>High impact</span>
                <strong>{result.summary.high_carbon_claims}</strong>
              </div>
              <div className="hero-metric hero-metric--amber">
                <span>Avg score</span>
                <strong>{result.summary.average_green_score}</strong>
              </div>
            </div>

            {dataSource && (
              <p className="hero-strip__source">
                Loaded via <strong>{SOURCE_LABELS[dataSource]}</strong> · Top interventions:{" "}
                <strong>{result.summary.top_intervention_claims.join(", ") || "None"}</strong>
              </p>
            )}
          </section>

          <section className="workspace panel">
            <Heatmap
              variant="command"
              embedded
              regions={result.heatmap}
              claims={result.claims}
              selectedPostcode={selectedPostcode}
              onSelectPostcode={handleSelectPostcode}
            />

            <div className="workspace__divider" aria-hidden="true" />

            <section className="claims-section claims-queue" ref={claimsSectionRef}>
              <header className="claims-queue__head">
                <h2 className="claims-queue__title">Claim Queue</h2>
                <p className="claims-queue__subtitle">
                  {regionClaims.length} {regionClaims.length === 1 ? "claim" : "claims"} · handler triage by carbon
                  impact
                </p>
              </header>

              {selectedPostcode && (
                <div className="queue-region">
                  <span>
                    Showing <strong>{selectedPostcode}</strong>
                  </span>
                  <button type="button" className="queue-region__clear" onClick={() => setSelectedPostcode(null)}>
                    Clear
                  </button>
                </div>
              )}

              {regionClaims.length === 0 ? (
                <p className="claims-empty">{queueEmptyMessage}</p>
              ) : (
                <div className="claims-list">
                  {regionClaims.map((claim, index) => (
                    <ClaimCard
                      key={claim.claim_id}
                      claim={claim}
                      index={index}
                      selected={selectedClaimId === claim.claim_id}
                      onSelect={setSelectedClaimId}
                    />
                  ))}
                </div>
              )}
            </section>
          </section>
        </main>
      )}

      {selectedClaim && (
        <ClaimDetailModal claim={selectedClaim} onClose={() => setSelectedClaimId(null)} />
      )}
    </div>
  );
}
