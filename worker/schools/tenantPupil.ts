import { normalizePicturePin, normalizePupilHandle } from "../../src/school/handleGenerator";
import { randomTokenHex, sha256Hex, verifySecret } from "./crypto";
import { getPupilAssignedTasks } from "./tenantAssignments";
import {
  getLondonParts,
  inferTenantAttemptContext,
  isBonusWindowActive,
  readSchoolSettings,
} from "./tenantCalendar";
import { getSchoolLogoMeta } from "./tenantSettings";
import {
  syncMtcFactsToReview,
  upsertReviewOutcomes,
  type ReviewOutcomeInput,
} from "./tenantLearning";
import {
  PUPIL_SESSION_COOKIE,
  SESSION_TTL_MS,
  buildPupilSessionCookie,
  clearPupilSessionCookie,
  getMeta,
  noStoreJson,
  parseCookie,
  readFeatureFlags,
  readJsonBody,
  type SqlAdapter,
} from "./tenantSchema";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 120_000;
const MAX_ATTEMPTS_PER_REQUEST = 50;
const MAX_RECENT_ENTRIES = 10;
const MIN_ATTEMPTS_FOR_GAP = 5;

const VALID_SUBJECTS = new Set(["maths", "words", "phonics", "gps", "reading", "mtc", "blast"]);
const VALID_MODES = new Set(["practice", "check", "blast", "test", "gaps"]);
const SKILL_ID_RE = /^[a-z0-9._-]{2,64}$/;

export interface AuthenticatedPupil {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  pinType: "picture" | "word";
}

export interface PupilWallet {
  pocketCoins: number;
  savingsCoins: number;
  waterDrops: number;
  lifetimeCoins: number;
  lifetimeHarvests: number;
  pinnedGoalId: string | null;
  coopLastWeekIso: string | null;
  farmMinutesToday: number;
  farmDayIso: string | null;
  grownupExtendedIso: string | null;
}

interface RollupRecentEntry {
  c: number;
  t: number;
  at: number;
  m: string;
  ctx: string;
}

function getInactivityLogoutMins(sql: SqlAdapter): number {
  const raw = Number(getMeta(sql, "inactivity_logout_mins") ?? "20");
  return Number.isFinite(raw) && raw >= 5 && raw <= 240 ? Math.trunc(raw) : 20;
}

export async function authenticatePupil(
  request: Request,
  sql: SqlAdapter
): Promise<
  | { status: "ok"; pupil: AuthenticatedPupil; inactivityLogoutMins: number }
  | { status: "timed_out" }
  | { status: "missing" }
> {
  const token = parseCookie(request, PUPIL_SESSION_COOKIE);
  if (!token) return { status: "missing" };

  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const rows = sql
    .exec<{
      id: string;
      handle: string;
      class_id: string;
      year_group: number;
      pin_type: string;
      last_active_at: number;
    }>(
      `SELECT p.id, p.handle, p.class_id, p.year_group, p.pin_type, s.last_active_at
       FROM pupil_sessions s
       JOIN pupils p ON p.id = s.pupil_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND p.active = 1`,
      tokenHash,
      now
    )
    .toArray();

  if (rows.length === 0) return { status: "missing" };

  const row = rows[0];
  const inactivityLogoutMins = getInactivityLogoutMins(sql);
  const idleMs = inactivityLogoutMins * 60_000;

  if (now - Number(row.last_active_at) > idleMs) {
    sql.exec("DELETE FROM pupil_sessions WHERE token_hash = ?", tokenHash);
    return { status: "timed_out" };
  }

  sql.exec("UPDATE pupil_sessions SET last_active_at = ? WHERE token_hash = ?", now, tokenHash);

  return {
    status: "ok",
    pupil: {
      id: row.id,
      handle: row.handle,
      classId: row.class_id,
      yearGroup: Number(row.year_group),
      pinType: row.pin_type === "word" ? "word" : "picture",
    },
    inactivityLogoutMins,
  };
}

export function loadPupilWallet(sql: SqlAdapter, pupilId: string, now = Date.now()): PupilWallet {
  const london = getLondonParts(now);
  const row = sql
    .exec<{
      pocket_coins: number;
      savings_coins: number;
      water_drops: number;
      lifetime_coins: number;
      lifetime_harvests: number;
      pinned_goal_id: string | null;
      coop_last_week_iso: string | null;
      farm_minutes_today: number;
      farm_day_iso: string | null;
      grownup_extended_iso: string | null;
    }>("SELECT * FROM pupil_wallet WHERE pupil_id = ?", pupilId)
    .toArray()[0];

  if (!row) {
    return {
      pocketCoins: 0,
      savingsCoins: 0,
      waterDrops: 0,
      lifetimeCoins: 0,
      lifetimeHarvests: 0,
      pinnedGoalId: null,
      coopLastWeekIso: null,
      farmMinutesToday: 0,
      farmDayIso: london.dateIso,
      grownupExtendedIso: null,
    };
  }

  const sameDay = row.farm_day_iso === london.dateIso;
  return {
    pocketCoins: Number(row.pocket_coins),
    savingsCoins: Number(row.savings_coins),
    waterDrops: Number(row.water_drops),
    lifetimeCoins: Number(row.lifetime_coins),
    lifetimeHarvests: Number(row.lifetime_harvests),
    pinnedGoalId: row.pinned_goal_id,
    coopLastWeekIso: row.coop_last_week_iso,
    farmMinutesToday: sameDay ? Number(row.farm_minutes_today) : 0,
    farmDayIso: row.farm_day_iso,
    grownupExtendedIso: row.grownup_extended_iso,
  };
}

export function countPupilRoundsToday(sql: SqlAdapter, pupilId: string, now = Date.now()): number {
  const london = getLondonParts(now);
  // Look at batches created in the last 36 hours and filter by Europe/London dateIso.
  const rows = sql
    .exec<{ created_at: number }>(
      "SELECT created_at FROM attempt_batches WHERE pupil_id = ? AND created_at >= ?",
      pupilId,
      now - 36 * 60 * 60_000
    )
    .toArray();
  let count = 0;
  for (const r of rows) {
    if (getLondonParts(Number(r.created_at)).dateIso === london.dateIso) {
      count += 1;
    }
  }
  return count;
}

function countPupilBoostedToday(sql: SqlAdapter, pupilId: string, now = Date.now()): number {
  const london = getLondonParts(now);
  const rows = sql
    .exec<{ created_at: number }>(
      "SELECT created_at FROM pupil_reward_events WHERE pupil_id = ? AND boosted = 1 AND created_at >= ?",
      pupilId,
      now - 36 * 60 * 60_000
    )
    .toArray();
  let count = 0;
  for (const r of rows) {
    if (getLondonParts(Number(r.created_at)).dateIso === london.dateIso) {
      count += 1;
    }
  }
  return count;
}

function loadClassFocusRow(sql: SqlAdapter, classId: string) {
  return sql
    .exec<{
      focus_skill_id: string | null;
      focus_label: string | null;
      focus_starts_at: number | null;
      boost_until: number | null;
    }>(
      "SELECT focus_skill_id, focus_label, focus_starts_at, boost_until FROM class_focus WHERE class_id = ?",
      classId
    )
    .toArray()[0];
}

function resolveActiveSpellingForPupil(sql: SqlAdapter, pupil: AuthenticatedPupil, mondayIso: string) {
  const classOverride = sql
    .exec<{ id: string; week_start_iso: string; title: string; items_json: string; scope_type: string }>(
      "SELECT id, week_start_iso, title, items_json, scope_type FROM spelling_schedules WHERE scope_type = 'class' AND class_id = ? AND week_start_iso = ? AND archived = 0 LIMIT 1",
      pupil.classId,
      mondayIso
    )
    .toArray()[0];
  if (classOverride) return classOverride;
  return (
    sql
      .exec<{ id: string; week_start_iso: string; title: string; items_json: string; scope_type: string }>(
        "SELECT id, week_start_iso, title, items_json, scope_type FROM spelling_schedules WHERE scope_type = 'year' AND year_group = ? AND week_start_iso = ? AND archived = 0 LIMIT 1",
        pupil.yearGroup,
        mondayIso
      )
      .toArray()[0] ?? null
  );
}

function parseRecentJson(raw: string): RollupRecentEntry[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RollupRecentEntry[]) : [];
  } catch {
    return [];
  }
}

function normalizeSubmittedPin(raw: unknown): string | null {
  if (Array.isArray(raw)) {
    return normalizePicturePin(raw as string[]);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim().toLowerCase();
    return trimmed.length >= 2 && trimmed.length <= 40 ? trimmed : null;
  }
  return null;
}

export async function handlePupilRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/school/pupil/")) {
    return null;
  }

  if (url.pathname === "/api/school/pupil/lookup" && request.method === "GET") {
    const rawHandle = url.searchParams.get("handle") ?? "";
    const handle = normalizePupilHandle(rawHandle);
    if (!handle) {
      return noStoreJson({ exists: false });
    }
    const rows = sql
      .exec<{ handle: string; pin_type: string }>(
        "SELECT handle, pin_type FROM pupils WHERE handle = ? AND active = 1",
        handle
      )
      .toArray();
    if (rows.length === 0) {
      return noStoreJson({ exists: false });
    }
    return noStoreJson({
      exists: true,
      handle: rows[0].handle,
      pinType: rows[0].pin_type === "word" ? "word" : "picture",
    });
  }

  if (url.pathname === "/api/school/pupil/login" && request.method === "POST") {
    const body = await readJsonBody<{ handle?: unknown; pin?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const handle = typeof body.handle === "string" ? normalizePupilHandle(body.handle) : "";
    const pin = normalizeSubmittedPin(body.pin);
    if (!handle || !pin) {
      return noStoreJson({ error: "Please enter your login name and PIN." }, 400);
    }

    const now = Date.now();
    const rows = sql
      .exec<{
        id: string;
        handle: string;
        class_id: string;
        year_group: number;
        pin_type: string;
        pin_hash: string;
        failed_attempts: number;
        locked_until: number;
      }>(
        "SELECT id, handle, class_id, year_group, pin_type, pin_hash, failed_attempts, locked_until FROM pupils WHERE handle = ? AND active = 1",
        handle
      )
      .toArray();

    if (rows.length === 0) {
      return noStoreJson({ error: "Oops! Check your login and try again." }, 401);
    }

    const pupil = rows[0];
    if (Number(pupil.locked_until) > now) {
      const retryAfterSec = Math.max(1, Math.ceil((Number(pupil.locked_until) - now) / 1000));
      return noStoreJson(
        {
          error: "Too many wrong tries. Wait a moment and try again.",
          retryAfterSec,
        },
        429,
        { "Retry-After": String(retryAfterSec) }
      );
    }

    const ok = await verifySecret(pin, pupil.pin_hash);
    if (!ok) {
      const nextFailed = Number(pupil.failed_attempts) + 1;
      if (nextFailed >= MAX_FAILED_ATTEMPTS) {
        sql.exec(
          "UPDATE pupils SET failed_attempts = 0, locked_until = ? WHERE id = ?",
          now + LOCKOUT_MS,
          pupil.id
        );
      } else {
        sql.exec("UPDATE pupils SET failed_attempts = ? WHERE id = ?", nextFailed, pupil.id);
      }
      return noStoreJson({ error: "Oops! Check your login and try again." }, 401);
    }

    sql.exec("UPDATE pupils SET failed_attempts = 0, locked_until = 0 WHERE id = ?", pupil.id);

    const token = randomTokenHex(32);
    const tokenHash = await sha256Hex(token);
    sql.exec(
      "INSERT INTO pupil_sessions (token_hash, pupil_id, created_at, expires_at, last_active_at) VALUES (?, ?, ?, ?, ?)",
      tokenHash,
      pupil.id,
      now,
      now + SESSION_TTL_MS,
      now
    );

    const inactivityLogoutMins = getInactivityLogoutMins(sql);
    const wallet = loadPupilWallet(sql, pupil.id, now);
    return noStoreJson(
      {
        pupil: {
          id: pupil.id,
          handle: pupil.handle,
          classId: pupil.class_id,
          yearGroup: Number(pupil.year_group),
          pinType: pupil.pin_type === "word" ? "word" : "picture",
        },
        inactivityLogoutMins,
        wallet,
      },
      200,
      { "Set-Cookie": buildPupilSessionCookie(token, isSecure) }
    );
  }

  if (url.pathname === "/api/school/pupil/logout" && request.method === "POST") {
    const token = parseCookie(request, PUPIL_SESSION_COOKIE);
    if (token) {
      const tokenHash = await sha256Hex(token);
      sql.exec("DELETE FROM pupil_sessions WHERE token_hash = ?", tokenHash);
    }
    return noStoreJson({ ok: true }, 200, { "Set-Cookie": clearPupilSessionCookie(isSecure) });
  }

  if (url.pathname === "/api/school/pupil/me" && request.method === "GET") {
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

    const now = Date.now();
    const settings = readSchoolSettings(sql);
    const london = getLondonParts(now);
    const context = inferTenantAttemptContext(now, settings);
    const wallet = loadPupilWallet(sql, auth.pupil.id, now);
    const focusRow = loadClassFocusRow(sql, auth.pupil.classId);
    const boostUntil =
      focusRow?.boost_until && Number(focusRow.boost_until) > now
        ? Number(focusRow.boost_until)
        : null;
    const bonusWindow = isBonusWindowActive(now, settings, boostUntil);

    let weeklyFocus: { skillId: string; label: string; done: boolean } | null = null;
    if (focusRow?.focus_skill_id && focusRow.focus_starts_at) {
      const doneRow = sql
        .exec<{ cnt: number }>(
          "SELECT COUNT(*) AS cnt FROM attempt_batches WHERE pupil_id = ? AND skill_id = ? AND created_at >= ?",
          auth.pupil.id,
          focusRow.focus_skill_id,
          Number(focusRow.focus_starts_at)
        )
        .toArray()[0];
      weeklyFocus = {
        skillId: focusRow.focus_skill_id,
        label: focusRow.focus_label ?? focusRow.focus_skill_id,
        done: Number(doneRow?.cnt ?? 0) > 0,
      };
    }

    const activeRaw = resolveActiveSpellingForPupil(sql, auth.pupil, london.mondayIso);
    let activeSpelling: { id: string; weekStartIso: string; title: string; wordCount: number } | null = null;
    if (activeRaw) {
      let wordCount = 0;
      try {
        const arr = JSON.parse(activeRaw.items_json) as unknown;
        if (Array.isArray(arr)) wordCount = arr.length;
      } catch {
        wordCount = 0;
      }
      activeSpelling = {
        id: activeRaw.id,
        weekStartIso: activeRaw.week_start_iso,
        title: activeRaw.title,
        wordCount,
      };
    }

    const roundsToday = countPupilRoundsToday(sql, auth.pupil.id, now);
    const quietModeActive =
      settings.farm.quietModeEnabled &&
      context === "school" &&
      roundsToday < settings.farm.quietModeUnlockAfterRounds;

    const prefRow = sql
      .exec<{
        calm_mode: number;
        equipped_sticker: string | null;
        equipped_celebration: string | null;
        equipped_frame: string | null;
        equipped_season: string | null;
        unlocked_stickers_json: string;
      }>("SELECT * FROM pupil_prefs WHERE pupil_id = ?", auth.pupil.id)
      .toArray()[0];
    let unlockedStickers: string[] = [];
    if (prefRow?.unlocked_stickers_json) {
      try {
        const parsed = JSON.parse(prefRow.unlocked_stickers_json) as unknown;
        if (Array.isArray(parsed)) unlockedStickers = parsed.filter((x): x is string => typeof x === "string");
      } catch {
        unlockedStickers = [];
      }
    }

    const logoMeta = getSchoolLogoMeta(sql);
    const flagsHeader = request.headers.get("X-School-Feature-Flags");
    const featureFlags = readFeatureFlags(sql, flagsHeader);
    const assignedTasks = getPupilAssignedTasks(sql, auth.pupil.id, auth.pupil.classId, flagsHeader);
    return noStoreJson({
      pupil: auth.pupil,
      schoolCode: getMeta(sql, "code") ?? request.headers.get("X-School-Code") ?? "",
      schoolName: settings.schoolName,
      ...logoMeta,
      inactivityLogoutMins: auth.inactivityLogoutMins,
      featureFlags,
      assignedTasks,
      wallet,
      prefs: {
        calmMode: Number(prefRow?.calm_mode ?? 0) === 1,
        equippedSticker: prefRow?.equipped_sticker ?? null,
        equippedCelebration: prefRow?.equipped_celebration ?? null,
        equippedFrame: prefRow?.equipped_frame ?? null,
        equippedSeason: prefRow?.equipped_season ?? null,
        unlockedStickers,
      },
      weeklyFocus,
      activeSpelling,
      curriculum: settings.curriculum,
      bonusWindow: {
        ...bonusWindow,
        dailyBoostCap: settings.bonusWindow.dailyBoostCap,
        boostedToday: countPupilBoostedToday(sql, auth.pupil.id, now),
        windowStartMins: settings.bonusWindow.startMins,
        windowEndMins: settings.bonusWindow.endMins,
      },
      farmPolicy: {
        context,
        quietModeActive,
        quietModeEnabled: settings.farm.quietModeEnabled,
        quietModeUnlockAfterRounds: settings.farm.quietModeUnlockAfterRounds,
        roundsToday,
        dailyCapMins: settings.farm.farmDailyCapMins,
        allowGrownupExtension: settings.farm.allowGrownupExtension,
      },
    });
  }

  if (url.pathname === "/api/school/pupil/gaps" && request.method === "GET") {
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

    const rows = sql
      .exec<{
        skill_id: string;
        total_attempts: number;
        total_correct: number;
        recent_json: string;
      }>(
        "SELECT skill_id, total_attempts, total_correct, recent_json FROM pupil_skill_rollup WHERE pupil_id = ?",
        auth.pupil.id
      )
      .toArray();

    const focusSkills: Array<{ skillId: string; pct: number }> = [];
    const developingSkills: Array<{ skillId: string; pct: number }> = [];
    let totalAssessedSkills = 0;

    for (const row of rows) {
      const totalAttempts = Number(row.total_attempts);
      if (totalAttempts < MIN_ATTEMPTS_FOR_GAP) continue;
      totalAssessedSkills += 1;

      const recent = parseRecentJson(row.recent_json);
      let pct = 0;
      if (recent.length > 0) {
        let weightedCorrect = 0;
        let weightedTotal = 0;
        for (let i = 0; i < recent.length; i += 1) {
          const w = 1 + i * 0.25;
          weightedCorrect += Number(recent[i].c) * w;
          weightedTotal += Number(recent[i].t) * w;
        }
        pct = weightedTotal > 0 ? Math.round((weightedCorrect / weightedTotal) * 100) : 0;
      } else {
        pct = Math.round((Number(row.total_correct) / totalAttempts) * 100);
      }

      if (pct < 55) {
        focusSkills.push({ skillId: row.skill_id, pct });
      } else if (pct < 80) {
        developingSkills.push({ skillId: row.skill_id, pct });
      }
    }

    focusSkills.sort((a, b) => a.pct - b.pct);
    developingSkills.sort((a, b) => a.pct - b.pct);

    return noStoreJson({
      focusSkillIds: focusSkills.map((s) => s.skillId),
      developingSkillIds: developingSkills.map((s) => s.skillId),
      totalAssessedSkills,
    });
  }

  if (url.pathname === "/api/school/pupil/spellings" && request.method === "GET") {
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

    const london = getLondonParts(Date.now());
    const activeRaw = resolveActiveSpellingForPupil(sql, auth.pupil, london.mondayIso);
    const parseSchedule = (r: {
      id: string;
      week_start_iso: string;
      title: string;
      items_json: string;
      scope_type: string;
    }) => {
      let items: unknown[] = [];
      try {
        const parsed = JSON.parse(r.items_json) as unknown;
        if (Array.isArray(parsed)) items = parsed;
      } catch {
        items = [];
      }
      return {
        id: r.id,
        weekStartIso: r.week_start_iso,
        title: r.title,
        scopeType: r.scope_type === "class" ? "class" : "year",
        items,
      };
    };

    const recentRows = sql
      .exec<{
        id: string;
        week_start_iso: string;
        title: string;
        items_json: string;
        scope_type: string;
      }>(
        `SELECT id, week_start_iso, title, items_json, scope_type
         FROM spelling_schedules
         WHERE archived = 0 AND week_start_iso < ?
           AND ((scope_type = 'class' AND class_id = ?) OR (scope_type = 'year' AND year_group = ?))
         ORDER BY week_start_iso DESC, scope_type DESC
         LIMIT 12`,
        london.mondayIso,
        auth.pupil.classId,
        auth.pupil.yearGroup
      )
      .toArray();

    // Deduplicate by weekStartIso (class override wins over year schedule).
    const seenWeeks = new Set<string>();
    const recentWeeks = [];
    for (const r of recentRows) {
      if (seenWeeks.has(r.week_start_iso)) continue;
      seenWeeks.add(r.week_start_iso);
      recentWeeks.push(parseSchedule(r));
      if (recentWeeks.length >= 4) break;
    }

    return noStoreJson({
      mondayIso: london.mondayIso,
      active: activeRaw ? parseSchedule(activeRaw) : null,
      recent: recentWeeks,
    });
  }

  if (url.pathname === "/api/school/pupil/attempts" && request.method === "POST") {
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

    const body = await readJsonBody<{ batches?: unknown }>(request);
    if (!body || !Array.isArray(body.batches) || body.batches.length === 0) {
      return noStoreJson({ error: "batches must be a non-empty array." }, 400);
    }
    if (body.batches.length > MAX_ATTEMPTS_PER_REQUEST) {
      return noStoreJson(
        { error: `Maximum ${MAX_ATTEMPTS_PER_REQUEST} batches per request.` },
        400
      );
    }

    const now = Date.now();
    const settings = readSchoolSettings(sql);
    const london = getLondonParts(now);
    const authoritativeContext = inferTenantAttemptContext(now, settings);
    const focusRow = loadClassFocusRow(sql, auth.pupil.classId);
    const boostUntil =
      focusRow?.boost_until && Number(focusRow.boost_until) > now
        ? Number(focusRow.boost_until)
        : null;
    const bonusWindow = isBonusWindowActive(now, settings, boostUntil);
    let boostedToday = countPupilBoostedToday(sql, auth.pupil.id, now);

    let accepted = 0;
    let duplicates = 0;
    let coinsEarned = 0;
    let waterEarned = 0;
    let anyBoosted = false;
    let weeklyFocusDone = false;

    for (const raw of body.batches) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        return noStoreJson({ error: "Invalid attempt batch item." }, 400);
      }
      const item = raw as Record<string, unknown>;
      const idempotencyKey =
        typeof item.idempotencyKey === "string" ? item.idempotencyKey.trim() : "";
      const subject = typeof item.subject === "string" ? item.subject : "";
      const yearGroup = Number(item.yearGroup);
      const skillId = typeof item.skillId === "string" ? item.skillId.trim() : "";
      const mode = typeof item.mode === "string" ? item.mode : "";
      const total = Number(item.total);
      const correct = Number(item.correct);
      const avgMs =
        item.avgMs === undefined || item.avgMs === null ? null : Number(item.avgMs);

      if (idempotencyKey.length < 4 || idempotencyKey.length > 80) {
        return noStoreJson({ error: "Invalid idempotencyKey." }, 400);
      }
      if (!VALID_SUBJECTS.has(subject)) {
        return noStoreJson({ error: "Invalid subject." }, 400);
      }
      if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
        return noStoreJson({ error: "Invalid yearGroup." }, 400);
      }
      if (!SKILL_ID_RE.test(skillId)) {
        return noStoreJson({ error: "Invalid skillId." }, 400);
      }
      if (!VALID_MODES.has(mode)) {
        return noStoreJson({ error: "Invalid mode." }, 400);
      }
      if (!Number.isInteger(total) || total < 1 || total > 200) {
        return noStoreJson({ error: "Invalid total count." }, 400);
      }
      if (!Number.isInteger(correct) || correct < 0 || correct > total) {
        return noStoreJson({ error: "Invalid correct count." }, 400);
      }
      if (avgMs !== null && (!Number.isFinite(avgMs) || avgMs < 0 || avgMs > 300_000)) {
        return noStoreJson({ error: "Invalid avgMs." }, 400);
      }

      const existing = sql
        .exec<{ idempotency_key: string }>(
          "SELECT idempotency_key FROM attempt_batches WHERE idempotency_key = ?",
          idempotencyKey
        )
        .toArray();
      if (existing.length > 0) {
        duplicates += 1;
        continue;
      }

      const roundedAvgMs = avgMs === null ? null : Math.round(avgMs);
      sql.exec(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        idempotencyKey,
        auth.pupil.id,
        subject,
        yearGroup,
        skillId,
        mode,
        correct,
        total,
        roundedAvgMs,
        authoritativeContext,
        now
      );

      const prevRollup = sql
        .exec<{ total_attempts: number; total_correct: number; recent_json: string }>(
          "SELECT total_attempts, total_correct, recent_json FROM pupil_skill_rollup WHERE pupil_id = ? AND skill_id = ?",
          auth.pupil.id,
          skillId
        )
        .toArray();

      const prevAttempts = prevRollup.length > 0 ? Number(prevRollup[0].total_attempts) : 0;
      const prevCorrect = prevRollup.length > 0 ? Number(prevRollup[0].total_correct) : 0;
      const recent = prevRollup.length > 0 ? parseRecentJson(prevRollup[0].recent_json) : [];
      recent.push({ c: correct, t: total, at: now, m: mode, ctx: authoritativeContext });
      const trimmedRecent = recent.slice(-MAX_RECENT_ENTRIES);

      sql.exec(
        `INSERT INTO pupil_skill_rollup (pupil_id, skill_id, subject, year_group, total_attempts, total_correct, recent_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(pupil_id, skill_id) DO UPDATE SET
           total_attempts = excluded.total_attempts,
           total_correct = excluded.total_correct,
           recent_json = excluded.recent_json,
           updated_at = excluded.updated_at`,
        auth.pupil.id,
        skillId,
        subject,
        yearGroup,
        prevAttempts + total,
        prevCorrect + correct,
        JSON.stringify(trimmedRecent),
        now
      );

      // Server-side Coins & Free-Water payout (>= 50% accuracy gate).
      const accuracy = correct / total;
      const isFocusMatch = Boolean(
        focusRow?.focus_skill_id && focusRow.focus_skill_id === skillId
      );
      if (isFocusMatch) weeklyFocusDone = true;

      let batchCoins = 0;
      let batchWater = 0;
      let batchBoosted = 0;
      let reason = "attempt_below_threshold";

      if (accuracy >= 0.5) {
        batchCoins = Math.min(25, Math.max(1, correct));
        if (bonusWindow.active && boostedToday < settings.bonusWindow.dailyBoostCap) {
          batchCoins += accuracy >= 0.8 ? 5 : 3;
          batchBoosted = 1;
          boostedToday += 1;
          anyBoosted = true;
        }
        const isGapRound = mode === "gaps";
        if (isGapRound || isFocusMatch) {
          batchWater = correct === total ? 2 : 1;
          reason = isFocusMatch ? "focus_bonus" : "gaps_bonus";
        } else {
          reason = "attempt";
        }
      }

      sql.exec(
        "INSERT OR IGNORE INTO pupil_reward_events (idempotency_key, pupil_id, class_id, month_key, coins, water_drops, harvest_count, boosted, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?)",
        idempotencyKey,
        auth.pupil.id,
        auth.pupil.classId,
        london.monthKey,
        batchCoins,
        batchWater,
        batchBoosted,
        reason,
        now
      );

      if (batchCoins > 0 || batchWater > 0) {
        sql.exec(
          `INSERT INTO pupil_wallet (pupil_id, pocket_coins, savings_coins, water_drops, lifetime_coins, lifetime_harvests, updated_at)
           VALUES (?, ?, 0, ?, ?, 0, ?)
           ON CONFLICT(pupil_id) DO UPDATE SET
             pocket_coins = pocket_coins + excluded.pocket_coins,
             water_drops = water_drops + excluded.water_drops,
             lifetime_coins = lifetime_coins + excluded.lifetime_coins,
             updated_at = excluded.updated_at`,
          auth.pupil.id,
          batchCoins,
          batchWater,
          batchCoins,
          now
        );
        coinsEarned += batchCoins;
        waterEarned += batchWater;
      }

      // Optional per-fact 12x12 MTC speed & accuracy stats (#12)
      const validMtcFacts: Array<{ a: number; b: number; correct: number; total: number; totalMs: number }> = [];
      if (Array.isArray(item.mtcFacts)) {
        for (const rawFact of item.mtcFacts.slice(0, 144)) {
          if (!rawFact || typeof rawFact !== "object" || Array.isArray(rawFact)) continue;
          const f = rawFact as Record<string, unknown>;
          const a = Number(f.a);
          const b = Number(f.b);
          const ft = Number(f.total);
          const fc = Number(f.correct);
          const fms = Number(f.totalMs);
          if (
            !Number.isInteger(a) || a < 1 || a > 12 ||
            !Number.isInteger(b) || b < 1 || b > 12 ||
            !Number.isInteger(ft) || ft < 1 || ft > 50 ||
            !Number.isInteger(fc) || fc < 0 || fc > ft ||
            !Number.isFinite(fms) || fms < 0 || fms > 600_000
          ) {
            continue;
          }
          const roundedMs = Math.round(fms);
          validMtcFacts.push({ a, b, correct: fc, total: ft, totalMs: roundedMs });
          sql.exec(
            `INSERT INTO pupil_mtc_facts (pupil_id, fact_a, fact_b, attempts, correct, total_ms, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(pupil_id, fact_a, fact_b) DO UPDATE SET
               attempts = attempts + excluded.attempts,
               correct = correct + excluded.correct,
               total_ms = total_ms + excluded.total_ms,
               updated_at = excluded.updated_at`,
            auth.pupil.id,
            a,
            b,
            ft,
            fc,
            roundedMs,
            now
          );
        }
      }
      if (validMtcFacts.length > 0) {
        syncMtcFactsToReview(
          sql,
          auth.pupil.id,
          validMtcFacts,
          yearGroup,
          authoritativeContext,
          roundedAvgMs,
          now
        );
      }

      // Optional item-level spaced-repetition outcomes (Leitner queue)
      if (Array.isArray(item.reviewOutcomes)) {
        const parsedOutcomes: ReviewOutcomeInput[] = [];
        for (const rawOut of item.reviewOutcomes.slice(0, 60)) {
          if (!rawOut || typeof rawOut !== "object" || Array.isArray(rawOut)) continue;
          const o = rawOut as Record<string, unknown>;
          if (typeof o.itemKey !== "string" || typeof o.correct !== "boolean") continue;
          parsedOutcomes.push({
            itemKey: o.itemKey,
            subject: typeof o.subject === "string" ? o.subject : subject,
            yearGroup: Number.isFinite(Number(o.yearGroup)) ? Number(o.yearGroup) : yearGroup,
            correct: o.correct,
            elapsedMs:
              typeof o.elapsedMs === "number" && Number.isFinite(o.elapsedMs)
                ? o.elapsedMs
                : undefined,
          });
        }
        if (parsedOutcomes.length > 0) {
          upsertReviewOutcomes(
            sql,
            auth.pupil.id,
            parsedOutcomes,
            authoritativeContext,
            roundedAvgMs,
            now
          );
        }
      }

      accepted += 1;
    }

    const wallet = loadPupilWallet(sql, auth.pupil.id, now);
    return noStoreJson({
      accepted,
      duplicates,
      coinsEarned,
      waterEarned,
      boosted: anyBoosted,
      weeklyFocusDone,
      wallet,
    });
  }

  return noStoreJson({ error: "Not found" }, 404);
}
