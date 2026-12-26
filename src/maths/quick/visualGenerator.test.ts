import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import {
  formatUkMoney,
  makeUkMoneyQuestion,
  makeVisualFractionQuestion,
  makeVisualShapeQuestion,
} from "./visualGenerator";

describe("Visual Maths generators (UK Money, Fractions, 2D Shapes)", () => {
  it("formats UK money cleanly in pence and pounds", () => {
    expect(formatUkMoney(5)).toBe("5p");
    expect(formatUkMoney(95)).toBe("95p");
    expect(formatUkMoney(100)).toBe("£1");
    expect(formatUkMoney(105)).toBe("£1.05");
    expect(formatUkMoney(235)).toBe("£2.35");
  });

  it("generates valid UK money questions across levels 1–4 with 4 distinct choices", () => {
    const rng = createSeededRng("money-test");
    for (const level of [1, 2, 3, 4] as const) {
      for (let i = 0; i < 20; i += 1) {
        const q = makeUkMoneyQuestion(`m-${level}-${i}`, level, rng);
        expect(q.topic).toBe("money");
        expect(q.inputType).toBe("choice");
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.answer);
        if (q.prompt.startsWith("How much money is shown")) {
          expect(q.money?.coins?.length).toBeGreaterThanOrEqual(2);
          const sum = q.money!.coins!.reduce((acc, c) => acc + c, 0);
          expect(q.answer).toBe(formatUkMoney(sum));
        } else {
          expect(q.money?.priceTag).toBeDefined();
          expect(q.prompt).toContain(q.money!.priceTag!.price);
          expect(q.prompt).toContain(q.money!.priceTag!.paid);
          expect(q.money!.priceTag!.variant).toBe(level <= 2 ? "counter" : "receipt");
        }
      }
    }
  });

  it("generates valid visual fraction questions across levels 1–4 with 4 distinct choices", () => {
    const rng = createSeededRng("frac-test");
    for (const level of [1, 2, 3, 4] as const) {
      for (let i = 0; i < 20; i += 1) {
        const q = makeVisualFractionQuestion(`f-${level}-${i}`, level, rng);
        expect(q.topic).toBe("fractions");
        expect(q.fraction).toBeDefined();
        expect(q.fraction!.shaded).toBeGreaterThan(0);
        expect(q.fraction!.shaded).toBeLessThan(q.fraction!.total);
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.answer);
        const [an, ad] = q.answer.split("/").map(Number);
        expect(an / ad).toBeCloseTo(q.fraction!.shaded / q.fraction!.total, 6);
      }
    }
  });

  it("generates valid 2D shape questions across levels 0–4 with 4 distinct choices", () => {
    const rng = createSeededRng("shape-test");
    for (const level of [0, 1, 2, 3, 4] as const) {
      for (let i = 0; i < 20; i += 1) {
        const q = makeVisualShapeQuestion(`s-${level}-${i}`, level, rng);
        expect(q.topic).toBe("shapes");
        expect(q.shape?.shape).toBeDefined();
        expect(q.choices).toHaveLength(4);
        expect(new Set(q.choices).size).toBe(4);
        expect(q.choices).toContain(q.answer);
      }
    }
  });
});
