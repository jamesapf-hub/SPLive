export const MTC_QUESTION_COUNT = 25;
export const MTC_WARMUP_COUNT = 3;
export const MTC_TIME_LIMIT_MS = 6000;
export const MTC_PAUSE_MS = 3000;
export const MTC_MAX_DIGITS = 3;

export type MtcMode = "practice" | "test";

/**
 * Official DfE STA Multiplication Tables Check per-table min/max bounds
 * across a 25-item form (1x table is excluded from marked questions).
 * Each item is assigned to one primary table `t`, so sum(counts) === 25.
 */
export const STA_TABLE_BOUNDS: Readonly<Record<number, readonly [number, number]>> = {
  2: [0, 2],
  3: [1, 3],
  4: [1, 3],
  5: [1, 3],
  6: [2, 4],
  7: [2, 4],
  8: [2, 4],
  9: [2, 4],
  10: [0, 2],
  11: [1, 3],
  12: [2, 4],
};

const FOCUS_TABLES = new Set([6, 7, 8, 9, 12]);
const EASY_ONLY_TABLES = new Set([1, 2, 10]);
const OFFICIAL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export interface MtcQuestion {
  index: number;
  left: number;
  right: number;
  answer: number;
  table: number;
  isFocus: boolean;
}

export interface QuestionResult {
  question: MtcQuestion;
  rawInput: string;
  userAnswer: number | null;
  correct: boolean;
  timedOut: boolean;
  elapsedMs: number;
}

export interface MtcSummary {
  total: number;
  score: number;
  percentage: number;
  averageMs: number;
  timedOutCount: number;
  message: string;
  showConfetti: boolean;
}

interface UnorderedPair {
  a: number;
  b: number;
  table: number;
  isFocus: boolean;
}

export function cryptoRandom(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 0x100000000;
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pairKey(left: number, right: number): string {
  const min = Math.min(left, right);
  const max = Math.max(left, right);
  return `${min}x${max}`;
}

export function sharesAnyFactor(a: { left: number; right: number }, b: { left: number; right: number }): boolean {
  return (
    a.left === b.left ||
    a.left === b.right ||
    a.right === b.left ||
    a.right === b.right
  );
}

/**
 * Sample a count vector across tables 2..12 summing to 25 inside STA_TABLE_BOUNDS,
 * gently favouring focus tables (6, 7, 8, 9, 12).
 */
function sampleStaCounts(rng: () => number): Record<number, number> {
  const counts: Record<number, number> = {};
  let total = 0;
  for (const t of OFFICIAL_TABLES) {
    const [min] = STA_TABLE_BOUNDS[t];
    counts[t] = min;
    total += min;
  }

  while (total < MTC_QUESTION_COUNT) {
    const eligible = OFFICIAL_TABLES.filter((t) => counts[t] < STA_TABLE_BOUNDS[t][1]);
    // Weight focus tables 2x so forms naturally concentrate on harder tables while staying inside bounds.
    const weighted: number[] = [];
    for (const t of eligible) {
      weighted.push(t);
      if (FOCUS_TABLES.has(t)) weighted.push(t);
    }
    const pick = weighted[Math.floor(rng() * weighted.length)];
    counts[pick] += 1;
    total += 1;
  }

  return counts;
}

/**
 * Order pairs so no two consecutive questions share any factor (a or b).
 * Uses randomized greedy (most-constrained first) with retries for guaranteed success.
 */
function orderWithoutSharedAdjacentFactors(pairs: UnorderedPair[], rng: () => number): UnorderedPair[] | null {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const remaining = shuffle(pairs, rng);
    const ordered: UnorderedPair[] = [];

    while (remaining.length > 0) {
      const prev = ordered[ordered.length - 1];
      const candidates: Array<{ idx: number; degree: number }> = [];

      for (let i = 0; i < remaining.length; i += 1) {
        const cand = remaining[i];
        if (
          prev &&
          (prev.a === cand.a || prev.a === cand.b || prev.b === cand.a || prev.b === cand.b)
        ) {
          continue;
        }
        let degree = 0;
        for (let j = 0; j < remaining.length; j += 1) {
          if (i === j) continue;
          const other = remaining[j];
          if (cand.a === other.a || cand.a === other.b || cand.b === other.a || cand.b === other.b) {
            degree += 1;
          }
        }
        candidates.push({ idx: i, degree });
      }

      if (candidates.length === 0) {
        break;
      }

      // Prefer the most constrained remaining pair (with slight randomness on ties).
      let maxDeg = -1;
      for (const c of candidates) {
        if (c.degree > maxDeg) maxDeg = c.degree;
      }
      const best = candidates.filter((c) => c.degree === maxDeg);
      const chosen = best[Math.floor(rng() * best.length)];
      const [picked] = remaining.splice(chosen.idx, 1);
      ordered.push(picked);
    }

    if (ordered.length === pairs.length) {
      return ordered;
    }
  }

  return null;
}

/**
 * Generates an official DfE/STA-compliant 25-question Multiplication Tables Check:
 * - Both factors strictly in 2..12 (no 1x table)
 * - Exact STA_TABLE_BOUNDS per primary table
 * - Zero commutative duplicates (a×b and b×a never both appear)
 * - Zero consecutive questions sharing any factor
 */
export function generateOfficialMtcQuestions(rng: () => number = cryptoRandom): MtcQuestion[] {
  for (let outer = 0; outer < 40; outer += 1) {
    const counts = sampleStaCounts(rng);
    const usedPairs = new Set<string>();
    const chosen: UnorderedPair[] = [];

    // Assign hardest-to-place tables (highest count first) randomly from available factors 2..12.
    const tablesOrdered = shuffle([...OFFICIAL_TABLES], rng).sort((a, b) => counts[b] - counts[a]);
    let failed = false;

    for (const table of tablesOrdered) {
      const needed = counts[table];
      const candidates = shuffle([...OFFICIAL_TABLES], rng).filter(
        (other) => !usedPairs.has(pairKey(table, other))
      );

      if (candidates.length < needed) {
        failed = true;
        break;
      }

      for (let i = 0; i < needed; i += 1) {
        const other = candidates[i];
        const key = pairKey(table, other);
        usedPairs.add(key);
        chosen.push({
          a: table,
          b: other,
          table,
          isFocus: FOCUS_TABLES.has(table) || FOCUS_TABLES.has(other),
        });
      }
    }

    if (failed || chosen.length !== MTC_QUESTION_COUNT) {
      continue;
    }

    const ordered = orderWithoutSharedAdjacentFactors(chosen, rng);
    if (!ordered) {
      continue;
    }

    return ordered.map((pair, idx) => {
      const flip = rng() < 0.5;
      const left = flip ? pair.b : pair.a;
      const right = flip ? pair.a : pair.b;
      return {
        index: idx,
        left,
        right,
        answer: left * right,
        table: pair.table,
        isFocus: pair.isFocus,
      };
    });
  }

  throw new Error("Could not construct an STA-compliant MTC question set");
}

/**
 * Generates unscored warm-up practice questions (3 for Official Check, 1 for Practice warm-up).
 */
export function generateWarmupQuestions(
  rng: () => number = cryptoRandom,
  count: number = MTC_WARMUP_COUNT
): MtcQuestion[] {
  const pool: Array<[number, number]> = [
    [1, 6],
    [2, 5],
    [2, 8],
    [3, 4],
    [4, 2],
    [5, 3],
    [1, 9],
    [2, 7],
    [10, 3],
    [3, 5],
  ];
  const clamped = Math.max(1, Math.min(count, pool.length));
  const picked = shuffle(pool, rng).slice(0, clamped);
  return picked.map(([a, b], idx) => {
    const flip = rng() < 0.5;
    const left = flip ? b : a;
    const right = flip ? a : b;
    return {
      index: idx,
      left,
      right,
      answer: left * right,
      table: left,
      isFocus: false,
    };
  });
}

/**
 * Generates practice questions including 1x–12x (weighted towards harder tables).
 */
export function generatePracticeMtcQuestions(
  count: number = MTC_QUESTION_COUNT,
  rng: () => number = cryptoRandom
): MtcQuestion[] {
  const focus: UnorderedPair[] = [];
  const foundation: UnorderedPair[] = [];

  for (let a = 1; a <= 12; a += 1) {
    for (let b = a; b <= 12; b += 1) {
      const hasFocusFactor = FOCUS_TABLES.has(a) || FOCUS_TABLES.has(b);
      const pairedOnlyWithEasy =
        (FOCUS_TABLES.has(a) && EASY_ONLY_TABLES.has(b)) ||
        (FOCUS_TABLES.has(b) && EASY_ONLY_TABLES.has(a));
      const isFocus = hasFocusFactor && !pairedOnlyWithEasy;

      const pair: UnorderedPair = { a, b, table: isFocus && FOCUS_TABLES.has(b) ? b : a, isFocus };
      if (isFocus) {
        focus.push(pair);
      } else {
        foundation.push(pair);
      }
    }
  }

  const totalAvailable = focus.length + foundation.length;
  const clampedCount = Math.max(1, Math.min(count, totalAvailable));
  // Ensure practice rounds still include 1x facts so children can drill all 1–12 tables.
  const oneTimes = foundation.filter((p) => p.a === 1 || p.b === 1);
  const otherFoundation = foundation.filter((p) => p.a !== 1 && p.b !== 1);

  const pickedOneTimes = shuffle(oneTimes, rng).slice(0, Math.min(2, clampedCount));
  const remainingCount = clampedCount - pickedOneTimes.length;
  const targetFocusCount = Math.min(
    focus.length,
    Math.max(Math.round(remainingCount * 0.7), remainingCount - otherFoundation.length)
  );
  const targetOtherFoundation = remainingCount - targetFocusCount;

  const pickedFocus = shuffle(focus, rng).slice(0, targetFocusCount);
  const pickedOther = shuffle(otherFoundation, rng).slice(0, targetOtherFoundation);
  const combined = shuffle([...pickedOneTimes, ...pickedFocus, ...pickedOther], rng);

  return combined.map((pair, idx) => {
    const flip = rng() < 0.5;
    const left = flip ? pair.b : pair.a;
    const right = flip ? pair.a : pair.b;
    return {
      index: idx,
      left,
      right,
      answer: left * right,
      table: pair.table,
      isFocus: pair.isFocus,
    };
  });
}

/**
 * Generates practice questions focused on specific selected tables (1..12).
 * - Empty or all 12 tables: delegates to standard 25-question practice round.
 * - Exactly 1 table `t`: returns all 12 facts for that table shuffled.
 * - 2–11 tables: unique unordered pairs involving any selected table, up to 25.
 */
export function generateSelectedTablesQuestions(
  tables: number[],
  rng: () => number = cryptoRandom
): MtcQuestion[] {
  const unique = Array.from(
    new Set(tables.filter((n) => Number.isInteger(n) && n >= 1 && n <= 12))
  ).sort((a, b) => a - b);

  if (unique.length === 0 || unique.length >= 12) {
    return generatePracticeMtcQuestions(MTC_QUESTION_COUNT, rng);
  }

  if (unique.length === 1) {
    const table = unique[0];
    const items = shuffle(
      Array.from({ length: 12 }, (_, idx) => idx + 1),
      rng
    );
    return items.map((other, idx) => {
      const flip = rng() < 0.5;
      const left = flip ? other : table;
      const right = flip ? table : other;
      return {
        index: idx,
        left,
        right,
        answer: left * right,
        table,
        isFocus: FOCUS_TABLES.has(table) || FOCUS_TABLES.has(other),
      };
    });
  }

  const selectedSet = new Set(unique);
  const pairs: UnorderedPair[] = [];
  for (let a = 1; a <= 12; a += 1) {
    for (let b = a; b <= 12; b += 1) {
      if (selectedSet.has(a) || selectedSet.has(b)) {
        const primary = selectedSet.has(a) ? a : b;
        pairs.push({
          a,
          b,
          table: primary,
          isFocus: FOCUS_TABLES.has(a) || FOCUS_TABLES.has(b),
        });
      }
    }
  }

  const picked = shuffle(pairs, rng).slice(0, MTC_QUESTION_COUNT);
  return picked.map((pair, idx) => {
    const flip = rng() < 0.5;
    const left = flip ? pair.b : pair.a;
    const right = flip ? pair.a : pair.b;
    return {
      index: idx,
      left,
      right,
      answer: left * right,
      table: pair.table,
      isFocus: pair.isFocus,
    };
  });
}

/**
 * Generates a focused practice round from tricky (missed/slow) heat map pairs.
 * Deduplicates by canonical pairKey and takes up to 25 (preserving order priority).
 */
export function generateTrickyQuestions(
  pairs: Array<{ a: number; b: number; status?: "missed" | "slow" }>,
  rng: () => number = cryptoRandom
): MtcQuestion[] {
  const seen = new Set<string>();
  const missed: Array<{ a: number; b: number }> = [];
  const slow: Array<{ a: number; b: number }> = [];
  const other: Array<{ a: number; b: number }> = [];

  for (const p of pairs) {
    const key = pairKey(p.a, p.b);
    if (seen.has(key)) continue;
    seen.add(key);
    if (p.status === "missed") missed.push({ a: p.a, b: p.b });
    else if (p.status === "slow") slow.push({ a: p.a, b: p.b });
    else other.push({ a: p.a, b: p.b });
  }

  const ordered = [
    ...shuffle(missed, rng),
    ...shuffle(slow, rng),
    ...shuffle(other, rng),
  ].slice(0, MTC_QUESTION_COUNT);

  return shuffle(ordered, rng).map((pair, idx) => {
    const flip = rng() < 0.5;
    const left = flip ? pair.b : pair.a;
    const right = flip ? pair.a : pair.b;
    return {
      index: idx,
      left,
      right,
      answer: left * right,
      table: left,
      isFocus: FOCUS_TABLES.has(left) || FOCUS_TABLES.has(right),
    };
  });
}

export function evaluateResult(
  question: MtcQuestion,
  rawInput: string,
  elapsedMs: number,
  timedOut: boolean,
  untimed = false
): QuestionResult {
  const trimmed = rawInput.trim();
  const parsed = trimmed.length > 0 ? Number.parseInt(trimmed, 10) : null;
  const userAnswer = parsed !== null && Number.isFinite(parsed) ? parsed : null;
  const maxMs = untimed ? 60000 : MTC_TIME_LIMIT_MS;
  const clampedElapsed = Math.max(0, Math.min(maxMs, Math.round(elapsedMs)));

  return {
    question,
    rawInput: trimmed,
    userAnswer,
    correct: userAnswer === question.answer,
    timedOut,
    elapsedMs: clampedElapsed,
  };
}

function getEncouragingMessage(score: number, total: number): string {
  const ratio = total > 0 ? score / total : 0;
  if (score === total) return "Perfect score! Times tables superstar!";
  if (ratio >= 0.88) return "Brilliant work! So close to full marks!";
  if (ratio >= 0.76) return "Awesome job! Keep going!";
  if (ratio >= 0.56) return "Great effort! You're getting faster!";
  return "Nice practice! Have another go to beat your score!";
}

export function summarizeResults(results: QuestionResult[]): MtcSummary {
  const total = results.length;
  const score = results.filter((r) => r.correct).length;
  const timedOutCount = results.filter((r) => r.timedOut && r.userAnswer === null).length;
  const totalElapsed = results.reduce((sum, r) => sum + r.elapsedMs, 0);
  const averageMs = total > 0 ? Math.round(totalElapsed / total) : 0;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  return {
    total,
    score,
    percentage,
    averageMs,
    timedOutCount,
    message: getEncouragingMessage(score, total),
    showConfetti: score >= Math.ceil(total * 0.8),
  };
}
