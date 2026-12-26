import { evaluatePilotHealth } from "../../src/admin/pilotHealth";
import {
  mergeFeatureFlags,
  normalizeFeatureFlags,
  parseFeatureFlagsJson,
  type FeatureFlags,
} from "../../src/school/featureFlags";
import {
  ALL_STAFF_AUTH_MODES,
  buildSchoolOrigin,
  isLocalHost,
  isValidSchoolCode,
  normalizeAuthModes,
  type SchoolStatus,
  type StaffAuthMode,
} from "../../src/school/tenantHost";
import { handleMatsAndDiagnostics, listSerializedMats } from "./matsAndDiagnostics";
import type {
  AuditLogRow,
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolTenantStub,
  TenantInitResult,
  TenantSummary,
} from "../schools/types";

import {
  handleBreakGlassLogin,
  handleBreakGlassLogout,
  resolveBreakGlassSession,
} from "./breakglass";

export interface AdminRouterEnv {
  ASSETS: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  SCHOOLS_REGISTRY: SchoolRegistryDB;
  getTenantStub(code: string): SchoolTenantStub;
  getPublicMetricsStub?: () => { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  ADMIN_ALLOWED_EMAILS?: string;
  LOCAL_DEV_ADMIN_EMAIL?: string;
  BREAKGLASS_PASSWORD_HASH?: string;
  BREAKGLASS_TOTP_SECRET?: string;
}

interface SerializedSchool {
  code: string;
  status: SchoolStatus;
  authModes: StaffAuthMode[];
  maxPupils: number;
  dpaVersion: string | null;
  dpaAcceptedAt: number | null;
  dpaAcceptedBy: string | null;
  createdAt: number;
  updatedAt: number;
  deleteAfter: number | null;
  portalUrl: string;
  matId: string | null;
  displayName: string | null;
  pilotExpiresAt: number | null;
  featureFlags: FeatureFlags;
}

const VALID_MUTABLE_STATUSES = new Set<SchoolStatus>(["pilot", "active", "suspended"]);

function noStoreJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

function serializeSchool(row: RegistrySchoolRow): SerializedSchool {
  let authModes: StaffAuthMode[] = [...ALL_STAFF_AUTH_MODES];
  try {
    const parsed = normalizeAuthModes(JSON.parse(row.auth_modes_json));
    if (parsed.length > 0) authModes = parsed;
  } catch {
    // Fallback to default all-modes only for malformed legacy rows.
  }
  return {
    code: row.code,
    status: row.status,
    authModes,
    maxPupils: row.max_pupils,
    dpaVersion: row.dpa_version,
    dpaAcceptedAt: row.dpa_accepted_at,
    dpaAcceptedBy: row.dpa_accepted_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deleteAfter: row.delete_after,
    portalUrl: buildSchoolOrigin(row.code),
    matId: row.mat_id ?? null,
    displayName: row.display_name ?? null,
    pilotExpiresAt: row.pilot_expires_at ?? null,
    featureFlags: parseFeatureFlagsJson(row.feature_flags_json),
  };
}

function randomFiveDigitCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(10000 + (buf[0] % 90000));
}

interface AdminAllowlist {
  exact: Set<string>;
  domains: Set<string>;
}

function parseAllowlist(raw?: string): AdminAllowlist | null {
  if (!raw || !raw.trim()) return null;
  const exact = new Set<string>();
  const domains = new Set<string>();
  for (const part of raw.split(",")) {
    const item = part.trim().toLowerCase();
    if (!item) continue;
    if (item.startsWith("@") && item.length > 1) {
      domains.add(item.slice(1));
    } else {
      exact.add(item);
    }
  }
  return exact.size > 0 || domains.size > 0 ? { exact, domains } : null;
}

function isActorAllowed(email: string, allowlist: AdminAllowlist): boolean {
  if (allowlist.exact.has(email)) return true;
  const atIdx = email.lastIndexOf("@");
  if (atIdx > 0) {
    const domain = email.slice(atIdx + 1);
    if (allowlist.domains.has(domain)) return true;
  }
  return false;
}

function resolveAdminActor(
  request: Request,
  env: AdminRouterEnv,
  url: URL
): { email: string } | { error: Response } {
  const cfEmail = request.headers.get("Cf-Access-Authenticated-User-Email")?.trim().toLowerCase();
  const devEmail =
    !cfEmail && isLocalHost(url.hostname) ? env.LOCAL_DEV_ADMIN_EMAIL?.trim().toLowerCase() : "";
  const actorEmail = cfEmail || devEmail;

  if (!actorEmail) {
    return {
      error: noStoreJson({ error: "Cloudflare Access authentication required." }, 401),
    };
  }

  const allowlist = parseAllowlist(env.ADMIN_ALLOWED_EMAILS);
  if (allowlist && !isActorAllowed(actorEmail, allowlist)) {
    return {
      error: noStoreJson({ error: "You are not authorised for SPLive operator access." }, 403),
    };
  }

  return { email: actorEmail };
}

async function writeAuditLog(
  db: SchoolRegistryDB,
  actorEmail: string,
  action: string,
  schoolCode: string,
  details?: Record<string, unknown>
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO admin_audit_log (id, actor_email, action, school_code, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .bind(
      crypto.randomUUID(),
      actorEmail,
      action,
      schoolCode,
      details ? JSON.stringify(details) : null,
      Date.now()
    )
    .run();
}

export async function handleAdminRequest(
  request: Request,
  env: AdminRouterEnv
): Promise<Response> {
  const url = new URL(request.url);

  if (url.pathname === "/breakglass" || url.pathname === "/breakglass/") {
    const htmlReq = new Request(new URL("/index.html", url.origin).toString(), { method: "GET" });
    const assetRes = await env.ASSETS.fetch(htmlReq);
    if (!assetRes.ok) {
      return noStoreJson({ error: "Admin console asset missing." }, 502);
    }
    const html = (await assetRes.text()).replaceAll('"/assets/', '"/breakglass/assets/');
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  if (url.pathname.startsWith("/breakglass/assets/")) {
    const assetPath = url.pathname.slice("/breakglass".length);
    const assetReq = new Request(new URL(assetPath, url.origin).toString(), { method: "GET" });
    const res = await env.ASSETS.fetch(assetReq);
    const headers = new Headers(res.headers);
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  }

  const isBreakGlassApi = url.pathname.startsWith("/breakglass/api/admin/");
  if (!isBreakGlassApi && !url.pathname.startsWith("/api/admin/")) {
    const res = await env.ASSETS.fetch(request);
    const headers = new Headers(res.headers);
    headers.set("X-Frame-Options", "DENY");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "no-referrer");
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  }

  const writeAudit = (
    actor: string,
    action: string,
    schoolCode: string,
    details?: Record<string, unknown>
  ) => writeAuditLog(env.SCHOOLS_REGISTRY, actor, action, schoolCode, details);

  let apiPath = url.pathname;
  let actorEmail = "";
  let authMode: "access" | "breakglass" = "access";
  let breakGlassExpiresAt: number | undefined;

  if (isBreakGlassApi) {
    apiPath = url.pathname.slice("/breakglass".length);
    if (apiPath === "/api/admin/login" && request.method === "POST") {
      return handleBreakGlassLogin(request, env, writeAudit);
    }
    if (apiPath === "/api/admin/logout" && request.method === "POST") {
      return handleBreakGlassLogout(request, env.SCHOOLS_REGISTRY, writeAudit);
    }
    const session = await resolveBreakGlassSession(request, env.SCHOOLS_REGISTRY);
    if (!session) {
      return noStoreJson({ error: "Break-glass authentication required." }, 401);
    }
    actorEmail = session.email;
    authMode = "breakglass";
    breakGlassExpiresAt = session.expiresAt;
  } else {
    const auth = resolveAdminActor(request, env, url);
    if ("error" in auth) {
      return auth.error;
    }
    actorEmail = auth.email;
  }

  if (apiPath === "/api/admin/me" && request.method === "GET") {
    return noStoreJson({
      email: actorEmail,
      authMode,
      ...(breakGlassExpiresAt !== undefined ? { expiresAt: breakGlassExpiresAt } : {}),
    });
  }

  const matDiagRes = await handleMatsAndDiagnostics(
    request,
    apiPath,
    actorEmail,
    env,
    writeAudit
  );
  if (matDiagRes) return matDiagRes;

  if (apiPath === "/api/admin/overview" && request.method === "GET") {
    const publicPromise = env.getPublicMetricsStub
      ? env
          .getPublicMetricsStub()
          .fetch("https://metrics/internal/metrics")
          .then(async (res) => {
            if (!res.ok) {
              console.error("PUBLIC_METRICS /internal/metrics failed:", res.status, await res.text());
              return null;
            }
            return res.json();
          })
          .catch((err) => {
            console.error("PUBLIC_METRICS fetch error:", err);
            return null;
          })
      : Promise.resolve(null);

    const schoolsPromise = env.SCHOOLS_REGISTRY.prepare(
      "SELECT code, status, auth_modes_json, max_pupils, dpa_version, dpa_accepted_at, dpa_accepted_by, created_at, updated_at, delete_after, mat_id, display_name, pilot_expires_at, feature_flags_json FROM schools ORDER BY created_at DESC"
    ).all<RegistrySchoolRow>();

    const matsPromise = listSerializedMats(env.SCHOOLS_REGISTRY);

    const [publicMetrics, schoolsResult, matsList] = await Promise.all([
      publicPromise,
      schoolsPromise,
      matsPromise,
    ]);
    const rows = schoolsResult.results;

    let activeCount = 0;
    let pilotCount = 0;
    let suspendedCount = 0;
    let dpaAcceptedCount = 0;
    for (const row of rows) {
      if (row.status === "active") activeCount += 1;
      else if (row.status === "pilot") pilotCount += 1;
      else if (row.status === "suspended") suspendedCount += 1;
      if (row.dpa_accepted_at !== null) dpaAcceptedCount += 1;
    }

    const summaryResults = await Promise.allSettled(
      rows.map(async (row) => {
        const res = await env.getTenantStub(row.code).fetch("https://tenant/internal/summary");
        if (!res.ok) return null;
        return (await res.json()) as TenantSummary;
      })
    );

    let totalStudents = 0;
    let liveStudentsNow = 0;
    let activeStudents7d = 0;
    let totalStaff = 0;
    let totalClasses = 0;
    let schoolRounds7d = 0;
    let schoolQuestionsTotal = 0;
    let vaultsConfigured = 0;

    const schoolBreakdown = rows.map((row, idx) => {
      const settled = summaryResults[idx];
      const summary = settled.status === "fulfilled" ? settled.value : null;
      const activePupilCount = Number(summary?.activePupilCount ?? 0);
      const livePupilCount = Number(summary?.livePupilCount ?? 0);
      const activePupils7d = Number(summary?.activePupils7d ?? 0);
      const activeStaffCount = Number(summary?.activeStaffCount ?? 0);
      const classCount = Number(summary?.classCount ?? 0);
      const rounds7d = Number(summary?.rounds7d ?? 0);
      const totalQuestions = Number(summary?.totalQuestions ?? 0);
      const hasRosterVault = Boolean(summary?.hasRosterVault);

      totalStudents += activePupilCount;
      liveStudentsNow += livePupilCount;
      activeStudents7d += activePupils7d;
      totalStaff += activeStaffCount;
      totalClasses += classCount;
      schoolRounds7d += rounds7d;
      schoolQuestionsTotal += totalQuestions;
      if (hasRosterVault) vaultsConfigured += 1;

      const pilotExpiresAt = row.pilot_expires_at ?? null;
      const health = evaluatePilotHealth({
        status: row.status,
        reachable: summary !== null,
        dpaAccepted: row.dpa_accepted_at !== null,
        hasRosterVault,
        activePupilCount,
        activePupils7d,
        rounds7d,
        pilotExpiresAt,
      });

      return {
        code: row.code,
        status: row.status,
        portalUrl: buildSchoolOrigin(row.code),
        maxPupils: row.max_pupils,
        dpaAccepted: row.dpa_accepted_at !== null,
        activePupilCount,
        livePupilCount,
        activePupils7d,
        activeStaffCount,
        classCount,
        rounds7d,
        totalQuestions,
        hasRosterVault,
        reachable: summary !== null,
        matId: row.mat_id ?? null,
        displayName: row.display_name ?? null,
        pilotExpiresAt,
        featureFlags: parseFeatureFlagsJson(row.feature_flags_json),
        health,
      };
    });

    schoolBreakdown.sort((a, b) => b.activePupilCount - a.activePupilCount);

    const matRollup = matsList.map((mat) => {
      const members = schoolBreakdown.filter((s) => s.matId === mat.id);
      return {
        ...mat,
        schoolCount: members.length,
        activePupilCount: members.reduce((sum, s) => sum + s.activePupilCount, 0),
        activePupils7d: members.reduce((sum, s) => sum + s.activePupils7d, 0),
        rounds7d: members.reduce((sum, s) => sum + s.rounds7d, 0),
        atRiskCount: members.filter((s) => s.health.level === "at_risk").length,
        attentionCount: members.filter((s) => s.health.level === "attention").length,
      };
    });

    const atRiskSchools = schoolBreakdown.filter((s) => s.health.level === "at_risk").length;
    const attentionSchools = schoolBreakdown.filter((s) => s.health.level === "attention").length;

    return noStoreJson({
      publicMetrics,
      network: {
        schoolsTotal: rows.length,
        schoolsActive: activeCount,
        schoolsPilot: pilotCount,
        schoolsSuspended: suspendedCount,
        dpaAccepted: dpaAcceptedCount,
        dpaPending: rows.length - dpaAcceptedCount,
        totalStudents,
        liveStudentsNow,
        activeStudents7d,
        totalStaff,
        totalClasses,
        schoolRounds7d,
        schoolQuestionsTotal,
        vaultsConfigured,
        atRiskSchools,
        attentionSchools,
      },
      mats: matRollup,
      schools: schoolBreakdown,
      updatedAt: Date.now(),
    });
  }

  if (apiPath === "/api/admin/demos" && request.method === "GET") {
    const res = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT d.school_code, d.payload_json, d.created_at, d.created_by FROM admin_demo_packs d INNER JOIN schools s ON s.code = d.school_code WHERE s.status = 'pilot' ORDER BY d.created_at DESC"
    ).all<{
      school_code: string;
      payload_json: string;
      created_at: number;
      created_by: string;
    }>();

    const demos: Array<Record<string, unknown>> = [];
    for (const row of res.results) {
      try {
        const parsed = JSON.parse(row.payload_json) as Record<string, unknown>;
        demos.push({
          ...parsed,
          createdAt: row.created_at,
          createdBy: row.created_by,
        });
      } catch {
        // Skip malformed legacy demo records safely.
      }
    }
    return noStoreJson({ demos });
  }

  if (apiPath === "/api/admin/schools" && request.method === "GET") {
    const [schoolsResult, auditResult, mats] = await Promise.all([
      env.SCHOOLS_REGISTRY.prepare(
        "SELECT code, status, auth_modes_json, max_pupils, dpa_version, dpa_accepted_at, dpa_accepted_by, created_at, updated_at, delete_after, mat_id, display_name, pilot_expires_at, feature_flags_json FROM schools ORDER BY created_at DESC"
      ).all<RegistrySchoolRow>(),
      env.SCHOOLS_REGISTRY.prepare(
        "SELECT id, actor_email, action, school_code, details_json, created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT 50"
      ).all<AuditLogRow>(),
      listSerializedMats(env.SCHOOLS_REGISTRY),
    ]);
    return noStoreJson({
      schools: schoolsResult.results.map(serializeSchool),
      mats,
      auditLog: auditResult.results,
    });
  }

  if (apiPath === "/api/admin/schools" && request.method === "POST") {
    let body: {
      code?: unknown;
      status?: unknown;
      authModes?: unknown;
      maxPupils?: unknown;
      matId?: unknown;
      displayName?: unknown;
      pilotExpiresAt?: unknown;
      featureFlags?: unknown;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }

    const requestedStatus =
      body.status === "active" || body.status === "pilot" ? body.status : "pilot";

    const maxPupilsRaw =
      body.maxPupils === undefined ? 600 : Number(body.maxPupils);
    if (!Number.isInteger(maxPupilsRaw) || maxPupilsRaw < 10 || maxPupilsRaw > 5000) {
      return noStoreJson({ error: "maxPupils must be an integer between 10 and 5000." }, 400);
    }

    let authModes: StaffAuthMode[];
    if (body.authModes === undefined) {
      authModes = [...ALL_STAFF_AUTH_MODES];
    } else {
      authModes = normalizeAuthModes(body.authModes);
      if (authModes.length === 0) {
        return noStoreJson({ error: "Select at least one staff login mode." }, 400);
      }
    }

    let code = "";
    if (typeof body.code === "string" && body.code.trim() !== "") {
      const candidate = body.code.trim();
      if (!isValidSchoolCode(candidate)) {
        return noStoreJson({ error: "School code or DfE URN must be 4 to 7 digits." }, 400);
      }
      const existing = await env.SCHOOLS_REGISTRY.prepare(
        "SELECT code FROM schools WHERE code = ?"
      )
        .bind(candidate)
        .first<{ code: string }>();
      if (existing) {
        return noStoreJson({ error: `School code ${candidate} already exists.` }, 409);
      }
      code = candidate;
    } else {
      for (let attempt = 0; attempt < 16; attempt += 1) {
        const candidate = randomFiveDigitCode();
        const existing = await env.SCHOOLS_REGISTRY.prepare(
          "SELECT code FROM schools WHERE code = ?"
        )
          .bind(candidate)
          .first<{ code: string }>();
        if (!existing) {
          code = candidate;
          break;
        }
      }
      if (!code) {
        return noStoreJson({ error: "Unable to allocate a unique school code." }, 503);
      }
    }

    const matId =
      typeof body.matId === "string" && body.matId.trim() ? body.matId.trim() : null;
    const displayName =
      typeof body.displayName === "string" && body.displayName.trim()
        ? body.displayName.trim().slice(0, 100)
        : null;
    const pilotExpiresAt =
      body.pilotExpiresAt !== undefined && body.pilotExpiresAt !== null && body.pilotExpiresAt !== ""
        ? Number.isFinite(Number(body.pilotExpiresAt))
          ? Math.trunc(Number(body.pilotExpiresAt))
          : null
        : null;
    const featureFlags = normalizeFeatureFlags(body.featureFlags);

    const now = Date.now();
    await env.SCHOOLS_REGISTRY.prepare(
      "INSERT INTO schools (code, status, auth_modes_json, max_pupils, dpa_version, dpa_accepted_at, dpa_accepted_by, created_at, updated_at, delete_after, mat_id, display_name, pilot_expires_at, feature_flags_json) VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?, ?, NULL, ?, ?, ?, ?)"
    )
      .bind(
        code,
        requestedStatus,
        JSON.stringify(authModes),
        maxPupilsRaw,
        now,
        now,
        matId,
        displayName,
        pilotExpiresAt,
        JSON.stringify(featureFlags)
      )
      .run();

    const stub = env.getTenantStub(code);
    const initRes = await stub.fetch("https://tenant/internal/init", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, authModes }),
    });
    if (!initRes.ok) {
      await env.SCHOOLS_REGISTRY.prepare("DELETE FROM admin_demo_packs WHERE school_code = ?")
      .bind(code)
      .run();
    await env.SCHOOLS_REGISTRY.prepare("DELETE FROM schools WHERE code = ?").bind(code).run();
      return noStoreJson({ error: "Failed to initialise school tenant database." }, 502);
    }

    const initData = (await initRes.json()) as TenantInitResult;
    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "create_school", code, {
      status: requestedStatus,
      authModes,
      maxPupils: maxPupilsRaw,
    });

    const portalUrl = buildSchoolOrigin(code);
    const school: SerializedSchool = {
      code,
      status: requestedStatus,
      authModes,
      maxPupils: maxPupilsRaw,
      dpaVersion: null,
      dpaAcceptedAt: null,
      dpaAcceptedBy: null,
      createdAt: now,
      updatedAt: now,
      deleteAfter: null,
      portalUrl,
      matId,
      displayName,
      pilotExpiresAt,
      featureFlags,
    };

    return noStoreJson(
      {
        school,
        portalUrl,
        setupUrl: `${portalUrl}/staff/setup?token=${encodeURIComponent(initData.inviteToken)}`,
        inviteExpiresAt: initData.expiresAt,
      },
      201
    );
  }

  const summaryMatch = /^\/api\/admin\/schools\/(\d{4,7})\/summary$/.exec(apiPath);
  if (summaryMatch && request.method === "GET") {
    const code = summaryMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT code FROM schools WHERE code = ?")
      .bind(code)
      .first<{ code: string }>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }
    const stub = env.getTenantStub(code);
    const res = await stub.fetch("https://tenant/internal/summary");
    if (!res.ok) {
      return noStoreJson({ error: "Unable to read school summary." }, 502);
    }
    const summary = (await res.json()) as TenantSummary;
    return noStoreJson(summary);
  }

  const seedDemoMatch = /^\/api\/admin\/schools\/(\d{4,7})\/seed-demo$/.exec(apiPath);
  if (seedDemoMatch && request.method === "POST") {
    const code = seedDemoMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT code, status FROM schools WHERE code = ?"
    )
      .bind(code)
      .first<{ code: string; status: SchoolStatus }>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }
    if (existing.status !== "pilot") {
      return noStoreJson({ error: "Demo data can only be loaded into a Pilot school." }, 403);
    }

    const stub = env.getTenantStub(code);
    const seedRes = await stub.fetch("https://tenant/internal/seed-demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorEmail }),
    });
    const data = (await seedRes.json().catch(() => null)) as
      | {
          adminLogin?: { email: string; password: string; role: string };
          teacherLogin?: { email: string; password: string; role: string; classLabel: string };
          vaultPassphrase?: string;
          recoveryKey?: string;
          samplePupil?: {
            displayName: string;
            classLabel: string;
            handle: string;
            pinType: string;
            pin: string;
          };
          counts?: { classes: number; pupils: number; batches: number };
          error?: string;
        }
      | null;
    if (!seedRes.ok || !data?.adminLogin) {
      return noStoreJson(
        { error: data?.error ?? "Failed to load demo data." },
        seedRes.status
      );
    }

    const now = Date.now();
    await env.SCHOOLS_REGISTRY.prepare(
      "UPDATE schools SET dpa_version = ?, dpa_accepted_at = ?, dpa_accepted_by = ?, updated_at = ? WHERE code = ?"
    )
      .bind("2026-12-v1", now, data.adminLogin.email, now, code)
      .run();

    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "seed_demo", code, {
      ...(data.counts ?? {}),
    });

    const portalUrl = buildSchoolOrigin(code);
    const payload = {
      code,
      portalUrl,
      staffUrl: `${portalUrl}/staff/`,
      ...data,
    };

    await env.SCHOOLS_REGISTRY.prepare(
      "INSERT INTO admin_demo_packs (school_code, payload_json, created_at, created_by) VALUES (?, ?, ?, ?) ON CONFLICT(school_code) DO UPDATE SET payload_json = excluded.payload_json, created_at = excluded.created_at, created_by = excluded.created_by"
    )
      .bind(code, JSON.stringify(payload), now, actorEmail)
      .run();

    return noStoreJson(
      {
        ...payload,
        createdAt: now,
        createdBy: actorEmail,
      },
      201
    );
  }

  const inviteMatch = /^\/api\/admin\/schools\/(\d{4,7})\/invite$/.exec(apiPath);
  if (inviteMatch && request.method === "POST") {
    const code = inviteMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT code FROM schools WHERE code = ?")
      .bind(code)
      .first<{ code: string }>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }
    let email: string | undefined;
    try {
      const body = (await request.json()) as { email?: unknown };
      if (typeof body.email === "string" && body.email.trim()) {
        email = body.email.trim().toLowerCase();
      }
    } catch {
      // Optional body.
    }
    const stub = env.getTenantStub(code);
    const res = await stub.fetch("https://tenant/internal/invite-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(email ? { email } : {}),
    });
    if (!res.ok) {
      return noStoreJson({ error: "Failed to create invite link." }, 502);
    }
    const invite = (await res.json()) as { inviteToken: string; expiresAt: number };
    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "issue_invite", code, {
      ...(email ? { email } : {}),
    });
    const portalUrl = buildSchoolOrigin(code);
    return noStoreJson({
      setupUrl: `${portalUrl}/staff/setup?token=${encodeURIComponent(invite.inviteToken)}`,
      inviteExpiresAt: invite.expiresAt,
    });
  }

  const supportMatch = /^\/api\/admin\/schools\/(\d{4,7})\/support-session$/.exec(apiPath);
  if (supportMatch && request.method === "POST") {
    const code = supportMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT code FROM schools WHERE code = ?")
      .bind(code)
      .first<{ code: string }>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }
    let body: { reason?: unknown; breakGlass?: unknown } = {};
    try {
      body = (await request.json()) as { reason?: unknown; breakGlass?: unknown };
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }
    const reason = typeof body.reason === "string" ? body.reason.trim() : "";
    const breakGlass = body.breakGlass === true;
    if (reason.length < 5) {
      return noStoreJson({ error: "Enter a ticket or support reason (at least 5 characters)." }, 400);
    }

    const stub = env.getTenantStub(code);
    const res = await stub.fetch("https://tenant/internal/support-ticket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorEmail, reason, breakGlass }),
    });
    const data = (await res.json().catch(() => null)) as
      | { ticket?: string; expiresAt?: number; error?: string; requiresBreakGlass?: boolean }
      | null;
    if (!res.ok || !data?.ticket) {
      return noStoreJson(
        {
          error: data?.error ?? "Unable to create support session.",
          requiresBreakGlass: Boolean(data?.requiresBreakGlass),
        },
        res.status
      );
    }

    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "open_support_session", code, {
      reason,
      breakGlass,
    });
    const portalUrl = buildSchoolOrigin(code);
    return noStoreJson({
      supportUrl: `${portalUrl}/api/school/staff/support/enter?ticket=${encodeURIComponent(data.ticket)}`,
      expiresAt: data.expiresAt,
    });
  }

  const schoolMatch = /^\/api\/admin\/schools\/(\d{4,7})$/.exec(apiPath);
  if (schoolMatch && request.method === "PATCH") {
    const code = schoolMatch[1];
    const existing = await env.SCHOOLS_REGISTRY.prepare(
      "SELECT code, status, auth_modes_json, max_pupils, dpa_version, dpa_accepted_at, dpa_accepted_by, created_at, updated_at, delete_after, mat_id, display_name, pilot_expires_at, feature_flags_json FROM schools WHERE code = ?"
    )
      .bind(code)
      .first<RegistrySchoolRow>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }

    let body: {
      status?: unknown;
      authModes?: unknown;
      maxPupils?: unknown;
      matId?: unknown;
      displayName?: unknown;
      pilotExpiresAt?: unknown;
      featureFlags?: unknown;
    } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return noStoreJson({ error: "Invalid JSON body." }, 400);
    }

    let nextStatus = existing.status;
    if (body.status !== undefined) {
      if (typeof body.status !== "string" || !VALID_MUTABLE_STATUSES.has(body.status as SchoolStatus)) {
        return noStoreJson({ error: "Invalid status. Use pilot, active, or suspended." }, 400);
      }
      nextStatus = body.status as SchoolStatus;
    }

    let nextAuthModesJson = existing.auth_modes_json;
    let nextAuthModesParsed: StaffAuthMode[] | undefined;
    if (body.authModes !== undefined) {
      const modes = normalizeAuthModes(body.authModes);
      if (modes.length === 0) {
        return noStoreJson({ error: "Select at least one staff login mode." }, 400);
      }
      nextAuthModesParsed = modes;
      nextAuthModesJson = JSON.stringify(modes);
    }

    let nextMaxPupils = existing.max_pupils;
    if (body.maxPupils !== undefined) {
      const n = Number(body.maxPupils);
      if (!Number.isInteger(n) || n < 10 || n > 5000) {
        return noStoreJson({ error: "maxPupils must be an integer between 10 and 5000." }, 400);
      }
      nextMaxPupils = n;
    }

    let nextMatId = existing.mat_id ?? null;
    if (body.matId !== undefined) {
      nextMatId =
        typeof body.matId === "string" && body.matId.trim() ? body.matId.trim() : null;
    }
    let nextDisplayName = existing.display_name ?? null;
    if (body.displayName !== undefined) {
      nextDisplayName =
        typeof body.displayName === "string" && body.displayName.trim()
          ? body.displayName.trim().slice(0, 100)
          : null;
    }
    let nextPilotExpiresAt = existing.pilot_expires_at ?? null;
    if (body.pilotExpiresAt !== undefined) {
      if (body.pilotExpiresAt === null || body.pilotExpiresAt === "") {
        nextPilotExpiresAt = null;
      } else {
        const n = Number(body.pilotExpiresAt);
        if (!Number.isFinite(n) || n < 0) {
          return noStoreJson({ error: "Invalid pilotExpiresAt timestamp." }, 400);
        }
        nextPilotExpiresAt = Math.trunc(n);
      }
    }
    let nextFeatureFlags: FeatureFlags = parseFeatureFlagsJson(existing.feature_flags_json);
    const hasFeatureFlagsUpdate = body.featureFlags !== undefined;
    if (hasFeatureFlagsUpdate) {
      nextFeatureFlags = mergeFeatureFlags(nextFeatureFlags, body.featureFlags);
    }
    const nextFeatureFlagsJson = JSON.stringify(nextFeatureFlags);

    const updatedAt = Date.now();
    await env.SCHOOLS_REGISTRY.prepare(
      "UPDATE schools SET status = ?, auth_modes_json = ?, max_pupils = ?, mat_id = ?, display_name = ?, pilot_expires_at = ?, feature_flags_json = ?, updated_at = ? WHERE code = ?"
    )
      .bind(
        nextStatus,
        nextAuthModesJson,
        nextMaxPupils,
        nextMatId,
        nextDisplayName,
        nextPilotExpiresAt,
        nextFeatureFlagsJson,
        updatedAt,
        code
      )
      .run();

    if (nextStatus === "active") {
      await env.SCHOOLS_REGISTRY.prepare(
        "DELETE FROM admin_demo_packs WHERE school_code = ?"
      )
        .bind(code)
        .run();
    }

    const stub = env.getTenantStub(code);
    await stub.fetch("https://tenant/internal/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        ...(nextAuthModesParsed ? { authModes: nextAuthModesParsed } : {}),
        ...(hasFeatureFlagsUpdate ? { featureFlags: nextFeatureFlags } : {}),
      }),
    });

    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "update_school", code, {
      status: nextStatus,
      ...(nextAuthModesParsed ? { authModes: nextAuthModesParsed } : {}),
      maxPupils: nextMaxPupils,
      ...(body.matId !== undefined ? { matId: nextMatId } : {}),
      ...(body.pilotExpiresAt !== undefined ? { pilotExpiresAt: nextPilotExpiresAt } : {}),
      ...(hasFeatureFlagsUpdate ? { featureFlags: nextFeatureFlags } : {}),
    });

    const updatedRow: RegistrySchoolRow = {
      ...existing,
      status: nextStatus,
      auth_modes_json: nextAuthModesJson,
      max_pupils: nextMaxPupils,
      mat_id: nextMatId,
      display_name: nextDisplayName,
      pilot_expires_at: nextPilotExpiresAt,
      feature_flags_json: nextFeatureFlagsJson,
      updated_at: updatedAt,
    };
    return noStoreJson({ school: serializeSchool(updatedRow) });
  }

  if (schoolMatch && request.method === "DELETE") {
    const code = schoolMatch[1];
    let body: { confirmCode?: unknown } = {};
    try {
      body = (await request.json()) as { confirmCode?: unknown };
    } catch {
      return noStoreJson({ error: "Confirmation JSON body { confirmCode } is required." }, 400);
    }
    if (body.confirmCode !== code) {
      return noStoreJson(
        { error: "Confirmation code does not match the school code being wiped." },
        400
      );
    }

    const existing = await env.SCHOOLS_REGISTRY.prepare("SELECT code FROM schools WHERE code = ?")
      .bind(code)
      .first<{ code: string }>();
    if (!existing) {
      return noStoreJson({ error: "School not found." }, 404);
    }

    const stub = env.getTenantStub(code);
    const wipeRes = await stub.fetch("https://tenant/internal/wipe", { method: "POST" });
    if (!wipeRes.ok) {
      return noStoreJson({ error: "Failed to wipe school tenant storage." }, 502);
    }

    await env.SCHOOLS_REGISTRY.prepare("DELETE FROM admin_demo_packs WHERE school_code = ?")
      .bind(code)
      .run();
    await env.SCHOOLS_REGISTRY.prepare("DELETE FROM schools WHERE code = ?").bind(code).run();
    await writeAuditLog(env.SCHOOLS_REGISTRY, actorEmail, "wipe_school", code, {
      wiped: true,
    });

    return noStoreJson({ deleted: true, code });
  }

  return noStoreJson({ error: "Not found" }, 404);
}
