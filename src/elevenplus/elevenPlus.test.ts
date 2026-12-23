import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { generateElevenPlusQuestions } from "./generator";
import { ELEVEN_PLUS_TOPICS } from "./types";

describe("elevenPlus generator", () => {
  it("generates valid NVR and VR questions for every topic", () => {
    for (const topic of ELEVEN_PLUS_TOPICS) {
      const qs = generateElevenPlusQuestions(topic.id, 10, createSeededRng(`ep-${topic.id}`));
      expect(qs.length).toBe(10);
      for (const q of qs) {
        const optionCount = q.choiceTiles ? q.choiceTiles.length : (q.choices?.length ?? 0);
        expect(optionCount).toBe(4);
        expect(q.answerIndex).toBeGreaterThanOrEqual(0);
        expect(q.answerIndex).toBeLessThan(optionCount);
        expect(q.explanation.length).toBeGreaterThan(5);
      }
    }
  });
});
