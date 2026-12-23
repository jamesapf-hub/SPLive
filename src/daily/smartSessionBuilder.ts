import { generateGpsPractice } from "../english/gps/gpsGenerator";
import type { GpsPracticeGroup } from "../english/gps/types";
import { PHONICS_2024, PHONICS_2025 } from "../english/phonics/data";
import { PHASE_2_WORDS, PHASE_3_WORDS, PHASE_4_WORDS } from "../english/phonics/phaseData";
import { generateQuickMaths, type QuickMathsTopic } from "../maths/quick/generator";
import { makeNumberSenseQuestion } from "../maths/quick/numberSenseGenerator";
import { generateYearQuickMaths } from "../maths/year/yearMathsGenerator";
import { generateArithmeticByDomain } from "../maths/year6/paper1Generator";
import type { Y6Domain } from "../maths/year6/types";
import { skillIdToBlastKey, type ReviewOutcomeInput, type SkillSubject } from "../shared/curriculumSkills";
import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "../words/data";
import { buildDailyBlast, type BlastItem, type BlastYear } from "./blastBuilder";

export type SmartSlotReason =
  | "focus"
  | "review"
  | "gap"
  | "step_back"
  | "confidence"
  | "freshness";

export interface SmartSlot {
  kind: "mtc_fact" | "word" | "phonics_grapheme" | "skill";
  key: string;
  skillId?: string;
  subject: string;
  yearGroup: number;
  stepBackYear?: number;
  reason: SmartSlotReason;
  label: string;
  a?: number;
  b?: number;
  word?: string;
  grapheme?: string;
}

export interface SmartSessionSummary {
  dueReviewCount: number;
  weakSkillCount: number;
  freshnessCount: number;
  hasWeeklyFocus: boolean;
  weeklyFocusLabel: string | null;
}

export interface SmartSessionResponse {
  slots: SmartSlot[];
  recommendedMtcPairs: Array<{ a: number; b: number; status: "missed" | "slow" }>;
  summary: SmartSessionSummary;
}

export type SmartBlastItem = BlastItem & {
  slotReason?: SmartSlotReason;
  reviewKey?: string;
  slotSkillId?: string;
};

export const REASON_BADGE: Record<SmartSlotReason, { label: string; bg: string; fg: string }> = {
  focus: { label: "Weekly Focus", bg: "#DBEAFE", fg: "#1E40AF" },
  review: { label: "Quick Review", bg: "#FEF3C7", fg: "#92400E" },
  gap: { label: "Next Step", bg: "#EDE9FE", fg: "#5B21B6" },
  step_back: { label: "Warm-Up Step", bg: "#E0F2FE", fg: "#0369A1" },
  confidence: { label: "Confidence Boost", bg: "#DCFCE7", fg: "#166534" },
  freshness: { label: "Keep Fresh", bg: "#F1F5F9", fg: "#334155" },
};

const QUICK_MATHS_TOPICS = new Set<QuickMathsTopic>(["bonds", "doubles", "time"]);
const YEAR_QUICK_TOPICS = new Set(["time", "money", "measures_data", "geometry_roman"]);
const Y6_ARITH_DOMAINS = new Set<Y6Domain>([
  "operations",
  "fractions",
  "decimals",
  "percentages",
  "bodmas_powers",
  "place_value",
]);

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

function findSpellingEntry(word: string, preferredYear: number): { entry: WordEntry; year: YearLevel } | null {
  const target = word.trim().toLowerCase();
  const safeYr = Math.min(6, Math.max(2, preferredYear)) as YearLevel;
  const order: YearLevel[] = [safeYr, ...([2, 3, 4, 5, 6] as YearLevel[]).filter((y) => y !== safeYr)];
  for (const yr of order) {
    const list = WORDS_BY_YEAR[yr];
    if (!list) continue;
    const hit = list.find((e) => e.word.toLowerCase() === target);
    if (hit) return { entry: hit, year: yr };
  }
  return null;
}

function pickPhonicsForGrapheme(grapheme: string, year: number, rng: () => number): BlastItem | null {
  const g = grapheme.trim().toLowerCase();
  const recPool = [...PHASE_2_WORDS, ...PHASE_3_WORDS, ...PHASE_4_WORDS];
  const screenPool = [...PHONICS_2025, ...PHONICS_2024];

  if (year === 0) {
    const matches = recPool.filter((w) => w.graphemes.some((gr) => gr.toLowerCase() === g));
    const pool = matches.length > 0 ? matches : recPool;
    const w = pool[Math.floor(rng() * pool.length)];
    return {
      kind: "phonics",
      word: { word: w.word, isAlien: false, graphemes: w.graphemes, phase: w.phase, audioUrl: w.audioUrl },
    };
  }
  const matches = screenPool.filter((w) => w.graphemes.some((gr) => gr.toLowerCase() === g));
  const pool = matches.length > 0 ? matches : screenPool;
  return { kind: "phonics", word: pool[Math.floor(rng() * pool.length)] };
}

function generateForSkillKey(
  blastKey: string,
  effectiveYear: BlastYear,
  rng: () => number
): BlastItem | null {
  const tableMatch = /^table_(\d{1,2})$/.exec(blastKey);
  if (tableMatch) {
    const t = Math.max(2, Math.min(12, Number(tableMatch[1])));
    const right = 2 + Math.floor(rng() * 11);
    const flip = rng() < 0.5;
    const left = flip ? right : t;
    const r = flip ? t : right;
    return { kind: "times_table", left, right: r, answer: left * r };
  }
  if (blastKey === "number_sense") {
    const y = Math.min(2, effectiveYear) as 0 | 1 | 2;
    return { kind: "quick_maths", q: makeNumberSenseQuestion(`smart-ns-${Math.floor(rng() * 1e6)}`, y, rng) };
  }
  if (QUICK_MATHS_TOPICS.has(blastKey as QuickMathsTopic)) {
    const [q] = generateQuickMaths(blastKey as QuickMathsTopic, 1, rng);
    return q ? { kind: "quick_maths", q } : null;
  }
  if (YEAR_QUICK_TOPICS.has(blastKey)) {
    const y = Math.min(5, effectiveYear) as 0 | 1 | 2 | 3 | 4 | 5;
    const [q] = generateYearQuickMaths(
      y,
      blastKey as "time" | "money" | "measures_data" | "geometry_roman",
      1,
      rng
    );
    return q ? { kind: "quick_maths", q } : null;
  }
  if (Y6_ARITH_DOMAINS.has(blastKey as Y6Domain)) {
    const [q] = generateArithmeticByDomain([blastKey as Y6Domain], 1, rng);
    return q ? { kind: "y6_maths", q } : null;
  }
  if (blastKey.startsWith("gps_")) {
    const rawGroup = blastKey.slice(4);
    const validGroup: GpsPracticeGroup =
      rawGroup === "word_classes" ||
      rawGroup === "clauses_tenses" ||
      rawGroup === "punctuation" ||
      rawGroup === "vocabulary" ||
      rawGroup === "standard_english"
        ? rawGroup
        : "mixed";
    const [q] = generateGpsPractice(validGroup, 1, rng);
    return q ? { kind: "y6_gps", q } : null;
  }
  if (blastKey === "spelling") {
    const y = Math.min(6, Math.max(2, effectiveYear)) as YearLevel;
    const pool = WORDS_BY_YEAR[y];
    const entry = pool[Math.floor(rng() * pool.length)];
    return entry ? { kind: "spelling", entry, year: y } : null;
  }
  if (blastKey === "phonics") {
    return pickPhonicsForGrapheme("", effectiveYear, rng);
  }
  return null;
}

function itemPromptSignature(item: BlastItem): string {
  switch (item.kind) {
    case "times_table":
      return `tt:${Math.min(item.left, item.right)}x${Math.max(item.left, item.right)}`;
    case "quick_maths":
      return `qm:${item.q.prompt}`;
    case "spelling":
      return `sp:${item.entry.word.toLowerCase()}`;
    case "phonics":
      return `ph:${item.word.word.toLowerCase()}`;
    case "y6_maths":
      return `y6m:${item.q.prompt}`;
    case "y6_gps":
      return `gps:${item.q.id}`;
  }
}

function slotToSmartItem(slot: SmartSlot, defaultYear: BlastYear, rng: () => number): SmartBlastItem | null {
  const effectiveYear = Math.min(
    6,
    Math.max(0, slot.stepBackYear ?? slot.yearGroup ?? defaultYear)
  ) as BlastYear;

  let base: BlastItem | null = null;
  if (slot.kind === "mtc_fact" && slot.a && slot.b) {
    const flip = rng() < 0.5;
    const left = flip ? slot.b : slot.a;
    const right = flip ? slot.a : slot.b;
    base = { kind: "times_table", left, right, answer: left * right };
  } else if (slot.kind === "word" && slot.word) {
    const found = findSpellingEntry(slot.word, effectiveYear);
    if (found) base = { kind: "spelling", entry: found.entry, year: found.year };
  } else if (slot.kind === "phonics_grapheme" && slot.grapheme) {
    base = pickPhonicsForGrapheme(slot.grapheme, effectiveYear, rng);
  } else if (slot.skillId) {
    const blastKey = skillIdToBlastKey(slot.skillId);
    if (blastKey) base = generateForSkillKey(blastKey, effectiveYear, rng);
  }

  if (!base) return null;
  return {
    ...base,
    slotReason: slot.reason,
    reviewKey:
      slot.kind === "mtc_fact" || slot.kind === "word" || slot.kind === "phonics_grapheme"
        ? slot.key
        : undefined,
    slotSkillId: slot.skillId,
  };
}

/**
 * Generates an adaptive Smart Blast round from server-planned `SmartSlot[]`.
 * Ensures a welcoming first question (preferring confidence/warm-up/focus over cold hard gaps).
 */
export function buildSmartBlast(
  defaultYear: BlastYear,
  slots: readonly SmartSlot[],
  count = 10,
  rng: () => number = cryptoRng
): SmartBlastItem[] {
  const out: SmartBlastItem[] = [];
  const seen = new Set<string>();

  for (const slot of slots) {
    if (out.length >= count) break;
    const item = slotToSmartItem(slot, defaultYear, rng);
    if (!item) continue;
    const sig = itemPromptSignature(item);
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push(item);
  }

  if (out.length < count) {
    for (const fallback of buildDailyBlast(defaultYear, rng)) {
      if (out.length >= count) break;
      const sig = itemPromptSignature(fallback);
      if (seen.has(sig)) continue;
      seen.add(sig);
      out.push(fallback);
    }
  }

  // Move one confidence or step-back warm-up to index 0 so pupils start smoothly.
  const warmIdx = out.findIndex(
    (it) => it.slotReason === "confidence" || it.slotReason === "step_back"
  );
  if (warmIdx > 0) {
    const [warm] = out.splice(warmIdx, 1);
    out.unshift(warm);
  }

  return out.slice(0, count);
}

/**
 * Produces an anonymous Leitner review outcome from a checked Blast/Mini-Burst item.
 */
export function extractReviewOutcome(
  item: SmartBlastItem,
  year: BlastYear,
  correct: boolean,
  elapsedMs?: number
): ReviewOutcomeInput | null {
  if (item.kind === "times_table") {
    const lo = Math.min(item.left, item.right);
    const hi = Math.max(item.left, item.right);
    return {
      itemKey: `mtc:${lo}x${hi}`,
      subject: "mtc",
      yearGroup: year,
      correct,
      elapsedMs,
    };
  }
  if (item.kind === "spelling") {
    const clean = item.entry.word.trim().toLowerCase().replace(/[^a-z'-]/g, "");
    if (!clean) return null;
    return {
      itemKey: `word:y${item.year}:${clean}`,
      subject: "words",
      yearGroup: item.year,
      correct,
      elapsedMs,
    };
  }
  if (item.kind === "phonics" && item.word.graphemes.length > 0) {
    const g = item.word.graphemes[item.word.graphemes.length - 1].toLowerCase().replace(/[^a-z]/g, "");
    if (!g) return null;
    return {
      itemKey: `phonics:${g}`,
      subject: "phonics",
      yearGroup: year,
      correct,
      elapsedMs,
    };
  }
  if (item.reviewKey) {
    const subject: SkillSubject =
      item.kind === "y6_gps" ? "gps" : item.kind === "y6_maths" ? "maths" : "blast";
    return {
      itemKey: item.reviewKey,
      subject,
      yearGroup: year,
      correct,
      elapsedMs,
    };
  }
  return null;
}
