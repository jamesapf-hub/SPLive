import { normalizeFeatureFlags } from "../../src/school/featureFlags";
import {
  ALL_STAFF_AUTH_MODES,
  normalizeAuthModes,
  type StaffAuthMode,
} from "../../src/school/tenantHost";
import {
  SERVER_PBKDF2_ITERATIONS,
  buildTotpUri,
  generateTotpSecret,
  hashSecret,
  sha256Hex,
  verifySecret,
  verifyTotpCode,
} from "./crypto";
import { handleAnalyticsRequest } from "./tenantAnalytics";
import { handleAssignmentsRequest } from "./tenantAssignments";
import { handleSeedDemoRequest } from "./tenantDemoSeed";
import { readSchoolSettings } from "./tenantCalendar";
import { handleFarmRequest } from "./tenantFarm";
import { handleFocusRequest } from "./tenantFocus";
import { handleInsightsRequest } from "./tenantInsights";
import { handleLearningRequest } from "./tenantLearning";
import { handlePupilRequest } from "./tenantPupil";
import { handleRewardsRequest } from "./tenantRewards";
import { handleRosterRequest } from "./tenantRoster";
import {
  getSchoolLogoMeta,
  handleSchoolLogoGet,
  handleSettingsRequest,
} from "./tenantSettings";
import { handleSltReportRequest } from "./tenantSltReport";
import {
  handlePupilSpellingPatterns,
  handleStaffSpellingPatterns,
} from "./tenantSpellingPatterns";
import { handleSpellingsRequest } from "./tenantSpellings";
import {
  handleTenantSupportInternal,
  handleTenantSupportPublic,
  handleTenantSupportStaff,
} from "./tenantSupport";
import {
  DPA_CURRENT_VERSION,
  STAFF_SESSION_COOKIE,
  authenticateStaff,
  clearSessionCookie,
  countTable,
  createStaffSession,
  ensureSchema,
  getMeta,
  isHttpsRequest,
  isValidEmail,
  loadStaffClassIds,
  mintStaffInvite,
  noStoreJson,
  parseCookie,
  readAuthModes,
  readFeatureFlags,
  readJsonBody,
  readSsoPolicy,
  setMeta,
  type SqlAdapter,
  type StaffRole,
} from "./tenantSchema";
import type { TenantDiagnostics, TenantInitResult, TenantSummary } from "./types";

export interface TenantHandlerOpts {
  pbkdf2Iterations?: number;
}

const VALID_ROLES = new Set<string>(["admin", "slt", "teacher"]);

function isValidRole(value: unknown): value is StaffRole {
  return typeof value === "string" && VALID_ROLES.has(value);
}

export async function handleTenantRequest(
  request: Request,
  sql: SqlAdapter,
  opts: TenantHandlerOpts = {}
): Promise<Response> {
  const url = new URL(request.url);
  const iterations = opts.pbkdf2Iterations ?? SERVER_PBKDF2_ITERATIONS;
  const isSecure = isHttpsRequest(request);
  const authModesHeader = request.headers.get("X-School-Auth-Modes");
  const featureFlagsHeader = request.headers.get("X-School-Feature-Flags");
  const schoolCodeHeader = request.headers.get("X-School-Code");

  // --- Internal operator endpoints ---
  if (url.pathname === "/internal/init" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{ code?: unknown; authModes?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const code = typeof body.code === "string" ? body.code.trim() : "";
    if (!/^\d{4,7}$/.test(code)) {
      return noStoreJson({ error: "Invalid school code." }, 400);
    }

    const parsedModes = normalizeAuthModes(body.authModes);
    const authModes = parsedModes.length > 0 ? parsedModes : [...ALL_STAFF_AUTH_MODES];
    setMeta(sql, "code", code);
    setMeta(sql, "auth_modes_json", JSON.stringify(authModes));
    setMeta(sql, "initialized_at", String(Date.now()));
    setMeta(sql, "retention_days", "365");
    setMeta(sql, "inactivity_logout_mins", "20");

    const { inviteToken, expiresAt } = await mintStaffInvite(sql, null, "admin");
    const result: TenantInitResult = { code, initialized: true, inviteToken, expiresAt };
    return noStoreJson(result, 201);
  }

  if (url.pathname === "/internal/invite-admin" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{ email?: unknown }>(request);
    const email =
      body && typeof body.email === "string" && body.email.trim()
        ? body.email.trim().toLowerCase()
        : null;
    const invite = await mintStaffInvite(sql, email, "admin");
    return noStoreJson(invite);
  }

  if (url.pathname === "/internal/config" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{
      authModes?: unknown;
      status?: unknown;
      featureFlags?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    if (body.authModes !== undefined) {
      const parsedModes = normalizeAuthModes(body.authModes);
      if (parsedModes.length === 0) {
        return noStoreJson({ error: "At least one auth mode is required." }, 400);
      }
      setMeta(sql, "auth_modes_json", JSON.stringify(parsedModes));
    }
    if (body.featureFlags !== undefined) {
      setMeta(sql, "feature_flags_json", JSON.stringify(normalizeFeatureFlags(body.featureFlags)));
    }
    if (typeof body.status === "string") {
      setMeta(sql, "status", body.status);
    }
    return noStoreJson({
      ok: true,
      authModes: readAuthModes(sql),
      featureFlags: readFeatureFlags(sql),
    });
  }

  if (url.pathname === "/internal/diagnostics" && request.method === "GET") {
    ensureSchema(sql);
    const now = Date.now();
    const expectedTables = [
      "school_meta",
      "staff_users",
      "classes",
      "pupils",
      "roster_vault",
      "attempt_batches",
      "pupil_skill_rollup",
      "spelling_schedules",
      "pupil_farm",
      "pupil_prefs",
      "pupil_mtc_facts",
      "pupil_review_items",
      "class_assignments",
      "spelling_error_patterns",
      "school_audit_log",
    ];
    const existingRows = sql
      .exec<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table'")
      .toArray();
    const existingSet = new Set(existingRows.map((r) => r.name));
    const missingTables = expectedTables.filter((t) => !existingSet.has(t));

    const tableCounts: Record<string, number> = {
      staffUsers: countTable(sql, "SELECT COUNT(*) AS cnt FROM staff_users"),
      classes: countTable(sql, "SELECT COUNT(*) AS cnt FROM classes WHERE archived = 0"),
      pupils: countTable(sql, "SELECT COUNT(*) AS cnt FROM pupils WHERE active = 1"),
      attemptBatches: countTable(sql, "SELECT COUNT(*) AS cnt FROM attempt_batches"),
      rosterVault: countTable(sql, "SELECT COUNT(*) AS cnt FROM roster_vault"),
      spellingSchedules: countTable(sql, "SELECT COUNT(*) AS cnt FROM spelling_schedules WHERE archived = 0"),
      auditEntries: countTable(sql, "SELECT COUNT(*) AS cnt FROM school_audit_log"),
    };
    const activeLockouts = countTable(
      sql,
      "SELECT COUNT(*) AS cnt FROM pupils WHERE active = 1 AND locked_until > ?",
      now
    );
    const ssoPolicy = readSsoPolicy(sql);
    const recentAuditRows = sql
      .exec<{ action: string; actor_type: string; created_at: number }>(
        "SELECT action, actor_type, created_at FROM school_audit_log ORDER BY created_at DESC LIMIT 10"
      )
      .toArray();

    const diagnostics: TenantDiagnostics = {
      code: getMeta(sql, "code") ?? "",
      checkedAt: now,
      schemaOk: missingTables.length === 0,
      missingTables,
      tableCounts,
      activeLockouts,
      dpaAccepted: getMeta(sql, "dpa_accepted_at") !== null,
      dpaVersion: getMeta(sql, "dpa_version"),
      ssoConfigured: {
        entraTenantId: Boolean(ssoPolicy.entraTenantId),
        googleHostedDomain: Boolean(ssoPolicy.googleHostedDomain),
        allowedDomainCount: ssoPolicy.allowedDomains.length,
      },
      authModes: readAuthModes(sql, authModesHeader),
      featureFlags: readFeatureFlags(sql, featureFlagsHeader),
      recentAuditActions: recentAuditRows.map((r) => ({
        action: r.action,
        actorType: r.actor_type,
        createdAt: Number(r.created_at),
      })),
    };
    return noStoreJson(diagnostics);
  }

  if (url.pathname === "/internal/summary" && request.method === "GET") {
    ensureSchema(sql);
    const now = Date.now();
    const liveCutoff = now - 15 * 60_000;
    const sevenDaysAgo = now - 7 * 86_400_000;
    const dpaAcceptedAtRaw = getMeta(sql, "dpa_accepted_at");
    const dpaAcceptedAt = dpaAcceptedAtRaw ? Number(dpaAcceptedAtRaw) : null;

    const liveRows = sql
      .exec<{ cnt: number }>(
        "SELECT COUNT(DISTINCT pupil_id) AS cnt FROM pupil_sessions WHERE expires_at > ? AND last_active_at >= ?",
        now,
        liveCutoff
      )
      .toArray();
    const active7dRows = sql
      .exec<{ cnt: number }>(
        "SELECT COUNT(DISTINCT pupil_id) AS cnt FROM attempt_batches WHERE created_at >= ?",
        sevenDaysAgo
      )
      .toArray();
    const rounds7dRows = sql
      .exec<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM attempt_batches WHERE created_at >= ?",
        sevenDaysAgo
      )
      .toArray();
    const questionsTotalRows = sql
      .exec<{ total_q: number | null }>(
        "SELECT COALESCE(SUM(total), 0) AS total_q FROM attempt_batches"
      )
      .toArray();

    const summary: TenantSummary = {
      code: getMeta(sql, "code") ?? "",
      initialized: getMeta(sql, "initialized_at") !== null,
      dpaAccepted: dpaAcceptedAt !== null && Number.isFinite(dpaAcceptedAt),
      dpaAcceptedAt:
        dpaAcceptedAt !== null && Number.isFinite(dpaAcceptedAt) ? dpaAcceptedAt : null,
      staffCount: countTable(sql, "SELECT COUNT(*) AS cnt FROM staff_users"),
      activeStaffCount: countTable(
        sql,
        "SELECT COUNT(*) AS cnt FROM staff_users WHERE active = 1"
      ),
      classCount: countTable(sql, "SELECT COUNT(*) AS cnt FROM classes WHERE archived = 0"),
      activePupilCount: countTable(sql, "SELECT COUNT(*) AS cnt FROM pupils WHERE active = 1"),
      livePupilCount: Number(liveRows[0]?.cnt ?? 0),
      activePupils7d: Number(active7dRows[0]?.cnt ?? 0),
      rounds7d: Number(rounds7dRows[0]?.cnt ?? 0),
      totalQuestions: Number(questionsTotalRows[0]?.total_q ?? 0),
      hasRosterVault: countTable(sql, "SELECT COUNT(*) AS cnt FROM roster_vault") > 0,
      authModes: readAuthModes(sql),
    };
    return noStoreJson(summary);
  }

  if (url.pathname === "/internal/wipe" && request.method === "POST") {
    await sql.deleteAll();
    return noStoreJson({ wiped: true });
  }

  if (url.pathname === "/internal/seed-demo" && request.method === "POST") {
    return handleSeedDemoRequest(request, sql, { pbkdf2Iterations: iterations });
  }

  const supportInternalRes = await handleTenantSupportInternal(
    request,
    url,
    sql,
    authModesHeader
  );
  if (supportInternalRes) return supportInternalRes;

  if (url.pathname === "/internal/sso-login" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{ email?: unknown; provider?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const provider =
      body.provider === "microsoft" || body.provider === "google" ? body.provider : null;
    if (!email || !provider) {
      return noStoreJson({ error: "Invalid SSO payload." }, 400);
    }

    const authModes = readAuthModes(sql, authModesHeader);
    if (!authModes.includes(provider)) {
      return noStoreJson({ error: "provider_disabled" }, 403);
    }

    const rows = sql
      .exec<{ id: string }>(
        "SELECT id FROM staff_users WHERE email = ? AND active = 1 AND auth_method = ?",
        email,
        provider
      )
      .toArray();
    if (rows.length === 0) {
      return noStoreJson({ error: "not_invited" }, 403);
    }

    const staffId = rows[0].id;
    sql.exec("UPDATE staff_users SET last_login_at = ? WHERE id = ?", Date.now(), staffId);
    const setCookie = await createStaffSession(sql, staffId, isSecure);
    return noStoreJson({ ok: true }, 200, { "Set-Cookie": setCookie });
  }

  if (url.pathname === "/api/school/status" && request.method === "GET") {
    ensureSchema(sql);
    const settings = readSchoolSettings(sql);
    const logoMeta = getSchoolLogoMeta(sql);
    return noStoreJson({
      code: getMeta(sql, "code") ?? schoolCodeHeader ?? "",
      initialized: getMeta(sql, "initialized_at") !== null,
      dpaAccepted: getMeta(sql, "dpa_accepted_at") !== null,
      authModes: readAuthModes(sql, authModesHeader),
      featureFlags: readFeatureFlags(sql, featureFlagsHeader),
      schoolName: settings.schoolName,
      ...logoMeta,
    });
  }

  if (url.pathname === "/api/school/logo" && request.method === "GET") {
    ensureSchema(sql);
    return handleSchoolLogoGet(sql);
  }

  // --- Pupil farmyard (strictly school-tenant only, gated by featureFlags.farm) ---
  if (url.pathname.startsWith("/api/school/pupil/farm")) {
    ensureSchema(sql);
    const flags = readFeatureFlags(sql, featureFlagsHeader);
    if (!flags.farm) {
      return noStoreJson({ error: "Farmyard rewards are disabled for this school." }, 403);
    }
    const farmRes = await handleFarmRequest(request, url, sql, isSecure);
    if (farmRes) return farmRes;
  }

  // --- Pupil anonymized spelling error patterns (Wave 3.5) ---
  if (url.pathname === "/api/school/pupil/spelling-patterns") {
    ensureSchema(sql);
    const patRes = await handlePupilSpellingPatterns(request, url, sql, isSecure);
    if (patRes) return patRes;
  }

  // --- Pupil rewards, sticker book, cosmetics & private skill map (#6, #7, #19) ---
  if (
    url.pathname === "/api/school/pupil/rewards" ||
    url.pathname === "/api/school/pupil/prefs" ||
    url.pathname === "/api/school/pupil/progress"
  ) {
    ensureSchema(sql);
    const rewardsRes = await handleRewardsRequest(request, url, sql, isSecure);
    if (rewardsRes) return rewardsRes;
  }

  // --- Pupil adaptive smart-session planner (Leitner + 70/30 + anti-cheating) ---
  if (url.pathname === "/api/school/pupil/smart-session") {
    ensureSchema(sql);
    const learningRes = await handleLearningRequest(request, url, sql, isSecure);
    if (learningRes) return learningRes;
  }

  // --- Pupil auth & attempt ingestion ---
  if (url.pathname.startsWith("/api/school/pupil/")) {
    ensureSchema(sql);
    const pupilRes = await handlePupilRequest(request, url, sql, isSecure);
    if (pupilRes) return pupilRes;
  }

  // --- Ephemeral SSO & Support ticket redemption (unauthenticated entry) ---
  const supportPublicRes = await handleTenantSupportPublic(request, url, sql, isSecure);
  if (supportPublicRes) return supportPublicRes;

  // --- Invite verification & onboarding ---
  if (url.pathname === "/api/school/staff/invite" && request.method === "GET") {
    ensureSchema(sql);
    const token = url.searchParams.get("token")?.trim() ?? "";
    if (!token) {
      return noStoreJson({ error: "Invite token is required." }, 400);
    }
    const tokenHash = await sha256Hex(token);
    const rows = sql
      .exec<{ email: string | null; role: StaffRole; expires_at: number; used_at: number | null }>(
        "SELECT email, role, expires_at, used_at FROM staff_invites WHERE token_hash = ?",
        tokenHash
      )
      .toArray();
    if (rows.length === 0 || rows[0].used_at !== null || rows[0].expires_at <= Date.now()) {
      return noStoreJson({ error: "Invite link is invalid or has expired." }, 404);
    }
    return noStoreJson({
      valid: true,
      role: rows[0].role,
      email: rows[0].email,
      dpaAccepted: getMeta(sql, "dpa_accepted_at") !== null,
      dpaVersion: DPA_CURRENT_VERSION,
      code: getMeta(sql, "code") ?? schoolCodeHeader ?? "",
      authModes: readAuthModes(sql, authModesHeader),
    });
  }

  if (url.pathname === "/api/school/staff/setup" && request.method === "POST") {
    ensureSchema(sql);
    const body = await readJsonBody<{
      token?: unknown;
      email?: unknown;
      password?: unknown;
      acceptDpa?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const token = typeof body.token === "string" ? body.token.trim() : "";
    const emailInput = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!token) return noStoreJson({ error: "Invite token is required." }, 400);
    if (!isValidEmail(emailInput)) {
      return noStoreJson({ error: "Enter a valid staff email address." }, 400);
    }
    if (password.length < 10) {
      return noStoreJson({ error: "Password must be at least 10 characters." }, 400);
    }

    const tokenHash = await sha256Hex(token);
    const invites = sql
      .exec<{ email: string | null; role: StaffRole; expires_at: number; used_at: number | null }>(
        "SELECT email, role, expires_at, used_at FROM staff_invites WHERE token_hash = ?",
        tokenHash
      )
      .toArray();
    if (invites.length === 0 || invites[0].used_at !== null || invites[0].expires_at <= Date.now()) {
      return noStoreJson({ error: "Invite link is invalid or has expired." }, 404);
    }

    const invite = invites[0];
    if (invite.email && invite.email.toLowerCase() !== emailInput) {
      return noStoreJson({ error: "This invite link is locked to a different email address." }, 403);
    }

    const dpaAlreadyAccepted = getMeta(sql, "dpa_accepted_at") !== null;
    const now = Date.now();
    const extraHeaders: Record<string, string> = {};

    if (!dpaAlreadyAccepted) {
      if (invite.role !== "admin" || body.acceptDpa !== true) {
        return noStoreJson(
          { error: "A School Admin must accept the UK GDPR Data Processing Agreement first." },
          400
        );
      }
      setMeta(sql, "dpa_accepted_at", String(now));
      setMeta(sql, "dpa_accepted_by", emailInput);
      setMeta(sql, "dpa_version", DPA_CURRENT_VERSION);
      extraHeaders["X-SPLive-Dpa-Accepted"] = `${emailInput}|${now}|${DPA_CURRENT_VERSION}`;
    }

    const passwordHash = await hashSecret(password, iterations);
    const existingUsers = sql
      .exec<{ id: string; role: StaffRole; active: number }>(
        "SELECT id, role, active FROM staff_users WHERE email = ?",
        emailInput
      )
      .toArray();

    let staffId: string;
    let role: StaffRole = invite.role;
    if (existingUsers.length > 0) {
      staffId = existingUsers[0].id;
      role = existingUsers[0].role;
      sql.exec(
        "UPDATE staff_users SET password_hash = ?, auth_method = 'local', active = 1, last_login_at = ? WHERE id = ?",
        passwordHash,
        now,
        staffId
      );
    } else {
      staffId = crypto.randomUUID();
      sql.exec(
        "INSERT INTO staff_users (id, email, role, auth_method, password_hash, totp_secret, mfa_enabled, active, created_at, last_login_at) VALUES (?, ?, ?, 'local', ?, NULL, 0, 1, ?, ?)",
        staffId,
        emailInput,
        role,
        passwordHash,
        now,
        now
      );
    }

    sql.exec("UPDATE staff_invites SET used_at = ? WHERE token_hash = ?", now, tokenHash);
    const setCookie = await createStaffSession(sql, staffId, isSecure);
    extraHeaders["Set-Cookie"] = setCookie;

    return noStoreJson(
      {
        staff: {
          id: staffId,
          email: emailInput,
          role,
          authMethod: "local",
          mfaEnabled: false,
          classIds: loadStaffClassIds(sql, staffId),
        },
      },
      201,
      extraHeaders
    );
  }

  // --- Local staff auth & TOTP MFA ---
  if (url.pathname === "/api/school/staff/login" && request.method === "POST") {
    ensureSchema(sql);
    const authModes = readAuthModes(sql, authModesHeader);
    if (!authModes.includes("local")) {
      return noStoreJson(
        { error: "Dedicated school user list sign-in is disabled for this school." },
        403
      );
    }

    const body = await readJsonBody<{ email?: unknown; password?: unknown; totpCode?: unknown }>(
      request
    );
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const totpCode = typeof body.totpCode === "string" ? body.totpCode.trim() : "";

    const rows = sql
      .exec<{
        id: string;
        email: string;
        role: StaffRole;
        password_hash: string | null;
        totp_secret: string | null;
        mfa_enabled: number;
      }>(
        "SELECT id, email, role, password_hash, totp_secret, mfa_enabled FROM staff_users WHERE email = ? AND active = 1 AND auth_method = 'local'",
        email
      )
      .toArray();
    if (rows.length === 0 || !rows[0].password_hash) {
      return noStoreJson({ error: "Invalid email or password." }, 401);
    }

    const user = rows[0];
    const ok = await verifySecret(password, user.password_hash!);
    if (!ok) {
      return noStoreJson({ error: "Invalid email or password." }, 401);
    }

    if (Number(user.mfa_enabled) === 1 && user.totp_secret) {
      if (!totpCode) {
        return noStoreJson({ mfaRequired: true });
      }
      const totpValid = await verifyTotpCode(user.totp_secret, totpCode);
      if (!totpValid) {
        return noStoreJson({ error: "Invalid 6-digit authenticator code." }, 401);
      }
    }

    sql.exec("UPDATE staff_users SET last_login_at = ? WHERE id = ?", Date.now(), user.id);
    const setCookie = await createStaffSession(sql, user.id, isSecure);
    return noStoreJson(
      {
        staff: {
          id: user.id,
          email: user.email,
          role: user.role,
          authMethod: "local",
          mfaEnabled: Number(user.mfa_enabled) === 1,
          classIds: loadStaffClassIds(sql, user.id),
        },
      },
      200,
      { "Set-Cookie": setCookie }
    );
  }

  if (url.pathname === "/api/school/staff/logout" && request.method === "POST") {
    ensureSchema(sql);
    const token = parseCookie(request, STAFF_SESSION_COOKIE);
    if (token) {
      const tokenHash = await sha256Hex(token);
      sql.exec("DELETE FROM staff_sessions WHERE token_hash = ?", tokenHash);
      sql.exec("DELETE FROM support_sessions WHERE token_hash = ?", tokenHash);
    }
    return noStoreJson({ ok: true }, 200, { "Set-Cookie": clearSessionCookie(isSecure) });
  }

  // --- Authenticated staff endpoints ---
  if (url.pathname.startsWith("/api/school/staff/")) {
    ensureSchema(sql);
    const staff = await authenticateStaff(request, sql);
    if (!staff) {
      return noStoreJson({ error: "Authentication required." }, 401);
    }

    if (url.pathname === "/api/school/staff/me" && request.method === "GET") {
      const settings = readSchoolSettings(sql);
      const logoMeta = getSchoolLogoMeta(sql);
      return noStoreJson({
        staff,
        school: {
          code: getMeta(sql, "code") ?? schoolCodeHeader ?? "",
          schoolName: settings.schoolName,
          ...logoMeta,
          dpaAccepted: getMeta(sql, "dpa_accepted_at") !== null,
          dpaVersion: getMeta(sql, "dpa_version") ?? DPA_CURRENT_VERSION,
          authModes: readAuthModes(sql, authModesHeader),
          featureFlags: readFeatureFlags(sql, featureFlagsHeader),
          hasRosterVault: countTable(sql, "SELECT COUNT(*) AS cnt FROM roster_vault") > 0,
        },
      });
    }

    if (url.pathname === "/api/school/staff/mfa/enroll" && request.method === "POST") {
      const secret = generateTotpSecret();
      sql.exec(
        "UPDATE staff_users SET totp_secret = ?, mfa_enabled = 0 WHERE id = ?",
        secret,
        staff.id
      );
      const code = getMeta(sql, "code") ?? schoolCodeHeader ?? "0000";
      return noStoreJson({
        secret,
        otpauthUri: buildTotpUri(secret, staff.email, code),
      });
    }

    if (url.pathname === "/api/school/staff/mfa/verify" && request.method === "POST") {
      const body = await readJsonBody<{ code?: unknown }>(request);
      const code = body && typeof body.code === "string" ? body.code : "";
      const rows = sql
        .exec<{ totp_secret: string | null }>(
          "SELECT totp_secret FROM staff_users WHERE id = ?",
          staff.id
        )
        .toArray();
      const secret = rows[0]?.totp_secret;
      if (!secret) {
        return noStoreJson({ error: "Start 2FA setup first." }, 400);
      }
      const valid = await verifyTotpCode(secret, code);
      if (!valid) {
        return noStoreJson({ error: "Invalid 6-digit authenticator code." }, 400);
      }
      sql.exec("UPDATE staff_users SET mfa_enabled = 1 WHERE id = ?", staff.id);
      return noStoreJson({ mfaEnabled: true });
    }

    if (url.pathname === "/api/school/staff/mfa/disable" && request.method === "POST") {
      const body = await readJsonBody<{ code?: unknown }>(request);
      const code = body && typeof body.code === "string" ? body.code : "";
      const rows = sql
        .exec<{ totp_secret: string | null; mfa_enabled: number }>(
          "SELECT totp_secret, mfa_enabled FROM staff_users WHERE id = ?",
          staff.id
        )
        .toArray();
      const row = rows[0];
      if (!row || Number(row.mfa_enabled) !== 1 || !row.totp_secret) {
        return noStoreJson({ error: "2FA is not currently enabled." }, 400);
      }
      const valid = await verifyTotpCode(row.totp_secret, code);
      if (!valid) {
        return noStoreJson({ error: "Invalid 6-digit authenticator code." }, 400);
      }
      sql.exec(
        "UPDATE staff_users SET mfa_enabled = 0, totp_secret = NULL WHERE id = ?",
        staff.id
      );
      return noStoreJson({ mfaEnabled: false });
    }

    if (url.pathname === "/api/school/staff/users" && request.method === "GET") {
      if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
      const rows = sql
        .exec<{
          id: string;
          email: string;
          role: StaffRole;
          auth_method: StaffAuthMode;
          mfa_enabled: number;
          active: number;
          password_hash: string | null;
          created_at: number;
          last_login_at: number | null;
        }>(
          "SELECT id, email, role, auth_method, mfa_enabled, active, password_hash, created_at, last_login_at FROM staff_users ORDER BY created_at ASC"
        )
        .toArray();
      const users = rows.map((r) => ({
        id: r.id,
        email: r.email,
        role: r.role,
        authMethod: r.auth_method,
        mfaEnabled: Number(r.mfa_enabled) === 1,
        active: Number(r.active) === 1,
        hasPassword: r.password_hash !== null,
        classIds: loadStaffClassIds(sql, r.id),
        createdAt: r.created_at,
        lastLoginAt: r.last_login_at,
      }));
      return noStoreJson({ users });
    }

    if (url.pathname === "/api/school/staff/users" && request.method === "POST") {
      if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
      const body = await readJsonBody<{
        email?: unknown;
        role?: unknown;
        authMethod?: unknown;
        classIds?: unknown;
      }>(request);
      if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!isValidEmail(email)) return noStoreJson({ error: "Enter a valid email address." }, 400);
      if (!isValidRole(body.role)) return noStoreJson({ error: "Invalid role." }, 400);

      const authModes = readAuthModes(sql, authModesHeader);
      const authMethod =
        typeof body.authMethod === "string" ? (body.authMethod as StaffAuthMode) : "local";
      if (!authModes.includes(authMethod)) {
        return noStoreJson(
          { error: `Auth mode '${authMethod}' is not enabled for this school.` },
          400
        );
      }

      const duplicate = sql
        .exec<{ id: string }>("SELECT id FROM staff_users WHERE email = ?", email)
        .toArray();
      if (duplicate.length > 0) {
        return noStoreJson({ error: "A staff account with this email already exists." }, 409);
      }

      const id = crypto.randomUUID();
      const now = Date.now();
      sql.exec(
        "INSERT INTO staff_users (id, email, role, auth_method, password_hash, totp_secret, mfa_enabled, active, created_at, last_login_at) VALUES (?, ?, ?, ?, NULL, NULL, 0, 1, ?, NULL)",
        id,
        email,
        body.role,
        authMethod,
        now
      );

      const validClassIds: string[] = [];
      if (Array.isArray(body.classIds)) {
        for (const rawId of body.classIds) {
          if (typeof rawId !== "string") continue;
          const exists = countTable(sql, "SELECT COUNT(*) AS cnt FROM classes WHERE id = ?", rawId);
          if (exists > 0 && !validClassIds.includes(rawId)) {
            sql.exec(
              "INSERT OR IGNORE INTO staff_classes (staff_id, class_id) VALUES (?, ?)",
              id,
              rawId
            );
            validClassIds.push(rawId);
          }
        }
      }

      const user = {
        id,
        email,
        role: body.role,
        authMethod,
        mfaEnabled: false,
        active: true,
        hasPassword: false,
        classIds: validClassIds,
        createdAt: now,
        lastLoginAt: null,
      };

      if (authMethod === "local") {
        const invite = await mintStaffInvite(sql, email, body.role);
        return noStoreJson(
          {
            user,
            setupUrlPath: `/staff/setup?token=${encodeURIComponent(invite.inviteToken)}`,
            expiresAt: invite.expiresAt,
          },
          201
        );
      }
      return noStoreJson({ user }, 201);
    }

    const userMatch = /^\/api\/school\/staff\/users\/([^/]+)$/.exec(url.pathname);
    if (userMatch && request.method === "PATCH") {
      if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
      const targetId = userMatch[1];
      const existing = sql
        .exec<{ id: string; role: StaffRole; active: number }>(
          "SELECT id, role, active FROM staff_users WHERE id = ?",
          targetId
        )
        .toArray();
      if (existing.length === 0) return noStoreJson({ error: "Staff member not found." }, 404);

      const body = await readJsonBody<{
        role?: unknown;
        active?: unknown;
        classIds?: unknown;
      }>(request);
      if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

      if (body.role !== undefined && !isValidRole(body.role)) {
        return noStoreJson({ error: "Invalid role." }, 400);
      }
      const nextRole: StaffRole = body.role === undefined ? existing[0].role : body.role;
      const nextActive =
        body.active === undefined ? Number(existing[0].active) === 1 : Boolean(body.active);

      const wasActiveAdmin = existing[0].role === "admin" && Number(existing[0].active) === 1;
      const remainsActiveAdmin = nextRole === "admin" && nextActive;
      if (wasActiveAdmin && !remainsActiveAdmin) {
        const adminCount = countTable(
          sql,
          "SELECT COUNT(*) AS cnt FROM staff_users WHERE role = 'admin' AND active = 1"
        );
        if (adminCount <= 1) {
          return noStoreJson(
            { error: "Cannot remove or disable the last active School Admin." },
            400
          );
        }
      }

      sql.exec(
        "UPDATE staff_users SET role = ?, active = ? WHERE id = ?",
        nextRole,
        nextActive ? 1 : 0,
        targetId
      );
      if (!nextActive) {
        sql.exec("DELETE FROM staff_sessions WHERE staff_id = ?", targetId);
      }

      if (Array.isArray(body.classIds)) {
        sql.exec("DELETE FROM staff_classes WHERE staff_id = ?", targetId);
        for (const rawId of body.classIds) {
          if (typeof rawId !== "string") continue;
          const exists = countTable(sql, "SELECT COUNT(*) AS cnt FROM classes WHERE id = ?", rawId);
          if (exists > 0) {
            sql.exec(
              "INSERT OR IGNORE INTO staff_classes (staff_id, class_id) VALUES (?, ?)",
              targetId,
              rawId
            );
          }
        }
      }

      return noStoreJson({
        ok: true,
        id: targetId,
        role: nextRole,
        active: nextActive,
        classIds: loadStaffClassIds(sql, targetId),
      });
    }

    const rosterRes = await handleRosterRequest(request, url, sql, staff, iterations);
    if (rosterRes) return rosterRes;

    const settingsRes = await handleSettingsRequest(request, url, sql, staff);
    if (settingsRes) return settingsRes;

    const spellingsRes = await handleSpellingsRequest(request, url, sql, staff);
    if (spellingsRes) return spellingsRes;

    const spellPatRes = handleStaffSpellingPatterns(request, url, sql, staff);
    if (spellPatRes) return spellPatRes;

    const assignmentsRes = await handleAssignmentsRequest(request, url, sql, staff);
    if (assignmentsRes) return assignmentsRes;

    const sltRes = handleSltReportRequest(request, url, sql, staff);
    if (sltRes) return sltRes;

    const focusRes = await handleFocusRequest(request, url, sql, staff);
    if (focusRes) return focusRes;

    const insightsRes = await handleInsightsRequest(request, url, sql, staff);
    if (insightsRes) return insightsRes;

    const analyticsRes = await handleAnalyticsRequest(request, url, sql, staff, isSecure);
    if (analyticsRes) return analyticsRes;

    const supportStaffRes = await handleTenantSupportStaff(request, url, sql, staff);
    if (supportStaffRes) return supportStaffRes;
  }

  return noStoreJson({ error: "Not found" }, 404);
}
