import { describe, expect, it } from "vitest";
import { generateQuickMaths, type QuickMathsTopic } from "./generator";

describe("Quick-Fire Maths generator", () => {
  it("produces valid questions for all topics across 30 runs", () => {
    const topics: QuickMathsTopic[] = ["mixed", "bonds", "doubles", "division", "time"];
    for (const topic of topics) {
      for (let i = 0; i < 30; i++) {
        const qs = generateQuickMaths(topic, 10);
        expect(qs.length).toBe(10);
        for (const q of qs) {
          expect(q.prompt.length).toBeGreaterThan(0);
          expect(q.answer.length).toBeGreaterThan(0);
          if (q.topic === "time") {
            expect(q.clock).toBeDefined();
            expect(q.choices?.length).toBe(4);
            expect(q.choices).toContain(q.answer);
          } else {
            expect(Number.isNaN(Number(q.answer))).toBe(false);
          }
        }
      }
    }
  });
});
