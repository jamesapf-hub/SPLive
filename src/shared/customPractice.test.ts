import { describe, expect, it } from "vitest";
import {
  buildCustomPracticeUrl,
  parseCustomPracticeFromSearch,
} from "./customPractice";

describe("customPractice link builder", () => {
  it("builds and parses a times-tables custom URL with selected tables and untimed flag", () => {
    const url = buildCustomPracticeUrl(
      { year: 4, subject: "tables", count: 15, tables: [8, 6, 7, 6, 99, 1], untimed: true },
      "https://learn.splive.uk"
    );
    expect(url).toBe(
      "https://learn.splive.uk/maths/times-tables/?custom=v1&n=15&tables=6%2C7%2C8&untimed=1"
    );
    const parsed = parseCustomPracticeFromSearch(new URL(url).search);
    expect(parsed.isCustom).toBe(true);
    expect(parsed.count).toBe(15);
    expect(parsed.tables).toEqual([6, 7, 8]);
    expect(parsed.untimed).toBe(true);
    expect(parsed.summary).toContain("6×, 7×, 8×");
  });

  it("clamps words links to Year 2+ and strips unsafe topics", () => {
    const wordsUrl = buildCustomPracticeUrl(
      { year: 0, subject: "words", count: 20 },
      "https://learn.splive.uk"
    );
    expect(wordsUrl).toBe("https://learn.splive.uk/words/year-2/?custom=v1&n=20");

    const mathsUrl = buildCustomPracticeUrl(
      { year: 3, subject: "maths", count: 10, topic: "<script>alert(1)</script>" },
      "https://learn.splive.uk"
    );
    expect(mathsUrl).toBe("https://learn.splive.uk/maths/year-3/?custom=v1&n=10");
  });

  it("returns isCustom false when custom=v1 is absent", () => {
    expect(parseCustomPracticeFromSearch("?tables=6,7")).toEqual({ isCustom: false });
  });
});
