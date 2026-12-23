import { describe, expect, it } from "vitest";
import { BLAST_YEARS, buildAdaptiveBlast, buildDailyBlast, buildDailyChallenge, createSeededRng, formatShortDate } from "./blastBuilder";

describe("5-Min Blast Reception & Years 1–6 builder", () => {
  it("builds exactly 10 valid age-appropriate questions for Reception and every year 1–6", () => {
    expect(BLAST_YEARS).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const year of BLAST_YEARS) {
      const items = buildDailyBlast(year);
      expect(items.length, `Year ${year}`).toBe(10);
      for (const item of items) {
        if (item.kind === "times_table") {
          expect(item.answer).toBe(item.left * item.right);
        } else if (item.kind === "spelling") {
          expect(item.entry.word.length).toBeGreaterThan(0);
          expect(item.entry.sentence).toContain("_____");
        } else if (item.kind === "phonics") {
          expect(item.word.word.length).toBeGreaterThan(0);
        } else if (item.kind === "quick_maths") {
          expect(item.q.answer.length).toBeGreaterThan(0);
        } else if (item.kind === "y6_maths") {
          expect(item.q.acceptedAnswers.length).toBeGreaterThan(0);
        } else if (item.kind === "y6_gps") {
          expect(item.q.prompt.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("builds the exact same 10 items for the same date and differs across days", () => {
    for (const year of BLAST_YEARS) {
      const first = buildDailyChallenge(year, "2026-12-20");
      const second = buildDailyChallenge(year, "2026-12-20");
      const nextDay = buildDailyChallenge(year, "2026-12-21");

      expect(first.length, `Year ${year}`).toBe(10);
      expect(second, `Year ${year} deterministic`).toEqual(first);
      expect(nextDay, `Year ${year} changes next day`).not.toEqual(first);
    }
  });

  it("balances Year 2 5-Min Blast with 5 maths items and 5 Year 2 spellings", () => {
    const items = buildDailyBlast(2);
    expect(items).toHaveLength(10);
    const mathsCount = items.filter(
      (item) => item.kind === "quick_maths" || item.kind === "times_table"
    ).length;
    const spellingCount = items.filter((item) => item.kind === "spelling" && item.year === 2).length;
    expect(mathsCount).toBe(5);
    expect(spellingCount).toBe(5);
  });

  it("formats YYYY-MM-DD date keys as compact British dates", () => {
    expect(formatShortDate("2026-12-20")).toBe("20 Dec");
    expect(formatShortDate("2026-01-05")).toBe("5 Jan");
  });

  it("builds a 10-question adaptive blast targeting weak local skills", () => {
    const items = buildAdaptiveBlast(4, ["table_7", "time"], createSeededRng("adapt-4"));
    expect(items).toHaveLength(10);
    expect(items.some((it) => it.kind === "times_table" && it.left === 7)).toBe(true);
    expect(items.some((it) => it.kind === "quick_maths" && it.q.topic === "time")).toBe(true);
  });
});
