import { parseSchoolCodeFromHost } from "../school/tenantHost";
import { recordPublicRound } from "./publicTelemetry";
import {
  inferAttemptContext,
  sanitizeSkillId,
  type QueuedSkillBatch,
  type SkillAttemptInput,
} from "./curriculumSkills";

const DB_NAME = "splive_school_queue_v1";
const STORE_NAME = "batches";
const MAX_FLUSH_BATCH = 50;

// Fallback queue used only when IndexedDB is unavailable (e.g. unit tests / restricted mode).
const memoryQueue = new Map<string, QueuedSkillBatch>();
let onlineListenerBound = false;
let activeFlush: Promise<{ sent: number; remaining: number }> | null = null;

export function isSchoolPortalHost(hostname?: string): boolean {
  const host = hostname ?? (typeof window !== "undefined" ? window.location.hostname : "");
  return parseSchoolCodeFromHost(host) !== null;
}

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined" && indexedDB !== null;
}

function openQueueDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "idempotencyKey" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed."));
  });
}

async function putBatch(batch: QueuedSkillBatch): Promise<void> {
  if (!hasIndexedDb()) {
    memoryQueue.set(batch.idempotencyKey, batch);
    return;
  }
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(batch);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error("IndexedDB write failed."));
      };
    });
  } catch {
    memoryQueue.set(batch.idempotencyKey, batch);
  }
}

async function readAllBatches(): Promise<QueuedSkillBatch[]> {
  if (!hasIndexedDb()) {
    return [...memoryQueue.values()].sort((a, b) => a.createdAt - b.createdAt);
  }
  try {
    const db = await openQueueDb();
    const rows = await new Promise<QueuedSkillBatch[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        db.close();
        resolve((req.result as QueuedSkillBatch[]) ?? []);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error("IndexedDB read failed."));
      };
    });
    const combined = [...rows, ...memoryQueue.values()];
    return combined.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [...memoryQueue.values()].sort((a, b) => a.createdAt - b.createdAt);
  }
}

async function deleteBatches(keys: string[]): Promise<void> {
  for (const key of keys) {
    memoryQueue.delete(key);
  }
  if (!hasIndexedDb() || keys.length === 0) return;
  try {
    const db = await openQueueDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      for (const key of keys) {
        store.delete(key);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error("IndexedDB delete failed."));
      };
    });
  } catch {
    // Keep silent if IDB fails during cleanup.
  }
}

function emitQueueChange(count: number): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("splive-queue-change", { detail: { count } }));
}

export function clearMemoryQueueForTests(): void {
  memoryQueue.clear();
}

export async function getPendingBatchCount(): Promise<number> {
  if (!isSchoolPortalHost()) return 0;
  const rows = await readAllBatches();
  return rows.length;
}

export function recordSkillBatch(input: SkillAttemptInput): void {
  if (!Number.isFinite(input.total) || input.total <= 0) return;

  const total = Math.min(200, Math.max(1, Math.round(input.total)));
  if (!isSchoolPortalHost()) {
    recordPublicRound(input.subject, total);
    return;
  }
  const correct = Math.min(total, Math.max(0, Math.round(input.correct)));
  const yearGroup = Math.min(6, Math.max(0, Math.round(input.yearGroup)));
  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `b-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const batch: QueuedSkillBatch = {
    idempotencyKey,
    subject: input.subject,
    yearGroup,
    skillId: sanitizeSkillId(input.skillId),
    mode: input.mode,
    correct,
    total,
    ...(input.avgMs !== undefined && Number.isFinite(input.avgMs)
      ? { avgMs: Math.min(300_000, Math.max(0, Math.round(input.avgMs))) }
      : {}),
    ...(Array.isArray(input.mtcFacts) && input.mtcFacts.length > 0
      ? { mtcFacts: input.mtcFacts.slice(0, 144) }
      : {}),
    context: input.context ?? inferAttemptContext(),
    createdAt: Date.now(),
  };

  void putBatch(batch).then(async () => {
    emitQueueChange(await getPendingBatchCount());
    await flushQueuedBatches();
  });
}

export async function flushQueuedBatches(
  fetchFn: typeof fetch = fetch,
  hostname?: string
): Promise<{ sent: number; remaining: number }> {
  if (!isSchoolPortalHost(hostname)) {
    return { sent: 0, remaining: 0 };
  }
  if (activeFlush) return activeFlush;

  activeFlush = (async () => {
    const all = await readAllBatches();
    if (all.length === 0) {
      return { sent: 0, remaining: 0 };
    }

    const slice = all.slice(0, MAX_FLUSH_BATCH);
    try {
      const res = await fetchFn("/api/school/pupil/attempts", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batches: slice.map((b) => ({
            idempotencyKey: b.idempotencyKey,
            subject: b.subject,
            yearGroup: b.yearGroup,
            skillId: b.skillId,
            mode: b.mode,
            correct: b.correct,
            total: b.total,
            ...(b.avgMs !== undefined ? { avgMs: b.avgMs } : {}),
            ...(Array.isArray(b.mtcFacts) && b.mtcFacts.length > 0 ? { mtcFacts: b.mtcFacts } : {}),
            context: b.context,
          })),
        }),
      });

      if (res.ok) {
        try {
          const payload = (await res.json()) as {
            coinsEarned?: number;
            waterEarned?: number;
            boosted?: boolean;
            weeklyFocusDone?: boolean;
            wallet?: {
              pocketCoins: number;
              savingsCoins: number;
              waterDrops: number;
              lifetimeCoins: number;
              lifetimeHarvests: number;
            };
          };
          if (typeof window !== "undefined" && payload && payload.wallet) {
            window.dispatchEvent(new CustomEvent("splive-wallet-updated", { detail: payload }));
          }
        } catch {
          // Ignore non-JSON body in simple test mocks.
        }
        await deleteBatches(slice.map((b) => b.idempotencyKey));
        const remaining = (await readAllBatches()).length;
        emitQueueChange(remaining);
        return { sent: slice.length, remaining };
      }

      // Leave queued safely on 401 (signed out / idle timeout) or 5xx.
      return { sent: 0, remaining: all.length };
    } catch {
      return { sent: 0, remaining: all.length };
    } finally {
      activeFlush = null;
    }
  })();

  return activeFlush;
}

export function bindOnlineFlush(): void {
  if (!isSchoolPortalHost() || typeof window === "undefined" || onlineListenerBound) return;
  onlineListenerBound = true;
  window.addEventListener("online", () => {
    void flushQueuedBatches();
  });
}
