import { useEffect } from "react";

export const QWERTY_ROWS = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
] as const;

const OPTIONAL_EXTRAS = ["'", "-", " "] as const;

export function extractExtraSpellingKeys(word?: string): string[] {
  if (!word) return [];
  const found: string[] = [];
  for (const ch of OPTIONAL_EXTRAS) {
    if (word.includes(ch)) found.push(ch);
  }
  return found;
}

export function applySpellingChar(
  current: string,
  ch: string,
  maxLength: number,
  allowedExtras: readonly string[] = []
): string {
  if (current.length >= maxLength) return current;
  const lower = ch.toLowerCase();
  const isLetter = lower.length === 1 && lower >= "a" && lower <= "z";
  const isExtra = allowedExtras.includes(ch);
  if (!isLetter && !isExtra) return current;
  return current + (isLetter ? lower : ch);
}

export function applySpellingBackspace(current: string): string {
  return current.length > 0 ? current.slice(0, -1) : "";
}

interface SpellingAnswerBoxProps {
  value: string;
  placeholder: string;
  ariaLabel: string;
  examLook?: boolean;
  active?: boolean;
}

export function SpellingAnswerBox({
  value,
  placeholder,
  ariaLabel,
  examLook = false,
  active = false,
}: SpellingAnswerBoxProps) {
  const cls = [
    "word-input",
    "word-input--display",
    examLook ? "word-input--test" : "",
    active ? "word-input--active" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={cls} role="textbox" aria-label={ariaLabel} aria-live="off">
      {value ? (
        <>
          <span>{value}</span>
          {active && <span className="spelling-caret" aria-hidden="true" />}
        </>
      ) : (
        <>
          {active && <span className="spelling-caret" aria-hidden="true" />}
          <span className="word-input-placeholder">{placeholder}</span>
        </>
      )}
    </div>
  );
}

export interface SpellingKeyboardProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
  maxLength?: number;
  extraKeys?: readonly string[];
  allowPunctuationKeys?: boolean;
  examLook?: boolean;
  disabled?: boolean;
  canSubmit?: boolean;
}

export function SpellingKeyboard({
  value,
  onChange,
  onSubmit,
  maxLength = 24,
  extraKeys = [],
  allowPunctuationKeys = false,
  examLook = false,
  disabled = false,
  canSubmit = true,
}: SpellingKeyboardProps) {
  const allowedExtras = allowPunctuationKeys
    ? Array.from(new Set([...OPTIONAL_EXTRAS, ...extraKeys]))
    : extraKeys;

  useEffect(() => {
    if (disabled) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = document.activeElement;
      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        onChange(applySpellingChar(value, e.key, maxLength, allowedExtras));
      } else if (allowedExtras.includes(e.key)) {
        e.preventDefault();
        onChange(applySpellingChar(value, e.key, maxLength, allowedExtras));
      } else if (e.key === "Backspace") {
        e.preventDefault();
        onChange(applySpellingBackspace(value));
      } else if (e.key === "Enter" && onSubmit && canSubmit) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allowedExtras, canSubmit, disabled, maxLength, onChange, onSubmit, value]);

  const kbdCls = `spelling-kbd${examLook ? " spelling-kbd--exam" : ""}`;

  const renderKey = (ch: string) => (
    <button
      key={ch}
      type="button"
      className="spelling-key"
      disabled={disabled || value.length >= maxLength}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onChange(applySpellingChar(value, ch, maxLength, allowedExtras))}
    >
      {ch}
    </button>
  );

  return (
    <div className={kbdCls} role="group" aria-label="On-screen spelling keyboard">
      <div className="spelling-kbd-row spelling-kbd-row--1">
        {QWERTY_ROWS[0].map(renderKey)}
      </div>
      <div className="spelling-kbd-row spelling-kbd-row--2">
        {QWERTY_ROWS[1].map(renderKey)}
      </div>
      <div className="spelling-kbd-row spelling-kbd-row--3">
        <span aria-hidden="true" />
        {QWERTY_ROWS[2].map(renderKey)}
        <button
          type="button"
          className="spelling-key spelling-key--back"
          aria-label="Backspace"
          disabled={disabled || value.length === 0}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange(applySpellingBackspace(value))}
        >
          ⌫
        </button>
      </div>
      {extraKeys.length > 0 && (
        <div className="spelling-kbd-row spelling-kbd-row--extras">
          {extraKeys.map((ch) => (
            <button
              key={ch}
              type="button"
              className="spelling-key spelling-key--extra"
              aria-label={ch === " " ? "Space" : ch}
              disabled={disabled || value.length >= maxLength}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onChange(applySpellingChar(value, ch, maxLength, allowedExtras))}
            >
              {ch === " " ? "space" : ch}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
