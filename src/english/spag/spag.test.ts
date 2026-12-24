import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { ALL_SPAG_QUESTIONS, generateCewDrill, generateYearSpag } from "./spagGenerator";
import { SPAG_TOPICS, type SpagYear } from "./types";

describe("spagGenerator", () => {
  it("has 50+ unique questions per year and 10+ per topic with valid choices", () => {
    expect(new Set(ALL_SPAG_QUESTIONS.map((q) => q.id)).size).toBe(ALL_SPAG_QUESTIONS.length);
    for (const year of [2, 3, 4, 5] as SpagYear[]) {
      const yearQs = ALL_SPAG_QUESTIONS.filter((q) => q.year === year);
      expect(yearQs.length, `Year ${year} total`).toBeGreaterThanOrEqual(50);
      for (const topic of SPAG_TOPICS) {
        if (topic.id !== "mixed") {
          const topicQs = yearQs.filter((q) => q.topic === topic.id);
          expect(topicQs.length, `Year ${year} ${topic.id}`).toBeGreaterThanOrEqual(10);
        }
        const qs = generateYearSpag(year, topic.id, 10, createSeededRng(`spag-${year}-${topic.id}`));
        expect(qs.length).toBe(10);
        expect(new Set(qs.map((q) => q.id)).size).toBe(10);
        for (const q of qs) {
          expect(q.choices.length).toBe(4);
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(4);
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
