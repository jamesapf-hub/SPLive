import { computeHomeSchoolDivergence, formatReviewItemLabel } from "./tenantLearning";
import {
  canAccessClass,
  noStoreJson,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

export type MtcFactStatus = "fast_secure" | "slow_secure" | "developing" | "focus" | "untested";

function classifyFactStatus(attempts: number, pct: number, avgMs: number): MtcFactStatus {
  if (attempts === 0) return "untested";
  if (pct >= 80 && avgMs <= 6000) return "fast_secure";
  if (pct >= 80) return "slow_secure";
  if (pct >= 55) return "developing";
  return "focus";
}

function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export async function handleInsightsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  // --- MTC 12x12 Fact-by-Fact Speed & Accuracy Heatmap (#12) ---
  if (url.pathname === "/api/school/staff/mtc-heatmap" && request.method === "GET") {
    const classId = url.searchParams.get("classId")?.trim() ?? "";
    const pupilId = url.searchParams.get("pupilId")?.trim() ?? "";

    let pupilIds: string[] = [];
    if (pupilId) {
      const pRow = sql
        .exec<{ id: string; class_id: string }>(
          "SELECT id, class_id FROM pupils WHERE id = ? AND active = 1",
          pupilId
        )
        .toArray()[0];
      if (!pRow) return noStoreJson({ error: "Pupil not found." }, 404);
      if (!canAccessClass(staff, pRow.class_id)) {
        return noStoreJson({ error: "You do not have access to this pupil." }, 403);
      }
      pupilIds = [pRow.id];
    } else if (classId === "all") {
      if (staff.role !== "admin" && staff.role !== "slt") {
        return noStoreJson({ error: "Whole-school MTC heatmap requires Admin or SLT access." }, 403);
      }
      pupilIds = sql
        .exec<{ id: string }>("SELECT id FROM pupils WHERE active = 1")
        .toArray()
        .map((r) => r.id);
    } else if (classId) {
      if (!canAccessClass(staff, classId)) {
        return noStoreJson({ error: "You do not have access to this class." }, 403);
      }
      pupilIds = sql
        .exec<{ id: string }>("SELECT id FROM pupils WHERE class_id = ? AND active = 1", classId)
        .toArray()
        .map((r) => r.id);
    } else {
      return noStoreJson({ error: "classId or pupilId is required." }, 400);
    }

    const agg = new Map<string, { attempts: number; correct: number; totalMs: number }>();
    if (pupilIds.length > 0) {
      const ph = pupilIds.map(() => "?").join(", ");
      const rows = sql
        .exec<{ fact_a: number; fact_b: number; attempts: number; correct: number; total_ms: number }>(
          `SELECT fact_a, fact_b, SUM(attempts) AS attempts, SUM(correct) AS correct, SUM(total_ms) AS total_ms
           FROM pupil_mtc_facts
           WHERE pupil_id IN (${ph})
           GROUP BY fact_a, fact_b`,
          ...pupilIds
        )
        .toArray();
      for (const r of rows) {
        agg.set(`${r.fact_a}x${r.fact_b}`, {
          attempts: Number(r.attempts),
          correct: Number(r.correct),
          totalMs: Number(r.total_ms),
        });
      }
    }

    const facts = [];
    for (let a = 1; a <= 12; a += 1) {
      for (let b = 1; b <= 12; b += 1) {
        const hit = agg.get(`${a}x${b}`);
        const attempts = hit?.attempts ?? 0;
        const correct = hit?.correct ?? 0;
        const pct = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
        const avgMs = attempts > 0 ? Math.round((hit?.totalMs ?? 0) / attempts) : null;
        facts.push({
          a,
          b,
          attempts,
          correct,
          pct,
          avgMs,
          status: classifyFactStatus(attempts, pct ?? 0, avgMs ?? 0),
        });
      }
    }

    return noStoreJson({
      classId: classId || null,
      pupilId: pupilId || null,
      pupilCount: pupilIds.length,
      facts,
    });
  }

  // --- Per-Pupil Progress Drill-Down (#13) ---
  if (url.pathname === "/api/school/staff/pupil-drilldown" && request.method === "GET") {
    const pupilId = url.searchParams.get("pupilId")?.trim() ?? "";
    if (!pupilId) return noStoreJson({ error: "pupilId is required." }, 400);

    const daysRaw = Number(url.searchParams.get("days") ?? "30");
    const days = daysRaw === 14 || daysRaw === 90 ? daysRaw : 30;
    const sinceMs = Date.now() - days * 86_400_000;

    const pRow = sql
      .exec<{ id: string; handle: string; class_id: string; year_group: number; calm_mode: number | null }>(
        `SELECT p.id, p.handle, p.class_id, p.year_group, pr.calm_mode
         FROM pupils p
         LEFT JOIN pupil_prefs pr ON pr.pupil_id = p.id
         WHERE p.id = ? AND p.active = 1`,
        pupilId
      )
      .toArray()[0];
    if (!pRow) return noStoreJson({ error: "Pupil not found." }, 404);
    if (!canAccessClass(staff, pRow.class_id)) {
      return noStoreJson({ error: "You do not have access to this pupil." }, 403);
    }

    const batches = sql
      .exec<{
        subject: string;
        skill_id: string;
        correct: number;
        total: number;
        context: string;
        created_at: number;
      }>(
        `SELECT subject, skill_id, correct, total, context, created_at
         FROM attempt_batches
         WHERE pupil_id = ? AND created_at >= ?
         ORDER BY created_at DESC`,
        pupilId,
        sinceMs
      )
      .toArray();

    let totalQuestions = 0;
    let totalCorrect = 0;
    let schoolRounds = 0;
    let homeRounds = 0;
    const byDay = new Map<string, { rounds: number; correct: number; total: number }>();
    const bySkill = new Map<string, { correct: number; total: number }>();

    for (const b of batches) {
      const c = Number(b.correct);
      const t = Number(b.total);
      totalCorrect += c;
      totalQuestions += t;
      if (b.context === "home") homeRounds += 1;
      else schoolRounds += 1;

      const dk = dayKey(Number(b.created_at));
      const dEntry = byDay.get(dk) ?? { rounds: 0, correct: 0, total: 0 };
      dEntry.rounds += 1;
      dEntry.correct += c;
      dEntry.total += t;
      byDay.set(dk, dEntry);

      const sEntry = bySkill.get(b.skill_id) ?? { correct: 0, total: 0 };
      sEntry.correct += c;
      sEntry.total += t;
      bySkill.set(b.skill_id, sEntry);
    }

    const dailyTrend = [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, val]) => ({
        day,
        rounds: val.rounds,
        pct: val.total > 0 ? Math.round((val.correct / val.total) * 100) : 0,
      }));

    const skillList = [...bySkill.entries()]
      .map(([skillId, val]) => ({
        skillId,
        attempts: val.total,
        pct: val.total > 0 ? Math.round((val.correct / val.total) * 100) : 0,
      }))
      .filter((s) => s.attempts >= 5);

    const strongestSkills = [...skillList]
      .filter((s) => s.pct >= 75)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 5);
    const focusSkills = [...skillList]
      .filter((s) => s.pct < 75)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 5);

    const recentBatches = batches.slice(0, 12).map((b) => ({
      subject: b.subject,
      skillId: b.skill_id,
      correct: Number(b.correct),
      total: Number(b.total),
      context: b.context === "home" ? "home" : "school",
      createdAt: Number(b.created_at),
    }));

    const now = Date.now();
    const div = computeHomeSchoolDivergence(sql, pupilId, sinceMs);
    const dueCntRow = sql
      .exec<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM pupil_review_items WHERE pupil_id = ? AND due_at <= ?",
        pupilId,
        now
      )
      .toArray()[0];
    const dueRows = sql
      .exec<{ item_key: string; box: number; wrong_count: number }>(
        `SELECT item_key, box, wrong_count
         FROM pupil_review_items
         WHERE pupil_id = ? AND due_at <= ?
         ORDER BY box ASC, wrong_count DESC, due_at ASC
         LIMIT 5`,
        pupilId,
        now
      )
      .toArray();

    return noStoreJson({
      pupil: {
        id: pRow.id,
        handle: pRow.handle,
        classId: pRow.class_id,
        yearGroup: Number(pRow.year_group),
        calmMode: Number(pRow.calm_mode ?? 0) === 1,
      },
      days,
      totalRounds: batches.length,
      totalQuestions,
      overallPct: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : null,
      schoolRounds,
      homeRounds,
      schoolPct: div.schoolPct,
      homePct: div.homePct,
      homeSchoolDivergence: div.homeSchoolDivergence,
      dueReviewCount: Number(dueCntRow?.cnt ?? 0),
      dueReviewItems: dueRows.map((r) => ({
        itemKey: r.item_key,
        label: formatReviewItemLabel(r.item_key),
        box: Number(r.box),
        wrongCount: Number(r.wrong_count),
      })),
      dailyTrend,
      strongestSkills,
      focusSkills,
      recentBatches,
    });
  }

  return null;
}
