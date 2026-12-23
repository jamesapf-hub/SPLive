import type { ElevenPlusQuestion, NvrFill, NvrShape, NvrTileSpec } from "./types";

const SHAPES: NvrShape[] = ["circle", "square", "triangle", "diamond", "pentagon", "hexagon", "star", "arrow"];
const FILLS: NvrFill[] = ["solid", "hollow", "striped", "dotted"];

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function tileKey(t: NvrTileSpec): string {
  return `${t.shape}|${t.fill}|${((t.rotation ?? 0) % 360 + 360) % 360}|${t.count ?? 1}|${t.size ?? "md"}|${Boolean(t.innerDot)}|${Boolean(t.flipped)}`;
}

function shuffleWithIndex<T>(items: T[], correctIdx: number, rng: () => number): { items: T[]; answerIndex: number } {
  const tagged = items.map((item, idx) => ({ item, isCorrect: idx === correctIdx }));
  for (let i = tagged.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    items: tagged.map((t) => t.item),
    answerIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

function makeSequence(id: string, rng: () => number): ElevenPlusQuestion {
  const kind = pick(rng, ["count", "rotate", "fill_cycle"] as const);

  if (kind === "count") {
    const shape = pick(rng, ["circle", "square", "triangle", "diamond"] as const);
    const fill = pick(rng, FILLS);
    const tiles: NvrTileSpec[] = [1, 2, 3].map((c) => ({ shape, fill, count: c as 1 | 2 | 3 }));
    const correct: NvrTileSpec = { shape, fill, count: 4 };
    const options: NvrTileSpec[] = [
      correct,
      { shape, fill, count: 2 },
      { shape, fill, count: 3 },
      { shape, fill: pick(rng, FILLS.filter((f) => f !== fill)), count: 4 },
    ];
    const sh = shuffleWithIndex(options, 0, rng);
    return {
      id,
      topic: "nvr_sequences",
      prompt: "Which tile comes NEXT in the sequence?",
      diagram: { layout: "sequence", tiles },
      choiceTiles: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `Each tile adds 1 more ${shape} with the same ${fill} shading: 1 → 2 → 3 → 4.`,
    };
  }

  if (kind === "rotate") {
    const fill = pick(rng, ["solid", "hollow", "striped"] as const);
    const step = pick(rng, [90, 45]);
    const start = randInt(rng, 0, 3) * 90;
    const tiles: NvrTileSpec[] = [0, 1, 2].map((i) => ({ shape: "arrow", fill, rotation: (start + i * step) % 360 }));
    const targetRot = (start + 3 * step) % 360;
    const correct: NvrTileSpec = { shape: "arrow", fill, rotation: targetRot };
    const options: NvrTileSpec[] = [
      correct,
      { shape: "arrow", fill, rotation: (targetRot + 90) % 360 },
      { shape: "arrow", fill, rotation: (targetRot + 180) % 360 },
      { shape: "arrow", fill, rotation: (targetRot + 270) % 360 },
    ];
    const sh = shuffleWithIndex(options, 0, rng);
    return {
      id,
      topic: "nvr_sequences",
      prompt: "Which arrow comes NEXT in the turning pattern?",
      diagram: { layout: "sequence", tiles },
      choiceTiles: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `The arrow rotates ${step}° clockwise each step.`,
    };
  }

  const shape = pick(rng, SHAPES.filter((s) => s !== "arrow"));
  const cycle: NvrFill[] = ["hollow", "striped", "solid", "hollow"];
  const tiles: NvrTileSpec[] = cycle.slice(0, 3).map((fill) => ({ shape, fill }));
  const correct: NvrTileSpec = { shape, fill: "hollow" };
  const options: NvrTileSpec[] = [
    correct,
    { shape, fill: "solid" },
    { shape, fill: "striped" },
    { shape, fill: "dotted" },
  ];
  const sh = shuffleWithIndex(options, 0, rng);
  return {
    id,
    topic: "nvr_sequences",
    prompt: "Which shaded tile continues the sequence?",
    diagram: { layout: "sequence", tiles },
    choiceTiles: sh.items,
    answerIndex: sh.answerIndex,
    explanation: "The pattern repeats every 3 tiles: hollow → striped → solid → hollow.",
  };
}

function makeOddOneOut(id: string, rng: () => number): ElevenPlusQuestion {
  const mode = pick(rng, ["fill", "shape", "dot"] as const);
  const baseShape = pick(rng, SHAPES);
  const baseFill = pick(rng, FILLS);

  if (mode === "fill") {
    const oddFill = pick(rng, FILLS.filter((f) => f !== baseFill));
    const options: NvrTileSpec[] = [
      { shape: baseShape, fill: oddFill },
      { shape: "circle", fill: baseFill },
      { shape: "square", fill: baseFill },
      { shape: "triangle", fill: baseFill },
    ];
    const sh = shuffleWithIndex(options, 0, rng);
    return {
      id,
      topic: "nvr_odd_one_out",
      prompt: "Which tile is the ODD ONE OUT?",
      choiceTiles: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `Three tiles are ${baseFill}; the odd one out is ${oddFill}.`,
    };
  }

  if (mode === "dot") {
    const options: NvrTileSpec[] = [
      { shape: "hexagon", fill: "hollow", innerDot: true },
      { shape: "circle", fill: "hollow", innerDot: false },
      { shape: "square", fill: "hollow", innerDot: false },
      { shape: "pentagon", fill: "hollow", innerDot: false },
    ];
    const sh = shuffleWithIndex(options, 0, rng);
    return {
      id,
      topic: "nvr_odd_one_out",
      prompt: "Which tile is the ODD ONE OUT?",
      choiceTiles: sh.items,
      answerIndex: sh.answerIndex,
      explanation: "Only one tile has an inner dot in the centre.",
    };
  }

  const oddShape = pick(rng, SHAPES.filter((s) => s !== baseShape));
  const options: NvrTileSpec[] = [
    { shape: oddShape, fill: "solid" },
    { shape: baseShape, fill: "hollow" },
    { shape: baseShape, fill: "striped" },
    { shape: baseShape, fill: "dotted" },
  ];
  const sh = shuffleWithIndex(options, 0, rng);
  return {
    id,
    topic: "nvr_odd_one_out",
    prompt: "Which tile is the ODD ONE OUT?",
    choiceTiles: sh.items,
    answerIndex: sh.answerIndex,
    explanation: `Three tiles are ${baseShape}s; only one is a ${oddShape}.`,
  };
}

function makeMatrix2x2(id: string, rng: () => number): ElevenPlusQuestion {
  const s1 = pick(rng, SHAPES.filter((s) => s !== "arrow"));
  const s2 = pick(rng, SHAPES.filter((s) => s !== "arrow" && s !== s1));
  const f1 = pick(rng, FILLS);
  const f2 = pick(rng, FILLS.filter((f) => f !== f1));

  // Rule: columns change fill, rows change shape
  const tiles: NvrTileSpec[] = [
    { shape: s1, fill: f1 },
    { shape: s1, fill: f2 },
    { shape: s2, fill: f1 },
  ];
  const correct: NvrTileSpec = { shape: s2, fill: f2 };
  const options: NvrTileSpec[] = [
    correct,
    { shape: s1, fill: f2 },
    { shape: s2, fill: f1 },
    { shape: s1, fill: f1 },
  ];
  const sh = shuffleWithIndex(options, 0, rng);
  return {
    id,
    topic: "nvr_matrices",
    prompt: "Complete the 2×2 pattern matrix.",
    diagram: { layout: "matrix_2x2", tiles },
    choiceTiles: sh.items,
    answerIndex: sh.answerIndex,
    explanation: `Across each row the shape stays the same (${s2}) and the fill changes from ${f1} to ${f2}.`,
  };
}

function makeSpatial(id: string, rng: () => number): ElevenPlusQuestion {
  if (rng() < 0.5) {
    const startRot = pick(rng, [45, 90, 135, 225, 270, 315]);
    const targetRot = (360 - startRot) % 360;
    const base: NvrTileSpec = { shape: "arrow", fill: "solid", rotation: startRot };
    const correct: NvrTileSpec = { shape: "arrow", fill: "solid", rotation: targetRot };
    const seen = new Set<string>([tileKey(correct)]);
    const opts: NvrTileSpec[] = [correct];
    for (const r of [startRot, (targetRot + 90) % 360, (targetRot + 180) % 360, (targetRot + 45) % 360]) {
      const cand: NvrTileSpec = { shape: "arrow", fill: "solid", rotation: r };
      if (!seen.has(tileKey(cand)) && opts.length < 4) {
        seen.add(tileKey(cand));
        opts.push(cand);
      }
    }
    const sh = shuffleWithIndex(opts, 0, rng);
    return {
      id,
      topic: "nvr_spatial",
      prompt: "Which tile is the MIRROR reflection across the dashed line?",
      diagram: { layout: "spatial_reflect", tiles: [base] },
      choiceTiles: sh.items,
      answerIndex: sh.answerIndex,
      explanation: "Reflecting across a vertical mirror swaps left and right while keeping up and down the same.",
    };
  }

  const startRot = pick(rng, [0, 90, 180, 270]);
  const turn = pick(rng, [90, 180]);
  const targetRot = (startRot + turn) % 360;
  const base: NvrTileSpec = { shape: "arrow", fill: "striped", rotation: startRot };
  const opts: NvrTileSpec[] = [
    { shape: "arrow", fill: "striped", rotation: targetRot },
    { shape: "arrow", fill: "striped", rotation: (targetRot + 90) % 360 },
    { shape: "arrow", fill: "striped", rotation: (targetRot + 180) % 360 },
    { shape: "arrow", fill: "striped", rotation: (targetRot + 270) % 360 },
  ];
  const sh = shuffleWithIndex(opts, 0, rng);
  return {
    id,
    topic: "nvr_spatial",
    prompt: `Rotate this tile ${turn}° CLOCKWISE.`,
    diagram: { layout: "spatial_rotate", tiles: [base], label: `Rotate ${turn} degrees clockwise` },
    choiceTiles: sh.items,
    answerIndex: sh.answerIndex,
    explanation: `Turning ${startRot}° by ${turn}° clockwise points the arrow to ${targetRot}°.`,
  };
}

export function generateNvrQuestion(
  id: string,
  topic: "nvr_sequences" | "nvr_odd_one_out" | "nvr_matrices" | "nvr_spatial",
  rng: () => number
): ElevenPlusQuestion {
  if (topic === "nvr_sequences") return makeSequence(id, rng);
  if (topic === "nvr_odd_one_out") return makeOddOneOut(id, rng);
  if (topic === "nvr_matrices") return makeMatrix2x2(id, rng);
  return makeSpatial(id, rng);
}
