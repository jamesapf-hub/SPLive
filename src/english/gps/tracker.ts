import { ALL_GPS_DOMAINS, type GpsDomain } from "./types";

export const GPS_TRACKER_STORAGE_KEY = "learn_y6_gps_tracker_v1";

export interface GpsDomainStats {
  attempts: number;
  correct: number;
  updatedAt: number;
}

export type GpsTrackerStore = Partial<Record<GpsDomain, GpsDomainStats>>;

export type GpsDomainStatus = "strong" | "developing" | "weak" | "unseen";

export function loadGpsTracker(): GpsTrackerStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GPS_TRACKER_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as GpsTrackerStore;
  } catch {
    return {};
  }
}

export function saveGpsTracker(store: GpsTrackerStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GPS_TRACKER_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage errors cleanly.
  }
}

export function clearGpsTracker(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GPS_TRACKER_STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
}

export function recordGpsDomainResult(
  store: GpsTrackerStore,
  domain: GpsDomain,
  correct: boolean,
  now: number = Date.now()
): GpsTrackerStore {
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

export function getGpsDomainAccuracy(stats?: GpsDomainStats): number | null {
  if (!stats || stats.attempts === 0) return null;
  return Math.round((stats.correct / stats.attempts) * 100);
}

export function getGpsDomainStatus(stats?: GpsDomainStats): GpsDomainStatus {
  const acc = getGpsDomainAccuracy(stats);
  if (acc === null) return "unseen";
  if (acc >= 80) return "strong";
  if (acc >= 55) return "developing";
  return "weak";
}

export function getWeakGpsDomains(store: GpsTrackerStore): GpsDomain[] {
  return ALL_GPS_DOMAINS.filter((d) => {
    const status = getGpsDomainStatus(store[d]);
    return status === "weak" || status === "developing";
  }).sort((a, b) => (getGpsDomainAccuracy(store[a]) ?? 0) - (getGpsDomainAccuracy(store[b]) ?? 0));
}

export function getGpsTrackerTotalAttempts(store: GpsTrackerStore): number {
  return Object.values(store).reduce((sum, s) => sum + (s?.attempts ?? 0), 0);
}
