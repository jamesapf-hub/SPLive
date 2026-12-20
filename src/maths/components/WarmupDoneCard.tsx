import { MTC_QUESTION_COUNT, MTC_TIME_LIMIT_MS, type MtcMode } from "../lib/mtc";

interface WarmupDoneCardProps {
  mode: MtcMode;
  questionCount?: number;
  untimed?: boolean;
  onStartRound: () => void;
  onCancel: () => void;
}

export function WarmupDoneCard({
  mode,
  questionCount = MTC_QUESTION_COUNT,
  untimed = false,
  onStartRound,
  onCancel,
}: WarmupDoneCardProps) {
  const seconds = MTC_TIME_LIMIT_MS / 1000;
  const isTest = mode === "test";

  return (
    <section
      className={`card card--start start-screen${isTest ? " card--exam" : " card--rainbow"}`}
      aria-label="Warm-up complete"
    >
      <span className={`badge${isTest ? " badge--neutral" : ""}`}>
        {isTest ? "Warm-up complete" : "Warm-up done!"}
      </span>
      <h2 className="title">{isTest ? "Ready for the check?" : "Ready to start?"}</h2>
      <p className="start-note">
        {isTest ? (
          <>
            You&rsquo;ve finished the 3 practice questions. The real check has{" "}
            <strong>{MTC_QUESTION_COUNT} questions</strong> with <strong>{seconds} seconds</strong>{" "}
            for each one and a 3-second pause in between.
          </>
        ) : untimed ? (
          <>
            Nice warm-up! Your round has <strong>{questionCount} questions</strong> with no timer —
            take your time.
          </>
        ) : (
          <>
            Nice warm-up! Your round has <strong>{questionCount} questions</strong> with a gentle
            3-second countdown before Question 1 and <strong>{seconds} seconds</strong> per question.
          </>
        )}
      </p>

      <button
        type="button"
        className={`btn-primary${isTest ? " btn-primary--exam" : ""}`}
        onClick={onStartRound}
      >
        {isTest ? "Start Official Check" : "Start Practice"}
      </button>

      <button type="button" className="btn-ghost" onClick={onCancel}>
        ← Back to start
      </button>
    </section>
  );
}
