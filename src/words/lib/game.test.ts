import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_WORDS, WORDS_BY_YEAR, type YearLevel } from "../data";
import {
  OFFICIAL_SPELLING_TEST_COUNT,
  buildOfficialTestRound,
  computeLetterDiff,
  isSpellingCorrect,
  normalizeSpelling,
  recordAttempt,
  summarizeRound,
} from "./game";
import { getYearAudioUrls } from "./offlineAudio";
import { masteryStorageKey } from "./storage";
import { resolveVoiceAudioUrl, type VoiceId } from "../../shared/voice";

const YEARS: YearLevel[] = [2, 3, 4, 5, 6];
const VOICES: VoiceId[] = ["oliver", "maisie"];

describe("buildOfficialTestRound", () => {
  it("returns 20 unique words strictly belonging to that year", () => {
    for (const year of YEARS) {
      const round = buildOfficialTestRound(year, () => 0.42);
      expect(round).toHaveLength(OFFICIAL_SPELLING_TEST_COUNT);
      const ids = new Set(round.map((w) => w.id));
      expect(ids.size).toBe(OFFICIAL_SPELLING_TEST_COUNT);
      for (const word of round) {
        expect(word.year).toBe(year);
      }
    }
  });
});

describe("getYearAudioUrls", () => {
  it("returns exactly 100 MP3 URLs strictly scoped to each year and voice", () => {
    for (const voice of VOICES) {
      for (const year of YEARS) {
        const urls = getYearAudioUrls(year, voice);
        const yearWords = WORDS_BY_YEAR[year];
        expect(yearWords).toHaveLength(50);
        expect(urls).toHaveLength(100);
        const wordUrls = urls.filter((u) => u.startsWith(`/audio/${voice}/words/`) && u.endsWith(".mp3"));
        const sentUrls = urls.filter((u) => u.startsWith(`/audio/${voice}/sentences/`) && u.endsWith(".mp3"));
        expect(wordUrls).toHaveLength(50);
        expect(sentUrls).toHaveLength(50);
      }
    }
  });
});

describe("resolveVoiceAudioUrl", () => {
  it("prefixes un-prefixed and re-prefixes voice-prefixed audio paths", () => {
    expect(resolveVoiceAudioUrl("/audio/sats-2026/sats26-01-word.mp3", "oliver")).toBe(
      "/audio/oliver/sats-2026/sats26-01-word.mp3"
    );
    expect(resolveVoiceAudioUrl("/audio/phonics/quiz.mp3", "maisie")).toBe(
      "/audio/maisie/phonics/quiz.mp3"
    );
    expect(resolveVoiceAudioUrl("/audio/maisie/words/bicycle.mp3", "oliver")).toBe(
      "/audio/oliver/words/bicycle.mp3"
    );
  });
});

describe("storage isolation", () => {
  it("uses unique localStorage keys per year group", () => {
    const keys = new Set(YEARS.map((y) => masteryStorageKey(y)));
    expect(keys.size).toBe(5);
  });
});

describe("Year 2 CEW dataset & audio files", () => {
  it("has 250 unique IDs across Years 2-6 with zero word leaks in Year 2", () => {
    expect(ALL_WORDS).toHaveLength(250);
    expect(new Set(ALL_WORDS.map((w) => w.id)).size).toBe(250);
    for (const entry of WORDS_BY_YEAR[2]) {
      expect(entry.sentence).toContain("_____");
      const re = new RegExp(`\\b${entry.word}\\b`, "i");
      expect(re.test(entry.sentence)).toBe(false);
      expect(re.test(entry.clue)).toBe(false);
      expect(re.test(entry.alt)).toBe(false);
    }
  });

  it("includes all 200 non-empty Year 2 MP3 files across both voices", () => {
    const publicDir = path.resolve(process.cwd(), "public");
    const missing: string[] = [];
    for (const voice of VOICES) {
      for (const entry of WORDS_BY_YEAR[2]) {
        const slug = entry.id.toLowerCase();
        for (const rel of [
          `audio/${voice}/words/${slug}.mp3`,
          `audio/${voice}/sentences/${slug}.mp3`,
        ]) {
          const full = path.join(publicDir, rel);
          if (!fs.existsSync(full) || fs.statSync(full).size <= 500) {
            missing.push(rel);
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("spelling evaluation & mastery", () => {
  it("normalizes case, spaces, and smart apostrophes", () => {
    expect(normalizeSpelling("  Answer  ")).toBe("answer");
    expect(isSpellingCorrect("FEBRUARY", "February")).toBe(true);
    expect(isSpellingCorrect("don\u2019t", "don't")).toBe(true);
  });

  it("computes letter diff accurately", () => {
    const diff = computeLetterDiff("bicykl", "bicycle");
    expect(diff[0].status).toBe("match");
    expect(diff[4].status).toBe("wrong");
    expect(diff[6].status).toBe("missing");
  });

  it("records mastery only without hints and summarizes missed words", () => {
    const entry = WORDS_BY_YEAR[3][0];
    const hinted = recordAttempt({}, entry, true, 1, 100);
    expect(hinted[entry.id].mastered).toBe(false);
    expect(hinted[entry.id].missed).toBe(false);

    const missed = recordAttempt(hinted, entry, false, 0, 200);
    expect(missed[entry.id].missed).toBe(true);

    const clean = recordAttempt(missed, entry, true, 0, 300);
    expect(clean[entry.id].mastered).toBe(true);
    expect(clean[entry.id].missed).toBe(false);

    const summary = summarizeRound([
      { entry, typed: "wrong", correct: false, hintsUsed: 0, gaveUp: false },
    ]);
    expect(summary.score).toBe(0);
    expect(summary.missedEntries).toHaveLength(1);
    expect(summary.showConfetti).toBe(false);
  });
});
