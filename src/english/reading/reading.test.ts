import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_SCHOOL_YEARS } from "../../shared/yearMeta";
import { getAllReadingAudioSpecs } from "./audio";
import {
  READING_PASSAGES,
  cleanReadingToken,
  getReadingDomainMeta,
  getReadingPassagesForYear,
} from "./passages";

const AUDIO_ROOT = path.resolve(process.cwd(), "public", "audio");

describe("Quick-Fire Reading passages", () => {
  it("has 61 passages across Reception & Years 1–6 with age-appropriate length, IDs and valid questions", () => {
    expect(READING_PASSAGES.length).toBe(61);

    const expectedCounts: Record<number, number> = {
      0: 6,
      1: 8,
      2: 6,
      3: 6,
      4: 6,
      5: 6,
      6: 23,
    };
    for (const year of ALL_SCHOOL_YEARS) {
      expect(getReadingPassagesForYear(year).length, `Year ${year} count`).toBe(expectedCounts[year]);
    }

    const seenPassageIds = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const p of READING_PASSAGES) {
      expect(seenPassageIds.has(p.id), `duplicate passage ${p.id}`).toBe(false);
      seenPassageIds.add(p.id);
      expect(ALL_SCHOOL_YEARS.includes(p.year), `${p.id} valid year`).toBe(true);

      const expectedQs = p.year <= 2 ? 3 : 4;
      expect(p.questions.length, `${p.id} question count`).toBe(expectedQs);

      const tokens = p.text.split(/\s+/).filter(Boolean);
      if (p.year === 0) expect(tokens.length, `${p.id} Reception word ceiling`).toBeLessThanOrEqual(26);
      if (p.year === 1) expect(tokens.length, `${p.id} Y1 word ceiling`).toBeLessThanOrEqual(32);
      if (p.year === 2) expect(tokens.length, `${p.id} Y2 word ceiling`).toBeLessThanOrEqual(48);
      if (p.year === 3) expect(tokens.length, `${p.id} Y3 word ceiling`).toBeLessThanOrEqual(62);

      if (p.category === "classic") {
        expect(p.bookTitle, `${p.id} bookTitle`).toBeTruthy();
        expect(p.author, `${p.id} author`).toBeTruthy();
        if (p.yearPublished !== undefined) {
          expect(p.yearPublished, `${p.id} yearPublished`).toBeLessThanOrEqual(1955);
        }
      }

      for (const q of p.questions) {
        expect(seenQuestionIds.has(q.id), `duplicate question ${q.id}`).toBe(false);
        seenQuestionIds.add(q.id);

        if (q.kind === "choice") {
          const expectedOpts = p.year <= 2 ? 3 : 4;
          expect(q.options.length, `${q.id} options length`).toBe(expectedOpts);
          expect(new Set(q.options).size, `${q.id} unique options`).toBe(expectedOpts);
          expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
        }
        if (q.kind === "find_word") {
          expect(q.targetWord, `${q.id} targetWord`).toBeTruthy();
          const tok = cleanReadingToken(tokens[q.correctTokenIndex] ?? "");
          expect(tok, `${q.id} token at ${q.correctTokenIndex}`).toBe(q.targetWord?.toLowerCase());
        }
        if (q.kind === "true_false") {
          expect(q.statements.length, q.id).toBeGreaterThanOrEqual(2);
          expect(q.statements.length, q.id).toBeLessThanOrEqual(3);
        }
        if (q.kind === "yes_no") {
          expect(typeof q.answer, `${q.id} yes_no answer`).toBe("boolean");
        }
      }
    }
  });

  it("returns friendly KS1/EYFS labels for Reception–Year 2 and KS2 domain labels for Years 3–6", () => {
    expect(getReadingDomainMeta("2a", 0).label).toBe("Word Hunt");
    expect(getReadingDomainMeta("2d", 0).label).toBe("Clue Detective");
    expect(getReadingDomainMeta("2a", 1).label).toBe("Word Hunt");
    expect(getReadingDomainMeta("2c", 2).label).toBe("Story Order");
    expect(getReadingDomainMeta("2d", 2).label).toBe("Clue Detective");
    expect(getReadingDomainMeta("2e", 1).label).toBe("What Next?");
    expect(getReadingDomainMeta("2a", 3).label).toBe("2a: Vocabulary");
    expect(getReadingDomainMeta("2c", 6).label).toBe("2c: Summarise");
    expect(getReadingDomainMeta("2e", 5).label).toBe("2e: Prediction");
  });

  it("has non-empty MP3 audio (>1024 bytes) in both oliver and maisie for every reading passage and prompt", () => {
    const specs = getAllReadingAudioSpecs(READING_PASSAGES);
    expect(specs.length).toBeGreaterThan(250);

    for (const voice of ["oliver", "maisie"] as const) {
      for (const spec of specs) {
        const fullPath = path.join(AUDIO_ROOT, voice, "reading", spec.fileName);
        expect(fs.existsSync(fullPath), `Missing ${voice} reading audio: ${fullPath}`).toBe(true);
        expect(fs.statSync(fullPath).size, `Tiny ${voice} reading audio: ${fullPath}`).toBeGreaterThan(1024);
      }
    }
  });
});
