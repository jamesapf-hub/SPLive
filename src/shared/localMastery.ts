export const LOCAL_MASTERY_KEY = "learn_local_mastery_v1";

export interface LocalSkillStat {
  key: string;
  label: string;
  correct: number;
  total: number;
  updatedAt: number;
}

type MasteryStore = Record<string, Record<string, LocalSkillStat>>;

function readStore(): MasteryStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_MASTERY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as MasteryStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: MasteryStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_MASTERY_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

/**
 * Records an on-device mastery update (zero network calls, zero cookies).
 */
export function recordLocalMastery(
  year: number,
  skillKey: string,
  label: string,
  ok: boolean
): void {
  if (!skillKey) return;
  const store = readStore();
  const yKey = String(year);
  if (!store[yKey]) store[yKey] = {};
  const existing = store[yKey][skillKey] ?? {
    key: skillKey,
    label,
    correct: 0,
    total: 0,
    updatedAt: 0,
  };
  // Rolling cap so recent practice matters most
  const correct = existing.correct + (ok ? 1 : 0);
  const total = existing.total + 1;
  store[yKey][skillKey] = {
    key: skillKey,
    label,
    correct: total > 20 ? Math.round((correct / total) * 10) : correct,
    total: total > 20 ? 10 : total,
    updatedAt: Date.now(),
  };
  writeStore(store);
}

/**
 * Returns the weakest local skills (< 80% accuracy) for a year group, sorted lowest accuracy first.
 */
export function getWeakLocalSkills(year: number, limit = 3): LocalSkillStat[] {
  const store = readStore();
  const bucket = store[String(year)];
  if (!bucket) return [];
  return Object.values(bucket)
    .filter((s) => s.total >= 1 && s.correct / s.total < 0.8)
    .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
    .slice(0, limit);
}

export function getLocalMasterySummary(year: number): LocalSkillStat[] {
  const store = readStore();
  const bucket = store[String(year)];
  if (!bucket) return [];
  return Object.values(bucket).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function clearLocalMastery(year?: number): void {
  if (typeof window === "undefined") return;
  if (year === undefined) {
    try {
      window.localStorage.removeItem(LOCAL_MASTERY_KEY);
    } catch {
      // Ignore.
    }
    return;
  }
  const store = readStore();
  delete store[String(year)];
  writeStore(store);
}
