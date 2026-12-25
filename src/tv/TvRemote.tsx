import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { YEAR_META, type YearLevel } from "../words/data";
import { RemoteBlastController } from "./RemoteBlastController";
import { RemoteClassRoundController } from "./RemoteClassRoundController";
import { RemoteFamilyController } from "./RemoteFamilyController";
import { RemoteGpsController } from "./RemoteGpsController";
import { RemoteMathsController } from "./RemoteMathsController";
import { RemotePhonicsController } from "./RemotePhonicsController";
import { RemoteWordsController } from "./RemoteWordsController";
import { RemoteY6Controller } from "./RemoteY6Controller";
import {
  clearRecentTvCode,
  isValidRoomCode,
  loadRecentTvCode,
  normalizeRoomCode,
  saveRecentTvCode,
  type ClientToServerMsg,
  type TvScreenState,
} from "./protocol";
import { useTvSocket } from "./useTvSocket";

type RemoteApp = "menu" | "family" | "class-round" | "blast" | "phonics" | "maths" | "year-6-maths" | "year-6-gps" | YearLevel;

interface TvRemoteProps {
  initialCode?: string;
  initialApp?: string | null;
  onBack: () => void;
}

function parseInitialApp(raw: string | null | undefined): RemoteApp {
  if (!raw) return "menu";
  if (raw === "family") return "family";
  if (raw === "class-round") return "class-round";
  if (raw === "blast") return "blast";
  if (raw === "phonics") return "phonics";
  if (raw === "maths") return "maths";
  if (raw === "year-6-maths") return "year-6-maths";
  if (raw === "year-6-gps") return "year-6-gps";
  const match = /^year-([23456])$/.exec(raw);
  if (match) return Number(match[1]) as YearLevel;
  return "menu";
}

export function TvRemote({ initialCode = "", initialApp = null, onBack }: TvRemoteProps) {
  const cleanInitial = normalizeRoomCode(initialCode);
  const [codeInput, setCodeInput] = useState(() => cleanInitial || loadRecentTvCode("phone"));
  const [connectedCode, setConnectedCode] = useState<string | null>(
    isValidRoomCode(cleanInitial) ? cleanInitial : null
  );
  const [activeApp, setActiveApp] = useState<RemoteApp>(() => parseInitialApp(initialApp));
  const latestStateRef = useRef<TvScreenState>({ kind: "lobby" });

  const { status, tvConnected, send, disconnect } = useTvSocket({
    code: connectedCode,
    role: "phone",
  });

  const sendWithSync = useCallback(
    (msg: ClientToServerMsg) => {
      if (msg.type === "state") {
        latestStateRef.current = msg.state;
      }
      return send(msg);
    },
    [send]
  );

  useEffect(() => {
    if (!connectedCode) return;
    saveRecentTvCode("phone", connectedCode);
    const appParam =
      activeApp === "menu"
        ? null
        : typeof activeApp === "number"
          ? `year-${activeApp}`
          : activeApp;
    const nextUrl = appParam
      ? `/tv/?code=${connectedCode}&app=${appParam}`
      : `/tv/?code=${connectedCode}`;
    window.history.replaceState({}, "", nextUrl);
  }, [activeApp, connectedCode]);

  useEffect(() => {
    if (activeApp === "menu") {
      latestStateRef.current = { kind: "lobby" };
      if (connectedCode && status === "open") {
        send({ type: "state", state: { kind: "lobby" } });
      }
    }
  }, [activeApp, connectedCode, send, status]);

  useEffect(() => {
    if (!connectedCode || status !== "open" || !tvConnected) return;
    send({ type: "state", state: latestStateRef.current });
  }, [connectedCode, send, status, tvConnected]);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeRoomCode(codeInput);
    if (!isValidRoomCode(code)) return;
    setConnectedCode(code);
  };

  const handleDisconnect = () => {
    send({ type: "state", state: { kind: "lobby" } });
    latestStateRef.current = { kind: "lobby" };
    clearRecentTvCode("phone");
    disconnect();
    window.history.replaceState({}, "", "/tv/");
    setConnectedCode(null);
    setCodeInput("");
    setActiveApp("menu");
  };

  if (!connectedCode) {
    return (
      <main className="app-shell">
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Connect to TV">
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onBack}>
                ← Back
              </button>
            }
          />
          <div className="tv-setup-body">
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
          </div>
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
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Choose app for TV">
          <div className="tv-setup-body">
            <h2 className="title">Send to TV</h2>

            <div className="tv-group-hero-grid">
              <button
                type="button"
                className="hub-card hub-card--amber"
                style={{ padding: "14px 10px" }}
                onClick={() => setActiveApp("family")}
              >
                <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>🎉 Family Quiz</span>
                <span className="hub-card-sub">2–8 Players • Mixed Yrs</span>
              </button>
              <button
                type="button"
                className="hub-card hub-card--mint"
                style={{ padding: "14px 10px" }}
                onClick={() => setActiveApp("class-round")}
              >
                <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>🏫 Class Round</span>
                <span className="hub-card-sub">Whiteboard • Reveal</span>
              </button>
            </div>

            <div className="tv-group-divider">Solo Practice</div>

            <div className="hub-grid" style={{ width: "100%", flex: "0 0 auto", gridTemplateRows: "auto" }}>
              <button
                type="button"
                className="hub-card hub-card--amber"
                style={{ padding: "14px 10px" }}
                onClick={() => setActiveApp("blast")}
              >
                <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>⚡ 5-Min Blast</span>
                <span className="hub-card-sub">Reception – Year 6</span>
              </button>
              <button
                type="button"
                className="hub-card hub-card--orange"
                style={{ padding: "14px 10px" }}
                onClick={() => setActiveApp("phonics")}
              >
                <span className="hub-card-title" style={{ fontSize: "1.08rem" }}>🔤 Phonics</span>
                <span className="hub-card-sub">Reception – Year 2</span>
              </button>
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
          </div>
        </section>
      )}

      {activeApp === "family" && (
        <RemoteFamilyController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "class-round" && (
        <RemoteClassRoundController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "blast" && (
        <RemoteBlastController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "phonics" && (
        <RemotePhonicsController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "maths" && (
        <RemoteMathsController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "year-6-maths" && (
        <RemoteY6Controller send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {activeApp === "year-6-gps" && (
        <RemoteGpsController send={sendWithSync} onExit={() => setActiveApp("menu")} />
      )}

      {typeof activeApp === "number" && (
        <RemoteWordsController
          year={activeApp}
          send={sendWithSync}
          onExit={() => setActiveApp("menu")}
        />
      )}
    </main>
  );
}
