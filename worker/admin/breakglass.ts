import {
  randomTokenHex,
  sha256Hex,
  verifySecret,
  verifyTotpCode,
} from "../schools/crypto";
import type { SchoolRegistryDB } from "../schools/types";

export const BREAKGLASS_COOKIE = "splive_admin_bg";
export const BREAKGLASS_ACTOR_EMAIL = "breakglass@splive.internal";
export const BREAKGLASS_SESSION_TTL_MS = 60 * 60_000;
export const BREAKGLASS_MAX_FAILURES = 5;
export const BREAKGLASS_LOCKOUT_MS = 30 * 60_000;

export type WriteAdminAuditFn = (
  actorEmail: string,
  action: string,
  schoolCode: string,
  details?: Record<string, unknown>
) => Promise<void>;

export interface BreakGlassEnv {
  SCHOOLS_REGISTRY: SchoolRegistryDB;
  BREAKGLASS_PASSWORD_HASH?: string;
  BREAKGLASS_TOTP_SECRET?: string;
}

interface BreakGlassSessionRow {
  actor_email: string;
  expires_at: number;
}

interface BreakGlassAttemptRow {
  failed_count: number;
  locked_until: number;
}

function noStoreJson(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      ...(extraHeaders ?? {}),
    },
  });
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  const parts = header.split(";");
  for (const rawPart of parts) {
    const idx = rawPart.indexOf("=");
    if (idx === -1) continue;
    const key = rawPart.slice(0, idx).trim();
    if (key === name) {
      const value = rawPart.slice(idx + 1).trim();
      return value ? value : null;
    }
  }
  return null;
}

export function buildBreakGlassCookie(
  token: string,
  maxAgeSeconds: number,
  secure: boolean
): string {
  const attrs = [
    `${BREAKGLASS_COOKIE}=${token}`,
    "Path=/breakglass",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (secure) attrs.push("Secure");
  return attrs.join("; ");
}

export async function resolveBreakGlassSession(
  request: Request,
  db: SchoolRegistryDB,
  now = Date.now()
): Promise<{ email: string; expiresAt: number } | null> {
  const token = readCookie(request, BREAKGLASS_COOKIE);
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      "SELECT actor_email, expires_at FROM admin_breakglass_sessions WHERE token_hash = ? AND expires_at > ?"
    )
    .bind(tokenHash, now)
    .first<BreakGlassSessionRow>();

  if (!row) return null;
  return { email: row.actor_email, expiresAt: row.expires_at };
}

export async function handleBreakGlassLogin(
  request: Request,
  env: BreakGlassEnv,
  writeAudit: WriteAdminAuditFn,
  now = Date.now()
): Promise<Response> {
  const passwordHash = env.BREAKGLASS_PASSWORD_HASH?.trim();
  const totpSecret = env.BREAKGLASS_TOTP_SECRET?.trim();
  if (!passwordHash || !totpSecret) {
    return noStoreJson({ error: "Break-glass login is not configured." }, 501);
  }

  let body: { password?: unknown; totpCode?: unknown } = {};
  try {
    body = (await request.json()) as { password?: unknown; totpCode?: unknown };
  } catch {
    return noStoreJson({ error: "Invalid JSON body." }, 400);
  }

  const password = typeof body.password === "string" ? body.password : "";
  const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";
  if (!password || !totpCode) {
    return noStoreJson({ error: "Password and 6-digit authenticator code are required." }, 400);
  }

  const attemptRow = await env.SCHOOLS_REGISTRY.prepare(
    "SELECT failed_count, locked_until FROM admin_breakglass_attempts WHERE id = 1"
  ).first<BreakGlassAttemptRow>();

  if (attemptRow && attemptRow.locked_until > now) {
    const retryAfter = Math.max(1, Math.ceil((attemptRow.locked_until - now) / 1000));
    return noStoreJson(
      {
        error: "Break-glass login temporarily locked after repeated failures. Try again later.",
        lockedUntil: attemptRow.locked_until,
      },
      429,
      { "Retry-After": String(retryAfter) }
    );
  }

  const [passwordOk, totpOk] = await Promise.all([
    verifySecret(password, passwordHash),
    verifyTotpCode(totpSecret, totpCode, now),
  ]);

  if (!passwordOk || !totpOk) {
    const baseFailures =
      attemptRow && attemptRow.locked_until > 0 && attemptRow.locked_until <= now
        ? 0
        : (attemptRow?.failed_count ?? 0);
    const nextFailures = baseFailures + 1;
    const nextLock = nextFailures >= BREAKGLASS_MAX_FAILURES ? now + BREAKGLASS_LOCKOUT_MS : 0;

    await env.SCHOOLS_REGISTRY.prepare(
      "INSERT INTO admin_breakglass_attempts (id, failed_count, locked_until, last_attempt_at) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET failed_count = excluded.failed_count, locked_until = excluded.locked_until, last_attempt_at = excluded.last_attempt_at"
    )
      .bind(nextFailures, nextLock, now)
      .run();

    await writeAudit(BREAKGLASS_ACTOR_EMAIL, "breakglass_login_failed", "system", {
      failedCount: nextFailures,
      locked: nextLock > 0,
    });

    if (nextLock > 0) {
      const retryAfter = Math.max(1, Math.ceil(BREAKGLASS_LOCKOUT_MS / 1000));
      return noStoreJson(
        {
          error: "Break-glass login temporarily locked after repeated failures. Try again later.",
          lockedUntil: nextLock,
        },
        429,
        { "Retry-After": String(retryAfter) }
      );
    }

    return noStoreJson({ error: "Invalid break-glass password or authenticator code." }, 401);
  }

  await env.SCHOOLS_REGISTRY.prepare(
    "INSERT INTO admin_breakglass_attempts (id, failed_count, locked_until, last_attempt_at) VALUES (1, 0, 0, ?) ON CONFLICT(id) DO UPDATE SET failed_count = 0, locked_until = 0, last_attempt_at = excluded.last_attempt_at"
  )
    .bind(now)
    .run();

  await env.SCHOOLS_REGISTRY.prepare(
    "DELETE FROM admin_breakglass_sessions WHERE expires_at <= ?"
  )
    .bind(now)
    .run();

  const token = randomTokenHex(32);
  const tokenHash = await sha256Hex(token);
  const expiresAt = now + BREAKGLASS_SESSION_TTL_MS;

  await env.SCHOOLS_REGISTRY.prepare(
    "INSERT INTO admin_breakglass_sessions (token_hash, actor_email, created_at, expires_at) VALUES (?, ?, ?, ?)"
  )
    .bind(tokenHash, BREAKGLASS_ACTOR_EMAIL, now, expiresAt)
    .run();

  await writeAudit(BREAKGLASS_ACTOR_EMAIL, "breakglass_login", "system", { expiresAt });

  const secure = new URL(request.url).protocol === "https:";
  const maxAgeSeconds = Math.floor(BREAKGLASS_SESSION_TTL_MS / 1000);
  return noStoreJson(
    {
      ok: true,
      email: BREAKGLASS_ACTOR_EMAIL,
      authMode: "breakglass",
      expiresAt,
    },
    200,
    { "Set-Cookie": buildBreakGlassCookie(token, maxAgeSeconds, secure) }
  );
}

export async function handleBreakGlassLogout(
  request: Request,
  db: SchoolRegistryDB,
  writeAudit: WriteAdminAuditFn
): Promise<Response> {
  const token = readCookie(request, BREAKGLASS_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await db
      .prepare("DELETE FROM admin_breakglass_sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
    await writeAudit(BREAKGLASS_ACTOR_EMAIL, "breakglass_logout", "system");
  }

  const secure = new URL(request.url).protocol === "https:";
  return noStoreJson(
    { ok: true },
    200,
    { "Set-Cookie": buildBreakGlassCookie("", 0, secure) }
  );
}
