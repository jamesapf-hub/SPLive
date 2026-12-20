import { MTC_TIME_LIMIT_MS, type MtcQuestion } from "../lib/mtc";

interface QuestionCardProps {
  question: MtcQuestion;
  questionNumber: number;
  totalQuestions: number;
  remainingMs: number;
  input: string;
  examLook: boolean;
  hideKeypad: boolean;
  isWarmup: boolean;
  untimed?: boolean;
  onDigit: (digit: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
}

const KEY_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function QuestionCard({
  question,
  questionNumber,
  totalQuestions,
  remainingMs,
  input,
  examLook,
  hideKeypad,
  isWarmup,
  untimed = false,
  onDigit,
  onBackspace,
  onSubmit,
}: QuestionCardProps) {
  const fraction = Math.max(0, Math.min(1, remainingMs / MTC_TIME_LIMIT_MS));
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const tone = remainingMs > 4000 ? "green" : remainingMs > 2000 ? "amber" : "red";

  return (
    <section
      className={`card question-card${examLook ? " card--exam" : " card--rainbow"}`}
      aria-label={`${isWarmup ? "Practice " : ""}Question ${questionNumber} of ${totalQuestions}`}
    >
      {isWarmup && (
        <div className="warmup-banner" role="status">
          Practice question {questionNumber} of {totalQuestions} — doesn&rsquo;t count
        </div>
      )}

      <div className="top-bar">
        <div className={examLook ? "q-label q-label--exam" : "q-label"}>
          {isWarmup ? "Warm-up" : "Question"} <span>{questionNumber}</span> of {totalQuestions}
        </div>

        {untimed ? (
          <div className="pill pill--soft" aria-label="Untimed practice">
            Untimed
          </div>
        ) : examLook ? (
          <div className="exam-timer" aria-live="off" aria-label={`Time remaining: ${secondsLeft} seconds`}>
            Time remaining: {secondsLeft}s
          </div>
        ) : (
          <div
            className={`timer-pill timer-pill--${tone}`}
            aria-live="off"
            aria-label={`${secondsLeft} seconds left`}
          >
            {secondsLeft}s
          </div>
        )}
      </div>

      {!examLook && !untimed && (
        <div className="progress-track" aria-hidden="true">
          <div
            className={`progress-fill progress-fill--${tone}`}
            style={{ width: `${fraction * 100}%` }}
          />
        </div>
      )}

      <div className={`mtc-body${hideKeypad ? "" : " mtc-body--split"}`}>
        <div className="mtc-left">
          <div className={`equation-box${examLook ? " equation-box--exam" : ""}`}>
            <span className="eq-num">{question.left}</span>
            <span className={`eq-op${examLook ? " eq-op--exam" : ""}`} aria-hidden="true">×</span>
            <span className="sr-only">times</span>
            <span className="eq-num">{question.right}</span>
            <span className={`eq-equals${examLook ? " eq-equals--exam" : ""}`}>=</span>
            <div
              className={`answer-slot${examLook ? " answer-slot--exam" : ""}${
                input.length === 0 ? " answer-slot--empty" : ""
              }`}
              role="status"
              aria-live="polite"
              aria-label={input.length > 0 ? `Your answer: ${input}` : "Enter your answer"}
            >
              {input.length > 0 ? input : examLook ? "" : "?"}
            </div>
          </div>
          {hideKeypad && (
            <p className="exam-kb-hint">Type your answer on the keyboard, then press Enter.</p>
          )}
        </div>

        {!hideKeypad && (
          <div className="mtc-right">
            <div className="keypad" role="group" aria-label="Number keypad">
              {KEY_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className={`key-btn${examLook ? " key-btn--exam" : ""}`}
                  onClick={() => onDigit(digit)}
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                className={`key-btn${examLook ? " key-btn--exam" : " key-btn--back"}`}
                onClick={onBackspace}
                aria-label="Backspace"
              >
                ⌫
              </button>

              <button
                type="button"
                className={`key-btn${examLook ? " key-btn--exam" : ""}`}
                onClick={() => onDigit("0")}
              >
                0
              </button>

              <button
                type="button"
                className={`key-btn${examLook ? " key-btn--exam key-btn--exam-enter" : " key-btn--enter"}`}
                onClick={onSubmit}
                aria-label="Enter answer"
              >
                {examLook ? "Enter" : "↵"}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
