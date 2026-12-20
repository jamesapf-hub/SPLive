import { useState } from "react";
import { YEAR_META, type YearLevel } from "../words/data";
import { RemoteGpsController } from "./RemoteGpsController";
import { RemoteMathsController } from "./RemoteMathsController";
import { RemoteWordsController } from "./RemoteWordsController";
import { RemoteY6Controller } from "./RemoteY6Controller";
import { isValidRoomCode, normalizeRoomCode } from "./protocol";
import { useTvSocket } from "./useTvSocket";

type RemoteApp = "menu" | "maths" | "year-6-maths" | "year-6-gps" | YearLevel;

interface TvRemoteProps {
  initialCode?: string;
  initialApp?: string | null;
  onBack: () => void;
}

function parseInitialApp(raw: string | null | undefined): RemoteApp {
  if (!raw) return "menu";
  if (raw === "maths") return "maths";
  if (raw === "year-6-maths") return "year-6-maths";
  if (raw === "year-6-gps") return "year-6-gps";
  const match = /^year-([3456])$/.exec(raw);
  if (match) return Number(match[1]) as YearLevel;
  return "menu";
}

export function TvRemote({ initialCode = "", initialApp = null, onBack }: TvRemoteProps) {
  const cleanInitial = normalizeRoomCode(initialCode);
  const [codeInput, setCodeInput] = useState(cleanInitial);
  const [connectedCode, setConnectedCode] = useState<string | null>(
    isValidRoomCode(cleanInitial) ? cleanInitial : null
  );
  const [activeApp, setActiveApp] = useState<RemoteApp>(() => parseInitialApp(initialApp));

  const { status, tvConnected, send, disconnect } = useTvSocket({
    code: connectedCode,
    role: "phone",
  });

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(codeInput);
    if (!isValidRoomCode(code)) return;
    setConnectedCode(code);
  };

  const handleDisconnect = () => {
    disconnect();
    setConnectedCode(null);
    setActiveApp("menu");
  };

  if (!connectedCode) {
    return (
      <main className="app-shell">
        <section className="card card--rainbow card--start start-screen" aria-label="Connect to TV">
          <div className="hub-nav-row">
            <button type="button" className="back-link back-link--btn" onClick={onBack}>
              ← Back
            </button>
          </div>
          <h1 className="title">Enter TV Code</h1>
          <p className="subtitle">Type the 4-digit code shown on your TV or smartboard.</p>

          <form className="typing-form" style={{ width: "100%", maxWidth: 320 }} onSubmit={handleJoin}>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoFocus
              className="word-input tv-code-input"
              value={codeInput}
              onChange={(e) => setCodeInput(normalizeRoomCode(e.target.value))}
              placeholder="0000"
              aria-label="4-digit TV code"
            />
            <button
              type="submit"
              className="btn-primary"
              style={{ maxWidth: "none" }}
              disabled={!isValidRoomCode(codeInput)}
            >
              Connect to TV
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell remote-shell">
      <div className="remote-status-bar">
        <span className={`tv-mini-pill${tvConnected ? " tv-mini-pill--ok" : " tv-mini-pill--warn"}`}>
          {status === "connecting"
            ? `Connecting ${connectedCode}…`
            : tvConnected
              ? `📺 TV ${connectedCode} • Linked`
              : `Waiting for TV ${connectedCode}…`}
        </span>
        <button type="button" className="tv-mini-btn" onClick={handleDisconnect}>
          Disconnect
        </button>
      </div>

      {activeApp === "menu" && (
        <section className="card card--rainbow start-screen" aria-label="Choose app for TV">
          <h2 className="title">Send to TV</h2>

          <div className="hub-grid" style={{ width: "100%", flex: "0 0 auto", gridTemplateRows: "auto" }}>
            <button
              type="button"
              className="hub-card hub-card--blue"
              style={{ padding: "14px 10px" }}
              onClick={() => setActiveApp("maths")}
            >
              <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>Times Tables</span>
              <span className="hub-card-sub">Year 4 MTC</span>
            </button>
            <button
              type="button"
              className="hub-card hub-card--indigo"
              style={{ padding: "14px 10px" }}
              onClick={() => setActiveApp("year-6-maths")}
            >
              <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>Year 6 Maths</span>
              <span className="hub-card-sub">KS2 SATs</span>
            </button>
            <button
              type="button"
              className="hub-card hub-card--teal"
              style={{ padding: "14px 10px", gridColumn: "1 / -1" }}
              onClick={() => setActiveApp("year-6-gps")}
            >
              <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>Year 6 SPaG</span>
              <span className="hub-card-sub">KS2 SATs Grammar, Punctuation &amp; Spelling</span>
            </button>
          </div>

          <div className="year-grid" style={{ width: "100%", flex: "0 0 auto" }}>
            {YEAR_META.map((meta) => (
              <button
                key={meta.year}
                type="button"
                className="year-card"
                style={{ borderColor: meta.border, backgroundColor: meta.bg, padding: "12px 8px" }}
                onClick={() => setActiveApp(meta.year)}
              >
                <span className="year-card-title" style={{ color: meta.accent }}>
                  {meta.label}
                </span>
                <span className="year-card-ages">Words</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {activeApp === "maths" && (
        <RemoteMathsController send={send} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "year-6-maths" && (
        <RemoteY6Controller send={send} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "year-6-gps" && (
        <RemoteGpsController send={send} onExit={() => setActiveApp("menu")} />
      )}

      {typeof activeApp === "number" && (
        <RemoteWordsController
          year={activeApp}
          send={send}
          onExit={() => setActiveApp("menu")}
        />
      )}
    </main>
  );
}
