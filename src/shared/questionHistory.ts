export const QUESTION_HISTORY_KEY = "learn_q_history_v1";
const MAX_SEEN_PER_BUCKET = 200;

interface HistoryBucket {
  seen: Record<string, number>;
  missed: Record<string, number>;
}

type HistoryStore = Record<string, HistoryBucket>;

function readStore(): HistoryStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(QUESTION_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as HistoryStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: HistoryStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUESTION_HISTORY_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Records an on-device question outcome for unseen-first & spaced review.
 * Zero cookies, zero network calls, zero personal data.
 */
export function recordQuestionOutcome(bucket: string, id: string, ok: boolean): void {
  if (!bucket || !id || typeof window === "undefined") return;
  const store = readStore();
  const existing = store[bucket] ?? { seen: {}, missed: {} };
  const seen = { ...(existing.seen ?? {}) };
  const missed = { ...(existing.missed ?? {}) };
  const now = Date.now();

  seen[id] = now;
  if (ok) {
    delete missed[id];
  } else {
    missed[id] = now;
  }

  // Cap seen history to the 200 most recent entries per bucket.
  const seenEntries = Object.entries(seen);
  if (seenEntries.length > MAX_SEEN_PER_BUCKET) {
    seenEntries.sort((a, b) => b[1] - a[1]);
    const trimmed: Record<string, number> = {};
    for (const [k, v] of seenEntries.slice(0, MAX_SEEN_PER_BUCKET)) {
      trimmed[k] = v;
    }
    store[bucket] = { seen: trimmed, missed };
  } else {
    store[bucket] = { seen, missed };
  }
  writeStore(store);
}

/**
 * Picks up to `count` unique items from `pool`, prioritising:
 * 1. Up to `min(2, floor(target / 3))` previously missed items for spaced review
 * 2. Unseen items (shuffled)
 * 3. Oldest-seen items (shuffled ties)
 * Shuffles the final batch so review items mix naturally through the round.
 */
export function pickSmartQuestions<T>(
  pool: readonly T[],
  count: number,
  getId: (item: T) => string,
  bucket: string | null | undefined,
  rng: () => number
): T[] {
  const target = Math.min(count, pool.length);
  if (target <= 0) return [];
  if (!bucket || typeof window === "undefined") {
    return shuffle(pool, rng).slice(0, target);
  }

  const store = readStore();
  const entry = store[bucket];
  const seen = entry?.seen ?? {};
  const missed = entry?.missed ?? {};

  const missedPool: T[] = [];
  const unseenPool: T[] = [];
  const seenPool: Array<{ item: T; seenAt: number; tie: number }> = [];

  for (const item of pool) {
    const id = getId(item);
    if (Object.prototype.hasOwnProperty.call(missed, id)) {
      missedPool.push(item);
    } else if (!Object.prototype.hasOwnProperty.call(seen, id)) {
      unseenPool.push(item);
    } else {
      seenPool.push({ item, seenAt: seen[id] ?? 0, tie: rng() });
    }
  }

  const picked: T[] = [];
  const pickedIds = new Set<string>();
  const add = (item: T) => {
    const id = getId(item);
    if (pickedIds.has(id) || picked.length >= target) return;
    pickedIds.add(id);
    picked.push(item);
  };

  // 1. Spaced review: cap missed items so rounds still feel fresh.
  const missedCap = Math.min(2, Math.floor(target / 3));
  for (const item of shuffle(missedPool, rng).slice(0, missedCap)) {
    add(item);
  }

  // 2. Unseen items first.
  for (const item of shuffle(unseenPool, rng)) {
    if (picked.length >= target) break;
    add(item);
  }

  // 3. Overflow from missed pool (if unseen ran out).
  if (picked.length < target) {
    for (const item of shuffle(missedPool, rng)) {
      if (picked.length >= target) break;
      add(item);
    }
  }

  // 4. Oldest-seen items last.
  if (picked.length < target) {
    seenPool.sort((a, b) => a.seenAt - b.seenAt || a.tie - b.tie);
    for (const entryItem of seenPool) {
      if (picked.length >= target) break;
      add(entryItem.item);
    }
  }

  return shuffle(picked, rng);
}

export function clearQuestionHistory(bucket?: string): void {
  if (typeof window === "undefined") return;
  if (!bucket) {
    try {
      window.localStorage.removeItem(QUESTION_HISTORY_KEY);
    } catch {
      // Ignore.
    }
    return;
  }
  const store = readStore();
  delete store[bucket];
  writeStore(store);
}
