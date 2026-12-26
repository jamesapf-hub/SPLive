import type { ShapeId, UkCoin } from "./VisualMathsSvg";
import type { QuickMathsQuestion } from "./generator";

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function formatUkMoney(pence: number): string {
  if (pence < 100) return `${pence}p`;
  const pounds = Math.floor(pence / 100);
  const rem = pence % 100;
  return rem === 0 ? `£${pounds}` : `£${pounds}.${String(rem).padStart(2, "0")}`;
}

function uniqueMoneyChoices(correctPence: number, deltas: number[], rng: () => number): string[] {
  const pool = new Set<string>([formatUkMoney(correctPence)]);
  for (const d of shuffle(deltas, rng)) {
    const val = correctPence + d;
    if (val > 0) pool.add(formatUkMoney(val));
    if (pool.size >= 4) break;
  }
  let bump = 5;
  while (pool.size < 4) {
    pool.add(formatUkMoney(correctPence + bump));
    bump += 5;
  }
  return shuffle(Array.from(pool), rng);
}

export function makeUkMoneyQuestion(
  id: string,
  level: 1 | 2 | 3 | 4,
  rng: () => number
): QuickMathsQuestion {
  const coinPools: Record<1 | 2 | 3 | 4, readonly UkCoin[]> = {
    1: [1, 2, 5, 10],
    2: [1, 2, 5, 10, 20, 50],
    3: [5, 10, 20, 50, 100, 200],
    4: [10, 20, 50, 100, 200],
  };
  const countRange: Record<1 | 2 | 3 | 4, [number, number]> = {
    1: [2, 4],
    2: [2, 5],
    3: [3, 5],
    4: [4, 6],
  };
  const pool = coinPools[level];
  const [minC, maxC] = countRange[level];

  let coins: UkCoin[] = [];
  let total = 0;
  for (let guard = 0; guard < 40; guard += 1) {
    const n = randInt(rng, minC, maxC);
    coins = Array.from({ length: n }, () => pick(rng, pool));
    if (level >= 3 && !coins.some((c) => c >= 100)) {
      coins[0] = pick(rng, [100, 200]);
    }
    coins.sort((a, b) => b - a);
    total = coins.reduce((sum, c) => sum + c, 0);
    if (level === 1 && total <= 20) break;
    if (level === 2 && total >= 10 && total <= 95) break;
    if (level === 3 && total >= 110 && total <= 480) break;
    if (level === 4 && total >= 150 && total <= 490) break;
  }

  const askChange = level >= 2 && rng() < 0.42;
  const sumLabel = coins.map((c) => formatUkMoney(c)).join(" + ");

  if (askChange) {
    const paid =
      level === 2
        ? total < 20
          ? 20
          : total < 50
            ? 50
            : 100
        : level === 3
          ? total < 200
            ? 200
            : 500
          : 500;
    const change = paid - total;
    const answer = formatUkMoney(change);
    const priceLabel = formatUkMoney(total);
    const paidLabel = formatUkMoney(paid);
    const youngerItems = [
      { label: "Bag of sweets", subject: "A bag of sweets", verb: "costs" },
      { label: "Chocolate bar", subject: "A chocolate bar", verb: "costs" },
      { label: "Toy car", subject: "A toy car", verb: "costs" },
      { label: "Flowers", subject: "A bunch of flowers", verb: "costs" },
      { label: "Apple", subject: "An apple", verb: "costs" },
      { label: "Sticker pack", subject: "A sticker pack", verb: "costs" },
      { label: "Comic", subject: "A comic", verb: "costs" },
      { label: "Pencil", subject: "A pencil", verb: "costs" },
      { label: "Book", subject: "A book", verb: "costs" },
      { label: "Football", subject: "A football", verb: "costs" },
    ];
    const olderItems = [
      { label: "Sweets", subject: "A bag of sweets", verb: "costs" },
      { label: "Chocolate", subject: "Chocolate", verb: "costs" },
      { label: "Toy", subject: "A toy", verb: "costs" },
      { label: "Flowers", subject: "Flowers", verb: "cost" },
      { label: "Book", subject: "A book", verb: "costs" },
      { label: "Comic", subject: "A comic", verb: "costs" },
      { label: "Football", subject: "A football", verb: "costs" },
      { label: "Sticker pack", subject: "A sticker pack", verb: "costs" },
      { label: "Water bottle", subject: "A water bottle", verb: "costs" },
      { label: "Pencil case", subject: "A pencil case", verb: "costs" },
    ];
    const pickedItem = pick(rng, level <= 2 ? youngerItems : olderItems);
    const variant = level <= 2 ? "counter" : "receipt";
    const deltas = level === 2 ? [-10, -5, -2, 2, 5, 10, 15, 20] : [-50, -20, -10, 10, 20, 50, 100];
    return {
      id,
      topic: "money",
      prompt: `${pickedItem.subject} ${pickedItem.verb} ${priceLabel}. You pay with ${paidLabel}. How much change?`,
      inputType: "choice",
      answer,
      choices: uniqueMoneyChoices(change, deltas, rng),
      money: { priceTag: { item: pickedItem.label, price: priceLabel, paid: paidLabel, variant } },
      explanation: `${paidLabel} − ${priceLabel} = ${answer}.`,
    };
  }

  const answer = formatUkMoney(total);
  const deltas =
    level === 1
      ? [-5, -2, -1, 1, 2, 3, 5]
      : level === 2
        ? [-20, -10, -5, -2, 2, 5, 10, 20]
        : [-100, -50, -20, -10, 10, 20, 50, 100];
  return {
    id,
    topic: "money",
    prompt: "How much money is shown altogether?",
    inputType: "choice",
    answer,
    choices: uniqueMoneyChoices(total, deltas, rng),
    money: { coins },
    explanation: `${sumLabel} = ${answer}.`,
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function fracStr(n: number, d: number): string {
  return `${n}/${d}`;
}

export function makeVisualFractionQuestion(
  id: string,
  level: 1 | 2 | 3 | 4,
  rng: () => number
): QuickMathsQuestion {
  const kind: "pie" | "bar" = rng() < 0.5 ? "pie" : "bar";

  if (level === 4 && rng() < 0.5) {
    const equivs: Array<{ total: number; shaded: number; simN: number; simD: number }> = [
      { total: 4, shaded: 2, simN: 1, simD: 2 },
      { total: 6, shaded: 2, simN: 1, simD: 3 },
      { total: 6, shaded: 4, simN: 2, simD: 3 },
      { total: 8, shaded: 2, simN: 1, simD: 4 },
      { total: 8, shaded: 4, simN: 1, simD: 2 },
      { total: 8, shaded: 6, simN: 3, simD: 4 },
      { total: 10, shaded: 2, simN: 1, simD: 5 },
      { total: 10, shaded: 5, simN: 1, simD: 2 },
      { total: 10, shaded: 4, simN: 2, simD: 5 },
      { total: 10, shaded: 6, simN: 3, simD: 5 },
    ];
    const picked = pick(rng, equivs);
    const answer = fracStr(picked.simN, picked.simD);
    const pool = new Set<string>([answer]);
    const distractors = [
      "1/2",
      "1/3",
      "2/3",
      "1/4",
      "3/4",
      "1/5",
      "2/5",
      "3/5",
      "4/5",
      fracStr(picked.shaded, picked.total + 2),
    ];
    for (const d of shuffle(distractors, rng)) {
      if (d !== fracStr(picked.shaded, picked.total) && pool.size < 4) {
        pool.add(d);
      }
    }
    return {
      id,
      topic: "fractions",
      prompt: "What fraction is shaded? (simplest form)",
      inputType: "choice",
      answer,
      choices: shuffle(Array.from(pool), rng),
      fraction: { kind, total: picked.total, shaded: picked.shaded },
      explanation: `${picked.shaded}/${picked.total} simplifies to ${answer} (divide top and bottom by ${gcd(picked.shaded, picked.total)}).`,
    };
  }

  let pairs: Array<[number, number]>;
  if (level === 1) {
    pairs = [
      [1, 2],
      [1, 4],
      [3, 4],
    ];
  } else if (level === 2) {
    pairs = [
      [1, 2],
      [1, 3],
      [2, 3],
      [1, 4],
      [3, 4],
    ];
  } else {
    pairs = [];
    for (const d of [3, 4, 5, 6, 8, 10]) {
      for (let n = 1; n < d; n += 1) {
        pairs.push([n, d]);
      }
    }
  }

  const [shaded, total] = pick(rng, pairs);
  const answer = fracStr(shaded, total);
  const pool = new Set<string>([answer]);
  const candidates: string[] = [];

  if (total - shaded > 0) candidates.push(fracStr(total - shaded, total));
  if (shaded + 1 < total) candidates.push(fracStr(shaded + 1, total));
  if (shaded - 1 > 0) candidates.push(fracStr(shaded - 1, total));
  for (const d of [2, 3, 4, 5, 6, 8, 10]) {
    if (d !== total && shaded < d) {
      candidates.push(fracStr(shaded, d));
    }
  }
  for (const c of shuffle(candidates, rng)) {
    // Avoid accidentally showing an equivalent fraction as a distractor
    const [cn, cd] = c.split("/").map(Number);
    if (cn / cd === shaded / total) continue;
    pool.add(c);
    if (pool.size >= 4) break;
  }

  let extraD = 2;
  while (pool.size < 4) {
    const c = fracStr(1, extraD + 3);
    const [cn, cd] = c.split("/").map(Number);
    if (cn / cd !== shaded / total) pool.add(c);
    extraD += 1;
  }

  return {
    id,
    topic: "fractions",
    prompt: "What fraction of the shape is shaded?",
    inputType: "choice",
    answer,
    choices: shuffle(Array.from(pool), rng),
    fraction: { kind, total, shaded },
    explanation: `${shaded} out of ${total} equal parts are shaded, which is ${answer}.`,
  };
}

interface ShapeMeta {
  id: ShapeId;
  label: string;
  sides: number;
  corners: number;
  rightAngles: number;
  symmetryLines: number;
}

const SHAPE_CATALOG: ShapeMeta[] = [
  { id: "circle", label: "Circle", sides: 1, corners: 0, rightAngles: 0, symmetryLines: 99 },
  { id: "triangle", label: "Triangle", sides: 3, corners: 3, rightAngles: 0, symmetryLines: 3 },
  { id: "right_triangle", label: "Right-angled triangle", sides: 3, corners: 3, rightAngles: 1, symmetryLines: 0 },
  { id: "square", label: "Square", sides: 4, corners: 4, rightAngles: 4, symmetryLines: 4 },
  { id: "rectangle", label: "Rectangle", sides: 4, corners: 4, rightAngles: 4, symmetryLines: 2 },
  { id: "rhombus", label: "Rhombus", sides: 4, corners: 4, rightAngles: 0, symmetryLines: 2 },
  { id: "trapezium", label: "Trapezium", sides: 4, corners: 4, rightAngles: 0, symmetryLines: 1 },
  { id: "pentagon", label: "Pentagon", sides: 5, corners: 5, rightAngles: 0, symmetryLines: 5 },
  { id: "hexagon", label: "Hexagon", sides: 6, corners: 6, rightAngles: 0, symmetryLines: 6 },
  { id: "octagon", label: "Octagon", sides: 8, corners: 8, rightAngles: 0, symmetryLines: 8 },
];

const BY_ID = new Map<ShapeId, ShapeMeta>(SHAPE_CATALOG.map((s) => [s.id, s]));

function pickShapeChoices(target: ShapeMeta, poolIds: readonly ShapeId[], rng: () => number): string[] {
  const names = new Set<string>([target.label]);
  const others = shuffle(
    poolIds.map((id) => BY_ID.get(id)!).filter((m) => m.id !== target.id),
    rng
  );
  for (const o of others) {
    names.add(o.label);
    if (names.size >= 4) break;
  }
  for (const fallback of shuffle(SHAPE_CATALOG, rng)) {
    if (names.size >= 4) break;
    names.add(fallback.label);
  }
  return shuffle(Array.from(names), rng);
}

function uniqueNumChoices(correct: number, maxVal: number, rng: () => number): string[] {
  const nums = new Set<number>([correct]);
  const offsets = shuffle([-3, -2, -1, 1, 2, 3, 4], rng);
  for (const off of offsets) {
    const n = correct + off;
    if (n >= 0 && n <= maxVal) nums.add(n);
    if (nums.size >= 4) break;
  }
  return shuffle(Array.from(nums).map(String), rng);
}

export function makeVisualShapeQuestion(
  id: string,
  level: 0 | 1 | 2 | 3 | 4,
  rng: () => number
): QuickMathsQuestion {
  const pools: Record<0 | 1 | 2 | 3 | 4, ShapeId[]> = {
    0: ["circle", "triangle", "square", "rectangle"],
    1: ["circle", "triangle", "square", "rectangle", "pentagon", "hexagon"],
    2: ["pentagon", "hexagon", "octagon", "square", "rectangle", "triangle"],
    3: ["right_triangle", "rhombus", "trapezium", "pentagon", "hexagon", "octagon", "rectangle"],
    4: ["square", "rectangle", "triangle", "right_triangle", "rhombus", "trapezium", "pentagon", "hexagon"],
  };
  const poolIds = pools[level];
  const meta = BY_ID.get(pick(rng, poolIds))!;

  if (level <= 1) {
    return {
      id,
      topic: "shapes",
      prompt: "What shape is this?",
      inputType: "choice",
      answer: meta.label,
      choices: pickShapeChoices(meta, poolIds, rng),
      shape: { shape: meta.id },
      explanation:
        meta.id === "circle"
          ? "A circle is completely round with 1 curved side and no corners."
          : `A ${meta.label.toLowerCase()} has ${meta.sides} straight sides and ${meta.corners} corners.`,
    };
  }

  const roll = rng();

  if (level === 2 && roll < 0.45) {
    const askCorners = rng() < 0.5;
    const targetVal = askCorners ? meta.corners : meta.sides;
    return {
      id,
      topic: "shapes",
      prompt: askCorners ? "How many corners (vertices)?" : "How many sides does it have?",
      inputType: "choice",
      answer: String(targetVal),
      choices: uniqueNumChoices(targetVal, 10, rng),
      shape: { shape: meta.id },
      explanation: `This ${meta.label.toLowerCase()} has ${targetVal} ${askCorners ? "corners (vertices)" : "sides"}.`,
    };
  }

  if (level === 3 && roll < 0.45) {
    const askRight = rng() < 0.5;
    if (askRight) {
      return {
        id,
        topic: "shapes",
        prompt: "How many right angles (90°)?",
        inputType: "choice",
        answer: String(meta.rightAngles),
        choices: uniqueNumChoices(meta.rightAngles, 6, rng),
        shape: { shape: meta.id },
        explanation: `A ${meta.label.toLowerCase()} has ${meta.rightAngles} right angle${meta.rightAngles === 1 ? "" : "s"}.`,
      };
    }
    return {
      id,
      topic: "shapes",
      prompt: "How many sides does it have?",
      inputType: "choice",
      answer: String(meta.sides),
      choices: uniqueNumChoices(meta.sides, 10, rng),
      shape: { shape: meta.id },
      explanation: `A ${meta.label.toLowerCase()} has ${meta.sides} sides.`,
    };
  }

  if (level === 4 && roll < 0.55) {
    const symPool: ShapeId[] = ["square", "rectangle", "triangle", "pentagon", "hexagon", "right_triangle"];
    const symMeta = BY_ID.get(pick(rng, symPool))!;
    // Do not show dashed symmetry line on question so we don't reveal the answer.
    return {
      id,
      topic: "shapes",
      prompt: "How many lines of symmetry?",
      inputType: "choice",
      answer: String(symMeta.symmetryLines),
      choices: uniqueNumChoices(symMeta.symmetryLines, 8, rng),
      shape: { shape: symMeta.id },
      explanation:
        symMeta.symmetryLines === 0
          ? `This ${symMeta.label.toLowerCase()} has no lines of symmetry because its sides are different lengths.`
          : `A regular ${symMeta.label.toLowerCase()} has ${symMeta.symmetryLines} lines of symmetry.`,
    };
  }

  return {
    id,
    topic: "shapes",
    prompt: "Name this 2D shape.",
    inputType: "choice",
    answer: meta.label,
    choices: pickShapeChoices(meta, poolIds, rng),
    shape: { shape: meta.id },
    explanation: `A ${meta.label.toLowerCase()} has ${meta.sides} sides and ${meta.corners} corners.`,
  };
}
