import { addDaysIso } from "./tenantCalendar";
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

function formatUtcDayKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function handleAnalyticsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff,
  isSecure: boolean
): Promise<Response | null> {
  // --- School / Class Overview ---
  if (url.pathname === "/api/school/staff/overview" && request.method === "GET") {
    const now = Date.now();
    const isWholeSchool = staff.role === "admin" || staff.role === "slt";
    const scope = isWholeSchool ? "school" : "classes";
    const dpaAcceptedAtRaw = getMeta(sql, "dpa_accepted_at");
    const dpaAccepted = dpaAcceptedAtRaw !== null && Number.isFinite(Number(dpaAcceptedAtRaw));
    const vaultRows = sql.exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM roster_vault").toArray();
    const hasRosterVault = Number(vaultRows[0]?.cnt ?? 0) > 0;
    const supportUntilRaw = getMeta(sql, "support_access_until");
    const supportAccessActive = supportUntilRaw !== null && Number(supportUntilRaw) > now;
    const staffCountRows = isWholeSchool
      ? sql.exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM staff_users WHERE active = 1").toArray()
      : [];
    const totalStaff = isWholeSchool ? Number(staffCountRows[0]?.cnt ?? 0) : null;

    const allClasses = sql
      .exec<{ id: string; label: string; year_group: number }>(
        "SELECT id, label, year_group FROM classes WHERE archived = 0 ORDER BY year_group ASC, label ASC"
      )
      .toArray();
    const visibleClasses = isWholeSchool
      ? allClasses
      : allClasses.filter((c) => staff.classIds.includes(c.id));

    const last14DaysEmpty: Array<{ day: string; rounds: number; questions: number }> = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      last14DaysEmpty.push({ day: formatUtcDayKey(now - offset * 86_400_000), rounds: 0, questions: 0 });
    }

    if (visibleClasses.length === 0) {
      return noStoreJson({
        scope,
        totalStudents: 0,
        liveStudentsNow: 0,
        activeStudentsToday: 0,
        activeStudents7d: 0,
        totalClasses: 0,
        totalStaff,
        roundsToday: 0,
        rounds7d: 0,
        totalRounds: 0,
        questionsToday: 0,
        totalQuestions: 0,
        avgAccuracy7d: null,
        homeVsSchool7d: { schoolRounds: 0, homeRounds: 0 },
        subjectBreakdown7d: [],
        classBreakdown: [],
        last14Days: last14DaysEmpty,
        dpaAccepted,
        hasRosterVault,
        supportAccessActive,
      });
    }

    const visibleIds = visibleClasses.map((c) => c.id);
    const placeholders = visibleIds.map(() => "?").join(",");

    const pupils = sql
      .exec<{ id: string; class_id: string }>(
        `SELECT id, class_id FROM pupils WHERE active = 1 AND class_id IN (${placeholders})`,
        ...visibleIds
      )
      .toArray();
    const pupilToClass = new Map<string, string>();
    const classStudentCount = new Map<string, number>();
    for (const p of pupils) {
      pupilToClass.set(p.id, p.class_id);
      classStudentCount.set(p.class_id, (classStudentCount.get(p.class_id) ?? 0) + 1);
    }

    const liveCutoff = now - 15 * 60_000;
    const todayKey = formatUtcDayKey(now);
    const start7Ms = now - 6 * 86_400_000;
    const start14Ms = now - 13 * 86_400_000;

    const livePupils = new Set<string>();
    const liveRows = sql
      .exec<{ pupil_id: string }>(
        "SELECT DISTINCT pupil_id FROM pupil_sessions WHERE expires_at > ? AND last_active_at >= ?",
        now,
        liveCutoff
      )
      .toArray();
    for (const row of liveRows) {
      if (pupilToClass.has(row.pupil_id)) livePupils.add(row.pupil_id);
    }

    const batchRows = sql
      .exec<{
        pupil_id: string;
        subject: string;
        correct: number;
        total: number;
        context: string;
        created_at: number;
      }>(
        `SELECT b.pupil_id, b.subject, b.correct, b.total, b.context, b.created_at
         FROM attempt_batches b
         INNER JOIN pupils p ON p.id = b.pupil_id
         WHERE p.active = 1 AND p.class_id IN (${placeholders})`,
        ...visibleIds
      )
      .toArray();

    let roundsToday = 0;
    let rounds7d = 0;
    let totalRounds = 0;
    let questionsToday = 0;
    let totalQuestions = 0;
    let correct7d = 0;
    let total7d = 0;
    let schoolRounds = 0;
    let homeRounds = 0;

    const activeToday = new Set<string>();
    const active7d = new Set<string>();
    const subjectMap = new Map<string, { rounds: number; questions: number; correct: number }>();
    const classStats = new Map<
      string,
      { activePupils: Set<string>; rounds: number; correct: number; total: number }
    >();
    const dailyMap = new Map<string, { rounds: number; questions: number }>();

    for (const b of batchRows) {
      const q = Number(b.total);
      const c = Number(b.correct);
      const ts = Number(b.created_at);
      const dayKey = formatUtcDayKey(ts);

      totalRounds += 1;
      totalQuestions += q;

      if (ts >= start14Ms) {
        const entry = dailyMap.get(dayKey) ?? { rounds: 0, questions: 0 };
        entry.rounds += 1;
        entry.questions += q;
        dailyMap.set(dayKey, entry);
      }

      if (dayKey === todayKey) {
        roundsToday += 1;
        questionsToday += q;
        activeToday.add(b.pupil_id);
      }

      if (ts >= start7Ms) {
        rounds7d += 1;
        correct7d += c;
        total7d += q;
        active7d.add(b.pupil_id);
        if (b.context === "home") homeRounds += 1;
        else schoolRounds += 1;

        const subj = subjectMap.get(b.subject) ?? { rounds: 0, questions: 0, correct: 0 };
        subj.rounds += 1;
        subj.questions += q;
        subj.correct += c;
        subjectMap.set(b.subject, subj);

        const cid = pupilToClass.get(b.pupil_id);
        if (cid) {
          const cs = classStats.get(cid) ?? {
            activePupils: new Set<string>(),
            rounds: 0,
            correct: 0,
            total: 0,
          };
          cs.activePupils.add(b.pupil_id);
          cs.rounds += 1;
          cs.correct += c;
          cs.total += q;
          classStats.set(cid, cs);
        }
      }
    }

    const subjectBreakdown7d = [...subjectMap.entries()]
      .map(([subject, s]) => ({
        subject,
        rounds: s.rounds,
        questions: s.questions,
        accuracyPct: s.questions > 0 ? Math.round((s.correct / s.questions) * 100) : null,
      }))
      .sort((a, b) => b.questions - a.questions);

    const classBreakdown = visibleClasses.map((cls) => {
      const cs = classStats.get(cls.id);
      return {
        classId: cls.id,
        label: cls.label,
        yearGroup: cls.year_group,
        students: classStudentCount.get(cls.id) ?? 0,
        active7d: cs ? cs.activePupils.size : 0,
        rounds7d: cs ? cs.rounds : 0,
        accuracy7d: cs && cs.total > 0 ? Math.round((cs.correct / cs.total) * 100) : null,
      };
    });

    const last14Days = last14DaysEmpty.map((pt) => {
      const hit = dailyMap.get(pt.day);
      return hit ? { day: pt.day, rounds: hit.rounds, questions: hit.questions } : pt;
    });

    return noStoreJson({
      scope,
      totalStudents: pupils.length,
      liveStudentsNow: livePupils.size,
      activeStudentsToday: activeToday.size,
      activeStudents7d: active7d.size,
      totalClasses: visibleClasses.length,
      totalStaff,
      roundsToday,
      rounds7d,
      totalRounds,
      questionsToday,
      totalQuestions,
      avgAccuracy7d: total7d > 0 ? Math.round((correct7d / total7d) * 100) : null,
      homeVsSchool7d: { schoolRounds, homeRounds },
      subjectBreakdown7d,
      classBreakdown,
      last14Days,
      dpaAccepted,
      hasRosterVault,
      supportAccessActive,
    });
  }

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
      carrySpellingSchedules?: unknown;
    }>(request);

    const newAcademicYear =
      body && typeof body.newAcademicYear === "string" && body.newAcademicYear.trim()
        ? body.newAcademicYear.trim()
        : computeNextAcademicYear();
    if (!/^\d{4}-\d{2}$/.test(newAcademicYear)) {
      return noStoreJson({ error: "newAcademicYear must match YYYY-YY (e.g. 2027-28)." }, 400);
    }

    const deleteLeaverData = body?.deleteLeaverData !== false;
    const carrySpellingSchedules = body?.carrySpellingSchedules !== false;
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
        sql.exec("DELETE FROM pupil_reward_events WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_wallet WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_farm WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_farm_zones WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_prefs WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_mtc_facts WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupil_review_items WHERE pupil_id = ?", leaver.id);
        sql.exec("DELETE FROM pupils WHERE id = ?", leaver.id);
      }
    } else if (y6Pupils.length > 0) {
      sql.exec("UPDATE pupils SET active = 0 WHERE year_group = 6");
    }

    // Clear stale weekly focus pins & boosts for the new year while keeping monthly targets.
    sql.exec(
      "UPDATE class_focus SET focus_skill_id = NULL, focus_label = NULL, focus_starts_at = NULL, boost_until = NULL"
    );

    let shiftedSpellings = 0;
    if (carrySpellingSchedules) {
      const schedRows = sql
        .exec<{ id: string; week_start_iso: string }>(
          "SELECT id, week_start_iso FROM spelling_schedules WHERE archived = 0"
        )
        .toArray();
      const now = Date.now();
      for (const sr of schedRows) {
        sql.exec(
          "UPDATE spelling_schedules SET week_start_iso = ?, updated_at = ? WHERE id = ?",
          addDaysIso(sr.week_start_iso, 364),
          now,
          sr.id
        );
        shiftedSpellings += 1;
      }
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
      shiftedSpellings,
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
