import { useCallback, useEffect, useRef, useState } from "react";
import { A11yBar } from "../../../shared/A11yBar";
import { loadA11yPrefs, speakQuestionText, stopQuestionSpeech, type A11yPrefs } from "../../../shared/a11y";
import type { Y6Question } from "../types";
import { DiagramSvg } from "./DiagramSvg";
import { MathDisplay } from "./MathDisplay";
import { useSchoolFeatureFlags } from "../../../shared/schoolFlags";
import { Scratchpad } from "./Scratchpad";
import { WorkedExampleModal } from "../../components/WorkedExampleModal";
import { buildWorkedExample, type WorkedExampleSpec } from "../../components/workedExampleEngine";
import { EquationPrompt } from "../../components/EquationPrompt";
import {
  applyBackspace,
  applyDecimal,
  applyDigit,
  applyFractionKey,
  applyMinus,
  applyMixedKey,
  getIncompleteAnswerReason,
  moveFocus,
  parseAnswerState,
  selectFractionMode,
  serializeAnswerState,
  setFocusPart,
  type AnswerFocus,
  type MathsAnswerState,
} from "../../components/fractionInput";
import { MathsAnswerField, MathsKeypad } from "../../components/MathsAnswerInput";

interface Y6QuestionCardProps {
  question: Y6Question;
  index: number;
  total: number;
  isTest: boolean;
  examStyle?: boolean;
  remainingSec?: number;
  elapsedSec?: number;
  value: string;
  selectedChoices: string[];
  answeredSet: Set<number>;
  flaggedSet: Set<number>;
  checkedResult: { correct: boolean; marksAwarded: number; mistakeHint?: string } | null;
  onChangeValue: (val: string) => void;
  onToggleChoice: (choice: string, multi: boolean) => void;
  onToggleFlag: () => void;
  onJump: (idx: number) => void;
  onCheckPractice: () => void;
  onNext: () => void;
  onPrev: () => void;
  onFinishTest: () => void;
  onSelfMark?: (correct: boolean) => void;
  onBack: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

export function Y6QuestionCard({
  question,
  index,
  total,
  isTest,
  examStyle = false,
  remainingSec,
  elapsedSec,
  value,
  selectedChoices,
  answeredSet,
  flaggedSet,
  checkedResult,
  onChangeValue,
  onToggleChoice,
  onToggleFlag,
  onJump,
  onCheckPractice,
  onNext,
  onPrev,
  onFinishTest,
  onSelfMark,
  onBack,
}: Y6QuestionCardProps) {
  const [showPad, setShowPad] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const [workedSpec, setWorkedSpec] = useState<WorkedExampleSpec | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [boardMode, setBoardMode] = useState(false);
  const [boardRevealed, setBoardRevealed] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const [answerState, setAnswerState] = useState<MathsAnswerState>(() => parseAnswerState(value));
  const [incompleteHint, setIncompleteHint] = useState<string | null>(null);
  const lastEmittedRef = useRef<string>(value);
  const isLast = index + 1 >= total;
  const isFlagged = flaggedSet.has(index);
  const needsNumericPad = question.inputType === "number" || question.inputType === "fraction";
  const useInlineSlot =
    needsNumericPad &&
    !question.diagram &&
    !question.unit &&
    question.prompt.length <= 36 &&
    !question.prompt.includes("\n") &&
    (question.prompt.includes("?") || question.prompt.trimEnd().endsWith("="));
  const showPracticeFeedback = !isTest && checkedResult !== null;
  const shortChoices =
    (question.choices?.length ?? 0) > 0 && question.choices!.every((c) => c.length <= 14);

  useEffect(() => {
    setBoardRevealed(false);
    setIncompleteHint(null);
    stopQuestionSpeech();
    lastEmittedRef.current = value;
    setAnswerState(parseAnswerState(value));
    // Only reset answer state when switching questions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  useEffect(() => {
    if (value !== lastEmittedRef.current) {
      lastEmittedRef.current = value;
      setIncompleteHint(null);
      setAnswerState(parseAnswerState(value));
    }
  }, [value]);

  const commitState = useCallback(
    (next: MathsAnswerState) => {
      setAnswerState(next);
      setIncompleteHint(null);
      const serialized = serializeAnswerState(next);
      lastEmittedRef.current = serialized;
      onChangeValue(serialized);
    },
    [onChangeValue]
  );

  const handleFocusPart = useCallback((part: AnswerFocus) => {
    setAnswerState((prev) => setFocusPart(prev, part));
  }, []);

  const hasAnswer =
    question.inputType === "choice" || question.inputType === "multi_select"
      ? selectedChoices.length > 0
      : value.trim().length > 0;

  const tryCheckPractice = useCallback(() => {
    if (needsNumericPad) {
      const reason = getIncompleteAnswerReason(answerState);
      if (reason) {
        setIncompleteHint(reason.message);
        setAnswerState((prev) => setFocusPart(prev, reason.focus));
        return;
      }
    }
    setIncompleteHint(null);
    onCheckPractice();
  }, [answerState, needsNumericPad, onCheckPractice]);

  useEffect(() => {
    if (!needsNumericPad || showPad || showGrid || boardMode) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector(".frac-picker-backdrop")) return;
      const target = e.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (isTest) {
          if (isLast) onFinishTest();
          else onNext();
        } else if (showPracticeFeedback) {
          onNext();
        } else if (hasAnswer) {
          tryCheckPractice();
        }
        return;
      }
      if (showPracticeFeedback) return;
      if (e.key === "Backspace") {
        e.preventDefault();
        commitState(applyBackspace(answerState));
      } else if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        commitState(applyDigit(answerState, e.key));
      } else if (e.key === ".") {
        e.preventDefault();
        commitState(applyDecimal(answerState));
      } else if (e.key === "-") {
        e.preventDefault();
        commitState(applyMinus(answerState));
      } else if (e.key === "/") {
        e.preventDefault();
        commitState(applyFractionKey(answerState));
      } else if (e.key === " ") {
        e.preventDefault();
        commitState(applyMixedKey(answerState));
      } else if (e.key === "ArrowDown") {
        if (answerState.mode !== "plain") {
          e.preventDefault();
          setAnswerState((prev) => moveFocus(prev, "down"));
        }
      } else if (e.key === "ArrowUp") {
        if (answerState.mode !== "plain") {
          e.preventDefault();
          setAnswerState((prev) => moveFocus(prev, "up"));
        }
      } else if (e.key === "ArrowLeft") {
        if (answerState.mode !== "plain") {
          e.preventDefault();
          setAnswerState((prev) => moveFocus(prev, "left"));
        }
      } else if (e.key === "ArrowRight") {
        if (answerState.mode !== "plain") {
          e.preventDefault();
          setAnswerState((prev) => moveFocus(prev, "right"));
        }
      } else if (e.key === "Tab" && answerState.mode !== "plain") {
        e.preventDefault();
        setAnswerState((prev) => moveFocus(prev, e.shiftKey ? "prev" : "next"));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    needsNumericPad,
    showPad,
    showGrid,
    boardMode,
    isTest,
    isLast,
    showPracticeFeedback,
    hasAnswer,
    answerState,
    commitState,
    tryCheckPractice,
    onNext,
    onFinishTest,
  ]);

  const useExamVisuals = isTest || examStyle;

  return (
    <section
      className={`card y6-q-card${useExamVisuals ? " card--exam" : " card--rainbow"}${
        !isTest && checkedResult ? (checkedResult.correct ? " card--answer-correct" : " card--answer-wrong") : ""
      }`}
      aria-label={`Question ${index + 1} of ${total}`}
    >
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <div className="y6-q-meta">
          <span className="q-label">
            Q{index + 1}/{total}
          </span>
          <span className="pill y6-mark-pill">
            {question.marks} {question.marks === 1 ? "mark" : "marks"}
          </span>
        </div>
        <div className="top-right">
          {isTest && typeof remainingSec === "number" && (
            <span className={`exam-timer${remainingSec <= 300 ? " exam-timer--low" : ""}`}>
              {formatClock(remainingSec)}
            </span>
          )}
          {!isTest && typeof elapsedSec === "number" && (
            <span className="exam-timer">{formatClock(elapsedSec)}</span>
          )}
          <div className="top-tools">
            {a11y.readAloud && (
              <button
                type="button"
                className="sub-chip"
                aria-label="Read question aloud"
                onClick={() => speakQuestionText(question.prompt, index + 1)}
              >
                🔊
              </button>
            )}
            <A11yBar
              allowReadAloud
              onPrefsChange={setA11y}
              extraTools={[
                {
                  id: "pad",
                  label: "✎ Working-out pad",
                  active: showPad,
                  closeOnClick: true,
                  onClick: () => {
                    setShowGrid(false);
                    setShowPad((p) => !p);
                  },
                },
                {
                  id: "board",
                  label: "👁 Whiteboard mode",
                  active: boardMode,
                  closeOnClick: true,
                  onClick: () => {
                    setBoardMode((b) => !b);
                    setBoardRevealed(false);
                  },
                },
              ]}
            />
            {isTest && (
              <button
                type="button"
                className={`sub-chip${isFlagged ? " y6-flag--on" : ""}`}
                aria-label={isFlagged ? "Unflag question" : "Flag question for review"}
                title={isFlagged ? "Flagged — tap to remove" : "Flag to review later"}
                onClick={onToggleFlag}
              >
                {isFlagged ? "⚑" : "⚐"}
                <span className="top-tool-text">{isFlagged ? " Flagged" : " Flag"}</span>
              </button>
            )}
          </div>
          {isTest && (
            <button
              type="button"
              className={`sub-chip${showGrid ? " sub-chip--active" : ""}`}
              onClick={() => {
                setShowPad(false);
                setShowGrid((g) => !g);
              }}
            >
              Grid
            </button>
          )}
        </div>
      </div>

      {showGrid ? (
        <div className="y6-nav-grid-panel">
          <div className="y6-nav-grid">
            {Array.from({ length: total }, (_, i) => {
              const answered = answeredSet.has(i);
              const flagged = flaggedSet.has(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={`y6-nav-cell${i === index ? " y6-nav-cell--current" : ""}${
                    answered ? " y6-nav-cell--answered" : ""
                  }${flagged ? " y6-nav-cell--flagged" : ""}`}
                  onClick={() => {
                    setShowGrid(false);
                    onJump(i);
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="hm-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowGrid(false)}>
              Resume Q{index + 1}
            </button>
            <button type="button" className="btn-primary btn-primary--exam" onClick={onFinishTest}>
              Submit Test ({answeredSet.size}/{total})
            </button>
          </div>
        </div>
      ) : (
        <div className={`y6-q-body${showPad ? " y6-q-body--with-pad" : ""}`}>
          <div className="y6-q-left">
            {question.showMethodBadge && (
              <div className="y6-q-badges">
                <span className="y6-method-tag">Show working on Pad</span>
              </div>
            )}

            <div
              className={`y6-prompt-box${
                question.diagram
                  ? " y6-prompt-box--compact"
                  : question.prompt.length <= 36
                    ? " y6-prompt-box--equation"
                    : ""
              }`}
            >
              {useInlineSlot ? (
                <EquationPrompt
                  prompt={question.prompt}
                  answer={value}
                  answerState={answerState}
                  onFocusPart={handleFocusPart}
                  correctAnswer={question.acceptedAnswers[0]}
                  state={showPracticeFeedback ? (checkedResult.correct ? "ok" : "bad") : "idle"}
                  wide
                  examLook={isTest}
                />
              ) : (
                <MathDisplay text={question.prompt} />
              )}
            </div>

            {question.diagram && <DiagramSvg spec={question.diagram} />}

            {!isTest && question.inputType === "self_mark" && checkedResult === null && (
              <p className="y6-explanation" style={{ textAlign: "center" }}>
                Write your explanation, then tap <strong>Check</strong> to compare with the official mark scheme.
              </p>
            )}
          </div>

          <div className="y6-q-right">
            {boardMode && !showPad ? (
              <div className="board-panel">
                {boardRevealed ? (
                  <div className="feedback feedback--correct">
                    <div className="feedback-head">
                      <span className="feedback-badge">
                        Answer: <MathDisplay text={question.acceptedAnswers[0]} />
                        {question.unit ? ` ${question.unit}` : ""}
                      </span>
                    </div>
                    <p className="y6-explanation">
                      <MathDisplay text={question.explanation} />
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ maxWidth: "none" }}
                    onClick={() => setBoardRevealed(true)}
                  >
                    Reveal Answer &amp; Working
                  </button>
                )}
              </div>
            ) : showPad && featureFlags.scratchpad ? (
              <Scratchpad resetKey={question.id} examLook={examStyle} />
            ) : (
              <>
                {needsNumericPad && (
                  <form
                    className="typing-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (isTest) {
                        if (isLast) onFinishTest();
                        else onNext();
                      } else if (showPracticeFeedback) {
                        onNext();
                      } else if (hasAnswer) {
                        tryCheckPractice();
                      }
                    }}
                  >
                    {!useInlineSlot && (
                      <MathsAnswerField
                        state={answerState}
                        unit={question.unit}
                        examLook={isTest}
                        readOnly={showPracticeFeedback}
                        onFocusPart={handleFocusPart}
                      />
                    )}

                    {!showPracticeFeedback && (
                      <MathsKeypad
                        state={answerState}
                        onDigit={(d) => commitState(applyDigit(answerState, d))}
                        onDecimal={() => commitState(applyDecimal(answerState))}
                        onMinus={() => commitState(applyMinus(answerState))}
                        onSlash={() => commitState(applyFractionKey(answerState))}
                        onChooseMode={(m) => commitState(selectFractionMode(answerState, m))}
                        onBackspace={() => commitState(applyBackspace(answerState))}
                      />
                    )}

                    {!showPracticeFeedback && incompleteHint && (
                      <p className="frac-incomplete-hint" role="alert">
                        {incompleteHint}
                      </p>
                    )}
                  </form>
                )}

                {(question.inputType === "choice" || question.inputType === "multi_select") && (
                  <div
                    className={`y6-choices${shortChoices ? " y6-choices--grid" : ""}`}
                    role="group"
                    aria-label="Answer choices"
                  >
                    {question.choices?.map((choice) => {
                      const active = selectedChoices.includes(choice);
                      const multi = question.inputType === "multi_select";
                      const isExpected = question.acceptedAnswers.includes(choice);
                      const showOk = showPracticeFeedback && isExpected;
                      const showBad = showPracticeFeedback && active && !isExpected;
                      const icon = showOk
                        ? "✓"
                        : showBad
                          ? "✗"
                          : shortChoices
                            ? active
                              ? "●"
                              : null
                            : multi
                              ? active
                                ? "☑"
                                : "☐"
                              : active
                                ? "●"
                                : "○";
                      return (
                        <button
                          key={choice}
                          type="button"
                          disabled={showPracticeFeedback}
                          className={`y6-choice-btn${shortChoices ? " y6-choice-btn--center" : ""}${
                            active && !showPracticeFeedback ? " y6-choice-btn--active" : ""
                          }${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                          onClick={() => onToggleChoice(choice, multi)}
                        >
                          {icon !== null && (
                            <span className="y6-choice-check" aria-hidden="true">
                              {icon}
                            </span>
                          )}
                          <MathDisplay text={choice} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {question.inputType === "self_mark" && (
                  <div className="typing-form">
                    <textarea
                      className="word-input y6-textarea"
                      value={value}
                      rows={3}
                      onChange={(e) => onChangeValue(e.target.value)}
                      placeholder="Write your explanation here…"
                    />
                    {!isTest && checkedResult === null && onSelfMark && (
                      <div className="y6-self-box">
                        <p className="y6-explanation">
                          <strong>Mark scheme:</strong> {question.acceptedAnswers[0]}
                        </p>
                        <div className="action-row">
                          <button type="button" className="btn-secondary" onClick={() => onSelfMark(false)}>
                            Not quite
                          </button>
                          <button type="button" className="btn-primary btn-primary--mint" onClick={() => onSelfMark(true)}>
                            Got it right!
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {showPracticeFeedback && (
              <div
                className={`feedback ${
                  checkedResult.correct ? "feedback--correct" : "feedback--wrong"
                }`}
                role="status"
                aria-live="polite"
              >
                <div className="feedback-head">
                  <span
                    className={`feedback-badge${
                      checkedResult.correct ? "" : " feedback-badge--wrong"
                    }`}
                  >
                    {checkedResult.correct ? (
                      `Correct! (+${checkedResult.marksAwarded})`
                    ) : (
                      <>
                        Answer: <MathDisplay text={question.acceptedAnswers[0]} />
                        {question.unit ? ` ${question.unit}` : ""}
                      </>
                    )}
                  </span>
                </div>
                {!checkedResult.correct && checkedResult.mistakeHint && (
                  <p className="y6-mistake-hint">
                    💡 <MathDisplay text={checkedResult.mistakeHint} />
                  </p>
                )}
                <p className="y6-explanation">
                  <MathDisplay text={question.explanation} />
                </p>
                {featureFlags.workedExamples && (() => {
                  const spec = buildWorkedExample(
                    question.prompt,
                    question.acceptedAnswers[0] ?? "",
                    checkedResult.mistakeHint ?? question.explanation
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

            <div className="y6-q-actions">
              {isTest ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={index === 0}
                    onClick={onPrev}
                  >
                    ← Prev
                  </button>
                  {isLast ? (
                    <button type="button" className="btn-primary btn-primary--exam" onClick={onFinishTest}>
                      Finish Test
                    </button>
                  ) : (
                    <button type="button" className="btn-primary btn-primary--exam" onClick={onNext}>
                      Next →
                    </button>
                  )}
                </>
              ) : showPracticeFeedback ? (
                <button
                  type="button"
                  className={`btn-primary${checkedResult?.correct ? " btn-primary--mint" : ""}`}
                  style={{ maxWidth: "none" }}
                  onClick={onNext}
                >
                  {isLast ? "See Results →" : "Next Question →"}
                </button>
              ) : question.inputType !== "self_mark" ? (
                <button
                  type="button"
                  className="btn-primary btn-primary--confirm"
                  disabled={!hasAnswer}
                  onClick={tryCheckPractice}
                >
                  Check Answer
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
      {workedSpec && (
        <WorkedExampleModal spec={workedSpec} onClose={() => setWorkedSpec(null)} />
      )}
    </section>
  );
}
