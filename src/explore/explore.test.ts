import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { generateExploreQuestions } from "./generator";

describe("explore foundation subjects", () => {
  it("generates valid questions across Science, Geography, History, French and Spanish", () => {
    for (const subject of ["science", "geography", "history"] as const) {
      const qs = generateExploreQuestions(subject, "all", "french", 8, createSeededRng(subject));
      expect(qs.length).toBeGreaterThanOrEqual(8);
      for (const q of qs) {
        expect(q.choices).toContain(q.answer);
        expect(new Set(q.choices).size).toBe(q.choices.length);
      }
    }
    for (const lang of ["french", "spanish"] as const) {
      const qs = generateExploreQuestions("languages", "ks2", lang, 8, createSeededRng(lang));
      expect(qs.length).toBe(8);
      for (const q of qs) {
        expect(q.language).toBe(lang);
        expect(q.choices).toContain(q.answer);
        expect(q.speakText?.length).toBeGreaterThan(0);
      }
    }
  });
});
