import { describe, expect, it } from "vitest";
import {
  ABC_ROWS,
  QWERTY_ROWS,
  VOWELS,
  applySpellingBackspace,
  applySpellingChar,
  extractExtraSpellingKeys,
} from "./SpellingKeyboard";

describe("SpellingKeyboard helpers", () => {
  it("contains every letter a-z exactly once across the 3 QWERTY rows", () => {
    const flat = QWERTY_ROWS.flat();
    expect(flat).toHaveLength(26);
    expect(new Set(flat).size).toBe(26);
    for (let code = 97; code <= 122; code += 1) {
      expect(flat).toContain(String.fromCharCode(code));
    }
  });

  it("extracts optional punctuation/space keys only when present in the word", () => {
    expect(extractExtraSpellingKeys("separate")).toEqual([]);
    expect(extractExtraSpellingKeys("don't")).toEqual(["'"]);
    expect(extractExtraSpellingKeys("well-known")).toEqual(["-"]);
    expect(extractExtraSpellingKeys("ice cream")).toEqual([" "]);
    expect(extractExtraSpellingKeys("don't-stop now")).toEqual(["'", "-", " "]);
  });

  it("lowercases letters, enforces allowedExtras, and clamps maxLength", () => {
    expect(applySpellingChar("ab", "C", 10)).toBe("abc");
    expect(applySpellingChar("abc", "'", 10)).toBe("abc");
    expect(applySpellingChar("abc", "'", 10, ["'"])).toBe("abc'");
    expect(applySpellingChar("abc", "-", 10, ["-"])).toBe("abc-");
    expect(applySpellingChar("abc", " ", 10, [" "])).toBe("abc ");
    expect(applySpellingChar("abc", "1", 10, ["'", "-", " "])).toBe("abc");
    expect(applySpellingChar("abcd", "e", 4)).toBe("abcd");
  });

  it("contains every letter a-z exactly once across ABC rows and highlights standard vowels", () => {
    const flat = ABC_ROWS.flat();
    expect(flat).toHaveLength(26);
    expect(new Set(flat).size).toBe(26);
    for (let code = 97; code <= 122; code += 1) {
      expect(flat).toContain(String.fromCharCode(code));
    }
    expect(Array.from(VOWELS).sort()).toEqual(["a", "e", "i", "o", "u"]);
  });

  it("deletes one character cleanly on backspace", () => {
    expect(applySpellingBackspace("cat")).toBe("ca");
    expect(applySpellingBackspace("a")).toBe("");
    expect(applySpellingBackspace("")).toBe("");
  });
});
