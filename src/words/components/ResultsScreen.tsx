import { QuizResultsView } from "../../shared/QuizResultsView";
import type { YearLevel } from "../data";
import { summarizeRound, type WordAttempt, type WordsSessionMode } from "../lib/game";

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
  const metaParts = [`${summary.percentage}%`];
  if (summary.hintsUsed > 0) metaParts.push(`${summary.hintsUsed} hints`);

  return (
    <QuizResultsView
      ariaLabel="Results"
      headerTitle={`Year ${year} · ${sessionMode === "test" ? "Spelling Test" : "Spelling Practice"}`}
      score={summary.score}
      total={summary.total}
      accent="#059669"
      heading={summary.message}
      metaLine={metaParts.join(" · ")}
      items={attempts.map((item, idx) => ({
        id: `${item.entry.id}-${idx}`,
        label: `Q${idx + 1}`,
        prompt: item.entry.word,
        ok: item.correct,
        answer: item.entry.word,
        userAnswer: item.typed || "(blank)",
        expectedAnswer: item.entry.word,
        trailing: speechSupported ? (
          <button
            type="button"
            className="btn-icon"
            style={{ width: 26, height: 26, fontSize: "0.75rem" }}
            aria-label={`Hear ${item.entry.word}`}
            onClick={() => onSpeakWord(item.entry.word)}
          >
            🔊
          </button>
        ) : undefined,
      }))}
      primaryLabel={`Back to Year ${year}`}
      onPrimary={onBackToStart}
      onRetry={onPlayAgain}
      retryLabel={sessionMode === "test" ? "Retake" : "Retry"}
      extraButton={
        summary.missedEntries.length > 0
          ? {
              label: `Practise ${summary.missedEntries.length} tricky`,
              onClick: onPracticeMissed,
              tone: "coral",
            }
          : undefined
      }
      certificate={{
        title: `Year ${year} Spelling`,
        scoreText: `${summary.score} / ${summary.total} (${summary.percentage}%)`,
      }}
    />
  );
}
