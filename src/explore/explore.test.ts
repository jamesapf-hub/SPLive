import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { normalizeCurriculum } from "./curriculumConfig";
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

  it("returns strictly KS1 questions with zero KS2 leakage", () => {
    for (const subject of ["science", "geography", "history"] as const) {
      const qs = generateExploreQuestions(subject, "ks1", "french", 8, createSeededRng(`ks1-${subject}`));
      expect(qs.length).toBeGreaterThanOrEqual(8);
      for (const q of qs) {
        expect(q.stage).toBe("ks1");
      }
    }
  });

  it("filters strictly by allowedTopics even across stages", () => {
    const magnets = generateExploreQuestions(
      "science",
      "ks1",
      "french",
      8,
      createSeededRng("magnets"),
      ["sci_magnets"]
    );
    expect(magnets.length).toBeGreaterThanOrEqual(4);
    for (const q of magnets) {
      expect(q.topic).toBe("sci_magnets");
    }

    const spanishOnly = generateExploreQuestions(
      "languages",
      "ks2",
      "french",
      8,
      createSeededRng("es-only"),
      ["lang_spanish"]
    );
    expect(spanishOnly.length).toBe(8);
    for (const q of spanishOnly) {
      expect(q.language).toBe("spanish");
    }
  });

  it("normalizes per-year school curriculum overrides safely", () => {
    const normalized = normalizeCurriculum({
      "2": {
        exploreEnabled: true,
        elevenPlusEnabled: false,
        ks1MocksEnabled: false,
        exploreTopics: ["sci_magnets", "sci_magnets", "not_a_real_topic"],
        defaultLanguage: "spanish",
      },
      "6": {
        exploreEnabled: true,
        elevenPlusEnabled: false,
        ks1MocksEnabled: false,
        exploreTopics: ["sci_circuits"],
        defaultLanguage: "french",
      },
    });
    expect(normalized["2"].ks1MocksEnabled).toBe(false);
    expect(normalized["2"].exploreTopics).toEqual(["sci_magnets"]);
    expect(normalized["2"].defaultLanguage).toBe("spanish");
    expect(normalized["6"].elevenPlusEnabled).toBe(false);
    expect(normalized["6"].exploreTopics).toEqual(["sci_circuits"]);
    // Missing years receive defaults
    expect(normalized["5"].elevenPlusEnabled).toBe(true);
    expect(normalized["3"].exploreTopics).toContain("sci_magnets");
  });
});
