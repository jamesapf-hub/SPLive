import { useEffect, useRef } from "react";
import type { WordEntry } from "../data";

interface TestCardProps {
  entry: WordEntry;
  wordNumber: number;
  totalWords: number;
  typed: string;
  isDictating: boolean;
  soundEnabled: boolean;
  onChangeTyped: (value: string) => void;
  onToggleSound: () => void;
  onReplayDictation: () => void;
  onSubmitWord: () => void;
  onBack: () => void;
}

/**
 * Official KS2 SATs Paper 2-style spelling card:
 * sentence with a single blank line only — no picture, no clue, no letter-count giveaway,
 * no hints, and no instant right/wrong feedback until the end of the 20-word test.
 */
export function TestCard({
  entry,
  wordNumber,
  totalWords,
  typed,
  isDictating,
  soundEnabled,
  onChangeTyped,
  onToggleSound,
  onReplayDictation,
  onSubmitWord,
  onBack,
}: TestCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sentenceParts = entry.sentence.split("_____");
  const isLast = wordNumber >= totalWords;

  useEffect(() => {
    inputRef.current?.focus();
  }, [entry.id]);

  return (
    <section
      className="card card--test-paper practice-card"
      aria-label={`Spelling test word ${wordNumber} of ${totalWords}`}
    >
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <span className="q-label">
          Q{wordNumber}/{totalWords}
        </span>
        <div className="top-right">
          <button
            type="button"
            className="btn-icon"
            aria-label={soundEnabled ? "Mute dictation" : "Unmute dictation"}
            onClick={onToggleSound}
          >
            {soundEnabled ? "🔊" : "🔇"}
          </button>
        </div>
      </div>

      <div className="audio-row">
        <button
          type="button"
          className="chip chip--dictation"
          onClick={onReplayDictation}
        >
          {isDictating ? "🔊 Listening…" : "🔊 Replay dictation"}
        </button>
      </div>

      <div className="prompt-block">
        <p className="sentence-text sentence-text--test">
          {sentenceParts[0]}
          <span className="blank-line blank-line--test" aria-label="blank">
            &nbsp;
          </span>
          {sentenceParts[1] ?? ""}
        </p>
      </div>

      <form
        className="typing-form"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitWord();
        }}
      >
        <label htmlFor="test-spelling-input" className="sr-only">
          Write the missing word
        </label>
        <input
          ref={inputRef}
          id="test-spelling-input"
          type="text"
          className="word-input word-input--test"
          value={typed}
          onChange={(e) => onChangeTyped(e.target.value.replace(/[^a-zA-Z' -]/g, ""))}
          placeholder="Write the missing word…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint={isLast ? "done" : "next"}
        />

        <button type="submit" className="btn-primary btn-primary--exam" style={{ maxWidth: "none" }}>
          {isLast ? "Finish test →" : "Next word →"}
        </button>
      </form>
    </section>
  );
}
