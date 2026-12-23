import { generateQuickMaths, type QuickMathsQuestion } from "../quick/generator";
import {
  makeChartsAndRomanQuestion,
  makeGeometry3dAnglesCoordsQuestion,
  makeMeasuresScalesQuestion,
} from "../quick/measuresGeometryGenerator";
import { makeNumberSenseQuestion } from "../quick/numberSenseGenerator";
import {
  makeUkMoneyQuestion,
  makeVisualFractionQuestion,
  makeVisualShapeQuestion,
} from "../quick/visualGenerator";
import { generateArithmeticByDomain } from "../year6/paper1Generator";
import type { Y6Domain, Y6Question } from "../year6/types";

export type YearMathsLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface YearMathsTopicMeta {
  id: string;
  label: string;
}

export const YEAR_MATHS_TOPICS: Record<YearMathsLevel, YearMathsTopicMeta[]> = {
  0: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "bonds", label: "Bonds to 5 & 10" },
    { id: "number_sense", label: "Dots & Ten-Frames" },
    { id: "more_less", label: "1 More / 1 Less" },
    { id: "doubles", label: "Doubles to 10" },
    { id: "add_sub", label: "Add & Take Away" },
    { id: "shapes", label: "2D Shapes" },
  ],
  1: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "bonds", label: "Bonds to 20" },
    { id: "number_sense", label: "Frames & Lines" },
    { id: "doubles", label: "Doubles" },
    { id: "time", label: "O'clock & Half" },
    { id: "money", label: "UK Coins" },
    { id: "shapes_fractions", label: "Shapes & Halves" },
  ],
  2: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "bonds", label: "Bonds" },
    { id: "number_sense", label: "Bar & Part-Whole" },
    { id: "tables", label: "2×, 5×, 10×" },
    { id: "time", label: "Time" },
    { id: "money", label: "UK Money" },
    { id: "measures_data", label: "Scales & Charts" },
    { id: "shapes_fractions", label: "Fractions & Shapes" },
  ],
  3: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "tables", label: "2,3,4,5,8,10×" },
    { id: "division", label: "Division" },
    { id: "time", label: "Time" },
    { id: "money", label: "UK Money" },
    { id: "fractions", label: "Fractions" },
    { id: "measures_data", label: "Scales & Charts" },
    { id: "geometry_roman", label: "3D & Angles" },
  ],
  4: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "bonds", label: "Bonds" },
    { id: "division", label: "Division" },
    { id: "time", label: "Time" },
    { id: "money", label: "UK Money" },
    { id: "measures_data", label: "Scales & Charts" },
    { id: "geometry_roman", label: "3D, Angles & Roman" },
    { id: "shapes_fractions", label: "Fractions & Shapes" },
  ],
  5: [
    { id: "mixed", label: "Mixed (10)" },
    { id: "operations", label: "Operations" },
    { id: "fractions", label: "Fractions" },
    { id: "decimals", label: "Decimals" },
    { id: "place_value", label: "Place Value" },
    { id: "measures_data", label: "Scales & Charts" },
    { id: "geometry_roman", label: "Angles & Coords" },
  ],
};

export const YEAR_MATHS_SUMMARY: Record<YearMathsLevel, string> = {
  0: "Dots, ten-frames, bonds to 10, doubles & 2D shapes.",
  1: "Ten-frames, bonds to 20, clocks, UK coins & shapes.",
  2: "Bar models, 2×/5×/10×, scales, charts & fractions.",
  3: "Tables, ÷, money, scales, charts, 3D & angles.",
  4: "Div, clocks, timetables, charts, Roman & angles.",
  5: "Arithmetic, fractions, decimals, scales & coordinates.",
};

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function fmtTime(h: number, m: number): string {
  const hh = ((h - 1 + 12) % 12) + 1;
  return `${hh}:${String(m).padStart(2, "0")}`;
}

function makeRecBond(id: string, rng: () => number): QuickMathsQuestion {
  const target = pick(rng, [5, 10]);
  const a = randInt(rng, 0, target);
  const ans = target - a;
  return {
    id,
    topic: "bonds",
    prompt: `${a} + ? = ${target}`,
    inputType: "number",
    answer: String(ans),
    explanation: `${target} − ${a} = ${ans}, so ${a} + ${ans} = ${target}.`,
  };
}

function makeRecMoreLess(id: string, rng: () => number): QuickMathsQuestion {
  const isMore = rng() < 0.5;
  const n = isMore ? randInt(rng, 1, 19) : randInt(rng, 2, 20);
  const ans = isMore ? n + 1 : n - 1;
  return {
    id,
    topic: "bonds",
    prompt: isMore ? `1 more than ${n} =` : `1 less than ${n} =`,
    inputType: "number",
    answer: String(ans),
    explanation: isMore ? `${n} + 1 = ${ans}.` : `${n} − 1 = ${ans}.`,
  };
}

function makeRecDouble(id: string, rng: () => number): QuickMathsQuestion {
  const n = randInt(rng, 1, 5);
  return {
    id,
    topic: "doubles",
    prompt: `Double ${n} =`,
    inputType: "number",
    answer: String(n * 2),
    explanation: `${n} + ${n} = ${n * 2}.`,
  };
}

function makeRecAddSub(id: string, rng: () => number): QuickMathsQuestion {
  if (rng() < 0.55) {
    const total = randInt(rng, 2, 10);
    const a = randInt(rng, 1, total - 1);
    const b = total - a;
    return {
      id,
      topic: "bonds",
      prompt: `${a} + ${b} =`,
      inputType: "number",
      answer: String(total),
      explanation: `Count on ${b} from ${a} to reach ${total}.`,
    };
  }
  const a = randInt(rng, 2, 10);
  const b = randInt(rng, 1, a - 1);
  const ans = a - b;
  return {
    id,
    topic: "bonds",
    prompt: `${a} − ${b} =`,
    inputType: "number",
    answer: String(ans),
    explanation: `Start at ${a} and count back ${b} to reach ${ans}.`,
  };
}

function makeY1Bond(id: string, rng: () => number): QuickMathsQuestion {
  const target = pick(rng, [10, 20]);
  const a = randInt(rng, 1, target - 1);
  const ans = target - a;
  return {
    id,
    topic: "bonds",
    prompt: `${a} + ? = ${target}`,
    inputType: "number",
    answer: String(ans),
    explanation: `${target} − ${a} = ${ans}, so ${a} + ${ans} = ${target}.`,
  };
}

function makeY1Double(id: string, rng: () => number): QuickMathsQuestion {
  if (rng() < 0.6) {
    const n = randInt(rng, 1, 10);
    return {
      id,
      topic: "doubles",
      prompt: `Double ${n} =`,
      inputType: "number",
      answer: String(n * 2),
      explanation: `${n} + ${n} = ${n * 2}.`,
    };
  }
  const half = randInt(rng, 1, 10);
  const n = half * 2;
  return {
    id,
    topic: "doubles",
    prompt: `Half of ${n} =`,
    inputType: "number",
    answer: String(half),
    explanation: `${n} ÷ 2 = ${half}.`,
  };
}

function makeY1Time(id: string, rng: () => number): QuickMathsQuestion {
  const hours = randInt(rng, 1, 12);
  const minutes = pick(rng, [0, 30]);
  const ans = fmtTime(hours, minutes);
  const pool = new Set<string>([ans]);
  const candidates = [
    fmtTime(hours + 1, minutes),
    fmtTime(hours, minutes === 0 ? 30 : 0),
    fmtTime(hours - 1, minutes),
    fmtTime(hours + 2, minutes),
  ];
  for (const c of candidates) {
    if (pool.size < 4) pool.add(c);
  }
  const choices = Array.from(pool).sort(() => rng() - 0.5);
  return {
    id,
    topic: "time",
    prompt: "What time does this clock show?",
    inputType: "choice",
    answer: ans,
    choices,
    clock: { hours, minutes },
    explanation:
      minutes === 0
        ? `Long hand on 12, short hand on ${hours}: ${ans}.`
        : `Long hand on 6 (half past), short hand past ${hours}: ${ans}.`,
  };
}

function makeTableOrDiv(
  id: string,
  tables: readonly number[],
  rng: () => number,
  divOnly = false
): QuickMathsQuestion {
  const d = pick(rng, tables);
  const q = randInt(rng, 1, 12);
  const total = d * q;
  if (divOnly) {
    return {
      id,
      topic: "division",
      prompt: `${total} ÷ ${d} =`,
      inputType: "number",
      answer: String(q),
      explanation: `${d} × ${q} = ${total}, so ${total} ÷ ${d} = ${q}.`,
    };
  }
  return {
    id,
    topic: "division",
    prompt: `${d} × ${q} =`,
    inputType: "number",
    answer: String(total),
    explanation: `${d} × ${q} = ${total}.`,
  };
}

export function generateYearQuickMaths(
  year: 0 | 1 | 2 | 3 | 4 | 5,
  topic: string,
  count = 10,
  rng: () => number = cryptoRng
): QuickMathsQuestion[] {
  const tag = Math.floor(rng() * 1e6);
  const out: QuickMathsQuestion[] = [];

  for (let i = 0; i < count; i += 1) {
    const id = `ym-y${year}-${tag}-${i}`;
    if (year === 5) {
      if (topic === "geometry_roman") {
        out.push(
          rng() < 0.35
            ? makeChartsAndRomanQuestion(id, 5, rng)
            : makeGeometry3dAnglesCoordsQuestion(id, 5, rng)
        );
      } else {
        out.push(
          rng() < 0.5
            ? makeMeasuresScalesQuestion(id, 5, rng)
            : makeChartsAndRomanQuestion(id, 5, rng)
        );
      }
      continue;
    }
    if (year === 0) {
      const choice =
        topic === "mixed"
          ? pick(rng, ["bonds", "number_sense", "more_less", "doubles", "add_sub", "shapes"] as const)
          : topic;
      if (choice === "bonds") out.push(makeRecBond(id, rng));
      else if (choice === "number_sense") out.push(makeNumberSenseQuestion(id, 0, rng));
      else if (choice === "more_less") out.push(makeRecMoreLess(id, rng));
      else if (choice === "doubles") out.push(makeRecDouble(id, rng));
      else if (choice === "shapes") out.push(makeVisualShapeQuestion(id, 0, rng));
      else out.push(makeRecAddSub(id, rng));
    } else if (year === 1) {
      const choice =
        topic === "mixed"
          ? pick(rng, ["bonds", "number_sense", "doubles", "time", "money", "shapes_fractions"] as const)
          : topic;
      if (choice === "bonds") out.push(makeY1Bond(id, rng));
      else if (choice === "number_sense") out.push(makeNumberSenseQuestion(id, 1, rng));
      else if (choice === "doubles") out.push(makeY1Double(id, rng));
      else if (choice === "money") out.push(makeUkMoneyQuestion(id, 1, rng));
      else if (choice === "shapes_fractions") {
        out.push(
          rng() < 0.5
            ? makeVisualFractionQuestion(id, 1, rng)
            : makeVisualShapeQuestion(id, 1, rng)
        );
      } else out.push(makeY1Time(id, rng));
    } else if (year === 2) {
      const choice =
        topic === "mixed"
          ? pick(rng, ["bonds", "number_sense", "tables", "time", "money", "measures_data", "shapes_fractions"] as const)
          : topic;
      if (choice === "bonds") out.push(generateQuickMaths("bonds", 1, rng)[0]);
      else if (choice === "number_sense") out.push(makeNumberSenseQuestion(id, 2, rng));
      else if (choice === "tables") out.push(makeTableOrDiv(id, [2, 5, 10], rng, false));
      else if (choice === "money") out.push(makeUkMoneyQuestion(id, 2, rng));
      else if (choice === "measures_data") {
        out.push(
          rng() < 0.55
            ? makeMeasuresScalesQuestion(id, 2, rng)
            : makeChartsAndRomanQuestion(id, 2, rng)
        );
      } else if (choice === "shapes_fractions") {
        out.push(
          rng() < 0.5
            ? makeVisualFractionQuestion(id, 2, rng)
            : makeVisualShapeQuestion(id, 2, rng)
        );
      } else out.push(generateQuickMaths("time", 1, rng)[0]);
    } else if (year === 3) {
      const choice =
        topic === "mixed"
          ? pick(rng, ["tables", "division", "bonds", "time", "money", "fractions", "measures_data", "geometry_roman"] as const)
          : topic;
      if (choice === "tables") out.push(makeTableOrDiv(id, [2, 3, 4, 5, 8, 10], rng, false));
      else if (choice === "division") out.push(makeTableOrDiv(id, [2, 3, 4, 5, 8, 10], rng, true));
      else if (choice === "bonds") out.push(generateQuickMaths("bonds", 1, rng)[0]);
      else if (choice === "money") out.push(makeUkMoneyQuestion(id, 3, rng));
      else if (choice === "fractions") out.push(makeVisualFractionQuestion(id, 3, rng));
      else if (choice === "shapes") out.push(makeVisualShapeQuestion(id, 3, rng));
      else if (choice === "measures_data") {
        out.push(
          rng() < 0.55
            ? makeMeasuresScalesQuestion(id, 3, rng)
            : makeChartsAndRomanQuestion(id, 3, rng)
        );
      } else if (choice === "geometry_roman") {
        out.push(makeGeometry3dAnglesCoordsQuestion(id, 3, rng));
      } else out.push(generateQuickMaths("time", 1, rng)[0]);
    } else {
      // Year 4
      const choice =
        topic === "mixed"
          ? pick(rng, ["bonds", "doubles", "division", "time", "money", "measures_data", "geometry_roman", "shapes_fractions"] as const)
          : topic;
      if (choice === "bonds") out.push(generateQuickMaths("bonds", 1, rng)[0]);
      else if (choice === "doubles") out.push(generateQuickMaths("doubles", 1, rng)[0]);
      else if (choice === "division") out.push(generateQuickMaths("division", 1, rng)[0]);
      else if (choice === "money") out.push(makeUkMoneyQuestion(id, 4, rng));
      else if (choice === "measures_data") {
        out.push(
          rng() < 0.55
            ? makeMeasuresScalesQuestion(id, 4, rng)
            : makeChartsAndRomanQuestion(id, 4, rng)
        );
      } else if (choice === "geometry_roman") {
        out.push(
          rng() < 0.3
            ? makeChartsAndRomanQuestion(id, 4, rng)
            : makeGeometry3dAnglesCoordsQuestion(id, 4, rng)
        );
      } else if (choice === "shapes_fractions") {
        out.push(
          rng() < 0.5
            ? makeVisualFractionQuestion(id, 4, rng)
            : makeVisualShapeQuestion(id, 4, rng)
        );
      } else out.push(generateQuickMaths("time", 1, rng)[0]);
    }
  }

  return out;
}

export function generateYear5Maths(
  topic: string,
  count = 10,
  rng: () => number = cryptoRng
): Y6Question[] {
  const validDomains: Y6Domain[] = ["operations", "fractions", "decimals", "place_value"];
  const domains = validDomains.includes(topic as Y6Domain)
    ? [topic as Y6Domain]
    : validDomains;
  return generateArithmeticByDomain(domains, count, rng);
}
