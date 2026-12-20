import {
  ARITHMETIC_DOMAINS,
  REASONING_DOMAINS,
  type Y6Domain,
} from "./types";

export const Y6_TRACKER_STORAGE_KEY = "learn_y6_maths_tracker_v1";

export interface DomainStats {
  attempts: number;
  correct: number;
  updatedAt: number;
}

export type Y6TrackerStore = Partial<Record<Y6Domain, DomainStats>>;

export type DomainStatus = "strong" | "developing" | "weak" | "unseen";

export function loadY6Tracker(): Y6TrackerStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(Y6_TRACKER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Y6TrackerStore;
  } catch {
    return {};
  }
}

export function saveY6Tracker(store: Y6TrackerStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(Y6_TRACKER_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota or private-mode errors cleanly.
  }
}

export function clearY6Tracker(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(Y6_TRACKER_STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}

export function recordY6DomainResult(
  store: Y6TrackerStore,
  domain: Y6Domain,
  correct: boolean,
  now: number = Date.now()
): Y6TrackerStore {
  const prev = store[domain];
  return {
    ...store,
    [domain]: {
      attempts: (prev?.attempts ?? 0) + 1,
      correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
      updatedAt: now,
    },
  };
}

export function getDomainAccuracy(stats?: DomainStats): number | null {
  if (!stats || stats.attempts === 0) return null;
  return Math.round((stats.correct / stats.attempts) * 100);
}

export function getDomainStatus(stats?: DomainStats): DomainStatus {
  const acc = getDomainAccuracy(stats);
  if (acc === null) return "unseen";
  if (acc >= 80) return "strong";
  if (acc >= 55) return "developing";
  return "weak";
}

export function getWeakDomains(store: Y6TrackerStore): Y6Domain[] {
  const all: Y6Domain[] = [...ARITHMETIC_DOMAINS, ...REASONING_DOMAINS];
  return all
    .filter((d) => {
      const status = getDomainStatus(store[d]);
      return status === "weak" || status === "developing";
    })
    .sort((a, b) => (getDomainAccuracy(store[a]) ?? 0) - (getDomainAccuracy(store[b]) ?? 0));
}

export function getTrackerTotalAttempts(store: Y6TrackerStore): number {
  return Object.values(store).reduce((sum, s) => sum + (s?.attempts ?? 0), 0);
}
