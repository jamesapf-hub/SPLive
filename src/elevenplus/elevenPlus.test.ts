import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { generateElevenPlusQuestions } from "./generator";
import { ELEVEN_PLUS_TOPICS } from "./types";
import {
  VR_ANALOGIES,
  VR_ANTONYMS,
  VR_CODE_WORDS,
  VR_HIDDEN_WORDS,
  VR_SYNONYMS,
} from "./vrBank";

describe("elevenPlus generator", () => {
  it("generates valid NVR and VR questions for every topic with no duplicate VR words in a round", () => {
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
      if (topic.id === "vr_words") {
        expect(new Set(qs.map((q) => q.prompt + (q.clue ?? ""))).size).toBe(10);
      }
    }
  });

  it("has expanded, verified VR banks with valid hidden 2-word spans", () => {
    expect(VR_CODE_WORDS.length).toBeGreaterThanOrEqual(35);
    expect(VR_SYNONYMS.length).toBeGreaterThanOrEqual(32);
    expect(VR_ANTONYMS.length).toBeGreaterThanOrEqual(28);
    expect(VR_HIDDEN_WORDS.length).toBeGreaterThanOrEqual(24);
    expect(VR_ANALOGIES.length).toBeGreaterThanOrEqual(24);

    for (const [w, ans, dist] of [...VR_SYNONYMS, ...VR_ANTONYMS]) {
      expect(w.length).toBeGreaterThan(0);
      expect(new Set([ans, ...dist]).size).toBe(4);
    }

    for (const item of VR_HIDDEN_WORDS) {
      expect(new Set([item.answer, ...item.distractors]).size).toBe(4);
      const m = item.sentence.match(/\*\*([^*]+)\*\*/);
      expect(m, item.sentence).not.toBeNull();
      const inner = m![1];
      const parts = inner.split(/\s+/);
      expect(parts.length, item.sentence).toBe(2);
      expect(parts[0].length, item.sentence).toBeGreaterThan(0);
      expect(parts[1].length, item.sentence).toBeGreaterThan(0);
      expect(inner.replace(/\s+/g, "").toUpperCase(), item.sentence).toBe(item.answer.toUpperCase());
    }

    for (const item of VR_ANALOGIES) {
      expect(new Set([item.answer, ...item.distractors]).size).toBe(4);
      expect(item.exp.length).toBeGreaterThan(8);
    }
  });
});
