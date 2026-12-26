import type { QuickMathsVisualSpec } from "../quick/VisualMathsSvg";
import type { AnnotatedVisualSpec } from "./WorkedAnnotatedVisuals";
import {
  buildFromVisualSpec,
  buildMoneyChangeExample,
  buildStrategyExample,
} from "./workedExampleVisualBuilders";

export type WorkedExampleKind =
  | "bar_bond"
  | "number_line"
  | "double_half"
  | "column_add"
  | "column_sub"
  | "multiply"
  | "bus_stop_div"
  | "fraction_add_sub"
  | "percentage"
  | "money_change"
  | "coins"
  | "visual_guide"
  | "strategy";

export interface WorkedStep {
  title: string;
  detail: string;
  highlight?: string;
}

export interface NumberLineJump {
  from: number;
  to: number;
  delta: number;
  label: string;
}

export interface WorkedExampleSpec {
  kind: WorkedExampleKind;
  methodTitle: string;
  prompt: string;
  displayEquation: string;
  answer: string;
  allowStepByStep?: boolean;
  steps: WorkedStep[];
  annotatedVisual?: AnnotatedVisualSpec;
  embeddedVisual?: QuickMathsVisualSpec;
  runningTotals?: Array<{ label: string; total: string }>;
  moneyBridge?: {
    start: number;
    end: number;
    change: number;
    jumps: Array<{ from: number; to: number; label: string }>;
  };
  strategyCard?: {
    question: string;
    method: string;
    answer: string;
  };
  barBond?: {
    whole: number;
    known: number;
    missing: number;
    mode: "add_missing" | "sub_missing";
    showTenFrames: boolean;
    bridgeMid?: number;
    tensBlocks?: { totalTens: number; knownTens: number; missingTens: number; unitValue?: number };
    bridgeLine?: { start: number; mid?: number; end: number; hop1: number; hop2?: number };
  };
  numberLine?: {
    start: number;
    end: number;
    op: "+" | "−";
    jumps: NumberLineJump[];
    showTenFrame?: { total: number; removed: number };
    tickMin?: number;
    tickMax?: number;
    tickStep?: number;
  };
  arrayVisual?: {
    rows: number;
    cols: number;
    total: number;
    mode: "multiply" | "divide";
  };
  doubleHalf?: {
    input: number;
    result: number;
    mode: "double" | "half";
    parts?: Array<{ label: string; value: number }>;
  };
  percentBar?: {
    pct: number;
    total: number;
    tenVal: number;
    result: number;
  };
  tensSticks?: {
    count: number;
    total: number;
    pvFrom: string[];
    pvTo: string[];
  };
  splitFact?: {
    wholeLabel: string;
    parts: Array<{ label: string; value: number; kind: "add" | "sub" }>;
    total: number;
  };
  columnGrid?: {
    operator: "+" | "−" | "×";
    headers: string[];
    rowA: string[];
    rowB: string[];
    carries?: string[];
    result: string[];
  };
  busStop?: {
    divisor: number;
    digits: number[];
    quotientDigits: string[];
    remainders: number[];
  };
  fractionBars?: {
    leftLabel: string;
    rightLabel: string;
    commonDen: number;
    leftNum: number;
    rightNum: number;
    op: "+" | "-";
    resultNum: number;
  };
}

const PLACE_NAMES = ["Ones", "Tens", "Hundreds", "Thousands", "Ten-thousands", "Millions"] as const;
const PLACE_HEADERS = ["O", "T", "H", "Th", "TTh", "M"] as const;

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

function padDigits(n: number, width: number): string[] {
  const s = String(n);
  return Array.from({ length: width }, (_, i) => {
    const idx = s.length - width + i;
    return idx >= 0 ? s[idx] : "";
  });
}

function buildMissingBond(
  whole: number,
  known: number,
  missing: number,
  displayEquation: string,
  originalPrompt: string,
  mode: "add_missing" | "sub_missing"
): WorkedExampleSpec {
  const showTenFrames = whole <= 20;
  const isTensTo100 = whole === 100 && known % 10 === 0 && known > 0 && known < 100;
  const candidateMid = whole === 100 && known % 10 !== 0 ? Math.ceil(known / 10) * 10 : undefined;
  const bridgeMid = candidateMid !== undefined && candidateMid < whole ? candidateMid : undefined;

  let tensBlocks: { totalTens: number; knownTens: number; missingTens: number } | undefined;
  let bridgeLine: { start: number; mid?: number; end: number; hop1: number; hop2?: number } | undefined;
  let steps: WorkedStep[];
  let methodTitle = "Number Bond & Bar Model";

  if (isTensTo100) {
    const knownTens = known / 10;
    const missingTens = missing / 10;
    methodTitle = "Bond to 100 (Tens Blocks)";
    tensBlocks = { totalTens: 10, knownTens, missingTens };
    steps = [
      {
        title: "Use your bond to 10",
        detail: `${known} is ${knownTens} tens and 100 is 10 tens.`,
        highlight: String(knownTens),
      },
      {
        title: "Find the missing tens",
        detail: `10 − ${knownTens} = ${missingTens} (because ${knownTens} + ${missingTens} = 10), so you need ${missingTens} more tens.`,
        highlight: String(missingTens),
      },
      {
        title: "Convert back from tens",
        detail: `${missingTens} tens = ${missing}, so ${displayEquation}.`,
        highlight: String(missing),
      },
    ];
  } else if (bridgeMid !== undefined) {
    const hop1 = bridgeMid - known;
    const hop2 = whole - bridgeMid;
    methodTitle = "Bridge to 100";
    bridgeLine = { start: known, mid: bridgeMid, end: whole, hop1, hop2 };
    steps = [
      {
        title: `Jump to the next ten (${bridgeMid})`,
        detail: `${known} + ${hop1} = ${bridgeMid} (using ${known % 10} + ${hop1} = 10).`,
        highlight: String(hop1),
      },
      {
        title: "Jump in tens to 100",
        detail: `${bridgeMid} + ${hop2} = ${whole}.`,
        highlight: String(hop2),
      },
      {
        title: "Add both jumps together",
        detail: `${hop1} + ${hop2} = ${missing}, so ${displayEquation}.`,
        highlight: String(missing),
      },
    ];
  } else if (whole === 100 && known > 90 && known < 100) {
    const ones = known % 10;
    methodTitle = "Bond to 100 (Ones Digit)";
    bridgeLine = { start: known, end: whole, hop1: missing };
    steps = [
      {
        title: "Spot the ones digit",
        detail: `${known} has ${ones} ones — just count on from ${known} to the next ten (100).`,
        highlight: String(ones),
      },
      {
        title: "Use your bond to 10",
        detail: `${ones} + ${missing} = 10, so ${known} + ${missing} = 100.`,
        highlight: String(missing),
      },
    ];
  } else if (showTenFrames) {
    methodTitle = `Make ${whole} (Ten-Frame & Bar)`;
    steps = [
      {
        title: `Show ${known} on the ${whole > 10 ? "20" : "10"}-frame`,
        detail: `${known} blue counters are filled. Count the empty green spaces needed to make ${whole}.`,
        highlight: String(known),
      },
      {
        title: "Turn it into subtraction",
        detail: `${whole} − ${known} = ${missing}.`,
        highlight: String(missing),
      },
      {
        title: "Check the bond",
        detail:
          mode === "add_missing"
            ? `Put both parts together: ${displayEquation}.`
            : `Take away the missing part to check: ${displayEquation}.`,
        highlight: String(missing),
      },
    ];
  } else {
    steps = [
      {
        title: "See the whole and the part",
        detail: `The whole is ${whole} and we already know one part is ${known}.`,
        highlight: String(known),
      },
      {
        title: "Turn it into subtraction",
        detail: `${whole} − ${known} = ${missing}.`,
        highlight: String(missing),
      },
      {
        title: "Check the bond",
        detail:
          mode === "add_missing"
            ? `Both parts together make the whole: ${displayEquation}.`
            : `Take away the missing part to check: ${displayEquation}.`,
        highlight: String(missing),
      },
    ];
  }

  return {
    kind: "bar_bond",
    methodTitle,
    prompt: originalPrompt,
    displayEquation,
    answer: String(missing),
    allowStepByStep: bridgeMid !== undefined,
    steps,
    barBond: { whole, known, missing, mode, showTenFrames, bridgeMid, tensBlocks, bridgeLine },
  };
}

function buildMentalSub(a: number, b: number): WorkedExampleSpec {
  const end = a - b;
  const jumps: NumberLineJump[] = [];
  const steps: WorkedStep[] = [];
  let showTenFrame: { total: number; removed: number } | undefined;

  if (a <= 10) {
    showTenFrame = { total: a, removed: b };
    jumps.push({ from: a, to: end, delta: -b, label: `−${b}` });
    steps.push({
      title: `Start with ${a}`,
      detail: `Show ${a} on the ten-frame and find ${a} on the number line.`,
      highlight: String(a),
    });
    steps.push({
      title: `Take away ${b}`,
      detail: `Cross out ${b} counter${b === 1 ? "" : "s"} (or jump back ${b}): ${a} − ${b} = ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check with addition",
      detail: `${end} + ${b} = ${a}, so ${a} − ${b} = ${end}.`,
      highlight: String(end),
    });
  } else if (a > 10 && a <= 20 && end < 10) {
    const hop1 = a - 10;
    const hop2 = b - hop1;
    jumps.push({ from: a, to: 10, delta: -hop1, label: `−${hop1}` });
    jumps.push({ from: 10, to: end, delta: -hop2, label: `−${hop2}` });
    steps.push({
      title: "Jump back to 10 first",
      detail: `Split ${b} into ${hop1} and ${hop2}. Start at ${a} and subtract ${hop1} to land on 10.`,
      highlight: "10",
    });
    steps.push({
      title: `Subtract the remaining ${hop2}`,
      detail: `10 − ${hop2} = ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check the bond",
      detail: `${end} + ${b} = ${a}.`,
      highlight: String(end),
    });
  } else if (a > 20 && b < 10 && Math.floor(end / 10) < Math.floor(a / 10) && a % 10 !== 0) {
    const tenMark = Math.floor(a / 10) * 10;
    const hop1 = a - tenMark;
    const hop2 = b - hop1;
    jumps.push({ from: a, to: tenMark, delta: -hop1, label: `−${hop1}` });
    jumps.push({ from: tenMark, to: end, delta: -hop2, label: `−${hop2}` });
    steps.push({
      title: `Bridge back to ${tenMark}`,
      detail: `Split ${b} into ${hop1} and ${hop2}. ${a} − ${hop1} = ${tenMark}.`,
      highlight: String(tenMark),
    });
    steps.push({
      title: `Take away the last ${hop2}`,
      detail: `${tenMark} − ${hop2} = ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check your answer",
      detail: `${end} + ${b} = ${a}.`,
      highlight: String(end),
    });
  } else {
    jumps.push({ from: a, to: end, delta: -b, label: `−${b}` });
    steps.push({
      title: `Start at ${a}`,
      detail: `Place ${a} on the number line.`,
      highlight: String(a),
    });
    steps.push({
      title: `Count back ${b}`,
      detail: `Jump back ${b} from ${a} to land on ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check with addition",
      detail: `${end} + ${b} = ${a}.`,
      highlight: String(end),
    });
  }

  return {
    kind: "number_line",
    methodTitle: "Number Line Count-Back",
    prompt: `${a} − ${b}`,
    displayEquation: `${a} − ${b} = ${end}`,
    answer: String(end),
    steps,
    numberLine: { start: a, end, op: "−", jumps, showTenFrame },
  };
}

function buildMentalAdd(a: number, b: number): WorkedExampleSpec {
  const start = Math.max(a, b);
  const add = Math.min(a, b);
  const end = start + add;
  const jumps: NumberLineJump[] = [];
  const steps: WorkedStep[] = [];
  const nextTen = Math.ceil((start + 0.01) / 10) * 10;

  if (start % 10 !== 0 && start < nextTen && end > nextTen) {
    const hop1 = nextTen - start;
    const hop2 = add - hop1;
    jumps.push({ from: start, to: nextTen, delta: hop1, label: `+${hop1}` });
    jumps.push({ from: nextTen, to: end, delta: hop2, label: `+${hop2}` });
    steps.push({
      title: `Start at ${start} and make ${nextTen}`,
      detail: `Split ${add} into ${hop1} + ${hop2}. First jump ${start} + ${hop1} = ${nextTen}.`,
      highlight: String(nextTen),
    });
    steps.push({
      title: `Add the remaining ${hop2}`,
      detail: `${nextTen} + ${hop2} = ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check the total",
      detail: `${a} + ${b} = ${end}.`,
      highlight: String(end),
    });
  } else {
    jumps.push({ from: start, to: end, delta: add, label: `+${add}` });
    steps.push({
      title: `Start with the bigger number (${start})`,
      detail: `Putting ${start} first makes it quicker to count on ${add}.`,
      highlight: String(start),
    });
    steps.push({
      title: `Count on ${add}`,
      detail: `Jump forward ${add} from ${start} to land on ${end}.`,
      highlight: String(end),
    });
    steps.push({
      title: "Check the total",
      detail: `${a} + ${b} = ${end}.`,
      highlight: String(end),
    });
  }

  return {
    kind: "number_line",
    methodTitle: "Number Line Jump",
    prompt: `${a} + ${b}`,
    displayEquation: `${a} + ${b} = ${end}`,
    answer: String(end),
    steps,
    numberLine: { start, end, op: "+", jumps },
  };
}

function buildDoubleHalf(n: number, mode: "double" | "half"): WorkedExampleSpec {
  const result = mode === "double" ? n * 2 : n / 2;
  const tens = Math.floor(n / 10) * 10;
  const ones = n % 10;
  const useParts = n >= 12 && tens > 0 && ones > 0;
  const parts = useParts
    ? mode === "double"
      ? [
          { label: `Double ${tens}`, value: tens * 2 },
          { label: `Double ${ones}`, value: ones * 2 },
        ]
      : [
          { label: `Half of ${tens}`, value: tens / 2 },
          { label: `Half of ${ones}`, value: ones / 2 },
        ]
    : undefined;

  const steps: WorkedStep[] = [];
  if (parts) {
    steps.push({
      title: `Partition ${n}`,
      detail: `Split ${n} into ${tens} and ${ones}.`,
    });
    steps.push({
      title: mode === "double" ? "Double each part" : "Halve each part",
      detail: `${parts[0].label} = ${parts[0].value}, and ${parts[1].label} = ${parts[1].value}.`,
    });
    steps.push({
      title: "Add the parts together",
      detail: `${parts[0].value} + ${parts[1].value} = ${result}.`,
      highlight: String(result),
    });
  } else {
    steps.push({
      title: mode === "double" ? `Add ${n} to itself` : `Share ${n} equally into 2 groups`,
      detail: mode === "double" ? `${n} + ${n} = ${result}.` : `${n} ÷ 2 = ${result}.`,
      highlight: String(result),
    });
    steps.push({
      title: "Check the inverse",
      detail: mode === "double" ? `Half of ${result} = ${n}.` : `Double ${result} = ${n}.`,
      highlight: String(result),
    });
  }

  return {
    kind: "double_half",
    methodTitle: mode === "double" ? "Partition & Double" : "Partition & Halve",
    prompt: mode === "double" ? `Double ${n}` : `Half of ${n}`,
    displayEquation: mode === "double" ? `Double ${n} = ${result}` : `Half of ${n} = ${result}`,
    answer: String(result),
    steps,
    doubleHalf: { input: n, result, mode, parts },
  };
}

function buildColumnAdd(a: number, b: number): WorkedExampleSpec {
  const total = a + b;
  const width = Math.max(String(a).length, String(b).length, String(total).length);
  const headers = Array.from({ length: width }, (_, i) => PLACE_HEADERS[width - 1 - i] ?? "");
  const digitsA = padDigits(a, width);
  const digitsB = padDigits(b, width);
  const result = padDigits(total, width);
  const carries: string[] = Array(width).fill("");
  const steps: WorkedStep[] = [];

  let carry = 0;
  for (let i = width - 1; i >= 0; i -= 1) {
    const placeIdx = width - 1 - i;
    const da = Number(digitsA[i] || "0");
    const db = Number(digitsB[i] || "0");
    const sum = da + db + carry;
    const write = sum % 10;
    const nextCarry = Math.floor(sum / 10);
    const place = PLACE_NAMES[placeIdx] ?? `Column ${placeIdx + 1}`;
    const carryNote = carry > 0 ? ` + ${carry} carried` : "";
    steps.push({
      title: `Add the ${place}`,
      detail:
        nextCarry > 0
          ? `${da} + ${db}${carryNote} = ${sum}. Write ${write}, carry ${nextCarry} to the next column.`
          : `${da} + ${db}${carryNote} = ${sum}. Write ${write}.`,
      highlight: String(write),
    });
    if (nextCarry > 0 && i > 0) {
      carries[i - 1] = String(nextCarry);
    }
    carry = nextCarry;
  }

  return {
    kind: "column_add",
    methodTitle: "Column Addition",
    prompt: `${a} + ${b}`,
    displayEquation: `${a} + ${b} = ${total}`,
    answer: String(total),
    allowStepByStep: true,
    steps,
    columnGrid: { operator: "+", headers, rowA: digitsA, rowB: digitsB, carries, result },
  };
}

function buildColumnSub(a: number, b: number): WorkedExampleSpec {
  const diff = a - b;
  const width = Math.max(String(a).length, String(b).length);
  const headers = Array.from({ length: width }, (_, i) => PLACE_HEADERS[width - 1 - i] ?? "");
  const digitsA = padDigits(a, width);
  const digitsB = padDigits(b, width);
  const result = padDigits(diff, width);
  const work = digitsA.map((d) => Number(d || "0"));
  const carries: string[] = Array(width).fill("");
  const steps: WorkedStep[] = [];

  for (let i = width - 1; i >= 0; i -= 1) {
    const placeIdx = width - 1 - i;
    const place = PLACE_NAMES[placeIdx] ?? `Column ${placeIdx + 1}`;
    const db = Number(digitsB[i] || "0");
    if (i === 0 && work[i] === 0 && db === 0) {
      continue;
    }
    if (work[i] < db) {
      let borrowFrom = i - 1;
      while (borrowFrom >= 0 && work[borrowFrom] === 0) borrowFrom -= 1;
      if (borrowFrom >= 0) {
        work[borrowFrom] -= 1;
        carries[borrowFrom] = String(work[borrowFrom]);
        for (let k = borrowFrom + 1; k < i; k += 1) {
          work[k] = 9;
          carries[k] = "9";
        }
        work[i] += 10;
        carries[i] = String(work[i]);
        steps.push({
          title: `Exchange for the ${place}`,
          detail: `Can't take ${db} from ${work[i] - 10}. Exchange from the left to make ${work[i]}, then ${work[i]} − ${db} = ${work[i] - db}.`,
          highlight: String(work[i] - db),
        });
      }
    } else {
      steps.push({
        title: `Subtract the ${place}`,
        detail: `${work[i]} − ${db} = ${work[i] - db}.`,
        highlight: String(work[i] - db),
      });
    }
  }

  return {
    kind: "column_sub",
    methodTitle: "Column Subtraction",
    prompt: `${a} − ${b}`,
    displayEquation: `${a} − ${b} = ${diff}`,
    answer: String(diff),
    allowStepByStep: true,
    steps,
    columnGrid: { operator: "−", headers, rowA: digitsA, rowB: digitsB, carries, result },
  };
}

function buildMultiply(a: number, b: number): WorkedExampleSpec {
  const prod = a * b;
  if (a <= 12 && b <= 12) {
    // 1. × 10 — Base-10 Dienes tens sticks + H | T | O Place Value shift
    if (a === 10 || b === 10) {
      const n = a === 10 ? b : a;
      const seq = Array.from({ length: n }, (_, i) => (i + 1) * 10).join(", ");
      const pvFrom = padDigits(n, 3);
      const pvTo = padDigits(prod, 3);
      return {
        kind: "multiply",
        methodTitle: "Tens Sticks & Place Value",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        tensSticks: { count: n, total: prod, pvFrom, pvTo },
        steps: [
          {
            title: `${n} lots of 10`,
            detail: `Count ${n} tens sticks in 10s: ${seq}.`,
            highlight: String(prod),
          },
          {
            title: "Move one column left on the Place Value chart",
            detail: `Multiply by 10 by shifting ${n} one column left (Ones → Tens) and putting 0 in the empty Ones column → ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    // 2. × 2 — Doubling (equal bars)
    if (a === 2 || b === 2) {
      const n = a === 2 ? b : a;
      return {
        kind: "multiply",
        methodTitle: "Doubling",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        doubleHalf: { input: n, result: prod, mode: "double" },
        steps: [
          {
            title: `Double ${n}`,
            detail: `2 lots of ${n} is the same as ${n} + ${n}.`,
          },
          {
            title: "Add together",
            detail: `${n} + ${n} = ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    // 3. × 5 — Equal jumps of 5 on a number line
    if (a === 5 || b === 5) {
      const n = a === 5 ? b : a;
      const jumps: NumberLineJump[] = Array.from({ length: n }, (_, i) => ({
        from: i * 5,
        to: (i + 1) * 5,
        delta: 5,
        label: "+5",
      }));
      const seq = jumps.map((j) => j.to).join(", ");
      return {
        kind: "multiply",
        methodTitle: "Count in 5s",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        numberLine: { start: 0, end: prod, op: "+", jumps },
        steps: [
          {
            title: `Make ${n} equal jumps of 5`,
            detail: `Start at 0 and count in 5s: ${seq}.`,
            highlight: String(prod),
          },
          {
            title: "Half of × 10 trick",
            detail: `10 × ${n} = ${n * 10}, and half of ${n * 10} is ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    // 4. × 4 — Double, then double again
    if (a === 4 || b === 4) {
      const n = a === 4 ? b : a;
      const doubled = n * 2;
      return {
        kind: "multiply",
        methodTitle: "Double, Then Double Again",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        splitFact: {
          wholeLabel: `${a} × ${b} = Double ${doubled}`,
          parts: [
            { label: `2 × ${n} (double)`, value: doubled, kind: "add" },
            { label: `2 × ${n} (double again)`, value: doubled, kind: "add" },
          ],
          total: prod,
        },
        steps: [
          {
            title: `First double ${n}`,
            detail: `2 × ${n} = ${doubled}.`,
            highlight: String(doubled),
          },
          {
            title: `Then double ${doubled}`,
            detail: `${doubled} + ${doubled} = ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    // 5. × 9 — 10 lots, take away 1 lot
    if (a === 9 || b === 9) {
      const n = a === 9 ? b : a;
      const tenLots = n * 10;
      return {
        kind: "multiply",
        methodTitle: "10 Lots Take Away 1 Lot",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        splitFact: {
          wholeLabel: `9 × ${n} = 10 × ${n} − 1 × ${n}`,
          parts: [
            { label: `10 × ${n}`, value: tenLots, kind: "add" },
            { label: `− 1 × ${n}`, value: n, kind: "sub" },
          ],
          total: prod,
        },
        steps: [
          {
            title: `Find 10 × ${n} first`,
            detail: `9 lots is just 1 lot fewer than 10 lots: 10 × ${n} = ${tenLots}.`,
            highlight: String(tenLots),
          },
          {
            title: `Take away ${n}`,
            detail: `${tenLots} − ${n} = ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    // 6. × 6, 7, 8 (and larger 3× facts) — Split into friendly facts (5× + rest)
    const small = Math.min(a, b);
    const big = Math.max(a, b);
    if (small >= 6 && small <= 8) {
      const rem = small - 5;
      const fivePart = 5 * big;
      const remPart = rem * big;
      return {
        kind: "multiply",
        methodTitle: "Split Into Friendly Facts",
        prompt: `${a} × ${b}`,
        displayEquation: `${a} × ${b} = ${prod}`,
        answer: String(prod),
        splitFact: {
          wholeLabel: `${small} × ${big} = 5 × ${big} + ${rem} × ${big}`,
          parts: [
            { label: `5 × ${big}`, value: fivePart, kind: "add" },
            { label: `${rem} × ${big}`, value: remPart, kind: "add" },
          ],
          total: prod,
        },
        steps: [
          {
            title: `Split ${small} into 5 + ${rem}`,
            detail: `Use two facts you already know: 5 × ${big} = ${fivePart} and ${rem} × ${big} = ${remPart}.`,
          },
          {
            title: "Add the two parts together",
            detail: `${fivePart} + ${remPart} = ${prod}.`,
            highlight: String(prod),
          },
        ],
      };
    }

    const groups = Math.min(a, b);
    const size = Math.max(a, b);
    const seq = Array.from({ length: groups }, (_, i) => (i + 1) * size).join(", ");
    return {
      kind: "multiply",
      methodTitle: "Equal Groups & Skip-Counting",
      prompt: `${a} × ${b}`,
      displayEquation: `${a} × ${b} = ${prod}`,
      answer: String(prod),
      arrayVisual: { rows: groups, cols: size, total: prod, mode: "multiply" },
      steps: [
        {
          title: `${groups} equal rows of ${size}`,
          detail: `Count in ${size}s ${groups} times: ${seq}.`,
          highlight: String(prod),
        },
        {
          title: "Check by swapping the numbers",
          detail: `${size} × ${groups} = ${prod} as well.`,
          highlight: String(prod),
        },
      ],
    };
  }

  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const width = Math.max(String(big).length, String(small).length, String(prod).length);
  const headers = Array.from({ length: width }, (_, i) => PLACE_HEADERS[width - 1 - i] ?? "");
  const steps: WorkedStep[] = [];

  if (small < 10) {
    const sDigits = String(big).split("").map(Number);
    let place = 1;
    for (let i = sDigits.length - 1; i >= 0; i -= 1) {
      const part = sDigits[i] * place;
      steps.push({
        title: `Multiply ${part} × ${small}`,
        detail: `${sDigits[i]} × ${small} = ${sDigits[i] * small}, so ${part} × ${small} = ${part * small}.`,
        highlight: String(part * small),
      });
      place *= 10;
    }
    steps.push({
      title: "Add the parts together",
      detail: `Combine the place-value products to get ${prod}.`,
      highlight: String(prod),
    });
  } else {
    const ones = small % 10;
    const tens = Math.floor(small / 10) * 10;
    steps.push({ title: `Partition ${small}`, detail: `Split ${small} into ${tens} + ${ones}.` });
    steps.push({
      title: `Multiply by ${ones}`,
      detail: `${big} × ${ones} = ${big * ones}.`,
      highlight: String(big * ones),
    });
    steps.push({
      title: `Multiply by ${tens}`,
      detail: `${big} × ${tens} = ${big * tens}.`,
      highlight: String(big * tens),
    });
    steps.push({
      title: "Add the two partial products",
      detail: `${big * tens} + ${big * ones} = ${prod}.`,
      highlight: String(prod),
    });
  }

  return {
    kind: "multiply",
    methodTitle: small < 10 ? "Short Multiplication" : "Long Multiplication",
    prompt: `${a} × ${b}`,
    displayEquation: `${a} × ${b} = ${prod}`,
    answer: String(prod),
    allowStepByStep: true,
    steps,
    columnGrid: {
      operator: "×",
      headers,
      rowA: padDigits(big, width),
      rowB: padDigits(small, width),
      result: padDigits(prod, width),
    },
  };
}

function buildDivision(dividend: number, divisor: number): WorkedExampleSpec {
  const quotient = dividend / divisor;
  if (dividend <= 144 && divisor <= 12 && quotient <= 12) {
    return {
      kind: "bus_stop_div",
      methodTitle: "Equal Grouping & Division Fact",
      prompt: `${dividend} ÷ ${divisor}`,
      displayEquation: `${dividend} ÷ ${divisor} = ${quotient}`,
      answer: String(quotient),
      arrayVisual: { rows: divisor, cols: quotient, total: dividend, mode: "divide" },
      steps: [
        {
          title: `Share ${dividend} into ${divisor} equal rows`,
          detail: `Arrange all ${dividend} dots evenly across ${divisor} groups.`,
        },
        {
          title: "Count one row",
          detail: `Each group has ${quotient} dots.`,
          highlight: String(quotient),
        },
        {
          title: "Check with multiplication",
          detail: `${divisor} × ${quotient} = ${dividend}.`,
          highlight: String(quotient),
        },
      ],
    };
  }

  const digits = String(dividend).split("").map(Number);
  const quotientDigits: string[] = [];
  const remainders: number[] = [];
  const steps: WorkedStep[] = [];
  let rem = 0;

  for (let i = 0; i < digits.length; i += 1) {
    const current = rem * 10 + digits[i];
    const q = Math.floor(current / divisor);
    const nextRem = current % divisor;
    quotientDigits.push(String(q));
    remainders.push(rem);
    steps.push({
      title: `Divide ${current} by ${divisor}`,
      detail:
        nextRem > 0
          ? `${divisor} goes into ${current} ${q} time${q === 1 ? "" : "s"} with ${nextRem} left over — carry ${nextRem} to the next digit.`
          : `${divisor} goes into ${current} exactly ${q} time${q === 1 ? "" : "s"}.`,
      highlight: String(q),
    });
    rem = nextRem;
  }

  const answer = String(Math.floor(dividend / divisor));
  steps.push({
    title: "Read the answer on top",
    detail: `Putting the quotient digits together gives ${answer}. Check: ${answer} × ${divisor} = ${dividend}.`,
    highlight: answer,
  });

  return {
    kind: "bus_stop_div",
    methodTitle: "Bus-Stop Short Division",
    prompt: `${dividend} ÷ ${divisor}`,
    displayEquation: `${dividend} ÷ ${divisor} = ${answer}`,
    answer,
    allowStepByStep: true,
    steps,
    busStop: { divisor, digits, quotientDigits, remainders },
  };
}

function buildFractionAddSub(
  n1: number,
  d1: number,
  op: "+" | "-",
  n2: number,
  d2: number,
  expectedAnswer: string
): WorkedExampleSpec {
  const commonDen = lcm(d1, d2);
  const eq1 = n1 * (commonDen / d1);
  const eq2 = n2 * (commonDen / d2);
  const rawNum = op === "+" ? eq1 + eq2 : eq1 - eq2;
  const g = gcd(rawNum, commonDen);
  const simpNum = rawNum / g;
  const simpDen = commonDen / g;
  const sym = op === "+" ? "+" : "−";
  const simplifiedText = simpDen === 1 ? String(simpNum) : `${simpNum}/${simpDen}`;
  const ans = expectedAnswer || simplifiedText;

  const steps: WorkedStep[] = [
    {
      title: "Find a common denominator",
      detail:
        d1 === d2
          ? `Both fractions already share denominator ${commonDen}.`
          : `The lowest common multiple of ${d1} and ${d2} is ${commonDen}.`,
      highlight: String(commonDen),
    },
    {
      title: "Convert to equivalent fractions",
      detail: `${n1}/${d1} = ${eq1}/${commonDen} and ${n2}/${d2} = ${eq2}/${commonDen}.`,
    },
    {
      title: `${op === "+" ? "Add" : "Subtract"} the numerators`,
      detail: `${eq1} ${sym} ${eq2} = ${rawNum}, keeping denominator ${commonDen} → ${rawNum}/${commonDen}.`,
      highlight: `${rawNum}/${commonDen}`,
    },
  ];
  if (g > 1 || simpDen === 1) {
    steps.push({
      title: "Simplify your answer",
      detail: `Divide top and bottom by ${g}: ${rawNum}/${commonDen} = ${simplifiedText}.`,
      highlight: simplifiedText,
    });
  }

  return {
    kind: "fraction_add_sub",
    methodTitle: op === "+" ? "Adding Fractions" : "Subtracting Fractions",
    prompt: `${n1}/${d1} ${sym} ${n2}/${d2}`,
    displayEquation: `${n1}/${d1} ${sym} ${n2}/${d2} = ${ans}`,
    answer: ans,
    allowStepByStep: true,
    steps,
    fractionBars: {
      leftLabel: `${eq1}/${commonDen}`,
      rightLabel: `${eq2}/${commonDen}`,
      commonDen,
      leftNum: eq1,
      rightNum: eq2,
      op,
      resultNum: rawNum,
    },
  };
}

function buildPercentage(pct: number, total: number): WorkedExampleSpec {
  const ten = total / 10;
  const five = total / 20;
  const one = total / 100;
  const exact = (pct / 100) * total;
  const tensCount = Math.floor(pct / 10);
  const remAfterTens = pct - tensCount * 10;
  const hasFive = remAfterTens >= 5;
  const onesCount = remAfterTens - (hasFive ? 5 : 0);

  const steps: WorkedStep[] = [
    {
      title: "Find 10% first",
      detail: `Split ${total} into 10 equal parts: ${total} ÷ 10 = ${ten}.`,
      highlight: String(ten),
    },
  ];
  const parts: string[] = [];
  if (tensCount > 0) {
    const val = tensCount * ten;
    parts.push(`${tensCount * 10}% (${val})`);
    if (tensCount > 1) {
      steps.push({
        title: `Scale up to ${tensCount * 10}%`,
        detail: `${tensCount} × ${ten} = ${val}.`,
        highlight: String(val),
      });
    }
  }
  if (hasFive) {
    parts.push(`5% (${five})`);
    steps.push({
      title: "Find 5% (half of 10%)",
      detail: `${ten} ÷ 2 = ${five}.`,
      highlight: String(five),
    });
  }
  if (onesCount > 0) {
    parts.push(`${onesCount}% (${onesCount * one})`);
    steps.push({
      title: `Find ${onesCount}%`,
      detail: `1% = ${total} ÷ 100 = ${one}, so ${onesCount}% = ${onesCount * one}.`,
      highlight: String(onesCount * one),
    });
  }
  steps.push({
    title: "Add the chunks together",
    detail: `${parts.join(" + ")} = ${exact}.`,
    highlight: String(exact),
  });

  return {
    kind: "percentage",
    methodTitle: "Percentage Bar & Chunking",
    prompt: `${pct}% of ${total}`,
    displayEquation: `${pct}% of ${total} = ${exact}`,
    answer: String(exact),
    allowStepByStep: true,
    steps,
    percentBar: { pct, total, tenVal: ten, result: exact },
  };
}

export function buildWorkedExample(
  prompt: string,
  expectedAnswer: string,
  fallbackHint?: string,
  visualSpec?: QuickMathsVisualSpec
): WorkedExampleSpec | null {
  if (visualSpec) {
    const fromVisual = buildFromVisualSpec(prompt, expectedAnswer, fallbackHint, visualSpec);
    if (fromVisual) return fromVisual;
  }

  const raw = prompt.replace(/\s+/g, " ").trim();

  // Missing-number bonds: "a + ? = target", "? + a = target"
  const addMissRight = /^(\d+)\s*\+\s*\?\s*=\s*(\d+)$/.exec(raw);
  if (addMissRight) {
    const known = Number(addMissRight[1]);
    const whole = Number(addMissRight[2]);
    if (whole >= known && whole > 0) {
      const missing = whole - known;
      return buildMissingBond(whole, known, missing, `${known} + ${missing} = ${whole}`, raw, "add_missing");
    }
  }
  const addMissLeft = /^\?\s*\+\s*(\d+)\s*=\s*(\d+)$/.exec(raw);
  if (addMissLeft) {
    const known = Number(addMissLeft[1]);
    const whole = Number(addMissLeft[2]);
    if (whole >= known && whole > 0) {
      const missing = whole - known;
      return buildMissingBond(whole, known, missing, `${missing} + ${known} = ${whole}`, raw, "add_missing");
    }
  }
  // "target − ? = a"
  const subMissMid = /^(\d+)\s*[\-−]\s*\?\s*=\s*(\d+)$/.exec(raw);
  if (subMissMid) {
    const whole = Number(subMissMid[1]);
    const known = Number(subMissMid[2]);
    if (whole >= known && whole > 0) {
      const missing = whole - known;
      return buildMissingBond(whole, known, missing, `${whole} − ${missing} = ${known}`, raw, "sub_missing");
    }
  }

  const cleaned = raw
    .replace(/=\s*\?.*$/, "")
    .replace(/=\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

  // Doubles & halves
  const doubleMatch = /^Double\s+(\d+)$/i.exec(cleaned);
  if (doubleMatch) {
    const n = Number(doubleMatch[1]);
    if (n > 0 && n <= 500) return buildDoubleHalf(n, "double");
  }
  const halfMatch = /^Half of\s+(\d+)$/i.exec(cleaned);
  if (halfMatch) {
    const n = Number(halfMatch[1]);
    if (n > 0 && n % 2 === 0 && n <= 1000) return buildDoubleHalf(n, "half");
  }

  const fracMatch = /^(\d+)\/(\d+)\s*([+\-−])\s*(\d+)\/(\d+)$/.exec(cleaned);
  if (fracMatch) {
    const n1 = Number(fracMatch[1]);
    const d1 = Number(fracMatch[2]);
    const op: "+" | "-" = fracMatch[3] === "+" ? "+" : "-";
    const n2 = Number(fracMatch[4]);
    const d2 = Number(fracMatch[5]);
    if (d1 > 0 && d2 > 0 && d1 <= 24 && d2 <= 24) {
      return buildFractionAddSub(n1, d1, op, n2, d2, expectedAnswer);
    }
  }

  const pctMatch = /^(\d+)%\s*of\s*£?(\d+(?:\.\d+)?)$/i.exec(cleaned);
  if (pctMatch) {
    const pct = Number(pctMatch[1]);
    const total = Number(pctMatch[2]);
    if (pct > 0 && pct <= 100 && total > 0) {
      return buildPercentage(pct, total);
    }
  }

  const addMatch = /^(\d+)\s*\+\s*(\d+)$/.exec(cleaned);
  if (addMatch) {
    const a = Number(addMatch[1]);
    const b = Number(addMatch[2]);
    if ((a <= 20 && b <= 20) || (Math.max(a, b) <= 100 && Math.min(a, b) < 10)) {
      return buildMentalAdd(a, b);
    }
    return buildColumnAdd(a, b);
  }

  const subMatch = /^(\d+)\s*[\-−]\s*(\d+)$/.exec(cleaned);
  if (subMatch) {
    const a = Number(subMatch[1]);
    const b = Number(subMatch[2]);
    if (a >= b) {
      if (a <= 20 || (b < 10 && a <= 100)) {
        return buildMentalSub(a, b);
      }
      return buildColumnSub(a, b);
    }
  }

  const mulMatch = /^(\d+)\s*[×xX*]\s*(\d+)$/.exec(cleaned);
  if (mulMatch) {
    return buildMultiply(Number(mulMatch[1]), Number(mulMatch[2]));
  }

  const divMatch = /^(\d+)\s*[÷/]\s*(\d+)$/.exec(cleaned);
  if (divMatch) {
    const dividend = Number(divMatch[1]);
    const divisor = Number(divMatch[2]);
    if (divisor >= 2 && divisor <= 12 && dividend % divisor === 0 && dividend >= divisor) {
      return buildDivision(dividend, divisor);
    }
  }

  const moneyExample = buildMoneyChangeExample(prompt, expectedAnswer, visualSpec);
  if (moneyExample) return moneyExample;

  return buildStrategyExample(prompt, expectedAnswer, fallbackHint);
}
