import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import {
  getTrickyPairs,
  loadHeatmap,
  recordResultsToHeatmap,
  saveHeatmap,
  type HeatmapStore,
} from "../maths/lib/heatmap";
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
} from "../maths/lib/mtc";
import type { ClientToServerMsg } from "./protocol";

interface RemoteMathsControllerProps {
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type Phase =
  | "setup"
  | "warmup_active"
  | "warmup_between"
  | "warmup_done"
  | "active"
  | "between"
  | "finished";

const KEY_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
const HARD_TABLES = [6, 7, 8, 9, 12];

export function RemoteMathsController({ send, onExit }: RemoteMathsControllerProps) {
  const [mode, setMode] = useState<MtcMode>("practice");
  const [selectedTables, setSelectedTables] = useState<number[]>([]);
  const [untimed, setUntimed] = useState(false);
  const [heatmap, setHeatmap] = useState<HeatmapStore>(() => loadHeatmap());
  const [phase, setPhase] = useState<Phase>("setup");
  const [questions, setQuestions] = useState<MtcQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [input, setInput] = useState("");
  const [remainingMs, setRemainingMs] = useState(MTC_TIME_LIMIT_MS);
  const [results, setResults] = useState<QuestionResult[]>([]);

  const phaseRef = useRef<Phase>("setup");
  const modeRef = useRef<MtcMode>("practice");
  const sessionUntimedRef = useRef(false);
  const questionsRef = useRef<MtcQuestion[]>([]);
  const pendingRef = useRef<{ questions: MtcQuestion[]; untimed: boolean } | null>(null);
  const indexRef = useRef(0);
  const inputRef = useRef("");
  const deadlineRef = useRef(0);
  const questionStartRef = useRef(0);
  const submittedIndexRef = useRef(-1);
  const resultsRef = useRef<QuestionResult[]>([]);
  const timerRef = useRef<number | null>(null);
  const lastSecSentRef = useRef<number>(-1);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    saveHeatmap(heatmap);
  }, [heatmap]);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const sendScreen = useCallback(
    (p: Phase, idx: number, inp: string, remMs: number, qs: MtcQuestion[], res: QuestionResult[]) => {
      if (p === "setup") {
        send({ type: "state", state: { kind: "lobby" } });
        return;
      }
      if ((p === "active" || p === "warmup_active") && qs[idx]) {
        const q = qs[idx];
        const secondsLeft = Math.max(0, Math.ceil(remMs / 1000));
        const progressPct = Math.round(
          Math.max(0, Math.min(100, (remMs / MTC_TIME_LIMIT_MS) * 100))
        );
        send({
          type: "state",
          state: {
            kind: "maths_question",
            mode: modeRef.current,
            isWarmup: p === "warmup_active",
            untimed: !modeRef.current.startsWith("t") && sessionUntimedRef.current,
            left: q.left,
            right: q.right,
            questionNumber: idx + 1,
            totalQuestions: qs.length,
            secondsLeft,
            progressPct,
            input: inp,
          },
        });
        return;
      }
      if (p === "between" || p === "warmup_between") {
        send({
          type: "state",
          state: {
            kind: "maths_pause",
            mode: modeRef.current,
            isWarmup: p === "warmup_between",
            nextQuestionNumber: idx + 1,
            totalQuestions: qs.length,
            secondsLeft: Math.max(1, Math.ceil(remMs / 1000)),
          },
        });
        return;
      }
      if (p === "warmup_done") {
        send({
          type: "state",
          state: {
            kind: "maths_warmup_done",
            mode: modeRef.current,
            questionCount: pendingRef.current?.questions.length ?? MTC_QUESTION_COUNT,
            untimed: pendingRef.current?.untimed ?? false,
          },
        });
        return;
      }
      if (p === "finished") {
        send({
          type: "state",
          state: {
            kind: "maths_results",
            mode: modeRef.current,
            results: res.map((r) => ({
              left: r.question.left,
              right: r.question.right,
              answer: r.question.answer,
              userAnswer: r.userAnswer,
              correct: r.correct,
              timedOut: r.timedOut,
              elapsedMs: r.elapsedMs,
            })),
          },
        });
      }
    },
    [send]
  );

  const beginQuestion = useCallback(
    (idx: number, isWarmup: boolean) => {
      const now = performance.now();
      const nextPhase: Phase = isWarmup ? "warmup_active" : "active";
      indexRef.current = idx;
      inputRef.current = "";
      submittedIndexRef.current = -1;
      questionStartRef.current = now;
      deadlineRef.current = now + MTC_TIME_LIMIT_MS;
      phaseRef.current = nextPhase;
      lastSecSentRef.current = 6;

      setCurrentIndex(idx);
      setInput("");
      setRemainingMs(MTC_TIME_LIMIT_MS);
      setPhase(nextPhase);
      sendScreen(nextPhase, idx, "", MTC_TIME_LIMIT_MS, questionsRef.current, resultsRef.current);
    },
    [sendScreen]
  );

  const submitCurrent = useCallback(
    (timedOut: boolean) => {
      const cur = phaseRef.current;
      if (cur !== "active" && cur !== "warmup_active") return;
      const isWarmup = cur === "warmup_active";
      const idx = indexRef.current;
      if (submittedIndexRef.current === idx) return;

      const question = questionsRef.current[idx];
      if (!question) return;

      submittedIndexRef.current = idx;
      stopTimer();

      let nextResults = resultsRef.current;
      if (!isWarmup) {
        const elapsedMs = performance.now() - questionStartRef.current;
        const result = evaluateResult(
          question,
          inputRef.current,
          elapsedMs,
          timedOut,
          sessionUntimedRef.current
        );
        nextResults = [...resultsRef.current, result];
        resultsRef.current = nextResults;
        setResults(nextResults);
        if (idx + 1 >= questionsRef.current.length) {
          setHeatmap((prev) => recordResultsToHeatmap(prev, nextResults));
        }
      }

      inputRef.current = "";
      setInput("");

      if (idx + 1 >= questionsRef.current.length) {
        const endPhase: Phase = isWarmup ? "warmup_done" : "finished";
        phaseRef.current = endPhase;
        setPhase(endPhase);
        sendScreen(endPhase, idx, "", 0, questionsRef.current, nextResults);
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
      lastSecSentRef.current = 3;

      setCurrentIndex(nextIdx);
      setRemainingMs(MTC_PAUSE_MS);
      setPhase(betweenPhase);
      sendScreen(betweenPhase, nextIdx, "", MTC_PAUSE_MS, questionsRef.current, nextResults);
    },
    [beginQuestion, sendScreen, stopTimer]
  );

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

    timerRef.current = window.setInterval(() => {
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
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSecSentRef.current) {
        lastSecSentRef.current = sec;
        sendScreen(
          phaseRef.current,
          indexRef.current,
          inputRef.current,
          left,
          questionsRef.current,
          resultsRef.current
        );
      }
    }, 100);

    return stopTimer;
  }, [phase, currentIndex, beginQuestion, sendScreen, stopTimer, submitCurrent]);

  const launchPractice = useCallback(
    (fresh: MtcQuestion[], runUntimed: boolean) => {
      if (fresh.length === 0) return;
      stopTimer();
      setMode("practice");
      modeRef.current = "practice";
      sessionUntimedRef.current = runUntimed;
      pendingRef.current = null;
      resultsRef.current = [];
      setResults([]);
      questionsRef.current = fresh;
      setQuestions(fresh);

      if (runUntimed) {
        beginQuestion(0, false);
        return;
      }

      indexRef.current = 0;
      inputRef.current = "";
      deadlineRef.current = performance.now() + MTC_PAUSE_MS;
      phaseRef.current = "between";
      lastSecSentRef.current = 3;
      setCurrentIndex(0);
      setInput("");
      setRemainingMs(MTC_PAUSE_MS);
      setPhase("between");
      sendScreen("between", 0, "", MTC_PAUSE_MS, fresh, []);
    },
    [beginQuestion, sendScreen, stopTimer]
  );

  const startPracticeWithWarmup = () => {
    stopTimer();
    setMode("practice");
    modeRef.current = "practice";
    sessionUntimedRef.current = untimed;
    pendingRef.current = {
      questions: generateSelectedTablesQuestions(selectedTables),
      untimed,
    };
    resultsRef.current = [];
    setResults([]);
    const w = generateWarmupQuestions(cryptoRandom, 1);
    questionsRef.current = w;
    setQuestions(w);
    beginQuestion(0, true);
  };

  const startOfficialWarmup = () => {
    stopTimer();
    setMode("test");
    modeRef.current = "test";
    sessionUntimedRef.current = false;
    pendingRef.current = null;
    resultsRef.current = [];
    setResults([]);
    const w = generateWarmupQuestions(cryptoRandom, 3);
    questionsRef.current = w;
    setQuestions(w);
    beginQuestion(0, true);
  };

  const handleWarmupContinue = () => {
    if (modeRef.current === "test") {
      stopTimer();
      sessionUntimedRef.current = false;
      const official = generateOfficialMtcQuestions();
      resultsRef.current = [];
      setResults([]);
      questionsRef.current = official;
      setQuestions(official);
      beginQuestion(0, false);
      return;
    }
    const pending = pendingRef.current;
    if (pending) {
      launchPractice(pending.questions, pending.untimed);
    }
  };

  const appendDigit = useCallback(
    (d: string) => {
      if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
      if (inputRef.current.length >= MTC_MAX_DIGITS) return;
      const next = inputRef.current + d;
      inputRef.current = next;
      setInput(next);
      sendScreen(
        phaseRef.current,
        indexRef.current,
        next,
        deadlineRef.current - performance.now(),
        questionsRef.current,
        resultsRef.current
      );
    },
    [sendScreen]
  );

  const handleBackspace = useCallback(() => {
    if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
    if (inputRef.current.length === 0) return;
    const next = inputRef.current.slice(0, -1);
    inputRef.current = next;
    setInput(next);
    sendScreen(
      phaseRef.current,
      indexRef.current,
      next,
      deadlineRef.current - performance.now(),
      questionsRef.current,
      resultsRef.current
    );
  }, [sendScreen]);

  const handleEnter = useCallback(() => {
    if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
    if (inputRef.current.length === 0) return;
    submitCurrent(false);
  }, [submitCurrent]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (phaseRef.current !== "active" && phaseRef.current !== "warmup_active") return;
      if (event.key >= "0" && event.key <= "9") {
        event.preventDefault();
        appendDigit(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleBackspace();
      } else if (event.key === "Enter") {
        event.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [appendDigit, handleBackspace, handleEnter]);

  const backToSetup = () => {
    stopTimer();
    phaseRef.current = "setup";
    setPhase("setup");
    send({ type: "state", state: { kind: "lobby" } });
  };

  const trickyPairs = getTrickyPairs(heatmap);

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="TV Remote Times Tables">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Apps
            </button>
          }
        />
        <div className="tv-setup-body">
          <span className="badge">Times Tables • TV Remote</span>
          <h2 className="title">Control on Phone</h2>

          <div className="mode-toggle" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "practice"}
              className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
              onClick={() => setMode("practice")}
            >
              Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "test"}
              className={`mode-btn${mode === "test" ? " mode-btn--exam-active" : ""}`}
              onClick={() => setMode("test")}
            >
              Official Test
            </button>
          </div>

          {mode === "practice" && (
            <>
              <div className="option-row">
                <button
                  type="button"
                  className={`chip${selectedTables.length === 0 ? " chip--active" : ""}`}
                  onClick={() => setSelectedTables([])}
                >
                  All 1–12×
                </button>
                <button
                  type="button"
                  className={`chip${selectedTables.length === 5 ? " chip--active" : ""}`}
                  onClick={() => setSelectedTables([...HARD_TABLES])}
                >
                  Hard (6–9, 12)
                </button>
                {trickyPairs.length > 0 && (
                  <button
                    type="button"
                    className="chip chip--coral"
                    onClick={() => launchPractice(generateTrickyQuestions(trickyPairs), untimed)}
                  >
                    Tricky ({trickyPairs.length})
                  </button>
                )}
                <button
                  type="button"
                  className={`chip${untimed ? " chip--active" : ""}`}
                  onClick={() => setUntimed((u) => !u)}
                >
                  {untimed ? "Untimed ✓" : "Timed 6s"}
                </button>
              </div>
              <div className="start-cta-row">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() =>
                    launchPractice(generateSelectedTablesQuestions(selectedTables), untimed)
                  }
                >
                  Start on TV
                </button>
                <button type="button" className="btn-secondary" onClick={startPracticeWithWarmup}>
                  1 Warm-Up + Start
                </button>
              </div>
            </>
          )}

          {mode === "test" && (
            <>
              <div className="info-pills">
                <span className="pill">3 warm-up + 25 real</span>
                <span className="pill">2×–12× (no 1×)</span>
              </div>
              <button
                type="button"
                className="btn-primary btn-primary--exam"
                onClick={startOfficialWarmup}
              >
                Start Warm-Up on TV
              </button>
            </>
          )}
        </div>
      </section>
    );
  }

  if (phase === "active" || phase === "warmup_active") {
    const q = questions[currentIndex];
    const isWarmup = phase === "warmup_active";
    return (
      <section className="card card--rainbow question-card" aria-label="Maths remote keypad">
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={backToSetup}>
            ← Stop
          </button>
          <span className="q-label">
            {isWarmup ? "Warm-up" : "Q"} {currentIndex + 1}/{questions.length}
          </span>
          <span className="pill pill--soft">
            {sessionUntimedRef.current ? "Untimed" : `${Math.max(0, Math.ceil(remainingMs / 1000))}s`}
          </span>
        </div>

        <div className="remote-eq-echo">
          {q ? `${q.left} × ${q.right} = ${input || "?"}` : ""}
        </div>

        <div className="keypad" role="group" aria-label="Number keypad">
          {KEY_DIGITS.map((d) => (
            <button key={d} type="button" className="key-btn" onClick={() => appendDigit(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="key-btn key-btn--back" onClick={handleBackspace}>
            ⌫
          </button>
          <button type="button" className="key-btn" onClick={() => appendDigit("0")}>
            0
          </button>
          <button type="button" className="key-btn key-btn--enter" onClick={handleEnter}>
            ↵
          </button>
        </div>
      </section>
    );
  }

  if (phase === "between" || phase === "warmup_between") {
    return (
      <section className="card card--rainbow pause-screen" aria-label="Get ready">
        <span className="badge">Next question on TV</span>
        <div className="pause-circle">{Math.max(1, Math.ceil(remainingMs / 1000))}</div>
      </section>
    );
  }

  if (phase === "warmup_done") {
    return (
      <section className="card card--rainbow start-screen" aria-label="Warm-up complete">
        <span className="badge">Warm-up done!</span>
        <h2 className="title">{mode === "test" ? "Ready for the check?" : "Ready to start?"}</h2>
        <button
          type="button"
          className={`btn-primary${mode === "test" ? " btn-primary--exam" : ""}`}
          onClick={handleWarmupContinue}
        >
          {mode === "test" ? "Start Official Check" : "Start Practice"}
        </button>
      </section>
    );
  }

  const score = results.filter((r) => r.correct).length;
  return (
    <section className="card card--rainbow start-screen" aria-label="Results shown on TV">
      <span className="badge">Results shown on TV</span>
      <div className="score-ring">
        <span className="score-main">{score}</span>
        <span className="score-total">/ {results.length}</span>
      </div>
      <div className="results-actions" style={{ width: "100%" }}>
        {trickyPairs.length > 0 && (
          <button
            type="button"
            className="btn-primary btn-primary--coral"
            onClick={() => launchPractice(generateTrickyQuestions(trickyPairs), untimed)}
          >
            Practise {trickyPairs.length} tricky
          </button>
        )}
        <button type="button" className="btn-primary" onClick={backToSetup}>
          Back to Setup
        </button>
      </div>
    </section>
  );
}
