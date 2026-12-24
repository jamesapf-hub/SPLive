import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSeededRng } from "../daily/blastBuilder";
import {
  clearQuestionHistory,
  pickSmartQuestions,
  recordQuestionOutcome,
} from "./questionHistory";

function makeMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
    clear: () => {
      data.clear();
    },
  };
}

describe("questionHistory", () => {
  const pool = Array.from({ length: 12 }, (_, i) => ({ id: `q-${i + 1}` }));

  beforeEach(() => {
    const ls = makeMemoryStorage();
    vi.stubGlobal("window", { localStorage: ls });
    clearQuestionHistory();
  });

  it("returns pure shuffled slice when no bucket is provided", () => {
    const a = pickSmartQuestions(pool, 6, (q) => q.id, null, createSeededRng("a"));
    const b = pickSmartQuestions(pool, 6, (q) => q.id, null, createSeededRng("a"));
    expect(a.map((x) => x.id)).toEqual(b.map((x) => x.id));
    expect(new Set(a.map((x) => x.id)).size).toBe(6);
  });

  it("prioritises unseen items before previously seen items", () => {
    for (let i = 1; i <= 8; i += 1) {
      recordQuestionOutcome("test-b", `q-${i}`, true);
    }
    const picked = pickSmartQuestions(pool, 6, (q) => q.id, "test-b", createSeededRng("u1"));
    const ids = picked.map((q) => q.id);
    for (const unseen of ["q-9", "q-10", "q-11", "q-12"]) {
      expect(ids).toContain(unseen);
    }
  });

  it("resurfaces up to 2 missed items per 10 and clears them once answered right", () => {
    for (const id of ["q-1", "q-2", "q-3", "q-4"]) {
      recordQuestionOutcome("test-m", id, false);
    }
    const round1 = pickSmartQuestions(pool, 10, (q) => q.id, "test-m", createSeededRng("m1"));
    const missedInRound = round1.filter((q) => ["q-1", "q-2", "q-3", "q-4"].includes(q.id));
    expect(missedInRound.length).toBe(2);

    // Mark all 4 missed items right at t=1000 and mark remaining 8 seen at t=2000.
    const nowSpy = vi.spyOn(Date, "now").mockReturnValue(1000);
    for (let i = 1; i <= 4; i += 1) recordQuestionOutcome("test-m", `q-${i}`, true);
    nowSpy.mockReturnValue(2000);
    for (let i = 5; i <= 12; i += 1) recordQuestionOutcome("test-m", `q-${i}`, true);
    nowSpy.mockRestore();

    // Oldest-seen items (q-1..q-4) should now come first before newer q-5..q-12.
    const round2 = pickSmartQuestions(pool, 4, (q) => q.id, "test-m", createSeededRng("m2"));
    expect(round2.map((q) => q.id).sort()).toEqual(["q-1", "q-2", "q-3", "q-4"]);
  });
});
