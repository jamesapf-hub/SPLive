import { useCallback, useEffect, useRef, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import type { WordEntry, YearLevel } from "../words/data";
import {
  OFFICIAL_SPELLING_TEST_COUNT,
  buildOfficialTestRound,
  buildRound,
  countMastered,
  getMissedWords,
  isSpellingCorrect,
  pickNextHintIndex,
  recordAttempt,
  type MasteryStore,
  type PracticeMode,
  type RoundSize,
  type WordAttempt,
  type WordsSessionMode,
} from "../words/lib/game";
import { loadMastery, saveMastery } from "../words/lib/storage";
import type { ClientToServerMsg, TvWordsFeedback } from "./protocol";

interface RemoteWordsControllerProps {
  year: YearLevel;
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type Phase = "setup" | "practice" | "test" | "results";

const ROUND_SIZES: Array<{ value: RoundSize; label: string }> = [
  { value: 10, label: "10" },
  { value: 20, label: "20" },
  { value: 50, label: "All 50" },
];

export function RemoteWordsController({ year, send, onExit }: RemoteWordsControllerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [phase, setPhase] = useState<Phase>("setup");
  const [sessionMode, setSessionMode] = useState<WordsSessionMode>("practice");
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("standard");
  const [roundSize, setRoundSize] = useState<RoundSize>(10);
  const [mastery, setMastery] = useState<MasteryStore>(() => loadMastery(year));

  const [roundWords, setRoundWords] = useState<WordEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<TvWordsFeedback>({ state: "typing" });
  const [attempts, setAttempts] = useState<WordAttempt[]>([]);
  const [recordedCurrent, setRecordedCurrent] = useState(false);

  const currentWord = roundWords[currentIndex];
  const masteredCount = countMastered(year, mastery);
  const missedCount = getMissedWords(year, mastery).length;

  useEffect(() => {
    saveMastery(year, mastery);
  }, [year, mastery]);

  useEffect(() => {
    if (phase === "practice" && feedback.state === "typing") {
      inputRef.current?.focus();
    } else if (phase === "test") {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, feedback.state]);

  // Mirror state to TV whenever it changes during an active session.
  useEffect(() => {
    if (phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (phase === "practice" && currentWord) {
      send({
        type: "state",
        state: {
          kind: "words_practice",
          year,
          wordId: currentWord.id,
          wordNumber: currentIndex + 1,
          totalWords: roundWords.length,
          typed,
          revealedIndices,
          feedback,
        },
      });
      return;
    }
    if (phase === "test" && currentWord) {
      send({
        type: "state",
        state: {
          kind: "words_test",
          year,
          wordId: currentWord.id,
          wordNumber: currentIndex + 1,
          totalWords: roundWords.length,
        },
      });
      return;
    }
    if (phase === "results") {
      send({
        type: "state",
        state: {
          kind: "words_results",
          year,
          sessionMode,
          attempts: attempts.map((a) => ({
            wordId: a.entry.id,
            typed: a.typed,
            correct: a.correct,
            hintsUsed: a.hintsUsed,
          })),
        },
      });
    }
  }, [
    attempts,
    currentIndex,
    currentWord,
    feedback,
    phase,
    revealedIndices,
    roundWords.length,
    send,
    sessionMode,
    typed,
    year,
  ]);

  // Trigger audio on the TV speakers when a new word starts.
  useEffect(() => {
    if (!currentWord) return;
    if (phase === "practice") {
      const t = window.setTimeout(() => {
        send({ type: "audio", action: "word", wordId: currentWord.id });
      }, 200);
      return () => window.clearTimeout(t);
    }
    if (phase === "test") {
      const t = window.setTimeout(() => {
        send({ type: "audio", action: "dictation", wordId: currentWord.id });
      }, 250);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [phase, currentWord, send]);

  const startPractice = useCallback(
    (override?: PracticeMode) => {
      const activeMode = override ?? practiceMode;
      const fresh = buildRound(year, roundSize, activeMode, mastery);
      if (fresh.length === 0) return;
      setSessionMode("practice");
      setPracticeMode(activeMode);
      setRoundWords(fresh);
      setCurrentIndex(0);
      setTyped("");
      setRevealedIndices([]);
      setFeedback({ state: "typing" });
      setAttempts([]);
      setRecordedCurrent(false);
      setPhase("practice");
    },
    [mastery, practiceMode, roundSize, year]
  );

  const startTest = useCallback(() => {
    const fresh = buildOfficialTestRound(year);
    if (fresh.length === 0) return;
    setSessionMode("test");
    setRoundWords(fresh);
    setCurrentIndex(0);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setAttempts([]);
    setRecordedCurrent(false);
    setPhase("test");
  }, [year]);

  const handleCheck = () => {
    if (!currentWord || feedback.state !== "typing" || typed.trim().length === 0) return;
    const correct = isSpellingCorrect(typed, currentWord.word);
    setFeedback({ state: correct ? "correct" : "wrong", typed });

    if (!recordedCurrent) {
      const hintsUsed = revealedIndices.length;
      setAttempts((prev) => [
        ...prev,
        { entry: currentWord, typed, correct, hintsUsed, gaveUp: false },
      ]);
      setMastery((prev) => recordAttempt(prev, currentWord, correct, hintsUsed));
      setRecordedCurrent(true);
    }
    if (correct) {
      send({ type: "audio", action: "word", wordId: currentWord.id });
    }
  };

  const handleHint = () => {
    if (!currentWord || feedback.state !== "typing") return;
    const nextIdx = pickNextHintIndex(currentWord.word, revealedIndices);
    if (nextIdx !== null) {
      setRevealedIndices((prev) => [...prev, nextIdx]);
    }
  };

  const handleNext = () => {
    send({ type: "audio", action: "stop" });
    if (currentIndex + 1 >= roundWords.length) {
      setPhase("results");
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setRecordedCurrent(false);
  };

  const handleSubmitTestWord = () => {
    if (!currentWord) return;
    send({ type: "audio", action: "stop" });
    const correct = isSpellingCorrect(typed, currentWord.word);
    setAttempts((prev) => [
      ...prev,
      { entry: currentWord, typed, correct, hintsUsed: 0, gaveUp: false },
    ]);
    setMastery((prev) => recordAttempt(prev, currentWord, correct, 0));

    if (currentIndex + 1 >= roundWords.length) {
      setTyped("");
      setPhase("results");
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setTyped("");
  };

  const backToSetup = () => {
    send({ type: "audio", action: "stop" });
    setPhase("setup");
  };

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card" aria-label={`TV Remote Year ${year} Words`}>
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Apps
            </button>
          }
        />
        <div className="tv-setup-body">
          <span className="badge">Year {year} Words • TV Remote</span>
          <h2 className="title">Control on Phone</h2>
          <div className="info-pills">
            <span className="pill">{masteredCount} / 50 mastered</span>
            <span className="pill">Sound plays on TV</span>
          </div>

          <div className="mode-toggle" role="tablist" aria-label="Choose mode">
            <button
              type="button"
              role="tab"
              aria-selected={sessionMode === "practice"}
              className={`mode-btn${sessionMode === "practice" ? " mode-btn--active" : ""}`}
              onClick={() => setSessionMode("practice")}
            >
              Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sessionMode === "test"}
              className={`mode-btn${sessionMode === "test" ? " mode-btn--exam-active" : ""}`}
              onClick={() => setSessionMode("test")}
            >
              Official Test
            </button>
          </div>

          {sessionMode === "practice" ? (
            <div className="option-row">
              {ROUND_SIZES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`chip${practiceMode === "standard" && roundSize === opt.value ? " chip--active" : ""}`}
                  onClick={() => {
                    setPracticeMode("standard");
                    setRoundSize(opt.value);
                  }}
                >
                  {opt.label}
                </button>
              ))}
              {missedCount > 0 && (
                <button
                  type="button"
                  className={`chip chip--coral${practiceMode === "missed" ? " chip--coral-active" : ""}`}
                  onClick={() => setPracticeMode("missed")}
                >
                  Tricky ({missedCount})
                </button>
              )}
            </div>
          ) : (
            <div className="info-pills">
              <span className="pill">{OFFICIAL_SPELLING_TEST_COUNT} words</span>
              <span className="pill">Blank sentence on TV</span>
            </div>
          )}

          <button
            type="button"
            className={`btn-primary${sessionMode === "test" ? " btn-primary--exam" : ""}`}
            onClick={() => (sessionMode === "test" ? startTest() : startPractice())}
          >
            {sessionMode === "test" ? "Start Test on TV" : "Start on TV"}
          </button>
        </div>
      </section>
    );
  }

  if (phase === "practice" && currentWord) {
    return (
      <section className="card card--rainbow remote-card" aria-label="Words practice remote">
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={backToSetup}>
            ← Setup
          </button>
          <span className="q-counter">
            {currentIndex + 1} / {roundWords.length}
          </span>
        </div>

        <p className="remote-hint">Picture &amp; sound are on the TV. Letters appear live as you type.</p>

        <div className="audio-row">
          <button
            type="button"
            className="chip chip--audio"
            onClick={() => send({ type: "audio", action: "word", wordId: currentWord.id })}
          >
            🔊 Word on TV
          </button>
          <button
            type="button"
            className="chip chip--audio"
            onClick={() => send({ type: "audio", action: "slow", wordId: currentWord.id })}
          >
            🐢 Slow
          </button>
          <button
            type="button"
            className="chip chip--audio"
            onClick={() => send({ type: "audio", action: "sentence", wordId: currentWord.id })}
          >
            💬 Sentence
          </button>
        </div>

        {feedback.state === "typing" ? (
          <form
            className="typing-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleCheck();
            }}
          >
            <input
              ref={inputRef}
              type="text"
              className="word-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value.replace(/[^a-zA-Z' -]/g, ""))}
              placeholder={`Type ${currentWord.word.length} letters…`}
              maxLength={currentWord.word.length + 4}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
            />
            <div className="action-row">
              <button
                type="button"
                className="btn-secondary"
                disabled={revealedIndices.length >= currentWord.word.length}
                onClick={handleHint}
              >
                Hint on TV
              </button>
              <button
                type="submit"
                className="btn-primary btn-primary--compact"
                disabled={typed.trim().length === 0}
              >
                Check
              </button>
            </div>
          </form>
        ) : (
          <div className={`feedback ${feedback.state === "correct" ? "feedback--correct" : "feedback--wrong"}`}>
            <div className="feedback-head">
              <span className={`feedback-badge${feedback.state === "wrong" ? " feedback-badge--wrong" : ""}`}>
                {feedback.state === "correct" ? "Spot on!" : "Not quite"}
              </span>
              <span className="feedback-word">{currentWord.word}</span>
            </div>
            <div className="action-row">
              {feedback.state === "wrong" && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setTyped("");
                    setFeedback({ state: "typing" });
                  }}
                >
                  Try again
                </button>
              )}
              <button
                type="button"
                className={`btn-primary ${feedback.state === "correct" ? "btn-primary--mint" : "btn-primary--compact"}`}
                onClick={handleNext}
              >
                {currentIndex + 1 < roundWords.length ? "Next on TV →" : "Show results on TV →"}
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

  if (phase === "test" && currentWord) {
    const isLast = currentIndex + 1 >= roundWords.length;
    return (
      <section className="card card--test-paper remote-card" aria-label="Words test remote">
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={backToSetup}>
            ← Setup
          </button>
          <span className="badge badge--neutral">Official Test</span>
          <span className="q-counter">
            {currentIndex + 1} / {roundWords.length}
          </span>
        </div>

        <button
          type="button"
          className="chip chip--dictation"
          style={{ alignSelf: "center" }}
          onClick={() => send({ type: "audio", action: "dictation", wordId: currentWord.id })}
        >
          🔊 Replay dictation on TV
        </button>

        <form
          className="typing-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitTestWord();
          }}
        >
          <input
            ref={inputRef}
            type="text"
            className="word-input word-input--test"
            value={typed}
            onChange={(e) => setTyped(e.target.value.replace(/[^a-zA-Z' -]/g, ""))}
            placeholder="Write the missing word…"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint={isLast ? "done" : "next"}
          />
          <button type="submit" className="btn-primary btn-primary--exam" style={{ maxWidth: "none" }}>
            {isLast ? "Finish & Show Results →" : "Next word →"}
          </button>
        </form>
      </section>
    );
  }

  const score = attempts.filter((a) => a.correct).length;
  const missed = attempts.filter((a) => !a.correct);

  return (
    <section className="card card--rainbow start-screen" aria-label="Results shown on TV">
      <span className="badge">Results shown on TV</span>
      <div className="score-ring">
        <span className="score-main">{score}</span>
        <span className="score-total">/ {attempts.length}</span>
      </div>
      <div className="results-actions" style={{ width: "100%" }}>
        {missed.length > 0 && (
          <button type="button" className="btn-primary btn-primary--coral" onClick={() => startPractice("missed")}>
            Practise {missed.length} tricky
          </button>
        )}
        <button
          type="button"
          className="btn-primary"
          onClick={() => (sessionMode === "test" ? startTest() : startPractice("standard"))}
        >
          Play Again on TV
        </button>
        <button type="button" className="btn-secondary" onClick={backToSetup}>
          Change Mode
        </button>
      </div>
    </section>
  );
}
