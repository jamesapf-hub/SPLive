import { useEffect, useRef } from "react";
import { A11yBar } from "../../shared/A11yBar";
import type { WordEntry } from "../data";
import { computeLetterDiff } from "../lib/game";
import { WordIllustration } from "./WordIllustration";

export type CardFeedback =
  | { state: "typing" }
  | { state: "correct"; typed: string }
  | { state: "wrong"; typed: string };

interface PracticeCardProps {
  entry: WordEntry;
  wordNumber: number;
  totalWords: number;
  typed: string;
  revealedIndices: number[];
  feedback: CardFeedback;
  soundEnabled: boolean;
  speechSupported: boolean;
  showPicture: boolean;
  allowPicture?: boolean;
  onToggleShowPicture: () => void;
  onChangeTyped: (value: string) => void;
  onToggleSound: () => void;
  onSpeakWord: (slow?: boolean) => void;
  onSpeakSentence: () => void;
  onHint: () => void;
  onCheck: () => void;
  onTryAgain: () => void;
  onNext: () => void;
  onBack: () => void;
}

export function PracticeCard({
  entry,
  wordNumber,
  totalWords,
  typed,
  revealedIndices,
  feedback,
  soundEnabled,
  speechSupported,
  showPicture,
  allowPicture = true,
  onToggleShowPicture,
  onChangeTyped,
  onToggleSound,
  onSpeakWord,
  onSpeakSentence,
  onHint,
  onCheck,
  onTryAgain,
  onNext,
  onBack,
}: PracticeCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const progressPct = Math.round(
    ((wordNumber - (feedback.state === "typing" ? 1 : 0)) / totalWords) * 100
  );
  const diffCells =
    feedback.state === "wrong" ? computeLetterDiff(feedback.typed, entry.word) : [];
  const allHintsRevealed = revealedIndices.length >= entry.word.length;

  useEffect(() => {
    if (feedback.state === "typing") {
      inputRef.current?.focus();
    }
  }, [entry.id, feedback.state]);

  const sentenceParts = entry.sentence.split("_____");

  const renderActionButtons = () =>
    speechSupported || allowPicture ? (
      <div className={`audio-row audio-row--grid${allowPicture ? "" : " audio-row--grid-3"}`}>
        {speechSupported && (
          <>
            <button
              type="button"
              className="chip chip--audio"
              title="Say the word out loud"
              onClick={() => onSpeakWord(false)}
            >
              🔊 Say word
            </button>
            <button
              type="button"
              className="chip chip--audio"
              title="Say the word slowly"
              onClick={() => onSpeakWord(true)}
            >
              🐢 Say slowly
            </button>
            <button
              type="button"
              className="chip chip--audio"
              title="Read the whole sentence out loud"
              onClick={onSpeakSentence}
            >
              🗣️ Hear sentence
            </button>
          </>
        )}
        {allowPicture && (
          <button
            type="button"
            className={`chip chip--audio${showPicture ? " chip--audio-active" : ""}`}
            aria-pressed={showPicture}
            aria-label={showPicture ? "Hide picture clue" : "Show picture clue"}
            title={showPicture ? "Hide picture clue" : "Show picture clue"}
            onClick={onToggleShowPicture}
          >
            🖼️ Picture
          </button>
        )}
      </div>
    ) : null;

  return (
    <section
      className={`card card--rainbow practice-card${
        feedback.state === "correct"
          ? " card--answer-correct"
          : feedback.state === "wrong"
            ? " card--answer-wrong"
            : ""
      }`}
      aria-label={`Spell word ${wordNumber} of ${totalWords}`}
    >
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <span className="q-label">
          Q{wordNumber}/{totalWords}
        </span>
        <div className="top-right">
          {speechSupported && (
            <button
              type="button"
              className="btn-icon"
              aria-label={soundEnabled ? "Mute spoken words" : "Unmute spoken words"}
              onClick={onToggleSound}
            >
              {soundEnabled ? "🔊" : "🔇"}
            </button>
          )}
          <A11yBar allowReadAloud={false} />
        </div>
      </div>

      <div className="progress-track progress-track--thin" aria-hidden="true">
        <div className="progress-fill" style={{ width: `${Math.max(4, progressPct)}%` }} />
      </div>

      <div className={`practice-split${showPicture ? "" : " practice-split--no-pic"}`}>
        {showPicture && (
          <div className="practice-left">
            <WordIllustration entry={entry} size="full" />
            {renderActionButtons()}
          </div>
        )}

        <div className="practice-right">
          {!showPicture && renderActionButtons()}

          <div className="prompt-block">
            <p className="sentence-text">
              {sentenceParts[0]}
              <span
                className={`blank-line${feedback.state === "correct" ? " blank-line--correct" : ""}`}
                aria-label={feedback.state === "correct" ? entry.word : "blank"}
              >
                {feedback.state === "correct" ? entry.word : "\u00A0"}
              </span>
              {sentenceParts[1] ?? ""}
            </p>
            <p className="clue-text">{entry.clue}</p>
          </div>

          <div className="letter-row" aria-label={`${entry.word.length} letter slots`}>
            {Array.from(entry.word).map((char, idx) => {
              const typedChar = typed[idx] ?? "";
              const isHinted = revealedIndices.includes(idx);
              const diff = diffCells[idx];

              let tileClass = "letter-tile";
              let displayChar = typedChar;

              if (feedback.state === "correct") {
                tileClass += " letter-tile--correct";
                displayChar = char;
              } else if (feedback.state === "wrong" && diff) {
                if (diff.status === "match") {
                  tileClass += " letter-tile--correct";
                  displayChar = diff.actual;
                } else {
                  tileClass += " letter-tile--wrong";
                  displayChar = diff.actual || "·";
                }
              } else if (typedChar) {
                tileClass += " letter-tile--filled";
              } else if (isHinted) {
                tileClass += " letter-tile--hint";
                displayChar = char;
              }

              return (
                <span key={`${entry.id}-${idx}`} className={tileClass}>
                  {displayChar.toLowerCase()}
                </span>
              );
            })}
          </div>

          {feedback.state === "typing" ? (
            <form
              className="typing-form"
              onSubmit={(e) => {
                e.preventDefault();
                onCheck();
              }}
            >
              <label htmlFor="spelling-input" className="sr-only">
                Type the word here
              </label>
              <input
                ref={inputRef}
                id="spelling-input"
                type="text"
                className="word-input"
                value={typed}
                onChange={(e) => onChangeTyped(e.target.value.replace(/[^a-zA-Z' -]/g, ""))}
                placeholder={`Type ${entry.word.length} letters…`}
                maxLength={entry.word.length + 4}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
              />

              <div className="action-row">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={allHintsRevealed}
                  onClick={onHint}
                >
                  Hint
                </button>
                <button
                  type="submit"
                  className="btn-primary btn-primary--compact"
                  disabled={typed.trim().length === 0}
                >
                  Check
                </button>
              </div>
            </form>
          ) : feedback.state === "correct" ? (
            <div className="feedback feedback--correct" role="status" aria-live="polite">
              <div className="feedback-head">
                <span className="feedback-badge">Spot on!</span>
                <span className="feedback-word">{entry.word}</span>
              </div>
              <button type="button" className="btn-primary btn-primary--mint" onClick={onNext}>
                {wordNumber < totalWords ? "Next word →" : "See results →"}
              </button>
            </div>
          ) : (
            <div className="feedback feedback--wrong" role="status" aria-live="polite">
              <div className="feedback-head">
                <span className="feedback-badge feedback-badge--wrong">Not quite</span>
                <span className="feedback-word">{entry.word}</span>
              </div>
              <div className="action-row">
                <button type="button" className="btn-secondary" onClick={onTryAgain}>
                  Try again
                </button>
                <button type="button" className="btn-primary btn-primary--compact" onClick={onNext}>
                  {wordNumber < totalWords ? "Next →" : "Results →"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
