import { describe, expect, it } from "vitest";
import {
  MONTH_TO_SEASON,
  SEASONAL_STORAGE_KEY,
  SEASONAL_THEMES,
  buildLightsMarkup,
  detectSeasonForDate,
  getPreviewThemeFromSearch,
  getSeasonalThemeMeta,
  loadSeasonalPref,
  normalizeSeasonalPref,
  resolveSeasonalTheme,
  type SeasonalThemePref,
} from "./seasonalTheme";

describe("seasonalTheme (12-month calendar)", () => {
  it("maps every calendar month (Jan–Dec) to its inclusive UK primary theme", () => {
    const expected = [
      "stargazing",
      "lanterns",
      "spring",
      "meadow",
      "sunshine",
      "sports",
      "seaside",
      "explorer",
      "backtoschool",
      "halloween",
      "sparklers",
      "winter",
    ];
    expect(MONTH_TO_SEASON).toEqual(expected);
    for (let month = 0; month < 12; month += 1) {
      expect(detectSeasonForDate(new Date(2026, month, 15))).toBe(expected[month]);
    }
    expect(SEASONAL_THEMES).toHaveLength(12);
    expect(getSeasonalThemeMeta("winter")?.emoji).toBe("⛄");
    expect(getSeasonalThemeMeta("halloween")?.emoji).toBe("🎃");
    expect(getSeasonalThemeMeta("none")).toBeNull();
  });

  it("normalizes legacy 'christmas' preference to 'winter' and ignores invalid values", () => {
    expect(normalizeSeasonalPref("christmas")).toBe("winter");
    expect(normalizeSeasonalPref("  Christmas ")).toBe("winter");
    expect(normalizeSeasonalPref("auto")).toBe("auto");
    expect(normalizeSeasonalPref("none")).toBe("none");
    expect(normalizeSeasonalPref("not-a-theme")).toBeNull();
    expect(normalizeSeasonalPref("")).toBeNull();
  });

  it("respects explicit overrides over auto date detection", () => {
    const july = new Date(2026, 6, 18);
    const dec = new Date(2026, 11, 25);
    expect(resolveSeasonalTheme("auto", july, "")).toBe("seaside");
    expect(resolveSeasonalTheme("auto", dec, "")).toBe("winter");
    expect(resolveSeasonalTheme("winter", july, "")).toBe("winter");
    expect(resolveSeasonalTheme("halloween", july, "")).toBe("halloween");
    expect(resolveSeasonalTheme("sparklers", july, "")).toBe("sparklers");
    expect(resolveSeasonalTheme("christmas" as SeasonalThemePref, july, "")).toBe("winter");
    expect(resolveSeasonalTheme("none", dec, "")).toBe("none");
  });

  it("supports non-persisted ?theme=<id> URL preview overrides", () => {
    const july = new Date(2026, 6, 18);
    const dec = new Date(2026, 11, 25);
    expect(getPreviewThemeFromSearch("?theme=sparklers")).toBe("sparklers");
    expect(getPreviewThemeFromSearch("?theme=christmas")).toBe("winter");
    expect(getPreviewThemeFromSearch("?theme=bogus")).toBeNull();

    expect(resolveSeasonalTheme("auto", july, "?theme=sparklers")).toBe("sparklers");
    expect(resolveSeasonalTheme("none", dec, "?theme=meadow")).toBe("meadow");
    expect(resolveSeasonalTheme("auto", dec, "?theme=christmas")).toBe("winter");
    expect(resolveSeasonalTheme("auto", dec, "?theme=none")).toBe("none");
    expect(resolveSeasonalTheme("auto", dec, "?theme=bogus")).toBe("winter");
  });

  it("migrates legacy manual pins in localStorage to 'auto' while preserving 'none'", () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    };
    try {
      expect(loadSeasonalPref()).toBe("auto");

      for (const legacy of ["spring", "halloween", "christmas", "bogus"]) {
        store.set(SEASONAL_STORAGE_KEY, legacy);
        expect(loadSeasonalPref()).toBe("auto");
        expect(store.get(SEASONAL_STORAGE_KEY)).toBe("auto");
      }

      store.set(SEASONAL_STORAGE_KEY, "none");
      expect(loadSeasonalPref()).toBe("none");
      expect(store.get(SEASONAL_STORAGE_KEY)).toBe("none");
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = prevWindow;
      }
    }
  });

  it("generates connected catenary SVG garland markup for all 12 themes and empty string for 'none'", () => {
    expect(buildLightsMarkup("none")).toBe("");
    for (const meta of SEASONAL_THEMES) {
      const markup = buildLightsMarkup(meta.id);
      expect(markup).toContain('viewBox="0 0 2400 52"');
      expect(markup).toContain('class="seasonal-lights-svg"');
      expect(markup).toContain('<path d="M0,3 Q');
      expect(markup).toContain("</svg>");
    }
  });
});
