import { Fragment } from "react";

interface MathDisplayProps {
  text: string;
  className?: string;
}

/**
 * Renders text with clean stacked UK primary fractions (e.g. "3/4", "1 5/8")
 * while keeping regular text, equations, and line breaks crisp.
 */
const FRAC_RE = /\b(\d+)\/(\d+)\b/g;

function renderLine(line: string, lineKey: string) {
  const parts: Array<string | { n: string; d: string; key: string }> = [];
  let last = 0;
  FRAC_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = FRAC_RE.exec(line)) !== null) {
    if (match.index > last) {
      parts.push(line.slice(last, match.index));
    }
    parts.push({ n: match[1], d: match[2], key: `${lineKey}-${match.index}` });
    last = match.index + match[0].length;
  }
  if (last < line.length) {
    parts.push(line.slice(last));
  }

  return parts.map((p, idx) =>
    typeof p === "string" ? (
      <Fragment key={`${lineKey}-t-${idx}`}>{p}</Fragment>
    ) : (
      <span key={p.key} className="math-frac" aria-label={`${p.n} over ${p.d}`}>
        <span className="math-frac-num">{p.n}</span>
        <span className="math-frac-bar" aria-hidden="true" />
        <span className="math-frac-den">{p.d}</span>
      </span>
    )
  );
}

export function MathDisplay({ text, className = "" }: MathDisplayProps) {
  const lines = text.split("\n");
  return (
    <span className={`math-display ${className}`}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {renderLine(line, `l-${i}`)}
        </Fragment>
      ))}
    </span>
  );
}
