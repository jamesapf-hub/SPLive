import { describe, expect, it } from "vitest";
import { READING_PASSAGES } from "./passages";

const EXPECTED_WORDS: Record<string, string> = {
  "rp1-q1": "tarnished",
  "rp2-q2": "foraging",
  "rp3-q1": "cautiously",
  "rp4-q1": "perpetual",
  "rp6-q2": "legions",
};

describe("Quick-Fire Reading passages", () => {
  it("has 6 passages with 3 valid questions each and exact find_word token indices", () => {
    expect(READING_PASSAGES.length).toBe(6);
    for (const p of READING_PASSAGES) {
      expect(p.questions.length, p.id).toBe(3);
      const tokens = p.text.split(/\s+/);
      for (const q of p.questions) {
        if (q.kind === "choice") {
          expect(q.correctIndex, q.id).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex, q.id).toBeLessThan(q.options.length);
        }
        if (q.kind === "find_word") {
          const tok = tokens[q.correctTokenIndex]?.replace(/[.,!?]+$/g, "").toLowerCase();
          expect(tok, `${q.id} token at ${q.correctTokenIndex}`).toBe(EXPECTED_WORDS[q.id]);
        }
        if (q.kind === "true_false") {
          expect(q.statements.length, q.id).toBe(3);
        }
      }
    }
  });
});
