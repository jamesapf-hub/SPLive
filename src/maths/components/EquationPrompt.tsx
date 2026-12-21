import { MathDisplay } from "../year6/components/MathDisplay";

interface EquationPromptProps {
  prompt: string;
  answer: string;
  correctAnswer?: string;
  state?: "idle" | "ok" | "bad";
  showSlot?: boolean;
  wide?: boolean;
  examLook?: boolean;
}

export function EquationPrompt({
  prompt,
  answer,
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
  const hasFraction = /\d+\/\d+/.test(shown) || /\d+\/\d+/.test(prompt);
  const isCompact = !hasFraction && shown.length >= 8;

  const slotCls = [
    "answer-slot",
    "answer-slot--inline",
    wide ? "answer-slot--wide" : "",
    hasFraction ? "answer-slot--frac" : "",
    isCompact ? "answer-slot--compact" : "",
    examLook ? "answer-slot--exam" : "",
    !shown ? "answer-slot--empty" : "",
    showCorrect ? "answer-slot--ok" : "",
    state === "bad" && !showCorrect ? "answer-slot--bad" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const ariaLabel = showCorrect
    ? `Correct answer: ${shown}`
    : shown
      ? `Your answer: ${shown}`
      : "Enter your answer";

  const slot = (
    <span
      className={slotCls}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
    >
      {shown ? <MathDisplay text={shown} /> : examLook ? "" : "?"}
    </span>
  );

  const qIdx = prompt.indexOf("?");
  if (qIdx !== -1) {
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
