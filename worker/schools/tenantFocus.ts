import { getLondonParts } from "./tenantCalendar";
import {
  canAccessClass,
  noStoreJson,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

const DEFAULT_MONTHLY_TARGET = 250;
const SKILL_ID_RE = /^[a-z0-9._-]{2,64}$/;

export interface ClassFocusState {
  classId: string;
  monthlyTarget: number;
  currentMonthKey: string;
  monthRounds: number;
  monthHarvests: number;
  monthTotal: number;
  weeklyFocus: {
    skillId: string;
    label: string;
    startsAt: number;
  } | null;
  boostUntil: number | null;
  pupilCompletion: Record<string, boolean>;
}

export function loadClassFocusState(sql: SqlAdapter, classId: string, now = Date.now()): ClassFocusState {
  const london = getLondonParts(now);
  const focusRows = sql
    .exec<{
      monthly_target: number;
      focus_skill_id: string | null;
      focus_label: string | null;
      focus_starts_at: number | null;
      boost_until: number | null;
    }>(
      "SELECT monthly_target, focus_skill_id, focus_label, focus_starts_at, boost_until FROM class_focus WHERE class_id = ?",
      classId
    )
    .toArray();
  const row = focusRows[0];
  const monthlyTarget = row ? Number(row.monthly_target) : DEFAULT_MONTHLY_TARGET;
  const boostUntil = row?.boost_until && Number(row.boost_until) > now ? Number(row.boost_until) : null;
  const weeklyFocus =
    row?.focus_skill_id && row.focus_starts_at
      ? {
          skillId: row.focus_skill_id,
          label: row.focus_label ?? row.focus_skill_id,
          startsAt: Number(row.focus_starts_at),
        }
      : null;

  const totalsRows = sql
    .exec<{ rounds: number | null; harvests: number | null }>(
      `SELECT
         SUM(CASE WHEN harvest_count = 0 THEN 1 ELSE 0 END) AS rounds,
         COALESCE(SUM(harvest_count), 0) AS harvests
       FROM pupil_reward_events
       WHERE class_id = ? AND month_key = ?`,
      classId,
      london.monthKey
    )
    .toArray();

  const monthRounds = Number(totalsRows[0]?.rounds ?? 0);
  const monthHarvests = Number(totalsRows[0]?.harvests ?? 0);

  const pupilCompletion: Record<string, boolean> = {};
  if (weeklyFocus) {
    const classPupils = sql
      .exec<{ id: string }>("SELECT id FROM pupils WHERE class_id = ? AND active = 1", classId)
      .toArray();
    for (const p of classPupils) {
      pupilCompletion[p.id] = false;
    }
    const doneRows = sql
      .exec<{ pupil_id: string }>(
        `SELECT DISTINCT b.pupil_id
         FROM attempt_batches b
         JOIN pupils p ON p.id = b.pupil_id
         WHERE p.class_id = ? AND p.active = 1 AND b.skill_id = ? AND b.created_at >= ?`,
        classId,
        weeklyFocus.skillId,
        weeklyFocus.startsAt
      )
      .toArray();
    for (const r of doneRows) {
      pupilCompletion[r.pupil_id] = true;
    }
  }

  return {
    classId,
    monthlyTarget,
    currentMonthKey: london.monthKey,
    monthRounds,
    monthHarvests,
    monthTotal: monthRounds + monthHarvests,
    weeklyFocus,
    boostUntil,
    pupilCompletion,
  };
}

export async function handleFocusRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  if (url.pathname !== "/api/school/staff/focus") {
    return null;
  }

  if (request.method === "GET") {
    const classId = url.searchParams.get("classId")?.trim() ?? "";
    if (!classId || classId === "all") {
      return noStoreJson({ error: "A specific classId is required." }, 400);
    }
    if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }
    return noStoreJson(loadClassFocusState(sql, classId));
  }

  if (request.method === "PUT") {
    const body = await readJsonBody<{
      classId?: unknown;
      monthlyTarget?: unknown;
      focusSkillId?: unknown;
      focusLabel?: unknown;
      clearFocus?: unknown;
      activateClassBoost?: unknown;
      clearBoost?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const classId = typeof body.classId === "string" ? body.classId.trim() : "";
    if (!classId || classId === "all") {
      return noStoreJson({ error: "classId is required." }, 400);
    }
    if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }

    const exists = sql
      .exec<{ id: string }>("SELECT id FROM classes WHERE id = ? AND archived = 0", classId)
      .toArray();
    if (exists.length === 0) {
      return noStoreJson({ error: "Class not found." }, 404);
    }

    const existing = sql
      .exec<{
        monthly_target: number;
        focus_skill_id: string | null;
        focus_label: string | null;
        focus_starts_at: number | null;
        boost_until: number | null;
      }>(
        "SELECT monthly_target, focus_skill_id, focus_label, focus_starts_at, boost_until FROM class_focus WHERE class_id = ?",
        classId
      )
      .toArray()[0];

    const now = Date.now();
    let nextTarget = existing ? Number(existing.monthly_target) : DEFAULT_MONTHLY_TARGET;
    let nextSkillId = existing?.focus_skill_id ?? null;
    let nextLabel = existing?.focus_label ?? null;
    let nextStartsAt = existing?.focus_starts_at ? Number(existing.focus_starts_at) : null;
    let nextBoostUntil = existing?.boost_until ? Number(existing.boost_until) : null;

    if (body.monthlyTarget !== undefined) {
      const target = Number(body.monthlyTarget);
      if (!Number.isInteger(target) || target < 20 || target > 10_000) {
        return noStoreJson({ error: "monthlyTarget must be between 20 and 10000." }, 400);
      }
      nextTarget = target;
    }

    if (body.clearFocus === true) {
      nextSkillId = null;
      nextLabel = null;
      nextStartsAt = null;
    } else if (typeof body.focusSkillId === "string" && body.focusSkillId.trim()) {
      const skillId = body.focusSkillId.trim().toLowerCase();
      if (!SKILL_ID_RE.test(skillId)) {
        return noStoreJson({ error: "Invalid focusSkillId." }, 400);
      }
      nextSkillId = skillId;
      nextLabel =
        typeof body.focusLabel === "string" && body.focusLabel.trim()
          ? body.focusLabel.trim().slice(0, 80)
          : skillId;
      nextStartsAt = now;
    }

    if (body.clearBoost === true) {
      nextBoostUntil = null;
    } else if (body.activateClassBoost === true) {
      nextBoostUntil = now + 60 * 60_000;
    }

    sql.exec(
      `INSERT INTO class_focus (class_id, monthly_target, focus_skill_id, focus_label, focus_starts_at, boost_until, updated_by, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(class_id) DO UPDATE SET
         monthly_target = excluded.monthly_target,
         focus_skill_id = excluded.focus_skill_id,
         focus_label = excluded.focus_label,
         focus_starts_at = excluded.focus_starts_at,
         boost_until = excluded.boost_until,
         updated_by = excluded.updated_by,
         updated_at = excluded.updated_at`,
      classId,
      nextTarget,
      nextSkillId,
      nextLabel,
      nextStartsAt,
      nextBoostUntil,
      staff.email,
      now
    );

    return noStoreJson(loadClassFocusState(sql, classId, now));
  }

  return noStoreJson({ error: "Method not allowed" }, 405);
}
