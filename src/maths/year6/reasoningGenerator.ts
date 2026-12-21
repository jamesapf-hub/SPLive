import type { Y6Domain, Y6Question } from "./types";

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

function makeWordProblem(id: string, num: number, rng: () => number): Y6Question {
  const variant = num % 3;
  if (variant === 0) {
    const qtyA = randInt(rng, 2, 5);
    const priceA = randInt(rng, 24, 58);
    const qtyB = randInt(rng, 2, 4);
    const priceB = randInt(rng, 110, 185);
    const totalPence = qtyA * priceA + qtyB * priceB;
    const totalPounds = (totalPence / 100).toFixed(2);
    return {
      id, number: num, marks: 2, domain: "reasoning_word",
      prompt: `Sam buys ${qtyA} apples at ${priceA}p each and ${qtyB} boxes of berries at £${(priceB / 100).toFixed(2)} each. How much does Sam pay in total?`,
      inputType: "number", acceptedAnswers: [totalPounds], unit: "£",
      explanation: `${qtyA} × ${priceA}p = £${((qtyA * priceA) / 100).toFixed(2)}, plus ${qtyB} × £${(priceB / 100).toFixed(2)} = £${((qtyB * priceB) / 100).toFixed(2)}. Total = £${totalPounds}.`,
      source: "Practice Generator", showMethodBadge: true,
    };
  }
  if (variant === 1) {
    const perHour = pick(rng, [450, 600, 750, 900, 1200]);
    const hours = randInt(rng, 4, 8);
    const boxSize = pick(rng, [20, 25, 30, 50]);
    const total = perHour * hours;
    if (total % boxSize === 0) {
      const boxes = total / boxSize;
      return {
        id, number: num, marks: 2, domain: "reasoning_word",
        prompt: `A factory packs ${perHour.toLocaleString("en-GB")} stickers per hour for ${hours} hours. They are put into packs of ${boxSize}. How many packs are filled?`,
        inputType: "number", acceptedAnswers: [String(boxes)], unit: "packs",
        explanation: `Total stickers = ${perHour.toLocaleString("en-GB")} × ${hours} = ${total.toLocaleString("en-GB")}. Packs = ${total.toLocaleString("en-GB")} ÷ ${boxSize} = ${boxes}.`,
        source: "Practice Generator", showMethodBadge: true,
      };
    }
  }
  const bookPence = randInt(rng, 415, 1385);
  const paid = 2000;
  const change = ((paid - bookPence) / 100).toFixed(2);
  return {
    id, number: num, marks: 1, domain: "reasoning_word",
    prompt: `Maya buys a book for £${(bookPence / 100).toFixed(2)}. She pays with a £20 note. How much change does she get?`,
    inputType: "number", acceptedAnswers: [change], unit: "£",
    explanation: `£20.00 − £${(bookPence / 100).toFixed(2)} = £${change}.`,
    source: "Practice Generator",
  };
}

function makeGeometry(id: string, num: number, rng: () => number): Y6Question {
  const variant = num % 4;
  if (variant === 0) {
    const known = randInt(rng, 28, 132);
    const ans = 180 - known;
    return {
      id, number: num, marks: 1, domain: "geometry_measure",
      prompt: `Find angle a on this straight line.`,
      diagram: { kind: "angle_line", knownAngleDeg: known, targetLabel: "a" },
      inputType: "number", acceptedAnswers: [String(ans)], unit: "°",
      explanation: `Angles on a straight line add to 180°. So a = 180° − ${known}° = ${ans}°.`,
      source: "Practice Generator",
    };
  }
  if (variant === 1) {
    const l = randInt(rng, 8, 24);
    const w = randInt(rng, 5, 14);
    const perim = 2 * (l + w);
    return {
      id, number: num, marks: 1, domain: "geometry_measure",
      prompt: `A rectangle is ${l} cm long and has a perimeter of ${perim} cm. What is its width?`,
      diagram: { kind: "rect_area", widthLabel: `${l} cm`, heightLabel: "width", showPerimeter: true },
      inputType: "number", acceptedAnswers: [String(w)], unit: "cm",
      explanation: `Two lengths = ${2 * l} cm. Remaining = ${perim} − ${2 * l} = ${2 * w} cm. Width = ${2 * w} ÷ 2 = ${w} cm.`,
      source: "Practice Generator",
    };
  }
  if (variant === 2) {
    const l = randInt(rng, 4, 12);
    const w = randInt(rng, 3, 8);
    const h = randInt(rng, 2, 7);
    const vol = l * w * h;
    return {
      id, number: num, marks: 1, domain: "geometry_measure",
      prompt: `Calculate the volume of this cuboid.`,
      diagram: { kind: "cuboid_volume", l, w, h, unit: "cm" },
      inputType: "number", acceptedAnswers: [String(vol)], unit: "cm³",
      explanation: `Volume = length × width × height = ${l} × ${w} × ${h} = ${vol} cm³.`,
      source: "Practice Generator",
    };
  }
  const px = randInt(rng, 1, 9);
  const py = randInt(rng, 1, 9);
  return {
    id, number: num, marks: 1, domain: "geometry_measure",
    prompt: `What are the coordinates of point P on this grid?`,
    diagram: { kind: "coords_grid", max: 10, points: [{ label: "P", x: px, y: py }] },
    inputType: "choice",
    choices: [`(${px}, ${py})`, `(${py}, ${px})`, `(${px + 1}, ${py})`, `(${px}, ${py + 1})`].filter((v, i, a) => a.indexOf(v) === i),
    acceptedAnswers: [`(${px}, ${py})`],
    explanation: `Read across first (x = ${px}), then up (y = ${py}): (${px}, ${py}).`,
    source: "Practice Generator",
  };
}

function makeAlgebraRatio(id: string, num: number, rng: () => number): Y6Question {
  const variant = num % 3;
  if (variant === 0) {
    const a = randInt(rng, 2, 7);
    const b = randInt(rng, 2, 6);
    const groups = randInt(rng, 3, 9);
    const first = a * groups;
    const total = (a + b) * groups;
    return {
      id, number: num, marks: 2, domain: "algebra_ratio",
      prompt: `In a bag, for every ${a} blue marbles there are ${b} red marbles. There are ${first} blue marbles. How many marbles are there altogether?`,
      inputType: "number", acceptedAnswers: [String(total)], unit: "marbles",
      explanation: `${first} ÷ ${a} = ${groups} groups. Red = ${groups} × ${b} = ${b * groups}. Total = ${first} + ${b * groups} = ${total}.`,
      source: "Practice Generator", showMethodBadge: true,
    };
  }
  if (variant === 1) {
    const m = randInt(rng, 2, 6);
    const x = randInt(rng, 3, 14);
    const c = randInt(rng, 2, 19);
    const rhs = m * x + c;
    return {
      id, number: num, marks: 1, domain: "algebra_ratio",
      prompt: `Solve for x:   ${m}x + ${c} = ${rhs}`,
      inputType: "number", acceptedAnswers: [String(x)],
      explanation: `Subtract ${c}: ${m}x = ${rhs - c}. Divide by ${m}: x = ${x}.`,
      source: "Practice Generator",
    };
  }
  const share = randInt(rng, 20, 120);
  const ratio = randInt(rng, 2, 5);
  const total = share * (ratio + 1);
  return {
    id, number: num, marks: 2, domain: "algebra_ratio",
    prompt: `Box B is ${ratio} times heavier than Box A. Together they weigh ${total} g. What is the mass of Box A?`,
    inputType: "number", acceptedAnswers: [String(share)], unit: "g",
    explanation: `Together there are ${ratio + 1} equal parts. Box A = ${total} ÷ ${ratio + 1} = ${share} g.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeStats(id: string, num: number, rng: () => number): Y6Question {
  const bus = randInt(rng, 4, 10);
  const walk = randInt(rng, 6, 14);
  const car = randInt(rng, 4, 12);
  const total = bus + walk + car;
  return {
    id, number: num, marks: 1, domain: "statistics",
    prompt: `${total} pupils were surveyed. How many pupils travelled by bus?`,
    diagram: {
      kind: "bar_chart", title: "Travel survey", yMax: Math.max(16, Math.ceil(Math.max(walk, car, bus) / 4) * 4),
      bars: [
        { label: "walk", value: walk },
        { label: "car", value: car },
        { label: "bus", value: null },
      ],
    },
    inputType: "number", acceptedAnswers: [String(bus)], unit: "pupils",
    explanation: `walk (${walk}) + car (${car}) = ${walk + car}. Bus = ${total} − ${walk + car} = ${bus}.`,
    source: "Practice Generator",
  };
}

export function generateReasoningDrill(
  domains: Y6Domain[],
  count = 10,
  rng: () => number = cryptoRng
): Y6Question[] {
  const pool: Y6Domain[] =
    domains.length > 0
      ? domains
      : ["reasoning_word", "geometry_measure", "algebra_ratio", "statistics"];
  const tag = Math.floor(rng() * 1e6);
  const out: Y6Question[] = [];

  for (let i = 0; i < count; i += 1) {
    const dom = pool[i % pool.length];
    const id = `rs-${tag}-${i + 1}`;
    const n = i + 1;
    if (dom === "geometry_measure") out.push(makeGeometry(id, n, rng));
    else if (dom === "algebra_ratio") out.push(makeAlgebraRatio(id, n, rng));
    else if (dom === "statistics") out.push(makeStats(id, n, rng));
    else out.push(makeWordProblem(id, n, rng));
  }
  return out;
}

function makePlaceValueRounding(id: string, num: number, rng: () => number): Y6Question {
  const n = randInt(rng, 12, 89) * 1000 + randInt(rng, 100, 999);
  const rounded = Math.round(n / 1000) * 1000;
  return {
    id, number: num, marks: 1, domain: "place_value",
    prompt: `Round ${n.toLocaleString("en-GB")} to the nearest 1,000.`,
    inputType: "number", acceptedAnswers: [String(rounded)],
    explanation: `Look at the hundreds digit (${Math.floor((n % 1000) / 100)}): ${n.toLocaleString("en-GB")} rounds to ${rounded.toLocaleString("en-GB")}.`,
    source: "Practice Generator",
  };
}

function makeNumberLineMid(id: string, num: number, rng: () => number): Y6Question {
  const left = -randInt(rng, 6, 18);
  const half = randInt(rng, 5, 14);
  const mid = left + half;
  const right = mid + half;
  return {
    id, number: num, marks: 1, domain: "place_value",
    prompt: `What number is halfway between ${left} and ${right}?`,
    diagram: { kind: "number_line", leftLabel: String(left), midLabel: "?", rightLabel: String(right) },
    inputType: "number", acceptedAnswers: [String(mid)],
    explanation: `The gap is ${2 * half}. Half of that is ${half}, so ${left} + ${half} = ${mid}.`,
    source: "Practice Generator",
  };
}

function makePercentDiscount(id: string, num: number, rng: () => number, marks: 1 | 2): Y6Question {
  const price = randInt(rng, 4, 15) * 20;
  const pct = pick(rng, marks === 2 ? [15, 25, 35] : [10, 20, 50]);
  const off = (price * pct) / 100;
  if (marks === 1) {
    return {
      id, number: num, marks: 1, domain: "percentages",
      prompt: `Find ${pct}% of ${price}.`,
      inputType: "number", acceptedAnswers: [String(off)],
      explanation: `${pct}% of ${price} = ${off}.`,
      source: "Practice Generator",
    };
  }
  const sale = price - off;
  return {
    id, number: num, marks: 2, domain: "percentages",
    prompt: `A coat costs £${price}. It has ${pct}% off in a sale. What is the new price?`,
    inputType: "number", acceptedAnswers: [String(sale)], unit: "£",
    explanation: `${pct}% of £${price} = £${off}. Sale price = £${price} − £${off} = £${sale}.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeFractionWord(id: string, num: number, rng: () => number): Y6Question {
  const den = pick(rng, [4, 5, 8]);
  const numer = randInt(rng, 1, den - 1);
  const perPart = randInt(rng, 8, 35);
  const total = den * perPart;
  const ans = numer * perPart;
  return {
    id, number: num, marks: 2, domain: "fractions",
    prompt: `There are ${total} seats in a hall. ${numer}/${den} of the seats are booked. How many seats are booked?`,
    inputType: "number", acceptedAnswers: [String(ans)], unit: "seats",
    explanation: `1/${den} of ${total} = ${perPart}. Multiply by ${numer}: ${numer} × ${perPart} = ${ans}.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeMeanScore(id: string, num: number, rng: () => number): Y6Question {
  const mean = randInt(rng, 11, 24);
  const d1 = randInt(rng, 1, 5);
  const d2 = randInt(rng, 1, 4);
  const scores = [mean - d1, mean + d2, mean + d1 - d2, mean];
  return {
    id, number: num, marks: 2, domain: "statistics",
    prompt: "Find the mean of the four scores in the table.",
    diagram: {
      kind: "table",
      headers: ["Round", "Score"],
      rows: scores.map((s, i) => [`Round ${i + 1}`, String(s)]),
    },
    inputType: "number", acceptedAnswers: [String(mean)],
    explanation: `Sum = ${scores.reduce((a, b) => a + b, 0)}. Divide by 4: ${mean}.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeUnitConvert(id: string, num: number, rng: () => number): Y6Question {
  const km = (randInt(rng, 12, 85) / 10).toFixed(1);
  const m = Math.round(Number(km) * 1000);
  return {
    id, number: num, marks: 1, domain: "geometry_measure",
    prompt: `Convert ${km} km into metres.`,
    inputType: "number", acceptedAnswers: [String(m)], unit: "m",
    explanation: `1 km = 1,000 m, so ${km} × 1,000 = ${m.toLocaleString("en-GB")} m.`,
    source: "Practice Generator",
  };
}

function makeAngleAxesQ(id: string, num: number, rng: () => number): Y6Question {
  const known = randInt(rng, 24, 68);
  const ans = 90 - known;
  return {
    id, number: num, marks: 2, domain: "geometry_measure",
    prompt: "A straight line crosses perpendicular x and y axes. Find angle a.",
    diagram: { kind: "angle_axes", knownAngleDeg: known, targetLabel: "a" },
    inputType: "number", acceptedAnswers: [String(ans)], unit: "°",
    explanation: `Angle to the +x axis = 90° − ${known}° = ${ans}°. Vertically opposite angle a = ${ans}°.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeCutoutQ(id: string, num: number, rng: () => number): Y6Question {
  const rectW = randInt(rng, 10, 18);
  const rectH = randInt(rng, 7, 12);
  const triBase = randInt(rng, 2, 4) * 2;
  const triH = randInt(rng, 3, 6);
  const shaded = rectW * rectH - (triBase * triH) / 2;
  return {
    id, number: num, marks: 2, domain: "geometry_measure",
    prompt: "Find the shaded area (rectangle minus white triangle).",
    diagram: { kind: "cutout_rect_tri", rectW, rectH, triBase, triH, unit: "cm" },
    inputType: "number", acceptedAnswers: [String(shaded)], unit: "cm²",
    explanation: `Rectangle = ${rectW * rectH} cm². Triangle = ${(triBase * triH) / 2} cm². Shaded = ${shaded} cm².`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeRecipeQ(id: string, num: number, rng: () => number): Y6Question {
  const perOne = pick(rng, [25, 35, 40, 45, 55, 60]);
  const baseQty = 4;
  const targetQty = pick(rng, [6, 10, 12, 14]);
  const ans = perOne * targetQty;
  return {
    id, number: num, marks: 2, domain: "algebra_ratio",
    prompt: `A recipe for ${baseQty} biscuits uses ${perOne * baseQty} g of oats. How many grams of oats are needed for ${targetQty} biscuits?`,
    inputType: "number", acceptedAnswers: [String(ans)], unit: "g",
    explanation: `1 biscuit = ${perOne} g. So ${targetQty} biscuits = ${targetQty} × ${perOne} = ${ans} g.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeCuboidDiffQ(id: string, num: number, rng: () => number): Y6Question {
  const l = randInt(rng, 7, 12);
  const w = randInt(rng, 4, 7);
  const h = randInt(rng, 3, 6);
  const vol = l * w * h;
  const cubeSide = 3;
  const diff = vol - cubeSide ** 3;
  return {
    id, number: num, marks: 2, domain: "geometry_measure",
    prompt: "How much greater is this cuboid's volume than a cube with edges of 3 cm?",
    diagram: { kind: "cuboid_volume", l, w, h, unit: "cm" },
    inputType: "number", acceptedAnswers: [String(diff)], unit: "cm³",
    explanation: `Cuboid = ${vol} cm³. Cube = 27 cm³. Difference = ${vol} − 27 = ${diff} cm³.`,
    source: "Practice Generator", showMethodBadge: true,
  };
}

function makeRemainderQ(id: string, num: number, rng: () => number): Y6Question {
  const div = randInt(rng, 4, 9);
  const q = randInt(rng, 14, 32);
  const rem = randInt(rng, 1, div - 1);
  const dividend = div * q + rem;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: `What is the remainder when ${dividend} is divided by ${div}?`,
    inputType: "number", acceptedAnswers: [String(rem)],
    explanation: `${div} × ${q} = ${div * q}, leaving a remainder of ${rem}.`,
    source: "Practice Generator",
  };
}

function makeEvalExpr(id: string, num: number, rng: () => number): Y6Question {
  const m = randInt(rng, 2, 5);
  const n = randInt(rng, 4, 11);
  const c = randInt(rng, 3, 18);
  const ans = m * n + c;
  return {
    id, number: num, marks: 1, domain: "algebra_ratio",
    prompt: `If n = ${n}, find the value of ${m}n + ${c}.`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${m} × ${n} = ${m * n}, then ${m * n} + ${c} = ${ans}.`,
    source: "Practice Generator",
  };
}

/**
 * Generates a fresh 25-question, 35-mark Reasoning Mock (15 x 1-mark + 10 x 2-mark = 35m, 40 min).
 */
export function generateReasoningMock(rng: () => number = cryptoRng): Y6Question[] {
  const tag = Math.floor(rng() * 1e6);
  const id = (n: number) => `rm-${tag}-${n}`;
  const one = (q: Y6Question, n: number): Y6Question => ({ ...q, number: n, marks: 1, showMethodBadge: false });
  const two = (q: Y6Question, n: number): Y6Question => ({ ...q, number: n, marks: 2, showMethodBadge: true });

  const bookPence = randInt(rng, 415, 1385);
  const change = ((2000 - bookPence) / 100).toFixed(2);
  const q4: Y6Question = {
    id: id(4), number: 4, marks: 1, domain: "reasoning_word",
    prompt: `Maya buys a book for £${(bookPence / 100).toFixed(2)}. She pays with a £20 note. How much change does she get?`,
    inputType: "number", acceptedAnswers: [change], unit: "£",
    explanation: `£20.00 − £${(bookPence / 100).toFixed(2)} = £${change}.`,
    source: "Practice Generator",
  };

  const qtyA = randInt(rng, 2, 5);
  const priceA = randInt(rng, 24, 58);
  const qtyB = randInt(rng, 2, 4);
  const priceB = randInt(rng, 110, 185);
  const totalPounds = ((qtyA * priceA + qtyB * priceB) / 100).toFixed(2);
  const q16: Y6Question = {
    id: id(16), number: 16, marks: 2, domain: "reasoning_word",
    prompt: `Sam buys ${qtyA} apples at ${priceA}p each and ${qtyB} boxes of berries at £${(priceB / 100).toFixed(2)} each. How much does Sam pay in total?`,
    inputType: "number", acceptedAnswers: [totalPounds], unit: "£",
    explanation: `Total = £${totalPounds}.`,
    source: "Practice Generator", showMethodBadge: true,
  };

  const a = randInt(rng, 2, 6);
  const b = randInt(rng, 2, 6);
  const groups = randInt(rng, 3, 9);
  const q19: Y6Question = {
    id: id(19), number: 19, marks: 2, domain: "algebra_ratio",
    prompt: `In a bag, for every ${a} blue marbles there are ${b} red marbles. There are ${a * groups} blue marbles. How many marbles altogether?`,
    inputType: "number", acceptedAnswers: [String((a + b) * groups)], unit: "marbles",
    explanation: `${a * groups} ÷ ${a} = ${groups} groups. Total = ${groups} × (${a} + ${b}) = ${(a + b) * groups}.`,
    source: "Practice Generator", showMethodBadge: true,
  };

  const share = randInt(rng, 25, 110);
  const ratio = randInt(rng, 2, 5);
  const q24: Y6Question = {
    id: id(24), number: 24, marks: 2, domain: "algebra_ratio",
    prompt: `Box B is ${ratio} times heavier than Box A. Together they weigh ${share * (ratio + 1)} g. What is the mass of Box A?`,
    inputType: "number", acceptedAnswers: [String(share)], unit: "g",
    explanation: `${ratio + 1} equal parts = ${share * (ratio + 1)} g, so Box A = ${share} g.`,
    source: "Practice Generator", showMethodBadge: true,
  };

  return [
    makePlaceValueRounding(id(1), 1, rng),
    makeNumberLineMid(id(2), 2, rng),
    makeRemainderQ(id(3), 3, rng),
    q4,
    one(makeStats(id(5), 5, rng), 5),
    makeUnitConvert(id(6), 6, rng),
    makePercentDiscount(id(7), 7, rng, 1),
    one(makeGeometry(id(8), 8, rng), 8),
    makeEvalExpr(id(9), 9, rng),
    one(makeGeometry(id(10), 12, rng), 10),
    one(makeGeometry(id(11), 11, rng), 11),
    makeEvalExpr(id(12), 12, rng),
    one(makeStats(id(13), 13, rng), 13),
    one(makeGeometry(id(14), 14, rng), 14),
    one(makePlaceValueRounding(id(15), 15, rng), 15),
    // 10 x 2-mark questions (total = 15 + 20 = 35m)
    q16,
    two(makePercentDiscount(id(17), 17, rng, 2), 17),
    two(makeFractionWord(id(18), 18, rng), 18),
    q19,
    two(makeMeanScore(id(20), 20, rng), 20),
    two(makeAngleAxesQ(id(21), 21, rng), 21),
    two(makeCutoutQ(id(22), 22, rng), 22),
    two(makeRecipeQ(id(23), 23, rng), 23),
    q24,
    two(makeCuboidDiffQ(id(25), 25, rng), 25),
  ];
}
