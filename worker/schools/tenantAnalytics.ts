import {
  canAccessClass,
  clearSessionCookie,
  getMeta,
  noStoreJson,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

export type HeatmapStatus = "secure" | "developing" | "focus" | "insufficient";

export interface HeatmapCell {
  attempts: number;
  correct: number;
  pct: number | null;
  status: HeatmapStatus;
  lastAt: number;
}

export interface HeatmapSkillSummary {
  skillId: string;
  subject: string;
  yearGroup: number;
  totalAttempts: number;
  assessedPupils: number;
  classPct: number | null;
  status: HeatmapStatus;
  focusCount: number;
  developingCount: number;
  secureCount: number;
  insufficientCount: number;
}

export interface HeatmapPupilRow {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  cells: Record<string, HeatmapCell>;
}

const VALID_SUBJECTS = new Set(["maths", "words", "phonics", "gps", "reading", "mtc", "blast"]);
const VALID_DAYS = new Map<string, number>([
  ["14", 14],
  ["30", 30],
  ["90", 90],
]);
const STATUS_SORT_ORDER: Record<HeatmapStatus, number> = {
  focus: 0,
  developing: 1,
  secure: 2,
  insufficient: 3,
};
const MIN_ATTEMPTS_FOR_STATUS = 5;
const MAX_BATCHES_PER_CELL = 20;

function classifyStatus(attempts: number, pct: number | null): HeatmapStatus {
  if (attempts < MIN_ATTEMPTS_FOR_STATUS || pct === null) return "insufficient";
  if (pct >= 80) return "secure";
  if (pct >= 55) return "developing";
  return "focus";
}

function autoBumpClassLabel(label: string, currentYear: number): string {
  const nextYear = currentYear + 1;
  if (currentYear === 0) {
    if (/^(rec|reception)\b/i.test(label)) {
      return label.replace(/^(rec|reception)/i, "Y1");
    }
    if (/^y0\b/i.test(label)) {
      return label.replace(/^y0/i, "Y1");
    }
  }
  const yearPrefix = new RegExp(`^(y|year\\s*)${currentYear}(?=[\\s\\-_]|$)`, "i");
  if (yearPrefix.test(label)) {
    return label.replace(yearPrefix, `$1${nextYear}`);
  }
  return label;
}

function computeNextAcademicYear(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const startYear = now.getUTCMonth() >= 8 ? year + 1 : year;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export async function handleAnalyticsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff,
  isSecure: boolean
): Promise<Response | null> {
  // --- Teacher / SLT Heatmap ---
  if (url.pathname === "/api/school/staff/heatmap" && request.method === "GET") {
    const classId = url.searchParams.get("classId")?.trim() ?? "";
    const subjectParam = url.searchParams.get("subject")?.trim().toLowerCase() ?? "all";
    const contextParam = url.searchParams.get("context")?.trim().toLowerCase() ?? "all";
    const daysParam = url.searchParams.get("days")?.trim().toLowerCase() ?? "30";

    if (!classId) {
      return noStoreJson({ error: "classId query parameter is required." }, 400);
    }

    if (classId === "all") {
      if (staff.role !== "admin" && staff.role !== "slt") {
        return noStoreJson({ error: "Whole-school heatmaps require Admin or SLT access." }, 403);
      }
    } else if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }

    const subject = VALID_SUBJECTS.has(subjectParam) ? subjectParam : "all";
    const context = contextParam === "school" || contextParam === "home" ? contextParam : "all";
    const daysNumber = VALID_DAYS.get(daysParam) ?? null;
    const days = daysNumber !== null ? String(daysNumber) : "all";
    const sinceMs = daysNumber !== null ? Date.now() - daysNumber * 86_400_000 : null;

    const pupilRows =
      classId === "all"
        ? sql
            .exec<{ id: string; handle: string; class_id: string; year_group: number }>(
              "SELECT id, handle, class_id, year_group FROM pupils WHERE active = 1 ORDER BY year_group ASC, handle ASC"
            )
            .toArray()
        : sql
            .exec<{ id: string; handle: string; class_id: string; year_group: number }>(
              "SELECT id, handle, class_id, year_group FROM pupils WHERE class_id = ? AND active = 1 ORDER BY handle ASC",
              classId
            )
            .toArray();

    const filters = { subject, context, days };
    if (pupilRows.length === 0) {
      return noStoreJson({ classId, filters, skills: [], pupils: [] });
    }

    const placeholders = pupilRows.map(() => "?").join(", ");
    const conditions = [`pupil_id IN (${placeholders})`];
    const bindings: unknown[] = pupilRows.map((p) => p.id);

    if (subject !== "all") {
      conditions.push("subject = ?");
      bindings.push(subject);
    }
    if (context !== "all") {
      conditions.push("context = ?");
      bindings.push(context);
    }
    if (sinceMs !== null) {
      conditions.push("created_at >= ?");
      bindings.push(sinceMs);
    }

    const batchRows = sql
      .exec<{
        pupil_id: string;
        subject: string;
        year_group: number;
        skill_id: string;
        correct: number;
        total: number;
        created_at: number;
      }>(
        `SELECT pupil_id, subject, year_group, skill_id, correct, total, created_at
         FROM attempt_batches
         WHERE ${conditions.join(" AND ")}
         ORDER BY created_at ASC`,
        ...bindings
      )
      .toArray();

    const skillMeta = new Map<string, { subject: string; yearGroup: number }>();
    const grouped = new Map<string, Array<{ correct: number; total: number; createdAt: number }>>();

    for (const row of batchRows) {
      if (!skillMeta.has(row.skill_id)) {
        skillMeta.set(row.skill_id, { subject: row.subject, yearGroup: Number(row.year_group) });
      }
      const key = `${row.pupil_id}::${row.skill_id}`;
      const list = grouped.get(key) ?? [];
      list.push({
        correct: Number(row.correct),
        total: Number(row.total),
        createdAt: Number(row.created_at),
      });
      grouped.set(key, list);
    }

    const cellByPupilSkill = new Map<string, HeatmapCell>();
    for (const [key, list] of grouped.entries()) {
      const recent = list.slice(-MAX_BATCHES_PER_CELL);
      let attempts = 0;
      let correct = 0;
      let weightedCorrect = 0;
      let weightedTotal = 0;
      let lastAt = 0;

      for (let i = 0; i < recent.length; i += 1) {
        const b = recent[i];
        const weight = 1 + i * 0.25;
        attempts += b.total;
        correct += b.correct;
        weightedCorrect += b.correct * weight;
        weightedTotal += b.total * weight;
        if (b.createdAt > lastAt) lastAt = b.createdAt;
      }

      const pct = weightedTotal > 0 ? Math.round((weightedCorrect / weightedTotal) * 100) : null;
      cellByPupilSkill.set(key, {
        attempts,
        correct,
        pct,
        status: classifyStatus(attempts, pct),
        lastAt,
      });
    }

    const skills: HeatmapSkillSummary[] = [];
    for (const [skillId, meta] of skillMeta.entries()) {
      let totalAttempts = 0;
      let totalCorrect = 0;
      let assessedPupils = 0;
      let assessedPctSum = 0;
      let focusCount = 0;
      let developingCount = 0;
      let secureCount = 0;
      let insufficientCount = 0;

      for (const p of pupilRows) {
        const cell = cellByPupilSkill.get(`${p.id}::${skillId}`);
        if (!cell) continue;
        totalAttempts += cell.attempts;
        totalCorrect += cell.correct;
        if (cell.status === "focus") {
          focusCount += 1;
          assessedPupils += 1;
          assessedPctSum += cell.pct ?? 0;
        } else if (cell.status === "developing") {
          developingCount += 1;
          assessedPupils += 1;
          assessedPctSum += cell.pct ?? 0;
        } else if (cell.status === "secure") {
          secureCount += 1;
          assessedPupils += 1;
          assessedPctSum += cell.pct ?? 0;
        } else {
          insufficientCount += 1;
        }
      }

      const classPct =
        assessedPupils > 0
          ? Math.round(assessedPctSum / assessedPupils)
          : totalAttempts >= MIN_ATTEMPTS_FOR_STATUS
            ? Math.round((totalCorrect / totalAttempts) * 100)
            : null;

      skills.push({
        skillId,
        subject: meta.subject,
        yearGroup: meta.yearGroup,
        totalAttempts,
        assessedPupils,
        classPct,
        status: classifyStatus(totalAttempts, classPct),
        focusCount,
        developingCount,
        secureCount,
        insufficientCount,
      });
    }

    skills.sort((a, b) => {
      const orderDiff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
      if (orderDiff !== 0) return orderDiff;
      const pctDiff = (a.classPct ?? 999) - (b.classPct ?? 999);
      if (pctDiff !== 0) return pctDiff;
      return a.skillId.localeCompare(b.skillId);
    });

    const pupils: HeatmapPupilRow[] = pupilRows.map((p) => {
      const cells: Record<string, HeatmapCell> = {};
      for (const s of skills) {
        const cell = cellByPupilSkill.get(`${p.id}::${s.skillId}`);
        if (cell) cells[s.skillId] = cell;
      }
      return {
        id: p.id,
        handle: p.handle,
        classId: p.class_id,
        yearGroup: Number(p.year_group),
        cells,
      };
    });

    return noStoreJson({ classId, filters, skills, pupils });
  }

  // --- September Academic Year Rollover (Admin only) ---
  if (url.pathname === "/api/school/staff/rollover" && request.method === "POST") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const body = await readJsonBody<{
      newAcademicYear?: unknown;
      deleteLeaverData?: unknown;
      classRenames?: unknown;
    }>(request);

    const newAcademicYear =
      body && typeof body.newAcademicYear === "string" && body.newAcademicYear.trim()
        ? body.newAcademicYear.trim()
        : computeNextAcademicYear();
    if (!/^\d{4}-\d{2}$/.test(newAcademicYear)) {
      return noStoreJson({ error: "newAcademicYear must match YYYY-YY (e.g. 2027-28)." }, 400);
    }

    const deleteLeaverData = body?.deleteLeaverData !== false;
    const classRenames =
      body?.classRenames && typeof body.classRenames === "object" && !Array.isArray(body.classRenames)
        ? (body.classRenames as Record<string, unknown>)
        : {};

    // Clear all pupil sessions for a clean start to the new academic year.
    sql.exec("DELETE FROM pupil_sessions");

    const y6Pupils = sql
      .exec<{ id: string; handle: string }>("SELECT id, handle FROM pupils WHERE year_group = 6")
      .toArray();

    if (deleteLeaverData) {
      for (const leaver of y6Pupils) {
        sql.exec("DELETE FROM attempt_batches WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_skill_rollup WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupils WHERE id = ?", leaver.id);
      }
    } else if (y6Pupils.length > 0) {
      sql.exec("UPDATE pupils SET active = 0 WHERE year_group = 6");
    }

    const y6Classes = sql
      .exec<{ id: string }>("SELECT id FROM classes WHERE year_group = 6 AND archived = 0")
      .toArray();
    sql.exec("UPDATE classes SET archived = 1 WHERE year_group = 6 AND archived = 0");

    const promotingPupils = sql
      .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM pupils WHERE year_group < 6 AND active = 1")
      .toArray();
    const promotedPupils = promotingPupils.length > 0 ? Number(promotingPupils[0].cnt) : 0;
    sql.exec("UPDATE pupils SET year_group = year_group + 1 WHERE year_group < 6 AND active = 1");

    const promotingClasses = sql
      .exec<{ id: string; label: string; year_group: number }>(
        "SELECT id, label, year_group FROM classes WHERE year_group < 6 AND archived = 0"
      )
      .toArray();

    for (const cls of promotingClasses) {
      const currentYear = Number(cls.year_group);
      const overrideRaw = classRenames[cls.id];
      const nextLabel =
        typeof overrideRaw === "string" && overrideRaw.trim() && overrideRaw.trim().length <= 40
          ? overrideRaw.trim()
          : autoBumpClassLabel(cls.label, currentYear);
      sql.exec(
        "UPDATE classes SET year_group = ?, label = ?, academic_year = ? WHERE id = ?",
        currentYear + 1,
        nextLabel,
        newAcademicYear,
        cls.id
      );
    }

    return noStoreJson({
      ok: true,
      newAcademicYear,
      promotedClasses: promotingClasses.length,
      promotedPupils,
      archivedClasses: y6Classes.length,
      removedLeavers: y6Pupils.length,
      removedLeaverHandles: y6Pupils.map((p) => p.handle),
      deletedLeaverData: deleteLeaverData,
    });
  }

  // --- Self-Service GDPR School Data Wipe (Admin only) ---
  if (url.pathname === "/api/school/staff/gdpr-wipe" && request.method === "POST") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    if (staff.isSupport) {
      return noStoreJson(
        {
          error:
            "Full GDPR wipe is disabled during Support Sessions. Use learn-admin.splive.uk or have the School Admin run it directly.",
        },
        403
      );
    }
    const body = await readJsonBody<{ confirmCode?: unknown }>(request);
    const code = getMeta(sql, "code") ?? request.headers.get("X-School-Code") ?? "";
    if (!code || !body || body.confirmCode !== code) {
      return noStoreJson(
        { error: "Confirmation code does not match your school code." },
        400
      );
    }

    await sql.deleteAll();
    return noStoreJson(
      { wiped: true, code },
      200,
      {
        "Set-Cookie": clearSessionCookie(isSecure),
        "X-SPLive-School-Wiped": `${code}|${staff.email}`,
      }
    );
  }

  return null;
}
