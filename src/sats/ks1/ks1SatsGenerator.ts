import { getReadingPassagesForYear } from "../../english/reading/passages";
import type { ReadingPassage } from "../../english/reading/types";
import { generateCewDrill, generateYearSpag } from "../../english/spag/spagGenerator";
import type { SpagQuestion } from "../../english/spag/types";
import type { QuickMathsQuestion } from "../../maths/quick/generator";
import {
  makeChartsAndRomanQuestion,
  makeGeometry3dAnglesCoordsQuestion,
  makeMeasuresScalesQuestion,
} from "../../maths/quick/measuresGeometryGenerator";
import { makeNumberSenseQuestion } from "../../maths/quick/numberSenseGenerator";
import {
  makeUkMoneyQuestion,
  makeVisualFractionQuestion,
  makeVisualShapeQuestion,
} from "../../maths/quick/visualGenerator";

export type Ks1PaperId = "maths_p1" | "maths_p2" | "gps" | "reading";

export interface Ks1PaperMeta {
  id: Ks1PaperId;
  title: string;
  sub: string;
  minutes: number;
  questionCount: number;
}

export const KS1_SAT_PAPERS: Ks1PaperMeta[] = [
  {
    id: "maths_p1",
    title: "Maths Paper 1: Arithmetic",
    sub: "15 mental & written +, −, ×, ÷ questions",
    minutes: 20,
    questionCount: 15,
  },
  {
    id: "maths_p2",
    title: "Maths Paper 2: Reasoning",
    sub: "15 visual coins, clocks, scales, shapes & charts",
    minutes: 35,
    questionCount: 15,
  },
  {
    id: "gps",
    title: "English GPS Paper",
    sub: "15 grammar, punctuation & spelling questions",
    minutes: 20,
    questionCount: 15,
  },
  {
    id: "reading",
    title: "English Reading Paper",
    sub: "2 Year 2 passages with comprehension questions",
    minutes: 30,
    questionCount: 6,
  },
];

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

export function generateKs1MathsP1(rng: () => number = cryptoRng): QuickMathsQuestion[] {
  const out: QuickMathsQuestion[] = [];
  for (let i = 0; i < 15; i += 1) {
    const id = `ks1-p1-${i}`;
    if (i < 4) {
      const a = randInt(rng, 11, 59);
      const b = randInt(rng, 4, 29);
      out.push({
        id,
        topic: "bonds",
        prompt: `${a} + ${b} =`,
        inputType: "number",
        answer: String(a + b),
        explanation: `${a} + ${b} = ${a + b}.`,
      });
    } else if (i < 8) {
      const a = randInt(rng, 25, 85);
      const b = randInt(rng, 5, Math.min(29, a - 1));
      out.push({
        id,
        topic: "bonds",
        prompt: `${a} − ${b} =`,
        inputType: "number",
        answer: String(a - b),
        explanation: `${a} − ${b} = ${a - b}.`,
      });
    } else if (i < 12) {
      const table = pick(rng, [2, 5, 10]);
      const mult = randInt(rng, 2, 12);
      if (i % 2 === 0) {
        out.push({
          id,
          topic: "division",
          prompt: `${mult} × ${table} =`,
          inputType: "number",
          answer: String(mult * table),
          explanation: `${mult} lots of ${table} = ${mult * table}.`,
        });
      } else {
        out.push({
          id,
          topic: "division",
          prompt: `${mult * table} ÷ ${table} =`,
          inputType: "number",
          answer: String(mult),
          explanation: `${table} × ${mult} = ${mult * table}.`,
        });
      }
    } else {
      const denom = pick(rng, [2, 4]);
      const piece = randInt(rng, 2, 10);
      const whole = piece * denom;
      out.push({
        id,
        topic: "fractions",
        prompt: `1/${denom} of ${whole} =`,
        inputType: "number",
        answer: String(piece),
        explanation: `Share ${whole} equally into ${denom} groups: ${whole} ÷ ${denom} = ${piece}.`,
      });
    }
  }
  return out;
}

export function generateKs1MathsP2(rng: () => number = cryptoRng): QuickMathsQuestion[] {
  const out: QuickMathsQuestion[] = [];
  for (let i = 0; i < 15; i += 1) {
    const id = `ks1-p2-${i}`;
    switch (i % 6) {
      case 0:
        out.push(makeNumberSenseQuestion(id, 2, rng));
        break;
      case 1:
        out.push(makeUkMoneyQuestion(id, 2, rng));
        break;
      case 2:
        out.push(makeMeasuresScalesQuestion(id, 2, rng));
        break;
      case 3:
        out.push(makeVisualFractionQuestion(id, 2, rng));
        break;
      case 4:
        out.push(
          i % 2 === 0
            ? makeVisualShapeQuestion(id, 2, rng)
            : makeGeometry3dAnglesCoordsQuestion(id, 2, rng)
        );
        break;
      default:
        out.push(makeChartsAndRomanQuestion(id, 2, rng));
        break;
    }
  }
  return out;
}

export function generateKs1Gps(rng: () => number = cryptoRng): SpagQuestion[] {
  return [...generateYearSpag(2, "mixed", 10, rng), ...generateCewDrill(2, 5, rng)];
}

export function generateKs1Reading(rng: () => number = cryptoRng): ReadingPassage[] {
  const pool = [...getReadingPassagesForYear(2)];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 2);
}
