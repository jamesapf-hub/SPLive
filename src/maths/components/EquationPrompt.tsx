import { MathDisplay } from "../year6/components/MathDisplay";
import type { AnswerFocus, MathsAnswerState } from "./fractionInput";
import { FractionEditorBox } from "./MathsAnswerInput";

interface EquationPromptProps {
  prompt: string;
  answer: string;
  answerState?: MathsAnswerState;
  onFocusPart?: (part: AnswerFocus) => void;
  correctAnswer?: string;
  state?: "idle" | "ok" | "bad";
  showSlot?: boolean;
  wide?: boolean;
  examLook?: boolean;
}

export function EquationPrompt({
  prompt,
  answer,
  answerState,
  onFocusPart,
  correctAnswer,
  state = "idle",
  showSlot = true,
  wide = false,
  examLook = false,
}: EquationPromptProps) {
  if (!showSlot) {
    return <MathDisplay text={prompt} />;
  }

  const showCorrect = state === "ok" || (state === "bad" && correctAnswer !== undefined);
  const shown = showCorrect ? (correctAnswer ?? answer) : answer;
  const isStructuredFrac = !showCorrect && Boolean(answerState && answerState.mode !== "plain");
  const hasFraction = isStructuredFrac || /\d+\/\d+/.test(shown) || /\d+\/\d+/.test(prompt);
  const isCompact = !hasFraction && shown.length >= 8;

  const slotCls = [
    "answer-slot",
    "answer-slot--inline",
    wide ? "answer-slot--wide" : "",
    hasFraction ? "answer-slot--frac" : "",
    isCompact ? "answer-slot--compact" : "",
    examLook ? "answer-slot--exam" : "",
    !shown && !isStructuredFrac ? "answer-slot--empty" : "",
    showCorrect ? "answer-slot--ok" : "",
    state === "bad" && !showCorrect ? "answer-slot--bad" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const ariaLabel = showCorrect
    ? `Correct answer: ${shown}`
    : shown
      ? `Your answer: ${shown}`
      : isStructuredFrac
        ? answerState?.mode === "mixed"
          ? "Enter mixed number answer"
          : "Enter fraction answer"
        : "Enter your answer";

  const slot = (
    <span
      className={slotCls}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
    >
      {showCorrect ? (
        <MathDisplay text={shown} />
      ) : isStructuredFrac && answerState ? (
        <FractionEditorBox
          state={answerState}
          onFocusPart={onFocusPart ?? (() => {})}
          examLook={examLook}
        />
      ) : shown ? (
        <MathDisplay text={shown} />
      ) : examLook ? (
        ""
      ) : (
        "?"
      )}
    </span>
  );

  const placeholderMatch = /(?:^|[\s=+\-−×÷(])(\?)(?=$|[\s=+\-−×÷)])/.exec(prompt);
  if (placeholderMatch && placeholderMatch.index !== undefined) {
    const qIdx = placeholderMatch.index + placeholderMatch[0].indexOf("?");
    const before = prompt.slice(0, qIdx).trimEnd();
    const after = prompt.slice(qIdx + 1).trimStart();
    return (
      <span className="eq-inline-wrap">
        {before && <MathDisplay text={before} />}
        {slot}
        {after && <MathDisplay text={after} />}
      </span>
    );
  }

  return (
    <span className="eq-inline-wrap">
      <MathDisplay text={prompt.trim()} />
      {slot}
    </span>
  );
}
