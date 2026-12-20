import type { Y6Question } from "./types";

export interface Rational {
  num: bigint;
  den: bigint;
}

function absBig(n: bigint): bigint {
  return n < 0n ? -n : n;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function normalizeRational(num: bigint, den: bigint): Rational {
  if (den === 0n) throw new Error("Division by zero");
  const sign = den < 0n ? -1n : 1n;
  const n = num * sign;
  const d = absBig(den);
  const g = gcdBig(n, d);
  return { num: n / g, den: d / g };
}

export function rationalsEqual(a: Rational, b: Rational): boolean {
  return a.num * b.den === b.num * a.den;
}

/**
 * Strips common UK units/symbols (£, %, commas, degrees, words) and parses exact rationals:
 * integers ("12,450"), decimals ("1.50"), fractions ("3/6"), mixed numbers ("1 3/4", "-2 1/2").
 */
export function parseRational(raw: string): Rational | null {
  let s = raw
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2013\u2014]/g, "-") // minus/en-dash/em-dash -> hyphen
    .replace(/,/g, "")
    .replace(/^£/, "")
    .replace(/(%|°|degrees?|cm2|cm²|cm|mm|km|miles?|litres?|l|kg|g|p|pence|toys|boxes|comics|children|beads)$/i, "")
    .trim();

  if (!s) return null;

  // Mixed number: e.g. "1 3/4" or "-2 1/5"
  const mixed = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (mixed) {
    const neg = mixed[1] === "-";
    const whole = BigInt(mixed[2]);
    const n = BigInt(mixed[3]);
    const d = BigInt(mixed[4]);
    if (d === 0n) return null;
    const total = whole * d + n;
    return normalizeRational(neg ? -total : total, d);
  }

  // Simple fraction: e.g. "7/4" or "-3/6"
  const frac = /^(-?\d+)\s*\/\s*(\d+)$/.exec(s);
  if (frac) {
    const n = BigInt(frac[1]);
    const d = BigInt(frac[2]);
    if (d === 0n) return null;
    return normalizeRational(n, d);
  }

  // Integer or decimal: e.g. "42", "-5", "3.375", ".5"
  const dec = /^(-?)(\d*)(?:\.(\d+))?$/.exec(s);
  if (dec && (dec[2].length > 0 || (dec[3] && dec[3].length > 0))) {
    const neg = dec[1] === "-";
    const intPart = dec[2] || "0";
    const fracPart = dec[3] || "";
    const digits = BigInt(intPart + fracPart);
    const den = 10n ** BigInt(fracPart.length);
    return normalizeRational(neg ? -digits : digits, den);
  }

  return null;
}

function normalizeText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/\s+/g, " ");
}

export function checkY6Answer(
  question: Y6Question,
  rawInput: string,
  selectedChoices?: string[]
): { correct: boolean; marksAwarded: number } {
  if (question.inputType === "choice") {
    const picked = (selectedChoices?.[0] ?? rawInput).trim().toLowerCase();
    const ok = question.acceptedAnswers.some((a) => normalizeText(a) === normalizeText(picked));
    return { correct: ok, marksAwarded: ok ? question.marks : 0 };
  }

  if (question.inputType === "multi_select") {
    const pickedSet = new Set((selectedChoices ?? []).map((s) => normalizeText(s)).filter(Boolean));
    const expectedSet = new Set(question.acceptedAnswers.map((a) => normalizeText(a)));
    const ok =
      pickedSet.size === expectedSet.size &&
      Array.from(expectedSet).every((item) => pickedSet.has(item));
    return { correct: ok, marksAwarded: ok ? question.marks : 0 };
  }

  // For numeric / fraction questions, check exact rational equivalence first.
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { correct: false, marksAwarded: 0 };
  }

  // Reject trailing "%" on non-percentage answers where mark scheme forbids it (e.g. "30% of 2,320 = 696").
  if (question.unit !== "%" && question.domain === "percentages" && trimmed.endsWith("%")) {
    return { correct: false, marksAwarded: 0 };
  }

  const normInput = normalizeText(trimmed).replace(/\s*,\s*/g, ",");
  if (question.acceptedAnswers.some((a) => normalizeText(a).replace(/\s*,\s*/g, ",") === normInput)) {
    return { correct: true, marksAwarded: question.marks };
  }

  const userRat = parseRational(trimmed);
  if (userRat) {
    const matched = question.acceptedAnswers.some((ans) => {
      const targetRat = parseRational(ans);
      return targetRat !== null && rationalsEqual(userRat, targetRat);
    });
    if (matched) {
      return { correct: true, marksAwarded: question.marks };
    }
  }

  return { correct: false, marksAwarded: 0 };
}

export function estimateScaledBand(marks: number, maxMarks: number): {
  label: string;
  tone: "mint" | "blue" | "amber";
} {
  const pct = maxMarks > 0 ? (marks / maxMarks) * 100 : 0;
  // Rough DfE KS2 Maths guide bands (official scaled scores publish post-marking each July).
  if (pct >= 86) {
    return { label: "Greater Depth (110+ guide)", tone: "mint" };
  }
  if (pct >= 55) {
    return { label: "Expected Standard (100+ guide)", tone: "blue" };
  }
  return { label: "Working Towards (<100 guide)", tone: "amber" };
}
