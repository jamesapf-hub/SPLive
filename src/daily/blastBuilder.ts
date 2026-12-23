import { generateGpsPractice } from "../english/gps/gpsGenerator";
import type { GpsQuestion } from "../english/gps/types";
import { PHONICS_2024, PHONICS_2025 } from "../english/phonics/data";
import { PHASE_2_WORDS, PHASE_3_WORDS, PHASE_4_WORDS } from "../english/phonics/phaseData";
import { generateQuickMaths, type QuickMathsQuestion } from "../maths/quick/generator";
import { makeNumberSenseQuestion } from "../maths/quick/numberSenseGenerator";
import { generateYearQuickMaths } from "../maths/year/yearMathsGenerator";
import { generateArithmeticByDomain } from "../maths/year6/paper1Generator";
import type { Y6Question } from "../maths/year6/types";
import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "../words/data";

export type BlastYear = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type BlastMode = "daily" | "test" | "practice";

export const BLAST_YEARS: BlastYear[] = [0, 1, 2, 3, 4, 5, 6];

export const BLAST_YEAR_META: Record<
  BlastYear,
  { label: string; summary: string; accent: string; bg: string; border: string }
> = {
  0: { label: "Reception", summary: "5 early numbers + 5 Phases 2–4 phonics words", accent: "#0891B2", bg: "#ECFEFF", border: "#A5F3FC" },
  1: { label: "Year 1", summary: "5 number bonds & doubles + 5 phonics words", accent: "#EA580C", bg: "#FFF7ED", border: "#FED7AA" },
  2: { label: "Year 2", summary: "5 bonds, time & 2×/5×/10× + 5 Year 2 words", accent: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  3: { label: "Year 3", summary: "5 times tables (2, 3, 4, 5, 8, 10×) + 5 Year 3 words", accent: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
  4: { label: "Year 4", summary: "5 times tables (1–12×) + 5 Year 4 words", accent: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
  5: { label: "Year 5", summary: "5 arithmetic, fractions & decimals + 5 Year 5 words", accent: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  6: { label: "Year 6", summary: "5 Year 6 arithmetic + 5 SPaG questions", accent: "#E11D48", bg: "#FFF1F2", border: "#FECDD3" },
};

export interface BlastPhonicsWord {
  word: string;
  isAlien: boolean;
  graphemes: string[];
  alienVariant?: number;
  phase?: 2 | 3 | 4 | 5 | 6;
  audioUrl?: string;
}

export type BlastItem =
  | { kind: "quick_maths"; q: QuickMathsQuestion }
  | { kind: "times_table"; left: number; right: number; answer: number }
  | { kind: "phonics"; word: BlastPhonicsWord }
  | { kind: "spelling"; entry: WordEntry; year: YearLevel }
  | { kind: "y6_maths"; q: Y6Question }
  | { kind: "y6_gps"; q: GpsQuestion };

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Returns local calendar date key as YYYY-MM-DD (same day = same questions for everyone in the timezone). */
export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Formats YYYY-MM-DD as a compact British date, e.g. "20 Dec". */
export function formatShortDate(dateKey: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return dateKey;
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = SHORT_MONTHS[monthIdx];
  if (!month || day < 1 || day > 31) return dateKey;
  return `${day} ${month}`;
}

/** Deterministic PRNG seeded from a string (FNV-1a 32-bit hash → Mulberry32). */
export function createSeededRng(seed: string): () => number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  let state = hash >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function pickTables(tables: number[], count: number, rng: () => number): BlastItem[] {
  const seen = new Set<string>();
  const out: BlastItem[] = [];
  let guard = 0;
  while (out.length < count && guard < 100) {
    guard += 1;
    const left = tables[Math.floor(rng() * tables.length)];
    const right = 2 + Math.floor(rng() * 11); // 2..12
    const key = `${left}x${right}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ kind: "times_table", left, right, answer: left * right });
  }
  return out;
}

function pickSpellings(year: YearLevel, count: number, rng: () => number): BlastItem[] {
  return shuffle(WORDS_BY_YEAR[year], rng)
    .slice(0, count)
    .map((entry) => ({ kind: "spelling", entry, year }));
}

export function buildDailyBlast(year: BlastYear, rng: () => number = cryptoRng): BlastItem[] {
  if (year === 0) {
    const maths = generateYearQuickMaths(0, "mixed", 5, rng).map((q) => ({
      kind: "quick_maths" as const,
      q,
    }));
    const recPool = [...PHASE_2_WORDS, ...PHASE_3_WORDS, ...PHASE_4_WORDS];
    const phonics = shuffle(recPool, rng)
      .slice(0, 5)
      .map((w) => ({
        kind: "phonics" as const,
        word: {
          word: w.word,
          isAlien: false,
          graphemes: w.graphemes,
          phase: w.phase,
          audioUrl: w.audioUrl,
        },
      }));
    return [...maths, ...phonics];
  }

  if (year === 1) {
    const maths = [
      ...generateQuickMaths("bonds", 2, rng),
      ...generateQuickMaths("doubles", 1, rng),
      makeNumberSenseQuestion(`ns-y1-${Math.floor(rng() * 1e6)}-1`, 1, rng),
      makeNumberSenseQuestion(`ns-y1-${Math.floor(rng() * 1e6)}-2`, 1, rng),
    ].map((q) => ({ kind: "quick_maths" as const, q }));
    const phonicsPool = [...PHONICS_2025, ...PHONICS_2024];
    const phonics = shuffle(phonicsPool, rng)
      .slice(0, 5)
      .map((word) => ({ kind: "phonics" as const, word }));
    return [...maths, ...phonics];
  }

  if (year === 2) {
    const maths = [
      ...generateQuickMaths("bonds", 1, rng),
      ...generateQuickMaths("time", 1, rng),
      makeNumberSenseQuestion(`ns-y2-${Math.floor(rng() * 1e6)}`, 2, rng),
    ].map((q) => ({ kind: "quick_maths" as const, q }));
    const tt = pickTables([2, 5, 10], 2, rng);
    return [...maths, ...tt, ...pickSpellings(2, 5, rng)];
  }

  if (year === 3) {
    return [...pickTables([2, 3, 4, 5, 8, 10], 5, rng), ...pickSpellings(3, 5, rng)];
  }

  if (year === 4) {
    return [...pickTables([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 5, rng), ...pickSpellings(4, 5, rng)];
  }

  if (year === 5) {
    const maths = generateArithmeticByDomain(["operations", "fractions", "decimals", "place_value"], 5, rng).map(
      (q) => ({ kind: "y6_maths" as const, q })
    );
    return [...maths, ...pickSpellings(5, 5, rng)];
  }

  const maths = generateArithmeticByDomain([], 5, rng).map((q) => ({ kind: "y6_maths" as const, q }));
  const gps = generateGpsPractice("mixed", 5, rng).map((q) => ({ kind: "y6_gps" as const, q }));
  return [...maths, ...gps];
}

/** Deterministic Wordle-style daily challenge: same 10 questions for everyone on the same date and year. */
export function buildDailyChallenge(year: BlastYear, dateKey = getTodayDateKey()): BlastItem[] {
  return buildDailyBlast(year, createSeededRng(`blast-v1|${dateKey}|y${year}`));
}

/**
 * On-device adaptive 5-Min Blast that mixes targeted questions for the learner's weak local skills
 * (strictly from localStorage; zero tracking).
 */
export function buildAdaptiveBlast(
  year: BlastYear,
  weakSkillKeys: readonly string[],
  rng: () => number = cryptoRng
): BlastItem[] {
  const targeted: BlastItem[] = [];
  for (const key of weakSkillKeys.slice(0, 3)) {
    const tableMatch = /^table_(\d{1,2})$/.exec(key);
    if (tableMatch) {
      const t = Math.max(2, Math.min(12, Number(tableMatch[1])));
      targeted.push(...pickTables([t], 2, rng));
    } else if (key === "number_sense" && year <= 2) {
      targeted.push(
        { kind: "quick_maths", q: makeNumberSenseQuestion(`adapt-ns-${Math.floor(rng() * 1e6)}`, year as 0 | 1 | 2, rng) },
        { kind: "quick_maths", q: makeNumberSenseQuestion(`adapt-ns-${Math.floor(rng() * 1e6)}-b`, year as 0 | 1 | 2, rng) }
      );
    } else if ((key === "bonds" || key === "doubles") && year <= 3) {
      targeted.push(
        ...generateQuickMaths(key, 2, rng).map((q) => ({ kind: "quick_maths" as const, q }))
      );
    } else if ((key === "time" || key === "money" || key === "measures_data" || key === "geometry_roman") && year <= 5) {
      targeted.push(
        ...generateYearQuickMaths(year as 0 | 1 | 2 | 3 | 4 | 5, key, 2, rng).map((q) => ({
          kind: "quick_maths" as const,
          q,
        }))
      );
    } else if (
      key === "operations" ||
      key === "fractions" ||
      key === "decimals" ||
      key === "percentages" ||
      key === "bodmas_powers" ||
      key === "place_value"
    ) {
      targeted.push(
        ...generateArithmeticByDomain([key], 2, rng).map((q) => ({
          kind: "y6_maths" as const,
          q,
        }))
      );
    } else if (key.startsWith("gps_")) {
      const grp = key.slice(4);
      const valid =
        grp === "word_classes" ||
        grp === "clauses_tenses" ||
        grp === "punctuation" ||
        grp === "vocabulary" ||
        grp === "standard_english"
          ? grp
          : "mixed";
      targeted.push(
        ...generateGpsPractice(valid, 2, rng).map((q) => ({ kind: "y6_gps" as const, q }))
      );
    } else if (key === "spelling") {
      const sy = Math.min(6, Math.max(2, year)) as YearLevel;
      targeted.push(...pickSpellings(sy, 2, rng));
    } else if (key === "phonics" && year <= 2) {
      const recPool = year === 0 ? [...PHASE_2_WORDS, ...PHASE_3_WORDS, ...PHASE_4_WORDS] : [];
      if (recPool.length > 0) {
        for (const w of shuffle(recPool, rng).slice(0, 2)) {
          targeted.push({ kind: "phonics", word: { word: w.word, isAlien: false, graphemes: w.graphemes, phase: w.phase, audioUrl: w.audioUrl } });
        }
      } else {
        for (const word of shuffle([...PHONICS_2025, ...PHONICS_2024], rng).slice(0, 2)) {
          targeted.push({ kind: "phonics", word });
        }
      }
    }
  }
  const base = buildDailyBlast(year, rng);
  return [...targeted.slice(0, 6), ...base].slice(0, 10);
}
