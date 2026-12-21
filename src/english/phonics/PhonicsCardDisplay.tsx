import type { GpcFlashcard, SuffixWord } from "./phaseData";

export function SoundWord({
  word,
  graphemes,
  showButtons,
}: {
  word: string;
  graphemes: string[];
  showButtons: boolean;
}) {
  if (!showButtons) {
    return <div className="phonics-big-word">{word}</div>;
  }
  const hasSplit = graphemes.some((g) => g.includes("_"));
  return (
    <div className="phonics-big-word phonics-big-word--buttons" aria-label={word}>
      {graphemes.map((g, i) => {
        const isSplit = g.includes("_");
        const clean = g.replace("_e", "–e");
        const isDigraph = !isSplit && clean.length >= 2;
        return (
          <span key={`${g}-${i}`} className="phonics-g-unit">
            <span className="phonics-g-text">{isSplit ? clean.slice(0, 1) : clean}</span>
            <span
              className={
                isDigraph ? "phonics-bar" : isSplit ? "phonics-bar phonics-bar--split" : "phonics-dot"
              }
              aria-hidden="true"
            />
          </span>
        );
      })}
      {hasSplit && <span className="phonics-split-note">({word})</span>}
    </div>
  );
}

export function TrickyWordDisplay({ word }: { word: string }) {
  return (
    <>
      <div className="phonics-big-word">{word}</div>
      <p className="phonics-tip">Read on sight — cannot be sounded out</p>
    </>
  );
}

export function SuffixWordDisplay({
  entry,
  showBreakdown,
}: {
  entry: SuffixWord;
  showBreakdown: boolean;
}) {
  if (!showBreakdown) {
    return <div className="phonics-big-word">{entry.word}</div>;
  }
  return (
    <>
      <div className="phonics-big-word phonics-suffix-word" aria-label={entry.word}>
        <span className="phonics-suffix-root">{entry.root}</span>
        <span className="phonics-suffix-plus" aria-hidden="true">+</span>
        <span className="phonics-suffix-part">-{entry.suffix}</span>
      </div>
      <p className="phonics-split-note">({entry.word})</p>
      <p className="phonics-tip">{entry.ruleTip}</p>
    </>
  );
}

export function FlashcardDisplay({
  card,
  revealed,
  onToggleReveal,
  onPlayExample,
}: {
  card: GpcFlashcard;
  revealed: boolean;
  onToggleReveal: () => void;
  onPlayExample: (url: string) => void;
}) {
  return (
    <>
      <div className="phonics-flashcard-grapheme">{card.grapheme}</div>
      {!revealed ? (
        <button type="button" className="sub-chip phonics-flashcard-reveal" onClick={onToggleReveal}>
          Tap to show tip &amp; example
        </button>
      ) : (
        <div className="phonics-flashcard-info">
          <p className="phonics-tip">{card.tip}</p>
          <div className="phonics-flashcard-example">
            <span>
              Example: <strong>{card.exampleWord}</strong>
            </span>
            <button
              type="button"
              className="sub-chip"
              onClick={() => onPlayExample(card.exampleAudioUrl)}
            >
              🔊 Hear example
            </button>
          </div>
        </div>
      )}
    </>
  );
}
