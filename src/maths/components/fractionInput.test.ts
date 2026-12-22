import { describe, expect, it } from "vitest";
import { checkY6Answer, parseRational } from "../year6/marking";
import type { Y6Question } from "../year6/types";
import {
  applyBackspace,
  applyDecimal,
  applyDigit,
  applyFractionKey,
  applyMinus,
  applyMixedKey,
  emptyAnswerState,
  getIncompleteAnswerReason,
  isAnswerNonEmpty,
  moveFocus,
  parseAnswerState,
  selectFractionMode,
  serializeAnswerState,
  setFocusPart,
  type MathsAnswerState,
} from "./fractionInput";

function typeDigits(state: MathsAnswerState, digits: string): MathsAnswerState {
  let s = state;
  for (const ch of digits) {
    s = applyDigit(s, ch);
  }
  return s;
}

describe("fractionInput state machine", () => {
  it("handles plain numbers, decimals, and leading minus toggle", () => {
    let s = emptyAnswerState();
    expect(isAnswerNonEmpty(s)).toBe(false);
    expect(serializeAnswerState(s)).toBe("");

    s = typeDigits(s, "12");
    s = applyDecimal(s);
    s = applyDecimal(s); // duplicate ignored
    s = typeDigits(s, "5");
    expect(serializeAnswerState(s)).toBe("12.5");
    expect(getIncompleteAnswerReason(s)).toBeNull();

    // Decimal numbers cannot become fractions directly
    expect(applyFractionKey(s)).toEqual(s);
    expect(applyMixedKey(s)).toEqual(s);

    s = applyMinus(s);
    expect(serializeAnswerState(s)).toBe("−12.5");
    s = applyMinus(s);
    expect(serializeAnswerState(s)).toBe("12.5");
  });

  it("ignores decimal key in fraction and mixed modes", () => {
    let frac = applyFractionKey(typeDigits(emptyAnswerState(), "3"));
    frac = applyDecimal(frac);
    frac = typeDigits(frac, "4");
    expect(serializeAnswerState(frac)).toBe("3/4");

    let mixed = applyMixedKey(typeDigits(emptyAnswerState(), "1"));
    mixed = applyDecimal(mixed);
    mixed = typeDigits(mixed, "3");
    mixed = applyFractionKey(mixed);
    mixed = applyDecimal(mixed);
    mixed = typeDigits(mixed, "4");
    expect(serializeAnswerState(mixed)).toBe("1 3/4");
  });

  it("supports both fraction entry orders", () => {
    // Order A: 3 -> □/□ -> 4
    let a = typeDigits(emptyAnswerState(), "3");
    a = applyFractionKey(a);
    expect(a.mode).toBe("fraction");
    expect(a.num).toBe("3");
    expect(a.focus).toBe("den");
    a = typeDigits(a, "4");
    expect(serializeAnswerState(a)).toBe("3/4");

    // Order B: □/□ -> 3 -> □/□ -> 4
    let b = applyFractionKey(emptyAnswerState());
    expect(b.mode).toBe("fraction");
    expect(b.focus).toBe("num");
    expect(serializeAnswerState(b)).toBe("");
    b = typeDigits(b, "3");
    b = applyFractionKey(b);
    expect(b.focus).toBe("den");
    b = typeDigits(b, "4");
    expect(serializeAnswerState(b)).toBe("3/4");
  });

  it("supports both mixed-number entry orders", () => {
    // Order A: 1 -> □ □/□ -> 3 -> □/□ -> 4
    let a = typeDigits(emptyAnswerState(), "1");
    a = applyMixedKey(a);
    expect(a.mode).toBe("mixed");
    expect(a.whole).toBe("1");
    expect(a.focus).toBe("num");
    a = typeDigits(a, "3");
    a = applyFractionKey(a);
    expect(a.focus).toBe("den");
    a = typeDigits(a, "4");
    expect(serializeAnswerState(a)).toBe("1 3/4");

    // Order B: □ □/□ -> 1 -> □ □/□ -> 3 -> □/□ -> 4
    let b = applyMixedKey(emptyAnswerState());
    expect(b.mode).toBe("mixed");
    expect(b.focus).toBe("whole");
    b = typeDigits(b, "1");
    b = applyMixedKey(b);
    expect(b.focus).toBe("num");
    b = typeDigits(b, "3");
    b = applyFractionKey(b);
    expect(b.focus).toBe("den");
    b = typeDigits(b, "4");
    expect(serializeAnswerState(b)).toBe("1 3/4");
  });

  it("upgrades fraction to mixed mid-entry and post-entry without moving numerator", () => {
    // Mid-entry: □/□ -> 5 -> mixed keeps 5 in numerator and opens empty whole box focused
    let mid = typeDigits(applyFractionKey(emptyAnswerState()), "5");
    mid = applyMixedKey(mid);
    expect(mid.mode).toBe("mixed");
    expect(mid.whole).toBe("");
    expect(mid.num).toBe("5");
    expect(mid.den).toBe("");
    expect(mid.focus).toBe("whole");

    const viaPicker = selectFractionMode(
      typeDigits(applyFractionKey(emptyAnswerState()), "5"),
      "mixed"
    );
    expect(viaPicker).toEqual(mid);

    // Post-entry: −3/4 -> □ □/□ moves minus to whole, keeps 3/4, focuses whole
    let post = parseAnswerState("−3/4");
    post = applyMixedKey(post);
    expect(post.mode).toBe("mixed");
    expect(post.whole).toBe("−");
    expect(post.num).toBe("3");
    expect(post.den).toBe("4");
    expect(post.focus).toBe("whole");
    post = applyDigit(post, "2");
    expect(serializeAnswerState(post)).toBe("−2 3/4");
  });

  it("caps plain length at 10 and part digits at 4 (excluding minus)", () => {
    const p = typeDigits(emptyAnswerState(), "1234567890123");
    expect(p.plain).toBe("1234567890");

    let f = applyFractionKey(emptyAnswerState());
    f = applyMinus(f);
    f = typeDigits(f, "123456");
    expect(f.num).toBe("−1234");
    f = applyFractionKey(f);
    f = typeDigits(f, "98765");
    expect(f.den).toBe("9876");
  });

  it("steps backspace cleanly and collapses back to plain", () => {
    // Fraction collapse
    let f = parseAnswerState("3/4");
    f = applyBackspace(f); // deletes 4
    expect(serializeAnswerState(f)).toBe("3/");
    f = applyBackspace(f); // empty den -> collapses to plain "3"
    expect(f.mode).toBe("plain");
    expect(f.plain).toBe("3");

    // Empty fraction num collapses to empty
    let ef = applyFractionKey(emptyAnswerState());
    ef = applyBackspace(ef);
    expect(ef).toEqual(emptyAnswerState());

    // Mixed step-back & collapse
    let m = parseAnswerState("1 3/4");
    m = applyBackspace(m); // removes 4
    expect(m.den).toBe("");
    m = applyBackspace(m); // focuses num
    expect(m.focus).toBe("num");
    m = applyBackspace(m); // removes 3
    expect(m.num).toBe("");
    m = applyBackspace(m); // collapses to plain "1"
    expect(m.mode).toBe("plain");
    expect(m.plain).toBe("1");

    // Mixed empty whole with fraction present downgrades to fraction
    let mf = parseAnswerState("2 3/4");
    mf = setFocusPart(mf, "whole");
    mf = applyBackspace(mf); // removes 2
    mf = applyBackspace(mf); // downgrades to fraction
    expect(mf.mode).toBe("fraction");
    expect(serializeAnswerState(mf)).toBe("3/4");
  });

  it("supports directional focus navigation and direct part focus", () => {
    let f = parseAnswerState("3/4");
    f = moveFocus(f, "up");
    expect(f.focus).toBe("num");
    f = moveFocus(f, "down");
    expect(f.focus).toBe("den");
    f = setFocusPart(f, "whole"); // invalid in fraction mode
    expect(f.focus).toBe("den");

    let m = parseAnswerState("1 3/4");
    m = setFocusPart(m, "whole");
    expect(m.focus).toBe("whole");
    m = moveFocus(m, "next");
    expect(m.focus).toBe("num");
    m = moveFocus(m, "next");
    expect(m.focus).toBe("den");
    m = moveFocus(m, "up");
    expect(m.focus).toBe("num");
    m = moveFocus(m, "left");
    expect(m.focus).toBe("whole");
    m = moveFocus(m, "right");
    expect(m.focus).toBe("num");
    m = moveFocus(m, "prev");
    expect(m.focus).toBe("whole");
  });

  it("round-trips parseAnswerState and serializeAnswerState", () => {
    for (const raw of ["", "42", "−7", "3.25", "3/4", "−5/8", "1 1/2", "−2 3/10"]) {
      expect(serializeAnswerState(parseAnswerState(raw))).toBe(raw);
    }
  });

  it("detects incomplete answers and zero denominators accurately", () => {
    expect(getIncompleteAnswerReason(emptyAnswerState())).toBeNull();
    expect(getIncompleteAnswerReason(parseAnswerState("−"))).toEqual({
      message: "Finish typing your number",
      focus: "plain",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("."))).toEqual({
      message: "Finish typing your number",
      focus: "plain",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("3/"))).toEqual({
      message: "Enter the bottom number too",
      focus: "den",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("/4"))).toEqual({
      message: "Enter the top number too",
      focus: "num",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("3/0"))).toEqual({
      message: "The bottom number can’t be 0",
      focus: "den",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("2 /"))).toEqual({
      message: "Add the fraction part, or press ⌫ for a whole number",
      focus: "num",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("2 /5"))).toEqual({
      message: "Enter the top number too",
      focus: "num",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("2 3/"))).toEqual({
      message: "Enter the bottom number too",
      focus: "den",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("2 3/00"))).toEqual({
      message: "The bottom number can’t be 0",
      focus: "den",
    });
    expect(getIncompleteAnswerReason(parseAnswerState("3/4"))).toBeNull();
    expect(getIncompleteAnswerReason(parseAnswerState("2 3/4"))).toBeNull();
  });

  it("integrates directly with Year 6 rational marking", () => {
    const q: Y6Question = {
      id: "test-frac",
      number: 1,
      marks: 1,
      domain: "fractions",
      prompt: "7/4 =",
      inputType: "fraction",
      acceptedAnswers: ["1 3/4", "7/4"],
      explanation: "7/4 = 1 3/4",
      source: "Practice Generator",
    };

    let s = typeDigits(emptyAnswerState(), "1");
    s = applyMixedKey(s);
    s = typeDigits(s, "3");
    s = applyFractionKey(s);
    s = typeDigits(s, "4");
    const serialized = serializeAnswerState(s);
    expect(serialized).toBe("1 3/4");
    expect(parseRational(serialized)).toEqual({ num: 7n, den: 4n });
    expect(checkY6Answer(q, serialized).correct).toBe(true);
  });

  it("switches cleanly via selectFractionMode from the overlay picker", () => {
    // Plain -> fraction promotes digits to numerator and focuses denominator
    const fromPlain = selectFractionMode(typeDigits(emptyAnswerState(), "5"), "fraction");
    expect(fromPlain.mode).toBe("fraction");
    expect(fromPlain.num).toBe("5");
    expect(fromPlain.focus).toBe("den");

    // Plain -> mixed promotes digits to whole and focuses numerator
    const fromPlainMixed = selectFractionMode(typeDigits(emptyAnswerState(), "2"), "mixed");
    expect(fromPlainMixed.mode).toBe("mixed");
    expect(fromPlainMixed.whole).toBe("2");
    expect(fromPlainMixed.focus).toBe("num");

    // Mixed (with fraction digits) -> fraction preserves fraction and sign
    const mixedToFrac = selectFractionMode(parseAnswerState("−2 3/4"), "fraction");
    expect(mixedToFrac.mode).toBe("fraction");
    expect(serializeAnswerState(mixedToFrac)).toBe("−3/4");
    expect(mixedToFrac.focus).toBe("den");

    // Mixed (whole only) -> fraction promotes whole to numerator
    const wholeOnly = selectFractionMode(
      applyMixedKey(typeDigits(emptyAnswerState(), "3")),
      "fraction"
    );
    expect(wholeOnly.mode).toBe("fraction");
    expect(wholeOnly.num).toBe("3");
    expect(wholeOnly.den).toBe("");
    expect(wholeOnly.focus).toBe("den");

    // Fraction -> mixed upgrades cleanly
    const fracToMixed = selectFractionMode(parseAnswerState("3/4"), "mixed");
    expect(fracToMixed.mode).toBe("mixed");
    expect(fracToMixed.num).toBe("3");
    expect(fracToMixed.den).toBe("4");
    expect(fracToMixed.focus).toBe("whole");
  });
});
