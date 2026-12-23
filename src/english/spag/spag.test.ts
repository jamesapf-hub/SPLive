import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { generateCewDrill, generateYearSpag } from "./spagGenerator";
import { SPAG_TOPICS, type SpagYear } from "./types";

describe("spagGenerator", () => {
  it("generates valid questions across Years 2–5 and all topics", () => {
    for (const year of [2, 3, 4, 5] as SpagYear[]) {
      for (const topic of SPAG_TOPICS) {
        const qs = generateYearSpag(year, topic.id, 10, createSeededRng(`spag-${year}-${topic.id}`));
        expect(qs.length).toBe(10);
        for (const q of qs) {
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(q.choices.length);
          expect(q.explanation.length).toBeGreaterThan(5);
        }
      }
    }
  });

  it("generates valid Year 1 and Year 2 Common Exception Word drills", () => {
    for (const year of [1, 2] as const) {
      const qs = generateCewDrill(year, 10, createSeededRng(`cew-${year}`));
      expect(qs.length).toBe(10);
      for (const q of qs) {
        expect(q.choices.length).toBe(4);
        expect(q.choices).toContain(q.answer);
        expect(new Set(q.choices).size).toBe(4);
      }
    }
  });
});
