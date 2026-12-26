import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEATURE_FLAGS,
  mergeFeatureFlags,
  normalizeFeatureFlags,
  parseFeatureFlagsJson,
} from "./featureFlags";

describe("featureFlags", () => {
  it("defaults all 8 pilot flags to true", () => {
    expect(normalizeFeatureFlags(undefined)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(Object.keys(DEFAULT_FEATURE_FLAGS)).toHaveLength(8);
    expect(Object.values(DEFAULT_FEATURE_FLAGS).every(Boolean)).toBe(true);
  });

  it("ignores unknown keys and non-boolean values", () => {
    const parsed = normalizeFeatureFlags({
      farm: false,
      satsMocks: "no",
      unknownFlag: false,
    });
    expect(parsed.farm).toBe(false);
    expect(parsed.satsMocks).toBe(true);
    expect("unknownFlag" in parsed).toBe(false);
  });

  it("merges partial updates safely and parses invalid JSON gracefully", () => {
    const merged = mergeFeatureFlags(
      { ...DEFAULT_FEATURE_FLAGS, farm: false },
      { elevenPlus: false }
    );
    expect(merged.farm).toBe(false);
    expect(merged.elevenPlus).toBe(false);
    expect(merged.scratchpad).toBe(true);

    expect(parseFeatureFlagsJson("{bad-json")).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlagsJson(JSON.stringify({ parentSlips: false })).parentSlips).toBe(false);
  });
});
