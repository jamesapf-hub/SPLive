import { describe, expect, it } from "vitest";
import {
  getFactStats,
  getTrickyPairs,
  recordResultsToHeatmap,
  summarizeHeatmap,
} from "./heatmap";
import {
  MTC_QUESTION_COUNT,
  MTC_WARMUP_COUNT,
  STA_TABLE_BOUNDS,
  evaluateResult,
  generateOfficialMtcQuestions,
  generatePracticeMtcQuestions,
  generateSelectedTablesQuestions,
  generateTrickyQuestions,
  generateWarmupQuestions,
  pairKey,
  sharesAnyFactor,
  summarizeResults,
} from "./mtc";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("generateOfficialMtcQuestions (1,000 STA rounds)", () => {
  it("satisfies every DfE STA rule on 1,000 consecutive rounds", () => {
    for (let seed = 1; seed <= 1000; seed += 1) {
      const qs = generateOfficialMtcQuestions(mulberry32(seed));
      expect(qs).toHaveLength(MTC_QUESTION_COUNT);

      const seenPairs = new Set<string>();
      const tableCounts: Record<number, number> = {};

      for (let i = 0; i < qs.length; i += 1) {
        const q = qs[i];
        // No 1x table in marked official check
        expect(q.left).toBeGreaterThanOrEqual(2);
        expect(q.left).toBeLessThanOrEqual(12);
        expect(q.right).toBeGreaterThanOrEqual(2);
        expect(q.right).toBeLessThanOrEqual(12);
        expect(q.answer).toBe(q.left * q.right);

        // No commutative duplicates (a×b and b×a)
        const key = pairKey(q.left, q.right);
        expect(seenPairs.has(key)).toBe(false);
        seenPairs.add(key);

        // Primary table counts inside exact STA bounds
        tableCounts[q.table] = (tableCounts[q.table] ?? 0) + 1;

        // No consecutive questions sharing any factor
        if (i > 0) {
          expect(sharesAnyFactor(qs[i - 1], q)).toBe(false);
        }
      }

      for (const [tableStr, [min, max]] of Object.entries(STA_TABLE_BOUNDS)) {
        const t = Number(tableStr);
        const count = tableCounts[t] ?? 0;
        expect(count).toBeGreaterThanOrEqual(min);
        expect(count).toBeLessThanOrEqual(max);
      }
      expect(tableCounts[1] ?? 0).toBe(0);
    }
  }, 20000);
});

describe("generateWarmupQuestions", () => {
  it("returns 3 distinct warm-up questions by default, or 1 for Practice warm-up", () => {
    const qs = generateWarmupQuestions(mulberry32(42));
    expect(qs).toHaveLength(MTC_WARMUP_COUNT);
    const keys = new Set(qs.map((q) => pairKey(q.left, q.right)));
    expect(keys.size).toBe(MTC_WARMUP_COUNT);
    for (const q of qs) {
      expect(q.answer).toBe(q.left * q.right);
    }

    const one = generateWarmupQuestions(mulberry32(42), 1);
    expect(one).toHaveLength(1);
    expect(one[0].answer).toBe(one[0].left * one[0].right);
  });
});

describe("generatePracticeMtcQuestions", () => {
  it("includes 1x facts so children can drill all 1–12 tables", () => {
    let sawOneTimes = false;
    for (let seed = 1; seed <= 20; seed += 1) {
      const qs = generatePracticeMtcQuestions(MTC_QUESTION_COUNT, mulberry32(seed));
      expect(qs).toHaveLength(MTC_QUESTION_COUNT);
      if (qs.some((q) => q.left === 1 || q.right === 1)) {
        sawOneTimes = true;
      }
    }
    expect(sawOneTimes).toBe(true);
  });
});

describe("evaluateResult & summarizeResults", () => {
  it("grades timeouts with blank or typed answers accurately", () => {
    const sample = generateOfficialMtcQuestions(mulberry32(99))[0];
    const blankTimeout = evaluateResult(sample, "", 7200, true);
    expect(blankTimeout.correct).toBe(false);
    expect(blankTimeout.userAnswer).toBeNull();
    expect(blankTimeout.elapsedMs).toBe(6000);

    const correctBuzzer = evaluateResult(sample, String(sample.answer), 6000, true);
    expect(correctBuzzer.correct).toBe(true);

    const summary = summarizeResults([blankTimeout, correctBuzzer]);
    expect(summary.total).toBe(2);
    expect(summary.score).toBe(1);
    expect(summary.timedOutCount).toBe(1);
  });

  it("preserves elapsedMs > 6000 in untimed mode for slow heatmap tracking", () => {
    const sample = { index: 0, left: 7, right: 8, answer: 56, table: 7, isFocus: true };
    const untimedSlow = evaluateResult(sample, "56", 9500, false, true);
    expect(untimedSlow.correct).toBe(true);
    expect(untimedSlow.elapsedMs).toBe(9500);
  });
});

describe("heatmap & linked table/tricky generators", () => {
  it("classifies fast, slow, and missed canonically and orders missed before slow", () => {
    const qFast = { index: 0, left: 6, right: 8, answer: 48, table: 6, isFocus: true };
    const qFastMirror = { index: 1, left: 8, right: 6, answer: 48, table: 8, isFocus: true };
    const qSlow = { index: 2, left: 7, right: 9, answer: 63, table: 7, isFocus: true };
    const qMissed = { index: 3, left: 12, right: 8, answer: 96, table: 12, isFocus: true };

    const store = recordResultsToHeatmap(
      {},
      [
        evaluateResult(qFast, "48", 2100, false),
        evaluateResult(qFastMirror, "48", 3500, false),
        evaluateResult(qSlow, "63", 4800, false),
        evaluateResult(qMissed, "90", 3000, false),
      ],
      1234
    );

    expect(getFactStats(store, 6, 8)?.status).toBe("fast");
    expect(getFactStats(store, 8, 6)?.attempts).toBe(2);
    expect(getFactStats(store, 7, 9)?.status).toBe("slow");
    expect(getFactStats(store, 12, 8)?.status).toBe("missed");

    const summary = summarizeHeatmap(store);
    expect(summary).toEqual({ fast: 1, slow: 1, missed: 1, totalSeen: 3 });

    const tricky = getTrickyPairs(store);
    expect(tricky.map((p) => `${p.a}x${p.b}`)).toEqual(["8x12", "7x9"]);

    const trickyRound = generateTrickyQuestions(tricky, mulberry32(7));
    expect(trickyRound).toHaveLength(2);
    expect(new Set(trickyRound.map((q) => pairKey(q.left, q.right)))).toEqual(
      new Set(["8x12", "7x9"])
    );
  });

  it("generates 12 unique facts for a single table and 25 unique focus-table facts", () => {
    const sevens = generateSelectedTablesQuestions([7], mulberry32(5));
    expect(sevens).toHaveLength(12);
    const sevenKeys = new Set(sevens.map((q) => pairKey(q.left, q.right)));
    expect(sevenKeys.size).toBe(12);
    for (const q of sevens) {
      expect(q.left === 7 || q.right === 7).toBe(true);
    }

    const focus = [6, 7, 8, 9, 12];
    const focusSet = new Set(focus);
    const hardRound = generateSelectedTablesQuestions(focus, mulberry32(11));
    expect(hardRound).toHaveLength(MTC_QUESTION_COUNT);
    const hardKeys = new Set(hardRound.map((q) => pairKey(q.left, q.right)));
    expect(hardKeys.size).toBe(MTC_QUESTION_COUNT);
    for (const q of hardRound) {
      expect(focusSet.has(q.left) || focusSet.has(q.right)).toBe(true);
    }
  });
});
