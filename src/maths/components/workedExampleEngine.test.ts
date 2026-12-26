import { describe, expect, it } from "vitest";
import { buildWorkedExample } from "./workedExampleEngine";

describe("buildWorkedExample", () => {
  it("builds column addition with carries for 347 + 286", () => {
    const ex = buildWorkedExample("347 + 286 = ?", "633");
    expect(ex?.kind).toBe("column_add");
    expect(ex?.answer).toBe("633");
    expect(ex?.columnGrid?.carries).toEqual(["1", "1", ""]);
    expect(ex?.columnGrid?.result).toEqual(["6", "3", "3"]);
    expect(ex?.steps.length).toBeGreaterThanOrEqual(3);
  });

  it("builds column subtraction with exchanging across zero for 502 - 178", () => {
    const ex = buildWorkedExample("502 − 178 =", "324");
    expect(ex?.kind).toBe("column_sub");
    expect(ex?.answer).toBe("324");
    expect(ex?.columnGrid?.result).toEqual(["3", "2", "4"]);
    expect(ex?.steps.some((s) => s.title.toLowerCase().includes("exchange"))).toBe(true);
  });

  it("builds times-table grouping for <= 12x12 and short multiplication for larger numbers", () => {
    const small = buildWorkedExample("7 × 8", "56");
    expect(small?.kind).toBe("multiply");
    expect(small?.answer).toBe("56");
    expect(small?.columnGrid).toBeUndefined();

    const larger = buildWorkedExample("234 × 6", "1404");
    expect(larger?.kind).toBe("multiply");
    expect(larger?.methodTitle).toBe("Short Multiplication");
    expect(larger?.columnGrid?.result).toEqual(["1", "4", "0", "4"]);
  });

  it("builds bus-stop short division with remainders for 738 ÷ 6", () => {
    const ex = buildWorkedExample("738 ÷ 6 = ?", "123");
    expect(ex?.kind).toBe("bus_stop_div");
    expect(ex?.busStop?.quotientDigits).toEqual(["1", "2", "3"]);
    expect(ex?.busStop?.remainders).toEqual([0, 1, 1]);
  });

  it("builds fraction bar model with LCM for 1/3 + 1/4", () => {
    const ex = buildWorkedExample("1/3 + 1/4", "7/12");
    expect(ex?.kind).toBe("fraction_add_sub");
    expect(ex?.fractionBars?.commonDen).toBe(12);
    expect(ex?.fractionBars?.leftNum).toBe(4);
    expect(ex?.fractionBars?.rightNum).toBe(3);
    expect(ex?.fractionBars?.resultNum).toBe(7);
  });

  it("builds percentage chunking steps for 15% of 240", () => {
    const ex = buildWorkedExample("15% of 240", "36");
    expect(ex?.kind).toBe("percentage");
    expect(ex?.answer).toBe("36");
    expect(ex?.steps.some((s) => s.detail.includes("24"))).toBe(true);
    expect(ex?.steps.some((s) => s.detail.includes("12"))).toBe(true);
  });

  it("falls back to generic steps when given a hint, otherwise returns null", () => {
    const generic = buildWorkedExample("Find the missing angle in a triangle", "55°", "Angles add up to 180°.");
    expect(generic?.kind).toBe("generic");
    expect(generic?.steps[1]?.detail).toContain("180°");

    expect(buildWorkedExample("Mystery word problem", "42")).toBeNull();
  });
});
