import { describe, expect, it } from "vitest";
import {
  HANDLE_ADJECTIVES,
  HANDLE_NOUNS,
  PICTURE_PIN_ICONS,
  generateUniqueHandles,
  normalizePicturePin,
  normalizePupilHandle,
} from "./handleGenerator";

describe("handleGenerator", () => {
  it("exposes exactly 40 unique adjectives and 80 unique nouns (3,200 pairs)", () => {
    expect(HANDLE_ADJECTIVES).toHaveLength(40);
    expect(new Set(HANDLE_ADJECTIVES).size).toBe(40);
    expect(HANDLE_NOUNS).toHaveLength(80);
    expect(new Set(HANDLE_NOUNS).size).toBe(80);
    expect(HANDLE_ADJECTIVES.length * HANDLE_NOUNS.length).toBe(3200);
    expect(PICTURE_PIN_ICONS).toHaveLength(12);
  });

  it("normalises forgiving kid-typed handles", () => {
    expect(normalizePupilHandle("Blue Otter")).toBe("blue-otter");
    expect(normalizePupilHandle("  BLUE_OTTER  ")).toBe("blue-otter");
    expect(normalizePupilHandle("BlueOtter")).toBe("blue-otter");
    expect(normalizePupilHandle("blue--otter")).toBe("blue-otter");
    expect(normalizePupilHandle("SunnyRocket42")).toBe("sunny-rocket-42");
  });

  it("generates unique handles excluding existing handles", () => {
    const existing = ["blue-otter", "gold-robin", "mint-fox"];
    const generated = generateUniqueHandles(50, existing);
    expect(generated).toHaveLength(50);
    expect(new Set(generated).size).toBe(50);
    for (const handle of generated) {
      expect(existing).not.toContain(handle);
      expect(handle).toMatch(/^[a-z]+-[a-z]+(-\d{2})?$/);
    }
  });

  it("validates 3- or 4-icon Picture PINs", () => {
    expect(normalizePicturePin(["dog", "rocket", "star"])).toBe("dog-rocket-star");
    expect(normalizePicturePin(["CAT", " sun ", "fish", "book"])).toBe("cat-sun-fish-book");
    expect(normalizePicturePin(["dog", "cat"])).toBeNull();
    expect(normalizePicturePin(["dog", "cat", "star", "sun", "car"])).toBeNull();
    expect(normalizePicturePin(["dog", "unknown", "star"])).toBeNull();
  });
});
