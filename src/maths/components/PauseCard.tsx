interface PauseCardProps {
  nextQuestionNumber: number;
  totalQuestions: number;
  remainingMs: number;
  examLook: boolean;
  isWarmup: boolean;
}

export function PauseCard({
  nextQuestionNumber,
  totalQuestions,
  remainingMs,
  examLook,
  isWarmup,
}: PauseCardProps) {
  const secondsLeft = Math.max(1, Math.ceil(remainingMs / 1000));

  return (
    <section
      className={`card pause-screen${examLook ? " card--exam" : " card--rainbow"}`}
      aria-label={`Get ready for ${isWarmup ? "practice " : ""}question ${nextQuestionNumber} of ${totalQuestions}`}
    >
      <span className={`badge${examLook ? " badge--neutral" : ""}`}>
        {isWarmup ? "Practice" : "Question"} {nextQuestionNumber} of {totalQuestions}
      </span>

      <h2 className="pause-title">{examLook ? "Pause" : "Get ready…"}</h2>

      {!examLook && (
        <div className="mystery-row" aria-hidden="true">
          <div className="tile tile--violet tile--pulse">?</div>
          <span className="times-glyph">×</span>
          <div className="tile tile--blue tile--pulse">?</div>
        </div>
      )}

      <div className={`pause-circle${examLook ? " pause-circle--exam" : ""}`} aria-live="polite">
        {secondsLeft}
      </div>

      <p className="pause-hint">
        Next question appears in {secondsLeft} {secondsLeft === 1 ? "second" : "seconds"}.
      </p>
    </section>
  );
}
