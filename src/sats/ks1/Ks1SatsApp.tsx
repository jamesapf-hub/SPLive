import { useEffect, useState } from "react";
import type { ReadingPassage } from "../../english/reading/types";
import type { SpagQuestion } from "../../english/spag/types";
import { EquationPrompt } from "../../maths/components/EquationPrompt";
import { QuickMathsVisual, hasQuickMathsVisual } from "../../maths/quick/VisualMathsSvg";
import type { QuickMathsQuestion } from "../../maths/quick/generator";
import { MathDisplay } from "../../maths/year6/components/MathDisplay";
import { A11yBar } from "../../shared/A11yBar";
import { IconTileGrid } from "../../shared/IconTileGrid";
import { PageHeader } from "../../shared/PageHeader";
import { QuizResultsView } from "../../shared/QuizResultsView";
import { useSchoolFeatureFlags } from "../../shared/schoolFlags";
import { WorkedExampleModal } from "../../maths/components/WorkedExampleModal";
import {
  buildWorkedExample,
  type WorkedExampleSpec,
} from "../../maths/components/workedExampleEngine";
import { Scratchpad } from "../../shared/Scratchpad";
import type { TileIconName } from "../../shared/TileIcon";
import { loadA11yPrefs, speakQuestionText, type A11yPrefs } from "../../shared/a11y";
import { recordSkillBatch } from "../../shared/schoolSession";
import { YEAR_THEME } from "../../shared/yearMeta";
import {
  KS1_SAT_PAPERS,
  generateKs1Gps,
  generateKs1MathsP1,
  generateKs1MathsP2,
  generateKs1Reading,
  type Ks1PaperId,
} from "./ks1SatsGenerator";
import "./ks1Sats.css";

interface Ks1SatsAppProps {
  onExit: () => void;
}

interface ScoreRow {
  label: string;
  user: string;
  expected: string;
  ok: boolean;
}

const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

const KS1_PAPER_STYLE: Record<Ks1PaperId, { icon: TileIconName; accent: string; bg: string; border: string }> = {
  maths_p1: { icon: "plus", accent: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
  maths_p2: { icon: "puzzle", accent: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  gps: { icon: "pen", accent: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  reading: { icon: "book", accent: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
};

export function Ks1SatsApp({ onExit }: Ks1SatsAppProps) {
  const theme = YEAR_THEME[2];
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [paperId, setPaperId] = useState<Ks1PaperId>("maths_p1");
  const [timed, setTimed] = useState(true);
  const [remainingSec, setRemainingSec] = useState(20 * 60);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());

  const [mathsQs, setMathsQs] = useState<QuickMathsQuestion[]>([]);
  const [gpsQs, setGpsQs] = useState<SpagQuestion[]>([]);
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [readIdx, setReadIdx] = useState<{ p: number; q: number }>({ p: 0, q: 0 });
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [selectedReadIdx, setSelectedReadIdx] = useState<number | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [rows, setRows] = useState<ScoreRow[]>([]);
  const featureFlags = useSchoolFeatureFlags();
  const [showPad, setShowPad] = useState(false);
  const [workedSpec, setWorkedSpec] = useState<WorkedExampleSpec | null>(null);

  const paperMeta = KS1_SAT_PAPERS.find((p) => p.id === paperId) ?? KS1_SAT_PAPERS[0];
  const isExamActive = phase === "active" && timed;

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

  const startPaper = (id: Ks1PaperId) => {
    const meta = KS1_SAT_PAPERS.find((p) => p.id === id) ?? KS1_SAT_PAPERS[0];
    setPaperId(id);
    setRemainingSec(meta.minutes * 60);
    setIndex(0);
    setReadIdx({ p: 0, q: 0 });
    setInput("");
    setSelectedReadIdx(null);
    setChecked(null);
    setRows([]);
    if (id === "maths_p1") {
      setMathsQs(generateKs1MathsP1());
      setGpsQs([]);
      setPassages([]);
    } else if (id === "maths_p2") {
      setMathsQs(generateKs1MathsP2());
      setGpsQs([]);
      setPassages([]);
    } else if (id === "gps") {
      setGpsQs(generateKs1Gps());
      setMathsQs([]);
      setPassages([]);
    } else {
      setPassages(generateKs1Reading());
      setMathsQs([]);
      setGpsQs([]);
    }
    setPhase("active");
  };

  const finish = (nextRows: ScoreRow[]) => {
    setRows(nextRows);
    setPhase("results");
    recordSkillBatch({
      subject: paperId === "gps" ? "gps" : paperId === "reading" ? "reading" : "maths",
      yearGroup: 2,
      skillId: `ks1_sats.y2.${paperId}`,
      mode: timed ? "test" : "practice",
      correct: nextRows.filter((r) => r.ok).length,
      total: nextRows.length,
    });
  };

  const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const qMaths = paperId === "maths_p1" || paperId === "maths_p2" ? mathsQs[index] : undefined;
  const qGps = paperId === "gps" ? gpsQs[index] : undefined;
  const curPassage = paperId === "reading" ? passages[readIdx.p] : undefined;
  const curReadQ = curPassage ? curPassage.questions[readIdx.q] : undefined;

  const totalItems =
    paperId === "reading"
      ? passages.reduce((sum, p) => sum + p.questions.length, 0)
      : paperId === "gps"
        ? gpsQs.length
        : mathsQs.length;

  const currentNumber =
    paperId === "reading"
      ? passages.slice(0, readIdx.p).reduce((s, p) => s + p.questions.length, 0) + readIdx.q + 1
      : index + 1;

  const score = rows.filter((r) => r.ok).length;

  const handleSubmitMaths = (val: string) => {
    if (!qMaths || checked !== null) return;
    const ok = val.trim() === qMaths.answer;
    setInput(val);
    setChecked(ok);
    setRows((prev) => [
      ...prev,
      { label: qMaths.prompt, user: val.trim(), expected: qMaths.answer, ok },
    ]);
  };

  const handleSubmitGps = (choice: string) => {
    if (!qGps || checked !== null) return;
    const ok = choice === qGps.answer;
    setInput(choice);
    setChecked(ok);
    setRows((prev) => [
      ...prev,
      { label: qGps.prompt, user: choice, expected: qGps.answer, ok },
    ]);
  };

  const handleSubmitRead = (idxChoice: number) => {
    if (!curReadQ || curReadQ.kind !== "choice" || checked !== null) return;
    const ok = idxChoice === curReadQ.correctIndex;
    const userTxt = curReadQ.options[idxChoice] ?? "";
    const expTxt = curReadQ.options[curReadQ.correctIndex] ?? "";
    setInput(userTxt);
    setChecked(ok);
    setRows((prev) => [...prev, { label: curReadQ.prompt, user: userTxt, expected: expTxt, ok }]);
  };

  const handleNext = () => {
    setInput("");
    setSelectedReadIdx(null);
    setChecked(null);
    if (paperId === "reading") {
      if (!curPassage) return;
      if (readIdx.q + 1 < curPassage.questions.length) {
        setReadIdx({ p: readIdx.p, q: readIdx.q + 1 });
      } else if (readIdx.p + 1 < passages.length) {
        setReadIdx({ p: readIdx.p + 1, q: 0 });
      } else {
        finish(rows);
      }
      return;
    }
    if (index + 1 < totalItems) setIndex((i) => i + 1);
    else finish(rows);
  };

  useEffect(() => {
    if (phase !== "active" || !qMaths || qMaths.inputType !== "number") return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = document.activeElement;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (checked === null) {
        if (e.key >= "0" && e.key <= "9") {
          e.preventDefault();
          setInput((v) => (v.length < 4 ? v + e.key : v));
        } else if (e.key === "Backspace") {
          e.preventDefault();
          setInput((v) => v.slice(0, -1));
        } else if (e.key === "Enter" && input.trim()) {
          e.preventDefault();
          handleSubmitMaths(input);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <main className="app-shell">
      {phase === "start" && (
        <section className="card card--rainbow card--wide start-screen" aria-label="Year 2 SATs-Format Mocks">
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← Year 2
              </button>
            }
            allowReadAloud
            onPrefsChange={setA11y}
          />

          <h1 className="title">Year 2 SATs-Format Mocks</h1>
          <p className="subtitle">100% original SATs-format mock papers (never real STA past papers) — calm or timed.</p>

          <div className="mode-toggle" role="tablist" aria-label="Choose mode">
            <button
              type="button"
              role="tab"
              aria-selected={!timed}
              className={`mode-btn${!timed ? " mode-btn--active" : ""}`}
              style={!timed ? { background: theme.accent, color: "#fff" } : undefined}
              onClick={() => setTimed(false)}
            >
              Calm (Untimed)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={timed}
              className={`mode-btn${timed ? " mode-btn--active" : ""}`}
              style={timed ? { background: theme.accent, color: "#fff" } : undefined}
              onClick={() => setTimed(true)}
            >
              Timed Exam
            </button>
          </div>

          <IconTileGrid
            ariaLabel="Choose KS1 SATs mock paper"
            items={KS1_SAT_PAPERS.map((p) => {
              const style = KS1_PAPER_STYLE[p.id];
              return {
                id: p.id,
                icon: style.icon,
                title: p.title,
                sub: `${p.sub} • ${timed ? `${p.minutes} mins` : "Untimed"}`,
                accent: style.accent,
                bg: style.bg,
                border: style.border,
                onClick: () => startPaper(p.id),
              };
            })}
          />
        </section>
      )}

      {phase === "active" && (
        <section
          className={`card ${isExamActive ? "card--exam" : "card--rainbow"} y6-q-card${
            checked !== null ? (checked ? " card--answer-correct" : " card--answer-wrong") : ""
          }`}
          aria-label={paperMeta.title}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>
              ← Back
            </button>
            <span className="q-label">
              Q{currentNumber}/{totalItems}
              {timed ? ` • ${fmtClock(remainingSec)}` : ""}
            </span>
            <div className="top-right">
              {qMaths && (
                <button
                  type="button"
                  className={`sub-chip${showPad ? " sub-chip--active" : ""}`}
                  aria-pressed={showPad}
                  onClick={() => setShowPad((v) => !v)}
                >
                  ✎ Working
                </button>
              )}
              {(qMaths || qGps || curReadQ) && (
                <button
                  type="button"
                  className="sub-chip"
                  onClick={() =>
                    speakQuestionText(
                      qMaths?.prompt ?? qGps?.prompt ?? curReadQ?.prompt ?? "",
                      currentNumber,
                      a11y.readSpeed
                    )
                  }
                  aria-label="Read question aloud"
                >
                  🔊
                </button>
              )}
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>
          </div>

          <div className="y6-q-body">
            {qMaths && (
              <>
                <div className="y6-q-left">
                  <div className="y6-question-panel">
                    <div
                      className={`y6-panel-prompt${
                        hasQuickMathsVisual(qMaths) ? "" : " y6-panel-prompt--equation"
                      }`}
                    >
                      <EquationPrompt
                        prompt={qMaths.prompt}
                        answer={input}
                        correctAnswer={qMaths.answer}
                        state={checked === null ? "idle" : checked ? "ok" : "bad"}
                        showSlot={qMaths.inputType === "number"}
                        examLook={isExamActive}
                      />
                    </div>
                    {hasQuickMathsVisual(qMaths) && (
                      <div className="y6-panel-visual">
                        <QuickMathsVisual q={qMaths} />
                      </div>
                    )}
                  </div>
                  {showPad && featureFlags.scratchpad && <Scratchpad resetKey={qMaths.id} examLook={isExamActive} />}
                </div>

                <div className="y6-q-right">
                  <div className="y6-answer-panel">
                    {qMaths.inputType === "choice" && qMaths.choices ? (
                      <div className="y6-choices y6-choices--grid">
                        {qMaths.choices.map((c) => {
                          const isActive = checked === null && input === c;
                          const showOk = checked !== null && c === qMaths.answer;
                          const showBad = checked !== null && input === c && c !== qMaths.answer;
                          return (
                            <button
                              key={c}
                              type="button"
                              disabled={checked !== null}
                              className={`y6-choice-btn y6-choice-btn--center${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                              onClick={() => { if (checked === null) setInput(c); }}
                              onDoubleClick={() => handleSubmitMaths(c)}
                            >
                              {showOk && <span className="y6-choice-check">✓</span>}
                              {showBad && <span className="y6-choice-check">✗</span>}
                              <MathDisplay text={c} />
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      checked === null && (
                        <div className="y6-keypad" role="group" aria-label="Number pad">
                          {PAD.map((d) => (
                            <button
                              key={d}
                              type="button"
                              className="key-btn y6-key"
                              onClick={() => setInput((v) => (v.length < 4 ? v + d : v))}
                            >
                              {d}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="key-btn key-btn--back y6-key"
                            onClick={() => setInput((v) => v.slice(0, -1))}
                          >
                            ⌫
                          </button>
                          <button
                            type="button"
                            className="key-btn y6-key"
                            onClick={() => setInput((v) => (v.length < 4 ? v + "0" : v))}
                          >
                            0
                          </button>
                          <button
                            type="button"
                            className="key-btn key-btn--enter y6-key"
                            disabled={!input.trim()}
                            onClick={() => handleSubmitMaths(input)}
                          >
                            ✓
                          </button>
                        </div>
                      )
                    )}

                    <div
                      className={
                        qMaths.inputType === "choice" && qMaths.choices
                          ? "y6-feedback-slot y6-feedback-slot--choice"
                          : "y6-feedback-slot y6-feedback-slot--keypad"
                      }
                    >
                      {checked !== null && (
                        <div
                          className={`feedback ${checked ? "feedback--correct" : "feedback--wrong"}`}
                          role="status"
                        >
                          <div className="feedback-head">
                            <span className={`feedback-badge${checked ? "" : " feedback-badge--wrong"}`}>
                              {checked ? "Correct!" : `Answer: ${qMaths.answer}`}
                            </span>
                          </div>
                          {!isExamActive && featureFlags.workedExamples && (() => {
                            const spec = buildWorkedExample(
                              qMaths.prompt,
                              qMaths.answer,
                              qMaths.explanation,
                              qMaths
                            );
                            if (!spec) return null;
                            return (
                              <button
                                type="button"
                                className="sub-chip worked-trigger-btn"
                                onClick={() => setWorkedSpec(spec)}
                              >
                                Show me how
                              </button>
                            );
                          })()}
                        </div>
                      )}
                      {checked !== null ? (
                        <div className="y6-q-actions">
                          <button
                            type="button"
                            className={`btn-primary${checked ? " btn-primary--mint" : ""}`}
                            onClick={handleNext}
                          >
                            {currentNumber >= totalItems ? "Finish Paper" : "Next →"}
                          </button>
                        </div>
                      ) : qMaths.inputType === "choice" && qMaths.choices ? (
                        <div className="y6-q-actions">
                          <button
                            type="button"
                            className="btn-primary btn-primary--confirm"
                            disabled={!input}
                            onClick={() => handleSubmitMaths(input)}
                          >
                            Check Answer
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </>
            )}

            {qGps && (() => {
              const shortChoices = qGps.choices.every((c) => c.length <= 24);
              return (
                <>
                  <div className="y6-q-left">
                    <div className="y6-question-panel">
                      <div className="y6-panel-prompt">{qGps.prompt}</div>
                      {qGps.sentence && <div className="y6-panel-sentence">{qGps.sentence}</div>}
                    </div>
                  </div>

                  <div className="y6-q-right">
                    <div className="y6-answer-panel">
                      <div className={shortChoices ? "y6-choices y6-choices--grid" : "y6-choices y6-choices--stack"}>
                        {qGps.choices.map((c) => {
                          const isActive = checked === null && input === c;
                          const showOk = checked !== null && c === qGps.answer;
                          const showBad = checked !== null && input === c && c !== qGps.answer;
                          return (
                            <button
                              key={c}
                              type="button"
                              disabled={checked !== null}
                              className={`y6-choice-btn ${shortChoices ? "y6-choice-btn--center" : "y6-choice-btn--sentence"}${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                              onClick={() => { if (checked === null) setInput(c); }}
                              onDoubleClick={() => handleSubmitGps(c)}
                            >
                              {showOk && <span className="y6-choice-check">✓</span>}
                              {showBad && <span className="y6-choice-check">✗</span>}
                              <span>{c}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="y6-feedback-slot y6-feedback-slot--choice">
                        {checked !== null && (
                          <div
                            className={`feedback ${checked ? "feedback--correct" : "feedback--wrong"}`}
                            role="status"
                          >
                            <div className="feedback-head">
                              <span className={`feedback-badge${checked ? "" : " feedback-badge--wrong"}`}>
                                {checked ? "Correct!" : `Answer: ${qGps.answer}`}
                              </span>
                            </div>
                          </div>
                        )}
                        <div className="y6-q-actions">
                          {checked === null ? (
                            <button
                              type="button"
                              className="btn-primary btn-primary--confirm"
                              disabled={!input}
                              onClick={() => handleSubmitGps(input)}
                            >
                              Check Answer
                            </button>
                          ) : (
                            <button
                              type="button"
                              className={`btn-primary${checked ? " btn-primary--mint" : ""}`}
                              onClick={handleNext}
                            >
                              {currentNumber >= totalItems ? "Finish Paper" : "Next →"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}

            {curPassage && curReadQ && (() => {
              const shortReadChoices =
                curReadQ.kind === "choice" && curReadQ.options.every((opt) => opt.length <= 24);
              return (
                <>
                  <div className="y6-q-left">
                    <div className="ks1-passage-tabs">
                      {passages.map((p, pi) => (
                        <span key={p.id} className={`chip${pi === readIdx.p ? " chip--active" : ""}`}>
                          Text {pi + 1}: {p.title}
                        </span>
                      ))}
                    </div>
                    <div className="ks1-passage-box">{curPassage.text}</div>
                  </div>

                  <div className="y6-q-right">
                    <div className="y6-answer-panel">
                      <div className="y6-prompt-box y6-prompt-box--compact">{curReadQ.prompt}</div>
                      {curReadQ.kind === "choice" ? (
                        <div className={shortReadChoices ? "y6-choices y6-choices--grid" : "y6-choices y6-choices--stack"}>
                          {curReadQ.options.map((opt, oi) => {
                            const isActive = checked === null && selectedReadIdx === oi;
                            const showOk = checked !== null && oi === curReadQ.correctIndex;
                            const showBad = checked !== null && input === opt && oi !== curReadQ.correctIndex;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={checked !== null}
                                className={`y6-choice-btn ${shortReadChoices ? "y6-choice-btn--center" : "y6-choice-btn--sentence"}${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                                onClick={() => { if (checked === null) setSelectedReadIdx(oi); }}
                                onDoubleClick={() => {
                                  if (checked !== null) return;
                                  setSelectedReadIdx(oi);
                                  handleSubmitRead(oi);
                                }}
                              >
                                {showOk && <span className="y6-choice-check">✓</span>}
                                {showBad && <span className="y6-choice-check">✗</span>}
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="y6-choices y6-choices--stack">
                          <button
                            type="button"
                            className="y6-choice-btn y6-choice-btn--sentence"
                            disabled={checked !== null}
                            onClick={() => {
                              const ok = true;
                              setChecked(ok);
                              setRows((prev) => [...prev, { label: curReadQ.prompt, user: "Checked", expected: "Checked", ok }]);
                            }}
                          >
                            Mark as Answered &amp; Continue
                          </button>
                        </div>
                      )}

                      <div className="y6-feedback-slot y6-feedback-slot--choice">
                        {checked !== null && (
                          <div
                            className={`feedback ${checked ? "feedback--correct" : "feedback--wrong"}`}
                            role="status"
                          >
                            <div className="feedback-head">
                              <span className={`feedback-badge${checked ? "" : " feedback-badge--wrong"}`}>
                                {checked ? "Correct!" : "Not quite"}
                              </span>
                            </div>
                          </div>
                        )}
                        {checked !== null ? (
                          <div className="y6-q-actions">
                            <button
                              type="button"
                              className={`btn-primary${checked ? " btn-primary--mint" : ""}`}
                              onClick={handleNext}
                            >
                              {currentNumber >= totalItems ? "Finish Paper" : "Next →"}
                            </button>
                          </div>
                        ) : curReadQ.kind === "choice" ? (
                          <div className="y6-q-actions">
                            <button
                              type="button"
                              className="btn-primary btn-primary--confirm"
                              disabled={selectedReadIdx === null}
                              onClick={() => {
                                if (selectedReadIdx !== null) handleSubmitRead(selectedReadIdx);
                              }}
                            >
                              Check Answer
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </section>
      )}

      {phase === "results" && (
        <QuizResultsView
          ariaLabel="KS1 SATs Results"
          headerTitle={paperMeta.title}
          score={score}
          total={rows.length}
          accent={theme.accent}
          items={rows.map((r, i) => ({
            id: i,
            label: `Q${i + 1}`,
            prompt: r.label.replace(/\s*=\s*$/, ""),
            ok: r.ok,
            answer: r.expected,
            userAnswer: r.user,
            expectedAnswer: r.expected,
          }))}
          primaryLabel="All Papers"
          onPrimary={() => setPhase("start")}
          onRetry={() => startPaper(paperId)}
          certificate={{
            title: paperMeta.title,
            scoreText: `${score} / ${rows.length}`,
          }}
        />
      )}

      {workedSpec && (
        <WorkedExampleModal spec={workedSpec} onClose={() => setWorkedSpec(null)} />
      )}
    </main>
  );
}
