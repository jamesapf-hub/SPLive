import type { QuickMathsQuestion } from "./generator";
import type { Shape3dId } from "./MeasuresAndGeometrySvg";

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

function uniqueChoices(answer: string, pool: string[], rng: () => number): string[] {
  const set = new Set<string>([answer]);
  for (const p of shuffle(pool, rng)) {
    if (set.size >= 4) break;
    set.add(p);
  }
  return shuffle(Array.from(set), rng);
}

const SHAPE_3D_FACTS: Record<
  Shape3dId,
  { name: string; faces: number; edges: number; vertices: number }
> = {
  cube: { name: "Cube", faces: 6, edges: 12, vertices: 8 },
  cuboid: { name: "Cuboid", faces: 6, edges: 12, vertices: 8 },
  cylinder: { name: "Cylinder", faces: 3, edges: 2, vertices: 0 },
  cone: { name: "Cone", faces: 2, edges: 1, vertices: 1 },
  sphere: { name: "Sphere", faces: 1, edges: 0, vertices: 0 },
  square_pyramid: { name: "Square-based pyramid", faces: 5, edges: 8, vertices: 5 },
  triangular_prism: { name: "Triangular prism", faces: 5, edges: 9, vertices: 6 },
  cube_net: { name: "Cube net", faces: 6, edges: 12, vertices: 8 },
};

const ROMAN_PAIRS: Array<[number, string]> = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRomanNumeral(num: number): string {
  let rem = Math.max(1, Math.min(3999, Math.round(num)));
  let out = "";
  for (const [val, sym] of ROMAN_PAIRS) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function makeMeasuresScalesQuestion(
  id: string,
  year: 2 | 3 | 4 | 5 | 6,
  rng: () => number
): QuickMathsQuestion {
  const options: Array<"ruler" | "jug" | "thermometer" | "weighing" | "timetable"> =
    year >= 4
      ? ["ruler", "jug", "thermometer", "weighing", "timetable"]
      : ["ruler", "jug", "thermometer", "weighing"];
  const kind = pick(rng, options);

  if (kind === "ruler") {
    const val = randInt(rng, 2, 10);
    return {
      id,
      topic: "measures",
      prompt: "How long is the pencil (in cm)?",
      inputType: "number",
      answer: String(val),
      scale: { kind: "ruler", min: 0, max: 10, majorStep: 1, value: val, unit: "cm" },
      explanation: `The pencil tip lines up with ${val} cm on the ruler.`,
    };
  }

  if (kind === "jug") {
    const steps = year <= 2 ? [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] : [100, 200, 300, 400, 500, 600, 700, 800, 900];
    const value = pick(rng, steps);
    const max = year <= 2 ? 100 : 1000;
    const majorStep = year <= 2 ? 20 : 200;
    return {
      id,
      topic: "measures",
      prompt: "How much water is in the jug (in ml)?",
      inputType: "number",
      answer: String(value),
      scale: { kind: "jug", min: 0, max, majorStep, value, unit: "ml" },
      explanation: `The water level is at ${value} ml.`,
    };
  }

  if (kind === "thermometer") {
    const min = year >= 4 ? -10 : 0;
    const max = year >= 4 ? 30 : 40;
    const vals = year >= 4 ? [-10, -5, 0, 5, 10, 15, 20, 25] : [5, 10, 15, 20, 25, 30, 35];
    const value = pick(rng, vals);
    const choices = uniqueChoices(
      `${value}°C`,
      vals.map((v) => `${v}°C`),
      rng
    );
    return {
      id,
      topic: "measures",
      prompt: "What temperature does the thermometer show?",
      inputType: "choice",
      answer: `${value}°C`,
      choices,
      scale: { kind: "thermometer", min, max, majorStep: 10, value, unit: "°C" },
      explanation: `The red line stops at ${value}°C.`,
    };
  }

  if (kind === "weighing") {
    const majorStep = 100;
    const max = 500;
    const value = pick(rng, [100, 150, 200, 250, 300, 350, 400, 450]);
    return {
      id,
      topic: "measures",
      prompt: "What mass does the scale show (in g)?",
      inputType: "number",
      answer: String(value),
      scale: { kind: "weighing", min: 0, max, majorStep, value, unit: "g" },
      explanation: `The red pointer is on ${value} g.`,
    };
  }

  // Timetable reading (Y4+)
  const baseH = pick(rng, [8, 9, 10, 11]);
  const d1 = randInt(rng, 10, 18);
  const d2 = randInt(rng, 12, 20);
  const bus1Start = 5;
  const bus2Start = 35;
  const fmt = (h: number, m: number) => `${String(h + Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const cols = [
    [fmt(baseH, bus1Start), fmt(baseH, bus1Start + d1), fmt(baseH, bus1Start + d1 + d2)],
    [fmt(baseH, bus2Start), fmt(baseH, bus2Start + d1), fmt(baseH, bus2Start + d1 + d2)],
  ];
  const askTotal = rng() < 0.65;
  const ans = askTotal ? d1 + d2 : d1;
  return {
    id,
    topic: "measures",
    prompt: askTotal
      ? "How many minutes does Bus A take from Station to Park?"
      : "How many minutes does Bus A take from Station to Library?",
    inputType: "number",
    answer: String(ans),
    timetable: {
      title: "Local Bus Timetable",
      stops: ["Station", "Library", "Park"],
      columns: cols,
    },
    explanation: askTotal
      ? `From ${cols[0][0]} to ${cols[0][2]} is ${ans} minutes.`
      : `From ${cols[0][0]} to ${cols[0][1]} is ${ans} minutes.`,
  };
}

export function makeGeometry3dAnglesCoordsQuestion(
  id: string,
  year: 2 | 3 | 4 | 5 | 6,
  rng: () => number
): QuickMathsQuestion {
  const pool: Array<"shape3d" | "net" | "angle_type" | "angle_missing" | "coords"> =
    year <= 2
      ? ["shape3d"]
      : year === 3
        ? ["shape3d", "angle_type"]
        : ["shape3d", "net", "angle_type", "angle_missing", "coords"];
  const kind = pick(rng, pool);

  if (kind === "shape3d") {
    const shapes: Shape3dId[] = ["cube", "cuboid", "cylinder", "cone", "sphere", "square_pyramid", "triangular_prism"];
    const shape = pick(rng, shapes);
    const meta = SHAPE_3D_FACTS[shape];
    const ask = pick(rng, ["name", "faces", "edges", "vertices"] as const);
    if (ask === "name") {
      return {
        id,
        topic: "geometry",
        prompt: "What is the name of this 3D shape?",
        inputType: "choice",
        answer: meta.name,
        choices: uniqueChoices(
          meta.name,
          shapes.map((s) => SHAPE_3D_FACTS[s].name),
          rng
        ),
        shape3d: { shape },
        explanation: `This is a ${meta.name} (${meta.faces} faces, ${meta.edges} edges, ${meta.vertices} vertices).`,
      };
    }
    const val = meta[ask];
    return {
      id,
      topic: "geometry",
      prompt: `How many ${ask} does this ${meta.name} have?`,
      inputType: "number",
      answer: String(val),
      shape3d: { shape },
      explanation: `A ${meta.name} has ${val} ${ask}.`,
    };
  }

  if (kind === "net") {
    const netPattern = pick(rng, ["t_shape", "cross", "l_row", "bad_row"] as const);
    const valid = netPattern !== "bad_row";
    return {
      id,
      topic: "geometry",
      prompt: "Will this 2D net fold into a closed cube?",
      inputType: "choice",
      answer: valid ? "Yes" : "No",
      choices: ["Yes", "No"],
      shape3d: { shape: "cube_net", netPattern },
      explanation: valid
        ? "Yes — opposite and side squares wrap neatly into all 6 cube faces."
        : "No — 5 squares in a straight row overlap instead of closing into a cube.",
    };
  }

  if (kind === "angle_type") {
    const pickType = pick(rng, ["Acute", "Right angle", "Obtuse"] as const);
    const degrees =
      pickType === "Right angle" ? 90 : pickType === "Acute" ? randInt(rng, 25, 75) : randInt(rng, 105, 160);
    return {
      id,
      topic: "geometry",
      prompt: "What type of angle is shown?",
      inputType: "choice",
      answer: pickType,
      choices: uniqueChoices(pickType, ["Acute", "Right angle", "Obtuse", "Reflex"], rng),
      angle: { degrees, kind: "classify" },
      explanation:
        pickType === "Right angle"
          ? "A right angle is exactly 90°."
          : pickType === "Acute"
            ? `${degrees}° is less than 90°, so it is acute.`
            : `${degrees}° is between 90° and 180°, so it is obtuse.`,
    };
  }

  if (kind === "angle_missing") {
    if (rng() < 0.5) {
      const known = randInt(rng, 3, 14) * 10;
      const ans = 180 - known;
      return {
        id,
        topic: "geometry",
        prompt: "Find the missing angle on this straight line (in °).",
        inputType: "number",
        answer: String(ans),
        angle: { degrees: known, kind: "straight_line" },
        explanation: `Angles on a straight line add to 180°: 180 − ${known} = ${ans}°.`,
      };
    }
    const a = randInt(rng, 4, 7) * 10;
    const b = randInt(rng, 4, 7) * 10;
    const ans = 180 - a - b;
    return {
      id,
      topic: "geometry",
      prompt: "Find the missing angle in this triangle (in °).",
      inputType: "number",
      answer: String(ans),
      angle: { degrees: a, otherDeg: b, kind: "triangle" },
      explanation: `Angles in a triangle add to 180°: 180 − (${a} + ${b}) = ${ans}°.`,
    };
  }

  // Coordinates
  const quad: 1 | 4 = year >= 5 ? 4 : 1;
  const x = quad === 4 ? randInt(rng, -3, 3) : randInt(rng, 1, 5);
  const y = quad === 4 ? randInt(rng, -3, 3) : randInt(rng, 1, 5);
  const ans = `(${x}, ${y})`;
  const distractors = [
    `(${y}, ${x})`,
    `(${x + 1}, ${y})`,
    `(${x}, ${y - 1})`,
    `(${x - 1}, ${y + 1})`,
  ];
  return {
    id,
    topic: "geometry",
    prompt: "What are the coordinates of point A?",
    inputType: "choice",
    answer: ans,
    choices: uniqueChoices(ans, distractors, rng),
    coords: { quadrant: quad, point: [x, y], label: "A" },
    explanation: `Along the corridor (${x}), then up/down the stairs (${y}): (${x}, ${y}).`,
  };
}

export function makeChartsAndRomanQuestion(
  id: string,
  year: 2 | 3 | 4 | 5 | 6,
  rng: () => number
): QuickMathsQuestion {
  const pool: Array<"bar" | "pictogram" | "line" | "pie" | "venn" | "roman"> =
    year <= 3 ? ["bar", "pictogram", "venn"] : ["bar", "pictogram", "line", "pie", "venn", "roman"];
  const kind = pick(rng, pool);

  if (kind === "roman") {
    const val = year === 4 ? randInt(rng, 1, 100) : randInt(rng, 20, 400);
    const roman = toRomanNumeral(val);
    return {
      id,
      topic: "data",
      prompt: `What number is the Roman numeral ${roman}?`,
      inputType: "number",
      answer: String(val),
      explanation: `${roman} = ${val}.`,
    };
  }

  if (kind === "pictogram") {
    const labels = ["Red", "Blue", "Green", "Gold"];
    const keyStep = pick(rng, [2, 5]);
    const values = labels.map(() => randInt(rng, 1, 5) * keyStep);
    const idx = randInt(rng, 0, labels.length - 1);
    return {
      id,
      topic: "data",
      prompt: `How many voted for ${labels[idx]}?`,
      inputType: "number",
      answer: String(values[idx]),
      chart: { kind: "pictogram", title: "Favourite Colours", labels, values, keyStep, unit: "votes" },
      explanation: `Each circle is worth ${keyStep}, so ${labels[idx]} has ${values[idx]} votes.`,
    };
  }

  if (kind === "venn") {
    const a = randInt(rng, 2, 9);
    const both = randInt(rng, 1, 6);
    const b = randInt(rng, 2, 9);
    const askBoth = rng() < 0.5;
    const ans = askBoth ? both : a + both;
    return {
      id,
      topic: "data",
      prompt: askBoth
        ? "How many children like both football and swimming?"
        : "How many children like football altogether?",
      inputType: "number",
      answer: String(ans),
      chart: { kind: "venn", title: "Class Sports", labels: ["Football", "Swimming"], values: [a, both, b] },
      explanation: askBoth
        ? `The middle overlap shows ${both}.`
        : `Include the middle overlap: ${a} + ${both} = ${a + both}.`,
    };
  }

  if (kind === "pie") {
    const labels = ["Walk", "Bus", "Car"];
    const values = [2, 1, 1];
    return {
      id,
      topic: "data",
      prompt: "What fraction of pupils walk to school?",
      inputType: "choice",
      answer: "1/2",
      choices: uniqueChoices("1/2", ["1/4", "1/3", "3/4"], rng),
      chart: { kind: "pie", title: "How We Travel", labels, values },
      explanation: "Walk fills half of the pie chart (2 out of 4 equal parts = 1/2).",
    };
  }

  if (kind === "line") {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    const values = labels.map(() => randInt(rng, 6, 22));
    const idx = randInt(rng, 0, labels.length - 1);
    return {
      id,
      topic: "data",
      prompt: `What was the temperature on ${labels[idx]} (°C)?`,
      inputType: "number",
      answer: String(values[idx]),
      chart: { kind: "line", title: "Midday Temp (°C)", labels, values },
      explanation: `Follow ${labels[idx]} up to the dot: ${values[idx]}°C.`,
    };
  }

  // Bar chart
  const labels = ["Cats", "Dogs", "Fish", "Birds"];
  const values = labels.map(() => randInt(rng, 2, 12));
  const askTotal = rng() < 0.35;
  const idx = randInt(rng, 0, labels.length - 1);
  const ans = askTotal ? values[0] + values[1] : values[idx];
  return {
    id,
    topic: "data",
    prompt: askTotal
      ? "How many Cats and Dogs altogether?"
      : `How many ${labels[idx]} are shown on the chart?`,
    inputType: "number",
    answer: String(ans),
    chart: { kind: "bar", title: "Class Pets", labels, values },
    explanation: askTotal
      ? `${values[0]} + ${values[1]} = ${ans}.`
      : `The ${labels[idx]} bar reaches ${ans}.`,
  };
}
