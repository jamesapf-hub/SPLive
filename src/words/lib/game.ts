import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "../data";

export type RoundSize = 10 | 20 | 50;
export type PracticeMode = "standard" | "missed";
export type WordsSessionMode = "practice" | "test";

export const OFFICIAL_SPELLING_TEST_COUNT = 20;

export interface WordProgress {
  mastered: boolean;
  missed: boolean;
  attempts: number;
  lastSeen: number;
}

export type MasteryStore = Record<string, WordProgress>;

export interface WordAttempt {
  entry: WordEntry;
  typed: string;
  correct: boolean;
  hintsUsed: number;
  gaveUp: boolean;
}

export interface LetterDiffCell {
  index: number;
  expected: string;
  actual: string;
  status: "match" | "wrong" | "missing";
}

export interface RoundSummary {
  score: number;
  total: number;
  percentage: number;
  hintsUsed: number;
  missedEntries: WordEntry[];
  showConfetti: boolean;
  message: string;
}

export function normalizeSpelling(raw: string): string {
  return raw
    .trim()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function isSpellingCorrect(typed: string, target: string): boolean {
  return normalizeSpelling(typed) === normalizeSpelling(target);
}

export function shuffleArray<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function countMastered(year: YearLevel, mastery: MasteryStore): number {
  return WORDS_BY_YEAR[year].filter((w) => mastery[w.id]?.mastered).length;
}

export function getMissedWords(year: YearLevel, mastery: MasteryStore): WordEntry[] {
  return WORDS_BY_YEAR[year].filter((w) => mastery[w.id]?.missed);
}

export function buildRound(
  year: YearLevel,
  size: RoundSize,
  mode: PracticeMode,
  mastery: MasteryStore,
  rng: () => number = Math.random
): WordEntry[] {
  const pool = WORDS_BY_YEAR[year];

  if (mode === "missed") {
    const missed = pool.filter((w) => mastery[w.id]?.missed);
    if (missed.length > 0) {
      return shuffleArray(missed, rng);
    }
  }

  const count = Math.min(size, pool.length);
  const unmastered = shuffleArray(
    pool.filter((w) => !mastery[w.id]?.mastered),
    rng
  );
  const missedFirst = [
    ...shuffleArray(
      unmastered.filter((w) => mastery[w.id]?.missed),
      rng
    ),
    ...shuffleArray(
      unmastered.filter((w) => !mastery[w.id]?.missed),
      rng
    ),
  ];
  const mastered = shuffleArray(
    pool.filter((w) => mastery[w.id]?.mastered),
    rng
  );

  return shuffleArray([...missedFirst, ...mastered].slice(0, count), rng);
}

/**
 * Builds an official KS2 Paper 2-style 20-word test strictly from the chosen year.
 */
export function buildOfficialTestRound(
  year: YearLevel,
  rng: () => number = Math.random
): WordEntry[] {
  const pool = WORDS_BY_YEAR[year];
  return shuffleArray(pool, rng).slice(0, Math.min(OFFICIAL_SPELLING_TEST_COUNT, pool.length));
}

export function computeLetterDiff(typed: string, target: string): LetterDiffCell[] {
  const cleanTyped = normalizeSpelling(typed);
  const cells: LetterDiffCell[] = [];

  for (let i = 0; i < target.length; i += 1) {
    const expected = target[i];
    const actual = cleanTyped[i] ?? "";
    if (!actual) {
      cells.push({ index: i, expected, actual: "", status: "missing" });
    } else if (actual.toLowerCase() === expected.toLowerCase()) {
      cells.push({ index: i, expected, actual, status: "match" });
    } else {
      cells.push({ index: i, expected, actual, status: "wrong" });
    }
  }

  return cells;
}

export function pickNextHintIndex(word: string, revealed: number[]): number | null {
  const unrevealed: number[] = [];
  for (let i = 0; i < word.length; i += 1) {
    if (!revealed.includes(i)) {
      unrevealed.push(i);
    }
  }
  if (unrevealed.length === 0) return null;
  if (unrevealed.includes(0)) return 0;
  if (unrevealed.includes(word.length - 1)) return word.length - 1;
  return unrevealed[0];
}

export function recordAttempt(
  mastery: MasteryStore,
  entry: WordEntry,
  correct: boolean,
  hintsUsed: number,
  now: number = Date.now()
): MasteryStore {
  const prev = mastery[entry.id];
  const cleanCorrect = correct && hintsUsed === 0;
  return {
    ...mastery,
    [entry.id]: {
      mastered: cleanCorrect ? true : Boolean(prev?.mastered && correct),
      missed: !correct,
      attempts: (prev?.attempts ?? 0) + 1,
      lastSeen: now,
    },
  };
}

export function summarizeRound(attempts: WordAttempt[]): RoundSummary {
  const total = attempts.length;
  const score = attempts.filter((a) => a.correct).length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const hintsUsed = attempts.reduce((sum, a) => sum + a.hintsUsed, 0);
  const missedEntries = attempts.filter((a) => !a.correct).map((a) => a.entry);

  let message = "Keep practising — every try builds your spelling power!";
  if (percentage === 100) {
    message = "Brilliant! Every single word spot on!";
  } else if (percentage >= 80) {
    message = "Super spelling! Almost flawless!";
  } else if (percentage >= 60) {
    message = "Great effort! You're getting really strong!";
  } else if (percentage >= 40) {
    message = "Good going! Have another pop at the tricky ones.";
  }

  return {
    score,
    total,
    percentage,
    hintsUsed,
    missedEntries,
    showConfetti: percentage >= 80 && total > 0,
    message,
  };
}
