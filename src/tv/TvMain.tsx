import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { IconTileGrid } from "../shared/IconTileGrid";
import { InstallShareRow } from "../shared/InstallShareRow";
import { PageHeader } from "../shared/PageHeader";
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
      <section className="card card--rainbow card--wide start-screen" aria-label="TV Mode">
        <PageHeader
          left={!isInstalled ? <a className="back-link" href="/">← Home</a> : undefined}
        />
        <h1 className="title">TV Mode</h1>
        <p className="subtitle">
          Run solo practice, Family Quiz Night, or Classroom Quick-Rounds on a TV, smartboard, or this screen.
        </p>

        <IconTileGrid
          ariaLabel="Choose TV mode"
          items={[
            {
              id: "display",
              icon: "tv",
              title: "TV Display",
              sub: "Show questions on a TV or board (get code)",
              accent: "#2563EB",
              bg: "#EFF6FF",
              border: "#BFDBFE",
              onClick: () => setMode("display"),
              autoFocus: true,
            },
            {
              id: "remote",
              icon: "phone",
              title: "Phone Remote",
              sub: "Control a TV Display from your phone",
              accent: "#7C3AED",
              bg: "#F5F3FF",
              border: "#DDD6FE",
              onClick: () => setMode("remote"),
            },
            {
              id: "local_family",
              icon: "users",
              title: "Family Quiz",
              sub: "2–8 players • mixed years on this screen",
              accent: "#D97706",
              bg: "#FFFBEB",
              border: "#FDE68A",
              onClick: () => setMode("local_family"),
            },
            {
              id: "local_class",
              icon: "board",
              title: "Class Round",
              sub: "Whole-class whiteboard quick-rounds",
              accent: "#059669",
              bg: "#ECFDF5",
              border: "#A7F3D0",
              onClick: () => setMode("local_class"),
            },
          ]}
        />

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
