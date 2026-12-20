import { pairKey, type QuestionResult } from "./mtc";

export const HEATMAP_STORAGE_KEY = "learn_mtc_heatmap_v1";
export const HEATMAP_FAST_MS = 4000;

export type FactStatus = "fast" | "slow" | "missed";

export interface FactStats {
  status: FactStatus;
  attempts: number;
  correctCount: number;
  lastMs: number;
  updatedAt: number;
}

export type HeatmapStore = Record<string, FactStats>;

export interface TrickyPair {
  a: number;
  b: number;
  status: "missed" | "slow";
}

export interface HeatmapSummary {
  fast: number;
  slow: number;
  missed: number;
  totalSeen: number;
}

export function loadHeatmap(): HeatmapStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(HEATMAP_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as HeatmapStore;
  } catch {
    return {};
  }
}

export function saveHeatmap(store: HeatmapStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HEATMAP_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}

export function clearHeatmap(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HEATMAP_STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}

export function classifyFactResult(result: QuestionResult): FactStatus {
  if (!result.correct) return "missed";
  if (result.elapsedMs > HEATMAP_FAST_MS) return "slow";
  return "fast";
}

export function recordResultsToHeatmap(
  store: HeatmapStore,
  results: QuestionResult[],
  now: number = Date.now()
): HeatmapStore {
  if (results.length === 0) return store;
  const next: HeatmapStore = { ...store };

  for (const result of results) {
    const key = pairKey(result.question.left, result.question.right);
    const prev = next[key];
    next[key] = {
      status: classifyFactResult(result),
      attempts: (prev?.attempts ?? 0) + 1,
      correctCount: (prev?.correctCount ?? 0) + (result.correct ? 1 : 0),
      lastMs: result.elapsedMs,
      updatedAt: now,
    };
  }

  return next;
}

export function getFactStats(store: HeatmapStore, a: number, b: number): FactStats | undefined {
  return store[pairKey(a, b)];
}

export function getTableStatus(store: HeatmapStore, table: number): FactStatus | null {
  let hasSlow = false;
  let hasFast = false;

  for (let other = 1; other <= 12; other += 1) {
    const stats = getFactStats(store, table, other);
    if (!stats) continue;
    if (stats.status === "missed") return "missed";
    if (stats.status === "slow") hasSlow = true;
    if (stats.status === "fast") hasFast = true;
  }

  if (hasSlow) return "slow";
  if (hasFast) return "fast";
  return null;
}

export function getTrickyPairs(store: HeatmapStore): TrickyPair[] {
  const missed: TrickyPair[] = [];
  const slow: TrickyPair[] = [];

  for (let a = 1; a <= 12; a += 1) {
    for (let b = a; b <= 12; b += 1) {
      const stats = store[`${a}x${b}`];
      if (!stats) continue;
      if (stats.status === "missed") {
        missed.push({ a, b, status: "missed" });
      } else if (stats.status === "slow") {
        slow.push({ a, b, status: "slow" });
      }
    }
  }

  return [...missed, ...slow];
}

export function summarizeHeatmap(store: HeatmapStore): HeatmapSummary {
  let fast = 0;
  let slow = 0;
  let missed = 0;

  for (let a = 1; a <= 12; a += 1) {
    for (let b = a; b <= 12; b += 1) {
      const stats = store[`${a}x${b}`];
      if (!stats) continue;
      if (stats.status === "fast") fast += 1;
      else if (stats.status === "slow") slow += 1;
      else if (stats.status === "missed") missed += 1;
    }
  }

  return { fast, slow, missed, totalSeen: fast + slow + missed };
}
