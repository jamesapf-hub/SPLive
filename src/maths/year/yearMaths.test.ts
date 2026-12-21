import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { checkY6Answer } from "../year6/marking";
import { generateYear5Maths, generateYearQuickMaths } from "./yearMathsGenerator";

describe("Year-scoped Maths generators (Reception, Years 1-5)", () => {
  it("Reception generates valid bonds to 5/10, 1 more/less (1-20), doubles (2-10), and +/- within 10", () => {
    const rng = createSeededRng("rec-maths-test");
    const mixed = generateYearQuickMaths(0, "mixed", 30, rng);
    expect(mixed).toHaveLength(30);
    for (const q of mixed) {
      expect(q.answer.length).toBeGreaterThan(0);
    }

    const bonds = generateYearQuickMaths(0, "bonds", 20, rng);
    for (const q of bonds) {
      const m = /^(\d+) \+ \? = (5|10)$/.exec(q.prompt);
      expect(m).not.toBeNull();
      expect(Number(m![1]) + Number(q.answer)).toBe(Number(m![2]));
    }

    const moreLess = generateYearQuickMaths(0, "more_less", 20, rng);
    for (const q of moreLess) {
      const ans = Number(q.answer);
      expect(ans).toBeGreaterThanOrEqual(1);
      expect(ans).toBeLessThanOrEqual(20);
    }

    const doubles = generateYearQuickMaths(0, "doubles", 20, rng);
    for (const q of doubles) {
      const ans = Number(q.answer);
      expect(ans).toBeGreaterThanOrEqual(2);
      expect(ans).toBeLessThanOrEqual(10);
      expect(ans % 2).toBe(0);
    }

    const addSub = generateYearQuickMaths(0, "add_sub", 20, rng);
    for (const q of addSub) {
      const ans = Number(q.answer);
      expect(ans).toBeGreaterThanOrEqual(1);
      expect(ans).toBeLessThanOrEqual(10);
    }

    const shapes = generateYearQuickMaths(0, "shapes", 12, rng);
    for (const q of shapes) {
      expect(q.shape).toBeDefined();
      expect(q.choices).toContain(q.answer);
    }
  });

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

    const money = generateYearQuickMaths(4, "money", 10, rng);
    for (const q of money) {
      expect(q.money).toBeDefined();
      expect(q.choices).toContain(q.answer);
    }

    const sf = generateYearQuickMaths(4, "shapes_fractions", 12, rng);
    for (const q of sf) {
      expect(Boolean(q.shape || q.fraction)).toBe(true);
      expect(q.choices).toContain(q.answer);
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
