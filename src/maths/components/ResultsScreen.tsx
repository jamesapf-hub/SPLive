import { useState, type CSSProperties } from "react";
import { CertificateModal } from "../../shared/CertificateModal";
import { FireworksBurst } from "../../shared/WellDone";
import { summarizeResults, type MtcMode, type QuestionResult } from "../lib/mtc";

interface ResultsScreenProps {
  mode: MtcMode;
  results: QuestionResult[];
  trickyCount: number;
  onPracticeTricky: () => void;
  onOpenHeatmap: () => void;
  onPlayAgain: () => void;
}

const CONFETTI_COLORS = ["#3B82F6", "#FACC15", "#10B981", "#F43F5E", "#8B5CF6", "#FB923C"];

const CONFETTI_PIECES = Array.from({ length: 32 }, (_, idx) => {
  const left = (idx * 29) % 100;
  const delay = ((idx * 17) % 18) / 10;
  const drift = (idx % 2 === 0 ? 1 : -1) * (20 + ((idx * 13) % 60));
  const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
  return { id: idx, left, delay, drift, color };
});

function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

export function ResultsScreen({
  mode,
  results,
  trickyCount,
  onPracticeTricky,
  onOpenHeatmap,
  onPlayAgain,
}: ResultsScreenProps) {
  const [showCert, setShowCert] = useState(false);
  const summary = summarizeResults(results);

  return (
    <>
      <FireworksBurst show={summary.total > 0 && summary.score === summary.total} />
      {summary.showConfetti && (
        <div className="confetti-layer" aria-hidden="true">
          {CONFETTI_PIECES.map((piece) => (
            <span
              key={piece.id}
              className="confetti-piece"
              style={
                {
                  left: `${piece.left}%`,
                  backgroundColor: piece.color,
                  animationDelay: `${piece.delay}s`,
                  "--drift": `${piece.drift}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      <section className="card card--rainbow card--results" aria-label="Results">
        <div className="results-header">
          <span className="badge">
            {mode === "test" ? "Official Test Complete" : "Practice Complete"}
          </span>

          <div className="score-ring" aria-label={`Score ${summary.score} out of ${summary.total}`}>
            <span className="score-main">{summary.score}</span>
            <span className="score-total">/ {summary.total}</span>
          </div>

          <h2 className="results-message">{summary.message}</h2>

          <div className="info-pills">
            <span className="pill pill--mint">{summary.percentage}% accuracy</span>
            <span className="pill">Avg {formatSeconds(summary.averageMs)}</span>
            {summary.timedOutCount > 0 && (
              <span className="pill pill--coral">{summary.timedOutCount} time up</span>
            )}
          </div>
        </div>

        <div className="results-list" role="list" aria-label="Question breakdown">
          {results.map((result, idx) => {
            const { question, correct, userAnswer, timedOut, elapsedMs } = result;
            const statusText = correct
              ? `✓ ${userAnswer}`
              : userAnswer === null
                ? `Time up • ${question.answer}`
                : `${userAnswer} → ${question.answer}`;

            return (
              <div
                key={`${question.left}x${question.right}-${idx}`}
                role="listitem"
                className={`result-row result-row--mtc ${
                  correct ? "result-row--correct" : "result-row--wrong"
                }`}
              >
                <span className="result-num">{idx + 1}</span>
                <span className="result-eq">
                  {question.left} × {question.right}
                </span>
                <span
                  className={`result-answer ${correct ? "result-answer--ok" : "result-answer--bad"}`}
                >
                  {statusText}
                  {correct && timedOut ? " (at buzzer)" : ""}
                </span>
                <span className="result-time">{formatSeconds(elapsedMs)}</span>
              </div>
            );
          })}
        </div>

        <div className="results-actions">
          {trickyCount > 0 && (
            <button type="button" className="btn-primary btn-primary--coral" onClick={onPracticeTricky}>
              Practise {trickyCount} tricky
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
            🖨 Print Certificate
          </button>
          <button type="button" className="btn-secondary" onClick={onOpenHeatmap}>
            View Heat Map
          </button>
          <button type="button" className="btn-primary" onClick={onPlayAgain}>
            Back to Start
          </button>
        </div>

        {showCert && (
          <CertificateModal
            title={mode === "test" ? "Year 4 Times Tables Check" : "Times Tables Practice"}
            scoreText={`${summary.score} / ${summary.total} (${summary.percentage}%)`}
            subtitle={`Average time: ${formatSeconds(summary.averageMs)}`}
            onClose={() => setShowCert(false)}
          />
        )}
      </section>
    </>
  );
}
