import type { CSSProperties } from "react";
import type { YearLevel } from "../data";
import { summarizeRound, type WordAttempt, type WordsSessionMode } from "../lib/game";
import { WordIllustration } from "./WordIllustration";

interface ResultsScreenProps {
  year: YearLevel;
  sessionMode: WordsSessionMode;
  attempts: WordAttempt[];
  speechSupported: boolean;
  onSpeakWord: (word: string) => void;
  onPracticeMissed: () => void;
  onPlayAgain: () => void;
  onBackToStart: () => void;
}

const CONFETTI_COLORS = ["#3B82F6", "#FACC15", "#10B981", "#F43F5E", "#8B5CF6", "#FB923C"];

const CONFETTI_PIECES = Array.from({ length: 30 }, (_, idx) => {
  const left = (idx * 31) % 100;
  const delay = ((idx * 13) % 16) / 10;
  const drift = (idx % 2 === 0 ? 1 : -1) * (18 + ((idx * 11) % 52));
  const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
  return { id: idx, left, delay, drift, color };
});

export function ResultsScreen({
  year,
  sessionMode,
  attempts,
  speechSupported,
  onSpeakWord,
  onPracticeMissed,
  onPlayAgain,
  onBackToStart,
}: ResultsScreenProps) {
  const summary = summarizeRound(attempts);

  return (
    <>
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
            Year {year} • {sessionMode === "test" ? "Official Test Complete" : "Practice Complete"}
          </span>
          <div className="score-ring" aria-label={`Score ${summary.score} out of ${summary.total}`}>
            <span className="score-main">{summary.score}</span>
            <span className="score-total">/ {summary.total}</span>
          </div>
          <h2 className="results-message">{summary.message}</h2>
          <div className="info-pills">
            <span className="pill pill--mint">{summary.percentage}% accuracy</span>
            {summary.hintsUsed > 0 && (
              <span className="pill">{summary.hintsUsed} hints used</span>
            )}
          </div>
        </div>

        <div className="results-list" role="list" aria-label="Word breakdown">
          {attempts.map((item, idx) => (
            <div
              key={`${item.entry.id}-${idx}`}
              role="listitem"
              className={`result-row ${item.correct ? "result-row--correct" : "result-row--wrong"}`}
            >
              <WordIllustration entry={item.entry} size="mini" />
              <div className="result-word-info">
                <span className="result-target">{item.entry.word}</span>
                {!item.correct && (
                  <span className="result-typed">
                    You typed: {item.typed || "(blank)"}
                  </span>
                )}
              </div>
              <span
                className={`result-status ${item.correct ? "result-status--ok" : "result-status--bad"}`}
              >
                {item.correct ? "✓" : "✕"}
              </span>
              {speechSupported && (
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`Hear ${item.entry.word}`}
                  onClick={() => onSpeakWord(item.entry.word)}
                >
                  🔊
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="results-actions">
          {summary.missedEntries.length > 0 && (
            <button type="button" className="btn-primary btn-primary--coral" onClick={onPracticeMissed}>
              Practise {summary.missedEntries.length} tricky
            </button>
          )}
          <button type="button" className="btn-primary" onClick={onPlayAgain}>
            {sessionMode === "test" ? "Retake Official Test" : "Practice again"}
          </button>
          <button type="button" className="btn-secondary" onClick={onBackToStart}>
            Back to Year {year}
          </button>
        </div>
      </section>
    </>
  );
}
