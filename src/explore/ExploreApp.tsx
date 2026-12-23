import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { IconTileGrid } from "../shared/IconTileGrid";
import { PageHeader } from "../shared/PageHeader";
import { QuizResultsView } from "../shared/QuizResultsView";
import { SheetIcon, TvIcon } from "../shared/StartActionBar";
import type { TileIconName } from "../shared/TileIcon";
import { WorksheetModal } from "../shared/WorksheetModal";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../shared/a11y";
import { recordSkillBatch } from "../shared/schoolSession";
import { TONAL_BTN_SHADOW } from "../shared/yearMeta";
import { EXPLORE_TOPICS, type YearCurriculumConfig } from "./curriculumConfig";
import { ExploreVisualSvg } from "./ExploreSvg";
import { generateExploreQuestions } from "./generator";
import { speakForeignPhrase } from "./languagesData";
import type { ExploreQuestion, ExploreStage, ExploreSubject, LanguageChoice } from "./types";
import "./explore.css";

const SUBJECT_META: Record<
  ExploreSubject,
  { label: string; icon: TileIconName; accent: string; bg: string; border: string; sub: string }
> = {
  science: { label: "Science", icon: "flask", accent: "#059669", bg: "#ECFDF5", border: "#A7F3D0", sub: "Circuits, states, magnets & plants" },
  geography: { label: "Geography", icon: "compass", accent: "#0284C7", bg: "#F0F9FF", border: "#BAE6FD", sub: "Compass, OS symbols, UK & oceans" },
  history: { label: "History", icon: "clock", accent: "#B45309", bg: "#FFFBEB", border: "#FDE68A", sub: "Timelines, Romans, Tudors & more" },
  languages: { label: "Languages", icon: "chat", accent: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE", sub: "KS2 French & Spanish with audio" },
};

interface ExploreAppProps {
  initialStage?: ExploreStage | "all";
  backLabel?: string;
  onExit?: () => void;
  yearCurriculum?: YearCurriculumConfig;
}

export function ExploreApp({
  initialStage = "all",
  backLabel,
  onExit,
  yearCurriculum,
}: ExploreAppProps = {}) {
  const allowedTopics = yearCurriculum?.exploreTopics;
  const allowFrench = allowedTopics ? allowedTopics.includes("lang_french") : true;
  const allowSpanish = allowedTopics ? allowedTopics.includes("lang_spanish") : true;
  const bothLangsAllowed = allowFrench && allowSpanish;
  const initialLanguage: LanguageChoice =
    allowFrench && !allowSpanish
      ? "french"
      : allowSpanish && !allowFrench
        ? "spanish"
        : yearCurriculum?.defaultLanguage ?? "french";

  const visibleSubjects: ExploreSubject[] = allowedTopics
    ? (["science", "geography", "history", "languages"] as const).filter((sub) =>
        EXPLORE_TOPICS.some((t) => t.subject === sub && allowedTopics.includes(t.id))
      )
    : (Object.keys(SUBJECT_META) as ExploreSubject[]);

  const [phase, setPhase] = useState<"hub" | "active" | "results">("hub");
  const [subject, setSubject] = useState<ExploreSubject>(() => visibleSubjects[0] ?? "science");
  const [stage, setStage] = useState<ExploreStage | "all">(initialStage);
  const [language, setLanguage] = useState<LanguageChoice>(initialLanguage);
  const [questions, setQuestions] = useState<ExploreQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [results, setResults] = useState<Array<{ q: ExploreQuestion; ok: boolean }>>([]);
  const [showSheet, setShowSheet] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const reportedRef = useRef(false);

  const meta = SUBJECT_META[subject];
  const q = questions[index];
  const isLast = index + 1 >= questions.length;

  useEffect(() => {
    stopQuestionSpeech();
    if (phase === "active" && q && a11y.readAloud) {
      speakQuestionText(q.prompt, index + 1, a11y.readSpeed);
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
      subject: "explore",
      yearGroup: stage === "ks1" ? 2 : 5,
      skillId: `explore.${subject}`,
      mode: "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, subject, stage]);

  const safeLanguage: LanguageChoice =
    allowFrench && !allowSpanish
      ? "french"
      : allowSpanish && !allowFrench
        ? "spanish"
        : language;
  const safeSubject: ExploreSubject = visibleSubjects.includes(subject)
    ? subject
    : (visibleSubjects[0] ?? "science");

  const startSubject = (sub: ExploreSubject) => {
    setSubject(sub);
    setQuestions(generateExploreQuestions(sub, stage, safeLanguage, 8, undefined, allowedTopics));
    setIndex(0);
    setSelected(null);
    setChecked(null);
    setResults([]);
    setPhase("active");
  };

  const confirm = () => {
    if (!q || checked !== null || !selected) return;
    const ok = selected === q.answer;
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

  return (
    <main className="app-shell">
      {phase === "hub" && (
        <section className="card card--rainbow card--wide start-screen" aria-label="Topics">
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

          <h1 className="title">Topics</h1>
          <p className="subtitle">Science, Geography, History &amp; KS2 Languages.</p>

          <div className="reading-filter-row" style={{ marginBottom: 12 }}>
            {!yearCurriculum &&
              (["all", "ks1", "ks2"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`sub-chip${stage === s ? " chip--purple" : ""}`}
                  onClick={() => setStage(s)}
                >
                  {s === "all" ? "All Years" : s.toUpperCase()}
                </button>
              ))}
            {bothLangsAllowed && (
              <>
                <button
                  type="button"
                  className={`sub-chip${safeLanguage === "french" ? " chip--purple" : ""}`}
                  onClick={() => setLanguage("french")}
                >
                  🇫🇷 French
                </button>
                <button
                  type="button"
                  className={`sub-chip${safeLanguage === "spanish" ? " chip--purple" : ""}`}
                  onClick={() => setLanguage("spanish")}
                >
                  🇪🇸 Spanish
                </button>
              </>
            )}
            <a className="sub-chip tv-hub-link" href="/tv/?join=1">
              <TvIcon /> TV
            </a>
            <button type="button" className="sub-chip tv-hub-link" onClick={() => setShowSheet(true)}>
              <SheetIcon /> Sheet
            </button>
          </div>
          {showSheet && (
            <WorksheetModal
              kind="explore"
              subject={safeSubject}
              stage={stage}
              language={safeLanguage}
              allowedTopics={allowedTopics}
              onClose={() => setShowSheet(false)}
            />
          )}

          <IconTileGrid
            ariaLabel="Choose subject"
            items={visibleSubjects.map((key) => {
              const m = SUBJECT_META[key];
              const subText = allowedTopics
                ? EXPLORE_TOPICS.filter((t) => t.subject === key && allowedTopics.includes(t.id))
                    .map((t) => t.shortLabel)
                    .join(", ")
                : m.sub;
              return {
                id: key,
                icon: m.icon,
                title: m.label,
                sub: subText || m.sub,
                accent: m.accent,
                bg: m.bg,
                border: m.border,
                onClick: () => startSubject(key),
              };
            })}
          />
        </section>
      )}

      {phase === "active" && q && (() => {
        const shortChoices = q.choices.every((c) => c.length <= 24);
        const isCorrect = checked === true;
        return (
          <section
            className={`card card--rainbow y6-q-card${
              checked !== null ? (isCorrect ? " card--answer-correct" : " card--answer-wrong") : ""
            }`}
            aria-label={meta.label}
          >
            <div className="top-bar">
              <button type="button" className="btn-ghost" onClick={() => setPhase("hub")}>
                ← Back
              </button>
              <span className="q-label">
                Q{index + 1}/{questions.length}
              </span>
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>

            <div className="y6-q-body">
              <div className="y6-q-left">
                <div className="y6-question-panel">
                  <div className="y6-panel-prompt">{q.prompt}</div>
                  {q.visual && (
                    <div className="y6-panel-visual">
                      <ExploreVisualSvg spec={q.visual} />
                    </div>
                  )}
                  {q.speakText && q.speakLang && (
                    <button
                      type="button"
                      className="sub-chip"
                      onClick={() => speakForeignPhrase(q.speakText!, q.speakLang!)}
                    >
                      🔊 Listen: {q.speakText}
                    </button>
                  )}
                </div>
              </div>

              <div className="y6-q-right">
                <div className="y6-answer-panel">
                  <div className={shortChoices ? "y6-choices y6-choices--grid" : "y6-choices y6-choices--stack"}>
                    {q.choices.map((c) => {
                      const isActive = checked === null && selected === c;
                      const showOk = checked !== null && c === q.answer;
                      const showBad = checked !== null && c === selected && c !== q.answer;
                      return (
                        <button
                          key={c}
                          type="button"
                          disabled={checked !== null}
                          className={`y6-choice-btn ${shortChoices ? "y6-choice-btn--center" : "y6-choice-btn--sentence"}${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                          onClick={() => { if (checked === null) setSelected(c); }}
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
                        className={`feedback ${isCorrect ? "feedback--correct" : "feedback--wrong"}`}
                        role="status"
                      >
                        <div className="feedback-head">
                          <span className={`feedback-badge${isCorrect ? "" : " feedback-badge--wrong"}`}>
                            {isCorrect ? "Correct!" : `Answer: ${q.answer}`}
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
                          disabled={!selected}
                          onClick={confirm}
                        >
                          ✓ Check Answer
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ background: meta.accent, boxShadow: TONAL_BTN_SHADOW }}
                          onClick={next}
                        >
                          {isLast ? "See Results →" : "Next →"}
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
          ariaLabel="Topics Results"
          headerTitle={meta.label}
          score={score}
          total={questions.length}
          accent={meta.accent}
          items={results.map((r, i) => ({
            id: `${r.q.id}-${i}`,
            label: `Q${i + 1}`,
            prompt: r.q.prompt,
            ok: r.ok,
            answer: r.q.answer,
            expectedAnswer: r.q.answer,
          }))}
          primaryLabel="Back to Topics"
          onPrimary={() => setPhase("hub")}
          onRetry={() => startSubject(subject)}
          certificate={{
            title: `Topics — ${meta.label}`,
            scoreText: `${score} / ${questions.length}`,
          }}
        />
      )}
    </main>
  );
}
