import { randomTokenHex, sha256Hex } from "./crypto";
import {
  STAFF_SESSION_COOKIE,
  createStaffSession,
  ensureSchema,
  getMeta,
  noStoreJson,
  readAuthModes,
  readJsonBody,
  readSsoPolicy,
  setMeta,
  writeSchoolAudit,
  type AuthenticatedStaff,
  type SqlAdapter,
  type SsoPolicy,
  type StaffRole,
} from "./tenantSchema";

const SSO_STATE_TTL_MS = 10 * 60_000;
const TICKET_TTL_MS = 60_000;
const SUPPORT_SESSION_TTL_MS = 30 * 60_000;
const SUPPORT_ACCESS_WINDOW_MS = 4 * 60 * 60_000;

function redirectWithHeaders(location: string, setCookie?: string): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
  });
  if (setCookie) headers.append("Set-Cookie", setCookie);
  return new Response(null, { status: 302, headers });
}

function cleanOptionalString(value: unknown, maxLen = 128): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function normalizeDomains(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const d = item.trim().toLowerCase().replace(/^@/, "");
    if (!d || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d)) continue;
    if (!seen.has(d)) {
      seen.add(d);
      out.push(d);
    }
  }
  return out.slice(0, 20);
}

async function mintEphemeral(
  sql: SqlAdapter,
  kind: "sso_state" | "sso_ticket" | "support_ticket",
  payload: Record<string, unknown>,
  ttlMs: number
): Promise<string> {
  const rawToken = randomTokenHex(24);
  const tokenHash = await sha256Hex(rawToken);
  const now = Date.now();
  // Prune expired ephemeral entries opportunistically.
  sql.exec("DELETE FROM sso_ephemeral WHERE expires_at <= ?", now);
  sql.exec(
    "INSERT INTO sso_ephemeral (token_hash, kind, payload_json, expires_at) VALUES (?, ?, ?, ?)",
    tokenHash,
    kind,
    JSON.stringify(payload),
    now + ttlMs
  );
  return rawToken;
}

async function consumeEphemeral<T extends Record<string, unknown>>(
  sql: SqlAdapter,
  rawToken: string,
  expectedKind: "sso_state" | "sso_ticket" | "support_ticket"
): Promise<T | null> {
  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  const now = Date.now();
  const rows = sql
    .exec<{ kind: string; payload_json: string; expires_at: number }>(
      "SELECT kind, payload_json, expires_at FROM sso_ephemeral WHERE token_hash = ?",
      tokenHash
    )
    .toArray();
  if (rows.length === 0) return null;
  // Single-use: always delete on read.
  sql.exec("DELETE FROM sso_ephemeral WHERE token_hash = ?", tokenHash);
  if (rows[0].kind !== expectedKind || Number(rows[0].expires_at) <= now) {
    return null;
  }
  try {
    return JSON.parse(rows[0].payload_json) as T;
  } catch {
    return null;
  }
}

function resolveRoleFromEntraGroups(
  policy: SsoPolicy,
  groups: unknown
): StaffRole | null {
  if (!Array.isArray(groups)) return null;
  const groupSet = new Set(
    groups.filter((g): g is string => typeof g === "string").map((g) => g.trim().toLowerCase())
  );
  if (policy.entraAdminGroupId && groupSet.has(policy.entraAdminGroupId.toLowerCase())) {
    return "admin";
  }
  if (policy.entraSltGroupId && groupSet.has(policy.entraSltGroupId.toLowerCase())) {
    return "slt";
  }
  if (policy.entraTeacherGroupId && groupSet.has(policy.entraTeacherGroupId.toLowerCase())) {
    return "teacher";
  }
  return null;
}

export async function handleTenantSupportInternal(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  authModesHeader: string | null
): Promise<Response | null> {
  if (url.pathname === "/internal/sso-state" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{ provider?: unknown; codeVerifier?: unknown }>(request);
    if (
      !body ||
      (body.provider !== "microsoft" && body.provider !== "google") ||
      typeof body.codeVerifier !== "string" ||
      body.codeVerifier.length < 16
    ) {
      return noStoreJson({ error: "Invalid SSO state request." }, 400);
    }
    const stateToken = await mintEphemeral(
      sql,
      "sso_state",
      { provider: body.provider, codeVerifier: body.codeVerifier },
      SSO_STATE_TTL_MS
    );
    return noStoreJson({ stateToken });
  }

  if (url.pathname === "/internal/sso-consume-state" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{ stateToken?: unknown; provider?: unknown }>(request);
    if (!body || typeof body.stateToken !== "string" || (body.provider !== "microsoft" && body.provider !== "google")) {
      return noStoreJson({ error: "Invalid SSO state consume request." }, 400);
    }
    const data = await consumeEphemeral<{ provider: string; codeVerifier: string }>(
      sql,
      body.stateToken,
      "sso_state"
    );
    if (!data || data.provider !== body.provider || typeof data.codeVerifier !== "string") {
      return noStoreJson({ error: "Invalid or expired SSO state." }, 400);
    }
    return noStoreJson({ codeVerifier: data.codeVerifier });
  }

  if (url.pathname === "/internal/sso-issue-ticket" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{
      email?: unknown;
      provider?: unknown;
      tid?: unknown;
      hd?: unknown;
      groups?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const provider =
      body.provider === "microsoft" || body.provider === "google" ? body.provider : null;
    if (!email || !email.includes("@") || !provider) {
      return noStoreJson({ error: "Invalid SSO payload." }, 400);
    }

    const authModes = readAuthModes(sql, authModesHeader);
    if (!authModes.includes(provider)) {
      return noStoreJson({ error: "provider_disabled" }, 403);
    }

    const policy = readSsoPolicy(sql);
    const emailDomain = email.split("@")[1] ?? "";
    if (policy.allowedDomains.length > 0 && !policy.allowedDomains.includes(emailDomain)) {
      return noStoreJson({ error: "domain_not_allowed" }, 403);
    }
    if (provider === "microsoft" && policy.entraTenantId) {
      const tid = typeof body.tid === "string" ? body.tid.trim().toLowerCase() : "";
      if (tid !== policy.entraTenantId.toLowerCase()) {
        return noStoreJson({ error: "tenant_mismatch" }, 403);
      }
    }
    if (provider === "google" && policy.googleHostedDomain) {
      const hd = typeof body.hd === "string" ? body.hd.trim().toLowerCase() : "";
      if (hd !== policy.googleHostedDomain.toLowerCase()) {
        return noStoreJson({ error: "domain_not_allowed" }, 403);
      }
    }

    const existing = sql
      .exec<{ id: string; role: StaffRole; auth_method: string; active: number }>(
        "SELECT id, role, auth_method, active FROM staff_users WHERE email = ?",
        email
      )
      .toArray();

    if (existing.length > 0 && Number(existing[0].active) === 0) {
      return noStoreJson({ error: "not_invited" }, 403);
    }

    const groupRole =
      provider === "microsoft" ? resolveRoleFromEntraGroups(policy, body.groups) : null;

    let staffId: string;
    if (groupRole) {
      if (existing.length > 0) {
        staffId = existing[0].id;
        if (existing[0].role !== groupRole) {
          sql.exec(
            "UPDATE staff_users SET role = ?, auth_method = 'microsoft' WHERE id = ?",
            groupRole,
            staffId
          );
        }
      } else {
        staffId = crypto.randomUUID();
        sql.exec(
          "INSERT INTO staff_users (id, email, role, auth_method, password_hash, totp_secret, mfa_enabled, active, created_at, last_login_at) VALUES (?, ?, ?, 'microsoft', NULL, NULL, 0, 1, ?, NULL)",
          staffId,
          email,
          groupRole,
          Date.now()
        );
        writeSchoolAudit(sql, email, "staff", "sso_group_provisioned", { role: groupRole });
      }
    } else {
      if (existing.length === 0 || existing[0].auth_method !== provider) {
        return noStoreJson({ error: "not_invited" }, 403);
      }
      staffId = existing[0].id;
    }

    const ticket = await mintEphemeral(sql, "sso_ticket", { staffId }, TICKET_TTL_MS);
    return noStoreJson({ ticket });
  }

  if (url.pathname === "/internal/support-ticket" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{
      actorEmail?: unknown;
      reason?: unknown;
      breakGlass?: unknown;
    }>(request);
    const actorEmail =
      body && typeof body.actorEmail === "string" ? body.actorEmail.trim().toLowerCase() : "";
    const reason = body && typeof body.reason === "string" ? body.reason.trim() : "";
    const breakGlass = body?.breakGlass === true;
    if (!actorEmail || reason.length < 5) {
      return noStoreJson({ error: "Operator email and reason (5+ chars) are required." }, 400);
    }

    const now = Date.now();
    const accessUntil = Number(getMeta(sql, "support_access_until") ?? "0");
    if (accessUntil <= now && !breakGlass) {
      return noStoreJson(
        {
          error:
            "This school has not enabled temporary Support Access. Ask the School Admin to toggle it on, or use Break-Glass override.",
          requiresBreakGlass: true,
        },
        403
      );
    }

    const ticket = await mintEphemeral(
      sql,
      "support_ticket",
      { actorEmail, reason },
      TICKET_TTL_MS
    );
    writeSchoolAudit(sql, actorEmail, "support", "support_session_started", {
      reason,
      breakGlass,
    });
    return noStoreJson({ ticket, expiresAt: now + SUPPORT_SESSION_TTL_MS });
  }

  return null;
}

export async function handleTenantSupportPublic(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (url.pathname === "/api/school/staff/sso/finish" && request.method === "GET") {
    ensureSchema(sql);
    const ticket = url.searchParams.get("ticket")?.trim() ?? "";
    const data = await consumeEphemeral<{ staffId: string }>(sql, ticket, "sso_ticket");
    if (!data?.staffId) {
      return redirectWithHeaders("/staff/?ssoError=failed");
    }
    const userRows = sql
      .exec<{ id: string }>("SELECT id FROM staff_users WHERE id = ? AND active = 1", data.staffId)
      .toArray();
    if (userRows.length === 0) {
      return redirectWithHeaders("/staff/?ssoError=not_invited");
    }
    sql.exec("UPDATE staff_users SET last_login_at = ? WHERE id = ?", Date.now(), data.staffId);
    const setCookie = await createStaffSession(sql, data.staffId, isSecure);
    return redirectWithHeaders("/staff/", setCookie);
  }

  if (url.pathname === "/api/school/staff/support/enter" && request.method === "GET") {
    ensureSchema(sql);
    const ticket = url.searchParams.get("ticket")?.trim() ?? "";
    const data = await consumeEphemeral<{ actorEmail: string; reason: string }>(
      sql,
      ticket,
      "support_ticket"
    );
    if (!data?.actorEmail || !data?.reason) {
      return noStoreJson({ error: "Support session link is invalid or has expired." }, 401);
    }

    const token = randomTokenHex(32);
    const tokenHash = await sha256Hex(token);
    const now = Date.now();
    sql.exec("DELETE FROM support_sessions WHERE expires_at <= ?", now);
    sql.exec(
      "INSERT INTO support_sessions (token_hash, actor_email, reason, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
      tokenHash,
      data.actorEmail,
      data.reason,
      now,
      now + SUPPORT_SESSION_TTL_MS
    );

    const secureFlag = isSecure ? "; Secure" : "";
    const maxAge = Math.floor(SUPPORT_SESSION_TTL_MS / 1000);
    const setCookie = `${STAFF_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureFlag}`;
    return redirectWithHeaders("/staff/", setCookie);
  }

  return null;
}

export async function handleTenantSupportStaff(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  if (url.pathname === "/api/school/staff/sso-policy" && request.method === "GET") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const accessUntil = Number(getMeta(sql, "support_access_until") ?? "0");
    return noStoreJson({
      policy: readSsoPolicy(sql),
      supportAccessUntil: accessUntil > Date.now() ? accessUntil : 0,
    });
  }

  if (url.pathname === "/api/school/staff/sso-policy" && request.method === "PUT") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const policy: SsoPolicy = {
      allowedDomains: normalizeDomains(body.allowedDomains),
      entraTenantId: cleanOptionalString(body.entraTenantId, 64),
      googleHostedDomain: cleanOptionalString(body.googleHostedDomain, 128)?.toLowerCase() ?? null,
      entraAdminGroupId: cleanOptionalString(body.entraAdminGroupId, 64),
      entraSltGroupId: cleanOptionalString(body.entraSltGroupId, 64),
      entraTeacherGroupId: cleanOptionalString(body.entraTeacherGroupId, 64),
    };
    setMeta(sql, "sso_policy_json", JSON.stringify(policy));
    writeSchoolAudit(sql, staff.email, staff.isSupport ? "support" : "staff", "update_sso_policy", {
      allowedDomains: policy.allowedDomains,
      hasEntraTenantId: Boolean(policy.entraTenantId),
      hasGoogleHd: Boolean(policy.googleHostedDomain),
      hasGroupMapping: Boolean(
        policy.entraAdminGroupId || policy.entraSltGroupId || policy.entraTeacherGroupId
      ),
    });
    return noStoreJson({ policy });
  }

  if (url.pathname === "/api/school/staff/support-access" && request.method === "POST") {
    if (staff.role !== "admin" || staff.isSupport) {
      return noStoreJson(
        { error: "Only a signed-in School Admin can change Support Access." },
        403
      );
    }
    const body = await readJsonBody<{ enabled?: unknown }>(request);
    const enabled = body?.enabled === true;
    const until = enabled ? Date.now() + SUPPORT_ACCESS_WINDOW_MS : 0;
    setMeta(sql, "support_access_until", String(until));
    writeSchoolAudit(
      sql,
      staff.email,
      "staff",
      enabled ? "support_access_granted" : "support_access_revoked"
    );
    return noStoreJson({ supportAccessUntil: until });
  }

  const resetMfaMatch = /^\/api\/school\/staff\/users\/([^/]+)\/reset-mfa$/.exec(url.pathname);
  if (resetMfaMatch && request.method === "POST") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const targetId = resetMfaMatch[1];
    const rows = sql
      .exec<{ id: string; email: string }>("SELECT id, email FROM staff_users WHERE id = ?", targetId)
      .toArray();
    if (rows.length === 0) return noStoreJson({ error: "Staff member not found." }, 404);
    sql.exec("UPDATE staff_users SET mfa_enabled = 0, totp_secret = NULL WHERE id = ?", targetId);
    writeSchoolAudit(sql, staff.email, staff.isSupport ? "support" : "staff", "reset_staff_mfa", {
      targetEmail: rows[0].email,
    });
    return noStoreJson({ ok: true, id: targetId });
  }

  if (url.pathname === "/api/school/staff/audit" && request.method === "GET") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const rows = sql
      .exec<{
        id: string;
        actor_email: string;
        actor_type: string;
        action: string;
        details_json: string | null;
        created_at: number;
      }>(
        "SELECT id, actor_email, actor_type, action, details_json, created_at FROM school_audit_log ORDER BY created_at DESC LIMIT 50"
      )
      .toArray();
    return noStoreJson({ entries: rows });
  }

  return null;
}
