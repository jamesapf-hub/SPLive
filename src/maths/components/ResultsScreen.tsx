import { QuizResultsView } from "../../shared/QuizResultsView";
import { summarizeResults, type MtcMode, type QuestionResult } from "../lib/mtc";

interface ResultsScreenProps {
  mode: MtcMode;
  results: QuestionResult[];
  trickyCount: number;
  onPracticeTricky: () => void;
  onOpenHeatmap: () => void;
  onPlayAgain: () => void;
}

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
  const summary = summarizeResults(results);
  const metaParts = [`${summary.percentage}%`, `Avg ${formatSeconds(summary.averageMs)}`];
  if (summary.timedOutCount > 0) metaParts.push(`${summary.timedOutCount} time up`);

  return (
    <QuizResultsView
      ariaLabel="Results"
      headerTitle={mode === "test" ? "Times Tables Check" : "Times Tables Practice"}
      score={summary.score}
      total={summary.total}
      accent="#0D9488"
      heading={summary.message}
      metaLine={metaParts.join(" · ")}
      items={results.map((result, idx) => {
        const { question, correct, userAnswer, timedOut, elapsedMs } = result;
        return {
          id: `${question.left}x${question.right}-${idx}`,
          label: `Q${idx + 1}`,
          prompt: `${question.left} × ${question.right}`,
          ok: correct,
          answer: timedOut ? `${userAnswer} (buzzer)` : String(userAnswer),
          userAnswer: userAnswer === null ? "Time up" : String(userAnswer),
          expectedAnswer: String(question.answer),
          trailing: <span className="qrv-row-time">{formatSeconds(elapsedMs)}</span>,
        };
      })}
      primaryLabel="Back to Start"
      onPrimary={onPlayAgain}
      extraButton={
        trickyCount > 0
          ? {
              label: `Practise ${trickyCount} tricky`,
              onClick: onPracticeTricky,
              tone: "coral",
            }
          : undefined
      }
      secondaryExtraButton={{ label: "View Heat Map", onClick: onOpenHeatmap }}
      certificate={{
        title: mode === "test" ? "Year 4 Times Tables Check" : "Times Tables Practice",
        scoreText: `${summary.score} / ${summary.total} (${summary.percentage}%)`,
        subtitle: `Average time: ${formatSeconds(summary.averageMs)}`,
      }}
    />
  );
}
