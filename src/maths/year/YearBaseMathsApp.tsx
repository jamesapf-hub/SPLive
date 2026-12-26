import { useEffect, useRef, useState } from "react";
import { recordSkillBatch } from "../../shared/schoolSession";
import { recordLocalMastery } from "../../shared/localMastery";
import { A11yBar } from "../../shared/A11yBar";
import { PageHeader } from "../../shared/PageHeader";
import { QuizResultsView } from "../../shared/QuizResultsView";
import { useSchoolFeatureFlags } from "../../shared/schoolFlags";
import { Scratchpad } from "../../shared/Scratchpad";
import { StartActionBar } from "../../shared/StartActionBar";
import { parseCustomPracticeFromSearch } from "../../shared/customPractice";
import { WorkedExampleModal } from "../components/WorkedExampleModal";
import { buildWorkedExample, type WorkedExampleSpec } from "../components/workedExampleEngine";
import { copyShareUrl } from "../../shared/shareLink";
import { WorksheetModal } from "../../shared/WorksheetModal";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../../shared/a11y";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import { MathDisplay } from "../year6/components/MathDisplay";
import { QuickMathsVisual, hasQuickMathsVisual } from "../quick/VisualMathsSvg";
import { EquationPrompt } from "../components/EquationPrompt";
import type { QuickMathsQuestion } from "../quick/generator";
import { Y6QuestionCard } from "../year6/components/Y6QuestionCard";
import { diagnoseY6Mistake } from "../year6/diagnostics";
import { checkY6Answer } from "../year6/marking";
import type { Y6Question } from "../year6/types";
import {
  YEAR_MATHS_SUMMARY,
  YEAR_MATHS_TOPICS,
  generateYear5Maths,
  generateYearQuickMaths,
  type YearMathsLevel,
} from "./yearMathsGenerator";

interface YearBaseMathsAppProps {
  year: YearMathsLevel;
  onExit: () => void;
}

const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function YearBaseMathsApp({ year, onExit }: YearBaseMathsAppProps) {
  const theme = YEAR_THEME[year];
  const topics = YEAR_MATHS_TOPICS[year];
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [topic, setTopic] = useState(() => {
    if (typeof window === "undefined") return "mixed";
    const parsed = parseCustomPracticeFromSearch(window.location.search);
    if (parsed.topic && topics.some((t) => t.id === parsed.topic)) return parsed.topic;
    return "mixed";
  });
  const [showPad, setShowPad] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const [workedSpec, setWorkedSpec] = useState<WorkedExampleSpec | null>(null);
  const [quickQs, setQuickQs] = useState<QuickMathsQuestion[]>([]);
  const [y5Qs, setY5Qs] = useState<Y6Question[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [y5Choices, setY5Choices] = useState<string[]>([]);
  const [checked, setChecked] = useState<{ ok: boolean; hint?: string } | null>(null);
  const [results, setResults] = useState<
    Array<{ prompt: string; user: string; expected: string; ok: boolean }>
  >([]);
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

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    if (reportedRef.current || results.length === 0) return;
    reportedRef.current = true;
    recordSkillBatch({
      subject: "maths",
      yearGroup: year,
      skillId: `maths.y${year}.${topic}`,
      mode: "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, year, topic]);

  const isVisualY5Topic = topic === "measures_data" || topic === "geometry_roman";
  const total = y5Qs.length > 0 ? y5Qs.length : quickQs.length;
  const isLast = index + 1 >= total;
  const qQuick = quickQs[index];
  const qY5 = y5Qs[index];

  useEffect(() => {
    stopQuestionSpeech();
    if (phase === "active" && a11y.readAloud) {
      const text = qQuick?.prompt ?? qY5?.prompt;
      if (text) speakQuestionText(text, index + 1, a11y.readSpeed);
    }
    return () => stopQuestionSpeech();
  }, [index, phase, a11y.readAloud, a11y.readSpeed, qQuick?.prompt, qY5?.prompt]);

  useEffect(() => {
    if (phase !== "active" || !qQuick || qQuick.inputType !== "number") return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9" && checked === null) {
        e.preventDefault();
        setInput((v) => (v.length < 4 ? v + e.key : v));
      } else if (e.key === "Backspace" && checked === null) {
        e.preventDefault();
        setInput((v) => v.slice(0, -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (checked !== null) {
          setInput("");
          setY5Choices([]);
          setChecked(null);
          if (isLast) setPhase("results");
          else setIndex((i) => i + 1);
        } else if (input.trim()) {
          const ok = input.trim() === qQuick.answer;
          setChecked({ ok, hint: qQuick.explanation });
          setResults((prev) => [
            ...prev,
            { prompt: qQuick.prompt, user: input.trim(), expected: qQuick.answer, ok },
          ]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, qQuick, checked, input, isLast]);

  const start = () => {
    if (year === 5 && !isVisualY5Topic) {
      setY5Qs(generateYear5Maths(topic, 10));
      setQuickQs([]);
    } else {
      setQuickQs(generateYearQuickMaths(year, topic, 10));
      setY5Qs([]);
    }
    setIndex(0);
    setInput("");
    setY5Choices([]);
    setChecked(null);
    setResults([]);
    setPhase("active");
  };

  const submitQuick = (ans: string) => {
    if (!qQuick || checked !== null) return;
    const ok = ans.trim() === qQuick.answer;
    setInput(ans);
    setChecked({ ok, hint: qQuick.explanation });
    recordLocalMastery(year, qQuick.topic, qQuick.topic.replace(/_/g, " "), ok);
    setResults((prev) => [
      ...prev,
      { prompt: qQuick.prompt, user: ans.trim(), expected: qQuick.answer, ok },
    ]);
  };

  const submitY5 = () => {
    if (!qY5 || checked !== null) return;
    const res = checkY6Answer(qY5, input, y5Choices);
    const hint = !res.correct ? (diagnoseY6Mistake(qY5, input, y5Choices) ?? undefined) : undefined;
    setChecked({ ok: res.correct, hint });
    setResults((prev) => [
      ...prev,
      {
        prompt: qY5.prompt,
        user: input.trim() || "(blank)",
        expected: qY5.acceptedAnswers[0] ?? "",
        ok: res.correct,
      },
    ]);
  };

  const next = () => {
    setInput("");
    setY5Choices([]);
    setChecked(null);
    if (isLast) setPhase("results");
    else setIndex((i) => i + 1);
  };

  return (
    <main className="app-shell">
      {phase === "start" && (
        <section
          className="card card--rainbow card--start start-screen blast-start-card"
          aria-label={`${theme.label} Numbers`}
        >
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← {theme.label}
              </button>
            }
            allowReadAloud
            onPrefsChange={setA11y}
          />

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">{theme.label} Numbers</h1>
              <p className="subtitle">{YEAR_MATHS_SUMMARY[year]}</p>
            </div>

            <div className="blast-controls-col">
              <div className={`topic-grid topic-grid--${topics.length}`} aria-label="Choose topic">
                {topics.map((t) => {
                  const active = topic === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`chip${active ? " chip--active" : ""}`}
                      style={
                        active
                          ? { backgroundColor: theme.accent, borderColor: theme.accent }
                          : undefined
                      }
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
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                Start Practice (10 Qs)
              </button>

              <StartActionBar
                onShare={() => void handleShare()}
                copied={copied}
                tvHref="/tv/?join=1"
                onSheet={() => setShowSheet(true)}
              />
            </div>
          </div>

          {showSheet && (
            <WorksheetModal
              kind="maths"
              year={year}
              topic={topic}
              topicLabel={topics.find((t) => t.id === topic)?.label ?? "Mixed"}
              onClose={() => setShowSheet(false)}
            />
          )}
        </section>
      )}

      {phase === "active" && qY5 && (
        <Y6QuestionCard
          question={qY5}
          index={index}
          total={total}
          isTest={false}
          value={input}
          selectedChoices={y5Choices}
          answeredSet={new Set(results.map((_, i) => i))}
          flaggedSet={new Set()}
          checkedResult={
            checked
              ? { correct: checked.ok, marksAwarded: checked.ok ? 1 : 0, mistakeHint: checked.hint }
              : null
          }
          onChangeValue={setInput}
          onToggleChoice={(choice, multi) => {
            setY5Choices((prev) =>
              multi
                ? prev.includes(choice)
                  ? prev.filter((c) => c !== choice)
                  : [...prev, choice]
                : [choice]
            );
          }}
          onToggleFlag={() => {}}
          onJump={() => {}}
          onCheckPractice={submitY5}
          onNext={next}
          onPrev={() => {}}
          onFinishTest={next}
          onBack={() => setPhase("start")}
        />
      )}

      {phase === "active" && qQuick && (
        <section
          className={`card card--rainbow y6-q-card${
            checked ? (checked.ok ? " card--answer-correct" : " card--answer-wrong") : ""
          }`}
          aria-label={`Question ${index + 1} of ${total}`}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>
              ← Back
            </button>
            <span className="q-label">
              Q{index + 1}/{total}
            </span>
            <div className="top-right">
              {year >= 3 && (
                <button
                  type="button"
                  className={`sub-chip${showPad ? " sub-chip--active" : ""}`}
                  aria-pressed={showPad}
                  onClick={() => setShowPad((v) => !v)}
                >
                  ✎ Working
                </button>
              )}
              {(a11y.readAloud || year <= 2) && (
                <button
                  type="button"
                  className="sub-chip"
                  aria-label="Read question aloud"
                  onClick={() => speakQuestionText(qQuick.prompt, index + 1, a11y.readSpeed)}
                >
                  🔊
                </button>
              )}
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>
          </div>

          <div className="y6-q-body">
            <div className="y6-q-left">
              <div className="y6-question-panel">
                <div
                  className={`y6-panel-prompt${
                    hasQuickMathsVisual(qQuick) ? "" : " y6-panel-prompt--equation"
                  }`}
                >
                  <EquationPrompt
                    prompt={qQuick.prompt}
                    answer={input}
                    correctAnswer={qQuick.answer}
                    state={checked ? (checked.ok ? "ok" : "bad") : "idle"}
                    showSlot={qQuick.inputType === "number"}
                  />
                </div>

                {hasQuickMathsVisual(qQuick) && (
                  <div className="y6-panel-visual">
                    <QuickMathsVisual q={qQuick} />
                  </div>
                )}
              </div>
              {year >= 3 && showPad && featureFlags.scratchpad && <Scratchpad resetKey={qQuick.id} />}
            </div>

            <div className="y6-q-right">
              <div className="y6-answer-panel">
                {qQuick.inputType === "choice" && qQuick.choices ? (
                  <div className="y6-choices y6-choices--grid">
                    {qQuick.choices.map((c) => {
                      const picked = input === c;
                      const isActive = checked === null && picked;
                      const showOk = checked !== null && c === qQuick.answer;
                      const showBad = checked !== null && picked && c !== qQuick.answer;
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={checked !== null}
                          className={`y6-choice-btn y6-choice-btn--center${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                          onClick={() => { if (checked === null) setInput(c); }}
                          onDoubleClick={() => submitQuick(c)}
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
                    <div className="y6-keypad" role="group" aria-label="Number keypad">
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
                        onClick={() => submitQuick(input)}
                      >
                        ✓
                      </button>
                    </div>
                  )
                )}

                <div
                  className={
                    qQuick.inputType === "choice" && qQuick.choices
                      ? "y6-feedback-slot y6-feedback-slot--choice"
                      : "y6-feedback-slot y6-feedback-slot--keypad"
                  }
                >
                  {checked !== null && (
                    <div
                      className={`feedback ${checked.ok ? "feedback--correct" : "feedback--wrong"}`}
                      role="status"
                    >
                      <div className="feedback-head">
                        <span className={`feedback-badge${checked.ok ? "" : " feedback-badge--wrong"}`}>
                          {checked.ok ? "Correct!" : `Answer: ${qQuick.answer}`}
                        </span>
                      </div>
                      <p className="y6-explanation">{checked.hint}</p>
                      {featureFlags.workedExamples && (() => {
                        const spec = buildWorkedExample(
                          qQuick.prompt,
                          qQuick.answer,
                          checked.hint,
                          qQuick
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
                        className={`btn-primary blast-start-btn${checked.ok ? " btn-primary--mint" : ""}`}
                        onClick={next}
                      >
                        {isLast ? "See Results →" : "Next Question →"}
                      </button>
                    </div>
                  ) : qQuick.inputType === "choice" && qQuick.choices ? (
                    <div className="y6-q-actions">
                      <button
                        type="button"
                        className="btn-primary btn-primary--confirm"
                        disabled={!input}
                        onClick={() => submitQuick(input)}
                      >
                        Check Answer
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {phase === "results" && (() => {
        const okCount = results.filter((r) => r.ok).length;
        const pct = total > 0 ? Math.round((okCount / total) * 100) : 0;
        return (
          <QuizResultsView
            ariaLabel={`${theme.label} Numbers Results`}
            headerTitle={`${theme.label} Numbers`}
            score={okCount}
            total={total}
            accent={theme.accent}
            metaLine={`${pct}%`}
            items={results.map((r, i) => ({
              id: i,
              label: `Q${i + 1}`,
              prompt: r.prompt.replace(/\s*=\s*$/, ""),
              ok: r.ok,
              answer: r.expected,
              userAnswer: r.user,
              expectedAnswer: r.expected,
            }))}
            primaryLabel={`Back to ${theme.label} Numbers`}
            onPrimary={onExit}
            onRetry={start}
            certificate={{
              title: `${theme.label} Numbers`,
              scoreText: `${okCount} / ${total} (${pct}%)`,
            }}
          />
        );
      })()}
      {workedSpec && (
        <WorkedExampleModal spec={workedSpec} onClose={() => setWorkedSpec(null)} />
      )}
    </main>
  );
}
