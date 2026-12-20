import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { checkY6Answer } from "../year6/marking";
import { generateYear5Maths, generateYearQuickMaths } from "./yearMathsGenerator";

describe("Year-scoped Maths generators (Years 1-5)", () => {
  it("Year 1 generates valid bonds to 10/20, doubles <= 20, and o'clock/half-past clocks", () => {
    const rng = createSeededRng("y1-maths-test");
    const qs = generateYearQuickMaths(1, "mixed", 30, rng);
    expect(qs).toHaveLength(30);
    for (const q of qs) {
      expect(q.answer.length).toBeGreaterThan(0);
      if (q.clock) {
        expect([0, 30]).toContain(q.clock.minutes);
        expect(q.choices).toContain(q.answer);
      }
      if (q.topic === "bonds") {
        expect(Number(q.answer)).toBeGreaterThanOrEqual(1);
        expect(Number(q.answer)).toBeLessThanOrEqual(19);
      }
    }
  });

  it("Year 2 tables are strictly restricted to 2x, 5x, and 10x", () => {
    const rng = createSeededRng("y2-maths-test");
    const qs = generateYearQuickMaths(2, "tables", 30, rng);
    expect(qs).toHaveLength(30);
    for (const q of qs) {
      const m = /^(\d+) × (\d+) =$/.exec(q.prompt);
      expect(m).not.toBeNull();
      const left = Number(m![1]);
      expect([2, 5, 10]).toContain(left);
      expect(Number(q.answer)).toBe(left * Number(m![2]));
    }
  });

  it("Year 3 tables and division are strictly restricted to 2, 3, 4, 5, 8, 10x", () => {
    const rng = createSeededRng("y3-maths-test");
    for (const topic of ["tables", "division"]) {
      const qs = generateYearQuickMaths(3, topic, 30, rng);
      expect(qs).toHaveLength(30);
      for (const q of qs) {
        if (topic === "tables") {
          const m = /^(\d+) × (\d+) =$/.exec(q.prompt);
          expect(m).not.toBeNull();
          expect([2, 3, 4, 5, 8, 10]).toContain(Number(m![1]));
        } else {
          const m = /^(\d+) ÷ (\d+) =$/.exec(q.prompt);
          expect(m).not.toBeNull();
          expect([2, 3, 4, 5, 8, 10]).toContain(Number(m![2]));
          expect(Number(m![1]) / Number(m![2])).toBe(Number(q.answer));
        }
      }
    }
  });

  it("Year 4 generates full mixed quick-fire base learning questions", () => {
    const rng = createSeededRng("y4-maths-test");
    const qs = generateYearQuickMaths(4, "mixed", 20, rng);
    expect(qs).toHaveLength(20);
    for (const q of qs) {
      expect(q.answer.length).toBeGreaterThan(0);
    }
  });

  it("Year 5 generates valid arithmetic/fractions/decimals/place_value questions", () => {
    const rng = createSeededRng("y5-maths-test");
    const qs = generateYear5Maths("mixed", 20, rng);
    expect(qs).toHaveLength(20);
    for (const q of qs) {
      expect(q.acceptedAnswers.length).toBeGreaterThan(0);
      const res = checkY6Answer(q, q.acceptedAnswers[0], []);
      expect(res.correct).toBe(true);
    }
  });
});
