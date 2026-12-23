import { formatSkillLabel } from "../../src/shared/curriculumSkills";
import { authenticatePupil } from "./tenantPupil";
import {
  clearPupilSessionCookie,
  noStoreJson,
  type SqlAdapter,
} from "./tenantSchema";

export interface ReviewOutcomeInput {
  itemKey: string;
  subject: string;
  yearGroup: number;
  correct: boolean;
  elapsedMs?: number;
}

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

export interface RecommendedMtcPair {
  a: number;
  b: number;
  status: "missed" | "slow";
}

export interface SmartSessionPlan {
  slots: SmartSlot[];
  recommendedMtcPairs: RecommendedMtcPair[];
  summary: {
    dueReviewCount: number;
    weakSkillCount: number;
    freshnessCount: number;
    hasWeeklyFocus: boolean;
    weeklyFocusLabel: string | null;
  };
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Leitner intervals: Box 1 = 20h, Box 2 = 3d, Box 3 = 7d, Box 4 = 21d, Box 5 = 45d */
const BOX_INTERVALS_MS: Readonly<Record<number, number>> = {
  1: 20 * HOUR_MS,
  2: 3 * DAY_MS,
  3: 7 * DAY_MS,
  4: 21 * DAY_MS,
  5: 45 * DAY_MS,
};

const MTC_FAST_SUSPECT_MS = 400;
const MTC_SLOW_MS = 4200;
const ROUND_MASH_AVG_MS = 500;
const FRESHNESS_DAYS_MS = 21 * DAY_MS;
const MIN_ATTEMPTS_FOR_SKILL_PLAN = 3;

const ALLOWED_SUBJECTS = new Set([
  "maths",
  "words",
  "phonics",
  "gps",
  "reading",
  "mtc",
  "blast",
  "elevenplus",
  "explore",
]);

function intervalForBox(box: number): number {
  const clamped = Math.min(5, Math.max(1, Math.round(box)));
  return BOX_INTERVALS_MS[clamped] ?? 20 * HOUR_MS;
}

function sanitizeItemKey(raw: string): string | null {
  const trimmed = raw.trim().toLowerCase().slice(0, 80);
  if (trimmed.length < 2) return null;
  if (!/^[a-z0-9:._-]+$/.test(trimmed)) return null;
  return trimmed;
}

export function formatReviewItemLabel(itemKey: string): string {
  const mtc = /^mtc:(\d{1,2})x(\d{1,2})$/.exec(itemKey);
  if (mtc) return `${mtc[1]} × ${mtc[2]}`;
  const word = /^word:y\d:([a-z'-]+)$/.exec(itemKey);
  if (word) return word[1];
  const ph = /^phonics:([a-z]+)$/.exec(itemKey);
  if (ph) return `/${ph[1]}/`;
  return itemKey.replace(/[:_.-]+/g, " ").trim();
}

function parseRecentEntries(
  raw: string
): Array<{ c: number; t: number; at: number; m?: string; ctx?: string }> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (e): e is { c: number; t: number; at: number; m?: string; ctx?: string } =>
        Boolean(e) &&
        typeof e === "object" &&
        Number.isFinite(Number((e as Record<string, unknown>).c)) &&
        Number.isFinite(Number((e as Record<string, unknown>).t))
    );
  } catch {
    return [];
  }
}

function parseReviewItemToSlot(
  row: { item_key: string; subject: string; year_group: number },
  reason: SmartSlotReason
): SmartSlot {
  const mtc = /^mtc:(\d{1,2})x(\d{1,2})$/.exec(row.item_key);
  if (mtc) {
    const a = Math.min(12, Math.max(1, Number(mtc[1])));
    const b = Math.min(12, Math.max(1, Number(mtc[2])));
    return {
      kind: "mtc_fact",
      key: `mtc:${Math.min(a, b)}x${Math.max(a, b)}`,
      skillId: `mtc.table.${Math.max(a, b)}`,
      subject: "mtc",
      yearGroup: Number(row.year_group),
      reason,
      label: `${a} × ${b}`,
      a,
      b,
    };
  }
  const word = /^word:y([0-6]):([a-z-]+)$/.exec(row.item_key);
  if (word) {
    const yr = Number(word[1]);
    return {
      kind: "word",
      key: row.item_key,
      skillId: `words.y${yr}.practice`,
      subject: "words",
      yearGroup: yr,
      reason,
      label: word[2],
      word: word[2],
    };
  }
  const ph = /^phonics:([a-z]+)$/.exec(row.item_key);
  if (ph) {
    return {
      kind: "phonics_grapheme",
      key: row.item_key,
      skillId: `phonics.${ph[1]}`,
      subject: "phonics",
      yearGroup: Number(row.year_group),
      reason,
      label: `/${ph[1]}/`,
      grapheme: ph[1],
    };
  }
  return {
    kind: "skill",
    key: row.item_key,
    skillId: row.item_key,
    subject: row.subject,
    yearGroup: Number(row.year_group),
    reason,
    label: formatSkillLabel(row.item_key),
  };
}

/**
 * Updates the pupil's Leitner spaced-repetition queue with anti-cheating & parent-help guardrails:
 * 1. Home Mastery Ceiling: home answers can promote only up to Box 3; school answers confirm Box 4-5.
 * 2. Button-mashing filter: whole-round avgMs < 500ms blocks mastery promotions.
 * 3. Speed recall guardrail: fast suspect (<400ms) never promotes; slow MTC (>4200ms) stays capped at Box 2.
 */
export function upsertReviewOutcomes(
  sql: SqlAdapter,
  pupilId: string,
  outcomes: readonly ReviewOutcomeInput[],
  context: "school" | "home",
  roundAvgMs: number | null,
  now = Date.now()
): void {
  const isRoundMashing = roundAvgMs !== null && roundAvgMs > 0 && roundAvgMs < ROUND_MASH_AVG_MS;
  const maxBox = context === "home" ? 3 : 5;

  for (const raw of outcomes.slice(0, 60)) {
    const itemKey = sanitizeItemKey(raw.itemKey);
    if (!itemKey) continue;
    const subject = ALLOWED_SUBJECTS.has(raw.subject) ? raw.subject : "blast";
    const yearGroup = Math.min(6, Math.max(0, Math.round(Number(raw.yearGroup) || 0)));
    const elapsedMs =
      typeof raw.elapsedMs === "number" && Number.isFinite(raw.elapsedMs) && raw.elapsedMs >= 0
        ? raw.elapsedMs
        : undefined;

    const prev = sql
      .exec<{ box: number; wrong_count: number; streak: number }>(
        "SELECT box, wrong_count, streak FROM pupil_review_items WHERE pupil_id = ? AND item_key = ?",
        pupilId,
        itemKey
      )
      .toArray()[0];

    if (!raw.correct) {
      const nextWrong = (prev ? Number(prev.wrong_count) : 0) + 1;
      sql.exec(
        `INSERT INTO pupil_review_items (pupil_id, item_key, subject, year_group, box, due_at, wrong_count, streak, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, ?, 0, ?)
         ON CONFLICT(pupil_id, item_key) DO UPDATE SET
           box = 1,
           due_at = excluded.due_at,
           wrong_count = excluded.wrong_count,
           streak = 0,
           updated_at = excluded.updated_at`,
        pupilId,
        itemKey,
        subject,
        yearGroup,
        now + intervalForBox(1),
        nextWrong,
        now
      );
      continue;
    }

    // Correct answer: enforce anti-mashing and speed-recall guardrails.
    const isSuspectFast =
      elapsedMs !== undefined && elapsedMs > 0 && elapsedMs < MTC_FAST_SUSPECT_MS;
    if (isRoundMashing || isSuspectFast) {
      continue;
    }

    const isSlowMtc =
      itemKey.startsWith("mtc:") && elapsedMs !== undefined && elapsedMs > MTC_SLOW_MS;

    if (isSlowMtc) {
      const cappedBox = Math.min(prev ? Number(prev.box) : 1, 2);
      sql.exec(
        `INSERT INTO pupil_review_items (pupil_id, item_key, subject, year_group, box, due_at, wrong_count, streak, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
         ON CONFLICT(pupil_id, item_key) DO UPDATE SET
           box = ?,
           due_at = excluded.due_at,
           streak = 0,
           updated_at = excluded.updated_at`,
        pupilId,
        itemKey,
        subject,
        yearGroup,
        cappedBox,
        now + intervalForBox(1),
        prev ? Number(prev.wrong_count) : 0,
        now,
        cappedBox
      );
      continue;
    }

    // First time seeing this item and answered cleanly right: don't clutter queue.
    if (!prev) continue;

    const prevBox = Number(prev.box);
    const nextBox = Math.min(maxBox, prevBox + 1);
    const nextStreak = Number(prev.streak) + 1;
    // If home attempt hits Box 3 ceiling, schedule a short confirmation check rather than long deferral.
    const dueInterval =
      context === "home" && nextBox === 3 && prevBox >= 3
        ? 2 * DAY_MS
        : intervalForBox(nextBox);

    sql.exec(
      `UPDATE pupil_review_items
       SET box = ?, due_at = ?, streak = ?, updated_at = ?
       WHERE pupil_id = ? AND item_key = ?`,
      nextBox,
      now + dueInterval,
      nextStreak,
      now,
      pupilId,
      itemKey
    );
  }
}

export function syncMtcFactsToReview(
  sql: SqlAdapter,
  pupilId: string,
  mtcFacts: ReadonlyArray<{ a: number; b: number; correct: number; total: number; totalMs: number }>,
  yearGroup: number,
  context: "school" | "home",
  roundAvgMs: number | null,
  now = Date.now()
): void {
  const outcomes: ReviewOutcomeInput[] = mtcFacts.map((f) => {
    const lo = Math.min(f.a, f.b);
    const hi = Math.max(f.a, f.b);
    return {
      itemKey: `mtc:${lo}x${hi}`,
      subject: "mtc",
      yearGroup,
      correct: f.correct === f.total,
      elapsedMs: f.total > 0 ? f.totalMs / f.total : undefined,
    };
  });
  if (outcomes.length > 0) {
    upsertReviewOutcomes(sql, pupilId, outcomes, context, roundAvgMs, now);
  }
}

/**
 * Computes home vs school accuracy divergence for teachers (Staff Portal only, never shown to pupils).
 */
export function computeHomeSchoolDivergence(
  sql: SqlAdapter,
  pupilId: string,
  sinceMs: number
): {
  schoolPct: number | null;
  homePct: number | null;
  schoolRounds: number;
  homeRounds: number;
  homeSchoolDivergence: boolean;
} {
  const rows = sql
    .exec<{ correct: number; total: number; context: string }>(
      "SELECT correct, total, context FROM attempt_batches WHERE pupil_id = ? AND created_at >= ?",
      pupilId,
      sinceMs
    )
    .toArray();

  let schoolC = 0;
  let schoolT = 0;
  let homeC = 0;
  let homeT = 0;
  let schoolRounds = 0;
  let homeRounds = 0;

  for (const r of rows) {
    const c = Number(r.correct);
    const t = Number(r.total);
    if (r.context === "home") {
      homeC += c;
      homeT += t;
      homeRounds += 1;
    } else {
      schoolC += c;
      schoolT += t;
      schoolRounds += 1;
    }
  }

  const schoolPct = schoolT > 0 ? Math.round((schoolC / schoolT) * 100) : null;
  const homePct = homeT > 0 ? Math.round((homeC / homeT) * 100) : null;
  const homeSchoolDivergence =
    schoolRounds >= 2 &&
    homeRounds >= 2 &&
    schoolRounds + homeRounds >= 3 &&
    schoolPct !== null &&
    homePct !== null &&
    homePct - schoolPct >= 25;

  return { schoolPct, homePct, schoolRounds, homeRounds, homeSchoolDivergence };
}

/**
 * Builds a balanced 70/30 Smart Session plan:
 *  - Priority 1: Unfinished teacher Weekly Focus
 *  - Priority 2: Overdue Leitner spaced-repetition items + slow/missed MTC facts
 *  - Priority 3: Red/Amber heatmap skills (in-school 2x weighted; <45% triggers Year-1 step-back)
 *  - Priority 4: 30% confidence builders & 21+ day freshness checks
 */
export function buildSmartSessionPlan(
  sql: SqlAdapter,
  pupil: { id: string; classId: string; yearGroup: number },
  requestedCount = 10,
  now = Date.now()
): SmartSessionPlan {
  const count = Math.min(15, Math.max(3, Math.round(requestedCount) || 10));
  const isMini = count <= 3;

  // 1. Weekly Focus check
  const focusRow = sql
    .exec<{ focus_skill_id: string | null; focus_label: string | null; focus_starts_at: number | null }>(
      "SELECT focus_skill_id, focus_label, focus_starts_at FROM class_focus WHERE class_id = ?",
      pupil.classId
    )
    .toArray()[0];

  let activeFocus: { skillId: string; label: string } | null = null;
  if (focusRow?.focus_skill_id && focusRow.focus_starts_at) {
    const doneCnt = sql
      .exec<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM attempt_batches WHERE pupil_id = ? AND skill_id = ? AND created_at >= ?",
        pupil.id,
        focusRow.focus_skill_id,
        Number(focusRow.focus_starts_at)
      )
      .toArray()[0];
    if (Number(doneCnt?.cnt ?? 0) === 0) {
      activeFocus = {
        skillId: focusRow.focus_skill_id,
        label: focusRow.focus_label ?? formatSkillLabel(focusRow.focus_skill_id),
      };
    }
  }

  // 2. Due spaced-repetition items + MTC red/slow facts
  const dueRows = sql
    .exec<{ item_key: string; subject: string; year_group: number; box: number; wrong_count: number }>(
      `SELECT item_key, subject, year_group, box, wrong_count
       FROM pupil_review_items
       WHERE pupil_id = ? AND due_at <= ?
       ORDER BY box ASC, wrong_count DESC, due_at ASC
       LIMIT 16`,
      pupil.id,
      now
    )
    .toArray();

  const mtcRows = sql
    .exec<{ fact_a: number; fact_b: number; attempts: number; correct: number; total_ms: number }>(
      `SELECT fact_a, fact_b, attempts, correct, total_ms
       FROM pupil_mtc_facts
       WHERE pupil_id = ? AND attempts >= 1`,
      pupil.id
    )
    .toArray();

  const recommendedMtcPairs: RecommendedMtcPair[] = [];
  const seenMtcKeys = new Set<string>();
  const dueSlotPool: SmartSlot[] = [];
  const seenKeys = new Set<string>();

  for (const r of dueRows) {
    const slot = parseReviewItemToSlot(r, "review");
    if (!seenKeys.has(slot.key)) {
      seenKeys.add(slot.key);
      dueSlotPool.push(slot);
    }
    if (slot.kind === "mtc_fact" && slot.a && slot.b) {
      const mk = `${Math.min(slot.a, slot.b)}x${Math.max(slot.a, slot.b)}`;
      if (!seenMtcKeys.has(mk)) {
        seenMtcKeys.add(mk);
        recommendedMtcPairs.push({ a: slot.a, b: slot.b, status: "missed" });
      }
    }
  }

  for (const mf of mtcRows) {
    const attempts = Number(mf.attempts);
    const correct = Number(mf.correct);
    const avgMs = attempts > 0 ? Number(mf.total_ms) / attempts : 0;
    const isMissed = correct / attempts < 0.8;
    const isSlow = avgMs > MTC_SLOW_MS;
    if (!isMissed && !isSlow) continue;
    const lo = Math.min(Number(mf.fact_a), Number(mf.fact_b));
    const hi = Math.max(Number(mf.fact_a), Number(mf.fact_b));
    const mk = `${lo}x${hi}`;
    if (!seenMtcKeys.has(mk)) {
      seenMtcKeys.add(mk);
      recommendedMtcPairs.push({ a: lo, b: hi, status: isMissed ? "missed" : "slow" });
    }
    const itemKey = `mtc:${mk}`;
    if (!seenKeys.has(itemKey)) {
      seenKeys.add(itemKey);
      dueSlotPool.push({
        kind: "mtc_fact",
        key: itemKey,
        skillId: `mtc.table.${hi}`,
        subject: "mtc",
        yearGroup: pupil.yearGroup,
        reason: "review",
        label: `${lo} × ${hi}`,
        a: lo,
        b: hi,
      });
    }
  }

  // 3. Skill rollups with 2× in-school weighting & freshness tracking
  const rollupRows = sql
    .exec<{
      skill_id: string;
      subject: string;
      year_group: number;
      total_attempts: number;
      total_correct: number;
      recent_json: string;
      updated_at: number;
    }>(
      `SELECT skill_id, subject, year_group, total_attempts, total_correct, recent_json, updated_at
       FROM pupil_skill_rollup
       WHERE pupil_id = ?`,
      pupil.id
    )
    .toArray();

  const weakSkills: Array<{ skillId: string; subject: string; yearGroup: number; pct: number }> = [];
  const freshnessSkills: Array<{ skillId: string; subject: string; yearGroup: number; lastAt: number }> = [];
  const confidenceSkills: Array<{ skillId: string; subject: string; yearGroup: number; lastAt: number }> = [];

  for (const row of rollupRows) {
    const totalAttempts = Number(row.total_attempts);
    if (totalAttempts < MIN_ATTEMPTS_FOR_SKILL_PLAN) continue;

    const recent = parseRecentEntries(row.recent_json);
    let weightedCorrect = 0;
    let weightedTotal = 0;
    let hasSchoolConfirm = false;
    let lastAt = Number(row.updated_at) || 0;

    if (recent.length > 0) {
      for (let i = 0; i < recent.length; i += 1) {
        const e = recent[i];
        const ctxWeight = e.ctx === "school" ? 2 : 1;
        const w = (1 + i * 0.25) * ctxWeight;
        weightedCorrect += Number(e.c) * w;
        weightedTotal += Number(e.t) * w;
        if (Number(e.at) > lastAt) lastAt = Number(e.at);
        if (e.ctx === "school" && Number(e.t) > 0 && Number(e.c) / Number(e.t) >= 0.8) {
          hasSchoolConfirm = true;
        }
      }
    } else {
      weightedCorrect = Number(row.total_correct);
      weightedTotal = totalAttempts;
    }

    const pct = weightedTotal > 0 ? Math.round((weightedCorrect / weightedTotal) * 100) : 0;
    const yr = Number(row.year_group);

    // Home-only <85% without an in-school confirmation stays in the gentle review pool.
    if (pct < 80 || (!hasSchoolConfirm && pct < 85)) {
      weakSkills.push({ skillId: row.skill_id, subject: row.subject, yearGroup: yr, pct });
    } else if (now - lastAt >= FRESHNESS_DAYS_MS) {
      freshnessSkills.push({ skillId: row.skill_id, subject: row.subject, yearGroup: yr, lastAt });
    } else {
      confidenceSkills.push({ skillId: row.skill_id, subject: row.subject, yearGroup: yr, lastAt });
    }
  }

  weakSkills.sort((a, b) => a.pct - b.pct);
  freshnessSkills.sort((a, b) => a.lastAt - b.lastAt);
  confidenceSkills.sort((a, b) => b.lastAt - a.lastAt);

  // Assemble slots honoring ~70% targeted / ~30% confidence & freshness mix
  const slots: SmartSlot[] = [];
  const targetCap = isMini ? count : Math.max(1, Math.round(count * 0.7));

  if (activeFocus) {
    const focusMax = isMini ? 1 : 2;
    for (let i = 0; i < focusMax && slots.length < targetCap; i += 1) {
      slots.push({
        kind: "skill",
        key: `focus:${activeFocus.skillId}:${i}`,
        skillId: activeFocus.skillId,
        subject: activeFocus.skillId.split(".")[0] || "maths",
        yearGroup: pupil.yearGroup,
        reason: "focus",
        label: activeFocus.label,
      });
    }
  }

  const reviewMax = isMini ? 2 : 3;
  for (let i = 0; i < dueSlotPool.length && i < reviewMax && slots.length < targetCap; i += 1) {
    slots.push(dueSlotPool[i]);
  }

  const gapMax = isMini ? 1 : 3;
  for (let i = 0; i < weakSkills.length && i < gapMax && slots.length < targetCap; i += 1) {
    const wk = weakSkills[i];
    const shouldStepBack = wk.pct < 45 && wk.yearGroup > 1;
    slots.push({
      kind: "skill",
      key: `gap:${wk.skillId}`,
      skillId: wk.skillId,
      subject: wk.subject,
      yearGroup: wk.yearGroup,
      ...(shouldStepBack ? { stepBackYear: wk.yearGroup - 1 } : {}),
      reason: shouldStepBack ? "step_back" : "gap",
      label: formatSkillLabel(wk.skillId),
    });
  }

  // Remaining slots (~30% on 10-Q rounds): freshness checks first, then confidence builders
  const boosterPool: SmartSlot[] = [
    ...freshnessSkills.map((f) => ({
      kind: "skill" as const,
      key: `fresh:${f.skillId}`,
      skillId: f.skillId,
      subject: f.subject,
      yearGroup: f.yearGroup,
      reason: "freshness" as const,
      label: formatSkillLabel(f.skillId),
    })),
    ...confidenceSkills.map((c) => ({
      kind: "skill" as const,
      key: `conf:${c.skillId}`,
      skillId: c.skillId,
      subject: c.subject,
      yearGroup: c.yearGroup,
      reason: "confidence" as const,
      label: formatSkillLabel(c.skillId),
    })),
  ];

  for (const b of boosterPool) {
    if (slots.length >= count) break;
    slots.push(b);
  }

  return {
    slots: slots.slice(0, count),
    recommendedMtcPairs: recommendedMtcPairs.slice(0, 25),
    summary: {
      dueReviewCount: dueRows.length,
      weakSkillCount: weakSkills.length,
      freshnessCount: freshnessSkills.length,
      hasWeeklyFocus: Boolean(activeFocus),
      weeklyFocusLabel: activeFocus?.label ?? null,
    },
  };
}

export async function handleLearningRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (url.pathname !== "/api/school/pupil/smart-session" || request.method !== "GET") {
    return null;
  }

  const auth = await authenticatePupil(request, sql);
  if (auth.status === "timed_out") {
    return noStoreJson(
      { error: "Session timed out. Please sign in again.", idleTimeout: true },
      401,
      { "Set-Cookie": clearPupilSessionCookie(isSecure) }
    );
  }
  if (auth.status === "missing") {
    return noStoreJson({ error: "Not signed in." }, 401);
  }

  const countParam = Number(url.searchParams.get("count") ?? "10");
  const summaryOnly = url.searchParams.get("summaryOnly") === "1";
  const plan = buildSmartSessionPlan(sql, auth.pupil, countParam, Date.now());

  if (summaryOnly) {
    return noStoreJson({
      summary: plan.summary,
      recommendedMtcPairs: plan.recommendedMtcPairs,
    });
  }

  return noStoreJson(plan);
}
