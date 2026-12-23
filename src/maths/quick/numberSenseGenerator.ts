import type { QuickMathsQuestion } from "./generator";

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

export function makeNumberSenseQuestion(
  id: string,
  year: 0 | 1 | 2,
  rng: () => number
): QuickMathsQuestion {
  const mode =
    year === 0
      ? pick(rng, ["subitise", "ten_frame", "part_whole"] as const)
      : year === 1
        ? pick(rng, ["ten_frame", "part_whole", "number_line"] as const)
        : pick(rng, ["bar_model", "part_whole", "number_line"] as const);

  if (mode === "subitise") {
    const count = randInt(rng, 1, year === 0 ? 6 : 10);
    const layout = count > 6 || rng() < 0.35 ? "pair" : "dice";
    return {
      id,
      topic: "number_sense",
      prompt: "How many dots are there?",
      inputType: "number",
      answer: String(count),
      subitise: { count, layout },
      explanation: `Subitise the dot pattern: there are ${count} dots altogether.`,
    };
  }

  if (mode === "ten_frame") {
    if (year === 0) {
      const filled = randInt(rng, 1, 10);
      const askRemaining = rng() < 0.45 && filled < 10;
      return askRemaining
        ? {
            id,
            topic: "number_sense",
            prompt: "How many more counters make 10?",
            inputType: "number",
            answer: String(10 - filled),
            tenFrame: { filled, frames: 1 },
            explanation: `${filled} counters are shown; ${10 - filled} empty spaces make 10.`,
          }
        : {
            id,
            topic: "number_sense",
            prompt: "How many counters are on the ten-frame?",
            inputType: "number",
            answer: String(filled),
            tenFrame: { filled, frames: 1 },
            explanation: `A full top row is 5. Altogether there are ${filled} counters.`,
          };
    }
    const a = randInt(rng, 4, 10);
    const b = randInt(rng, 1, 10);
    const total = a + b;
    return {
      id,
      topic: "number_sense",
      prompt: "How many counters altogether?",
      inputType: "number",
      answer: String(total),
      tenFrame: { filled: a, secondColor: b, frames: 2 },
      explanation: `${a} blue + ${b} amber = ${total}.`,
    };
  }

  if (mode === "part_whole") {
    const whole =
      year === 0 ? randInt(rng, 4, 10) : year === 1 ? randInt(rng, 8, 20) : randInt(rng, 2, 10) * 10;
    const left =
      year === 2
        ? randInt(rng, 1, whole / 10 - 1) * 10
        : randInt(rng, 1, whole - 1);
    const right = whole - left;
    const askHole = pick(rng, ["whole", "left", "right"] as const);
    const ans = askHole === "whole" ? whole : askHole === "left" ? left : right;
    return {
      id,
      topic: "number_sense",
      prompt: "Find the missing number in the part-whole model.",
      inputType: "number",
      answer: String(ans),
      partWhole: {
        whole: askHole === "whole" ? "?" : whole,
        left: askHole === "left" ? "?" : left,
        right: askHole === "right" ? "?" : right,
      },
      explanation:
        askHole === "whole"
          ? `${left} + ${right} = ${whole}.`
          : `${whole} − ${askHole === "left" ? right : left} = ${ans}.`,
    };
  }

  if (mode === "number_line") {
    const min = year === 1 ? 0 : randInt(rng, 0, 5) * 10;
    const step = year === 1 ? 1 : pick(rng, [2, 5, 10]);
    const max = min + step * 10;
    const idx = randInt(rng, 1, 9);
    const marker = min + idx * step;
    return {
      id,
      topic: "number_sense",
      prompt: "What number is the arrow pointing to?",
      inputType: "number",
      answer: String(marker),
      numberLine: { min, max, step, marker, hideMarkerLabel: true },
      explanation: `Count along in jumps of ${step} from ${min} to reach ${marker}.`,
    };
  }

  // Bar model (Year 2: clean tens 20–100 and bonds within 20)
  const isTen = rng() < 0.5;
  const whole = isTen ? randInt(rng, 2, 10) * 10 : randInt(rng, 10, 20);
  const left = isTen ? randInt(rng, 1, whole / 10 - 1) * 10 : randInt(rng, 2, whole - 2);
  const right = whole - left;
  const hideWhole = rng() < 0.4;
  return {
    id,
    topic: "number_sense",
    prompt: "Find the missing number in the bar model.",
    inputType: "number",
    answer: String(hideWhole ? whole : right),
    barModel: hideWhole
      ? { whole: "?", parts: [left, right] }
      : { whole, parts: [left, "?"] },
    explanation: hideWhole
      ? `${left} + ${right} = ${whole}.`
      : `${whole} − ${left} = ${right}.`,
  };
}
