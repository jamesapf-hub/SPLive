import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { PageHeader } from "../shared/PageHeader";
import { QuizResultsView } from "../shared/QuizResultsView";
import { StartActionBar } from "../shared/StartActionBar";
import { copyShareUrl } from "../shared/shareLink";
import { WorksheetModal } from "../shared/WorksheetModal";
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
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [remainingSec, setRemainingSec] = useState(600);
  const [results, setResults] = useState<Array<{ q: ElevenPlusQuestion; ok: boolean }>>([]);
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
    setSelected(null);
    setChecked(null);
    setRemainingSec(600);
    setResults([]);
    setPhase("active");
  };

  const confirm = (choiceOverride?: number) => {
    const pick = choiceOverride ?? selected;
    if (!q || checked !== null || pick === null) return;
    setSelected(pick);
    const ok = pick === q.answerIndex;
    setChecked(ok);
    setResults((prev) => [...prev, { q, ok }]);
  };

  const next = () => {
    setSelected(null);
    setChecked(null);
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

      {phase === "active" && q && (() => {
        const shortChoices = Boolean(q.choices?.every((c) => c.length <= 24));
        const isCorrect = checked === true;
        return (
          <section
            className={`card ${isExamActive ? "card--exam" : "card--rainbow"} y6-q-card${
              checked !== null ? (isCorrect ? " card--answer-correct" : " card--answer-wrong") : ""
            }`}
            aria-label="11+ Question"
          >
            <div className="top-bar">
              <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>
                ← Back
              </button>
              <span className="q-label">
                Q{index + 1}/{questions.length}
                {isExamActive ? ` • ${fmtClock(remainingSec)}` : ""}
              </span>
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>

            <div className="y6-q-body">
              <div className="y6-q-left">
                <div className="y6-question-panel">
                  <div className="y6-panel-prompt">{q.prompt}</div>
                  {q.clue && <div className="y6-panel-sentence">{q.clue}</div>}
                  {q.diagram && (
                    <div className="y6-panel-visual">
                      <NvrDiagram spec={q.diagram} uid={q.id} />
                    </div>
                  )}
                </div>
              </div>

              <div className="y6-q-right">
                <div className="y6-answer-panel">
                  {q.choiceTiles ? (
                    <div className="nvr-choice-grid">
                      {q.choiceTiles.map((tile, ci) => {
                        let cls = "nvr-choice-btn";
                        if (checked !== null) {
                          if (ci === q.answerIndex) cls += " nvr-choice-btn--correct";
                          else if (ci === selected) cls += " nvr-choice-btn--wrong";
                        } else if (ci === selected) {
                          cls += " nvr-choice-btn--selected";
                        }
                        return (
                          <button
                            key={ci}
                            type="button"
                            className={cls}
                            disabled={checked !== null}
                            onClick={() => { if (checked === null) setSelected(ci); }}
                            onDoubleClick={() => confirm(ci)}
                            aria-label={`Option ${ci + 1}`}
                          >
                            <NvrTileSvg tile={tile} size={82} uid={`${q.id}-c${ci}`} />
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className={shortChoices ? "y6-choices y6-choices--grid" : "y6-choices y6-choices--stack"}>
                      {q.choices?.map((c, ci) => {
                        const isActive = checked === null && ci === selected;
                        const showOk = checked !== null && ci === q.answerIndex;
                        const showBad = checked !== null && ci === selected && ci !== q.answerIndex;
                        return (
                          <button
                            key={c}
                            type="button"
                            disabled={checked !== null}
                            className={`y6-choice-btn ${shortChoices ? "y6-choice-btn--center" : "y6-choice-btn--sentence"}${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                            onClick={() => { if (checked === null) setSelected(ci); }}
                            onDoubleClick={() => confirm(ci)}
                          >
                            {showOk && <span className="y6-choice-check">✓</span>}
                            {showBad && <span className="y6-choice-check">✗</span>}
                            <span>{c}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="y6-feedback-slot y6-feedback-slot--choice">
                    {checked !== null && (
                      <div
                        className={`feedback ${isCorrect ? "feedback--correct" : "feedback--wrong"}`}
                        role="status"
                      >
                        <div className="feedback-head">
                          <span className={`feedback-badge${isCorrect ? "" : " feedback-badge--wrong"}`}>
                            {isCorrect ? "Correct!" : "Not quite"}
                          </span>
                        </div>
                        <p className="y6-explanation">{q.explanation}</p>
                      </div>
                    )}
                    <div className="y6-q-actions">
                      {checked === null ? (
                        <button
                          type="button"
                          className="btn-primary btn-primary--confirm"
                          style={!isExamActive ? { background: ACCENT, boxShadow: TONAL_BTN_SHADOW } : undefined}
                          disabled={selected === null}
                          onClick={() => confirm()}
                        >
                          Check Answer
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn-primary${isCorrect ? " btn-primary--mint" : ""}`}
                          style={!isCorrect && !isExamActive ? { background: ACCENT, boxShadow: TONAL_BTN_SHADOW } : undefined}
                          onClick={next}
                        >
                          {isLast ? "See Results →" : "Next Puzzle →"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {phase === "results" && (
        <QuizResultsView
          ariaLabel="11+ Results"
          headerTitle="11+ Reasoning Prep"
          score={score}
          total={questions.length}
          accent={ACCENT}
          items={results.map((r, i) => ({
            id: `${r.q.id}-${i}`,
            label: `Q${i + 1}`,
            prompt: r.q.prompt,
            ok: r.ok,
          }))}
          primaryLabel={backLabel ? backLabel.replace(/^←\s*/, "Back to ") : "Back to Start"}
          onPrimary={() => (onExit ? onExit() : setPhase("start"))}
          onRetry={start}
          certificate={{
            title: "11+ Reasoning Prep",
            scoreText: `${score} / ${questions.length}`,
          }}
        />
      )}
    </main>
  );
}
