import { readSchoolSettings } from "./tenantCalendar";
import { getSchoolLogoMeta } from "./tenantSettings";
import {
  getMeta,
  noStoreJson,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

const TERM_MS = 90 * 86_400_000;

export function handleSltReportRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Response | null {
  if (url.pathname !== "/api/school/staff/slt-report" || request.method !== "GET") {
    return null;
  }
  if (staff.role !== "admin" && staff.role !== "slt") {
    return noStoreJson({ error: "SLT or School Admin access required." }, 403);
  }

  const now = Date.now();
  const currentStart = now - TERM_MS;
  const prevStart = currentStart - TERM_MS;
  const settings = readSchoolSettings(sql);
  const logoMeta = getSchoolLogoMeta(sql);

  const batches = sql
    .exec<{
      pupil_id: string;
      subject: string;
      year_group: number;
      skill_id: string;
      correct: number;
      total: number;
      context: string;
      created_at: number;
    }>(
      "SELECT pupil_id, subject, year_group, skill_id, correct, total, context, created_at FROM attempt_batches WHERE created_at >= ?",
      prevStart
    )
    .toArray();

  const summarize = (list: typeof batches) => {
    const activeSet = new Set<string>();
    let rounds = 0;
    let questions = 0;
    let correct = 0;
    let schoolRounds = 0;
    let homeRounds = 0;
    for (const b of list) {
      activeSet.add(b.pupil_id);
      rounds += 1;
      questions += Number(b.total);
      correct += Number(b.correct);
      if (b.context === "home") homeRounds += 1;
      else schoolRounds += 1;
    }
    return {
      activePupils: activeSet.size,
      rounds,
      questions,
      accuracyPct: questions > 0 ? Math.round((correct / questions) * 100) : null,
      schoolRounds,
      homeRounds,
    };
  };

  const currentBatches = batches.filter((b) => Number(b.created_at) >= currentStart);
  const prevBatches = batches.filter((b) => Number(b.created_at) < currentStart);
  const current = summarize(currentBatches);
  const previous = summarize(prevBatches);

  const pupilRows = sql
    .exec<{ id: string; year_group: number }>(
      "SELECT id, year_group FROM pupils WHERE active = 1"
    )
    .toArray();
  const yearGroups = new Map<
    number,
    { pupils: number; activeSet: Set<string>; rounds: number; questions: number; correct: number }
  >();
  for (const p of pupilRows) {
    const yr = Number(p.year_group);
    if (!yearGroups.has(yr)) {
      yearGroups.set(yr, { pupils: 0, activeSet: new Set(), rounds: 0, questions: 0, correct: 0 });
    }
    yearGroups.get(yr)!.pupils += 1;
  }
  for (const b of currentBatches) {
    const yr = Number(b.year_group);
    if (!yearGroups.has(yr)) {
      yearGroups.set(yr, { pupils: 0, activeSet: new Set(), rounds: 0, questions: 0, correct: 0 });
    }
    const g = yearGroups.get(yr)!;
    g.activeSet.add(b.pupil_id);
    g.rounds += 1;
    g.questions += Number(b.total);
    g.correct += Number(b.correct);
  }

  const byYearGroup = [...yearGroups.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([yearGroup, g]) => ({
      yearGroup,
      pupils: g.pupils,
      activePupils: g.activeSet.size,
      rounds: g.rounds,
      accuracyPct: g.questions > 0 ? Math.round((g.correct / g.questions) * 100) : null,
    }));

  // Top secure & focus skills (zero pupil names)
  const skillAgg = new Map<string, { subject: string; yearGroup: number; correct: number; total: number }>();
  for (const b of currentBatches) {
    const existing = skillAgg.get(b.skill_id) ?? {
      subject: b.subject,
      yearGroup: Number(b.year_group),
      correct: 0,
      total: 0,
    };
    existing.correct += Number(b.correct);
    existing.total += Number(b.total);
    skillAgg.set(b.skill_id, existing);
  }
  const rankedSkills = [...skillAgg.entries()]
    .filter(([, s]) => s.total >= 10)
    .map(([skillId, s]) => ({
      skillId,
      subject: s.subject,
      yearGroup: s.yearGroup,
      attempts: s.total,
      accuracyPct: Math.round((s.correct / s.total) * 100),
    }));

  const topStrengths = [...rankedSkills].sort((a, b) => b.accuracyPct - a.accuracyPct).slice(0, 5);
  const priorityGaps = [...rankedSkills].sort((a, b) => a.accuracyPct - b.accuracyPct).slice(0, 5);

  const mtcRows = sql
    .exec<{ attempts: number; correct: number; total_ms: number }>(
      "SELECT attempts, correct, total_ms FROM pupil_mtc_facts"
    )
    .toArray();
  let mtcAttempts = 0;
  let mtcCorrect = 0;
  let mtcMs = 0;
  for (const r of mtcRows) {
    mtcAttempts += Number(r.attempts);
    mtcCorrect += Number(r.correct);
    mtcMs += Number(r.total_ms);
  }

  const classCount = sql
    .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM classes WHERE archived = 0")
    .toArray()[0]?.cnt ?? 0;

  return noStoreJson({
    generatedAt: now,
    schoolCode: getMeta(sql, "code") ?? "",
    schoolName: settings.schoolName,
    ...logoMeta,
    totalPupils: pupilRows.length,
    totalClasses: Number(classCount),
    currentTerm: current,
    previousTerm: previous,
    delta: {
      rounds: current.rounds - previous.rounds,
      questions: current.questions - previous.questions,
      accuracyPct:
        current.accuracyPct !== null && previous.accuracyPct !== null
          ? current.accuracyPct - previous.accuracyPct
          : null,
      activePupils: current.activePupils - previous.activePupils,
    },
    byYearGroup,
    mtcReadiness: {
      attempts: mtcAttempts,
      accuracyPct: mtcAttempts > 0 ? Math.round((mtcCorrect / mtcAttempts) * 100) : null,
      avgMs: mtcAttempts > 0 ? Math.round(mtcMs / mtcAttempts) : null,
    },
    topStrengths,
    priorityGaps,
  });
}
