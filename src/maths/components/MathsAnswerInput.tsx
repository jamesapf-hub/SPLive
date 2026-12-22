import { useEffect, useState } from "react";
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
  onSlash: () => void;
  onChooseMode: (mode: "fraction" | "mixed") => void;
  onBackspace: () => void;
  compact?: boolean;
}

const DIGIT_ROWS = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];

export function MathsKeypad({
  state,
  onDigit,
  onDecimal,
  onMinus,
  onSlash,
  onChooseMode,
  onBackspace,
  compact = false,
}: MathsKeypadProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const modeActive = state.mode !== "plain";
  const decimalDisabled = state.mode !== "plain";

  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setPickerOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerOpen]);

  const handleChoose = (mode: "fraction" | "mixed") => {
    setPickerOpen(false);
    onChooseMode(mode);
  };

  return (
    <>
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
          className="key-btn y6-key"
          onClick={onSlash}
          aria-label="Fraction slash"
          title="Fraction slash (/)"
        >
          /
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
          className={`key-btn y6-key${modeActive ? " y6-key--frac-active" : ""}`}
          onClick={() => setPickerOpen(true)}
          aria-label="Fraction or mixed number"
          aria-haspopup="dialog"
          aria-expanded={pickerOpen}
          title="Fraction or mixed number"
        >
          <span className="frac-key-trigger" aria-hidden="true">
            {state.mode === "mixed" ? (
              <span className="frac-key-mixed">
                <span className="frac-key-box frac-key-box--whole" />
                <span className="frac-key-icon">
                  <span className="frac-key-box" />
                  <span className="frac-key-bar" />
                  <span className="frac-key-box" />
                </span>
              </span>
            ) : (
              <span className="frac-key-icon">
                <span className="frac-key-box" />
                <span className="frac-key-bar" />
                <span className="frac-key-box" />
              </span>
            )}
            <span className="frac-key-caret">▾</span>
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

      {pickerOpen && (
        <div
          className="frac-picker-backdrop"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="frac-picker-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Choose fraction format"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="frac-picker-head">
              <span className="frac-picker-title">Choose fraction type</span>
              <button
                type="button"
                className="frac-picker-close"
                aria-label="Close"
                onClick={() => setPickerOpen(false)}
              >
                ✕
              </button>
            </div>
            <div className="frac-picker-grid">
              <button
                type="button"
                className={`frac-picker-option${state.mode === "fraction" ? " frac-picker-option--active" : ""}`}
                onClick={() => handleChoose("fraction")}
              >
                <span className="frac-key-icon frac-key-icon--lg" aria-hidden="true">
                  <span className="frac-key-box" />
                  <span className="frac-key-bar" />
                  <span className="frac-key-box" />
                </span>
                <span className="frac-picker-label">Fraction</span>
                <span className="frac-picker-example">
                  <MathDisplay text="3/4" />
                </span>
              </button>
              <button
                type="button"
                className={`frac-picker-option${state.mode === "mixed" ? " frac-picker-option--active" : ""}`}
                onClick={() => handleChoose("mixed")}
              >
                <span className="frac-key-mixed frac-key-mixed--lg" aria-hidden="true">
                  <span className="frac-key-box frac-key-box--whole" />
                  <span className="frac-key-icon">
                    <span className="frac-key-box" />
                    <span className="frac-key-bar" />
                    <span className="frac-key-box" />
                  </span>
                </span>
                <span className="frac-picker-label">Mixed number</span>
                <span className="frac-picker-example">
                  <MathDisplay text="1 3/4" />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
