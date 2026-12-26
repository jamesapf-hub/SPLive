import { describe, expect, it } from "vitest";
import { classifySpellingPattern } from "./spellingPatterns";

describe("classifySpellingPattern", () => {
  it("detects ie/ei swaps", () => {
    expect(classifySpellingPattern("believe", "beleive")).toBe("ie_ei_swap");
    expect(classifySpellingPattern("receive", "recieve")).toBe("ie_ei_swap");
  });

  it("detects double letter omissions and over-doubling", () => {
    expect(classifySpellingPattern("accommodate", "acommodate")).toBe("double_letter");
    expect(classifySpellingPattern("necessary", "neccessary")).toBe("double_letter");
  });

  it("detects silent letters, suffixes, vowels, transpositions, and omissions", () => {
    expect(classifySpellingPattern("knight", "night")).toBe("silent_letter");
    expect(classifySpellingPattern("station", "stashion")).toBe("suffix_ending");
    expect(classifySpellingPattern("separate", "seperate")).toBe("vowel_swap");
    expect(classifySpellingPattern("form", "from")).toBe("transposition");
    expect(classifySpellingPattern("elephant", "elefant")).toBe("phonetic_confusion");
    expect(classifySpellingPattern("friend", "frend")).toBe("omitted_letter");
  });
});
