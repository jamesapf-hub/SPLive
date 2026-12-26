import { AlienSvg } from "../english/phonics/AlienSvg";
import { SoundWord } from "../english/phonics/PhonicsCardDisplay";
import { QuickMathsVisual, hasQuickMathsVisual } from "../maths/quick/VisualMathsSvg";
import { DiagramSvg } from "../maths/year6/components/DiagramSvg";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import type { Y6DiagramSpec } from "../maths/year6/types";
import { A11yBar } from "../shared/A11yBar";
import { PageHeader } from "../shared/PageHeader";
import { CelebrationEffect } from "../shared/WellDone";
import type { TvGroupQuestionPayload, TvScreenState } from "./protocol";

export function isGroupTvScreen(screen: TvScreenState): boolean {
  return (
    screen.kind === "family_handoff" ||
    screen.kind === "family_question" ||
    screen.kind === "family_results" ||
    screen.kind === "class_question" ||
    screen.kind === "class_results"
  );
}

function GroupQuestionVisuals({ question }: { question: TvGroupQuestionPayload }) {
  const sentenceParts = question.sentenceWithBlank ? question.sentenceWithBlank.split("_____") : null;
  const hasVisual = hasQuickMathsVisual(question);

  return (
    <>
      <div className="tv-y6-prompt" style={{ margin: "0 auto" }}>
        <MathDisplay text={question.prompt} />
      </div>

      {question.context && (
        <div
          className="gps-context-box"
          style={{ maxWidth: 860, margin: "0 auto", fontSize: "clamp(1.05rem, 2.5dvh, 1.65rem)" }}
        >
          {question.context}
        </div>
      )}

      {sentenceParts && (
        <div className="tv-sentence-box" style={{ margin: "0 auto" }}>
          {sentenceParts.map((part, idx) => (
            <span key={idx}>
              {part}
              {idx < sentenceParts.length - 1 && <span className="blank-line" aria-label="blank" />}
            </span>
          ))}
        </div>
      )}

      {hasVisual && (
        <div className="y6-diagram-box" style={{ maxWidth: 440, margin: "0 auto" }}>
          <QuickMathsVisual q={question} />
        </div>
      )}

      {Boolean(question.diagram) && (
        <div className="y6-diagram-box" style={{ maxWidth: 440, margin: "0 auto" }}>
          <DiagramSvg spec={question.diagram as Y6DiagramSpec} />
        </div>
      )}

      {question.phonicsWord && (
        <div className="tv-phonics-stage">
          {question.phonicsWord.isAlien && (
            <div className="tv-alien-wrap">
              <AlienSvg variant={question.phonicsWord.alienVariant ?? 0} />
            </div>
          )}
          <SoundWord
            word={question.phonicsWord.word}
            graphemes={question.phonicsWord.graphemes}
            showButtons={question.phonicsWord.showButtons}
          />
        </div>
      )}
    </>
  );
}

interface TvGroupScreensProps {
  screen: TvScreenState;
  compact?: boolean;
}

export function TvGroupScreens({ screen, compact = false }: TvGroupScreensProps) {
  const cardCls = `card card--rainbow tv-group-card${compact ? " tv-group-card--compact" : " tv-content-card tv-center-block"}`;

  if (screen.kind === "family_handoff") {
    return (
      <section className={cardCls} aria-label={`${screen.activePlayer.name}'s turn`}>
        <div className="top-bar" style={{ width: "100%" }}>
          <span className="pill pill--soft">
            {screen.mode === "coop" ? "Family Team" : "Family Quiz"}
          </span>
          <span className="q-label">
            Round {screen.roundNumber}/{screen.totalRounds}
          </span>
          <div className="top-right">
            <span className="pill pill--soft">
              {screen.mode === "coop"
                ? `Team: ${screen.teamScore}/${screen.teamTotal}`
                : `Turn ${screen.turnNumber}/${screen.totalTurns}`}
            </span>
            {compact && <A11yBar allowReadAloud={false} />}
          </div>
        </div>

        <div className="tv-handoff-stage">
          <span className="tv-handoff-avatar" aria-hidden="true">
            {screen.activePlayer.emoji}
          </span>
          <h2 className="tv-handoff-title">{screen.activePlayer.name}&apos;s Turn!</h2>
          <span
            className="badge"
            style={{
              backgroundColor: screen.activePlayer.accent,
              color: "#FFFFFF",
              fontSize: "1rem",
              padding: "6px 16px",
            }}
          >
            {screen.activePlayer.yearLabel} Question
          </span>
        </div>

        <div className="tv-scoreboard-wrap">
          {screen.players.map((p) => {
            const active = p.id === screen.activePlayer.id;
            return (
              <span
                key={p.id}
                className={`tv-score-chip${active ? " tv-score-chip--active" : ""}`}
                style={{ borderColor: active ? p.accent : undefined }}
              >
                <span>{p.emoji}</span>
                <span>{p.name}</span>
                <span style={{ color: p.accent }}>{p.score}</span>
              </span>
            );
          })}
        </div>
      </section>
    );
  }

  if (screen.kind === "family_question") {
    return (
      <section className={cardCls} aria-label={`Turn ${screen.turnNumber} of ${screen.totalTurns}`}>
        <div className="top-bar" style={{ width: "100%" }}>
          <span
            className="pill pill--soft"
            style={{ borderColor: screen.activePlayer.accent, color: screen.activePlayer.accent }}
          >
            {screen.activePlayer.emoji} {screen.activePlayer.name} • {screen.activePlayer.yearLabel}
          </span>
          <span className="q-label">
            Turn {screen.turnNumber}/{screen.totalTurns}
          </span>
          <div className="top-right">
            <span className="pill pill--soft">
              {screen.mode === "coop"
                ? `Team: ${screen.teamScore}/${screen.teamTotal}`
                : `${screen.activePlayer.score} ${screen.activePlayer.score === 1 ? "pt" : "pts"}`}
            </span>
            {compact && <A11yBar allowReadAloud={false} />}
          </div>
        </div>

        <GroupQuestionVisuals question={screen.question} />

        {!compact && screen.question.choices && !screen.checked && (
          <div className="y6-choices y6-choices--grid" style={{ maxWidth: 780, margin: "0 auto", width: "100%" }}>
            {screen.question.choices.map((c) => (
              <div key={c} className="y6-choice-btn y6-choice-btn--center" style={{ pointerEvents: "none" }}>
                <MathDisplay text={c} />
              </div>
            ))}
          </div>
        )}

        {!screen.checked && screen.inputDisplay && (
          <div className="tv-answer-echo">
            <MathDisplay text={screen.inputDisplay} />
          </div>
        )}

        {screen.checked && (
          <div
            className={`feedback ${screen.checked.correct ? "feedback--correct" : "feedback--wrong"}`}
            style={{ maxWidth: 820, margin: "0 auto", width: "100%" }}
          >
            <div className="feedback-head">
              <span className={`feedback-badge${screen.checked.correct ? "" : " feedback-badge--wrong"}`}>
                {screen.checked.correct ? (
                  `🎉 Well done, ${screen.activePlayer.name}!`
                ) : (
                  <>
                    Answer: <MathDisplay text={screen.checked.expectedAnswer} />
                  </>
                )}
              </span>
            </div>
            {screen.checked.explanation && (
              <p className="y6-explanation">
                <MathDisplay text={screen.checked.explanation} />
              </p>
            )}
          </div>
        )}
      </section>
    );
  }

  if (screen.kind === "family_results") {
    const sorted = [...screen.players].sort((a, b) => b.score - a.score);
    const topScore = sorted[0]?.score ?? 0;
    const isCoop = screen.mode === "coop";
    const pct = screen.teamTotal > 0 ? Math.round((screen.teamScore / screen.teamTotal) * 100) : 0;

    return (
      <section className={cardCls} aria-label="Family Quiz results">
        <CelebrationEffect score={screen.teamScore} total={screen.teamTotal} />
        {compact && <PageHeader />}
        <div className="results-header">
          <span className="badge badge--amber">
            {isCoop ? "Family Team Result" : "Family Quiz Night"}
          </span>
          <div className="score-ring">
            <span className="score-main">{screen.teamScore}</span>
            <span className="score-total">/ {screen.teamTotal}</span>
          </div>
          <span className="pill pill--mint">{pct}%</span>
        </div>

        <div className="tv-podium-list">
          {sorted.map((p) => {
            const isLeader = !isCoop && p.score === topScore && topScore > 0;
            return (
              <div
                key={p.id}
                className="tv-podium-card"
                style={{ borderColor: isLeader ? "#F59E0B" : p.accent }}
              >
                <span style={{ fontSize: "2.2rem", lineHeight: 1 }} aria-hidden="true">
                  {isLeader ? "🏆 " : ""}
                  {p.emoji}
                </span>
                <strong style={{ fontSize: "1.1rem" }}>{p.name}</strong>
                <span className="pill pill--soft" style={{ fontSize: "0.78rem" }}>
                  {p.yearLabel}
                </span>
                <span style={{ fontSize: "1.35rem", fontWeight: 900, color: p.accent }}>
                  {p.score} / {p.turns}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  if (screen.kind === "class_question") {
    const pct = screen.timerSec > 0 ? Math.max(0, Math.min(100, (screen.remainingSec / screen.timerSec) * 100)) : 0;
    const fillCls =
      screen.remainingSec <= 0
        ? "tv-timer-fill tv-timer-fill--urgent"
        : screen.remainingSec <= 5
          ? "tv-timer-fill tv-timer-fill--warn"
          : "tv-timer-fill";

    return (
      <section className={cardCls} aria-label={`Class Round Question ${screen.questionNumber}`}>
        <div className="top-bar" style={{ width: "100%" }}>
          <span className="pill pill--soft">
            {screen.yearLabel} • {screen.topicLabel}
          </span>
          <span className="q-label">
            Q{screen.questionNumber}/{screen.totalQuestions}
          </span>
          <div className="top-right">
            <span className={`pill${screen.timerSec > 0 && screen.remainingSec <= 5 ? " timer-pill--red" : " pill--soft"}`}>
              {screen.timerSec > 0 ? `${screen.remainingSec}s` : "Class Round"}
            </span>
            {compact && <A11yBar allowReadAloud={false} />}
          </div>
        </div>

        {screen.timerSec > 0 && (
          <div className="tv-timer-track" role="progressbar" aria-valuenow={screen.remainingSec} aria-valuemax={screen.timerSec}>
            <div className={fillCls} style={{ width: `${pct}%` }} />
          </div>
        )}

        <GroupQuestionVisuals question={screen.question} />

        {screen.question.choices && (
          <div className="y6-choices y6-choices--grid" style={{ maxWidth: 820, margin: "0 auto", width: "100%" }}>
            {screen.question.choices.map((c) => {
              const isOk = screen.revealed && c === screen.question.expectedAnswer;
              return (
                <div
                  key={c}
                  className={`y6-choice-btn y6-choice-btn--center${isOk ? " gps-choice-btn--ok" : ""}`}
                  style={{ pointerEvents: "none" }}
                >
                  {isOk && <span className="y6-choice-check">✓</span>}
                  <MathDisplay text={c} />
                </div>
              );
            })}
          </div>
        )}

        {screen.revealed ? (
          <div className="tv-reveal-banner" role="status">
            <div style={{ fontSize: "0.85rem", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Answer
            </div>
            <div className="tv-reveal-answer">
              <MathDisplay text={screen.question.expectedAnswer} />
            </div>
            {screen.question.explanation && (
              <p className="y6-explanation" style={{ marginTop: 6 }}>
                <MathDisplay text={screen.question.explanation} />
              </p>
            )}
          </div>
        ) : (
          <div style={{ textAlign: "center", fontWeight: 800, color: "var(--ink-muted)" }}>
            Write your answer on your whiteboard — 3, 2, 1, show me!
          </div>
        )}

        {screen.scoringMode === "class" && (
          <div className="tv-scoreboard-wrap">
            <span className="tv-score-chip" style={{ borderColor: "#10B981" }}>
              🏫 Class Score: <strong style={{ color: "#059669" }}>{screen.classCorrect}</strong>
            </span>
          </div>
        )}

        {screen.scoringMode === "tables" && (
          <div className="tv-table-grid">
            {screen.tableScores.map((t) => (
              <div key={t.id} className="tv-table-card" style={{ borderColor: t.color }}>
                <span style={{ color: t.color, fontSize: "0.9rem" }}>{t.label}</span>
                <span style={{ fontSize: "1.45rem", fontWeight: 900 }}>{t.score}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  if (screen.kind !== "class_results") return null;

  // class_results
  return (
    <section className={cardCls} aria-label="Class Round finished">
      <CelebrationEffect score={screen.totalQuestions} total={screen.totalQuestions} />
      {compact && <PageHeader />}
      <div className="results-header">
        <span className="badge badge--mint">
          {screen.yearLabel} • {screen.topicLabel}
        </span>
        <div className="score-ring">
          <span className="score-main">
            {screen.scoringMode === "class" ? screen.classCorrect : screen.totalQuestions}
          </span>
          <span className="score-total">
            {screen.scoringMode === "class" ? "pts" : "Qs"}
          </span>
        </div>
        <span className="pill pill--soft">Great teamwork!</span>
      </div>

      {screen.scoringMode === "tables" && (
        <div className="tv-table-grid" style={{ maxWidth: 760, margin: "0 auto" }}>
          {screen.tableScores.map((t) => (
            <div key={t.id} className="tv-table-card" style={{ borderColor: t.color, padding: "14px 10px" }}>
              <span style={{ color: t.color, fontSize: "1rem" }}>{t.label} Table</span>
              <span style={{ fontSize: "2rem", fontWeight: 900 }}>{t.score}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
