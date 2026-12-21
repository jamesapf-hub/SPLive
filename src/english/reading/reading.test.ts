import { describe, expect, it } from "vitest";
import { READING_PASSAGES, cleanReadingToken } from "./passages";

describe("Quick-Fire Reading passages", () => {
  it("has 20 passages with unique IDs and 4 valid SATs questions each", () => {
    expect(READING_PASSAGES.length).toBe(20);
    const seenPassageIds = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const p of READING_PASSAGES) {
      expect(seenPassageIds.has(p.id), `duplicate passage ${p.id}`).toBe(false);
      seenPassageIds.add(p.id);
      expect(p.questions.length, p.id).toBe(4);

      if (p.category === "classic") {
        expect(p.bookTitle, `${p.id} bookTitle`).toBeTruthy();
        expect(p.author, `${p.id} author`).toBeTruthy();
        expect(p.yearPublished, `${p.id} yearPublished`).toBeLessThanOrEqual(1955);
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
});
