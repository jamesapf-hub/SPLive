import { normalizePicturePin, normalizePupilHandle } from "../../src/school/handleGenerator";
import { randomTokenHex, sha256Hex, verifySecret } from "./crypto";
import {
  PUPIL_SESSION_COOKIE,
  SESSION_TTL_MS,
  buildPupilSessionCookie,
  clearPupilSessionCookie,
  getMeta,
  noStoreJson,
  parseCookie,
  readJsonBody,
  type SqlAdapter,
} from "./tenantSchema";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 120_000;
const MAX_ATTEMPTS_PER_REQUEST = 50;
const MAX_RECENT_ENTRIES = 10;

const VALID_SUBJECTS = new Set(["maths", "words", "phonics", "gps", "reading", "mtc", "blast", "elevenplus", "explore"]);
const VALID_MODES = new Set(["practice", "check", "blast", "test"]);
const SKILL_ID_RE = /^[a-z0-9._-]{2,64}$/;

export interface AuthenticatedPupil {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  pinType: "picture" | "word";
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

async function authenticatePupil(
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

function parseRecentJson(raw: string): RollupRecentEntry[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as RollupRecentEntry[]) : [];
  } catch {
    return [];
  }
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
    // Per-handle rate limiting (never IP-only because school iPads share 1 NAT IP).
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
    return noStoreJson({
      pupil: auth.pupil,
      schoolCode: getMeta(sql, "code") ?? request.headers.get("X-School-Code") ?? "",
      inactivityLogoutMins: auth.inactivityLogoutMins,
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
    let accepted = 0;
    let duplicates = 0;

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
      const context = item.context === "home" ? "home" : "school";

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
        context,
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
      recent.push({ c: correct, t: total, at: now, m: mode, ctx: context });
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
      accepted += 1;
    }

    return noStoreJson({ accepted, duplicates });
  }

  return noStoreJson({ error: "Not found" }, 404);
}
