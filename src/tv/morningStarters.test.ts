import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import { buildClassRoundQuestions } from "./groupQuiz";
import { MORNING_STARTER_PRESETS, resolveStarterYear } from "./morningStarters";

describe("morningStarters", () => {
  it("resolves supported years and builds valid questions for every preset", () => {
    for (const preset of MORNING_STARTER_PRESETS) {
      const y = resolveStarterYear(preset, 4);
      expect(preset.supportedYears).toContain(y);
      const qs = buildClassRoundQuestions(y, preset.topic, 5, createSeededRng(`ms-${preset.id}`));
      expect(qs.length).toBe(5);
      for (const q of qs) {
        expect(q.payload.prompt.length).toBeGreaterThan(2);
      }
    }
  });
});
