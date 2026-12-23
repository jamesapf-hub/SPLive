import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { A11yBar } from "../shared/A11yBar";
import { registerRootServiceWorker } from "../shared/registerSw";
import "../shared/styles.css";

function HomePage() {
  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide start-screen" aria-label="Primary Practice">
        <div className="hub-nav-row hub-nav-row--end">
          <A11yBar allowReadAloud={false} />
        </div>
        <h1 className="title">Primary Practice</h1>
        <p className="subtitle">Pick a 5-minute blast, numbers, or words to start.</p>

        <div className="hub-grid hub-grid--three">
          <a className="hub-card hub-card--amber" href="/blast/">
            <span className="hub-icon-box hub-icon-box--amber" aria-hidden="true">⚡</span>
            <span className="hub-card-title">5-Min Blast</span>
          </a>

          <a className="hub-card hub-card--blue" href="/maths/">
            <span className="hub-icon-box hub-icon-box--blue" aria-hidden="true">×</span>
            <span className="hub-card-title">Numbers</span>
          </a>

          <a className="hub-card hub-card--mint" href="/english/">
            <span className="hub-icon-box hub-icon-box--mint" aria-hidden="true">A</span>
            <span className="hub-card-title">Words</span>
          </a>
        </div>

        <div className="sub-actions-row">
          <a className="sub-chip tv-hub-link" href="/tv/">
            📺 TV Mode
          </a>
          <a className="sub-chip" href="/explore/">
            🌍 Explore
          </a>
          <a className="sub-chip" href="/eleven-plus/">
            🧩 11+ Prep
          </a>
        </div>
      </section>
    </main>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <HomePage />
    </StrictMode>
  );
}

registerRootServiceWorker();
