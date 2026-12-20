import { describe, expect, it } from "vitest";
import { PHONICS_2024, PHONICS_2025 } from "./data";

describe("Year 1 Phonics Screening Check banks", () => {
  it("2025 and 2024 each have 40 words: 20 alien + 20 real, with audio on real words only", () => {
    for (const [label, list] of [
      ["PHONICS_2025", PHONICS_2025],
      ["PHONICS_2024", PHONICS_2024],
    ] as const) {
      expect(list.length, label).toBe(40);
      const aliens = list.filter((w) => w.isAlien);
      const reals = list.filter((w) => !w.isAlien);
      expect(aliens.length, `${label} alien`).toBe(20);
      expect(reals.length, `${label} real`).toBe(20);
      for (const a of aliens) {
        expect(a.audioUrl, `${label} ${a.word}`).toBeUndefined();
      }
      for (const r of reals) {
        expect(r.audioUrl, `${label} ${r.word}`).toBe(`/audio/phonics/${r.word}.mp3`);
      }
    }
  });
});
