import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { hasQuickMathsVisual } from "./VisualMathsSvg";
import {
  makeChartsAndRomanQuestion,
  makeGeometry3dAnglesCoordsQuestion,
  makeMeasuresScalesQuestion,
  toRomanNumeral,
} from "./measuresGeometryGenerator";

describe("measuresGeometryGenerator", () => {
  it("converts Roman numerals accurately", () => {
    expect(toRomanNumeral(4)).toBe("IV");
    expect(toRomanNumeral(9)).toBe("IX");
    expect(toRomanNumeral(42)).toBe("XLII");
    expect(toRomanNumeral(99)).toBe("XCIX");
    expect(toRomanNumeral(2026)).toBe("MMXXVI");
  });

  it("generates valid measures, scales, and timetable questions across Years 2–6", () => {
    for (const year of [2, 3, 4, 5, 6] as const) {
      const rng = createSeededRng(`meas-y${year}`);
      for (let i = 0; i < 30; i += 1) {
        const q = makeMeasuresScalesQuestion(`m-${year}-${i}`, year, rng);
        expect(hasQuickMathsVisual(q)).toBe(true);
        if (q.inputType === "choice") {
          expect(q.choices?.length).toBe(4);
          expect(q.choices).toContain(q.answer);
        } else {
          expect(Number.isFinite(Number(q.answer))).toBe(true);
        }
      }
    }
  });

  it("generates valid 3D shapes, cube nets, angles and coordinates", () => {
    for (const year of [2, 3, 4, 5, 6] as const) {
      const rng = createSeededRng(`geo-y${year}`);
      for (let i = 0; i < 35; i += 1) {
        const q = makeGeometry3dAnglesCoordsQuestion(`g-${year}-${i}`, year, rng);
        expect(hasQuickMathsVisual(q)).toBe(true);
        if (q.inputType === "choice") {
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(q.choices?.length);
        } else {
          expect(Number.isFinite(Number(q.answer))).toBe(true);
        }
      }
    }
  });

  it("generates valid charts and Roman numeral questions", () => {
    for (const year of [2, 3, 4, 5, 6] as const) {
      const rng = createSeededRng(`data-y${year}`);
      for (let i = 0; i < 35; i += 1) {
        const q = makeChartsAndRomanQuestion(`d-${year}-${i}`, year, rng);
        expect(q.prompt.length).toBeGreaterThan(5);
        if (q.inputType === "choice") {
          expect(q.choices).toContain(q.answer);
        } else {
          expect(Number.isFinite(Number(q.answer))).toBe(true);
        }
      }
    }
  });
});
