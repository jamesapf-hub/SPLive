import {
  isValidSpellingPatternKey,
  SPELLING_PATTERN_META,
  type SpellingPatternKey,
} from "../../src/words/lib/spellingPatterns";
import { authenticatePupil } from "./tenantPupil";
import {
  canAccessClass,
  clearPupilSessionCookie,
  noStoreJson,
  readFeatureFlags,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

export async function handlePupilSpellingPatterns(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (url.pathname !== "/api/school/pupil/spelling-patterns" || request.method !== "POST") {
    return null;
  }

  const flags = readFeatureFlags(sql, request.headers.get("X-School-Feature-Flags"));
  if (!flags.spellingInsights) {
    return noStoreJson({ ok: true, skipped: true });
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

  const body = await readJsonBody<{ items?: unknown }>(request);
  if (!body || !Array.isArray(body.items)) {
    return noStoreJson({ error: "items must be an array." }, 400);
  }
  const now = Date.now();
  let recorded = 0;
  for (const raw of body.items.slice(0, 30)) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const obj = raw as Record<string, unknown>;
    if (!isValidSpellingPatternKey(obj.patternKey)) continue;
    const backspaces = Math.min(200, Math.max(0, Math.trunc(Number(obj.backspaces ?? 0) || 0)));
    const count = Math.min(20, Math.max(1, Math.trunc(Number(obj.count ?? 1) || 1)));
    sql.exec(
      "INSERT INTO spelling_error_patterns (id, pupil_id, class_id, year_group, pattern_key, count, backspaces, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      crypto.randomUUID(),
      auth.pupil.id,
      auth.pupil.classId,
      auth.pupil.yearGroup,
      obj.patternKey,
      count,
      backspaces,
      now
    );
    recorded += 1;
  }

  return noStoreJson({ ok: true, recorded });
}

export function handleStaffSpellingPatterns(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Response | null {
  if (url.pathname !== "/api/school/staff/spelling-patterns" || request.method !== "GET") {
    return null;
  }

  const flags = readFeatureFlags(sql, request.headers.get("X-School-Feature-Flags"));
  if (!flags.spellingInsights) {
    return noStoreJson({ error: "Spelling insights are disabled for this school." }, 403);
  }

  const classId = url.searchParams.get("classId")?.trim() ?? "";
  const daysRaw = Number(url.searchParams.get("days") ?? "30");
  const days = daysRaw === 14 || daysRaw === 90 ? daysRaw : 30;
  const cutoff = Date.now() - days * 86_400_000;

  let rows: Array<{
    pupil_id: string;
    pattern_key: string;
    count: number;
    backspaces: number;
  }>;

  if (classId) {
    if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }
    rows = sql
      .exec<{ pupil_id: string; pattern_key: string; count: number; backspaces: number }>(
        "SELECT pupil_id, pattern_key, count, backspaces FROM spelling_error_patterns WHERE class_id = ? AND created_at >= ?",
        classId,
        cutoff
      )
      .toArray();
  } else if (staff.role === "admin" || staff.role === "slt") {
    rows = sql
      .exec<{ pupil_id: string; pattern_key: string; count: number; backspaces: number }>(
        "SELECT pupil_id, pattern_key, count, backspaces FROM spelling_error_patterns WHERE created_at >= ?",
        cutoff
      )
      .toArray();
  } else {
    if (staff.classIds.length === 0) {
      return noStoreJson({ days, totalErrors: 0, patterns: [] });
    }
    const ph = staff.classIds.map(() => "?").join(",");
    rows = sql
      .exec<{ pupil_id: string; pattern_key: string; count: number; backspaces: number }>(
        `SELECT pupil_id, pattern_key, count, backspaces FROM spelling_error_patterns WHERE class_id IN (${ph}) AND created_at >= ?`,
        ...staff.classIds,
        cutoff
      )
      .toArray();
  }

  const agg = new Map<
    SpellingPatternKey,
    { count: number; backspaces: number; pupils: Set<string> }
  >();
  let totalErrors = 0;

  for (const r of rows) {
    if (!isValidSpellingPatternKey(r.pattern_key)) continue;
    const key = r.pattern_key;
    const entry = agg.get(key) ?? { count: 0, backspaces: 0, pupils: new Set() };
    const c = Number(r.count);
    entry.count += c;
    entry.backspaces += Number(r.backspaces);
    entry.pupils.add(r.pupil_id);
    agg.set(key, entry);
    totalErrors += c;
  }

  const patterns = [...agg.entries()]
    .map(([patternKey, v]) => ({
      patternKey,
      label: SPELLING_PATTERN_META[patternKey].label,
      tip: SPELLING_PATTERN_META[patternKey].tip,
      count: v.count,
      sharePct: totalErrors > 0 ? Math.round((v.count / totalErrors) * 100) : 0,
      avgBackspaces: v.count > 0 ? Math.round((v.backspaces / v.count) * 10) / 10 : 0,
      affectedPupils: v.pupils.size,
    }))
    .sort((a, b) => b.count - a.count);

  return noStoreJson({ days, totalErrors, patterns });
}
