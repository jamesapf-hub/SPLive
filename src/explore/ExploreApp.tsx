import { useEffect, useRef, useState } from "react";
import { useSchoolFeatureFlags } from "../shared/schoolFlags";
import { ElevenPlusApp } from "../elevenplus/ElevenPlusApp";
import { A11yBar } from "../shared/A11yBar";
import { IconTileGrid, type IconTileItem } from "../shared/IconTileGrid";
import { PageHeader } from "../shared/PageHeader";
import { QuizResultsView } from "../shared/QuizResultsView";
import { StartActionBar } from "../shared/StartActionBar";
import type { TileIconName } from "../shared/TileIcon";
import { copyShareUrl } from "../shared/shareLink";
import { WorksheetModal } from "../shared/WorksheetModal";
import { YearHubLayout, type YearHubItem } from "../shared/YearHubLayout";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../shared/a11y";
import { useSchoolCurriculumMap } from "../shared/schoolCurriculum";
import { recordSkillBatch } from "../shared/schoolSession";
import { recordQuestionOutcome } from "../shared/questionHistory";
import { YEAR_THEME, type SchoolYear } from "../shared/yearMeta";
import {
  EXPLORE_TOPICS,
  getDefaultYearCurriculum,
  getYearCurriculum,
  type YearCurriculumConfig,
} from "./curriculumConfig";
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

const YEAR_HUB_SUMMARIES: Record<SchoolYear, string> = {
  0: "Senses, animals, seasons & then vs now",
  1: "Plants, materials, UK countries & castles",
  2: "Habitats, continents & Great Fire of London",
  3: "Rocks, magnets, Egypt, Romans & languages",
  4: "States, sound, circuits, volcanoes & Vikings",
  5: "Space, forces, biomes, Tudors & 11+ Prep",
  6: "Evolution, light, trade, WWII & 11+ Prep",
};

const YEAR_SUBTITLES: Record<SchoolYear, string> = {
  0: "Understanding the World — seasons, animals, senses & past vs now.",
  1: "KS1 Science, Geography & History.",
  2: "KS1 Science, Geography & History.",
  3: "Science, Geography, History & Languages.",
  4: "Science, Geography, History & Languages.",
  5: "Science, Geography, History, Languages & 11+ Prep.",
  6: "Science, Geography, History, Languages & 11+ Prep.",
};

function readInitialYear(): SchoolYear | null {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("year")?.trim().toLowerCase();
  if (!raw) return null;
  if (raw === "reception" || raw === "r" || raw === "0") return 0;
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 0 && n <= 6) return n as SchoolYear;
  return null;
}

interface ExploreAppProps {
  initialYear?: SchoolYear;
  initialStage?: ExploreStage | "all";
  backLabel?: string;
  onExit?: () => void;
  yearCurriculum?: YearCurriculumConfig;
}

export function ExploreApp({
  initialYear,
  initialStage,
  backLabel,
  onExit,
  yearCurriculum,
}: ExploreAppProps = {}) {
  const featureFlags = useSchoolFeatureFlags();
  const schoolMap = useSchoolCurriculumMap();
  const [urlYear] = useState<SchoolYear | null>(() =>
    initialYear !== undefined ? initialYear : readInitialYear()
  );
  const [selectedYear, setSelectedYear] = useState<SchoolYear>(() => urlYear ?? 3);
  const [phase, setPhase] = useState<"years" | "hub" | "active" | "results" | "elevenplus">(() =>
    urlYear !== null || yearCurriculum ? "hub" : "years"
  );

  const activeCurriculum: YearCurriculumConfig =
    yearCurriculum ??
    (schoolMap ? getYearCurriculum(schoolMap, selectedYear) : getDefaultYearCurriculum(selectedYear));

  const allowedTopics = activeCurriculum.exploreTopics;
  const allowFrench = allowedTopics.includes("lang_french");
  const allowSpanish = allowedTopics.includes("lang_spanish");
  const bothLangsAllowed = allowFrench && allowSpanish;

  const visibleSubjects: ExploreSubject[] = (
    ["science", "geography", "history", "languages"] as const
  ).filter((sub) => EXPLORE_TOPICS.some((t) => t.subject === sub && allowedTopics.includes(t.id)));

  const stage: ExploreStage =
    initialStage && initialStage !== "all" ? initialStage : selectedYear <= 2 ? "ks1" : "ks2";

  const [subject, setSubject] = useState<ExploreSubject>(() => visibleSubjects[0] ?? "science");
  const [language, setLanguage] = useState<LanguageChoice>(activeCurriculum.defaultLanguage);
  const [questions, setQuestions] = useState<ExploreQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [results, setResults] = useState<Array<{ q: ExploreQuestion; ok: boolean }>>([]);
  const [showSheet, setShowSheet] = useState(false);
  const [copied, setCopied] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const reportedRef = useRef(false);

  const handleShare = async () => {
    const ok = await copyShareUrl({ year: selectedYear });
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    setLanguage(activeCurriculum.defaultLanguage);
  }, [selectedYear, activeCurriculum.defaultLanguage]);

  const meta = SUBJECT_META[subject];
  const q = questions[index];
  const isLast = index + 1 >= questions.length;
  const yearLabel = YEAR_THEME[selectedYear].label;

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
      yearGroup: selectedYear,
      skillId: `explore.y${selectedYear}.${subject}`,
      mode: "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, subject, selectedYear]);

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
    setQuestions(
      generateExploreQuestions(
        sub,
        stage,
        safeLanguage,
        8,
        undefined,
        allowedTopics,
        selectedYear,
        `explore-y${selectedYear}-${sub}`
      )
    );
    setIndex(0);
    setSelected(null);
    setChecked(null);
    setResults([]);
    setPhase("active");
  };

  const confirm = (choiceOverride?: string) => {
    const pick = choiceOverride ?? selected;
    if (!q || checked !== null || !pick) return;
    setSelected(pick);
    const ok = pick === q.answer;
    setChecked(ok);
    recordQuestionOutcome(`explore-y${selectedYear}-${subject}`, q.id, ok);
    setResults((prev) => [...prev, { q, ok }]);
  };

  const next = () => {
    setSelected(null);
    setChecked(null);
    if (isLast) setPhase("results");
    else setIndex((i) => i + 1);
  };

  const score = results.filter((r) => r.ok).length;

  if (phase === "years") {
    const items: YearHubItem[] = ([0, 1, 2, 3, 4, 5, 6] as SchoolYear[]).map((yr) => ({
      year: yr,
      summary: YEAR_HUB_SUMMARIES[yr],
      onClick: () => {
        setSelectedYear(yr);
        setPhase("hub");
      },
    }));
    return (
      <YearHubLayout
        title="Other Topics"
        ariaLabel="Other Topics year groups"
        subtitle="Pick your year group."
        backHref="/"
        backLabel="← Home"
        items={items}
      />
    );
  }

  if (phase === "elevenplus") {
    return (
      <ElevenPlusApp
        backLabel={`← ${yearLabel} Other Topics`}
        onExit={() => setPhase("hub")}
      />
    );
  }

  const tileItems: IconTileItem[] = visibleSubjects.map((key) => {
    const m = SUBJECT_META[key];
    const subText = EXPLORE_TOPICS.filter((t) => t.subject === key && allowedTopics.includes(t.id))
      .map((t) => t.shortLabel)
      .join(", ");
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
  });

  if (activeCurriculum.elevenPlusEnabled && featureFlags.elevenPlus) {
    tileItems.push({
      id: "elevenplus",
      icon: "puzzle",
      title: "11+ Prep",
      sub: "Non-verbal, spatial & verbal reasoning",
      accent: "#4F46E5",
      bg: "#EEF2FF",
      border: "#C7D2FE",
      onClick: () => setPhase("elevenplus"),
    });
  }

  return (
    <main className="app-shell">
      {phase === "hub" && (
        <section className="card card--rainbow card--wide start-screen" aria-label={`${yearLabel} Other Topics`}>
          <PageHeader
            left={
              onExit ? (
                <button type="button" className="back-link back-link--btn" onClick={onExit}>
                  {backLabel ?? "← Back"}
                </button>
              ) : (
                <button type="button" className="back-link back-link--btn" onClick={() => setPhase("years")}>
                  ← All Years
                </button>
              )
            }
            allowReadAloud
            onPrefsChange={setA11y}
          />

          <h1 className="title">{yearLabel} Other Topics</h1>
          <p className="subtitle">{YEAR_SUBTITLES[selectedYear]}</p>

          {bothLangsAllowed && (
            <div className="reading-filter-row" style={{ marginBottom: 12 }}>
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
            </div>
          )}

          <IconTileGrid ariaLabel={`Choose ${yearLabel} topic`} items={tileItems} />

          <div className="hub-footer-controls">
            <StartActionBar
              onShare={() => void handleShare()}
              copied={copied}
              tvHref="/tv/?join=1"
              onSheet={() => setShowSheet(true)}
            />
          </div>

          {showSheet && (
            <WorksheetModal
              kind="explore"
              subject={safeSubject}
              stage={stage}
              language={safeLanguage}
              year={selectedYear}
              allowedTopics={allowedTopics}
              onClose={() => setShowSheet(false)}
            />
          )}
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
            aria-label={`${yearLabel} ${meta.label}`}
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
                          onDoubleClick={() => confirm(c)}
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
                          onClick={() => confirm()}
                        >
                          Check Answer
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`btn-primary${isCorrect ? " btn-primary--mint" : ""}`}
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
          ariaLabel="Other Topics Results"
          headerTitle={`${yearLabel} ${meta.label}`}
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
          primaryLabel={`Back to ${yearLabel} Other Topics`}
          onPrimary={() => setPhase("hub")}
          onRetry={() => startSubject(subject)}
          certificate={{
            title: `${yearLabel} Other Topics — ${meta.label}`,
            scoreText: `${score} / ${questions.length}`,
          }}
        />
      )}
    </main>
  );
}
