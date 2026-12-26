import { hasQuickMathsVisual, type QuickMathsVisualSpec } from "../quick/VisualMathsSvg";
import type { NumberLineJump, WorkedExampleSpec, WorkedStep } from "./workedExampleEngine";

function parsePence(raw: string): number | null {
  const clean = raw.trim().replace(/\s+/g, "");
  const poundMatch = /^£(\d+)(?:\.(\d{1,2}))?$/.exec(clean);
  if (poundMatch) {
    const pounds = Number(poundMatch[1]);
    const penceStr = (poundMatch[2] ?? "").padEnd(2, "0");
    return pounds * 100 + (penceStr ? Number(penceStr) : 0);
  }
  const penceMatch = /^(\d+)p$/i.exec(clean);
  if (penceMatch) return Number(penceMatch[1]);
  return null;
}

function fmtMoney(pence: number): string {
  if (pence < 100) return `${pence}p`;
  const pounds = Math.floor(pence / 100);
  const rem = pence % 100;
  return rem === 0 ? `£${pounds}` : `£${pounds}.${String(rem).padStart(2, "0")}`;
}

export function buildMoneyChangeExample(
  prompt: string,
  expectedAnswer: string,
  visual?: QuickMathsVisualSpec
): WorkedExampleSpec | null {
  let priceRaw = visual?.money?.priceTag?.price;
  let paidRaw = visual?.money?.priceTag?.paid;

  if (!priceRaw || !paidRaw) {
    const textMatch = /costs?\s+(£\d+(?:\.\d{1,2})?|\d+p).*?pay\s+with\s+(£\d+(?:\.\d{1,2})?|\d+p)/i.exec(
      prompt
    );
    if (textMatch) {
      priceRaw = textMatch[1];
      paidRaw = textMatch[2];
    }
  }

  if (!priceRaw || !paidRaw) return null;
  const price = parsePence(priceRaw);
  const paid = parsePence(paidRaw);
  if (price === null || paid === null || paid <= price) return null;

  const change = paid - price;
  const nextTen = Math.ceil(price / 10) * 10;
  const nextPound = Math.ceil(price / 100) * 100;

  const jumps: NumberLineJump[] = [];
  const steps: WorkedStep[] = [];
  let cursor = price;

  if (price % 10 !== 0 && nextTen < paid) {
    const hop = nextTen - price;
    jumps.push({ from: price, to: nextTen, delta: hop, label: `+${fmtMoney(hop)}` });
    steps.push({
      title: `Count up to ${fmtMoney(nextTen)}`,
      detail: `${fmtMoney(price)} + ${fmtMoney(hop)} = ${fmtMoney(nextTen)}.`,
      highlight: fmtMoney(hop),
    });
    cursor = nextTen;
  }

  if (cursor < nextPound && nextPound < paid) {
    const hop = nextPound - cursor;
    jumps.push({ from: cursor, to: nextPound, delta: hop, label: `+${fmtMoney(hop)}` });
    steps.push({
      title: `Count up to ${fmtMoney(nextPound)}`,
      detail: `${fmtMoney(cursor)} + ${fmtMoney(hop)} = ${fmtMoney(nextPound)}.`,
      highlight: fmtMoney(hop),
    });
    cursor = nextPound;
  }

  if (cursor < paid) {
    const hop = paid - cursor;
    jumps.push({ from: cursor, to: paid, delta: hop, label: `+${fmtMoney(hop)}` });
    steps.push({
      title: `Jump to ${fmtMoney(paid)}`,
      detail: `${fmtMoney(cursor)} + ${fmtMoney(hop)} = ${fmtMoney(paid)}.`,
      highlight: fmtMoney(hop),
    });
  }

  if (jumps.length > 1) {
    const partsText = jumps.map((j) => fmtMoney(j.delta)).join(" + ");
    steps.push({
      title: "Add the jumps together",
      detail: `${partsText} = ${fmtMoney(change)} change.`,
      highlight: fmtMoney(change),
    });
  } else {
    steps.push({
      title: "Your change",
      detail: `${fmtMoney(paid)} − ${fmtMoney(price)} = ${fmtMoney(change)}.`,
      highlight: fmtMoney(change),
    });
  }

  return {
    kind: "money_change",
    methodTitle: "Shopkeeper's Count-Up",
    prompt,
    displayEquation: `${fmtMoney(paid)} − ${fmtMoney(price)} = ${expectedAnswer || fmtMoney(change)}`,
    answer: expectedAnswer || fmtMoney(change),
    allowStepByStep: jumps.length >= 2,
    steps,
    moneyBridge: {
      start: price,
      end: paid,
      change,
      jumps: jumps.map((j) => ({
        from: j.from,
        to: j.to,
        label: j.label,
      })),
    },
  };
}

export function buildFromVisualSpec(
  prompt: string,
  expectedAnswer: string,
  fallbackHint: string | undefined,
  visual: QuickMathsVisualSpec
): WorkedExampleSpec | null {
  // 1. Price tag / money change
  if (visual.money?.priceTag) {
    return buildMoneyChangeExample(prompt, expectedAnswer, visual);
  }

  // 2. Counting UK coins
  if (visual.money?.coins && visual.money.coins.length > 0) {
    const sorted = [...visual.money.coins].sort((a, b) => b - a);
    let running = 0;
    const runningTotals = sorted.map((c) => {
      running += c;
      return { label: fmtMoney(c), total: fmtMoney(running) };
    });
    return {
      kind: "coins",
      methodTitle: "Count Biggest Coins First",
      prompt,
      displayEquation: `Total = ${expectedAnswer || fmtMoney(running)}`,
      answer: expectedAnswer || fmtMoney(running),
      allowStepByStep: false,
      embeddedVisual: { money: { coins: sorted } },
      runningTotals,
      steps: [
        {
          title: "Start with the biggest coin",
          detail: `Order coins largest to smallest: ${sorted.map(fmtMoney).join(", ")}.`,
        },
        {
          title: "Keep a running total",
          detail: `${runningTotals.map((r) => r.total).join(" → ")}. Total = ${expectedAnswer || fmtMoney(running)}.`,
          highlight: expectedAnswer || fmtMoney(running),
        },
      ],
    };
  }

  // 3. Number line reading
  if (visual.numberLine) {
    const { min, max, step, marker } = visual.numberLine;
    const jumps: NumberLineJump[] = [];
    for (let v = min; v < marker && jumps.length < 10; v += step) {
      jumps.push({ from: v, to: Math.min(marker, v + step), delta: step, label: `+${step}` });
    }
    return {
      kind: "number_line",
      methodTitle: `Count in Jumps of ${step}`,
      prompt,
      displayEquation: `Answer: ${expectedAnswer || marker}`,
      answer: expectedAnswer || String(marker),
      allowStepByStep: false,
      numberLine: {
        start: min,
        end: marker,
        op: "+",
        jumps,
        tickMin: min,
        tickMax: max,
        tickStep: step,
      },
      steps: [
        {
          title: `Spot the step size (${step})`,
          detail: `Each tick mark increases by ${step}.`,
        },
        {
          title: `Count on from ${min} to the arrow`,
          detail:
            fallbackHint?.trim() ||
            `Count in ${step}s from ${min} until you reach the red arrow at ${marker}.`,
          highlight: String(marker),
        },
      ],
    };
  }

  // 4. Part-whole model
  if (visual.partWhole) {
    const pw = visual.partWhole;
    const wholeNum = typeof pw.whole === "number" ? pw.whole : Number(expectedAnswer);
    const knownNum =
      typeof pw.left === "number" && typeof pw.right === "number"
        ? pw.left
        : typeof pw.left === "number"
          ? pw.left
          : Number(pw.right);
    const missingNum =
      pw.whole === "?" && typeof pw.left === "number" && typeof pw.right === "number"
        ? pw.left + pw.right
        : wholeNum - knownNum;
    if (Number.isFinite(wholeNum) && Number.isFinite(knownNum) && Number.isFinite(missingNum) && wholeNum > 0) {
      const findingWhole = pw.whole === "?";
      return {
        kind: "bar_bond",
        methodTitle: "Part-Whole Model",
        prompt,
        displayEquation: findingWhole
          ? `${pw.left} + ${pw.right} = ${wholeNum}`
          : `${wholeNum} − ${knownNum} = ${missingNum}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        barBond: {
          whole: wholeNum,
          known: knownNum,
          missing: findingWhole ? Number(pw.right) : missingNum,
          mode: "add_missing",
          showTenFrames: wholeNum <= 20,
        },
        steps: findingWhole
          ? [
              { title: "Add the two parts", detail: `${pw.left} + ${pw.right} = ${wholeNum}.` },
              { title: "Check the whole", detail: `Both parts together make ${wholeNum}.`, highlight: String(wholeNum) },
            ]
          : [
              { title: "Find the missing part", detail: `Subtract the known part from the whole: ${wholeNum} − ${knownNum} = ${missingNum}.` },
              { title: "Check your bond", detail: `${knownNum} + ${missingNum} = ${wholeNum}.`, highlight: String(missingNum) },
            ],
      };
    }
  }

  // 5. Bar model
  if (visual.barModel) {
    const bm = visual.barModel;
    const wholeNum = typeof bm.whole === "number" ? bm.whole : Number(expectedAnswer);
    const numericParts = bm.parts.filter((p): p is number => typeof p === "number");
    if (Number.isFinite(wholeNum) && numericParts.length > 0 && wholeNum > 0) {
      const findingWhole = bm.whole === "?";
      const known = numericParts[0];
      const missing = findingWhole ? (numericParts[1] ?? wholeNum - known) : wholeNum - known;
      return {
        kind: "bar_bond",
        methodTitle: "Bar Model",
        prompt,
        displayEquation: findingWhole
          ? `${known} + ${missing} = ${wholeNum}`
          : `${wholeNum} − ${known} = ${missing}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        barBond: {
          whole: wholeNum,
          known,
          missing,
          mode: "add_missing",
          showTenFrames: wholeNum <= 20,
        },
        steps: findingWhole
          ? [
              { title: "Join the bars together", detail: `${known} + ${missing} = ${wholeNum}.` },
              { title: "Check", detail: `The whole bar equals ${wholeNum}.`, highlight: String(wholeNum) },
            ]
          : [
              { title: "Take the known part away", detail: `${wholeNum} − ${known} = ${missing}.` },
              { title: "Check", detail: `${known} + ${missing} = ${wholeNum}.`, highlight: String(missing) },
            ],
      };
    }
  }

  // 6. Clock / Time reading
  if (visual.clock) {
    const { hours, minutes } = visual.clock;
    const minuteNumber = minutes === 0 ? 12 : minutes / 5;
    return {
      kind: "visual_guide",
      methodTitle: "Reading an Analogue Clock",
      prompt,
      displayEquation: `Time: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      embeddedVisual: { clock: visual.clock },
      steps: [
        {
          title: "Read the short hour hand first",
          detail: `The short hand points at or just past ${hours}.`,
        },
        {
          title: "Read the long minute hand in 5s",
          detail:
            minutes === 0
              ? "Long hand on 12 means o'clock (:00)."
              : `Long hand on ${minuteNumber} means ${minuteNumber} × 5 = ${String(minutes).padStart(2, "0")} minutes past ${hours}.`,
          highlight: expectedAnswer,
        },
      ],
    };
  }

  // 7. Any other QuickMaths visual (ten-frame, subitise, fraction, shape, measures, chart, roman)
  if (hasQuickMathsVisual(visual)) {
    const title = visual.tenFrame
      ? "Ten-Frame Strategy"
      : visual.subitise
        ? "Subitising Pattern"
        : visual.fraction
          ? "Fraction Visual"
          : visual.shape
            ? "2D Shape Properties"
          : visual.scale
            ? "Reading a Scale"
            : visual.timetable
              ? "Reading a Timetable"
              : visual.shape3d
                ? "3D Shape Properties"
                : visual.angle
                  ? "Angle Properties"
                  : visual.coords
                    ? "Reading Coordinates"
                    : visual.chart
                      ? "Reading Data"
                      : "Visual Guide";
    return {
      kind: "visual_guide",
      methodTitle: title,
      prompt,
      displayEquation: `Answer: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      embeddedVisual: visual,
      steps: [
        {
          title: "Look closely at the diagram",
          detail: fallbackHint?.trim() || "Use the key labels and markings on the visual to work out the answer.",
        },
        {
          title: "Final answer",
          detail: `The answer is ${expectedAnswer}.`,
          highlight: expectedAnswer,
        },
      ],
    };
  }

  return null;
}

export function buildStrategyExample(
  prompt: string,
  expectedAnswer: string,
  fallbackHint?: string
): WorkedExampleSpec | null {
  const method = fallbackHint?.trim();
  if (!method) return null;
  return {
    kind: "strategy",
    methodTitle: "How To Solve It",
    prompt,
    displayEquation: `Answer: ${expectedAnswer}`,
    answer: expectedAnswer,
    allowStepByStep: false,
    strategyCard: {
      question: prompt.replace(/\s+/g, " ").trim(),
      method,
      answer: expectedAnswer,
    },
    steps: [
      {
        title: "Key method",
        detail: method,
        highlight: expectedAnswer,
      },
    ],
  };
}
