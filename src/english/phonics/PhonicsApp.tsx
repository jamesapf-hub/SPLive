import { useRef, useState } from "react";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { resolveVoiceAudioUrl } from "../../shared/voice";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import { AlienSvg } from "./AlienSvg";
import { PHONICS_2024, PHONICS_2025, type PhonicsWord } from "./data";

type Mode = "check" | "practice";
type Phase = "start" | "active" | "results";

function SoundWord({ word, graphemes, showButtons }: { word: string; graphemes: string[]; showButtons: boolean }) {
  if (!showButtons) {
    return <div className="phonics-big-word">{word}</div>;
  }
  return (
    <div className="phonics-big-word phonics-big-word--buttons" aria-label={word}>
      {graphemes.map((g, i) => {
        const isSplit = g.includes("_");
        const clean = g.replace("_e", "–e");
        const isDigraph = !isSplit && clean.length >= 2;
        return (
          <span key={`${g}-${i}`} className="phonics-g-unit">
            <span className="phonics-g-text">{isSplit ? clean.slice(0, 1) : clean}</span>
            <span
              className={
                isDigraph ? "phonics-bar" : isSplit ? "phonics-bar phonics-bar--split" : "phonics-dot"
              }
              aria-hidden="true"
            />
          </span>
        );
      })}
      <span className="phonics-split-note">({word})</span>
    </div>
  );
}

interface PhonicsAppProps {
  embedded?: boolean;
  onExit?: () => void;
}

export function PhonicsApp({ embedded = false, onExit }: PhonicsAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [mode, setMode] = useState<Mode>("check");
  const [year, setYear] = useState<2025 | 2024>(2025);
  const [showButtons, setShowButtons] = useState(true);
  const [words, setWords] = useState<PhonicsWord[]>([]);
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<boolean[]>([]);
  const [showCert, setShowCert] = useState(false);
  const [copied, setCopied] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const y1 = YEAR_THEME[1];

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const start = () => {
    const bank = year === 2025 ? PHONICS_2025 : PHONICS_2024;
    const list =
      mode === "check"
        ? bank
        : [...bank].sort(() => Math.random() - 0.5).slice(0, 10);
    setWords(list);
    setIndex(0);
    setScores([]);
    setPhase("active");
  };

  const playWord = (url?: string) => {
    if (!url) return;
    const a = audioRef.current ?? new Audio();
    audioRef.current = a;
    a.src = resolveVoiceAudioUrl(url);
    a.play().catch(() => {});
  };

  const record = (ok: boolean) => {
    const next = [...scores, ok];
    setScores(next);
    if (index + 1 >= words.length) {
      setPhase("results");
    } else {
      setIndex((i) => i + 1);
    }
  };

  const cur = words[index];

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      {phase === "start" && (
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Year 1 Phonics Screening">
          <div className="hub-nav-row hub-nav-row--split">
            {embedded && onExit ? (
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← Year 1
              </button>
            ) : !isInstalled ? (
              <a className="back-link" href="/english/">← All Years</a>
            ) : (
              <span />
            )}
            <A11yBar allowReadAloud={false} />
          </div>

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">Phonics Screening</h1>
              <p className="subtitle">Real words and silly alien words with sound buttons.</p>
            </div>

            <div className="blast-controls-col">
              <div className="mode-toggle" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "check"}
                  className={`mode-btn${mode === "check" ? " mode-btn--active" : ""}`}
                  style={mode === "check" ? { background: y1.accent, color: "#FFFFFF" } : undefined}
                  onClick={() => setMode("check")}
                >
                  Official Check (40)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "practice"}
                  className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
                  style={mode === "practice" ? { background: y1.accent, color: "#FFFFFF" } : undefined}
                  onClick={() => setMode("practice")}
                >
                  Quick 10
                </button>
              </div>

              <div className="topic-grid topic-grid--3">
                <button
                  type="button"
                  className={`chip${year === 2025 ? " chip--orange" : ""}`}
                  onClick={() => setYear(2025)}
                >
                  2025 Official
                </button>
                <button
                  type="button"
                  className={`chip${year === 2024 ? " chip--orange" : ""}`}
                  onClick={() => setYear(2024)}
                >
                  2024 Official
                </button>
                <button
                  type="button"
                  className={`chip${showButtons ? " chip--active" : ""}`}
                  onClick={() => setShowButtons((b) => !b)}
                >
                  Sound buttons: {showButtons ? "On" : "Off"}
                </button>
              </div>

              <button
                type="button"
                className="btn-primary"
                style={{ background: y1.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                Start Phonics Check
              </button>

              {!embedded && (
                <InstallShareRow
                  isInstalled={isInstalled}
                  canPromptInstall={canPromptInstall}
                  showIosInstallHint={showIosInstallHint}
                  onInstall={() => void promptInstall()}
                  onShare={() => void handleShare()}
                  copied={copied}
                />
              )}
            </div>
          </div>

          <p className="hub-footer-note">
            2024–2025 checks: © Crown copyright (STA / GOV.UK) • Open Government Licence v3.0
          </p>
        </section>
      )}

      {phase === "active" && cur && (
        <section className="card card--rainbow phonics-card" aria-label={`Word ${index + 1} of ${words.length}`}>
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
            <span className="q-label">Word {index + 1}/{words.length}</span>
            <div className="top-right">
              <button
                type="button"
                className={`sub-chip${showButtons ? " sub-chip--active" : ""}`}
                onClick={() => setShowButtons((b) => !b)}
              >
                • —
              </button>
              <A11yBar allowReadAloud={false} />
            </div>
          </div>

          <div className="phonics-stage">
            <div className="phonics-kind-pill">
              <span className={`badge${cur.isAlien ? " badge--orange" : " badge--teal"}`}>
                {cur.isAlien ? "👾 Alien Word (not real)" : "✓ Real Word"}
              </span>
              <span className="pill">Section {cur.section}</span>
            </div>

            {cur.isAlien && <AlienSvg variant={cur.alienVariant ?? 0} />}

            <SoundWord word={cur.word} graphemes={cur.graphemes} showButtons={showButtons} />

            {cur.audioUrl && (
              <button type="button" className="sub-chip" onClick={() => playWord(cur.audioUrl)}>
                🔊 Hear real word
              </button>
            )}
          </div>

          <div className="phonics-score-row">
            <button type="button" className="btn-secondary phonics-btn-bad" onClick={() => record(false)}>
              ✗ Tricky
            </button>
            <button type="button" className="btn-primary btn-primary--mint" style={{ maxWidth: "none" }} onClick={() => record(true)}>
              ✓ Got it!
            </button>
          </div>
        </section>
      )}

      {phase === "results" && (() => {
        const correctCount = scores.filter(Boolean).length;
        const total = words.length;
        const passGuide = total === 40 ? (correctCount >= 32 ? "Expected standard (32+/40 guide)" : "Keep practising (<32/40 guide)") : `${Math.round((correctCount / total) * 100)}%`;
        return (
          <section className="card card--rainbow card--results" aria-label="Phonics Results">
            <div className="results-header">
              <span className="badge badge--orange">{year} Phonics Check</span>
              <div className="score-ring">
                <span className="score-main">{correctCount}</span>
                <span className="score-total">/ {total}</span>
              </div>
              <span className="pill pill--mint">{passGuide}</span>
            </div>

            <div className="results-list" role="list">
              {words.map((w, i) => (
                <div
                  key={`${w.word}-${i}`}
                  role="listitem"
                  className={`result-row ${scores[i] ? "result-row--correct" : "result-row--wrong"}`}
                >
                  <span className="result-num">{i + 1}</span>
                  <span className="result-target">{w.word} {w.isAlien ? "👾" : ""}</span>
                  <span className={`result-status ${scores[i] ? "result-status--ok" : "result-status--bad"}`}>
                    {scores[i] ? "✓" : "✗"}
                  </span>
                </div>
              ))}
            </div>

            <div className="results-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
                🖨 Print Certificate
              </button>
              <button type="button" className="btn-primary btn-primary--orange" onClick={() => setPhase("start")}>
                Back to Start
              </button>
            </div>

            {showCert && (
              <CertificateModal
                title={`${year} Year 1 Phonics Screening`}
                scoreText={`${correctCount} / ${total}`}
                subtitle={passGuide}
                onClose={() => setShowCert(false)}
              />
            )}
          </section>
        );
      })()}
    </main>
  );
}
