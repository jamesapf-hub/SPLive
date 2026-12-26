import { hasQuickMathsVisual, type QuickMathsVisualSpec, type ShapeId } from "../quick/VisualMathsSvg";
import type { Shape3dId } from "../quick/MeasuresAndGeometrySvg";
import type { NumberLineJump, WorkedExampleSpec, WorkedStep } from "./workedExampleEngine";

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

function buildUnitBlocks(
  whole: number,
  known: number,
  missing: number
): { totalTens: number; knownTens: number; missingTens: number; unitValue: number } | undefined {
  if (
    whole > 20 &&
    whole <= 100 &&
    known >= 0 &&
    missing >= 0 &&
    whole % 10 === 0 &&
    known % 10 === 0 &&
    missing % 10 === 0
  ) {
    return { totalTens: whole / 10, knownTens: known / 10, missingTens: missing / 10, unitValue: 10 };
  }
  if (
    whole > 20 &&
    whole <= 50 &&
    known >= 0 &&
    missing >= 0 &&
    whole % 5 === 0 &&
    known % 5 === 0 &&
    missing % 5 === 0
  ) {
    return { totalTens: whole / 5, knownTens: known / 5, missingTens: missing / 5, unitValue: 5 };
  }
  return undefined;
}

const SHAPE_FACTS: Record<
  ShapeId,
  { label: string; sides: number; corners: number; rightAngles: number; symmetry: string }
> = {
  circle: { label: "Circle", sides: 1, corners: 0, rightAngles: 0, symmetry: "infinite" },
  triangle: { label: "Triangle", sides: 3, corners: 3, rightAngles: 0, symmetry: "3" },
  right_triangle: { label: "Right-angled triangle", sides: 3, corners: 3, rightAngles: 1, symmetry: "0" },
  square: { label: "Square", sides: 4, corners: 4, rightAngles: 4, symmetry: "4" },
  rectangle: { label: "Rectangle", sides: 4, corners: 4, rightAngles: 4, symmetry: "2" },
  rhombus: { label: "Rhombus", sides: 4, corners: 4, rightAngles: 0, symmetry: "2" },
  trapezium: { label: "Trapezium", sides: 4, corners: 4, rightAngles: 0, symmetry: "1" },
  pentagon: { label: "Pentagon", sides: 5, corners: 5, rightAngles: 0, symmetry: "5" },
  hexagon: { label: "Hexagon", sides: 6, corners: 6, rightAngles: 0, symmetry: "6" },
  octagon: { label: "Octagon", sides: 8, corners: 8, rightAngles: 0, symmetry: "8" },
};

const SHAPE_3D_FACTS: Record<Shape3dId, { label: string; faces: number; edges: number; vertices: number }> = {
  cube: { label: "Cube", faces: 6, edges: 12, vertices: 8 },
  cuboid: { label: "Cuboid", faces: 6, edges: 12, vertices: 8 },
  cylinder: { label: "Cylinder", faces: 3, edges: 2, vertices: 0 },
  cone: { label: "Cone", faces: 2, edges: 1, vertices: 1 },
  sphere: { label: "Sphere", faces: 1, edges: 0, vertices: 0 },
  square_pyramid: { label: "Square-based pyramid", faces: 5, edges: 8, vertices: 5 },
  triangular_prism: { label: "Triangular prism", faces: 5, edges: 9, vertices: 6 },
  cube_net: { label: "Cube net", faces: 6, edges: 12, vertices: 8 },
};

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
      const missingPart = findingWhole ? Number(pw.right) : missingNum;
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
          missing: missingPart,
          mode: "add_missing",
          showTenFrames: wholeNum <= 20,
          tensBlocks: buildUnitBlocks(wholeNum, knownNum, missingPart),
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
          tensBlocks: buildUnitBlocks(wholeNum, known, missing),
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
    const friendlyMin =
      minutes === 0
        ? "Long hand on 12 means o'clock (:00)."
        : minutes === 15
          ? "Long hand on 3 means quarter past (:15)."
          : minutes === 30
            ? "Long hand on 6 means half past (:30)."
            : minutes === 45
              ? "Long hand on 9 means quarter to (:45)."
              : minutes % 5 === 0
                ? `Long hand on ${minuteNumber} means ${minuteNumber} × 5 = ${String(minutes).padStart(2, "0")} minutes past ${hours}.`
                : `Count carefully in 5s and 1s to reach :${String(minutes).padStart(2, "0")}.`;
    return {
      kind: "visual_guide",
      methodTitle: "Reading an Analogue Clock",
      prompt,
      displayEquation: `Time: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      annotatedVisual: {
        kind: "clock",
        hours,
        minutes,
        timeLabel: expectedAnswer,
      },
      steps: [
        {
          title: "Read the short hour hand first",
          detail: `The short hand points at or just past ${hours}.`,
        },
        {
          title: "Count around the outside in 5s for minutes",
          detail: friendlyMin,
          highlight: expectedAnswer,
        },
      ],
    };
  }

  // 7. Fractions (annotated numbered bar/pie + numerator/denominator callout)
  if (visual.fraction) {
    const { kind, total, shaded } = visual.fraction;
    const rawFrac = `${shaded}/${total}`;
    const g = gcd(shaded, total);
    const isSimplified =
      expectedAnswer.includes("/") && expectedAnswer.trim() !== rawFrac && g > 1;
    const simplified = isSimplified
      ? { num: shaded / g, den: total / g, factor: g }
      : undefined;

    const steps: WorkedStep[] = [
      {
        title: "Count all equal parts (bottom number)",
        detail: `There are ${total} equal parts altogether, so the denominator is ${total}.`,
      },
      {
        title: "Count the shaded parts (top number)",
        detail: `${shaded} ${shaded === 1 ? "part is" : "parts are"} shaded, so the fraction is ${rawFrac}.`,
        highlight: simplified ? undefined : expectedAnswer,
      },
    ];
    if (simplified) {
      steps.push({
        title: "Simplify to lowest terms",
        detail: `Divide top and bottom by ${simplified.factor}: ${rawFrac} = ${simplified.num}/${simplified.den}.`,
        highlight: expectedAnswer,
      });
    }

    return {
      kind: "visual_guide",
      methodTitle: simplified ? "Simplify a Fraction" : "Fraction of a Shape",
      prompt,
      displayEquation: simplified ? `${rawFrac} = ${expectedAnswer}` : `Answer: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      annotatedVisual: {
        kind: "fraction",
        shape: kind,
        total,
        shaded,
        simplified,
      },
      steps,
    };
  }

  // 8. 2D Shape properties (annotated edges, corners, right angles, symmetry)
  if (visual.shape) {
    const { shape } = visual.shape;
    const facts = SHAPE_FACTS[shape];
    const lp = prompt.toLowerCase();
    const focus = lp.includes("symmetr")
      ? "symmetry"
      : lp.includes("right angle")
        ? "right_angles"
        : lp.includes("corner") || lp.includes("vert")
          ? "corners"
          : lp.includes("side")
            ? "sides"
            : "identify";

    const countLabel =
      focus === "symmetry"
        ? `${facts.label} has ${facts.symmetry} line${facts.symmetry === "1" ? "" : "s"} of symmetry`
        : focus === "right_angles"
          ? `${facts.label} has ${facts.rightAngles} right angle${facts.rightAngles === 1 ? "" : "s"} (90°)`
          : focus === "corners"
            ? `${facts.label} has ${facts.corners} corner${facts.corners === 1 ? "" : "s"}`
            : focus === "sides"
              ? shape === "circle"
                ? "Circle has 1 curved side"
                : `${facts.label} has ${facts.sides} straight sides`
              : shape === "circle"
                ? "1 curved side & 0 corners → Circle"
                : `${facts.sides} straight sides & ${facts.corners} corners → ${facts.label}`;

    const steps: WorkedStep[] =
      focus === "symmetry"
        ? [
            {
              title: "Imagine folding the shape in half",
              detail: "A line of symmetry splits a shape into two matching mirror halves.",
            },
            {
              title: "Count every matching fold line",
              detail: `A ${facts.label.toLowerCase()} has ${facts.symmetry} line${facts.symmetry === "1" ? "" : "s"} of symmetry.`,
              highlight: expectedAnswer,
            },
          ]
        : focus === "right_angles"
          ? [
              {
                title: "Look for square corners (90°)",
                detail: "A right angle matches the exact corner of a book or ruler (marked with a crimson square).",
              },
              {
                title: "Count the marked corners",
                detail: `${facts.label} has ${facts.rightAngles} right angle${facts.rightAngles === 1 ? "" : "s"}.`,
                highlight: expectedAnswer,
              },
            ]
          : focus === "corners"
            ? [
                {
                  title: "Count where two straight sides meet",
                  detail: `Follow the numbered blue badges around the corners of the ${facts.label.toLowerCase()}.`,
                },
                {
                  title: "Total corners (vertices)",
                  detail: `${facts.label} has ${facts.corners} corner${facts.corners === 1 ? "" : "s"}.`,
                  highlight: expectedAnswer,
                },
              ]
            : [
                {
                  title: shape === "circle" ? "Check the outer edge" : "Count every straight side",
                  detail:
                    shape === "circle"
                      ? "A circle has 1 continuous curved side and no straight edges or corners."
                      : `Follow the numbered blue badges around the edges: 1 to ${facts.sides}.`,
                },
                {
                  title: focus === "sides" ? "Total sides" : "Match the name to the sides",
                  detail:
                    focus === "sides"
                      ? `There are ${facts.sides} sides altogether.`
                      : `A shape with ${facts.sides} straight sides and ${facts.corners} corners is a ${facts.label}.`,
                  highlight: expectedAnswer,
                },
              ];

    return {
      kind: "visual_guide",
      methodTitle: "2D Shape Properties",
      prompt,
      displayEquation: `Answer: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      annotatedVisual: {
        kind: "shape",
        shape,
        focus,
        countLabel,
      },
      steps,
    };
  }

  // 9. Ten-frame strategy (numbered counters + gap counters)
  if (visual.tenFrame) {
    const { filled, secondColor, frames = 1 } = visual.tenFrame;
    const totalTarget = frames * 10;
    const lp = prompt.toLowerCase();
    const askRemaining =
      lp.includes("more") || lp.includes("make 10") || lp.includes("make 20") || lp.includes("left");
    const gap = Math.max(0, totalTarget - filled);

    return {
      kind: "visual_guide",
      methodTitle: askRemaining ? `Make ${totalTarget}` : "Ten-Frame Counting",
      prompt,
      displayEquation: askRemaining
        ? `${filled} + ${gap} = ${totalTarget}`
        : `Answer: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      annotatedVisual: {
        kind: "ten_frame",
        filled,
        secondColor,
        frames,
        askRemaining,
        totalTarget,
      },
      steps: askRemaining
        ? [
            {
              title: "Count the filled counters",
              detail: `There are ${filled} counters already on the ${totalTarget}-frame.`,
            },
            {
              title: "Count the empty spaces in green",
              detail: `Count +1 up to +${gap}: you need ${gap} more to make ${totalTarget}.`,
              highlight: expectedAnswer,
            },
          ]
        : [
            {
              title: "Use full rows of 5",
              detail:
                filled > 5 && frames === 1
                  ? `A full top row is 5, plus ${filled - 5} on the bottom row.`
                  : `Count each numbered counter in order from 1 to ${filled}.`,
            },
            {
              title: "Total counters",
              detail: `Altogether there are ${filled} counters.`,
              highlight: expectedAnswer,
            },
          ],
    };
  }

  // 10. Subitising (5 + rest grouping)
  if (visual.subitise) {
    const { count, layout = "dice" } = visual.subitise;
    const split = count > 5;
    return {
      kind: "visual_guide",
      methodTitle: "Spot the Group (Subitising)",
      prompt,
      displayEquation: `Answer: ${expectedAnswer}`,
      answer: expectedAnswer,
      allowStepByStep: false,
      annotatedVisual: {
        kind: "subitise",
        count,
        layout,
      },
      steps: split
        ? [
            {
              title: "See the group of 5 first",
              detail: "The top row makes a quick group of 5 blue dots.",
            },
            {
              title: "Count on the extra dots",
              detail: `5 blue + ${count - 5} green = ${count} dots altogether.`,
              highlight: expectedAnswer,
            },
          ]
        : [
            {
              title: "Recognise the pattern",
              detail: `Spot the numbered group of ${count} dots straight away.`,
              highlight: expectedAnswer,
            },
          ],
    };
  }

  // 11. Measures, Geometry & Data visuals with topic-specific badges & rules
  if (hasQuickMathsVisual(visual)) {
    if (visual.shape3d) {
      const f = SHAPE_3D_FACTS[visual.shape3d.shape];
      return {
        kind: "visual_guide",
        methodTitle: "3D Shape Properties",
        prompt,
        displayEquation: `Answer: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            { label: `Faces: ${f.faces}`, tone: "blue" },
            { label: `Edges: ${f.edges}`, tone: "amber" },
            { label: `Vertices: ${f.vertices}`, tone: "mint" },
          ],
          caption: f.label,
        },
        steps: [
          {
            title: "Remember Faces, Edges & Vertices",
            detail: "Faces are flat/curved surfaces, edges are where faces meet, and vertices are corners.",
          },
          {
            title: `${f.label} key facts`,
            detail: `${f.faces} face${f.faces === 1 ? "" : "s"}, ${f.edges} edge${f.edges === 1 ? "" : "s"}, ${f.vertices} ${f.vertices === 1 ? "vertex" : "vertices"}.`,
            highlight: expectedAnswer,
          },
        ],
      };
    }

    if (visual.coords) {
      const [cx, cy] = visual.coords.point;
      return {
        kind: "visual_guide",
        methodTitle: "Reading Coordinates",
        prompt,
        displayEquation: `Answer: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            { label: `Across (x): ${cx}`, tone: "blue" },
            { label: `Up/Down (y): ${cy}`, tone: "mint" },
            { label: `Point: (${cx}, ${cy})`, tone: "amber" },
          ],
          caption: "Along the corridor (x) first, then up or down the stairs (y).",
        },
        steps: [
          {
            title: "Go along the x-axis first",
            detail: `Start at (0, 0) and move across to ${cx}.`,
          },
          {
            title: "Then go up or down the y-axis",
            detail: `Move vertically to ${cy}, giving (${cx}, ${cy}).`,
            highlight: expectedAnswer,
          },
        ],
      };
    }

    if (visual.angle) {
      const { kind, degrees, otherDeg } = visual.angle;
      const ruleText =
        kind === "straight_line"
          ? "Angles on a straight line add up to 180°"
          : kind === "triangle"
            ? "Angles in a triangle add up to 180°"
            : "Acute < 90° • Right = 90° • Obtuse 90°–180°";
      return {
        kind: "visual_guide",
        methodTitle: "Angle Properties",
        prompt,
        displayEquation: `Answer: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            { label: ruleText, tone: "blue" },
            { label: `Answer: ${expectedAnswer}`, tone: "mint" },
          ],
        },
        steps: [
          {
            title: "Use the angle rule",
            detail: ruleText + ".",
          },
          {
            title: kind === "classify" ? "Compare against a right angle (90°)" : "Subtract the known angle(s) from 180°",
            detail:
              fallbackHint?.trim() ||
              (kind === "straight_line"
                ? `180° − ${degrees}° = ${expectedAnswer}.`
                : kind === "triangle" && otherDeg !== undefined
                  ? `180° − (${degrees}° + ${otherDeg}°) = ${expectedAnswer}.`
                  : `This angle measures ${degrees}°, so it is ${expectedAnswer}.`),
            highlight: expectedAnswer,
          },
        ],
      };
    }

    if (visual.scale) {
      const { majorStep, unit, value } = visual.scale;
      return {
        kind: "visual_guide",
        methodTitle: "Reading a Scale",
        prompt,
        displayEquation: `Reading: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            { label: `Major step: +${majorStep} ${unit}`, tone: "blue" },
            { label: `Reading: ${value} ${unit}`, tone: "mint" },
          ],
        },
        steps: [
          {
            title: "Check what each mark is worth",
            detail: `The numbered marks go up in steps of ${majorStep} ${unit}.`,
          },
          {
            title: "Read straight across from the marker",
            detail: fallbackHint?.trim() || `The reading lands at ${expectedAnswer}.`,
            highlight: expectedAnswer,
          },
        ],
      };
    }

    if (visual.chart) {
      const { kind, keyStep } = visual.chart;
      return {
        kind: "visual_guide",
        methodTitle: "Reading Data",
        prompt,
        displayEquation: `Answer: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            ...(kind === "pictogram" && keyStep
              ? [{ label: `Key: 1 symbol = ${keyStep}`, tone: "amber" as const }]
              : []),
            { label: `Answer: ${expectedAnswer}`, tone: "mint" },
          ],
        },
        steps: [
          {
            title: kind === "pictogram" ? "Check the key first" : "Read the title and labels",
            detail:
              kind === "pictogram" && keyStep
                ? `Each picture symbol represents ${keyStep}.`
                : "Match the category label to its bar, slice, or point carefully.",
          },
          {
            title: "Find the value",
            detail: fallbackHint?.trim() || `Reading from the chart gives ${expectedAnswer}.`,
            highlight: expectedAnswer,
          },
        ],
      };
    }

    if (visual.timetable) {
      return {
        kind: "visual_guide",
        methodTitle: "Reading a Timetable",
        prompt,
        displayEquation: `Answer: ${expectedAnswer}`,
        answer: expectedAnswer,
        allowStepByStep: false,
        annotatedVisual: {
          kind: "callout_visual",
          visual,
          badges: [
            { label: "Read down the same column", tone: "blue" },
            { label: `Answer: ${expectedAnswer}`, tone: "mint" },
          ],
        },
        steps: [
          {
            title: "Find your stop row and trip column",
            detail: "Each column is one journey. Follow down the same column to compare times.",
          },
          {
            title: "Count on the time difference",
            detail: fallbackHint?.trim() || `The answer is ${expectedAnswer}.`,
            highlight: expectedAnswer,
          },
        ],
      };
    }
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
