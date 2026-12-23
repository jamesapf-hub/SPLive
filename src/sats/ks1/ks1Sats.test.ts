import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import {
  KS1_SAT_PAPERS,
  generateKs1Gps,
  generateKs1MathsP1,
  generateKs1MathsP2,
  generateKs1Reading,
} from "./ks1SatsGenerator";

describe("ks1SatsGenerator (100% original SATs-format mocks)", () => {
  it("exposes 4 paper modes", () => {
    expect(KS1_SAT_PAPERS.map((p) => p.id)).toEqual(["maths_p1", "maths_p2", "gps", "reading"]);
  });

  it("generates 15 valid Maths Paper 1 arithmetic questions", () => {
    const qs = generateKs1MathsP1(createSeededRng("ks1-p1"));
    expect(qs.length).toBe(15);
    for (const q of qs) {
      expect(Number.isFinite(Number(q.answer))).toBe(true);
    }
  });

  it("generates 15 valid Maths Paper 2 reasoning questions", () => {
    const qs = generateKs1MathsP2(createSeededRng("ks1-p2"));
    expect(qs.length).toBe(15);
    for (const q of qs) {
      expect(q.prompt.length).toBeGreaterThan(4);
    }
  });

  it("generates 15 valid GPS questions and 2 Year 2 reading passages", () => {
    const gps = generateKs1Gps(createSeededRng("ks1-gps"));
    expect(gps.length).toBe(15);
    for (const q of gps) {
      expect(q.choices).toContain(q.answer);
    }
    const passages = generateKs1Reading(createSeededRng("ks1-read"));
    expect(passages.length).toBe(2);
    expect(passages[0].id).not.toBe(passages[1].id);
  });
});
