import { useState } from "react";
import Modal from "./Modal.jsx";

const DEMO_URL = "http://127.0.0.1:8000/api/demo/claims";

export default function ImportApiPanel({ disabled, loading, onImport }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(DEMO_URL);
  const [apiToken, setApiToken] = useState("");

  function closeModal() {
    if (loading) return;
    setOpen(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    await onImport(url.trim(), apiToken.trim() || undefined);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="btn btn--ghost"
        onClick={() => setOpen(true)}
        disabled={disabled || loading}
      >
        Import from API
      </button>

      <Modal open={open} onClose={closeModal} title="Import claims from API" size="lg">
        <p className="modal-lead">
          Paste a REST URL that returns a JSON array of claims. We fetch, validate, and score them automatically.
        </p>

        <form className="import-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>API URL</span>
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://your-system.example.com/claims"
              required
              disabled={loading}
            />
          </label>

          <label className="field">
            <span>Bearer token (optional)</span>
            <input
              type="password"
              value={apiToken}
              onChange={(event) => setApiToken(event.target.value)}
              placeholder="Only if the endpoint requires auth"
              disabled={loading}
              autoComplete="off"
            />
          </label>

          <div className="import-form__hint">
            <span>Demo endpoint:</span>
            <button
              type="button"
              className="link-btn"
              onClick={() => setUrl(DEMO_URL)}
              disabled={loading}
            >
              {DEMO_URL}
            </button>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn--ghost" onClick={closeModal} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={disabled || loading || !url.trim()}>
              {loading ? "Importing…" : "Import & score"}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
