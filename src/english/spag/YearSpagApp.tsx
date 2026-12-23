import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../../shared/A11yBar";
import { PageHeader } from "../../shared/PageHeader";
import { QuizResultsView } from "../../shared/QuizResultsView";
import { StartActionBar } from "../../shared/StartActionBar";
import { copyShareUrl } from "../../shared/shareLink";
import { WorksheetModal } from "../../shared/WorksheetModal";
import { recordLocalMastery } from "../../shared/localMastery";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../../shared/a11y";
import { recordSkillBatch } from "../../shared/schoolSession";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import { generateCewDrill, generateYearSpag } from "./spagGenerator";
import { SPAG_TOPICS, type SpagQuestion, type SpagTopic, type SpagYear } from "./types";

interface YearSpagAppProps {
  year: 1 | SpagYear;
  cewOnly?: boolean;
  onExit: () => void;
}

type SpagMode = "practice" | "test";

export function YearSpagApp({ year, cewOnly = false, onExit }: YearSpagAppProps) {
  const theme = YEAR_THEME[year];
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [mode, setMode] = useState<SpagMode>("practice");
  const [topic, setTopic] = useState<SpagTopic>(cewOnly ? "cew_affixes" : "mixed");
  const [questions, setQuestions] = useState<SpagQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [remainingSec, setRemainingSec] = useState(300);
  const [results, setResults] = useState<
    Array<{ q: SpagQuestion; user: string; ok: boolean }>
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

  const q = questions[index];
  const isLast = index + 1 >= questions.length;
  const isExamActive = phase === "active" && mode === "test";

  useEffect(() => {
    document.body.classList.toggle("exam-body", isExamActive);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [isExamActive]);

  useEffect(() => {
    if (!isExamActive) return undefined;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setPhase("results");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isExamActive]);

  useEffect(() => {
    stopQuestionSpeech();
    if (phase === "active" && q && a11y.readAloud) {
      speakQuestionText(
        q.audioText ?? (q.sentence ? `${q.prompt} ${q.sentence}` : q.prompt),
        index + 1,
        a11y.readSpeed
      );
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
      subject: "gps",
      yearGroup: year,
      skillId: cewOnly ? `words.y${year}.cew` : `gps.y${year}.${topic}`,
      mode: mode === "test" ? "test" : "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, year, topic, mode, cewOnly]);

  const start = () => {
    const qs =
      cewOnly || year === 1
        ? generateCewDrill(year === 2 ? 2 : 1, 10)
        : topic === "cew_affixes" && year === 2
          ? generateCewDrill(2, 10)
          : generateYearSpag(year as SpagYear, topic, 10);
    setQuestions(qs);
    setIndex(0);
    setSelected(null);
    setChecked(null);
    setRemainingSec(300);
    setResults([]);
    setPhase("active");
  };

  const handleSelect = (choice: string) => {
    if (!q || checked !== null) return;
    setSelected(choice);
  };

  const handleConfirm = (choiceOverride?: string) => {
    const pick = choiceOverride ?? selected;
    if (!q || checked !== null || !pick) return;
    setSelected(pick);
    const ok = pick === q.answer;
    setChecked(ok);
    recordLocalMastery(year, q.topic, q.topic.replace(/_/g, " "), ok);
    setResults((prev) => [...prev, { q, user: pick, ok }]);
  };

  const next = () => {
    setSelected(null);
    setChecked(null);
    if (isLast) setPhase("results");
    else setIndex((i) => i + 1);
  };

  useEffect(() => {
    if (phase !== "active" || !q) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (
        target instanceof HTMLButtonElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      e.preventDefault();
      if (checked === null) {
        if (selected) handleConfirm();
      } else {
        next();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const formatClock = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const heading = cewOnly
    ? `Year ${year} Common Words`
    : `Year ${year} SPaG`;

  const subtitle = cewOnly
    ? "Statutory common exception words in real sentences."
    : year === 2
      ? "Word classes, punctuation, tenses, homophones & suffixes."
      : year === 3
        ? "A/an, speech marks, prepositions, prefixes & homophones."
        : year === 4
          ? "Fronted adverbials, apostrophes, Standard English & prefixes."
          : "Modal verbs, relative clauses, parenthesis & homophones.";

  const score = results.filter((r) => r.ok).length;

  return (
    <main className="app-shell">
      {phase === "start" && (
        <section
          className="card card--rainbow card--start start-screen blast-start-card"
          aria-label={heading}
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
              <h1 className="title">{heading}</h1>
              <p className="subtitle">{subtitle}</p>
            </div>

            <div className="blast-controls-col">
              <div className="mode-toggle" role="tablist" aria-label="Mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "practice"}
                  className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
                  style={
                    mode === "practice"
                      ? { background: theme.accent, color: "#fff" }
                      : undefined
                  }
                  onClick={() => setMode("practice")}
                >
                  Practice
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "test"}
                  className={`mode-btn${mode === "test" ? " mode-btn--active" : ""}`}
                  style={
                    mode === "test"
                      ? { background: theme.accent, color: "#fff" }
                      : undefined
                  }
                  onClick={() => setMode("test")}
                >
                  5-Min Test
                </button>
              </div>

              {!cewOnly && (
                <div className="topic-grid topic-grid--6" aria-label="Choose topic">
                  {SPAG_TOPICS.map((t) => {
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
              )}

              <button
                type="button"
                className="btn-primary blast-start-btn"
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                {mode === "test" ? "Start 5-Min Test" : "Start Practice (10 Qs)"}
              </button>
              <StartActionBar
                onShare={() => void handleShare()}
                copied={copied}
                tvHref="/tv/?join=1"
                onSheet={() => setShowSheet(true)}
              />
              {showSheet && (
                <WorksheetModal kind="spag" year={year} topic={topic} cewOnly={cewOnly} onClose={() => setShowSheet(false)} />
              )}
            </div>
          </div>
        </section>
      )}

      {phase === "active" && q && (() => {
        const shortChoices = q.choices.every((c) => c.length <= 24);
        return (
          <section
            className={`card ${isExamActive ? "card--exam" : "card--rainbow"} y6-q-card${
              checked !== null ? (checked ? " card--answer-correct" : " card--answer-wrong") : ""
            }`}
            aria-label={heading}
          >
            <div className="top-bar">
              <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>
                ← Back
              </button>
              <span className="q-label">
                Q{index + 1}/{questions.length}
                {isExamActive ? ` • ${formatClock(remainingSec)}` : ""}
              </span>
              <div className="top-right">
                <button
                  type="button"
                  className="sub-chip"
                  onClick={() =>
                    speakQuestionText(
                      q.audioText ?? (q.sentence ? `${q.prompt} ${q.sentence}` : q.prompt),
                      index + 1,
                      a11y.readSpeed
                    )
                  }
                  aria-label="Read question aloud"
                >
                  🔊
                </button>
                <A11yBar allowReadAloud onPrefsChange={setA11y} />
              </div>
            </div>

            <div className="y6-q-body">
              <div className="y6-q-left">
                <div className="y6-question-panel">
                  <div className="y6-panel-prompt">{q.prompt}</div>
                  {q.sentence && <div className="y6-panel-sentence">{q.sentence}</div>}
                </div>
              </div>

              <div className="y6-q-right">
                <div className="y6-answer-panel">
                  <div className={shortChoices ? "y6-choices y6-choices--grid" : "y6-choices y6-choices--stack"}>
                    {q.choices.map((c) => {
                      const isPick = selected === c;
                      const isAns = c === q.answer;
                      const isActive = checked === null && isPick;
                      const showOk = checked !== null && isAns;
                      const showBad = checked !== null && isPick && !isAns;
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={checked !== null}
                          className={`y6-choice-btn ${shortChoices ? "y6-choice-btn--center" : "y6-choice-btn--sentence"}${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                          onClick={() => handleSelect(c)}
                          onDoubleClick={() => handleConfirm(c)}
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
                            {checked ? "Correct!" : `Answer: ${q.answer}`}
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
                          style={!isExamActive ? { background: theme.accent, boxShadow: TONAL_BTN_SHADOW } : undefined}
                          disabled={!selected}
                          onClick={() => handleConfirm()}
                        >
                          Check Answer
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn-primary${checked ? " btn-primary--mint" : ""}`}
                          style={!checked && !isExamActive ? { background: theme.accent, boxShadow: TONAL_BTN_SHADOW } : undefined}
                          onClick={next}
                        >
                          {isLast ? "See Results →" : "Next Question →"}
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
          ariaLabel="Results"
          headerTitle={heading}
          score={score}
          total={questions.length}
          accent={theme.accent}
          items={results.map((r, idx) => ({
            id: idx,
            label: `Q${idx + 1}`,
            prompt: r.q.prompt,
            ok: r.ok,
            answer: r.q.answer,
            userAnswer: r.user,
            expectedAnswer: r.q.answer,
          }))}
          primaryLabel={`Back to ${theme.label} Words`}
          onPrimary={onExit}
          onRetry={start}
          certificate={{
            title: heading,
            scoreText: `${score} / ${questions.length}`,
          }}
        />
      )}
    </main>
  );
}
