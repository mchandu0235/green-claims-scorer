import { createPortal } from "react-dom";

const STEPS = ["Reading claims", "Running carbon checks", "Scoring with AI", "Building heatmap"];
const STEP_STAGGER_MS = 120;

export default function LoadingOverlay({ message = "Working on your claims…", exiting = false }) {
  return createPortal(
    <div
      className={`loading-overlay ${exiting ? "loading-overlay--exiting" : ""}`}
      role="status"
      aria-live="polite"
      aria-busy={!exiting}
    >
      <div className={`loading-overlay__card ${exiting ? "loading-overlay__card--exiting" : ""}`}>
        <div className="loading-orbit" aria-hidden="true">
          <span className="loading-orbit__ring loading-orbit__ring--outer" />
          <span className="loading-orbit__ring loading-orbit__ring--middle" />
          <span className="loading-orbit__ring loading-orbit__ring--inner" />
          <span className="loading-orbit__core">🌿</span>
        </div>

        <p className="loading-overlay__title">{exiting ? "Ready!" : message}</p>
        {exiting && <p className="loading-overlay__subtitle">Opening your dashboard…</p>}

        <div className="loading-progress">
          <span
            className={`loading-progress__bar ${exiting ? "loading-progress__bar--complete" : "loading-progress__bar--active"}`}
          />
        </div>

        <ul className="loading-steps">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="loading-steps__item"
              style={{ animationDelay: `${index * STEP_STAGGER_MS}ms` }}
            >
              <span className="loading-steps__dot" />
              {step}
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
