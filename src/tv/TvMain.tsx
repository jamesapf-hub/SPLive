import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { InstallShareRow } from "../shared/InstallShareRow";
import { registerRootServiceWorker } from "../shared/registerSw";
import { copyShareUrl } from "../shared/shareLink";
import { usePwa } from "../shared/usePwa";
import { RemoteClassRoundController } from "./RemoteClassRoundController";
import { RemoteFamilyController } from "./RemoteFamilyController";
import { TvDisplay } from "./TvDisplay";
import { TvRemote } from "./TvRemote";
import { isValidRoomCode, normalizeRoomCode } from "./protocol";
import "../shared/styles.css";
import "./tvGroup.css";

type Mode = "choose" | "display" | "remote" | "local_family" | "local_class";

function TvEntry() {
  const { isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const params = new URLSearchParams(window.location.search);
  const urlDisplay = normalizeRoomCode(params.get("display") ?? "");
  const urlCode = normalizeRoomCode(params.get("code") ?? "");
  const urlJoin = params.get("join") === "1";
  const urlApp = params.get("app");
  const urlLocal = params.get("local");

  const [mode, setMode] = useState<Mode>(() => {
    if (urlLocal === "family") return "local_family";
    if (urlLocal === "class") return "local_class";
    if (isValidRoomCode(urlDisplay)) return "display";
    if (isValidRoomCode(urlCode) || urlJoin) return "remote";
    return "choose";
  });
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (mode === "display") {
    return (
      <TvDisplay
        initialCode={urlDisplay}
        onBack={() => {
          window.history.replaceState({}, "", "/tv/");
          setMode("choose");
        }}
      />
    );
  }

  if (mode === "remote") {
    return (
      <TvRemote
        initialCode={urlCode}
        initialApp={urlApp}
        onBack={() => {
          window.history.replaceState({}, "", "/tv/");
          setMode("choose");
        }}
      />
    );
  }

  if (mode === "local_family") {
    return (
      <main className="app-shell">
        <RemoteFamilyController
          localMode
          onExit={() => {
            window.history.replaceState({}, "", "/tv/");
            setMode("choose");
          }}
        />
      </main>
    );
  }

  if (mode === "local_class") {
    return (
      <main className="app-shell">
        <RemoteClassRoundController
          localMode
          onExit={() => {
            window.history.replaceState({}, "", "/tv/");
            setMode("choose");
          }}
        />
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--start start-screen" aria-label="TV Mode">
        <div className="hub-nav-row">
          {!isInstalled ? <a className="back-link" href="/">← Home</a> : <span />}
        </div>
        <h1 className="title">TV Mode</h1>
        <p className="subtitle">
          Run solo practice, Family Quiz Night, or Classroom Quick-Rounds on a TV, smartboard, or this screen.
        </p>

        <div className="results-actions" style={{ width: "100%", maxWidth: 420 }}>
          <button
            type="button"
            className="btn-primary"
            autoFocus
            onClick={() => setMode("display")}
          >
            Start TV Display (Get Code)
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setMode("remote")}
          >
            Connect a Phone (Enter Code)
          </button>

          <div className="tv-group-divider" style={{ marginTop: 8 }}>
            Or play on this screen (no phone)
          </div>

          <div className="tv-group-hero-grid">
            <button
              type="button"
              className="hub-card hub-card--amber"
              style={{ padding: "14px 10px" }}
              onClick={() => setMode("local_family")}
            >
              <span className="hub-card-title" style={{ fontSize: "1.05rem" }}>🎉 Family Quiz</span>
              <span className="hub-card-sub">2–8 Players • Mixed Yrs</span>
            </button>
            <button
              type="button"
              className="hub-card hub-card--mint"
              style={{ padding: "14px 10px" }}
              onClick={() => setMode("local_class")}
            >
              <span className="hub-card-title" style={{ fontSize: "1.05rem" }}>🏫 Class Round</span>
              <span className="hub-card-sub">Whiteboard • Reveal</span>
            </button>
          </div>
        </div>

        {!isInstalled && (
          <div className="hub-footer-controls">
            <InstallShareRow
              isInstalled={isInstalled}
              canPromptInstall={canPromptInstall}
              showIosInstallHint={showIosInstallHint}
              onInstall={() => void promptInstall()}
              onShare={() => void handleShare()}
              copied={copied}
            />
          </div>
        )}
      </section>
    </main>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <TvEntry />
    </StrictMode>
  );
}

registerRootServiceWorker();
