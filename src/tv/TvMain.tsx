import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { InstallShareRow } from "../shared/InstallShareRow";
import { registerRootServiceWorker } from "../shared/registerSw";
import { copyShareUrl } from "../shared/shareLink";
import { usePwa } from "../shared/usePwa";
import { TvDisplay } from "./TvDisplay";
import { TvRemote } from "./TvRemote";
import { isValidRoomCode, normalizeRoomCode } from "./protocol";
import "../shared/styles.css";

type Mode = "choose" | "display" | "remote";

function TvEntry() {
  const { isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const params = new URLSearchParams(window.location.search);
  const urlDisplay = normalizeRoomCode(params.get("display") ?? "");
  const urlCode = normalizeRoomCode(params.get("code") ?? "");
  const urlJoin = params.get("join") === "1";
  const urlApp = params.get("app");

  const [mode, setMode] = useState<Mode>(() => {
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

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--start start-screen" aria-label="TV Mode">
        <div className="hub-nav-row">
          {!isInstalled ? <a className="back-link" href="/">← Home</a> : <span />}
        </div>
        <h1 className="title">TV Mode</h1>
        <p className="subtitle">
          Show words, pictures and play sound on a TV or smartboard while typing from a phone.
        </p>

        <div className="results-actions" style={{ width: "100%", maxWidth: 380 }}>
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
