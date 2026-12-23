import { useCallback, useEffect, useRef, useState } from "react";
import { HeatmapView } from "./components/HeatmapView";
import { PauseCard } from "./components/PauseCard";
import { QuestionCard } from "./components/QuestionCard";
import { ResultsScreen } from "./components/ResultsScreen";
import { StartScreen } from "./components/StartScreen";
import { TablePickerView } from "./components/TablePickerView";
import { WarmupDoneCard } from "./components/WarmupDoneCard";
import {
  clearHeatmap,
  getTrickyPairs,
  loadHeatmap,
  recordResultsToHeatmap,
  saveHeatmap,
  type HeatmapStore,
} from "./lib/heatmap";
import {
  MTC_MAX_DIGITS,
  MTC_PAUSE_MS,
  MTC_QUESTION_COUNT,
  MTC_TIME_LIMIT_MS,
  cryptoRandom,
  evaluateResult,
  generateOfficialMtcQuestions,
  generateSelectedTablesQuestions,
  generateTrickyQuestions,
  generateWarmupQuestions,
  type MtcMode,
  type MtcQuestion,
  type QuestionResult,
} from "./lib/mtc";
import { isSchoolPortalHost, recordSkillBatch } from "../shared/schoolSession";
import { usePwa } from "../shared/usePwa";

type Phase =
  | "idle"
  | "heatmap"
  | "picker"
  | "warmup_active"
  | "warmup_between"
  | "warmup_done"
  | "active"
  | "between"
  | "finished";

const PREFS_KEY = "learn_mtc_prefs_v1";

function loadHideKeypad(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { hideKeypad?: unknown };
    return parsed.hideKeypad === true;
  } catch {
    return false;
  }
}

function saveHideKeypad(hideKeypad: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ hideKeypad }));
  } catch {
    // Ignore storage errors cleanly.
  }
}

interface TimesTablesAppProps {
  embedded?: boolean;
  onExit?: () => void;
}

export function TimesTablesApp({ embedded = false, onExit }: TimesTablesAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [mode, setMode] = useState<MtcMode>("practice");
  const [hideKeypad, setHideKeypad] = useState<boolean>(() => loadHideKeypad());
  const [selectedTables, setSelectedTables] = useState<number[]>(() => {
    const raw = new URLSearchParams(window.location.search).get("tables");
    if (!raw) return [];
    return Array.from(
      new Set(
        raw
          .split(",")
          .map((s) => Number(s.trim()))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12)
      )
    ).sort((a, b) => a - b);
  });
  const [untimed, setUntimed] = useState(() => {
    return new URLSearchParams(window.location.search).get("untimed") === "1";
  });

  useEffect(() => {
    if (!isSchoolPortalHost()) return undefined;
    if (new URLSearchParams(window.location.search).has("untimed")) return undefined;
    let active = true;
    fetch("/api/school/pupil/me", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { prefs?: { calmMode?: boolean } } | null) => {
        if (active && data?.prefs?.calmMode) {
          setUntimed(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const [heatmap, setHeatmap] = useState<HeatmapStore>(() => loadHeatmap());
  const [phase, setPhase] = useState<Phase>("idle");
  const [questions, setQuestions] = useState<MtcQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState("");
  const [remainingMs, setRemainingMs] = useState(MTC_TIME_LIMIT_MS);
  const [results, setResults] = useState<QuestionResult[]>([]);

  const phaseRef = useRef<Phase>("idle");
  const modeRef = useRef<MtcMode>("practice");
  const selectedTablesRef = useRef<number[]>([]);
  const untimedRef = useRef(false);
  const sessionUntimedRef = useRef(false);
  const heatmapRef = useRef<HeatmapStore>(heatmap);
  const questionsRef = useRef<MtcQuestion[]>([]);
  const indexRef = useRef(0);
  const inputRef = useRef("");
  const deadlineRef = useRef(0);
  const questionStartRef = useRef(0);
  const submittedIndexRef = useRef(-1);
  const resultsRef = useRef<QuestionResult[]>([]);
  const pendingPracticeRef = useRef<{ questions: MtcQuestion[]; untimed: boolean } | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    selectedTablesRef.current = selectedTables;
  }, [selectedTables]);

  useEffect(() => {
    untimedRef.current = untimed;
  }, [untimed]);

  useEffect(() => {
    heatmapRef.current = heatmap;
    saveHeatmap(heatmap);
  }, [heatmap]);

  useEffect(() => {
    saveHideKeypad(hideKeypad);
  }, [hideKeypad]);

  // Apply calm neutral exam page background during Official Test mode screens.
  useEffect(() => {
    const examActive =
      mode === "test" &&
      (phase === "warmup_active" ||
        phase === "warmup_between" ||
        phase === "warmup_done" ||
        phase === "active" ||
        phase === "between");
    document.body.classList.toggle("exam-body", examActive);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [mode, phase]);

  const stopTimer = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const beginQuestion = useCallback((idx: number, isWarmup: boolean) => {
    const now = performance.now();
    const nextPhase: Phase = isWarmup ? "warmup_active" : "active";
    indexRef.current = idx;
    inputRef.current = "";
    submittedIndexRef.current = -1;
    questionStartRef.current = now;
    deadlineRef.current = now + MTC_TIME_LIMIT_MS;
    phaseRef.current = nextPhase;

    setCurrentIndex(idx);
    setInput("");
    setRemainingMs(MTC_TIME_LIMIT_MS);
    setPhase(nextPhase);
  }, []);

  const submitCurrent = useCallback(
    (timedOut: boolean) => {
      const currentPhase = phaseRef.current;
      if (currentPhase !== "active" && currentPhase !== "warmup_active") return;
      const isWarmup = currentPhase === "warmup_active";
      const idx = indexRef.current;
      if (submittedIndexRef.current === idx) return;

      const question = questionsRef.current[idx];
      if (!question) return;

      submittedIndexRef.current = idx;
      stopTimer();

      if (!isWarmup) {
        const elapsedMs = performance.now() - questionStartRef.current;
        const result = evaluateResult(
          question,
          inputRef.current,
          elapsedMs,
          timedOut,
          sessionUntimedRef.current
        );
        const nextResults = [...resultsRef.current, result];
        resultsRef.current = nextResults;
        setResults(nextResults);

        if (idx + 1 >= questionsRef.current.length) {
          setHeatmap((prev) => recordResultsToHeatmap(prev, nextResults));
          if (!isWarmup && nextResults.length > 0) {
            const byTable = new Map<
              number,
              {
                correct: number;
                total: number;
                msSum: number;
                facts: Array<{ a: number; b: number; correct: number; total: number; totalMs: number }>;
              }
            >();
            for (const r of nextResults) {
              const t = r.question.left;
              const b = r.question.right;
              const cur = byTable.get(t) ?? { correct: 0, total: 0, msSum: 0, facts: [] };
              cur.total += 1;
              if (r.correct) cur.correct += 1;
              cur.msSum += r.elapsedMs;
              cur.facts.push({
                a: t,
                b,
                correct: r.correct ? 1 : 0,
                total: 1,
                totalMs: Math.round(r.elapsedMs),
              });
              byTable.set(t, cur);
            }
            for (const [table, stats] of byTable.entries()) {
              recordSkillBatch({
                subject: "mtc",
                yearGroup: 4,
                skillId: `mtc.table.${table}`,
                mode: modeRef.current === "test" ? "test" : "practice",
                correct: stats.correct,
                total: stats.total,
                avgMs: Math.round(stats.msSum / stats.total),
                mtcFacts: stats.facts,
              });
            }
          }
        }
      }

      inputRef.current = "";
      setInput("");

      if (idx + 1 >= questionsRef.current.length) {
        const endPhase: Phase = isWarmup ? "warmup_done" : "finished";
        phaseRef.current = endPhase;
        setPhase(endPhase);
        return;
      }

      const nextIdx = idx + 1;
      if (!isWarmup && sessionUntimedRef.current) {
        beginQuestion(nextIdx, false);
        return;
      }

      const betweenPhase: Phase = isWarmup ? "warmup_between" : "between";
      indexRef.current = nextIdx;
      deadlineRef.current = performance.now() + MTC_PAUSE_MS;
      phaseRef.current = betweenPhase;

      setCurrentIndex(nextIdx);
      setRemainingMs(MTC_PAUSE_MS);
      setPhase(betweenPhase);
    },
    [beginQuestion, stopTimer]
  );

  const launchPracticeRound = useCallback(
    (fresh: MtcQuestion[], runUntimed: boolean) => {
      if (fresh.length === 0) return;
      stopTimer();
      setMode("practice");
      modeRef.current = "practice";
      sessionUntimedRef.current = runUntimed;
      pendingPracticeRef.current = null;
      resultsRef.current = [];
      setResults([]);
      questionsRef.current = fresh;
      setQuestions(fresh);

      if (runUntimed) {
        beginQuestion(0, false);
        return;
      }

      // Give children a calm 3-second "Get ready…" countdown before Question 1 starts.
      indexRef.current = 0;
      inputRef.current = "";
      submittedIndexRef.current = -1;
      deadlineRef.current = performance.now() + MTC_PAUSE_MS;
      phaseRef.current = "between";
      setCurrentIndex(0);
      setInput("");
      setRemainingMs(MTC_PAUSE_MS);
      setPhase("between");
    },
    [beginQuestion, stopTimer]
  );

  const startPracticeWithWarmup = useCallback(() => {
    stopTimer();
    setMode("practice");
    modeRef.current = "practice";
    const runUntimed = untimedRef.current;
    sessionUntimedRef.current = runUntimed;
    pendingPracticeRef.current = {
      questions: generateSelectedTablesQuestions(selectedTablesRef.current),
      untimed: runUntimed,
    };
    resultsRef.current = [];
    setResults([]);
    const warmup = generateWarmupQuestions(cryptoRandom, 1);
    questionsRef.current = warmup;
    setQuestions(warmup);
    beginQuestion(0, true);
  }, [beginQuestion, stopTimer]);

  const startSession = useCallback(() => {
    stopTimer();
    resultsRef.current = [];
    setResults([]);
    if (modeRef.current === "test") {
      sessionUntimedRef.current = false;
      pendingPracticeRef.current = null;
      const warmups = generateWarmupQuestions(cryptoRandom, 3);
      questionsRef.current = warmups;
      setQuestions(warmups);
      beginQuestion(0, true);
    } else {
      const fresh = generateSelectedTablesQuestions(selectedTablesRef.current);
      launchPracticeRound(fresh, untimedRef.current);
    }
  }, [beginQuestion, launchPracticeRound, stopTimer]);

  const startOfficialCheck = useCallback(() => {
    stopTimer();
    sessionUntimedRef.current = false;
    pendingPracticeRef.current = null;
    const official = generateOfficialMtcQuestions();
    resultsRef.current = [];
    questionsRef.current = official;
    setQuestions(official);
    setResults([]);
    beginQuestion(0, false);
  }, [beginQuestion, stopTimer]);

  const handleWarmupContinue = useCallback(() => {
    if (modeRef.current === "test") {
      startOfficialCheck();
      return;
    }
    const pending = pendingPracticeRef.current;
    if (pending) {
      launchPracticeRound(pending.questions, pending.untimed);
      return;
    }
    launchPracticeRound(
      generateSelectedTablesQuestions(selectedTablesRef.current),
      untimedRef.current
    );
  }, [launchPracticeRound, startOfficialCheck]);

  const handleDrillTable = useCallback(
    (table: number) => {
      setSelectedTables([table]);
      selectedTablesRef.current = [table];
      launchPracticeRound(generateSelectedTablesQuestions([table]), untimedRef.current);
    },
    [launchPracticeRound]
  );

  const serverTrickyRef = useRef<Array<{ a: number; b: number; status?: "missed" | "slow" }>>([]);

  useEffect(() => {
    if (!isSchoolPortalHost()) return undefined;
    let active = true;
    fetch("/api/school/pupil/smart-session?summaryOnly=1", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { recommendedMtcPairs?: Array<{ a: number; b: number; status: "missed" | "slow" }> } | null) => {
        if (active && Array.isArray(data?.recommendedMtcPairs)) {
          serverTrickyRef.current = data.recommendedMtcPairs;
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handlePracticeTricky = useCallback(() => {
    const localTricky = getTrickyPairs(heatmapRef.current);
    const merged = [...serverTrickyRef.current, ...localTricky];
    if (merged.length === 0) return;
    launchPracticeRound(generateTrickyQuestions(merged), untimedRef.current);
  }, [launchPracticeRound]);

  const handleClearHeatmap = useCallback(() => {
    clearHeatmap();
    setHeatmap({});
  }, []);

  const resetToIdle = useCallback(() => {
    stopTimer();
    phaseRef.current = "idle";
    pendingPracticeRef.current = null;
    questionsRef.current = [];
    resultsRef.current = [];
    indexRef.current = 0;
    inputRef.current = "";
    submittedIndexRef.current = -1;

    setQuestions([]);
    setResults([]);
    setCurrentIndex(0);
    setInput("");
    setRemainingMs(MTC_TIME_LIMIT_MS);
    setPhase("idle");
  }, [stopTimer]);

  const appendDigit = useCallback((digit: string) => {
    if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
    if (inputRef.current.length >= MTC_MAX_DIGITS) return;
    const next = inputRef.current + digit;
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleBackspace = useCallback(() => {
    if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
    if (inputRef.current.length === 0) return;
    const next = inputRef.current.slice(0, -1);
    inputRef.current = next;
    setInput(next);
  }, []);

  const handleManualSubmit = useCallback(() => {
    if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
    if (inputRef.current.length === 0) return;
    submitCurrent(false);
  }, [submitCurrent]);

  useEffect(() => {
    const isActiveUntimed =
      (phase === "active" || phase === "warmup_active") && sessionUntimedRef.current;
    if (
      isActiveUntimed ||
      (phase !== "active" &&
        phase !== "between" &&
        phase !== "warmup_active" &&
        phase !== "warmup_between")
    ) {
      return undefined;
    }

    const tick = () => {
      const left = deadlineRef.current - performance.now();
      if (left <= 0) {
        const cur = phaseRef.current;
        if (cur === "active" || cur === "warmup_active") {
          setRemainingMs(0);
          submitCurrent(true);
        } else if (cur === "between") {
          beginQuestion(indexRef.current, false);
        } else if (cur === "warmup_between") {
          beginQuestion(indexRef.current, true);
        }
        return;
      }
      setRemainingMs(left);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return stopTimer;
  }, [phase, currentIndex, beginQuestion, stopTimer, submitCurrent]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (phaseRef.current === "idle") {
        if (event.key === "Enter" || event.key === " ") {
          const tag = (event.target as HTMLElement | null)?.tagName;
          if (tag === "BUTTON" || tag === "INPUT" || tag === "A") return;
          event.preventDefault();
          startSession();
        }
        return;
      }

      if (phaseRef.current === "warmup_done") {
        if (event.key === "Enter") {
          const tag = (event.target as HTMLElement | null)?.tagName;
          if (tag === "BUTTON" || tag === "A") return;
          event.preventDefault();
          handleWarmupContinue();
        }
        return;
      }

      if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;

      if (event.key >= "0" && event.key <= "9") {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleBackspace();
      } else if (event.key === "Enter") {
        event.preventDefault();
        handleManualSubmit();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [appendDigit, handleBackspace, handleManualSubmit, handleWarmupContinue, startSession]);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length || MTC_QUESTION_COUNT;
  const isWarmup = phase === "warmup_active" || phase === "warmup_between";
  const examLook = mode === "test";
  const trickyCount = getTrickyPairs(heatmap).length;

  return (
    <main className={`app-shell${phase === "finished" ? " app-shell--top" : ""}`}>
      {!isOnline && (
        <div className="offline-pill" role="status" aria-live="polite">
          Offline mode • ready to play
        </div>
      )}

      {phase === "idle" && (
        <StartScreen
          mode={mode}
          hideKeypad={hideKeypad}
          selectedTables={selectedTables}
          untimed={untimed}
          trickyCount={trickyCount}
          isInstalled={isInstalled}
          embedded={embedded}
          onExit={onExit}
          canPromptInstall={canPromptInstall}
          showIosInstallHint={showIosInstallHint}
          onModeChange={setMode}
          onToggleHideKeypad={setHideKeypad}
          onToggleUntimed={setUntimed}
          onOpenPicker={() => setPhase("picker")}
          onOpenHeatmap={() => setPhase("heatmap")}
          onResetPracticeSetup={() => {
            setSelectedTables([]);
            setUntimed(false);
          }}
          onStart={startSession}
          onStartWithWarmup={startPracticeWithWarmup}
          onInstall={() => {
            void promptInstall();
          }}
        />
      )}

      {phase === "heatmap" && (
        <HeatmapView
          heatmap={heatmap}
          onBack={() => setPhase("idle")}
          onClear={handleClearHeatmap}
          onDrillTable={handleDrillTable}
          onPracticeTricky={handlePracticeTricky}
          onOpenPicker={() => setPhase("picker")}
        />
      )}

      {phase === "picker" && (
        <TablePickerView
          selectedTables={selectedTables}
          untimed={untimed}
          heatmap={heatmap}
          onChangeTables={setSelectedTables}
          onToggleUntimed={setUntimed}
          onStartPractice={() =>
            launchPracticeRound(generateSelectedTablesQuestions(selectedTables), untimed)
          }
          onPracticeTricky={handlePracticeTricky}
          onBack={() => setPhase("idle")}
        />
      )}

      {(phase === "active" || phase === "warmup_active") && currentQuestion && (
        <QuestionCard
          question={currentQuestion}
          questionNumber={currentIndex + 1}
          totalQuestions={totalQuestions}
          remainingMs={remainingMs}
          input={input}
          examLook={examLook}
          hideKeypad={examLook && hideKeypad}
          isWarmup={isWarmup}
          untimed={!examLook && sessionUntimedRef.current}
          onDigit={appendDigit}
          onBackspace={handleBackspace}
          onSubmit={handleManualSubmit}
        />
      )}

      {(phase === "between" || phase === "warmup_between") && (
        <PauseCard
          nextQuestionNumber={currentIndex + 1}
          totalQuestions={totalQuestions}
          remainingMs={remainingMs}
          examLook={examLook}
          isWarmup={isWarmup}
        />
      )}

      {phase === "warmup_done" && (
        <WarmupDoneCard
          mode={mode}
          questionCount={pendingPracticeRef.current?.questions.length ?? MTC_QUESTION_COUNT}
          untimed={pendingPracticeRef.current?.untimed ?? untimed}
          onStartRound={handleWarmupContinue}
          onCancel={resetToIdle}
        />
      )}

      {phase === "finished" && (
        <ResultsScreen
          mode={mode}
          results={results}
          trickyCount={trickyCount}
          onPracticeTricky={handlePracticeTricky}
          onOpenHeatmap={() => setPhase("heatmap")}
          onPlayAgain={resetToIdle}
        />
      )}
    </main>
  );
}
