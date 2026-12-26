export type WorkedExampleKind =
  | "column_add"
  | "column_sub"
  | "multiply"
  | "bus_stop_div"
  | "fraction_add_sub"
  | "percentage"
  | "generic";

export interface WorkedStep {
  title: string;
  detail: string;
  highlight?: string;
}

export interface WorkedExampleSpec {
  kind: WorkedExampleKind;
  methodTitle: string;
  prompt: string;
  answer: string;
  steps: WorkedStep[];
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
    answer: String(total),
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
    answer: String(diff),
    steps,
    columnGrid: { operator: "−", headers, rowA: digitsA, rowB: digitsB, carries, result },
  };
}

function buildMultiply(a: number, b: number): WorkedExampleSpec {
  const prod = a * b;
  if (a <= 12 && b <= 12) {
    const groups = Math.min(a, b);
    const size = Math.max(a, b);
    const seq = Array.from({ length: groups }, (_, i) => (i + 1) * size).join(", ");
    return {
      kind: "multiply",
      methodTitle: "Times-Table Grouping",
      prompt: `${a} × ${b}`,
      answer: String(prod),
      steps: [
        {
          title: "Picture equal groups",
          detail: `${a} × ${b} means ${groups} equal groups of ${size}.`,
        },
        {
          title: `Skip-count in ${size}s`,
          detail: `Count up ${groups} times: ${seq}.`,
          highlight: String(prod),
        },
        {
          title: "Check with the fact family",
          detail: `${prod} ÷ ${size} = ${groups}, so ${a} × ${b} = ${prod}.`,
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
    steps.push({
      title: `Partition ${small}`,
      detail: `Split ${small} into ${tens} + ${ones}.`,
    });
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
    answer: String(prod),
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

function buildBusStop(dividend: number, divisor: number): WorkedExampleSpec {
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
    answer,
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
    answer: expectedAnswer || simplifiedText,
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
      detail: `Divide ${total} by 10 to get 10% = ${ten}.`,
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
    methodTitle: "Percentage Chunking",
    prompt: `${pct}% of ${total}`,
    answer: String(exact),
    steps,
  };
}

export function buildWorkedExample(
  prompt: string,
  expectedAnswer: string,
  fallbackHint?: string
): WorkedExampleSpec | null {
  const cleaned = prompt
    .replace(/=\s*\?.*$/, "")
    .replace(/=\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();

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
    return buildColumnAdd(Number(addMatch[1]), Number(addMatch[2]));
  }

  const subMatch = /^(\d+)\s*[\-−]\s*(\d+)$/.exec(cleaned);
  if (subMatch) {
    const a = Number(subMatch[1]);
    const b = Number(subMatch[2]);
    if (a >= b) return buildColumnSub(a, b);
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
      return buildBusStop(dividend, divisor);
    }
  }

  const hint = fallbackHint?.trim();
  if (hint) {
    return {
      kind: "generic",
      methodTitle: "Step-by-Step Method",
      prompt: cleaned || prompt,
      answer: expectedAnswer,
      steps: [
        { title: "Read the question carefully", detail: cleaned || prompt },
        { title: "Key method", detail: hint },
        { title: "Final answer", detail: `The answer is ${expectedAnswer}.`, highlight: expectedAnswer },
      ],
    };
  }

  return null;
}
