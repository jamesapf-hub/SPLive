import type { QuickMathsVisualSpec } from "./VisualMathsSvg";
import {
  makeChartsAndRomanQuestion,
  makeGeometry3dAnglesCoordsQuestion,
  makeMeasuresScalesQuestion,
} from "./measuresGeometryGenerator";
import { makeNumberSenseQuestion } from "./numberSenseGenerator";
import {
  makeUkMoneyQuestion,
  makeVisualFractionQuestion,
  makeVisualShapeQuestion,
} from "./visualGenerator";

export type QuickMathsTopic =
  | "mixed"
  | "bonds"
  | "doubles"
  | "division"
  | "time"
  | "money"
  | "fractions"
  | "shapes"
  | "number_sense"
  | "measures"
  | "geometry"
  | "data";

export interface QuickMathsQuestion extends QuickMathsVisualSpec {
  id: string;
  topic: Exclude<QuickMathsTopic, "mixed">;
  prompt: string;
  inputType: "number" | "choice";
  answer: string;
  choices?: string[];
  explanation: string;
}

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

function makeBond(id: string, rng: () => number): QuickMathsQuestion {
  const target = pick(rng, [10, 20, 100]);
  const a = target === 100 ? randInt(rng, 1, 99) : randInt(rng, 1, target - 1);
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

function makeDoubleOrHalf(id: string, rng: () => number): QuickMathsQuestion {
  if (rng() < 0.5) {
    const n = randInt(rng, 3, 50);
    return {
      id,
      topic: "doubles",
      prompt: `Double ${n} =`,
      inputType: "number",
      answer: String(n * 2),
      explanation: `${n} + ${n} = ${n * 2}.`,
    };
  }
  const half = randInt(rng, 2, 50);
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

function makeDivision(id: string, rng: () => number): QuickMathsQuestion {
  const d = randInt(rng, 2, 12);
  const q = randInt(rng, 2, 12);
  const total = d * q;
  return {
    id,
    topic: "division",
    prompt: `${total} ÷ ${d} =`,
    inputType: "number",
    answer: String(q),
    explanation: `${d} × ${q} = ${total}, so ${total} ÷ ${d} = ${q}.`,
  };
}

function makeTime(id: string, rng: () => number): QuickMathsQuestion {
  const hours = randInt(rng, 1, 12);
  const minutes = pick(rng, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const ans = fmtTime(hours, minutes);
  const pool = new Set<string>([ans]);
  const distractors = [
    fmtTime(hours + 1, minutes),
    fmtTime(hours, (minutes + 15) % 60),
    fmtTime(hours, (minutes + 30) % 60),
    fmtTime(hours - 1, minutes),
    fmtTime(hours, (minutes + 5) % 60),
  ];
  for (const d of distractors) {
    if (pool.size < 4) pool.add(d);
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
    explanation: `The short hand points past ${hours} and the long hand points to ${minutes === 0 ? 12 : minutes / 5} (${String(minutes).padStart(2, "0")} minutes): ${ans}.`,
  };
}

export function generateQuickMaths(
  topic: QuickMathsTopic,
  count = 10,
  rng: () => number = cryptoRng
): QuickMathsQuestion[] {
  const topics: Array<Exclude<QuickMathsTopic, "mixed">> =
    topic === "mixed" ? ["bonds", "doubles", "division", "time"] : [topic];
  const tag = Math.floor(rng() * 1e6);
  const out: QuickMathsQuestion[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = topics[i % topics.length];
    const id = `qm-${tag}-${i + 1}`;
    if (t === "bonds") out.push(makeBond(id, rng));
    else if (t === "doubles") out.push(makeDoubleOrHalf(id, rng));
    else if (t === "division") out.push(makeDivision(id, rng));
    else if (t === "time") out.push(makeTime(id, rng));
    else if (t === "money") out.push(makeUkMoneyQuestion(id, 4, rng));
    else if (t === "fractions") out.push(makeVisualFractionQuestion(id, 3, rng));
    else if (t === "number_sense") out.push(makeNumberSenseQuestion(id, 2, rng));
    else if (t === "measures") out.push(makeMeasuresScalesQuestion(id, 4, rng));
    else if (t === "geometry") out.push(makeGeometry3dAnglesCoordsQuestion(id, 4, rng));
    else if (t === "data") out.push(makeChartsAndRomanQuestion(id, 4, rng));
    else out.push(makeVisualShapeQuestion(id, 3, rng));
  }
  return out;
}
