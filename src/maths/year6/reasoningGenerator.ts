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
