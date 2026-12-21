import { describe, expect, it } from "vitest";
import { PRIMARY_YEARS } from "../../shared/yearMeta";
import {
  READING_PASSAGES,
  cleanReadingToken,
  getReadingDomainMeta,
  getReadingPassagesForYear,
} from "./passages";

describe("Quick-Fire Reading passages", () => {
  it("has 53 passages across Years 1–6 with unique IDs and 4 valid questions each", () => {
    expect(READING_PASSAGES.length).toBe(53);

    const expectedCounts: Record<number, number> = {
      1: 6,
      2: 6,
      3: 6,
      4: 6,
      5: 6,
      6: 23,
    };
    for (const year of PRIMARY_YEARS) {
      expect(getReadingPassagesForYear(year).length, `Year ${year} count`).toBe(expectedCounts[year]);
    }

    const seenPassageIds = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const p of READING_PASSAGES) {
      expect(seenPassageIds.has(p.id), `duplicate passage ${p.id}`).toBe(false);
      seenPassageIds.add(p.id);
      expect(p.questions.length, p.id).toBe(4);
      expect(PRIMARY_YEARS.includes(p.year), `${p.id} valid year`).toBe(true);

      if (p.category === "classic") {
        expect(p.bookTitle, `${p.id} bookTitle`).toBeTruthy();
        expect(p.author, `${p.id} author`).toBeTruthy();
        if (p.yearPublished !== undefined) {
          expect(p.yearPublished, `${p.id} yearPublished`).toBeLessThanOrEqual(1955);
        }
      }

      const tokens = p.text.split(/\s+/);
      for (const q of p.questions) {
        expect(seenQuestionIds.has(q.id), `duplicate question ${q.id}`).toBe(false);
        seenQuestionIds.add(q.id);

        if (q.kind === "choice") {
          expect(q.options.length, q.id).toBe(4);
          expect(new Set(q.options).size, `${q.id} unique options`).toBe(4);
          expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
        }
        if (q.kind === "find_word") {
          expect(q.targetWord, `${q.id} targetWord`).toBeTruthy();
          const tok = cleanReadingToken(tokens[q.correctTokenIndex] ?? "");
          expect(tok, `${q.id} token at ${q.correctTokenIndex}`).toBe(q.targetWord?.toLowerCase());
        }
        if (q.kind === "true_false") {
          expect(q.statements.length, q.id).toBe(3);
        }
      }
    }
  });

  it("returns KS1 domain labels for Years 1–2 and KS2 domain labels for Years 3–6", () => {
    expect(getReadingDomainMeta("2a", 1).label).toBe("1a: Vocabulary");
    expect(getReadingDomainMeta("2c", 2).label).toBe("1c: Sequence");
    expect(getReadingDomainMeta("2d", 2).label).toBe("1d: Inference");
    expect(getReadingDomainMeta("2a", 3).label).toBe("2a: Vocabulary");
    expect(getReadingDomainMeta("2c", 6).label).toBe("2c: Summarise");
    expect(getReadingDomainMeta("2e", 5).label).toBe("2e: Prediction");
  });
});
