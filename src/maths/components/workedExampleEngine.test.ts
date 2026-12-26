import { describe, expect, it } from "vitest";
import { buildWorkedExample } from "./workedExampleEngine";

describe("buildWorkedExample", () => {
  it("builds bar model + ten-frame for missing-number bond 3 + ? = 10", () => {
    const ex = buildWorkedExample("3 + ? = 10", "7");
    expect(ex?.kind).toBe("bar_bond");
    expect(ex?.displayEquation).toBe("3 + 7 = 10");
    expect(ex?.barBond?.showTenFrames).toBe(true);
    expect(ex?.steps.some((s) => s.detail.includes("10 − 3"))).toBe(true);
  });

  it("builds 10-tens block bond-to-10 scaling visual for 40 + ? = 100", () => {
    const ex = buildWorkedExample("40 + ? = 100", "60");
    expect(ex?.kind).toBe("bar_bond");
    expect(ex?.displayEquation).toBe("40 + 60 = 100");
    expect(ex?.barBond?.tensBlocks).toEqual({ totalTens: 10, knownTens: 4, missingTens: 6 });
    expect(ex?.steps.some((s) => s.detail.includes("4 tens"))).toBe(true);
    expect(ex?.steps.some((s) => s.detail.includes("10 − 4 = 6"))).toBe(true);
  });

  it("bridges to the next ten for 37 + ? = 100", () => {
    const ex = buildWorkedExample("37 + ? = 100", "63");
    expect(ex?.kind).toBe("bar_bond");
    expect(ex?.displayEquation).toBe("37 + 63 = 100");
    expect(ex?.barBond?.bridgeMid).toBe(40);
    expect(ex?.barBond?.bridgeLine).toEqual({ start: 37, mid: 40, end: 100, hop1: 3, hop2: 60 });
    expect(ex?.barBond?.showTenFrames).toBe(false);
  });

  it("uses clean ones-digit bond without a +0 bridge hop for 92 + ? = 100", () => {
    const ex = buildWorkedExample("92 + ? = 100", "8");
    expect(ex?.kind).toBe("bar_bond");
    expect(ex?.displayEquation).toBe("92 + 8 = 100");
    expect(ex?.barBond?.bridgeMid).toBeUndefined();
    expect(ex?.barBond?.bridgeLine).toEqual({ start: 92, end: 100, hop1: 8 });
    expect(ex?.steps.some((s) => s.detail.includes("2 + 8 = 10"))).toBe(true);
    expect(ex?.steps.some((s) => s.detail.includes("+ 0"))).toBe(false);
  });

  it("uses number line & ten-frame (NOT column borrowing) for 10 − 3", () => {
    const ex = buildWorkedExample("10 − 3 =", "7");
    expect(ex?.kind).toBe("number_line");
    expect(ex?.displayEquation).toBe("10 − 3 = 7");
    expect(ex?.numberLine?.showTenFrame).toEqual({ total: 10, removed: 3 });
    expect(ex?.steps.some((s) => s.detail.includes("0 − 0"))).toBe(false);
  });

  it("bridges through 10 on number line for 15 − 7 and 8 + 5", () => {
    const sub = buildWorkedExample("15 − 7 =", "8");
    expect(sub?.kind).toBe("number_line");
    expect(sub?.numberLine?.jumps.map((j) => j.to)).toEqual([10, 8]);

    const add = buildWorkedExample("8 + 5 =", "13");
    expect(add?.kind).toBe("number_line");
    expect(add?.numberLine?.jumps.map((j) => j.to)).toEqual([10, 13]);
  });

  it("builds column addition with carries for 347 + 286", () => {
    const ex = buildWorkedExample("347 + 286 = ?", "633");
    expect(ex?.kind).toBe("column_add");
    expect(ex?.displayEquation).toBe("347 + 286 = 633");
    expect(ex?.columnGrid?.carries).toEqual(["1", "1", ""]);
    expect(ex?.columnGrid?.result).toEqual(["6", "3", "3"]);
  });

  it("builds column subtraction without useless 0 − 0 leading step for 100 − 37", () => {
    const ex = buildWorkedExample("100 − 37 =", "63");
    expect(ex?.kind).toBe("column_sub");
    expect(ex?.columnGrid?.result).toEqual(["", "6", "3"]);
    expect(ex?.steps.some((s) => s.detail.includes("0 − 0"))).toBe(false);
  });

  it("uses NCETM strategies for ×10, ×5, ×9, and ×6/7/8 facts", () => {
    const x10 = buildWorkedExample("2 × 10", "20");
    expect(x10?.tensSticks?.count).toBe(2);
    expect(x10?.tensSticks?.total).toBe(20);
    expect(x10?.tensSticks?.pvTo).toEqual(["", "2", "0"]);

    const x5 = buildWorkedExample("4 × 5", "20");
    expect(x5?.numberLine?.jumps.map((j) => j.to)).toEqual([5, 10, 15, 20]);

    const x9 = buildWorkedExample("9 × 6", "54");
    expect(x9?.splitFact?.total).toBe(54);
    expect(x9?.splitFact?.parts[0]?.value).toBe(60);
    expect(x9?.splitFact?.parts[1]?.kind).toBe("sub");

    const x7 = buildWorkedExample("7 × 8", "56");
    expect(x7?.splitFact?.total).toBe(56);
    expect(x7?.splitFact?.parts.map((p) => p.value)).toEqual([40, 16]);

    const larger = buildWorkedExample("234 × 6", "1404");
    expect(larger?.methodTitle).toBe("Short Multiplication");
    expect(larger?.columnGrid?.result).toEqual(["1", "4", "0", "4"]);

    const divSmall = buildWorkedExample("24 ÷ 4", "6");
    expect(divSmall?.arrayVisual?.rows).toBe(4);
    expect(divSmall?.arrayVisual?.cols).toBe(6);

    const divBig = buildWorkedExample("738 ÷ 6 = ?", "123");
    expect(divBig?.busStop?.quotientDigits).toEqual(["1", "2", "3"]);
    expect(divBig?.busStop?.remainders).toEqual([0, 1, 1]);
  });

  it("builds double/half partition visuals, fraction bars, and percentage bars", () => {
    const dbl = buildWorkedExample("Double 24 =", "48");
    expect(dbl?.kind).toBe("double_half");
    expect(dbl?.displayEquation).toBe("Double 24 = 48");
    expect(dbl?.doubleHalf?.parts).toHaveLength(2);

    const hlf = buildWorkedExample("Half of 48 =", "24");
    expect(hlf?.kind).toBe("double_half");
    expect(hlf?.displayEquation).toBe("Half of 48 = 24");

    const frac = buildWorkedExample("1/3 + 1/4", "7/12");
    expect(frac?.fractionBars?.commonDen).toBe(12);

    const pct = buildWorkedExample("15% of 240", "36");
    expect(pct?.percentBar?.tenVal).toBe(24);
  });

  it("builds money change bridge-to-£1, coin running totals, number line reads, clocks & strategy cards", () => {
    const change = buildWorkedExample(
      "A snack costs 52p. You pay with £1. How much change?",
      "48p",
      "£1 − 52p = 48p.",
      { money: { priceTag: { item: "Snack", price: "52p", paid: "£1" } } }
    );
    expect(change?.kind).toBe("money_change");
    expect(change?.moneyBridge?.jumps.map((j) => j.to)).toEqual([60, 100]);
    expect(change?.allowStepByStep).toBe(true);

    const coins = buildWorkedExample("How much money is shown?", "75p", undefined, {
      money: { coins: [5, 50, 20] },
    });
    expect(coins?.kind).toBe("coins");
    expect(coins?.runningTotals?.map((r) => r.total)).toEqual(["50p", "70p", "75p"]);
    expect(coins?.allowStepByStep).toBe(false);

    const nl = buildWorkedExample("What number is the arrow pointing to?", "100", undefined, {
      numberLine: { min: 10, max: 110, step: 10, marker: 100 },
    });
    expect(nl?.kind).toBe("number_line");
    expect(nl?.displayEquation).toBe("Answer: 100");
    expect(nl?.allowStepByStep).toBe(false);

    const clk = buildWorkedExample("What time does this clock show?", "3:30", undefined, {
      clock: { hours: 3, minutes: 30 },
    });
    expect(clk?.kind).toBe("visual_guide");
    expect(clk?.annotatedVisual?.kind).toBe("clock");
    expect(clk?.allowStepByStep).toBe(false);

    const fracBar = buildWorkedExample("What fraction of the shape is shaded?", "1/3", undefined, {
      fraction: { kind: "bar", total: 3, shaded: 1 },
    });
    expect(fracBar?.annotatedVisual).toEqual({
      kind: "fraction",
      shape: "bar",
      total: 3,
      shaded: 1,
      simplified: undefined,
    });
    expect(fracBar?.steps[0].title).not.toBe("Look closely at the diagram");

    const fracSimp = buildWorkedExample("What fraction is shaded? (simplest form)", "1/3", undefined, {
      fraction: { kind: "pie", total: 6, shaded: 2 },
    });
    expect(fracSimp?.annotatedVisual).toEqual({
      kind: "fraction",
      shape: "pie",
      total: 6,
      shaded: 2,
      simplified: { num: 1, den: 3, factor: 2 },
    });

    const pent = buildWorkedExample("How many sides does a pentagon have?", "5", undefined, {
      shape: { shape: "pentagon" },
    });
    expect(pent?.annotatedVisual?.kind).toBe("shape");
    if (pent?.annotatedVisual?.kind === "shape") {
      expect(pent.annotatedVisual.focus).toBe("sides");
    }

    const sqRA = buildWorkedExample("How many right angles does this square have?", "4", undefined, {
      shape: { shape: "square" },
    });
    expect(sqRA?.annotatedVisual?.kind).toBe("shape");
    if (sqRA?.annotatedVisual?.kind === "shape") {
      expect(sqRA.annotatedVisual.focus).toBe("right_angles");
    }

    const rectSym = buildWorkedExample("How many lines of symmetry does this rectangle have?", "2", undefined, {
      shape: { shape: "rectangle" },
    });
    expect(rectSym?.annotatedVisual?.kind).toBe("shape");
    if (rectSym?.annotatedVisual?.kind === "shape") {
      expect(rectSym.annotatedVisual.focus).toBe("symmetry");
    }

    const tf = buildWorkedExample("How many more to make 10?", "4", undefined, {
      tenFrame: { filled: 6, frames: 1 },
    });
    expect(tf?.annotatedVisual).toEqual({
      kind: "ten_frame",
      filled: 6,
      secondColor: undefined,
      frames: 1,
      askRemaining: true,
      totalTarget: 10,
    });

    const coords = buildWorkedExample("What are the coordinates of point A?", "(3, 4)", undefined, {
      coords: { quadrant: 1, point: [3, 4], label: "A" },
    });
    expect(coords?.annotatedVisual?.kind).toBe("callout_visual");
    if (coords?.annotatedVisual?.kind === "callout_visual") {
      expect(coords.annotatedVisual.badges.map((b) => b.label)).toContain("Point: (3, 4)");
    }

    const cube = buildWorkedExample("How many faces does a cube have?", "6", undefined, {
      shape3d: { shape: "cube" },
    });
    expect(cube?.annotatedVisual?.kind).toBe("callout_visual");
    if (cube?.annotatedVisual?.kind === "callout_visual") {
      expect(cube.annotatedVisual.badges.map((b) => b.label)).toEqual([
        "Faces: 6",
        "Edges: 12",
        "Vertices: 8",
      ]);
    }

    const bar40 = buildWorkedExample("Find the missing part", "30", undefined, {
      barModel: { whole: 40, parts: [10, "?"] },
    });
    expect(bar40?.barBond?.tensBlocks).toEqual({
      totalTens: 4,
      knownTens: 1,
      missingTens: 3,
      unitValue: 10,
    });

    const bar35 = buildWorkedExample("Find the missing part", "20", undefined, {
      barModel: { whole: 35, parts: [15, "?"] },
    });
    expect(bar35?.barBond?.tensBlocks).toEqual({
      totalTens: 7,
      knownTens: 3,
      missingTens: 4,
      unitValue: 5,
    });

    const strategy = buildWorkedExample(
      "Find the missing angle in a triangle",
      "55°",
      "Angles add up to 180°."
    );
    expect(strategy?.kind).toBe("strategy");
    expect(strategy?.displayEquation).toBe("Answer: 55°");
    expect(strategy?.allowStepByStep).toBe(false);

    expect(buildWorkedExample("Mystery word problem", "42")).toBeNull();
  });

  it("enables Step-by-step only on complex multi-step methods", () => {
    expect(buildWorkedExample("5 × 2", "10")?.allowStepByStep).toBeFalsy();
    expect(buildWorkedExample("2 × 10", "20")?.allowStepByStep).toBeFalsy();
    expect(buildWorkedExample("347 + 286 = ?", "633")?.allowStepByStep).toBe(true);
    expect(buildWorkedExample("37 + ? = 100", "63")?.allowStepByStep).toBe(true);
  });
});
