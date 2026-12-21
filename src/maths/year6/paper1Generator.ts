import type { Y6Domain, Y6Question } from "./types";

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function fmtFrac(n: number, d: number): string {
  const g = gcd(n, d);
  const rn = n / g;
  const rd = d / g;
  if (rd === 1) return String(rn);
  if (Math.abs(rn) > rd) {
    const whole = Math.trunc(rn / rd);
    const rem = Math.abs(rn % rd);
    return `${whole} ${rem}/${rd}`;
  }
  return `${rn}/${rd}`;
}

function fmtNum(n: number): string {
  return n.toLocaleString("en-GB");
}

function trimDec(n: number, places = 4): string {
  return Number(n.toFixed(places)).toString();
}

function makeAdd(id: string, num: number, rng: () => number, digits: "small" | "large"): Y6Question {
  const a = digits === "small" ? randInt(rng, 45, 299) : randInt(rng, 1200, 6800);
  const b = digits === "small" ? randInt(rng, 180, 690) : randInt(rng, 250, 950);
  const ans = a + b;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: `${fmtNum(a)} + ${fmtNum(b)} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${fmtNum(a)} + ${fmtNum(b)} = ${fmtNum(ans)}.`,
    source: "Practice Generator",
  };
}

function makeSub(id: string, num: number, rng: () => number, missingLeft = false): Y6Question {
  const a = randInt(rng, 2500, 7900);
  const b = randInt(rng, 850, 2400);
  const ans = a - b;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: missingLeft ? `? = ${fmtNum(a)} − ${fmtNum(b)}` : `${fmtNum(a)} − ${fmtNum(b)} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${fmtNum(a)} − ${fmtNum(b)} = ${fmtNum(ans)}.`,
    source: "Practice Generator",
  };
}

function makeShortMul(id: string, num: number, rng: () => number): Y6Question {
  const a = randInt(rng, 24, 96);
  const b = randInt(rng, 3, 9);
  const ans = a * b;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: `${a} × ${b} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}, and ${a % 10} × ${b} = ${(a % 10) * b}. Total = ${fmtNum(ans)}.`,
    source: "Practice Generator",
  };
}

function makeShortDiv(id: string, num: number, rng: () => number, scaled = false): Y6Question {
  const div = randInt(rng, 3, 9);
  const q = scaled ? randInt(rng, 11, 24) * 100 : randInt(rng, 12, 36);
  const dividend = div * q;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: `${fmtNum(dividend)} ÷ ${div} =`,
    inputType: "number", acceptedAnswers: [String(q)],
    explanation: `${div} × ${fmtNum(q)} = ${fmtNum(dividend)}, so ${fmtNum(dividend)} ÷ ${div} = ${fmtNum(q)}.`,
    source: "Practice Generator",
  };
}

function makeLongMul(id: string, num: number, rng: () => number, fourDigit = false): Y6Question {
  const a = fourDigit ? randInt(rng, 1420, 6850) : randInt(rng, 245, 895);
  const b = randInt(rng, 23, 68);
  const ones = b % 10;
  const tens = Math.floor(b / 10) * 10;
  const p1 = a * ones;
  const p2 = a * tens;
  const ans = a * b;
  return {
    id, number: num, marks: 2, domain: "operations",
    prompt: `${fmtNum(a)} × ${b} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${fmtNum(a)} × ${ones} = ${fmtNum(p1)}, and ${fmtNum(a)} × ${tens} = ${fmtNum(p2)}. Add: ${fmtNum(p1)} + ${fmtNum(p2)} = ${fmtNum(ans)}.`,
    source: "Practice Generator",
    showMethodBadge: true,
  };
}

function makeLongDiv(id: string, num: number, rng: () => number, larger = false): Y6Question {
  const div = pick(rng, larger ? [14, 16, 21, 24, 28, 32, 36] : [13, 15, 17, 23, 31, 41, 51]);
  const q = larger ? randInt(rng, 112, 245) : randInt(rng, 14, 48);
  const dividend = div * q;
  return {
    id, number: num, marks: 2, domain: "operations",
    prompt: `${fmtNum(dividend)} ÷ ${div} =`,
    inputType: "number", acceptedAnswers: [String(q)],
    explanation: `Using long division: ${div} × ${q} = ${fmtNum(dividend)} with remainder 0, so the answer is ${q}.`,
    source: "Practice Generator",
    showMethodBadge: true,
  };
}

function makeMissingDiv(id: string, num: number, rng: () => number): Y6Question {
  const d = randInt(rng, 4, 12);
  const q = randInt(rng, 6, 15);
  const ans = d * q;
  return {
    id, number: num, marks: 1, domain: "operations",
    prompt: `? ÷ ${d} = ${q}`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `Use the inverse: ${q} × ${d} = ${ans}.`,
    source: "Practice Generator",
  };
}

function makePlaceValue(id: string, num: number, rng: () => number): Y6Question {
  const variant = num % 3;
  if (variant === 0) {
    const millions = randInt(rng, 1, 8) * 1000000;
    const tenTh = randInt(rng, 1, 9) * 10000;
    const hundreds = randInt(rng, 1, 9) * 100;
    const ones = randInt(rng, 1, 9);
    const total = millions + tenTh + hundreds + ones;
    return {
      id, number: num, marks: 1, domain: "place_value",
      prompt: `${fmtNum(total)} = ${fmtNum(millions)} + ? + ${hundreds} + ${ones}`,
      inputType: "number", acceptedAnswers: [String(tenTh)],
      explanation: `Compare the digits: the missing ten-thousands value is ${fmtNum(tenTh)}.`,
      source: "Practice Generator",
    };
  }
  if (variant === 1) {
    const base = randInt(rng, 125, 9850);
    const mult = pick(rng, [10, 100, 1000]);
    const ans = base * mult;
    return {
      id, number: num, marks: 1, domain: "place_value",
      prompt: `${fmtNum(base)} × ${fmtNum(mult)} =`,
      inputType: "number", acceptedAnswers: [String(ans)],
      explanation: `Shift the digits left for × ${fmtNum(mult)}: ${fmtNum(ans)}.`,
      source: "Practice Generator",
    };
  }
  const tenths = randInt(rng, 105, 8999) / 10;
  const div = pick(rng, [10, 100]);
  const ans = trimDec(tenths / div, 4);
  return {
    id, number: num, marks: 1, domain: "place_value",
    prompt: `${tenths} ÷ ${div} =`,
    inputType: "number", acceptedAnswers: [ans],
    explanation: `Shift the decimal point ${div === 10 ? 1 : 2} place${div === 10 ? "" : "s"} left: ${ans}.`,
    source: "Practice Generator",
  };
}

function makeDecimal(id: string, num: number, rng: () => number, kind: "add" | "sub" | "mulInt" | "mulSmall"): Y6Question {
  if (kind === "add") {
    const a = randInt(rng, 12, 65) + randInt(rng, 1, 9) / 10;
    const b = randInt(rng, 3, 19) + randInt(rng, 112, 889) / 1000;
    const ans = trimDec(a + b, 3);
    return {
      id, number: num, marks: 1, domain: "decimals",
      prompt: `${a} + ${b} =`,
      inputType: "number", acceptedAnswers: [ans],
      explanation: `Line up the decimal points: ${a.toFixed(3)} + ${b.toFixed(3)} = ${ans}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "sub") {
    const a = randInt(rng, 25, 68) + randInt(rng, 1, 8) / 10;
    const b = randInt(rng, 6, 22) + randInt(rng, 21, 95) / 100;
    const ans = trimDec(a - b, 2);
    return {
      id, number: num, marks: 1, domain: "decimals",
      prompt: `${a.toFixed(1)} − ${b.toFixed(2)} =`,
      inputType: "number", acceptedAnswers: [ans],
      explanation: `Write ${a.toFixed(2)} − ${b.toFixed(2)} = ${ans}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "mulInt") {
    const k = randInt(rng, 3, 8);
    const d = randInt(rng, 125, 689) / 100;
    const ans = trimDec(k * d, 2);
    return {
      id, number: num, marks: 1, domain: "decimals",
      prompt: `${k} × ${d.toFixed(2)} =`,
      inputType: "number", acceptedAnswers: [ans],
      explanation: `${k} × ${Math.round(d * 100)} = ${Math.round(k * d * 100)}. Put back 2 decimal places: ${ans}.`,
      source: "Practice Generator",
    };
  }
  const h = randInt(rng, 3, 9) / 100;
  const n = randInt(rng, 12, 48);
  const ans = trimDec(h * n, 2);
  return {
    id, number: num, marks: 1, domain: "decimals",
    prompt: `${h.toFixed(2)} × ${n} =`,
    inputType: "number", acceptedAnswers: [ans],
    explanation: `${Math.round(h * 100)} × ${n} = ${Math.round(h * n * 100)}. Put back 2 decimal places: ${ans}.`,
    source: "Practice Generator",
  };
}

function makeFraction(
  id: string,
  num: number,
  rng: () => number,
  kind: "addSame" | "mulFrac" | "ofWhole" | "subDiff" | "divInt" | "mixedAdd" | "mixedSub" | "mixedMul"
): Y6Question {
  if (kind === "addSame") {
    const d = pick(rng, [5, 7, 8, 9]);
    const a = randInt(rng, 2, d - 1);
    const b = randInt(rng, 2, d - 1);
    const c = randInt(rng, 1, Math.min(4, d - 1));
    const total = a + b + c;
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${a}/${d} + ${b}/${d} + ${c}/${d} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(total, d), `${total}/${d}`],
      explanation: `Add the numerators: ${a} + ${b} + ${c} = ${total}, giving ${total}/${d} = ${fmtFrac(total, d)}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "mulFrac") {
    const d1 = pick(rng, [3, 4, 5, 7]);
    const d2 = pick(rng, [3, 5, 8, 9]);
    const n1 = randInt(rng, 1, d1 - 1);
    const n2 = randInt(rng, 1, Math.min(3, d2 - 1));
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${n1}/${d1} × ${n2}/${d2} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(n1 * n2, d1 * d2), `${n1 * n2}/${d1 * d2}`],
      explanation: `Multiply tops (${n1} × ${n2} = ${n1 * n2}) and bottoms (${d1} × ${d2} = ${d1 * d2}): ${fmtFrac(n1 * n2, d1 * d2)}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "ofWhole") {
    const d = pick(rng, [2, 3, 4, 5, 8]);
    const n = d === 2 ? 1 : randInt(rng, 1, Math.min(3, d - 1));
    const mult = randInt(rng, 18, 95);
    const whole = d * mult;
    const ans = n * mult;
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${n}/${d} of ${fmtNum(whole)} =`,
      inputType: "number", acceptedAnswers: [String(ans)],
      explanation: `${fmtNum(whole)} ÷ ${d} = ${mult}. Then ${mult} × ${n} = ${ans}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "subDiff") {
    const [d1, d2] = pick(rng, [[10, 5], [8, 4], [12, 3], [12, 4], [9, 3], [10, 2]] as const);
    const mult = d1 / d2;
    const n2 = randInt(rng, 1, d2 - 1);
    const minN1 = n2 * mult + 1;
    const n1 = randInt(rng, Math.min(minN1, d1 - 1), d1 - 1);
    const diff = n1 - n2 * mult;
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${n1}/${d1} − ${n2}/${d2} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(diff, d1), `${diff}/${d1}`],
      explanation: `Convert ${n2}/${d2} = ${n2 * mult}/${d1}. Subtract: ${n1}/${d1} − ${n2 * mult}/${d1} = ${fmtFrac(diff, d1)}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "divInt") {
    const d = pick(rng, [3, 4, 5, 6, 7, 8]);
    const n = randInt(rng, 2, d - 1);
    const k = randInt(rng, 2, 5);
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${n}/${d} ÷ ${k} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(n, d * k), `${n}/${d * k}`],
      explanation: `Multiply the denominator by ${k}: ${n}/(${d} × ${k}) = ${n}/${d * k} = ${fmtFrac(n, d * k)}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "mixedAdd") {
    const [d1, d2] = pick(rng, [[4, 8], [3, 6], [2, 8], [5, 10]] as const);
    const mult = d2 / d1;
    const w1 = randInt(rng, 1, 2);
    const w2 = randInt(rng, 1, 2);
    const n1 = randInt(rng, 1, d1 - 1);
    const n2 = randInt(rng, 1, d2 - 1);
    const totalN = (w1 * d1 + n1) * mult + (w2 * d2 + n2);
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${w1} ${n1}/${d1} + ${w2} ${n2}/${d2} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(totalN, d2), `${totalN}/${d2}`],
      explanation: `Convert ${n1}/${d1} to ${n1 * mult}/${d2}, add wholes (${w1 + w2}) and fractions (${n1 * mult + n2}/${d2}) = ${fmtFrac(totalN, d2)}.`,
      source: "Practice Generator",
    };
  }
  if (kind === "mixedSub") {
    const [d1, d2] = pick(rng, [[4, 5], [3, 4], [2, 5], [3, 5]] as const);
    const cd = d1 * d2;
    const w1 = randInt(rng, 3, 4);
    const w2 = randInt(rng, 1, 2);
    const n1 = 1;
    const n2 = d2 - 1;
    const totalN = (w1 * d1 + n1) * d2 - (w2 * d2 + n2) * d1;
    return {
      id, number: num, marks: 1, domain: "fractions",
      prompt: `${w1} ${n1}/${d1} − ${w2} ${n2}/${d2} =`,
      inputType: "fraction", acceptedAnswers: [fmtFrac(totalN, cd), `${totalN}/${cd}`],
      explanation: `Use common denominator ${cd}: ${w1 * d1 + n1}/${d1} − ${w2 * d2 + n2}/${d2} = ${totalN}/${cd} = ${fmtFrac(totalN, cd)}.`,
      source: "Practice Generator",
    };
  }
  const w = randInt(rng, 1, 3);
  const even = randInt(rng, 16, 48) * 2;
  const ans = w * even + even / 2;
  return {
    id, number: num, marks: 1, domain: "fractions",
    prompt: `${w} 1/2 × ${even} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${w} × ${even} = ${w * even}, plus half of ${even} (${even / 2}) = ${ans}.`,
    source: "Practice Generator",
  };
}

function makePercentage(id: string, num: number, rng: () => number, tier: "easy" | "sub" | "mid"): Y6Question {
  if (tier === "easy") {
    const pct = pick(rng, [10, 20, 30, 40, 60, 70]);
    const whole = randInt(rng, 12, 36) * 80;
    const ans = (pct * whole) / 100;
    return {
      id, number: num, marks: 1, domain: "percentages",
      prompt: `${pct}% of ${fmtNum(whole)} =`,
      inputType: "number", acceptedAnswers: [String(ans)],
      explanation: `10% of ${fmtNum(whole)} = ${whole / 10}. Multiply by ${pct / 10}: ${ans}.`,
      source: "Practice Generator",
    };
  }
  if (tier === "sub") {
    const pct = pick(rng, [95, 96, 97, 98, 99]);
    const whole = randInt(rng, 3, 9) * 100;
    const ans = (pct * whole) / 100;
    return {
      id, number: num, marks: 1, domain: "percentages",
      prompt: `${pct}% of ${fmtNum(whole)} =`,
      inputType: "number", acceptedAnswers: [String(ans)],
      explanation: `1% = ${whole / 100}, so ${100 - pct}% = ${((100 - pct) * whole) / 100}. Subtract from ${whole}: ${ans}.`,
      source: "Practice Generator",
    };
  }
  const pct = pick(rng, [15, 35, 45, 55, 65, 85]);
  const whole = randInt(rng, 16, 44) * 20;
  const ans = (pct * whole) / 100;
  return {
    id, number: num, marks: 1, domain: "percentages",
    prompt: `${pct}% of ${fmtNum(whole)} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `10% = ${whole / 10}, 5% = ${whole / 20}. Build ${pct}% = ${ans}.`,
    source: "Practice Generator",
  };
}

function makeBodmas(id: string, num: number, rng: () => number): Y6Question {
  const variant = num % 3;
  if (variant === 0) {
    const base = pick(rng, [2, 3, 4, 5]);
    const cube = base ** 3;
    const total = cube + randInt(rng, 12, 48);
    return {
      id, number: num, marks: 1, domain: "bodmas_powers",
      prompt: `${total} − ${base}³ =`,
      inputType: "number", acceptedAnswers: [String(total - cube)],
      explanation: `${base}³ = ${base} × ${base} × ${base} = ${cube}. Then ${total} − ${cube} = ${total - cube}.`,
      source: "Practice Generator",
    };
  }
  if (variant === 1) {
    const a = randInt(rng, 4, 12);
    const b = randInt(rng, 3, 9);
    const c = randInt(rng, 5, 18);
    const ans = c + a * b;
    return {
      id, number: num, marks: 1, domain: "bodmas_powers",
      prompt: `${c} + ${a} × ${b} =`,
      inputType: "number", acceptedAnswers: [String(ans)],
      explanation: `Multiply before adding (BODMAS): ${a} × ${b} = ${a * b}, then ${c} + ${a * b} = ${ans}.`,
      source: "Practice Generator",
    };
  }
  const s = randInt(rng, 4, 11);
  const k = randInt(rng, 2, 6);
  const ans = s * s * k;
  return {
    id, number: num, marks: 1, domain: "bodmas_powers",
    prompt: `${s}² × ${k} =`,
    inputType: "number", acceptedAnswers: [String(ans)],
    explanation: `${s}² = ${s * s}. Then ${s * s} × ${k} = ${ans}.`,
    source: "Practice Generator",
  };
}

/**
 * Generates a full fresh 36-question, 40-mark Paper 1 Arithmetic mock
 * following the exact 2026 GOV.UK STA difficulty ramp (Q20, Q25, Q27, Q31 = 2 marks).
 */
export function generatePaper1Mock(rng: () => number = cryptoRng): Y6Question[] {
  const tag = Math.floor(rng() * 1e6);
  const id = (n: number) => `p1m-${tag}-${n}`;
  return [
    makeAdd(id(1), 1, rng, "small"),
    makeAdd(id(2), 2, rng, "large"),
    makeShortDiv(id(3), 3, rng, false),
    makeShortMul(id(4), 4, rng),
    makeSub(id(5), 5, rng, false),
    makeShortDiv(id(6), 6, rng, false),
    makeSub(id(7), 7, rng, true),
    makeShortDiv(id(8), 8, rng, true),
    makePlaceValue(id(9), 9, rng),
    makePlaceValue(id(10), 10, rng),
    makeFraction(id(11), 11, rng, "addSame"),
    makeShortDiv(id(12), 12, rng, true),
    makeDecimal(id(13), 13, rng, "add"),
    makeShortDiv(id(14), 14, rng, false),
    makeShortMul(id(15), 15, rng),
    makeFraction(id(16), 16, rng, "mulFrac"),
    makeFraction(id(17), 17, rng, "ofWhole"),
    makeMissingDiv(id(18), 18, rng),
    makeFraction(id(19), 19, rng, "subDiff"),
    makeLongMul(id(20), 20, rng, false), // 2 marks
    makePlaceValue(id(21), 21, rng),
    makeDecimal(id(22), 22, rng, "sub"),
    makePlaceValue(id(23), 23, rng),
    makeDecimal(id(24), 24, rng, "mulInt"),
    makeLongDiv(id(25), 25, rng, false), // 2 marks
    makeFraction(id(26), 26, rng, "divInt"),
    makeLongMul(id(27), 27, rng, true), // 2 marks
    makePercentage(id(28), 28, rng, "easy"),
    makeBodmas(id(29), 29, rng),
    makePercentage(id(30), 30, rng, "sub"),
    makeLongDiv(id(31), 31, rng, true), // 2 marks
    makeFraction(id(32), 32, rng, "mixedAdd"),
    makeDecimal(id(33), 33, rng, "mulSmall"),
    makePercentage(id(34), 34, rng, "mid"),
    makeFraction(id(35), 35, rng, "mixedSub"),
    makeFraction(id(36), 36, rng, "mixedMul"),
  ];
}

export const PAPER1_SET_A: Y6Question[] = generatePaper1Mock(createSeededRng(104729)).map((q) => ({
  ...q,
  id: `p1a-${q.number}`,
  source: "Original SATs Mock",
}));

export const PAPER1_SET_B: Y6Question[] = generatePaper1Mock(createSeededRng(224737)).map((q) => ({
  ...q,
  id: `p1b-${q.number}`,
  source: "Original SATs Mock",
}));

export function generateArithmeticByDomain(
  domains: Y6Domain[],
  count = 10,
  rng: () => number = cryptoRng
): Y6Question[] {
  const pool = domains.length > 0 ? domains : (["operations", "fractions", "decimals", "percentages", "bodmas_powers", "place_value"] as Y6Domain[]);
  const out: Y6Question[] = [];
  const tag = Math.floor(rng() * 1e6);

  for (let i = 0; i < count; i += 1) {
    const dom = pool[i % pool.length];
    const id = `ar-${tag}-${i + 1}`;
    const n = i + 1;
    if (dom === "operations") {
      const k = i % 4;
      out.push(k === 0 ? makeAdd(id, n, rng, "large") : k === 1 ? makeSub(id, n, rng) : k === 2 ? makeLongMul(id, n, rng, false) : makeLongDiv(id, n, rng, false));
    } else if (dom === "fractions") {
      const kinds = ["addSame", "mulFrac", "ofWhole", "subDiff", "divInt", "mixedAdd", "mixedSub", "mixedMul"] as const;
      out.push(makeFraction(id, n, rng, kinds[i % kinds.length]));
    } else if (dom === "decimals") {
      const kinds = ["add", "sub", "mulInt", "mulSmall"] as const;
      out.push(makeDecimal(id, n, rng, kinds[i % kinds.length]));
    } else if (dom === "percentages") {
      const tiers = ["easy", "sub", "mid"] as const;
      out.push(makePercentage(id, n, rng, tiers[i % tiers.length]));
    } else if (dom === "bodmas_powers") {
      out.push(makeBodmas(id, n, rng));
    } else {
      out.push(makePlaceValue(id, n, rng));
    }
  }
  return out;
}
