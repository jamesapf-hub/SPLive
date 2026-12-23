import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { CertificateModal } from "../shared/CertificateModal";
import { IconTileGrid } from "../shared/IconTileGrid";
import { PageHeader } from "../shared/PageHeader";
import type { TileIconName } from "../shared/TileIcon";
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
  const [picked, setPicked] = useState<string | null>(null);
  const [results, setResults] = useState<Array<{ q: ExploreQuestion; ok: boolean }>>([]);
  const [showCert, setShowCert] = useState(false);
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
    setPicked(null);
    setResults([]);
    setPhase("active");
  };

  const choose = (choice: string) => {
    if (!q || picked !== null) return;
    const ok = choice === q.answer;
    setPicked(choice);
    setResults((prev) => [...prev, { q, ok }]);
  };

  const next = () => {
    setPicked(null);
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
              📺 TV
            </a>
            <button type="button" className="sub-chip" onClick={() => setShowSheet(true)}>
              🖨 Sheet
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

      {phase === "active" && q && (
        <section className="card card--rainbow card--wide" aria-label={meta.label}>
          <div className="top-bar">
            <button type="button" className="back-link back-link--btn" onClick={() => setPhase("hub")}>
              ← Subjects
            </button>
            <span className="q-label">
              Q{index + 1}/{questions.length}
            </span>
            <A11yBar allowReadAloud onPrefsChange={setA11y} />
          </div>

          <h2 className="question-prompt">{q.prompt}</h2>
          {q.visual && (
            <div className="qm-visual-wrap">
              <ExploreVisualSvg spec={q.visual} />
            </div>
          )}
          {q.speakText && q.speakLang && (
            <div style={{ marginBottom: 12 }}>
              <button
                type="button"
                className="sub-chip"
                onClick={() => speakForeignPhrase(q.speakText!, q.speakLang!)}
              >
                🔊 Listen: {q.speakText}
              </button>
            </div>
          )}

          <div className="y6-choices y6-choices--grid">
            {q.choices.map((c) => {
              let cls = "y6-choice-btn";
              if (picked !== null) {
                if (c === q.answer) cls += " y6-choice-btn--correct";
                else if (c === picked) cls += " y6-choice-btn--wrong";
              }
              return (
                <button
                  key={c}
                  type="button"
                  className={cls}
                  disabled={picked !== null}
                  onClick={() => choose(c)}
                >
                  {c}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div
              className={`feedback-box ${picked === q.answer ? "feedback-box--ok" : "feedback-box--wrong"}`}
              role="status"
            >
              <p className="feedback-title">
                {picked === q.answer ? "✓ Brilliant!" : `✕ Answer: ${q.answer}`}
              </p>
              <p className="feedback-hint">{q.explanation}</p>
              <button
                type="button"
                className="btn-primary"
                style={{ background: meta.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={next}
              >
                {isLast ? "See Results" : "Next →"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "results" && (
        <section className="card card--rainbow card--wide results-screen" aria-label="Explore Results">
          <CelebrationEffect score={score} total={questions.length} />
          <h1 className="title">{getWellDoneMessage(score, questions.length)}</h1>
          <p className="subtitle">
            {meta.label}: <strong>{score}</strong> / {questions.length}
          </p>
          <div className="results-actions">
            <button
              type="button"
              className="btn-primary"
              style={{ background: meta.accent, boxShadow: TONAL_BTN_SHADOW }}
              onClick={() => startSubject(subject)}
            >
              Play Again
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
              🏆 Certificate
            </button>
            <button type="button" className="btn-secondary" onClick={() => setPhase("hub")}>
              All Subjects
            </button>
          </div>
          {showCert && (
            <CertificateModal
              title={`Explore ${meta.label}`}
              scoreText={`${score} / ${questions.length}`}
              onClose={() => setShowCert(false)}
            />
          )}
        </section>
      )}
    </main>
  );
}
