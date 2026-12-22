import { MathDisplay } from "../year6/components/MathDisplay";
import {
  serializeAnswerState,
  type AnswerFocus,
  type MathsAnswerState,
} from "./fractionInput";

interface FractionEditorBoxProps {
  state: MathsAnswerState;
  onFocusPart: (part: AnswerFocus) => void;
  examLook?: boolean;
  readOnly?: boolean;
}

export function FractionEditorBox({
  state,
  onFocusPart,
  examLook = false,
  readOnly = false,
}: FractionEditorBoxProps) {
  const renderPart = (
    part: "whole" | "num" | "den",
    value: string,
    label: string,
    extraCls = ""
  ) => {
    const active = !readOnly && state.focus === part;
    const empty = !value;
    const cls = [
      "frac-editor-part",
      extraCls,
      active ? "frac-editor-part--active" : "",
      empty ? "frac-editor-part--empty" : "",
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <button
        type="button"
        className={cls}
        aria-label={label}
        aria-pressed={active}
        disabled={readOnly}
        onClick={(e) => {
          e.stopPropagation();
          onFocusPart(part);
        }}
      >
        {value || (readOnly ? "" : " ")}
      </button>
    );
  };

  return (
    <span
      className={`frac-editor${examLook ? " frac-editor--exam" : ""}`}
      role="group"
      aria-label={state.mode === "mixed" ? "Mixed number answer" : "Fraction answer"}
    >
      {state.mode === "mixed" &&
        renderPart("whole", state.whole, "Whole number", "frac-editor-part--whole")}
      <span className="frac-editor-stack">
        {renderPart("num", state.num, "Top number (numerator)")}
        <span className="frac-editor-bar" aria-hidden="true" />
        {renderPart("den", state.den, "Bottom number (denominator)")}
      </span>
    </span>
  );
}

interface MathsAnswerFieldProps {
  state: MathsAnswerState;
  unit?: string;
  examLook?: boolean;
  readOnly?: boolean;
  onFocusPart: (part: AnswerFocus) => void;
}

export function MathsAnswerField({
  state,
  unit,
  examLook = false,
  readOnly = false,
  onFocusPart,
}: MathsAnswerFieldProps) {
  const isFrac = state.mode !== "plain";
  const serialized = serializeAnswerState(state);

  const cls = [
    "y6-answer-field",
    examLook ? "y6-answer-field--exam" : "",
    isFrac ? "y6-answer-field--frac" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="y6-input-row">
      {unit === "£" && <span className="y6-unit-affix">£</span>}
      <div
        className={cls}
        role="status"
        aria-live="polite"
        aria-label={serialized ? `Your answer: ${serialized}` : "Enter your answer"}
      >
        {readOnly ? (
          serialized ? (
            <MathDisplay text={serialized} />
          ) : (
            <span className="y6-answer-placeholder">—</span>
          )
        ) : isFrac ? (
          <FractionEditorBox
            state={state}
            onFocusPart={onFocusPart}
            examLook={examLook}
          />
        ) : state.plain ? (
          <span className="y6-answer-plain">
            {state.plain}
            <span className="y6-answer-caret" aria-hidden="true" />
          </span>
        ) : (
          <span className="y6-answer-placeholder">Enter answer…</span>
        )}
      </div>
      {unit && unit !== "£" && <span className="y6-unit-affix">{unit}</span>}
    </div>
  );
}

interface MathsKeypadProps {
  state: MathsAnswerState;
  onDigit: (digit: string) => void;
  onDecimal: () => void;
  onMinus: () => void;
  onFraction: () => void;
  onMixed: () => void;
  onBackspace: () => void;
  compact?: boolean;
}

const DIGIT_ROWS = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];

export function MathsKeypad({
  state,
  onDigit,
  onDecimal,
  onMinus,
  onFraction,
  onMixed,
  onBackspace,
  compact = false,
}: MathsKeypadProps) {
  const fracActive = state.mode === "fraction";
  const mixedActive = state.mode === "mixed";
  const decimalDisabled = state.mode !== "plain";

  return (
    <div
      className="y6-keypad"
      style={compact ? { maxWidth: 320 } : undefined}
      role="group"
      aria-label="Maths keypad"
    >
      {DIGIT_ROWS.map((d) => (
        <button
          key={d}
          type="button"
          className="key-btn y6-key"
          onClick={() => onDigit(d)}
        >
          {d}
        </button>
      ))}

      <button
        type="button"
        className="key-btn y6-key"
        disabled={decimalDisabled}
        onClick={onDecimal}
        aria-label="Decimal point"
      >
        .
      </button>
      <button
        type="button"
        className="key-btn y6-key"
        onClick={() => onDigit("0")}
      >
        0
      </button>
      <button
        type="button"
        className={`key-btn y6-key${fracActive ? " y6-key--frac-active" : ""}`}
        onClick={onFraction}
        aria-label="Fraction (top over bottom)"
        title="Fraction"
      >
        <span className="frac-key-icon" aria-hidden="true">
          <span className="frac-key-box" />
          <span className="frac-key-bar" />
          <span className="frac-key-box" />
        </span>
      </button>

      <button
        type="button"
        className="key-btn y6-key"
        onClick={onMinus}
        aria-label="Minus"
      >
        −
      </button>
      <button
        type="button"
        className={`key-btn y6-key${mixedActive ? " y6-key--frac-active" : ""}`}
        onClick={onMixed}
        aria-label="Mixed number (whole and fraction)"
        title="Mixed number"
      >
        <span className="frac-key-mixed" aria-hidden="true">
          <span className="frac-key-box frac-key-box--whole" />
          <span className="frac-key-icon">
            <span className="frac-key-box" />
            <span className="frac-key-bar" />
            <span className="frac-key-box" />
          </span>
        </span>
      </button>
      <button
        type="button"
        className="key-btn key-btn--back y6-key"
        onClick={onBackspace}
        aria-label="Backspace"
      >
        ⌫
      </button>
    </div>
  );
}
