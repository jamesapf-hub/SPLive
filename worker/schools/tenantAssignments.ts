import { getLondonParts, isValidIsoDate } from "./tenantCalendar";
import {
  canAccessClass,
  canEditClassPupils,
  noStoreJson,
  readFeatureFlags,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

const VALID_SUBJECTS = new Set(["maths", "words", "phonics", "gps", "reading", "mtc", "blast"]);
const SKILL_ID_RE = /^[a-z0-9._*-]{1,64}$/;

export type AssignmentRow = {
  id: string;
  class_id: string;
  title: string;
  subject: string;
  skill_id: string;
  target_rounds: number;
  week_start_iso: string;
  due_iso: string | null;
  archived: number;
  created_by: string;
  created_at: number;
};

export function isoToUtcStartMs(isoDate: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return Date.now() - 7 * 86_400_000;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 0, 0, 0);
}

function countMatches(
  batches: Array<{ pupil_id: string; subject: string; skill_id: string; created_at: number }>,
  pupilId: string,
  assignment: Pick<AssignmentRow, "subject" | "skill_id" | "week_start_iso">
): number {
  const startMs = isoToUtcStartMs(assignment.week_start_iso);
  let count = 0;
  for (const b of batches) {
    if (b.pupil_id !== pupilId) continue;
    if (Number(b.created_at) < startMs) continue;
    if (assignment.skill_id === "*" || assignment.skill_id === "") {
      if (b.subject === assignment.subject) count += 1;
    } else if (b.skill_id === assignment.skill_id || (b.subject === assignment.subject && b.skill_id.startsWith(assignment.skill_id))) {
      count += 1;
    }
  }
  return count;
}

export function getPupilAssignedTasks(
  sql: SqlAdapter,
  pupilId: string,
  classId: string,
  flagsHeader?: string | null
) {
  const flags = readFeatureFlags(sql, flagsHeader);
  if (!flags.assignedTasks) return [];

  const rows = sql
    .exec<AssignmentRow>(
      "SELECT * FROM class_assignments WHERE class_id = ? AND archived = 0 ORDER BY week_start_iso DESC, created_at DESC LIMIT 12",
      classId
    )
    .toArray();
  if (rows.length === 0) return [];

  const earliestMs = Math.min(...rows.map((r) => isoToUtcStartMs(r.week_start_iso)));
  const batches = sql
    .exec<{ pupil_id: string; subject: string; skill_id: string; created_at: number }>(
      "SELECT pupil_id, subject, skill_id, created_at FROM attempt_batches WHERE pupil_id = ? AND created_at >= ?",
      pupilId,
      earliestMs
    )
    .toArray();

  return rows.map((r) => {
    const completedRounds = countMatches(batches, pupilId, r);
    const targetRounds = Number(r.target_rounds);
    return {
      id: r.id,
      title: r.title,
      subject: r.subject,
      skillId: r.skill_id,
      targetRounds,
      completedRounds,
      done: completedRounds >= targetRounds,
      weekStartIso: r.week_start_iso,
      dueIso: r.due_iso,
    };
  });
}

export async function handleAssignmentsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/school/staff/assignments")) {
    return null;
  }

  const flags = readFeatureFlags(sql, request.headers.get("X-School-Feature-Flags"));
  if (!flags.assignedTasks) {
    return noStoreJson({ error: "Assigned tasks are disabled for this school." }, 403);
  }

  if (url.pathname === "/api/school/staff/assignments" && request.method === "GET") {
    const classId = url.searchParams.get("classId")?.trim() ?? "";
    if (!classId) return noStoreJson({ error: "classId is required." }, 400);
    if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }

    const assignments = sql
      .exec<AssignmentRow>(
        "SELECT * FROM class_assignments WHERE class_id = ? AND archived = 0 ORDER BY week_start_iso DESC, created_at DESC LIMIT 20",
        classId
      )
      .toArray();

    const pupils = sql
      .exec<{ id: string; handle: string }>(
        "SELECT id, handle FROM pupils WHERE class_id = ? AND active = 1 ORDER BY handle ASC",
        classId
      )
      .toArray();

    const pupilIds = pupils.map((p) => p.id);
    let batches: Array<{ pupil_id: string; subject: string; skill_id: string; created_at: number }> = [];
    if (assignments.length > 0 && pupilIds.length > 0) {
      const earliestMs = Math.min(...assignments.map((r) => isoToUtcStartMs(r.week_start_iso)));
      const placeholders = pupilIds.map(() => "?").join(",");
      batches = sql
        .exec<{ pupil_id: string; subject: string; skill_id: string; created_at: number }>(
          `SELECT pupil_id, subject, skill_id, created_at FROM attempt_batches WHERE pupil_id IN (${placeholders}) AND created_at >= ?`,
          ...pupilIds,
          earliestMs
        )
        .toArray();
    }

    const serialized = assignments.map((a) => ({
      id: a.id,
      classId: a.class_id,
      title: a.title,
      subject: a.subject,
      skillId: a.skill_id,
      targetRounds: Number(a.target_rounds),
      weekStartIso: a.week_start_iso,
      dueIso: a.due_iso,
      createdAt: Number(a.created_at),
    }));

    const matrix = pupils.map((p) => {
      const progress: Record<string, { completed: number; target: number; done: boolean }> = {};
      for (const a of assignments) {
        const completed = countMatches(batches, p.id, a);
        const target = Number(a.target_rounds);
        progress[a.id] = { completed, target, done: completed >= target };
      }
      return { id: p.id, handle: p.handle, progress };
    });

    return noStoreJson({ assignments: serialized, pupils: matrix });
  }

  if (url.pathname === "/api/school/staff/assignments" && request.method === "POST") {
    const body = await readJsonBody<{
      classId?: unknown;
      title?: unknown;
      subject?: unknown;
      skillId?: unknown;
      targetRounds?: unknown;
      weekStartIso?: unknown;
      dueIso?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const classId = typeof body.classId === "string" ? body.classId.trim() : "";
    if (!classId || !canEditClassPupils(staff, classId)) {
      return noStoreJson({ error: "You cannot assign tasks to this class." }, 403);
    }

    const title = typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
    const subject = typeof body.subject === "string" ? body.subject.trim() : "";
    const skillId = typeof body.skillId === "string" && body.skillId.trim() ? body.skillId.trim() : "*";
    const targetRounds = Number(body.targetRounds ?? 1);
    const weekStartIso =
      typeof body.weekStartIso === "string" && isValidIsoDate(body.weekStartIso)
        ? body.weekStartIso
        : getLondonParts(Date.now()).mondayIso;
    const dueIso =
      typeof body.dueIso === "string" && isValidIsoDate(body.dueIso) ? body.dueIso : null;

    if (title.length < 2) return noStoreJson({ error: "Enter a short task title." }, 400);
    if (!VALID_SUBJECTS.has(subject)) return noStoreJson({ error: "Invalid subject." }, 400);
    if (!SKILL_ID_RE.test(skillId)) return noStoreJson({ error: "Invalid skillId." }, 400);
    if (!Number.isInteger(targetRounds) || targetRounds < 1 || targetRounds > 20) {
      return noStoreJson({ error: "targetRounds must be 1 to 20." }, 400);
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    sql.exec(
      "INSERT INTO class_assignments (id, class_id, title, subject, skill_id, target_rounds, week_start_iso, due_iso, archived, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
      id,
      classId,
      title,
      subject,
      skillId,
      targetRounds,
      weekStartIso,
      dueIso,
      staff.email,
      now
    );

    return noStoreJson(
      {
        assignment: {
          id,
          classId,
          title,
          subject,
          skillId,
          targetRounds,
          weekStartIso,
          dueIso,
          createdAt: now,
        },
      },
      201
    );
  }

  const delMatch = /^\/api\/school\/staff\/assignments\/([^/]+)$/.exec(url.pathname);
  if (delMatch && request.method === "DELETE") {
    const id = decodeURIComponent(delMatch[1]);
    const row = sql
      .exec<{ class_id: string }>("SELECT class_id FROM class_assignments WHERE id = ?", id)
      .toArray()[0];
    if (!row) return noStoreJson({ error: "Assignment not found." }, 404);
    if (!canEditClassPupils(staff, row.class_id)) {
      return noStoreJson({ error: "You cannot modify this class assignment." }, 403);
    }
    sql.exec("UPDATE class_assignments SET archived = 1 WHERE id = ?", id);
    return noStoreJson({ ok: true, id });
  }

  return null;
}
