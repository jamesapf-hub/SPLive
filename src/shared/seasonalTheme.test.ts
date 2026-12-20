import { describe, expect, it } from "vitest";
import { detectSeasonForDate, resolveSeasonalTheme } from "./seasonalTheme";

describe("seasonalTheme", () => {
  it("detects Christmas in December, Halloween in October, Spring in March–May, and none otherwise", () => {
    expect(detectSeasonForDate(new Date(2026, 11, 20))).toBe("christmas");
    expect(detectSeasonForDate(new Date(2026, 9, 31))).toBe("halloween");
    expect(detectSeasonForDate(new Date(2026, 2, 1))).toBe("spring");
    expect(detectSeasonForDate(new Date(2026, 3, 15))).toBe("spring");
    expect(detectSeasonForDate(new Date(2026, 4, 30))).toBe("spring");
    expect(detectSeasonForDate(new Date(2026, 0, 10))).toBe("none");
    expect(detectSeasonForDate(new Date(2026, 6, 18))).toBe("none");
  });

  it("respects explicit overrides over auto date detection", () => {
    const july = new Date(2026, 6, 18);
    expect(resolveSeasonalTheme("auto", july)).toBe("none");
    expect(resolveSeasonalTheme("christmas", july)).toBe("christmas");
    expect(resolveSeasonalTheme("halloween", july)).toBe("halloween");
    expect(resolveSeasonalTheme("spring", july)).toBe("spring");
    expect(resolveSeasonalTheme("none", new Date(2026, 11, 25))).toBe("none");
  });
});
