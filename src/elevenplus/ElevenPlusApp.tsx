import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { CertificateModal } from "../shared/CertificateModal";
import { PageHeader } from "../shared/PageHeader";
import { StartActionBar } from "../shared/StartActionBar";
import { copyShareUrl } from "../shared/shareLink";
import { WorksheetModal } from "../shared/WorksheetModal";
import { CelebrationEffect, getWellDoneMessage } from "../shared/WellDone";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../shared/a11y";
import { recordSkillBatch } from "../shared/schoolSession";
import { TONAL_BTN_SHADOW } from "../shared/yearMeta";
import { generateElevenPlusQuestions } from "./generator";
import { NvrDiagram, NvrTileSvg } from "./nvrSvg";
import {
  ELEVEN_PLUS_TOPICS,
  type ElevenPlusQuestion,
  type ElevenPlusTopic,
} from "./types";
import "./elevenPlus.css";

const ACCENT = "#4F46E5";

interface ElevenPlusAppProps {
  backLabel?: string;
  onExit?: () => void;
}

export function ElevenPlusApp({ backLabel, onExit }: ElevenPlusAppProps = {}) {
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [mode, setMode] = useState<"practice" | "mock">("practice");
  const [topic, setTopic] = useState<ElevenPlusTopic>("mixed");
  const [questions, setQuestions] = useState<ElevenPlusQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState(600);
  const [results, setResults] = useState<Array<{ q: ElevenPlusQuestion; ok: boolean }>>([]);
  const [showCert, setShowCert] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const reportedRef = useRef(false);

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const q = questions[index];
  const isLast = index + 1 >= questions.length;
  const isExamActive = phase === "active" && mode === "mock";

  useEffect(() => {
    document.body.classList.toggle("exam-body", isExamActive);
    return () => document.body.classList.remove("exam-body");
  }, [isExamActive]);

  useEffect(() => {
    if (!isExamActive) return undefined;
    const id = window.setInterval(() => {
      setRemainingSec((s) => {
        if (s <= 1) {
          setPhase("results");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isExamActive]);

  useEffect(() => {
    stopQuestionSpeech();
    if (phase === "active" && q && a11y.readAloud) {
      speakQuestionText(q.clue ? `${q.prompt} ${q.clue}` : q.prompt, index + 1, a11y.readSpeed);
    }
    return () => stopQuestionSpeech();
  }, [phase, index, q, a11y.readAloud, a11y.readSpeed]);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    if (reportedRef.current || results.length === 0) return;
    reportedRef.current = true;
    recordSkillBatch({
      subject: "elevenplus",
      yearGroup: 5,
      skillId: `elevenplus.${topic}`,
      mode: mode === "mock" ? "test" : "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, topic, mode]);

  const start = () => {
    setQuestions(generateElevenPlusQuestions(topic, mode === "mock" ? 12 : 10));
    setIndex(0);
    setPicked(null);
    setRemainingSec(600);
    setResults([]);
    setPhase("active");
  };

  const choose = (choiceIdx: number) => {
    if (!q || picked !== null) return;
    const ok = choiceIdx === q.answerIndex;
    setPicked(choiceIdx);
    setResults((prev) => [...prev, { q, ok }]);
  };

  const next = () => {
    setPicked(null);
    if (isLast) setPhase("results");
    else setIndex((i) => i + 1);
  };

  const score = results.filter((r) => r.ok).length;
  const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <main className="app-shell">
      {phase === "start" && (
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Free 11+ Prep">
          <PageHeader
            left={
              onExit ? (
                <button type="button" className="back-link back-link--btn" onClick={onExit}>
                  {backLabel ?? "← Back"}
                </button>
              ) : (
                <a className="back-link" href="/">← Home</a>
              )
            }
            allowReadAloud
            onPrefsChange={setA11y}
          />

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">11+ Reasoning Prep</h1>
              <p className="subtitle">Free Non-Verbal, Spatial &amp; Verbal Reasoning puzzles — no login.</p>
            </div>

            <div className="blast-controls-col">
              <div className="mode-toggle" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "practice"}
                  className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
                  style={mode === "practice" ? { background: ACCENT, color: "#fff" } : undefined}
                  onClick={() => setMode("practice")}
                >
                  Practice (Calm)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "mock"}
                  className={`mode-btn${mode === "mock" ? " mode-btn--active" : ""}`}
                  style={mode === "mock" ? { background: ACCENT, color: "#fff" } : undefined}
                  onClick={() => setMode("mock")}
                >
                  Timed Mock (10m)
                </button>
              </div>

              <div className="topic-grid topic-grid--7" aria-label="Choose 11+ topic">
                {ELEVEN_PLUS_TOPICS.map((t) => {
                  const active = topic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`chip${active ? " chip--active" : ""}`}
                      style={active ? { backgroundColor: ACCENT, borderColor: ACCENT } : undefined}
                      onClick={() => setTopic(t.id)}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-primary blast-start-btn"
                style={{ background: ACCENT, boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                {mode === "mock" ? "Start Timed Mock (12 Qs)" : "Start Practice (10 Qs)"}
              </button>
              <StartActionBar
                onShare={() => void handleShare()}
                copied={copied}
                tvHref="/tv/?join=1"
                onSheet={() => setShowSheet(true)}
              />
              {showSheet && (
                <WorksheetModal kind="elevenplus" topic={topic} onClose={() => setShowSheet(false)} />
              )}
            </div>
          </div>
        </section>
      )}

      {phase === "active" && q && (
        <section className={`card card--wide${isExamActive ? " card--exam" : " card--rainbow"}`} aria-label="11+ Question">
          <div className="top-bar">
            <button type="button" className="back-link back-link--btn" onClick={() => setPhase("start")}>
              ← Back
            </button>
            <span className="q-label">
              Q{index + 1}/{questions.length}
              {isExamActive ? ` • ${fmtClock(remainingSec)}` : ""}
            </span>
            <A11yBar allowReadAloud onPrefsChange={setA11y} />
          </div>

          <h2 className="question-prompt">{q.prompt}</h2>
          {q.clue && <p className="ep-clue-box">{q.clue}</p>}
          {q.diagram && <NvrDiagram spec={q.diagram} uid={q.id} />}

          {q.choiceTiles ? (
            <div className="nvr-choice-grid">
              {q.choiceTiles.map((tile, ci) => {
                let cls = "nvr-choice-btn";
                if (picked !== null) {
                  if (ci === q.answerIndex) cls += " nvr-choice-btn--correct";
                  else if (ci === picked) cls += " nvr-choice-btn--wrong";
                }
                return (
                  <button
                    key={ci}
                    type="button"
                    className={cls}
                    disabled={picked !== null}
                    onClick={() => choose(ci)}
                    aria-label={`Option ${ci + 1}`}
                  >
                    <NvrTileSvg tile={tile} size={82} uid={`${q.id}-c${ci}`} />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="y6-choices y6-choices--grid">
              {q.choices?.map((c, ci) => {
                let cls = "y6-choice-btn";
                if (picked !== null) {
                  if (ci === q.answerIndex) cls += " y6-choice-btn--correct";
                  else if (ci === picked) cls += " y6-choice-btn--wrong";
                }
                return (
                  <button
                    key={c}
                    type="button"
                    className={cls}
                    disabled={picked !== null}
                    onClick={() => choose(ci)}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          )}

          {picked !== null && (
            <div
              className={`feedback-box ${picked === q.answerIndex ? "feedback-box--ok" : "feedback-box--wrong"}`}
              role="status"
            >
              <p className="feedback-title">
                {picked === q.answerIndex ? "✓ Correct reasoning!" : "✕ Not quite"}
              </p>
              <p className="feedback-hint">{q.explanation}</p>
              <button
                type="button"
                className="btn-primary"
                style={!isExamActive ? { background: ACCENT, boxShadow: TONAL_BTN_SHADOW } : undefined}
                onClick={next}
              >
                {isLast ? "See Results" : "Next Puzzle →"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "results" && (
        <section className="card card--rainbow card--wide results-screen" aria-label="11+ Results">
          <CelebrationEffect score={score} total={questions.length} />
          <h1 className="title">{getWellDoneMessage(score, questions.length)}</h1>
          <p className="subtitle">
            11+ Reasoning: <strong>{score}</strong> / {questions.length}
          </p>
          <div className="results-actions">
            <button type="button" className="btn-primary" style={{ background: ACCENT, boxShadow: TONAL_BTN_SHADOW }} onClick={start}>
              Play Again
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
              🏆 Certificate
            </button>
            <a className="btn-secondary" href="/">Home</a>
          </div>
          {showCert && (
            <CertificateModal
              title="11+ Reasoning Prep"
              scoreText={`${score} / ${questions.length}`}
              onClose={() => setShowCert(false)}
            />
          )}
        </section>
      )}
    </main>
  );
}
