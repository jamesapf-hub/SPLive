import { describe, expect, it } from "vitest";
import { createSeededRng } from "../../daily/blastBuilder";
import { hasNumberSenseVisual } from "./NumberSenseSvg";
import { makeNumberSenseQuestion } from "./numberSenseGenerator";

describe("numberSenseGenerator", () => {
  it("generates valid visual number sense questions for Reception, Year 1 and Year 2", () => {
    for (const year of [0, 1, 2] as const) {
      const rng = createSeededRng(`ns-test-y${year}`);
      for (let i = 0; i < 40; i += 1) {
        const q = makeNumberSenseQuestion(`ns-${year}-${i}`, year, rng);
        expect(q.topic).toBe("number_sense");
        expect(q.inputType).toBe("number");
        expect(Number.isFinite(Number(q.answer))).toBe(true);
        expect(Number(q.answer)).toBeGreaterThanOrEqual(0);
        expect(hasNumberSenseVisual(q)).toBe(true);
        expect(q.explanation.length).toBeGreaterThan(5);
      }
    }
  });

  it("is deterministic for the same seed", () => {
    const a = makeNumberSenseQuestion("id-1", 1, createSeededRng("same-seed"));
    const b = makeNumberSenseQuestion("id-1", 1, createSeededRng("same-seed"));
    expect(a).toEqual(b);
  });
});
