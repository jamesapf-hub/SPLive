import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { AlienSvg } from "../english/phonics/AlienSvg";
import { SoundWord, SuffixWordDisplay, TrickyWordDisplay } from "../english/phonics/PhonicsCardDisplay";
import { QuickMathsVisual, hasQuickMathsVisual } from "../maths/quick/VisualMathsSvg";
import { DiagramSvg } from "../maths/year6/components/DiagramSvg";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import type { Y6DiagramSpec } from "../maths/year6/types";
import { WordIllustration } from "../words/components/WordIllustration";
import { ALL_WORDS, type WordEntry } from "../words/data";
import { computeLetterDiff } from "../words/lib/game";
import {
  playTestDictation,
  speakSentence,
  speakWord,
  stopSpeaking,
} from "../words/lib/speech";
import { A11yBar } from "../shared/A11yBar";
import { PageHeader } from "../shared/PageHeader";
import { resolveVoiceAudioUrl } from "../shared/voice";
import {
  isValidRoomCode,
  loadRecentTvCode,
  normalizeRoomCode,
  saveRecentTvCode,
  type ServerToClientMsg,
  type TvScreenState,
} from "./protocol";
import { TvGroupScreens, isGroupTvScreen } from "./TvGroupScreens";
import { useTvSocket } from "./useTvSocket";

interface TvDisplayProps {
  initialCode?: string;
  onBack: () => void;
}

const WORD_BY_ID = new Map<string, WordEntry>(ALL_WORDS.map((w) => [w.id, w]));

function unlockTvAudio(): void {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      const ctx = new Ctx();
      const buffer = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(ctx.destination);
      src.start(0);
      void ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore restricted audio unlock edge cases.
  }
}

export function TvDisplay({ initialCode = "", onBack }: TvDisplayProps) {
  const cleanInitial = normalizeRoomCode(initialCode);
  const hasInitialRoom = isValidRoomCode(cleanInitial);
  const [unlocked, setUnlocked] = useState(hasInitialRoom);
  const [soundUnlocked, setSoundUnlocked] = useState(false);
  const [code, setCode] = useState<string | null>(hasInitialRoom ? cleanInitial : null);
  const [qrSvg, setQrSvg] = useState<string>("");
  const [allocError, setAllocError] = useState<string | null>(null);
  const [allocating, setAllocating] = useState(false);
  const [screen, setScreen] = useState<TvScreenState>({ kind: "lobby" });
  const [audioBadge, setAudioBadge] = useState<string | null>(null);

  const generateQrForCode = useCallback(async (roomCode: string) => {
    const joinUrl = `${window.location.origin}/tv/?code=${roomCode}`;
    const svg = await QRCode.toString(joinUrl, {
      type: "svg",
      margin: 1,
      width: 240,
      color: { dark: "#0F172A", light: "#FFFFFF" },
    });
    setQrSvg(svg);
  }, []);

  useEffect(() => {
    if (!hasInitialRoom) return undefined;
    saveRecentTvCode("tv", cleanInitial);
    void generateQrForCode(cleanInitial).catch(() => {});
    return undefined;
  }, [cleanInitial, generateQrForCode, hasInitialRoom]);

  useEffect(() => {
    if (!unlocked || soundUnlocked) return undefined;
    const unlockOnGesture = () => {
      unlockTvAudio();
      setSoundUnlocked(true);
    };
    window.addEventListener("pointerdown", unlockOnGesture, { once: true });
    window.addEventListener("keydown", unlockOnGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
  }, [soundUnlocked, unlocked]);

  const allocateCode = useCallback(async () => {
    setAllocating(true);
    setAllocError(null);
    stopSpeaking();
    setScreen({ kind: "lobby" });

    try {
      const res = await fetch("/api/tv/room", { method: "POST" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { code?: string };
      if (!data.code) {
        throw new Error("Missing code");
      }
      setCode(data.code);
      saveRecentTvCode("tv", data.code);
      window.history.replaceState({}, "", `/tv/?display=${data.code}`);
      await generateQrForCode(data.code);
    } catch {
      setAllocError("Could not start a TV room. Check your internet connection and try again.");
    } finally {
      setAllocating(false);
    }
  }, [generateQrForCode]);

  const handleStartTv = useCallback(() => {
    unlockTvAudio();
    setUnlocked(true);
    setSoundUnlocked(true);
    const recentCode = loadRecentTvCode("tv");
    if (isValidRoomCode(recentCode)) {
      setCode(recentCode);
      saveRecentTvCode("tv", recentCode);
      window.history.replaceState({}, "", `/tv/?display=${recentCode}`);
      void generateQrForCode(recentCode).catch(() => {});
      return;
    }
    void allocateCode();
  }, [allocateCode, generateQrForCode]);

  const handleMessage = useCallback((msg: ServerToClientMsg) => {
    if (msg.type === "state") {
      setScreen(msg.state);
      return;
    }
    if (msg.type === "audio") {
      if (msg.action === "stop") {
        stopSpeaking();
        setAudioBadge(null);
        return;
      }
      if (msg.action === "url" && msg.url) {
        setAudioBadge("🔊 Playing audio…");
        const audio = new Audio(resolveVoiceAudioUrl(msg.url));
        audio.onended = () => setAudioBadge(null);
        audio.onerror = () => setAudioBadge(null);
        audio.play().catch(() => setAudioBadge(null));
        return;
      }
      const targetId = msg.wordId;
      if (!targetId) return;
      if (msg.action === "word") {
        setAudioBadge("🔊 Playing word…");
        speakWord(targetId, false);
        window.setTimeout(() => setAudioBadge(null), 1600);
      } else if (msg.action === "slow") {
        setAudioBadge("🐢 Playing slowly…");
        speakWord(targetId, true);
        window.setTimeout(() => setAudioBadge(null), 2200);
      } else if (msg.action === "sentence") {
        setAudioBadge("💬 Playing sentence…");
        speakSentence(targetId);
        window.setTimeout(() => setAudioBadge(null), 3200);
      } else if (msg.action === "dictation") {
        playTestDictation(targetId, (playing) => {
          setAudioBadge(playing ? "🔊 Dictating word…" : null);
        });
      }
    }
  }, []);

  const { status, phoneConnected } = useTvSocket({
    code,
    role: "tv",
    onMessage: handleMessage,
  });

  useEffect(() => {
    const isExam =
      screen.kind === "words_test" ||
      (screen.kind === "maths_question" && screen.mode === "test") ||
      (screen.kind === "maths_pause" && screen.mode === "test") ||
      (screen.kind === "y6_question" && screen.mode === "test") ||
      (screen.kind === "gps_question" && screen.mode === "test") ||
      (screen.kind === "blast_question" && screen.mode === "test");
    document.body.classList.toggle("exam-body", isExam);
    return () => {
      document.body.classList.remove("exam-body");
      stopSpeaking();
    };
  }, [screen]);

  // Step A: Smart TV audio unlock gate (1 click / OK button press).
  if (!unlocked) {
    return (
      <main className="app-shell">
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Start TV Mode">
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onBack}>
                ← Back
              </button>
            }
          />
          <div className="tv-setup-body">
            <h1 className="title">Ready to link your phone?</h1>
            <p className="subtitle">
              Press OK or click below to turn on TV speakers and get a 4-digit pairing code.
            </p>
            <button
              type="button"
              className="btn-primary"
              style={{ maxWidth: 360 }}
              autoFocus
              onClick={handleStartTv}
            >
              Enable TV Sound &amp; Get Code
            </button>
          </div>
        </section>
      </main>
    );
  }

  // Step B: Pairing code + QR code (shown while waiting for phone).
  if (!phoneConnected && screen.kind === "lobby") {
    const hostLabel = window.location.host;
    return (
      <main className="app-shell">
        <section className="card card--rainbow tv-pair-card" aria-label="TV pairing screen">
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={onBack}>
              ← Home
            </button>
            <span className="badge">TV Display • Sound On</span>
            <div className="top-right">
              <button
                type="button"
                className="btn-ghost"
                disabled={allocating}
                onClick={() => void allocateCode()}
              >
                New Code
              </button>
              <A11yBar allowReadAloud={false} />
            </div>
          </div>

          {allocError ? (
            <div className="tv-center-block">
              <p className="subtitle">{allocError}</p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => void allocateCode()}
              >
                Try Again
              </button>
            </div>
          ) : (
            <div className="tv-pair-grid">
              <div className="tv-pair-info">
                <span className="tv-pair-label">On your phone, open</span>
                <div className="tv-pair-url">{hostLabel}/tv</div>
                <span className="tv-pair-label">and enter this code:</span>
                <div className="tv-code-digits" aria-label={`Pairing code ${code ?? "loading"}`}>
                  {(code ?? "----").split("").map((digit, idx) => (
                    <span key={idx} className="tv-code-box">
                      {digit}
                    </span>
                  ))}
                </div>
                <span className="tv-status-pill">
                  {status === "connecting" ? "Connecting…" : "Waiting for phone…"}
                </span>
              </div>

              <div className="tv-qr-panel">
                {qrSvg ? (
                  <div
                    className="tv-qr-box"
                    role="img"
                    aria-label={`QR code to open ${hostLabel}/tv/?code=${code}`}
                    dangerouslySetInnerHTML={{ __html: qrSvg }}
                  />
                ) : (
                  <div className="tv-qr-box tv-qr-box--loading">Loading QR…</div>
                )}
                <span className="tv-pair-hint">Or scan with your phone camera</span>
              </div>
            </div>
          )}
        </section>
      </main>
    );
  }

  // Step C: Connected & Live Displays
  return (
    <main className="app-shell">
      <div className="tv-stage">
        {screen.kind === "lobby" && (
          <section className="card card--rainbow tv-content-card start-screen">
            <h1 className="tv-hero-title">Phone linked!</h1>
            <p className="tv-hero-sub">
              Pick <strong>Maths</strong> or <strong>Words (Years 2–6)</strong> on your phone to start.
            </p>
          </section>
        )}

        {screen.kind === "words_practice" && (() => {
          const entry = WORD_BY_ID.get(screen.wordId);
          if (!entry) return null;
          const parts = entry.sentence.split("_____");
          const diffCells =
            screen.feedback.state === "wrong"
              ? computeLetterDiff(screen.feedback.typed, entry.word)
              : [];
          return (
            <section className="card card--rainbow tv-content-card tv-words-stage">
              <div className="tv-words-left">
                <WordIllustration entry={entry} size="full" />
              </div>
              <div className="tv-words-right">
                <div className="top-bar">
                  <span className="pill pill--soft">Year {screen.year} • Practice</span>
                  <span className="q-label">
                    Q{screen.wordNumber}/{screen.totalWords}
                  </span>
                </div>

                <p className="tv-sentence">
                  {parts[0]}
                  <span className="blank-line">
                    {screen.feedback.state === "correct" ? entry.word : "\u00A0"}
                  </span>
                  {parts[1] ?? ""}
                </p>
                <p className="tv-clue">{entry.clue}</p>

                <div className="tv-letter-row">
                  {Array.from(entry.word).map((ch, idx) => {
                    const typedChar = screen.typed[idx] ?? "";
                    const isHinted = screen.revealedIndices.includes(idx);
                    const diff = diffCells[idx];
                    let cls = "tv-letter-tile";
                    let disp = typedChar;
                    if (screen.feedback.state === "correct") {
                      cls += " letter-tile--correct";
                      disp = ch;
                    } else if (screen.feedback.state === "wrong" && diff) {
                      if (diff.status === "match") {
                        cls += " letter-tile--correct";
                        disp = diff.actual;
                      } else {
                        cls += " letter-tile--wrong";
                        disp = diff.actual || "·";
                      }
                    } else if (typedChar) {
                      cls += " letter-tile--filled";
                    } else if (isHinted) {
                      cls += " letter-tile--hint";
                      disp = ch;
                    }
                    return (
                      <span key={`${entry.id}-${idx}`} className={cls}>
                        {disp.toLowerCase()}
                      </span>
                    );
                  })}
                </div>

                {screen.feedback.state === "correct" && (
                  <div className="feedback feedback--correct">
                    <div className="feedback-head">
                      <span className="feedback-badge">Spot on!</span>
                      <span className="tv-feedback-word">{entry.word}</span>
                    </div>
                  </div>
                )}
                {screen.feedback.state === "wrong" && (
                  <div className="feedback feedback--wrong">
                    <div className="feedback-head">
                      <span className="feedback-badge feedback-badge--wrong">Not quite</span>
                      <span className="tv-feedback-word">{entry.word}</span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        {screen.kind === "words_test" && (() => {
          const entry = WORD_BY_ID.get(screen.wordId);
          if (!entry) return null;
          const parts = entry.sentence.split("_____");
          return (
            <section className="card card--test-paper tv-content-card tv-center-block">
              <div className="top-bar" style={{ width: "100%" }}>
                <span className="badge badge--neutral">Official Test • Year {screen.year}</span>
                <span className="q-counter">
                  Word {screen.wordNumber} of {screen.totalWords}
                </span>
              </div>
              <p className="tv-sentence tv-sentence--test">
                {parts[0]}
                <span className="blank-line blank-line--test">&nbsp;</span>
                {parts[1] ?? ""}
              </p>
              <p className="tv-hero-sub">Listen carefully and write the word on your phone.</p>
            </section>
          );
        })()}

        {screen.kind === "words_results" && (() => {
          const score = screen.attempts.filter((a) => a.correct).length;
          const total = screen.attempts.length;
          const pct = total > 0 ? Math.round((score / total) * 100) : 0;
          return (
            <section className="card card--rainbow card--results tv-content-card">
              <div className="results-header">
                <span className="badge">
                  Year {screen.year} • {screen.sessionMode === "test" ? "Official Test" : "Practice"} Complete
                </span>
                <div className="score-ring">
                  <span className="score-main">{score}</span>
                  <span className="score-total">/ {total}</span>
                </div>
                <span className="pill pill--mint">{pct}% accuracy</span>
              </div>
              <div className="results-list">
                {screen.attempts.map((a, idx) => {
                  const entry = WORD_BY_ID.get(a.wordId);
                  if (!entry) return null;
                  return (
                    <div
                      key={`${a.wordId}-${idx}`}
                      className={`result-row ${a.correct ? "result-row--correct" : "result-row--wrong"}`}
                    >
                      <WordIllustration entry={entry} size="mini" />
                      <div className="result-word-info">
                        <span className="result-target">{entry.word}</span>
                        {!a.correct && (
                          <span className="result-typed">Typed: {a.typed || "(blank)"}</span>
                        )}
                      </div>
                      <span className={`result-status ${a.correct ? "result-status--ok" : "result-status--bad"}`}>
                        {a.correct ? "✓" : "✕"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {screen.kind === "maths_question" && (() => {
          const isExam = screen.mode === "test";
          const tone =
            screen.secondsLeft > 4 ? "green" : screen.secondsLeft > 2 ? "amber" : "red";
          return (
            <section
              className={`card tv-content-card tv-center-block${
                isExam ? " card--exam" : " card--rainbow"
              }`}
            >
              {screen.isWarmup && (
                <div className="warmup-banner">
                  Practice question {screen.questionNumber} of {screen.totalQuestions} — doesn&rsquo;t count
                </div>
              )}
              <div className="top-bar" style={{ width: "100%" }}>
                <div className={isExam ? "q-label q-label--exam" : "q-label"}>
                  {screen.isWarmup ? "Warm-up" : "Question"} <span>{screen.questionNumber}</span> of{" "}
                  {screen.totalQuestions}
                </div>
                {screen.untimed ? (
                  <span className="pill pill--soft">Untimed</span>
                ) : isExam ? (
                  <span className="exam-timer">Time remaining: {screen.secondsLeft}s</span>
                ) : (
                  <span className={`timer-pill timer-pill--${tone}`}>{screen.secondsLeft}s</span>
                )}
              </div>

              {!isExam && !screen.untimed && (
                <div className="progress-track">
                  <div
                    className={`progress-fill progress-fill--${tone}`}
                    style={{ width: `${screen.progressPct}%` }}
                  />
                </div>
              )}

              <div className={`tv-equation${isExam ? " tv-equation--exam" : ""}`}>
                <span>{screen.left}</span>
                <span className={isExam ? "eq-op--exam" : "eq-op"}>×</span>
                <span>{screen.right}</span>
                <span className={isExam ? "eq-equals--exam" : "eq-equals"}>=</span>
                <span
                  className={`tv-answer-slot${isExam ? " answer-slot--exam" : ""}${
                    screen.input.length === 0 ? " answer-slot--empty" : ""
                  }`}
                >
                  {screen.input.length > 0 ? screen.input : isExam ? "" : "?"}
                </span>
              </div>
            </section>
          );
        })()}

        {screen.kind === "maths_pause" && (
          <section
            className={`card tv-content-card pause-screen${
              screen.mode === "test" ? " card--exam" : " card--rainbow"
            }`}
          >
            <span className={`badge${screen.mode === "test" ? " badge--neutral" : ""}`}>
              {screen.isWarmup ? "Practice" : "Question"} {screen.nextQuestionNumber} of{" "}
              {screen.totalQuestions}
            </span>
            <h2 className="tv-hero-title">
              {screen.mode === "test" ? "Pause" : "Get ready…"}
            </h2>
            <div
              className={`pause-circle${screen.mode === "test" ? " pause-circle--exam" : ""}`}
            >
              {screen.secondsLeft}
            </div>
          </section>
        )}

        {screen.kind === "maths_warmup_done" && (
          <section
            className={`card tv-content-card start-screen${
              screen.mode === "test" ? " card--exam" : " card--rainbow"
            }`}
          >
            <span className={`badge${screen.mode === "test" ? " badge--neutral" : ""}`}>
              {screen.mode === "test" ? "Warm-up complete" : "Warm-up done!"}
            </span>
            <h2 className="tv-hero-title">
              {screen.mode === "test" ? "Ready for the check?" : "Ready to start?"}
            </h2>
            <p className="tv-hero-sub">Tap Start on your phone when you&rsquo;re ready.</p>
          </section>
        )}

        {screen.kind === "maths_results" && (() => {
          const score = screen.results.filter((r) => r.correct).length;
          const total = screen.results.length;
          const pct = total > 0 ? Math.round((score / total) * 100) : 0;
          const avgMs =
            total > 0
              ? Math.round(screen.results.reduce((s, r) => s + r.elapsedMs, 0) / total)
              : 0;
          return (
            <section className="card card--rainbow card--results tv-content-card">
              <div className="results-header">
                <span className="badge">
                  {screen.mode === "test" ? "Official Test Complete" : "Practice Complete"}
                </span>
                <div className="score-ring">
                  <span className="score-main">{score}</span>
                  <span className="score-total">/ {total}</span>
                </div>
                <div className="info-pills">
                  <span className="pill pill--mint">{pct}% accuracy</span>
                  <span className="pill">Avg {(avgMs / 1000).toFixed(1)}s</span>
                </div>
              </div>
              <div className="results-list">
                {screen.results.map((r, idx) => (
                  <div
                    key={`${r.left}x${r.right}-${idx}`}
                    className={`result-row result-row--mtc ${
                      r.correct ? "result-row--correct" : "result-row--wrong"
                    }`}
                  >
                    <span className="result-num">{idx + 1}</span>
                    <span className="result-eq">
                      {r.left} × {r.right}
                    </span>
                    <span className={`result-answer ${r.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                      {r.correct
                        ? `✓ ${r.userAnswer}`
                        : r.userAnswer === null
                          ? `Time up • ${r.answer}`
                          : `${r.userAnswer} → ${r.answer}`}
                    </span>
                    <span className="result-time">{(r.elapsedMs / 1000).toFixed(1)}s</span>
                  </div>
                ))}
              </div>
            </section>
          );
        })()}

        {screen.kind === "y6_question" && (() => {
          const isExam = screen.mode === "test";
          const clock =
            typeof screen.remainingSec === "number"
              ? `${Math.floor(screen.remainingSec / 60)}:${String(screen.remainingSec % 60).padStart(2, "0")}`
              : null;
          return (
            <section
              className={`card tv-content-card tv-center-block${
                isExam ? " card--exam" : " card--rainbow"
              }`}
            >
              <div className="top-bar" style={{ width: "100%" }}>
                <span className="pill pill--soft">
                  Year 6 • Q{screen.questionNumber}/{screen.totalQuestions} • {screen.marks}m
                </span>
                <span className="y6-domain-tag" style={{ background: "#EEF2FF", color: "#4338CA" }}>
                  {screen.domainLabel}
                </span>
                {clock && <span className="exam-timer">{clock}</span>}
              </div>

              <div className="tv-y6-prompt">
                <MathDisplay text={screen.prompt} />
              </div>

              {Boolean(screen.diagram) && (
                <DiagramSvg spec={screen.diagram as Y6DiagramSpec} className="tv-y6-diagram" />
              )}

              {!isExam && typeof screen.correct === "boolean" && (
                <div className={`feedback ${screen.correct ? "feedback--correct" : "feedback--wrong"}`} style={{ maxWidth: 820 }}>
                  <div className="feedback-head">
                    <span className={`feedback-badge${screen.correct ? "" : " feedback-badge--wrong"}`}>
                      {screen.correct ? (
                        "Correct!"
                      ) : (
                        <>
                          Answer: <MathDisplay text={screen.expectedAnswer ?? ""} />
                        </>
                      )}
                    </span>
                  </div>
                  {!screen.correct && screen.mistakeHint && (
                    <p className="y6-mistake-hint">
                      💡 <MathDisplay text={screen.mistakeHint} />
                    </p>
                  )}
                  {screen.explanation && (
                    <p className="y6-explanation">
                      <MathDisplay text={screen.explanation} />
                    </p>
                  )}
                </div>
              )}

              {!isExam && typeof screen.correct !== "boolean" && screen.inputDisplay && (
                <div className="tv-answer-echo">
                  {screen.unit === "£" ? "£" : ""}
                  <MathDisplay text={screen.inputDisplay} />
                  {screen.unit && screen.unit !== "£" ? ` ${screen.unit}` : ""}
                </div>
              )}
            </section>
          );
        })()}

        {screen.kind === "y6_results" && (
          <section className="card card--rainbow card--results tv-content-card">
            <div className="results-header">
              <span className="badge badge--indigo">{screen.title}</span>
              <div className="score-ring">
                <span className="score-main">{screen.marks}</span>
                <span className="score-total">/ {screen.maxMarks}</span>
              </div>
              <span className="pill pill--soft">{screen.bandLabel}</span>
            </div>
            <div className="results-list">
              {screen.items.map((item, idx) => (
                <div
                  key={`${item.number}-${idx}`}
                  className={`result-row result-row--mtc ${
                    item.correct ? "result-row--correct" : "result-row--wrong"
                  }`}
                >
                  <span className="result-num">Q{item.number}</span>
                  <span className="y6-res-prompt">
                    <MathDisplay text={item.prompt.replace(/\n/g, " ")} />
                  </span>
                  <span className={`result-answer ${item.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                    {item.marksAwarded}/{item.marks}m
                  </span>
                  <span className="result-time">
                    {item.correct ? "✓" : <MathDisplay text={item.expected} />}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {screen.kind === "gps_question" && (() => {
          const isExam = screen.mode === "test";
          const clock =
            typeof screen.remainingSec === "number"
              ? `${Math.floor(screen.remainingSec / 60)}:${String(screen.remainingSec % 60).padStart(2, "0")}`
              : null;
          return (
            <section
              className={`card tv-content-card tv-center-block${
                isExam ? " card--exam" : " card--rainbow"
              }`}
            >
              <div className="top-bar" style={{ width: "100%" }}>
                <span className="pill pill--soft">
                  SPaG • Q{screen.questionNumber}/{screen.totalQuestions}
                </span>
                <span className="y6-domain-tag" style={{ background: "#CCFBF1", color: "#0F766E" }}>
                  {screen.domainLabel}
                </span>
                {clock && <span className="exam-timer">{clock}</span>}
              </div>

              <div className="tv-y6-prompt">{screen.prompt}</div>

              {screen.context && (
                <div className="gps-context-box" style={{ maxWidth: 860, fontSize: "clamp(1.1rem, 2.8dvh, 1.8rem)" }}>
                  {screen.context}
                </div>
              )}

              {!isExam && typeof screen.correct === "boolean" && (
                <div className={`feedback ${screen.correct ? "feedback--correct" : "feedback--wrong"}`} style={{ maxWidth: 820 }}>
                  <div className="feedback-head">
                    <span className={`feedback-badge${screen.correct ? "" : " feedback-badge--wrong"}`}>
                      {screen.correct ? "Correct!" : `Answer: ${screen.expectedAnswer ?? ""}`}
                    </span>
                  </div>
                  {!screen.correct && screen.mistakeHint && (
                    <p className="y6-mistake-hint">💡 {screen.mistakeHint}</p>
                  )}
                  {screen.explanation && <p className="y6-explanation">{screen.explanation}</p>}
                </div>
              )}

              {!isExam && typeof screen.correct !== "boolean" && screen.inputDisplay && (
                <div className="tv-answer-echo" style={{ borderColor: "#0D9488", color: "#115E59" }}>
                  {screen.inputDisplay}
                </div>
              )}
            </section>
          );
        })()}

        {screen.kind === "gps_results" && (
          <section className="card card--rainbow card--results tv-content-card">
            <div className="results-header">
              <span className="badge badge--teal">{screen.title}</span>
              <div className="score-ring">
                <span className="score-main">{screen.marks}</span>
                <span className="score-total">/ {screen.maxMarks}</span>
              </div>
              <span className="pill pill--soft">{screen.bandLabel}</span>
            </div>
            <div className="results-list">
              {screen.items.map((item, idx) => (
                <div
                  key={`${item.number}-${idx}`}
                  className={`result-row result-row--mtc ${
                    item.correct ? "result-row--correct" : "result-row--wrong"
                  }`}
                >
                  <span className="result-num">Q{item.number}</span>
                  <span className="y6-res-prompt">{item.prompt}</span>
                  <span className={`result-answer ${item.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                    {item.marksAwarded}/{item.marks}m
                  </span>
                  <span className="result-time">
                    {item.correct ? "✓" : <MathDisplay text={item.expected} />}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {screen.kind === "phonics_card" && (
          <section className="card card--rainbow tv-content-card tv-center-block" aria-label="Phonics flashcard">
            <div className="top-bar" style={{ width: "100%" }}>
              <span className="pill pill--soft">{screen.title}</span>
              <span className="q-label">
                {screen.cardNumber}/{screen.totalCards}
              </span>
              <span className="pill pill--mint">✓ {screen.correctSoFar}</span>
            </div>

            <div className="tv-phonics-stage">
              {screen.card.cardKind === "word" && (
                <>
                  {screen.card.isAlien && (
                    <div className="tv-alien-wrap">
                      <AlienSvg variant={screen.card.alienVariant ?? 0} />
                    </div>
                  )}
                  <SoundWord
                    word={screen.card.word}
                    graphemes={screen.card.graphemes}
                    showButtons={screen.card.showButtons}
                  />
                </>
              )}
              {screen.card.cardKind === "tricky" && <TrickyWordDisplay word={screen.card.word} />}
              {screen.card.cardKind === "suffix" && (
                <SuffixWordDisplay
                  entry={{
                    word: screen.card.word,
                    root: screen.card.root,
                    suffix: screen.card.suffix,
                    suffixGroup: "ed_ing",
                    ruleTip: screen.card.ruleTip,
                    audioUrl: "",
                  }}
                  showBreakdown={screen.card.showBreakdown}
                />
              )}
              {screen.card.cardKind === "gpc" && (
                <>
                  <div className="phonics-flashcard-grapheme tv-gpc-big">{screen.card.grapheme}</div>
                  {screen.card.revealed && (
                    <div className="phonics-flashcard-info">
                      <p className="phonics-tip" style={{ fontSize: "clamp(1.2rem, 3dvh, 1.8rem)" }}>
                        {screen.card.tip}
                      </p>
                      <p className="phonics-split-note" style={{ fontSize: "clamp(1.3rem, 3.2dvh, 2rem)" }}>
                        Example: <strong>{screen.card.exampleWord}</strong>
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {screen.kind === "phonics_results" && (
          <section className="card card--rainbow card--results tv-content-card">
            <div className="results-header">
              <span className="badge badge--orange">{screen.title}</span>
              <div className="score-ring">
                <span className="score-main">{screen.correctCount}</span>
                <span className="score-total">/ {screen.totalCards}</span>
              </div>
              <span className="pill pill--mint">
                {screen.totalCards > 0 ? Math.round((screen.correctCount / screen.totalCards) * 100) : 0}%
              </span>
            </div>
            <div className="results-list">
              {screen.items.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className={`result-row ${item.ok ? "result-row--correct" : "result-row--wrong"}`}
                >
                  <span className="result-num">{idx + 1}</span>
                  <span className="result-eq">{item.label}</span>
                  <span className={`result-answer ${item.ok ? "result-answer--ok" : "result-answer--bad"}`}>
                    {item.ok ? "✓" : "Try again"}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {screen.kind === "blast_question" && (() => {
          const isExam = screen.mode === "test";
          const hasVisual = hasQuickMathsVisual(screen);
          const sentenceParts = screen.sentenceWithBlank ? screen.sentenceWithBlank.split("_____") : null;
          return (
            <section
              className={`card tv-content-card tv-center-block${
                isExam ? " card--exam" : " card--rainbow"
              }`}
            >
              <div className="top-bar" style={{ width: "100%" }}>
                <span className="pill pill--soft">{screen.yearLabel} • 5-Min Blast</span>
                <span className="q-label">
                  Q{screen.questionNumber}/{screen.totalQuestions}
                </span>
                <span className="pill pill--soft">{isExam ? "Test" : screen.mode === "daily" ? "Today's" : "Practice"}</span>
              </div>

              <div className="tv-y6-prompt">
                <MathDisplay text={screen.prompt} />
              </div>

              {screen.context && (
                <div className="gps-context-box" style={{ maxWidth: 860, fontSize: "clamp(1.1rem, 2.8dvh, 1.8rem)" }}>
                  {screen.context}
                </div>
              )}

              {sentenceParts && (
                <div className="tv-sentence-box">
                  {sentenceParts.map((part, idx) => (
                    <span key={idx}>
                      {part}
                      {idx < sentenceParts.length - 1 && <span className="blank-line" aria-label="blank" />}
                    </span>
                  ))}
                </div>
              )}

              {hasVisual && (
                <div className="y6-diagram-box" style={{ maxWidth: 480 }}>
                  <QuickMathsVisual q={screen} />
                </div>
              )}

              {Boolean(screen.diagram) && (
                <div className="y6-diagram-box" style={{ maxWidth: 480 }}>
                  <DiagramSvg spec={screen.diagram as Y6DiagramSpec} />
                </div>
              )}

              {screen.phonicsWord && (
                <div className="tv-phonics-stage">
                  {screen.phonicsWord.isAlien && (
                    <div className="tv-alien-wrap">
                      <AlienSvg variant={screen.phonicsWord.alienVariant ?? 0} />
                    </div>
                  )}
                  <SoundWord
                    word={screen.phonicsWord.word}
                    graphemes={screen.phonicsWord.graphemes}
                    showButtons={screen.phonicsWord.showButtons}
                  />
                </div>
              )}

              {!isExam && typeof screen.correct === "boolean" && (
                <div
                  className={`feedback ${screen.correct ? "feedback--correct" : "feedback--wrong"}`}
                  style={{ maxWidth: 820 }}
                >
                  <div className="feedback-head">
                    <span className={`feedback-badge${screen.correct ? "" : " feedback-badge--wrong"}`}>
                      {screen.correct ? (
                        "Correct!"
                      ) : (
                        <>
                          Answer: <MathDisplay text={screen.expectedAnswer ?? ""} />
                        </>
                      )}
                    </span>
                  </div>
                  {screen.explanation && (
                    <p className="y6-explanation">
                      <MathDisplay text={screen.explanation} />
                    </p>
                  )}
                </div>
              )}

              {!isExam && typeof screen.correct !== "boolean" && screen.inputDisplay && (
                <div className="tv-answer-echo">
                  <MathDisplay text={screen.inputDisplay} />
                </div>
              )}
            </section>
          );
        })()}

        {screen.kind === "blast_results" && (
          <section className="card card--rainbow card--results tv-content-card">
            <div className="results-header">
              <span className="badge badge--amber">
                {screen.yearLabel} • {screen.modeLabel}
              </span>
              <div className="score-ring">
                <span className="score-main">{screen.correctCount}</span>
                <span className="score-total">/ {screen.totalQuestions}</span>
              </div>
              <span className="pill pill--mint">
                {screen.totalQuestions > 0 ? Math.round((screen.correctCount / screen.totalQuestions) * 100) : 0}%
              </span>
            </div>
            <div className="results-list">
              {screen.items.map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className={`result-row ${item.ok ? "result-row--correct" : "result-row--wrong"}`}
                >
                  <span className="result-num">{idx + 1}</span>
                  <span className="result-eq">
                    <MathDisplay text={item.label} />
                  </span>
                  <span className={`result-answer ${item.ok ? "result-answer--ok" : "result-answer--bad"}`}>
                    {item.ok ? (
                      <>
                        ✓ <MathDisplay text={item.user} />
                      </>
                    ) : (
                      <>
                        <MathDisplay text={item.user} /> → <MathDisplay text={item.expected} />
                      </>
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {isGroupTvScreen(screen) && <TvGroupScreens screen={screen} />}

        <div className="tv-corner-bar">
          <span className="tv-mini-pill">TV {code}</span>
          {!soundUnlocked && (
            <button
              type="button"
              className="tv-mini-btn"
              onClick={() => {
                unlockTvAudio();
                setSoundUnlocked(true);
              }}
            >
              🔇 Tap for sound
            </button>
          )}
          {audioBadge && <span className="tv-mini-pill tv-mini-pill--audio">{audioBadge}</span>}
          <span className={`tv-mini-pill${phoneConnected ? " tv-mini-pill--ok" : " tv-mini-pill--warn"}`}>
            {phoneConnected ? "Phone connected" : "Phone reconnecting…"}
          </span>
          <button type="button" className="tv-mini-btn" onClick={onBack}>
            Exit
          </button>
        </div>
      </div>
    </main>
  );
}
