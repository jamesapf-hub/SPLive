export type AnswerMode = "plain" | "fraction" | "mixed";
export type AnswerFocus = "plain" | "whole" | "num" | "den";

export interface MathsAnswerState {
  mode: AnswerMode;
  plain: string;
  whole: string;
  num: string;
  den: string;
  focus: AnswerFocus;
}

export interface IncompleteAnswerReason {
  message: string;
  focus: AnswerFocus;
}

const MAX_PLAIN_LEN = 10;
const MAX_PART_DIGITS = 4;

export function emptyAnswerState(): MathsAnswerState {
  return {
    mode: "plain",
    plain: "",
    whole: "",
    num: "",
    den: "",
    focus: "plain",
  };
}

function normalizeMinus(s: string): string {
  return s.replace(/-/g, "−");
}

function isMinusOnly(s: string): boolean {
  return s === "−" || s === "-";
}

function hasDigits(s: string): boolean {
  return /\d/.test(s);
}

function digitCount(s: string): number {
  return s.replace(/[^\d]/g, "").length;
}

function toggleLeadingMinus(s: string): string {
  if (s.startsWith("−") || s.startsWith("-")) {
    return s.slice(1);
  }
  return `−${s}`;
}

export function parseAnswerState(raw: string): MathsAnswerState {
  const trimmed = raw.trim();
  if (!trimmed) return emptyAnswerState();

  const mixed = /^([−-]?\d+)\s+(\d*)\s*\/\s*(\d*)$/.exec(trimmed);
  if (mixed) {
    const whole = normalizeMinus(mixed[1]);
    const num = mixed[2];
    const den = mixed[3];
    const focus: AnswerFocus = den ? "den" : num ? "den" : "num";
    return { mode: "mixed", plain: "", whole, num, den, focus };
  }

  const frac = /^([−-]?\d*)\s*\/\s*(\d*)$/.exec(trimmed);
  if (frac) {
    const num = normalizeMinus(frac[1]);
    const den = frac[2];
    const focus: AnswerFocus = den ? "den" : num ? "den" : "num";
    return { mode: "fraction", plain: "", whole: "", num, den, focus };
  }

  return {
    mode: "plain",
    plain: normalizeMinus(trimmed),
    whole: "",
    num: "",
    den: "",
    focus: "plain",
  };
}

export function serializeAnswerState(state: MathsAnswerState): string {
  if (state.mode === "plain") {
    return state.plain;
  }
  if (state.mode === "fraction") {
    if (!state.num && !state.den) return "";
    return `${state.num}/${state.den}`;
  }
  // mixed
  if (!state.whole && !state.num && !state.den) return "";
  if (!state.whole) return `${state.num}/${state.den}`;
  return `${state.whole} ${state.num}/${state.den}`;
}

export function isAnswerNonEmpty(state: MathsAnswerState): boolean {
  return Boolean(state.plain || state.whole || state.num || state.den);
}

export function getIncompleteAnswerReason(
  state: MathsAnswerState
): IncompleteAnswerReason | null {
  if (!isAnswerNonEmpty(state)) return null;

  if (state.mode === "plain") {
    if (
      state.plain === "−" ||
      state.plain === "-" ||
      state.plain === "." ||
      state.plain === "−." ||
      state.plain === "-."
    ) {
      return { message: "Finish typing your number", focus: "plain" };
    }
    return null;
  }

  if (state.mode === "fraction") {
    if ((!state.num || isMinusOnly(state.num)) && state.den) {
      return { message: "Enter the top number too", focus: "num" };
    }
    if (isMinusOnly(state.num) && !state.den) {
      return { message: "Enter the top number too", focus: "num" };
    }
    if (state.den === "" && hasDigits(state.num)) {
      return { message: "Enter the bottom number too", focus: "den" };
    }
    if (state.den && /^0+$/.test(state.den)) {
      return { message: "The bottom number can’t be 0", focus: "den" };
    }
    return null;
  }

  // mixed
  if (hasDigits(state.whole) && state.num === "" && state.den === "") {
    return {
      message: "Add the fraction part, or press ⌫ for a whole number",
      focus: "num",
    };
  }
  if (isMinusOnly(state.whole) && state.num === "" && state.den === "") {
    return { message: "Enter the whole number too", focus: "whole" };
  }
  if (state.num === "" && state.den !== "") {
    return { message: "Enter the top number too", focus: "num" };
  }
  if (state.den === "" && state.num !== "") {
    return { message: "Enter the bottom number too", focus: "den" };
  }
  if (state.den && /^0+$/.test(state.den)) {
    return { message: "The bottom number can’t be 0", focus: "den" };
  }
  return null;
}

export function applyDigit(state: MathsAnswerState, digit: string): MathsAnswerState {
  if (!/^\d$/.test(digit)) return state;

  if (state.mode === "plain") {
    if (state.plain.length >= MAX_PLAIN_LEN) return state;
    return { ...state, plain: state.plain + digit, focus: "plain" };
  }

  const target: AnswerFocus =
    state.focus === "whole" && state.mode === "mixed"
      ? "whole"
      : state.focus === "den"
        ? "den"
        : "num";

  const current = state[target];
  if (digitCount(current) >= MAX_PART_DIGITS) return state;
  return { ...state, [target]: current + digit, focus: target };
}

export function applyDecimal(state: MathsAnswerState): MathsAnswerState {
  if (state.mode !== "plain") return state;
  if (state.plain.includes(".") || state.plain.length >= MAX_PLAIN_LEN) return state;
  return { ...state, plain: state.plain + ".", focus: "plain" };
}

export function applyMinus(state: MathsAnswerState): MathsAnswerState {
  if (state.mode === "plain") {
    const next = toggleLeadingMinus(state.plain);
    if (next.length > MAX_PLAIN_LEN) return state;
    return { ...state, plain: next, focus: "plain" };
  }
  if (state.mode === "fraction") {
    return { ...state, num: toggleLeadingMinus(state.num) };
  }
  return { ...state, whole: toggleLeadingMinus(state.whole) };
}

export function applyFractionKey(state: MathsAnswerState): MathsAnswerState {
  if (state.mode === "plain") {
    if (state.plain.includes(".")) return state;
    if (state.plain && !isMinusOnly(state.plain)) {
      return {
        mode: "fraction",
        plain: "",
        whole: "",
        num: state.plain,
        den: "",
        focus: "den",
      };
    }
    return {
      mode: "fraction",
      plain: "",
      whole: "",
      num: state.plain,
      den: "",
      focus: "num",
    };
  }

  if (state.mode === "fraction") {
    if (state.focus === "num") {
      return { ...state, focus: "den" };
    }
    if (!state.num) {
      return { ...state, focus: "num" };
    }
    return state;
  }

  // mixed
  if (state.focus === "whole") {
    return { ...state, focus: "num" };
  }
  if (state.focus === "num") {
    return { ...state, focus: "den" };
  }
  if (!state.num) {
    return { ...state, focus: "num" };
  }
  return state;
}

export function applyMixedKey(state: MathsAnswerState): MathsAnswerState {
  if (state.mode === "plain") {
    if (state.plain.includes(".")) return state;
    if (state.plain && !isMinusOnly(state.plain)) {
      return {
        mode: "mixed",
        plain: "",
        whole: state.plain,
        num: "",
        den: "",
        focus: "num",
      };
    }
    return {
      mode: "mixed",
      plain: "",
      whole: state.plain,
      num: "",
      den: "",
      focus: "whole",
    };
  }

  if (state.mode === "fraction") {
    if (state.num && !isMinusOnly(state.num) && !state.den) {
      return {
        mode: "mixed",
        plain: "",
        whole: state.num,
        num: "",
        den: "",
        focus: "num",
      };
    }
    const numIsNeg = state.num.startsWith("−") || state.num.startsWith("-");
    return {
      mode: "mixed",
      plain: "",
      whole: numIsNeg ? "−" : "",
      num: numIsNeg ? state.num.slice(1) : state.num,
      den: state.den,
      focus: "whole",
    };
  }

  // mixed
  if (state.focus === "whole") {
    return { ...state, focus: "num" };
  }
  if (state.focus === "num") {
    return { ...state, focus: "den" };
  }
  if (!state.whole) {
    return { ...state, focus: "whole" };
  }
  return state;
}

export function applyBackspace(state: MathsAnswerState): MathsAnswerState {
  if (state.mode === "plain") {
    return { ...state, plain: state.plain.slice(0, -1), focus: "plain" };
  }

  if (state.mode === "fraction") {
    if (state.focus === "den") {
      if (state.den) {
        return { ...state, den: state.den.slice(0, -1) };
      }
      return {
        mode: "plain",
        plain: state.num,
        whole: "",
        num: "",
        den: "",
        focus: "plain",
      };
    }
    // focus === "num"
    if (state.num) {
      return { ...state, num: state.num.slice(0, -1) };
    }
    if (!state.den) {
      return emptyAnswerState();
    }
    return state;
  }

  // mixed
  if (state.focus === "den") {
    if (state.den) {
      return { ...state, den: state.den.slice(0, -1) };
    }
    return { ...state, focus: "num" };
  }
  if (state.focus === "num") {
    if (state.num) {
      return { ...state, num: state.num.slice(0, -1) };
    }
    if (!state.den) {
      return {
        mode: "plain",
        plain: state.whole,
        whole: "",
        num: "",
        den: "",
        focus: "plain",
      };
    }
    return { ...state, focus: "whole" };
  }
  // focus === "whole"
  if (state.whole) {
    return { ...state, whole: state.whole.slice(0, -1) };
  }
  if (!state.num && !state.den) {
    return emptyAnswerState();
  }
  return {
    mode: "fraction",
    plain: "",
    whole: "",
    num: state.num,
    den: state.den,
    focus: "num",
  };
}

export function moveFocus(
  state: MathsAnswerState,
  dir: "next" | "prev" | "up" | "down" | "left" | "right"
): MathsAnswerState {
  if (state.mode === "plain") return state;

  if (state.mode === "fraction") {
    if (dir === "next" || dir === "down" || dir === "right") {
      return { ...state, focus: "den" };
    }
    if (dir === "prev" || dir === "up" || dir === "left") {
      return { ...state, focus: "num" };
    }
    return state;
  }

  // mixed
  switch (dir) {
    case "next":
      return {
        ...state,
        focus: state.focus === "whole" ? "num" : "den",
      };
    case "prev":
      return {
        ...state,
        focus: state.focus === "den" ? "num" : "whole",
      };
    case "down":
      return state.focus === "num" ? { ...state, focus: "den" } : state;
    case "up":
      return state.focus === "den" ? { ...state, focus: "num" } : state;
    case "right":
      return state.focus === "whole" ? { ...state, focus: "num" } : state;
    case "left":
      return state.focus === "whole" ? state : { ...state, focus: "whole" };
  }
}

export function setFocusPart(
  state: MathsAnswerState,
  part: AnswerFocus
): MathsAnswerState {
  if (state.mode === "plain") {
    return { ...state, focus: "plain" };
  }
  if (state.mode === "fraction") {
    if (part === "num" || part === "den") {
      return { ...state, focus: part };
    }
    return state;
  }
  if (part === "whole" || part === "num" || part === "den") {
    return { ...state, focus: part };
  }
  return state;
}

export function selectFractionMode(
  state: MathsAnswerState,
  target: "fraction" | "mixed"
): MathsAnswerState {
  if (target === "fraction") {
    if (state.mode === "plain") {
      return applyFractionKey(state);
    }
    if (state.mode === "fraction") {
      return { ...state, focus: !state.num ? "num" : "den" };
    }
    // mixed -> fraction
    if (state.num || state.den) {
      const wholeIsNeg = state.whole.startsWith("−") || state.whole.startsWith("-");
      const num = wholeIsNeg && !state.num.startsWith("−") ? `−${state.num}` : state.num;
      return {
        mode: "fraction",
        plain: "",
        whole: "",
        num,
        den: state.den,
        focus: !num || isMinusOnly(num) ? "num" : "den",
      };
    }
    const num = state.whole;
    return {
      mode: "fraction",
      plain: "",
      whole: "",
      num,
      den: "",
      focus: num && !isMinusOnly(num) ? "den" : "num",
    };
  }

  // target === "mixed"
  if (state.mode === "plain" || state.mode === "fraction") {
    return applyMixedKey(state);
  }
  return {
    ...state,
    focus: !state.whole ? "whole" : !state.num ? "num" : "den",
  };
}
