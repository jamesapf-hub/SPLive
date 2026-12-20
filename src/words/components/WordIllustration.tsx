import type { WordEntry } from "../data/types";
import { WORD_ILLUSTRATIONS } from "../illustrations";
import { PALETTE_BG } from "../illustrations/palette";

interface WordIllustrationProps {
  entry: WordEntry;
  size?: "full" | "mini";
}

export function WordIllustration({ entry, size = "full" }: WordIllustrationProps) {
  const renderArt = WORD_ILLUSTRATIONS[entry.id];
  const bg = PALETTE_BG[entry.palette];

  return (
    <div
      className={`art-frame art-frame--${size}`}
      style={{ backgroundColor: bg }}
    >
      <svg
        viewBox="0 0 240 160"
        className="art-svg"
        role="img"
        aria-label={entry.alt}
      >
        <rect width={240} height={160} fill={bg} />
        {renderArt ? (
          renderArt()
        ) : (
          <g aria-hidden="true" opacity="0.35">
            <circle cx={120} cy={80} r={42} fill="#FFFFFF" />
            <circle cx={120} cy={80} r={22} fill={bg} />
          </g>
        )}
      </svg>
    </div>
  );
}
