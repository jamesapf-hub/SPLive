import { describe, expect, it } from "vitest";
import {
  FRIDAY_MAX_WORDS,
  buildFridayWordEntries,
  decodeFridayListHash,
  encodeFridayListHash,
  formatFridayWordsInput,
  isSameFridayList,
  parseFridayWordsInput,
  type FridaySpellingList,
} from "./fridaySpellings";

describe("Friday Spellings utilities", () => {
  it("parses newlines, commas, bullets, numbering, and optional sentences", () => {
    const pasted = [
      "1. friend",
      "2) school | We walk to school together.",
      "- because",
      "• FRIEND",
      "knife",
    ].join("\n");

    const parsed = parseFridayWordsInput(pasted);
    expect(parsed).toEqual([
      { word: "friend" },
      { word: "school", sentence: "We walk to school together." },
      { word: "because" },
      { word: "knife" },
    ]);

    expect(parseFridayWordsInput("cat, dog, rabbit, cat")).toEqual([
      { word: "cat" },
      { word: "dog" },
      { word: "rabbit" },
    ]);

    expect(formatFridayWordsInput(parsed)).toBe(
      "friend\nschool | We walk to school together.\nbecause\nknife"
    );
  });

  it("caps custom lists at FRIDAY_MAX_WORDS", () => {
    const many = Array.from({ length: 40 }, (_, i) => `word${i}`).join("\n");
    const parsed = parseFridayWordsInput(many);
    expect(parsed.length).toBeLessThanOrEqual(FRIDAY_MAX_WORDS);
  });

  it("round-trips shareable #friday= URL hashes and rejects invalid ones", () => {
    const list: FridaySpellingList = {
      title: "Week 6 – silent letters",
      items: [
        { word: "knight" },
        { word: "write", sentence: "Please write neatly." },
      ],
      updatedAt: 123,
    };

    const hash = encodeFridayListHash(list);
    expect(hash.startsWith("#friday=")).toBe(true);

    const decoded = decodeFridayListHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.title).toBe("Week 6 – silent letters");
    expect(decoded!.items).toEqual(list.items);

    expect(decodeFridayListHash("")).toBeNull();
    expect(decodeFridayListHash("#other=abc")).toBeNull();
    expect(decodeFridayListHash("#friday=not-valid-base64!!!")).toBeNull();
  });

  it("matches bank words for studio audio and blanks custom sentences", () => {
    const list: FridaySpellingList = {
      title: "Test",
      items: [
        { word: "accommodate" },
        { word: "pyramid", sentence: "The ancient pyramid stood in the desert." },
        { word: "quartz" },
      ],
      updatedAt: 1,
    };

    const { entries, bankMatchById } = buildFridayWordEntries(list, 5);
    expect(entries).toHaveLength(3);
    expect(bankMatchById[entries[0].id]?.word.toLowerCase()).toBe("accommodate");
    expect(entries[1].sentence).toBe("The ancient _____ stood in the desert.");
    expect(bankMatchById[entries[1].id]).toBeUndefined();
    expect(entries[2].sentence).toBe("Listen carefully and spell _____.");
  });

  it("detects identical vs different Friday lists ignoring case and timestamp", () => {
    const base: FridaySpellingList = {
      title: "Week 6",
      items: [
        { word: "Friend" },
        { word: "school", sentence: "Walk to school." },
      ],
      updatedAt: 1,
    };
    const same: FridaySpellingList = {
      title: " week 6 ",
      items: [
        { word: "friend" },
        { word: "School", sentence: "walk to school." },
      ],
      updatedAt: 999,
    };
    const diffWord: FridaySpellingList = { ...base, items: [{ word: "because" }, base.items[1]] };
    const diffTitle: FridaySpellingList = { ...base, title: "Week 7" };
    const diffSentence: FridaySpellingList = {
      ...base,
      items: [base.items[0], { word: "school", sentence: "New sentence." }],
    };

    expect(isSameFridayList(base, same)).toBe(true);
    expect(isSameFridayList(base, diffWord)).toBe(false);
    expect(isSameFridayList(base, diffTitle)).toBe(false);
    expect(isSameFridayList(base, diffSentence)).toBe(false);
  });
});
