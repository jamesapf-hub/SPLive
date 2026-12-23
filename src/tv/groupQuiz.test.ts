import { describe, expect, it } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import {
  FAMILY_AVATARS,
  MAX_FAMILY_PLAYERS,
  buildClassRoundQuestions,
  buildFamilyTurnQueue,
  checkGroupAnswer,
  getTopicsForYear,
  type FamilyPlayerConfig,
} from "./groupQuiz";
import { TV_MAX_PAYLOAD_BYTES } from "./protocol";

describe("TV Mode group quiz engine", () => {
  it("supports up to 8 mixed-year players in fair round-robin turns", () => {
    const rng = createSeededRng("family-test-seed");
    const players: FamilyPlayerConfig[] = Array.from({ length: MAX_FAMILY_PLAYERS }, (_, i) => ({
      id: `p-${i}`,
      emoji: FAMILY_AVATARS[i].emoji,
      name: FAMILY_AVATARS[i].name,
      year: (i % 7) as FamilyPlayerConfig["year"],
    }));

    const turns = buildFamilyTurnQueue(players, 3, rng);
    expect(turns).toHaveLength(MAX_FAMILY_PLAYERS * 3);

    for (let i = 0; i < turns.length; i += 1) {
      const turn = turns[i];
      expect(turn.playerIndex).toBe(i % MAX_FAMILY_PLAYERS);
      expect(turn.roundNumber).toBe(Math.floor(i / MAX_FAMILY_PLAYERS) + 1);
      expect(turn.item.payload.prompt.length).toBeGreaterThan(0);
      expect(turn.item.payload.expectedAnswer.length).toBeGreaterThan(0);
      expect(JSON.stringify(turn.item.payload).length).toBeLessThan(TV_MAX_PAYLOAD_BYTES);
    }
  });

  it("generates classroom quick-round questions across all supported topics", () => {
    const rng = createSeededRng("class-round-seed");
    expect(getTopicsForYear(0).map((t) => t.id)).toEqual(["blast", "quick_maths", "phonics"]);
    expect(getTopicsForYear(6).map((t) => t.id)).toEqual(["blast", "times_tables", "spag", "friday_dictation", "gps"]);

    const cases: Array<[FamilyPlayerConfig["year"], "blast" | "times_tables" | "quick_maths" | "phonics" | "gps"]> = [
      [0, "phonics"],
      [3, "quick_maths"],
      [4, "times_tables"],
      [5, "blast"],
      [6, "gps"],
    ];

    for (const [year, topic] of cases) {
      const qs = buildClassRoundQuestions(year, topic, 5, rng);
      expect(qs).toHaveLength(5);
      for (const q of qs) {
        expect(q.payload.prompt.length).toBeGreaterThan(0);
        expect(q.payload.expectedAnswer.length).toBeGreaterThan(0);
        expect(JSON.stringify(q.payload).length).toBeLessThan(TV_MAX_PAYLOAD_BYTES);
      }
    }
  });

  it("checks numeric, spelling, and phonics answers cleanly", () => {
    const rng = createSeededRng("check-answer-seed");
    const [tt] = buildClassRoundQuestions(4, "times_tables", 1, rng);
    expect(checkGroupAnswer(tt, tt.payload.expectedAnswer).correct).toBe(true);
    expect(checkGroupAnswer(tt, "99999").correct).toBe(false);

    const [ph] = buildClassRoundQuestions(0, "phonics", 1, rng);
    expect(checkGroupAnswer(ph, "ok").correct).toBe(true);
    expect(checkGroupAnswer(ph, "tricky").correct).toBe(false);
  });
});
