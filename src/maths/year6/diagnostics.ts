import { checkY6Answer, normalizeRational, parseRational, rationalsEqual, type Rational } from "./marking";
import type { Y6Question } from "./types";

function addRat(a: Rational, b: Rational): Rational {
  return normalizeRational(a.num * b.den + b.num * a.den, a.den * b.den);
}

function subRat(a: Rational, b: Rational): Rational {
  return normalizeRational(a.num * b.den - b.num * a.den, a.den * b.den);
}

function mulRat(a: Rational, b: Rational): Rational {
  return normalizeRational(a.num * b.num, a.den * b.den);
}

function divRat(a: Rational, b: Rational): Rational | null {
  if (b.num === 0n) return null;
  return normalizeRational(a.num * b.den, a.den * b.num);
}

function negRat(a: Rational): Rational {
  return { num: -a.num, den: a.den };
}

function eqRat(user: Rational, candidate: Rational | null): boolean {
  return candidate !== null && rationalsEqual(user, candidate);
}

function normalizePrompt(prompt: string): string {
  return prompt
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/,/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseSimpleFrac(token: string): { n: bigint; d: bigint } | null {
  const m = /^(-?\d+)\s*\/\s*(\d+)$/.exec(token.trim());
  if (!m) return null;
  const d = BigInt(m[2]);
  if (d === 0n) return null;
  return { n: BigInt(m[1]), d };
}

function parseMixedParts(token: string): { w: bigint; n: bigint; d: bigint } | null {
  const m = /^(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(token.trim());
  if (!m) return null;
  const d = BigInt(m[3]);
  if (d === 0n) return null;
  return { w: BigInt(m[1]), n: BigInt(m[2]), d };
}

const OP_LABEL: Record<string, string> = {
  "+": "adding (+)",
  "-": "subtracting (−)",
  "×": "multiplying (×)",
  "÷": "dividing (÷)",
};

const OP_PAST: Record<string, string> = {
  "+": "added",
  "-": "subtracted",
  "×": "multiplied",
  "÷": "divided",
};

/**
 * Deterministically inspects a wrong Year 6 answer using exact BigInt rational maths
 * and returns a specific, kid-friendly misconception hint — or null if no clear
 * misconception matches (zero false positives).
 */
export function diagnoseY6Mistake(
  question: Y6Question,
  rawInput: string,
  selectedChoices?: string[]
): string | null {
  const trimmed = rawInput.trim();
  const hasChoices = (selectedChoices?.length ?? 0) > 0;
  if (!trimmed && !hasChoices) return null;

  // Never fire on correct answers.
  if (checkY6Answer(question, rawInput, selectedChoices).correct) return null;

  const expectedRat =
    question.acceptedAnswers.map((a) => parseRational(a)).find((r) => r !== null) ?? null;

  // (a) Trailing % on non-% percentage questions.
  if (question.unit !== "%" && question.domain === "percentages" && trimmed.endsWith("%")) {
    const withoutPct = parseRational(trimmed.slice(0, -1));
    if (withoutPct && eqRat(withoutPct, expectedRat)) {
      return "Right number! Leave off the % sign — the question asks for the amount, not a percentage.";
    }
    return "Leave off the % sign — the question asks for a number amount, not a percentage.";
  }

  // (b) Coordinate swap on coords_grid choice questions.
  if (question.diagram?.kind === "coords_grid" && question.inputType === "choice") {
    const picked = (selectedChoices?.[0] ?? rawInput).trim();
    const pm = /^\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/.exec(picked);
    const em = /^\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/.exec(question.acceptedAnswers[0]?.trim() ?? "");
    if (pm && em && pm[1] === em[2] && pm[2] === em[1] && pm[1] !== pm[2]) {
      return "You swapped x and y — remember: along the corridor (x) first, then up the stairs (y)!";
    }
  }

  // Numeric/fraction diagnostics below require a valid parsed rational.
  const userRat = parseRational(trimmed);
  if (!userRat) return null;

  const p = normalizePrompt(question.prompt);

  // (c) 3-fraction same-denominator sum: "a/d + b/d + c/d ="
  const threeFrac = /^(\d+\/\d+)\s*\+\s*(\d+\/\d+)\s*\+\s*(\d+\/\d+)\s*=$/.exec(p);
  if (threeFrac) {
    const f1 = parseSimpleFrac(threeFrac[1]);
    const f2 = parseSimpleFrac(threeFrac[2]);
    const f3 = parseSimpleFrac(threeFrac[3]);
    if (f1 && f2 && f3) {
      if (eqRat(userRat, normalizeRational(f1.n + f2.n + f3.n, f1.d + f2.d + f3.d))) {
        return `You added the bottom numbers too! When denominators match, keep the denominator as ${f1.d} and only add the tops.`;
      }
      if (eqRat(userRat, normalizeRational(f1.n * f2.n * f3.n, f1.d * f2.d * f3.d))) {
        return "Watch the sign — you multiplied the fractions instead of adding (+) them!";
      }
    }
  }

  // (d) BODMAS / powers: "c + a × b =", "total - base³ =", "s² × k ="
  const bodmasAddMul = /^(\d+)\s*\+\s*(\d+)\s*×\s*(\d+)\s*=$/.exec(p);
  if (bodmasAddMul) {
    const c = BigInt(bodmasAddMul[1]);
    const a = BigInt(bodmasAddMul[2]);
    const b = BigInt(bodmasAddMul[3]);
    if (eqRat(userRat, normalizeRational((c + a) * b, 1n))) {
      return `Watch BODMAS! You worked left to right (${c} + ${a} first). Multiply ${a} × ${b} before adding ${c}.`;
    }
  }

  const cubeSub = /^(\d+)\s*-\s*(\d+)³\s*=$/.exec(p);
  if (cubeSub) {
    const total = BigInt(cubeSub[1]);
    const base = BigInt(cubeSub[2]);
    if (eqRat(userRat, normalizeRational(total - base * 3n, 1n))) {
      return `${base}³ means ${base} × ${base} × ${base} (${base * base * base}), not ${base} × 3 (${base * 3n}).`;
    }
    if (eqRat(userRat, normalizeRational(total - base * base, 1n))) {
      return `${base}³ is cubed (${base} × ${base} × ${base} = ${base * base * base}), not squared (${base * base}).`;
    }
    if (eqRat(userRat, normalizeRational(total + base * base * base, 1n))) {
      return `Watch the sign — you added ${base}³ instead of subtracting (−) it!`;
    }
  }

  const sqMul = /^(\d+)²\s*×\s*(\d+)\s*=$/.exec(p);
  if (sqMul) {
    const s = BigInt(sqMul[1]);
    const k = BigInt(sqMul[2]);
    if (eqRat(userRat, normalizeRational(s * 2n * k, 1n))) {
      return `${s}² means ${s} × ${s} (${s * s}), not ${s} × 2 (${s * 2n}).`;
    }
    if (eqRat(userRat, normalizeRational(s * k * (s * k), 1n))) {
      return `Watch BODMAS! Square ${s} first (${s}² = ${s * s}), then multiply by ${k}.`;
    }
  }

  // (e) Percentages: "P% of W ="
  const pctOf = /^(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)\s*=$/i.exec(p);
  if (pctOf) {
    const pct = parseRational(pctOf[1]);
    const whole = parseRational(pctOf[2]);
    if (pct && whole) {
      const hundred = normalizeRational(100n, 1n);
      const comp = mulRat(subRat(hundred, pct), divRat(whole, hundred)!);
      if (pct.num > 50n * pct.den && eqRat(userRat, comp)) {
        return `Nearly there! You found ${Number(subRat(hundred, pct).num) / Number(subRat(hundred, pct).den)}% — now subtract that from ${pctOf[2]}.`;
      }
      if (eqRat(userRat, mulRat(pct, whole))) {
        return "You multiplied by the percentage but forgot to divide by 100!";
      }
      if (eqRat(userRat, addRat(whole, pct))) {
        return `Watch what the question asks — you added ${pctOf[1]} instead of finding ${pctOf[1]}% of ${pctOf[2]}.`;
      }
      if (eqRat(userRat, subRat(whole, pct))) {
        return `Watch what the question asks — you subtracted ${pctOf[1]} instead of finding ${pctOf[1]}% of ${pctOf[2]}.`;
      }
    }
  }

  // (f) Fraction of a whole: "n/d of W ="
  const fracOf = /^(\d+\/\d+)\s*of\s*(\d+(?:\.\d+)?)\s*=$/i.exec(p);
  if (fracOf) {
    const f = parseSimpleFrac(fracOf[1]);
    const whole = parseRational(fracOf[2]);
    if (f && whole) {
      const fRat = normalizeRational(f.n, f.d);
      const unitPart = divRat(whole, normalizeRational(f.d, 1n));
      if (f.n > 1n && eqRat(userRat, unitPart)) {
        return `Good first step! You found 1/${f.d} of ${fracOf[2]} — now multiply by ${f.n} to get ${fracOf[1]}.`;
      }
      const flipped = divRat(whole, fRat);
      if (eqRat(userRat, flipped)) {
        return `You flipped the fraction — divide ${fracOf[2]} by ${f.d}, then multiply by ${f.n}.`;
      }
    }
  }

  // (g) Missing-number inverse: "? ÷ d = q" or "□ ÷ d = q"
  const missingDiv = /^[□?]\s*÷\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)$/.exec(p);
  if (missingDiv) {
    const d = parseRational(missingDiv[1]);
    const q = parseRational(missingDiv[2]);
    if (d && q) {
      if (eqRat(userRat, divRat(q, d)) || eqRat(userRat, divRat(d, q))) {
        return `Use the inverse! Multiply ${missingDiv[2]} × ${missingDiv[1]} instead of dividing.`;
      }
      if (eqRat(userRat, addRat(q, d))) {
        return `Use the inverse of ÷, which is × — multiply ${missingDiv[2]} × ${missingDiv[1]}.`;
      }
    }
  }

  // (h) Binary arithmetic & fraction expressions: "a OP b =" or "? = a OP b"
  const binMatch =
    /^(?:[□?]\s*=\s*)?(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\s+\d+\/\d+|\/\d+|\.\d+)?)(?:\s*=)?$/.exec(
      p
    );
  if (binMatch) {
    const rawL = binMatch[1];
    const op = binMatch[2];
    const rawR = binMatch[3];
    const lhs = parseRational(rawL);
    const rhs = parseRational(rawR);
    const isFracQuestion = rawL.includes("/") || rawR.includes("/");

    if (lhs && rhs) {
      // Check wrong operations first (exact rational match).
      const candidates: Array<{ wrongOp: string; val: Rational | null }> = [
        { wrongOp: "+", val: addRat(lhs, rhs) },
        { wrongOp: "-", val: subRat(lhs, rhs) },
        { wrongOp: "×", val: mulRat(lhs, rhs) },
        { wrongOp: "÷", val: divRat(lhs, rhs) },
      ];
      for (const c of candidates) {
        if (c.wrongOp === op) continue;
        if (eqRat(userRat, c.val)) {
          const suffix = isFracQuestion && (c.wrongOp === "+" || c.wrongOp === "×") ? " the fractions" : "";
          const tail = isFracQuestion ? " them!" : "!";
          return `Watch the sign — you ${OP_PAST[c.wrongOp]}${suffix} instead of ${OP_LABEL[op]}${tail}`;
        }
      }

      // Reversed subtraction or division.
      if (op === "-" && eqRat(userRat, subRat(rhs, lhs))) {
        return `You subtracted the numbers the wrong way round (${rawR} − ${rawL} instead of ${rawL} − ${rawR}).`;
      }
      if (op === "÷" && eqRat(userRat, divRat(rhs, lhs))) {
        return `You divided the wrong way round (${rawR} ÷ ${rawL} instead of ${rawL} ÷ ${rawR}).`;
      }

      // Common fraction mistake: added tops & bottoms (n1 + n2) / (d1 + d2).
      const sfL = parseSimpleFrac(rawL);
      const sfR = parseSimpleFrac(rawR);
      if (sfL && sfR && (op === "+" || op === "×")) {
        const addedBoth = normalizeRational(sfL.n + sfR.n, sfL.d + sfR.d);
        if (eqRat(userRat, addedBoth)) {
          if (op === "+") {
            return "You added the tops AND the bottoms! Find a common denominator first, then only add the numerators.";
          }
          return "You added the tops and bottoms instead of multiplying (×) — multiply tops together and bottoms together!";
        }
      }

      // Mixed number × whole: forgot the fraction part (w * k).
      const mixL = parseMixedParts(rawL);
      if (op === "×" && mixL && !rawR.includes("/")) {
        if (eqRat(userRat, mulRat(normalizeRational(mixL.w, 1n), rhs))) {
          return `Don't forget the ${mixL.n}/${mixL.d} part! Multiply ${mixL.n}/${mixL.d} × ${rawR} as well and add it on.`;
        }
      }

      // Dividing a fraction by a whole number: multiplied top instead of bottom.
      if (op === "÷" && sfL && !rawR.includes("/")) {
        if (eqRat(userRat, mulRat(lhs, rhs))) {
          return `To divide a fraction by ${rawR}, multiply the bottom number (${sfL.d} × ${rawR}), not the top!`;
        }
      }
    }
  }

  // Upside-down / reciprocal fraction (for fraction input questions).
  if (
    question.inputType === "fraction" &&
    expectedRat &&
    expectedRat.num !== 0n &&
    expectedRat.num !== expectedRat.den &&
    expectedRat.num !== -expectedRat.den
  ) {
    const reciprocal = normalizeRational(expectedRat.den, expectedRat.num);
    if (eqRat(userRat, reciprocal)) {
      return "Your fraction is upside down — you swapped the numerator (top) and denominator (bottom)!";
    }
  }

  // (i) Geometry / Algebra / Ratio.
  if (question.diagram?.kind === "angle_line") {
    const known = BigInt(question.diagram.knownAngleDeg);
    if (eqRat(userRat, normalizeRational(360n - known, 1n))) {
      return "Angles on a straight line add to 180°, not 360°!";
    }
    if (eqRat(userRat, normalizeRational(90n - known, 1n))) {
      return "Angles on a straight line add to 180°, not 90°!";
    }
  }

  if (question.diagram?.kind === "cuboid_volume") {
    const { l, w, h } = question.diagram;
    if (eqRat(userRat, normalizeRational(BigInt(l + w + h), 1n))) {
      return `You added the sides (${l} + ${w} + ${h}) — multiply length × width × height to find volume!`;
    }
  }

  const algMatch = /^Solve for x:\s*(\d+)x\s*\+\s*(\d+)\s*=\s*(\d+)$/i.exec(p);
  if (algMatch) {
    const m = BigInt(algMatch[1]);
    const c = BigInt(algMatch[2]);
    const rhs = BigInt(algMatch[3]);
    if (eqRat(userRat, normalizeRational(rhs + c, m))) {
      return `To undo + ${c}, subtract ${c} from ${rhs} instead of adding it!`;
    }
    if (eqRat(userRat, normalizeRational(rhs - c, 1n))) {
      return `Good first step! ${m}x = ${rhs - c} — now divide by ${m} to find x.`;
    }
  }

  const ratioMatch = /Box B is (\d+) times heavier than Box A\. Together they weigh (\d+) g/i.exec(p);
  if (ratioMatch) {
    const r = BigInt(ratioMatch[1]);
    const total = BigInt(ratioMatch[2]);
    if (eqRat(userRat, normalizeRational(total, r))) {
      return `Close! Together there are ${r + 1n} equal parts (1 for Box A + ${r} for Box B), so divide by ${r + 1n}, not ${r}.`;
    }
  }

  // (j) Universal fallback checks (only when expected answer is non-zero).
  if (expectedRat && expectedRat.num !== 0n) {
    if (eqRat(userRat, negRat(expectedRat))) {
      return "Right digits, wrong sign (+ / −)! Check whether your answer should be positive or negative.";
    }

    const powers: Array<[bigint, string]> = [
      [10n, "10×"],
      [100n, "100×"],
      [1000n, "1,000×"],
    ];
    for (const [factor, label] of powers) {
      if (eqRat(userRat, mulRat(expectedRat, normalizeRational(factor, 1n)))) {
        return `Your answer is ${label} too big — check your place value and decimal point!`;
      }
      if (eqRat(userRat, divRat(expectedRat, normalizeRational(factor, 1n)))) {
        return `Your answer is ${label} too small — check your place value and decimal point!`;
      }
    }
  }

  return null;
}
