import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { getDefaultYearCurriculum, normalizeCurriculum } from "./curriculumConfig";
import { GEOGRAPHY_QUESTIONS } from "./geographyData";
import { HISTORY_QUESTIONS } from "./historyData";
import { LANGUAGES_QUESTIONS } from "./languagesData";
import { SCIENCE_QUESTIONS } from "./scienceData";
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

  it("generates age-appropriate questions for every year from Reception (0) to Year 6 (6)", () => {
    const allIds = [
      ...SCIENCE_QUESTIONS,
      ...GEOGRAPHY_QUESTIONS,
      ...HISTORY_QUESTIONS,
      ...LANGUAGES_QUESTIONS,
    ].map((q) => q.id);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(allIds.length).toBeGreaterThanOrEqual(340);

    for (const year of [0, 1, 2, 3, 4, 5, 6]) {
      const cfg = getDefaultYearCurriculum(year);
      const stage = year <= 2 ? "ks1" : "ks2";
      for (const subject of ["science", "geography", "history"] as const) {
        const qs = generateExploreQuestions(
          subject,
          stage,
          "french",
          8,
          createSeededRng(`y${year}-${subject}`),
          cfg.exploreTopics,
          year
        );
        expect(qs.length).toBe(8);
        expect(new Set(qs.map((q) => q.id)).size).toBe(8);
        for (const q of qs) {
          expect(q.choices.length).toBe(4);
          expect(q.choices).toContain(q.answer);
          expect(new Set(q.choices).size).toBe(4);
          expect(cfg.exploreTopics).toContain(q.topic);
          if (year === 0) {
            expect(q.stage).toBe("ks1");
            if (subject === "science") expect(q.topic).toBe("sci_eyfs_world");
            if (subject === "geography") expect(q.topic).toBe("geo_eyfs_places");
            if (subject === "history") expect(q.topic).toBe("his_eyfs_past");
          }
          if (year === 6) {
            expect(q.stage).toBe("ks2");
          }
        }
      }
      if (year >= 3) {
        for (const lang of ["french", "spanish"] as const) {
          const qs = generateExploreQuestions(
            "languages",
            "ks2",
            lang,
            8,
            createSeededRng(`y${year}-${lang}`),
            cfg.exploreTopics,
            year
          );
          expect(qs.length).toBe(8);
          for (const q of qs) {
            expect(q.language).toBe(lang);
            expect(q.choices).toContain(q.answer);
            expect(new Set(q.choices).size).toBe(4);
          }
        }
      }
    }
  });
});
