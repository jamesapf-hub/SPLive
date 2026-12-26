import { useEffect, useRef, useState } from "react";
import { GpsQuestionCard } from "../english/gps/components/GpsQuestionCard";
import { checkGpsAnswer, diagnoseGpsMistake, formatGpsUserAnswer } from "../english/gps/marking";
import type { GpsDraft } from "../english/gps/types";
import { AlienSvg } from "../english/phonics/AlienSvg";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import { QuickMathsVisual, hasQuickMathsVisual } from "../maths/quick/VisualMathsSvg";
import { EquationPrompt } from "../maths/components/EquationPrompt";
import { Y6QuestionCard } from "../maths/year6/components/Y6QuestionCard";
import { diagnoseY6Mistake } from "../maths/year6/diagnostics";
import { checkY6Answer } from "../maths/year6/marking";
import { A11yBar } from "../shared/A11yBar";
import { PageHeader } from "../shared/PageHeader";
import { QuizResultsView } from "../shared/QuizResultsView";
import { useSchoolFeatureFlags } from "../shared/schoolFlags";
import { Scratchpad } from "../shared/Scratchpad";
import { WorkedExampleModal } from "../maths/components/WorkedExampleModal";
import {
  buildWorkedExample,
  type WorkedExampleSpec,
} from "../maths/components/workedExampleEngine";
import { parseCustomPracticeFromSearch } from "../shared/customPractice";
import {
  SpellingAnswerBox,
  SpellingKeyboard,
  extractExtraSpellingKeys,
} from "../shared/SpellingKeyboard";
import { WorksheetModal } from "../shared/WorksheetModal";
import { clearLocalMastery, getWeakLocalSkills, recordLocalMastery } from "../shared/localMastery";
import { StartActionBar } from "../shared/StartActionBar";
import { TONAL_BTN_SHADOW } from "../shared/yearMeta";
import {
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
  type A11yPrefs,
} from "../shared/a11y";
import { copyShareUrl } from "../shared/shareLink";
import { isSchoolPortalHost, recordSkillBatch } from "../shared/schoolSession";
import { skillIdToBlastKey, type ReviewOutcomeInput } from "../shared/curriculumSkills";
import { usePwa } from "../shared/usePwa";
import { resolveVoiceAudioUrl } from "../shared/voice";
import { speakSentence, speakWord, stopSpeaking } from "../words/lib/speech";
import {
  BLAST_YEARS,
  BLAST_YEAR_META,
  buildAdaptiveBlast,
  buildDailyBlast,
  buildDailyChallenge,
  formatShortDate,
  getTodayDateKey,
  type BlastMode,
  type BlastYear,
} from "./blastBuilder";
import {
  REASON_BADGE,
  buildSmartBlast,
  extractReviewOutcome,
  type SmartBlastItem,
  type SmartSlot,
} from "./smartSessionBuilder";

const YEAR_KEY = "learn_daily_year_v1";
const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

function loadSavedYear(): BlastYear {
  if (typeof window === "undefined") return 4;
  const rawQp = new URLSearchParams(window.location.search).get("year")?.trim().toLowerCase();
  if (rawQp === "reception" || rawQp === "r") return 0;
  if (rawQp) {
    const qp = Number(rawQp);
    if (Number.isInteger(qp) && qp >= 0 && qp <= 6) return qp as BlastYear;
  }
  try {
    const rawSaved = window.localStorage.getItem(YEAR_KEY)?.trim();
    if (rawSaved) {
      const saved = Number(rawSaved);
      if (Number.isInteger(saved) && saved >= 0 && saved <= 6) return saved as BlastYear;
    }
  } catch {
    // Ignore storage errors.
  }
  return 4;
}

function loadInitialMode(): BlastMode {
  if (typeof window === "undefined") return "daily";
  const m = new URLSearchParams(window.location.search).get("mode");
  if (m === "test" || m === "practice" || m === "daily") return m;
  if (m === "smart") return "practice";
  if (parseCustomPracticeFromSearch(window.location.search).isCustom) return "practice";
  return "daily";
}

function getModeLabel(mode: BlastMode): string {
  if (mode === "daily") return "Today's Challenge";
  if (mode === "test") return "5-Min Test";
  return "Practice";
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${String(rem).padStart(2, "0")}s` : `${rem}s`;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

interface ScoreRow {
  label: string;
  user: string;
  expected: string;
  ok: boolean;
  hint?: string;
}

interface DailyBlastAppProps {
  fixedYear?: BlastYear;
  embedded?: boolean;
  onExit?: () => void;
  exitLabel?: string;
  hideInstall?: boolean;
}

export function DailyBlastApp({
  fixedYear,
  embedded = false,
  onExit,
  exitLabel,
  hideInstall = true,
}: DailyBlastAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [year, setYear] = useState<BlastYear>(() => fixedYear ?? loadSavedYear());
  const [mode, setMode] = useState<BlastMode>(() => loadInitialMode());
  const [items, setItems] = useState<SmartBlastItem[]>([]);
  const [index, setIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeDateKey, setActiveDateKey] = useState(() => getTodayDateKey());
  const [finishedAt, setFinishedAt] = useState("");
  const [copied, setCopied] = useState(false);
  const [scoreCopied, setScoreCopied] = useState(false);
  const [showPad, setShowPad] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const [workedSpec, setWorkedSpec] = useState<WorkedExampleSpec | null>(null);

  // Per-question draft states
  const [numVal, setNumVal] = useState("");
  const [mathsChoices, setMathsChoices] = useState<string[]>([]);
  const [gpsDraft, setGpsDraft] = useState<GpsDraft>({});
  const [spellVal, setSpellVal] = useState("");
  const [checked, setChecked] = useState<{ correct: boolean; marksAwarded: number; mistakeHint?: string } | null>(null);
  const [scores, setScores] = useState<ScoreRow[]>([]);
  const [showSheet, setShowSheet] = useState(false);
  const [focusGaps, setFocusGaps] = useState(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("mode") === "smart";
  });
  const [schoolGapKeys, setSchoolGapKeys] = useState<string[]>([]);
  const [schoolGapsCount, setSchoolGapsCount] = useState(0);
  const [smartSlots, setSmartSlots] = useState<SmartSlot[]>([]);
  const reviewOutcomesRef = useRef<ReviewOutcomeInput[]>([]);
  const qStartAtRef = useRef<number>(Date.now());
  const isSchool = isSchoolPortalHost();

  useEffect(() => {
    if (!isSchool) return undefined;
    let active = true;
    Promise.all([
      fetch("/api/school/pupil/gaps", { credentials: "same-origin", cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
      fetch("/api/school/pupil/smart-session?count=10", { credentials: "same-origin", cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null),
    ]).then(([gapsData, smartData]: [
      { focusSkillIds?: string[]; developingSkillIds?: string[] } | null,
      { slots?: SmartSlot[]; summary?: { dueReviewCount?: number; weakSkillCount?: number } } | null
    ]) => {
      if (!active) return;
      if (gapsData) {
        const allIds = [...(gapsData.focusSkillIds ?? []), ...(gapsData.developingSkillIds ?? [])];
        setSchoolGapsCount(
          allIds.length + (smartData?.summary?.dueReviewCount ?? 0)
        );
        const mapped = Array.from(
          new Set(allIds.map(skillIdToBlastKey).filter((k): k is string => Boolean(k)))
        );
        setSchoolGapKeys(mapped);
      }
      if (smartData?.slots && Array.isArray(smartData.slots)) {
        setSmartSlots(smartData.slots);
      }
    });
    return () => {
      active = false;
    };
  }, [isSchool]);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const phonicsAudioRef = useRef<HTMLAudioElement | null>(null);
  const weakSkills = getWeakLocalSkills(year, 3);

  useEffect(() => {
    if (fixedYear !== undefined) return;
    try {
      window.localStorage.setItem(YEAR_KEY, String(year));
    } catch {
      // Ignore storage errors.
    }
  }, [fixedYear, year]);

  useEffect(() => {
    if (phase !== "active") return undefined;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const cur = items[index];
  const isLast = index + 1 >= items.length;
  const isDaily = mode === "daily";
  const isSilent = mode === "test" || isDaily;
  const isExamActive = phase === "active" && mode === "test";
  const todayShort = formatShortDate(getTodayDateKey());
  const activeShort = formatShortDate(activeDateKey);
  const yearMeta = BLAST_YEAR_META[year];
  const cardFeedbackCls = checked ? (checked.correct ? " card--answer-correct" : " card--answer-wrong") : "";

  useEffect(() => {
    document.body.classList.toggle("exam-body", isExamActive);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [isExamActive]);

  // Keyboard entry for numeric Blast questions (quick_maths number & times_table).
  useEffect(() => {
    const isNumBlast =
      phase === "active" &&
      (cur?.kind === "times_table" || (cur?.kind === "quick_maths" && cur.q.inputType === "number"));
    if (!isNumBlast || !cur) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9" && checked === null) {
        e.preventDefault();
        setNumVal((p) => (p.length < 4 ? p + e.key : p));
      } else if (e.key === "Backspace" && checked === null) {
        e.preventDefault();
        setNumVal((p) => p.slice(0, -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (checked) {
          advanceAfterFeedback();
        } else {
          const ans = numVal.trim();
          if (!ans) return;
          const label = cur.kind === "times_table" ? `${cur.left} × ${cur.right} =` : cur.q.prompt;
          const expected = cur.kind === "times_table" ? String(cur.answer) : cur.q.answer;
          recordAndMaybeAdvance({
            label,
            user: ans,
            expected,
            ok: ans === expected,
          });
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Allow Enter to advance after checking a spelling question.
  useEffect(() => {
    if (phase !== "active" || cur?.kind !== "spelling" || checked === null) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        advanceAfterFeedback();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Auto-play voice audio when arriving at a spelling question or when Read Aloud is ON.
  useEffect(() => {
    stopSpeaking();
    stopQuestionSpeech();
    if (phase === "active" && cur) {
      if (cur.kind === "spelling") {
        speakWord(cur.entry.id, false);
      } else if (a11y.readAloud) {
        const prompt =
          cur.kind === "times_table"
            ? `${cur.left} times ${cur.right}`
            : cur.kind === "quick_maths"
              ? cur.q.prompt
              : cur.kind === "y6_maths"
                ? cur.q.prompt
                : cur.kind === "y6_gps"
                  ? cur.q.prompt
                  : "";
        if (prompt) speakQuestionText(prompt, index + 1, a11y.readSpeed);
      }
    }
    return () => {
      stopSpeaking();
      stopQuestionSpeech();
    };
  }, [cur, phase, index, a11y.readAloud, a11y.readSpeed]);

  const start = () => {
    const dateKey = getTodayDateKey();
    setActiveDateKey(dateKey);
    const combinedGapKeys =
      schoolGapKeys.length > 0
        ? Array.from(new Set([...schoolGapKeys, ...weakSkills.map((w) => w.key)]))
        : weakSkills.map((w) => w.key);
    const hasAdaptiveTargets = combinedGapKeys.length > 0;
    const nextItems: SmartBlastItem[] =
      mode === "daily"
        ? buildDailyChallenge(year, dateKey)
        : mode === "practice" && focusGaps && isSchool && smartSlots.length > 0
          ? buildSmartBlast(year, smartSlots, 10)
          : mode === "practice" && focusGaps && hasAdaptiveTargets
            ? buildAdaptiveBlast(year, combinedGapKeys)
            : buildDailyBlast(year);
    reviewOutcomesRef.current = [];
    qStartAtRef.current = Date.now();
    setItems(nextItems);
    setIndex(0);
    setElapsedSec(0);
    setFinishedAt("");
    setScoreCopied(false);
    setNumVal("");
    setMathsChoices([]);
    setGpsDraft({});
    setSpellVal("");
    setChecked(null);
    setScores([]);
    setPhase("active");
  };

  const resetInputs = () => {
    setNumVal("");
    setMathsChoices([]);
    setGpsDraft({});
    setSpellVal("");
    setChecked(null);
  };

  const finishBlast = (nextScores: ScoreRow[]) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    setFinishedAt(`${hh}:${mm}`);
    setScores(nextScores);
    setPhase("results");
    const total = nextScores.length;
    if (total > 0) {
      const correct = nextScores.filter((s) => s.ok).length;
      const isSchoolGapRound =
        isSchool &&
        mode === "practice" &&
        focusGaps &&
        (smartSlots.length > 0 || schoolGapsCount > 0 || schoolGapKeys.length > 0);
      const avgMs = total > 0 && elapsedSec > 0 ? Math.round((elapsedSec * 1000) / total) : undefined;
      recordSkillBatch({
        subject: "blast",
        yearGroup: year,
        skillId: `blast.y${year}.${mode}`,
        mode: mode === "test" ? "test" : isSchoolGapRound ? "gaps" : "blast",
        correct,
        total,
        avgMs,
        reviewOutcomes: reviewOutcomesRef.current,
      });
    }
  };

  const recordAndMaybeAdvance = (row: ScoreRow) => {
    const qElapsedMs = Date.now() - qStartAtRef.current;
    qStartAtRef.current = Date.now();
    if (cur) {
      const outcome = extractReviewOutcome(cur, year, row.ok, qElapsedMs);
      if (outcome) reviewOutcomesRef.current.push(outcome);
      if (cur.kind === "times_table") {
        recordLocalMastery(year, `table_${cur.left}`, `${cur.left}× table`, row.ok);
      } else if (cur.kind === "quick_maths") {
        recordLocalMastery(year, cur.q.topic, cur.q.topic.replace(/_/g, " "), row.ok);
      } else if (cur.kind === "phonics") {
        recordLocalMastery(year, "phonics", "Phonics", row.ok);
      } else if (cur.kind === "spelling") {
        recordLocalMastery(year, "spelling", "Spelling", row.ok);
      }
    }
    const nextScores = [...scores, row];
    if (isSilent) {
      resetInputs();
      if (isLast) finishBlast(nextScores);
      else {
        setScores(nextScores);
        setIndex((i) => i + 1);
      }
      return;
    }
    setScores(nextScores);
    setChecked({
      correct: row.ok,
      marksAwarded: row.ok ? 1 : 0,
      mistakeHint: row.hint,
    });
  };

  const advanceAfterFeedback = () => {
    resetInputs();
    if (isLast) finishBlast(scores);
    else setIndex((i) => i + 1);
  };

  const handleShare = async () => {
    const isYearRoute =
      typeof window !== "undefined" && /^\/blast\/(reception|year-[1-6])\/?/.test(window.location.pathname);
    const ok = await copyShareUrl(isYearRoute && fixedYear !== undefined ? { mode } : { year, mode });
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShareScore = async (okCount: number) => {
    const grid = scores.map((s) => (s.ok ? "🟩" : "🟥")).join("");
    const slug = year === 0 ? "reception" : `year-${year}`;
    const text = [
      `5-Min Blast • ${yearMeta.label} • ${activeShort}`,
      `${grid} ${okCount}/${scores.length} (${formatDuration(elapsedSec)})`,
      `https://learn.splive.uk/blast/${slug}/?mode=daily`,
    ].join("\n");
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        window.prompt("Copy your score:", text);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setScoreCopied(true);
      window.setTimeout(() => setScoreCopied(false), 2200);
    }
  };

  const playPhonicsWord = (url?: string) => {
    if (!url) return;
    const a = phonicsAudioRef.current ?? new Audio();
    phonicsAudioRef.current = a;
    a.src = resolveVoiceAudioUrl(url);
    a.play().catch(() => {});
  };

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}
      {phase === "active" && cur?.slotReason && (
        <div
          className="smart-reason-pill"
          style={{
            marginBottom: 8,
            padding: "4px 12px",
            borderRadius: 999,
            background: REASON_BADGE[cur.slotReason].bg,
            color: REASON_BADGE[cur.slotReason].fg,
            fontSize: "0.76rem",
            fontWeight: 800,
          }}
        >
          {REASON_BADGE[cur.slotReason].label}
        </div>
      )}

      {phase === "start" && (
          <section
            className="card card--rainbow card--start start-screen blast-start-card"
            aria-label={fixedYear !== undefined ? `${yearMeta.label} Blast` : "5-Min Blast"}
          >
            <PageHeader
              left={
                embedded && onExit ? (
                  <button type="button" className="back-link back-link--btn" onClick={onExit}>
                    ← {yearMeta.label}
                  </button>
                ) : fixedYear !== undefined ? (
                  !isInstalled ? <a className="back-link" href="/blast/">← All Years</a> : undefined
                ) : (
                  <a className="back-link" href="/">← Home</a>
                )
              }
              allowReadAloud
              onPrefsChange={setA11y}
            />

            <div className="blast-start-body">
              <div className="blast-hero">
                <h1 className="title">{fixedYear !== undefined ? `${yearMeta.label} Blast` : "5-Min Blast"}</h1>
                <p className="subtitle">
                  {mode === "daily"
                    ? `${todayShort} daily mix • ${yearMeta.summary}`
                    : mode === "test"
                      ? `Score at the end • ${yearMeta.summary}`
                      : `Instant feedback • ${yearMeta.summary}`}
                </p>
              </div>

              {fixedYear === undefined && (
                <div className="daily-year-grid" role="radiogroup" aria-label="Choose year group">
                  {BLAST_YEARS.map((y) => {
                    const active = year === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`chip daily-year-btn${active ? " chip--active" : ""}`}
                        style={
                          active
                            ? {
                                backgroundColor: BLAST_YEAR_META[y].accent,
                                borderColor: BLAST_YEAR_META[y].accent,
                                color: "#FFFFFF",
                              }
                            : undefined
                        }
                        onClick={() => setYear(y)}
                      >
                        {BLAST_YEAR_META[y].label}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="blast-controls-col">
                <div className="mode-toggle mode-toggle--three" role="tablist" aria-label="Choose mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "daily"}
                    className={`mode-btn${mode === "daily" ? " mode-btn--daily-active" : ""}`}
                    style={mode === "daily" ? { background: yearMeta.accent, color: "#FFFFFF" } : undefined}
                    onClick={() => setMode("daily")}
                  >
                    Today&apos;s
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "test"}
                    className={`mode-btn${mode === "test" ? " mode-btn--active" : ""}`}
                    style={mode === "test" ? { background: yearMeta.accent, color: "#FFFFFF" } : undefined}
                    onClick={() => setMode("test")}
                  >
                    5-Min Test
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "practice"}
                    className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
                    style={mode === "practice" ? { background: yearMeta.accent, color: "#FFFFFF" } : undefined}
                    onClick={() => setMode("practice")}
                  >
                    Practice
                  </button>
                </div>

                <button
                  type="button"
                  className="btn-primary blast-start-btn"
                  style={{
                    background: yearMeta.accent,
                    boxShadow: TONAL_BTN_SHADOW,
                  }}
                  onClick={start}
                >
                  {isDaily
                    ? `Start Today's ${yearMeta.label}`
                    : `Start ${yearMeta.label} ${mode === "test" ? "Test" : "Practice"}`}
                </button>

                <StartActionBar
                  onShare={() => void handleShare()}
                  copied={copied}
                  tvHref="/tv/?join=1&app=blast"
                  onSheet={() => setShowSheet(true)}
                  canPromptInstall={!embedded && !isInstalled && !hideInstall && canPromptInstall}
                  showIosInstallHint={!embedded && !isInstalled && !hideInstall && showIosInstallHint}
                  onInstall={() => void promptInstall()}
                />

                <div className="sub-actions-row sub-actions-slot--compact">
                  {mode === "practice" && (weakSkills.length > 0 || schoolGapsCount > 0 || smartSlots.length > 0) && (
                    <>
                      <button
                        type="button"
                        className={`sub-chip${focusGaps ? " chip--purple" : ""}`}
                        onClick={() => setFocusGaps((v) => !v)}
                        title={
                          schoolGapsCount > 0 || smartSlots.length > 0
                            ? "70/30 Smart Practice tailored to your heatmap — earns Coins + Free Water"
                            : `Targets: ${weakSkills.map((w) => w.label).join(", ")}`
                        }
                      >
                        {schoolGapsCount > 0 || smartSlots.length > 0
                          ? `🧠 My Smart Practice +💧`
                          : `🎯 Focus Gaps (${weakSkills.length})`}
                      </button>
                      <button
                        type="button"
                        className="sub-chip"
                        onClick={() => {
                          clearLocalMastery(year);
                          setFocusGaps(false);
                        }}
                        title="Clear local gap history on this device"
                      >
                        Reset Gaps
                      </button>
                    </>
                  )}
                </div>

                {showSheet && (
                  <WorksheetModal kind="blast" year={year} onClose={() => setShowSheet(false)} />
                )}
              </div>
            </div>
          </section>
      )}

      {phase === "active" && cur?.kind === "y6_maths" && (
        <Y6QuestionCard
          question={cur.q}
          index={index}
          total={items.length}
          isTest={false}
          examStyle={isExamActive}
          elapsedSec={elapsedSec}
          value={numVal}
          selectedChoices={mathsChoices}
          answeredSet={new Set()}
          flaggedSet={new Set()}
          checkedResult={checked}
          onChangeValue={setNumVal}
          onToggleChoice={(c, multi) =>
            setMathsChoices((prev) =>
              multi ? (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]) : [c]
            )
          }
          onToggleFlag={() => {}}
          onJump={() => {}}
          onCheckPractice={() => {
            const res = checkY6Answer(cur.q, numVal, mathsChoices);
            const hint = res.correct ? undefined : diagnoseY6Mistake(cur.q, numVal, mathsChoices) ?? undefined;
            recordAndMaybeAdvance({
              label: cur.q.prompt,
              user: numVal || mathsChoices.join(", ") || "(blank)",
              expected: cur.q.acceptedAnswers[0],
              ok: res.correct,
              hint,
            });
          }}
          onNext={advanceAfterFeedback}
          onPrev={() => {}}
          onFinishTest={advanceAfterFeedback}
          onBack={() => setPhase("start")}
        />
      )}

      {phase === "active" && cur?.kind === "y6_gps" && (
        <GpsQuestionCard
          question={cur.q}
          index={index}
          total={items.length}
          isTest={false}
          examStyle={isExamActive}
          elapsedSec={elapsedSec}
          draft={gpsDraft}
          answeredSet={new Set()}
          flaggedSet={new Set()}
          checkedResult={checked}
          onChangeDraft={setGpsDraft}
          onToggleFlag={() => {}}
          onJump={() => {}}
          onCheckPractice={() => {
            const res = checkGpsAnswer(cur.q, gpsDraft);
            const hint = res.correct ? undefined : diagnoseGpsMistake(cur.q, gpsDraft) ?? undefined;
            recordAndMaybeAdvance({
              label: cur.q.prompt,
              user: res.correct ? "✓" : formatGpsUserAnswer(cur.q, gpsDraft),
              expected: cur.q.explanation,
              ok: res.correct,
              hint,
            });
          }}
          onNext={advanceAfterFeedback}
          onPrev={() => {}}
          onFinishTest={advanceAfterFeedback}
          onBack={() => setPhase("start")}
        />
      )}

      {phase === "active" && cur?.kind === "phonics" && (
        <section className={`card ${isExamActive ? "card--exam" : "card--rainbow"} phonics-card`} aria-label={`Question ${index + 1} of ${items.length}`}>
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
            <span className="q-label">Q{index + 1}/{items.length}</span>
            <div className="top-right">
              <span className="exam-timer">{formatClock(elapsedSec)}</span>
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>
          </div>

          <div className="phonics-stage">
            <div className="phonics-kind-pill">
              <span className={`badge${cur.word.isAlien ? " badge--orange" : " badge--teal"}`}>
                {cur.word.phase
                  ? `Phase ${cur.word.phase} Word`
                  : cur.word.isAlien
                    ? "👾 Alien Word"
                    : "✓ Real Word"}
              </span>
            </div>
            {cur.word.isAlien && <AlienSvg variant={cur.word.alienVariant ?? 0} />}
            <div className="phonics-big-word">{cur.word.word}</div>
            {cur.word.audioUrl && (
              <button type="button" className="sub-chip" onClick={() => playPhonicsWord(cur.word.audioUrl)}>
                {cur.word.phase ? "🔊 Hear word" : "🔊 Hear real word"}
              </button>
            )}
          </div>

          <div className="phonics-score-row">
            <button
              type="button"
              className="btn-secondary phonics-btn-bad"
              onClick={() => {
                const nextScores = [
                  ...scores,
                  { label: `Phonics: ${cur.word.word}`, user: "Tricky", expected: cur.word.word, ok: false },
                ];
                resetInputs();
                if (isLast) finishBlast(nextScores);
                else {
                  setScores(nextScores);
                  setIndex((i) => i + 1);
                }
              }}
            >
              ✗ Tricky
            </button>
            <button
              type="button"
              className="btn-primary btn-primary--mint"
              style={{ maxWidth: "none" }}
              onClick={() => {
                const nextScores = [
                  ...scores,
                  { label: `Phonics: ${cur.word.word}`, user: "Got it", expected: cur.word.word, ok: true },
                ];
                resetInputs();
                if (isLast) finishBlast(nextScores);
                else {
                  setScores(nextScores);
                  setIndex((i) => i + 1);
                }
              }}
            >
              ✓ Got it!
            </button>
          </div>
        </section>
      )}

      {phase === "active" && cur?.kind === "spelling" && (() => {
        const parts = cur.entry.sentence.split("_____");
        return (
          <section className={`card ${isExamActive ? "card--exam" : "card--rainbow"} y6-q-card${cardFeedbackCls}`} aria-label={`Question ${index + 1} of ${items.length}`}>
            <div className="top-bar">
              <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
              <span className="q-label">Q{index + 1}/{items.length}</span>
              <div className="top-right">
                <span className="exam-timer">{formatClock(elapsedSec)}</span>
                <A11yBar allowReadAloud onPrefsChange={setA11y} />
              </div>
            </div>

            <div className="gps-q-body">
              <div className="gps-context-box gps-spelling-sentence">
                {parts[0]}
                <span className="blank-line blank-line--test">&nbsp;</span>
                {parts[1]}
              </div>

              <div className="audio-row">
                <button
                  type="button"
                  className="sub-chip"
                  onClick={() => speakWord(cur.entry.id, false)}
                >
                  🔊 Say word
                </button>
                <button
                  type="button"
                  className="sub-chip"
                  onClick={() => speakSentence(cur.entry.id)}
                >
                  🗣️ Hear sentence
                </button>
              </div>

              <form
                className="typing-form"
                style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  if (checked) {
                    advanceAfterFeedback();
                    return;
                  }
                  const typed = spellVal.trim();
                  const ok = typed.toLowerCase() === cur.entry.word.toLowerCase();
                  recordAndMaybeAdvance({
                    label: `Spell: ${cur.entry.word}`,
                    user: typed || "(blank)",
                    expected: cur.entry.word,
                    ok,
                  });
                }}
              >
                <SpellingAnswerBox
                  value={spellVal}
                  placeholder="Tap or type the missing word…"
                  ariaLabel="Type the missing word"
                  examLook={isExamActive}
                  active={checked === null}
                />

                {checked && (
                  <div className={`feedback ${checked.correct ? "feedback--correct" : "feedback--wrong"}`} role="status">
                    <div className="feedback-head">
                      <span className={`feedback-badge${checked.correct ? "" : " feedback-badge--wrong"}`}>
                        {checked.correct ? "Correct!" : `Spelling: ${cur.entry.word}`}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary btn-primary--amber"
                  style={{ maxWidth: "none" }}
                >
                  {checked ? (isLast ? "See Results →" : "Next →") : isSilent ? (isLast ? "Finish Test" : "Next →") : "Check Answer"}
                </button>

                {checked === null && (
                  <SpellingKeyboard
                    value={spellVal}
                    onChange={setSpellVal}
                    onSubmit={() => {
                      const typed = spellVal.trim();
                      const ok = typed.toLowerCase() === cur.entry.word.toLowerCase();
                      recordAndMaybeAdvance({
                        label: `Spell: ${cur.entry.word}`,
                        user: typed || "(blank)",
                        expected: cur.entry.word,
                        ok,
                      });
                    }}
                    maxLength={Math.max(20, cur.entry.word.length + 6)}
                    extraKeys={extractExtraSpellingKeys(cur.entry.word)}
                    defaultLayout={year <= 1 ? "abc" : "qwerty"}
                    examLook={isExamActive}
                    canSubmit={spellVal.trim().length > 0 || isSilent}
                  />
                )}
              </form>
            </div>
          </section>
        );
      })()}

      {phase === "active" && (cur?.kind === "times_table" || cur?.kind === "quick_maths") && (() => {
        const promptText = cur.kind === "times_table" ? `${cur.left} × ${cur.right} =` : cur.q.prompt;
        const expected = cur.kind === "times_table" ? String(cur.answer) : cur.q.answer;
        const hasVisual = cur.kind === "quick_maths" && hasQuickMathsVisual(cur.q);
        return (
          <section className={`card ${isExamActive ? "card--exam" : "card--rainbow"} y6-q-card${cardFeedbackCls}`} aria-label={`Question ${index + 1} of ${items.length}`}>
            <div className="top-bar">
              <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
              <span className="q-label">Q{index + 1}/{items.length}</span>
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
                {a11y.readAloud && (
                  <button
                    type="button"
                    className="sub-chip"
                    aria-label="Read question aloud"
                    onClick={() => speakQuestionText(promptText, index + 1)}
                  >
                    🔊
                  </button>
                )}
                <span className="exam-timer">{formatClock(elapsedSec)}</span>
                <A11yBar allowReadAloud onPrefsChange={setA11y} />
              </div>
            </div>

            <div className="y6-q-body">
              <div className="y6-q-left">
                <div className="y6-question-panel">
                  <div className={`y6-panel-prompt${hasVisual ? "" : " y6-panel-prompt--equation"}`}>
                    <EquationPrompt
                      prompt={promptText}
                      answer={numVal}
                      correctAnswer={expected}
                      state={checked ? (checked.correct ? "ok" : "bad") : "idle"}
                      showSlot={cur.kind === "times_table" || cur.q.inputType === "number"}
                    />
                  </div>
                  {cur.kind === "quick_maths" && hasQuickMathsVisual(cur.q) && (
                    <div className="y6-panel-visual">
                      <QuickMathsVisual q={cur.q} />
                    </div>
                  )}
                </div>
                {year >= 3 && showPad && featureFlags.scratchpad && (
                  <Scratchpad resetKey={`blast-${index}`} examLook={isExamActive} />
                )}
              </div>

              <div className="y6-q-right">
                <div className="y6-answer-panel">
                  {cur.kind === "quick_maths" && cur.q.inputType === "choice" ? (
                    <div className="y6-choices y6-choices--grid">
                      {cur.q.choices?.map((c) => {
                        const isPicked = numVal === c;
                        const isActive = checked === null && isPicked;
                        const showOk = checked !== null && c === expected;
                        const showBad = checked !== null && isPicked && c !== expected;
                        return (
                          <button
                            key={c}
                            type="button"
                            disabled={checked !== null}
                            className={`y6-choice-btn y6-choice-btn--center${isActive ? " y6-choice-btn--active" : ""}${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                            onClick={() => {
                              if (checked === null) setNumVal(c);
                            }}
                            onDoubleClick={() => {
                              if (checked !== null) return;
                              setNumVal(c);
                              recordAndMaybeAdvance({
                                label: promptText,
                                user: c,
                                expected,
                                ok: c === expected,
                              });
                            }}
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
                            onClick={() => setNumVal((p) => (p.length < 4 ? p + d : p))}
                          >
                            {d}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="key-btn key-btn--back y6-key"
                          onClick={() => setNumVal((p) => p.slice(0, -1))}
                        >
                          ⌫
                        </button>
                        <button
                          type="button"
                          className="key-btn y6-key"
                          onClick={() => setNumVal((p) => (p.length < 4 ? p + "0" : p))}
                        >
                          0
                        </button>
                        <button
                          type="button"
                          className="key-btn key-btn--enter y6-key"
                          disabled={!numVal.trim()}
                          onClick={() => {
                            const ans = numVal.trim();
                            if (!ans) return;
                            recordAndMaybeAdvance({
                              label: promptText,
                              user: ans,
                              expected,
                              ok: ans === expected,
                            });
                          }}
                        >
                          ✓
                        </button>
                      </div>
                    )
                  )}
                  <div
                    className={
                      cur.kind === "quick_maths" && cur.q.inputType === "choice"
                        ? "y6-feedback-slot y6-feedback-slot--choice"
                        : "y6-feedback-slot y6-feedback-slot--keypad"
                    }
                  >
                    {checked && (
                      <div className={`feedback ${checked.correct ? "feedback--correct" : "feedback--wrong"}`} role="status">
                        <div className="feedback-head">
                          <span className={`feedback-badge${checked.correct ? "" : " feedback-badge--wrong"}`}>
                            {checked.correct ? "Correct!" : `Answer: ${expected}`}
                          </span>
                        </div>
                        {!isSilent && featureFlags.workedExamples && (() => {
                          const spec = buildWorkedExample(
                            promptText,
                            expected,
                            checked.mistakeHint,
                            cur.kind === "quick_maths" ? cur.q : undefined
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
                    {checked ? (
                      <div className="y6-q-actions">
                        <button
                          type="button"
                          className={`btn-primary ${checked.correct ? "btn-primary--mint" : "btn-primary--amber"}`}
                          onClick={advanceAfterFeedback}
                        >
                          {isLast ? "See Results →" : "Next →"}
                        </button>
                      </div>
                    ) : cur.kind === "quick_maths" && cur.q.inputType === "choice" ? (
                      <div className="y6-q-actions">
                        <button
                          type="button"
                          className="btn-primary btn-primary--amber btn-primary--confirm"
                          disabled={!numVal}
                          onClick={() => {
                            if (!numVal) return;
                            recordAndMaybeAdvance({
                              label: promptText,
                              user: numVal,
                              expected,
                              ok: numVal === expected,
                            });
                          }}
                        >
                          {isSilent ? (isLast ? "Finish Test" : "Next →") : "Check Answer"}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </section>
        );
      })()}

      {phase === "results" && (() => {
        const okCount = scores.filter((s) => s.ok).length;
        const pct = scores.length > 0 ? Math.round((okCount / scores.length) * 100) : 0;
        const headerTitle = `${yearMeta.label} • ${isDaily ? `Today's (${activeShort})` : getModeLabel(mode)}`;
        const primaryLabel = exitLabel
          ? `Back to ${exitLabel}`
          : fixedYear !== undefined
            ? `Back to ${yearMeta.label}`
            : "Back to Start";
        return (
          <QuizResultsView
            ariaLabel="5-Min Blast Results"
            headerTitle={headerTitle}
            score={okCount}
            total={scores.length}
            accent={yearMeta.accent}
            metaLine={`${pct}% · ${formatDuration(elapsedSec)} · ${finishedAt}`}
            items={scores.map((s, i) => ({
              id: i,
              label: `Q${i + 1}`,
              prompt: <MathDisplay text={s.label.replace(/\s*=\s*$/, "")} />,
              ok: s.ok,
              answer: <MathDisplay text={s.expected} />,
              userAnswer: <MathDisplay text={s.user} />,
              expectedAnswer: <MathDisplay text={s.expected} />,
              hint: s.hint ? <MathDisplay text={s.hint} /> : undefined,
            }))}
            primaryLabel={primaryLabel}
            onPrimary={() => (embedded && onExit ? onExit() : setPhase("start"))}
            onRetry={start}
            retryLabel={isDaily ? "Retry" : "Again"}
            onShare={isDaily ? () => void handleShareScore(okCount) : undefined}
            shareCopied={isDaily ? scoreCopied : undefined}
            certificate={{
              title: `${yearMeta.label} • 5-Min Blast`,
              scoreText: `${okCount} / ${scores.length}`,
              subtitle: `Finished at ${finishedAt} • Took ${formatDuration(elapsedSec)}`,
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
