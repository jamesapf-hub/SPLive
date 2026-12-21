export const READING_PROGRESS_KEY = "learn_y6_reading_v1";

export interface ReadingScoreRecord {
  best: number;
  total: number;
}

export type ReadingProgressStore = Record<string, ReadingScoreRecord>;

export function loadReadingProgress(): ReadingProgressStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(READING_PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as ReadingProgressStore;
  } catch {
    return {};
  }
}

export function recordReadingScore(
  passageId: string,
  score: number,
  total: number
): ReadingProgressStore {
  const store = loadReadingProgress();
  const prev = store[passageId];
  const next: ReadingProgressStore = {
    ...store,
    [passageId]: {
      best: prev ? Math.max(prev.best, score) : score,
      total,
    },
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(READING_PROGRESS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode errors cleanly.
    }
  }
  return next;
}
