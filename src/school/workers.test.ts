import { describe, expect, it } from "vitest";
import { handleAdminRequest } from "../../worker/admin/router";
import { generateTotpCode, generateTotpSecret, hashSecret } from "../../worker/schools/crypto";
import { handleSchoolsRequest } from "../../worker/schools/router";
import type {
  AuditLogRow,
  MatRow,
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolRegistryStatement,
  SchoolTenantStub,
} from "../../worker/schools/types";

function createInMemoryRegistry(): SchoolRegistryDB {
  const schools = new Map<string, RegistrySchoolRow>();
  const mats = new Map<string, MatRow>();
  const audit: AuditLogRow[] = [];
  const bgSessions = new Map<string, { actor_email: string; created_at: number; expires_at: number }>();
  let bgAttempts: { failed_count: number; locked_until: number; last_attempt_at: number } | null = null;

  return {
    prepare(query: string): SchoolRegistryStatement {
      let args: unknown[] = [];
      const stmt: SchoolRegistryStatement = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T>() {
          if (query.includes("FROM schools WHERE code = ?")) {
            const row = schools.get(String(args[0])) ?? null;
            return row as T | null;
          }
          if (query.includes("FROM mats WHERE id = ?")) {
            const row = mats.get(String(args[0])) ?? null;
            return row as T | null;
          }
          if (query.includes("FROM admin_breakglass_sessions WHERE token_hash = ?")) {
            const hash = String(args[0]);
            const now = Number(args[1]);
            const row = bgSessions.get(hash);
            if (!row || row.expires_at <= now) return null;
            return { actor_email: row.actor_email, expires_at: row.expires_at } as T;
          }
          if (query.includes("FROM admin_breakglass_attempts WHERE id = 1")) {
            return (bgAttempts ? { ...bgAttempts } : null) as T | null;
          }
          return null;
        },
        async all<T>() {
          if (query.includes("FROM schools WHERE mat_id = ?")) {
            const matId = String(args[0]);
            return { results: [...schools.values()].filter((s) => s.mat_id === matId) as T[] };
          }
          if (query.includes("GROUP BY mat_id")) {
            const counts = new Map<string, number>();
            for (const s of schools.values()) {
              if (s.mat_id) counts.set(s.mat_id, (counts.get(s.mat_id) ?? 0) + 1);
            }
            return {
              results: [...counts.entries()].map(([mat_id, cnt]) => ({ mat_id, cnt })) as T[],
            };
          }
          if (query.includes("FROM mats ORDER BY")) {
            const results = [...mats.values()].sort((a, b) => a.name.localeCompare(b.name));
            return { results: results as T[] };
          }
          if (query.includes("FROM schools ORDER BY")) {
            const results = [...schools.values()].sort((a, b) => b.created_at - a.created_at);
            return { results: results as T[] };
          }
          if (query.includes("FROM admin_audit_log ORDER BY")) {
            const results = [...audit].sort((a, b) => b.created_at - a.created_at).slice(0, 50);
            return { results: results as T[] };
          }
          return { results: [] as T[] };
        },
        async run() {
          if (query.startsWith("INSERT INTO mats")) {
            const [id, name, notes, createdAt, updatedAt] = args;
            mats.set(String(id), {
              id: String(id),
              name: String(name),
              notes: notes === null ? null : String(notes),
              created_at: Number(createdAt),
              updated_at: Number(updatedAt),
            });
            return { success: true };
          }
          if (query.startsWith("UPDATE mats SET")) {
            const [name, notes, updatedAt, id] = args;
            const prev = mats.get(String(id));
            if (prev) {
              mats.set(String(id), {
                ...prev,
                name: String(name),
                notes: notes === null ? null : String(notes),
                updated_at: Number(updatedAt),
              });
            }
            return { success: true };
          }
          if (query.startsWith("DELETE FROM mats WHERE id = ?")) {
            mats.delete(String(args[0]));
            return { success: true };
          }
          if (query.startsWith("INSERT INTO schools")) {
            const [
              code,
              status,
              authModesJson,
              maxPupils,
              createdAt,
              updatedAt,
              matId,
              displayName,
              pilotExpiresAt,
              featureFlagsJson,
            ] = args;
            schools.set(String(code), {
              code: String(code),
              status: status as RegistrySchoolRow["status"],
              auth_modes_json: String(authModesJson),
              max_pupils: Number(maxPupils),
              dpa_version: null,
              dpa_accepted_at: null,
              dpa_accepted_by: null,
              created_at: Number(createdAt),
              updated_at: Number(updatedAt),
              delete_after: null,
              mat_id: matId === null || matId === undefined ? null : String(matId),
              display_name:
                displayName === null || displayName === undefined ? null : String(displayName),
              pilot_expires_at:
                pilotExpiresAt === null || pilotExpiresAt === undefined
                  ? null
                  : Number(pilotExpiresAt),
              feature_flags_json: featureFlagsJson ? String(featureFlagsJson) : "{}",
            });
            return { success: true };
          }
          if (query.startsWith("UPDATE schools SET mat_id = NULL WHERE mat_id = ?")) {
            const matId = String(args[0]);
            for (const [code, row] of schools.entries()) {
              if (row.mat_id === matId) schools.set(code, { ...row, mat_id: null });
            }
            return { success: true };
          }
          if (query.startsWith("UPDATE schools SET feature_flags_json = ?")) {
            const [flagsJson, expiry, updatedAt, code] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                feature_flags_json: String(flagsJson),
                pilot_expires_at: expiry === null ? null : Number(expiry),
                updated_at: Number(updatedAt),
              });
            }
            return { success: true };
          }
          if (query.startsWith("UPDATE schools SET dpa_version = ?")) {
            const [dpaVersion, dpaAcceptedAt, dpaAcceptedBy, updatedAt, code] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                dpa_version: String(dpaVersion),
                dpa_accepted_at: Number(dpaAcceptedAt),
                dpa_accepted_by: String(dpaAcceptedBy),
                updated_at: Number(updatedAt),
              });
            }
            return { success: true };
          }
          if (query.startsWith("UPDATE schools SET")) {
            const [
              status,
              authModesJson,
              maxPupils,
              matId,
              displayName,
              pilotExpiresAt,
              featureFlagsJson,
              updatedAt,
              code,
            ] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                status: status as RegistrySchoolRow["status"],
                auth_modes_json: String(authModesJson),
                max_pupils: Number(maxPupils),
                mat_id: matId === null || matId === undefined ? null : String(matId),
                display_name:
                  displayName === null || displayName === undefined ? null : String(displayName),
                pilot_expires_at:
                  pilotExpiresAt === null || pilotExpiresAt === undefined
                    ? null
                    : Number(pilotExpiresAt),
                feature_flags_json: featureFlagsJson ? String(featureFlagsJson) : prev.feature_flags_json,
                updated_at: Number(updatedAt),
              });
            }
            return { success: true };
          }
          if (query.startsWith("DELETE FROM schools WHERE code = ?")) {
            schools.delete(String(args[0]));
            return { success: true };
          }
          if (query.startsWith("INSERT INTO admin_audit_log")) {
            const [id, actorEmail, action, schoolCode, detailsJson, createdAt] = args;
            audit.push({
              id: String(id),
              actor_email: String(actorEmail),
              action: String(action),
              school_code: String(schoolCode),
              details_json: detailsJson === null ? null : String(detailsJson),
              created_at: Number(createdAt),
            });
            return { success: true };
          }
          if (query.startsWith("INSERT INTO admin_breakglass_attempts")) {
            if (query.includes("VALUES (1, 0, 0, ?)")) {
              bgAttempts = { failed_count: 0, locked_until: 0, last_attempt_at: Number(args[0]) };
            } else {
              bgAttempts = {
                failed_count: Number(args[0]),
                locked_until: Number(args[1]),
                last_attempt_at: Number(args[2]),
              };
            }
            return { success: true };
          }
          if (query.startsWith("DELETE FROM admin_breakglass_sessions WHERE expires_at <=")) {
            const now = Number(args[0]);
            for (const [key, val] of bgSessions.entries()) {
              if (val.expires_at <= now) bgSessions.delete(key);
            }
            return { success: true };
          }
          if (query.startsWith("DELETE FROM admin_breakglass_sessions WHERE token_hash = ?")) {
            bgSessions.delete(String(args[0]));
            return { success: true };
          }
          if (query.startsWith("INSERT INTO admin_breakglass_sessions")) {
            const [tokenHash, actorEmail, createdAt, expiresAt] = args;
            bgSessions.set(String(tokenHash), {
              actor_email: String(actorEmail),
              created_at: Number(createdAt),
              expires_at: Number(expiresAt),
            });
            return { success: true };
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function createFakeTenantStubs() {
  const calls: Array<{ code: string; path: string; method: string; featureFlagsHeader?: string | null }> = [];
  const state = new Map<string, { initialized: boolean; authModes: string[]; status?: string }>();

  function getTenantStub(code: string): SchoolTenantStub {
    return {
      async fetch(input: RequestInfo | URL, init?: RequestInit) {
        const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
        const method = init?.method ?? (input instanceof Request ? input.method : "GET");
        const hdrs = input instanceof Request ? input.headers : new Headers(init?.headers);
        calls.push({
          code,
          path: url.pathname,
          method,
          featureFlagsHeader: hdrs.get("X-School-Feature-Flags"),
        });

        if (url.pathname === "/internal/init" && method === "POST") {
          const body = JSON.parse(String(init?.body ?? "{}")) as { authModes?: string[] };
          state.set(code, { initialized: true, authModes: body.authModes ?? ["local"] });
          return Response.json(
            { code, initialized: true, inviteToken: `tok-${code}`, expiresAt: Date.now() + 60_000 },
            { status: 201 }
          );
        }
        if (url.pathname === "/internal/invite-admin" && method === "POST") {
          return Response.json({ inviteToken: `tok2-${code}`, expiresAt: Date.now() + 60_000 });
        }
        if (url.pathname === "/internal/config" && method === "POST") {
          const body = JSON.parse(String(init?.body ?? "{}")) as { authModes?: string[]; status?: string };
          const prev = state.get(code) ?? { initialized: true, authModes: ["local"] };
          state.set(code, {
            ...prev,
            ...(body.authModes ? { authModes: body.authModes } : {}),
            ...(body.status ? { status: body.status } : {}),
          });
          return Response.json({ ok: true });
        }
        if (url.pathname === "/internal/summary" && method === "GET") {
          const current = state.get(code);
          return Response.json({
            code,
            initialized: Boolean(current?.initialized),
            dpaAccepted: false,
            dpaAcceptedAt: null,
            staffCount: 1,
            activeStaffCount: 1,
            classCount: 2,
            activePupilCount: 30,
            livePupilCount: 4,
            activePupils7d: 22,
            rounds7d: 85,
            totalQuestions: 1200,
            hasRosterVault: true,
            authModes: current?.authModes ?? ["local"],
          });
        }
        if (url.pathname === "/internal/diagnostics" && method === "GET") {
          const flagsRaw = hdrs.get("X-School-Feature-Flags");
          return Response.json({
            code,
            checkedAt: Date.now(),
            schemaOk: true,
            missingTables: [],
            tableCounts: { staffUsers: 2, classes: 3, pupils: 24, attemptBatches: 120 },
            activeLockouts: 0,
            dpaAccepted: true,
            dpaVersion: "2026-12-v1",
            ssoConfigured: { entraTenantId: false, googleHostedDomain: false, allowedDomainCount: 0 },
            authModes: ["local"],
            featureFlags: flagsRaw ? JSON.parse(flagsRaw) : {},
            recentAuditActions: [{ action: "create_class", actorType: "staff", createdAt: Date.now() }],
          });
        }
        if (url.pathname === "/api/school/pupil/me") {
          return Response.json({ ok: true });
        }
        if (url.pathname === "/internal/wipe" && method === "POST") {
          state.delete(code);
          return Response.json({ wiped: true });
        }
        if (url.pathname === "/api/school/status" && method === "GET") {
          const current = state.get(code);
          return Response.json({
            code,
            initialized: Boolean(current?.initialized),
            dpaAccepted: false,
            authModes: current?.authModes ?? ["local"],
          });
        }
        return Response.json({ error: "Not found" }, { status: 404 });
      },
    };
  }

  return { calls, state, getTenantStub };
}

describe("splive-admin & splive-schools routers", () => {
  it("enforces Cloudflare Access authentication and operator allowlist", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const env = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      ADMIN_ALLOWED_EMAILS: "owner@example.uk",
    };

    const unauth = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools"),
      env
    );
    expect(unauth.status).toBe(401);

    const forbidden = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        headers: { "Cf-Access-Authenticated-User-Email": "intruder@example.uk" },
      }),
      env
    );
    expect(forbidden.status).toBe(403);
  });

  it("provisions, inspects, suspends, serves, and GDPR-wipes a school tenant cleanly", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const adminEnv = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      ADMIN_ALLOWED_EMAILS: "owner@example.uk",
    };
    const schoolsEnv = {
      ASSETS: { fetch: async () => new Response("<html>school-app</html>", { status: 200 }) },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
    };
    const authHeaders = {
      "Cf-Access-Authenticated-User-Email": "owner@example.uk",
      "Content-Type": "application/json",
    };

    // Unknown school returns 404 without touching DO.
    const unknownRes = await handleSchoolsRequest(
      new Request("https://learn-9999.splive.uk/"),
      schoolsEnv
    );
    expect(unknownRes.status).toBe(404);
    expect(stubs.calls).toHaveLength(0);

    // Public learn.splive.uk is rejected by the multi-tenant school router.
    const publicHostRes = await handleSchoolsRequest(
      new Request("https://learn.splive.uk/"),
      schoolsEnv
    );
    expect(publicHostRes.status).toBe(404);

    // Public /internal/* is blocked.
    const internalBlocked = await handleSchoolsRequest(
      new Request("https://learn-0123.splive.uk/internal/wipe", { method: "POST" }),
      schoolsEnv
    );
    expect(internalBlocked.status).toBe(403);

    // Create school 0123 via operator admin API.
    const createRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: "0123", status: "pilot", authModes: ["local", "microsoft"] }),
      }),
      adminEnv
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { portalUrl: string; setupUrl: string };
    expect(created.portalUrl).toBe("https://learn-0123.splive.uk");
    expect(created.setupUrl).toContain("https://learn-0123.splive.uk/staff/setup?token=tok-0123");

    // Duplicate code returns 409.
    const dupRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: "0123" }),
      }),
      adminEnv
    );
    expect(dupRes.status).toBe(409);

    // Active school serves portal with security headers and school tag.
    const portalRes = await handleSchoolsRequest(
      new Request("https://learn-0123.splive.uk/"),
      schoolsEnv
    );
    expect(portalRes.status).toBe(200);
    expect(portalRes.headers.get("X-SPLive-School")).toBe("0123");
    expect(portalRes.headers.get("X-Frame-Options")).toBe("DENY");
    expect(portalRes.headers.get("Referrer-Policy")).toBe("no-referrer");

    // Summary fetches aggregate counts from tenant DO.
    const summaryRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools/0123/summary", {
        headers: authHeaders,
      }),
      adminEnv
    );
    expect(summaryRes.status).toBe(200);
    const summary = (await summaryRes.json()) as { activePupilCount: number };
    expect(summary.activePupilCount).toBe(30);

    // Suspend school -> school portal returns 403.
    const suspendRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools/0123", {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "suspended" }),
      }),
      adminEnv
    );
    expect(suspendRes.status).toBe(200);

    const pausedRes = await handleSchoolsRequest(
      new Request("https://learn-0123.splive.uk/"),
      schoolsEnv
    );
    expect(pausedRes.status).toBe(403);

    // Delete without matching confirmCode is rejected.
    const badDeleteRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools/0123", {
        method: "DELETE",
        headers: authHeaders,
        body: JSON.stringify({ confirmCode: "0000" }),
      }),
      adminEnv
    );
    expect(badDeleteRes.status).toBe(400);

    // Confirmed GDPR wipe clears DO and removes registry entry.
    const deleteRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools/0123", {
        method: "DELETE",
        headers: authHeaders,
        body: JSON.stringify({ confirmCode: "0123" }),
      }),
      adminEnv
    );
    expect(deleteRes.status).toBe(200);
    expect(stubs.state.has("0123")).toBe(false);

    const afterWipeRes = await handleSchoolsRequest(
      new Request("https://learn-0123.splive.uk/"),
      schoolsEnv
    );
    expect(afterWipeRes.status).toBe(404);

    // Audit log recorded create, update, and wipe.
    const listRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        headers: authHeaders,
      }),
      adminEnv
    );
    const listData = (await listRes.json()) as {
      schools: unknown[];
      auditLog: Array<{ action: string }>;
    };
    expect(listData.schools).toHaveLength(0);
    expect(listData.auditLog.map((e) => e.action)).toEqual([
      "wipe_school",
      "update_school",
      "create_school",
    ]);
  });

  it("handles SSO 501, /staff/setup SPA rewrite, and DPA registry sync header stripping", async () => {
    const db = createInMemoryRegistry();
    const assetRequests: string[] = [];
    const schoolsEnv = {
      ASSETS: {
        fetch: async (input: RequestInfo | URL) => {
          const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
          assetRequests.push(new URL(url).pathname);
          return new Response("<html>staff-app</html>", { status: 200 });
        },
      },
      SCHOOLS_REGISTRY: db,
      getTenantStub: () => ({
        async fetch() {
          return Response.json(
            { staff: { role: "admin" } },
            {
              status: 201,
              headers: { "X-SPLive-Dpa-Accepted": "head@school.uk|1700000000000|2026-12-v1" },
            }
          );
        },
      }),
    };

    await db
      .prepare(
        "INSERT INTO schools (code, status, auth_modes_json, max_pupils, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind("0456", "pilot", JSON.stringify(["local", "microsoft"]), 600, 100, 100)
      .run();

    // Honest 501 when SSO OAuth credentials are not configured
    const ssoRes = await handleSchoolsRequest(
      new Request("https://learn-0456.splive.uk/api/school/staff/sso/microsoft"),
      schoolsEnv
    );
    expect(ssoRes.status).toBe(501);

    // /staff/setup rewrites cleanly to /staff/index.html
    const staffPage = await handleSchoolsRequest(
      new Request("https://learn-0456.splive.uk/staff/setup?token=abc"),
      schoolsEnv
    );
    expect(staffPage.status).toBe(200);
    expect(assetRequests).toEqual(["/staff/index.html"]);

    // Internal DPA sync header updates D1 and is stripped from client response
    const setupRes = await handleSchoolsRequest(
      new Request("https://learn-0456.splive.uk/api/school/staff/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
      schoolsEnv
    );
    expect(setupRes.status).toBe(201);
    expect(setupRes.headers.get("X-SPLive-Dpa-Accepted")).toBeNull();

    const row = await db
      .prepare("SELECT dpa_version, dpa_accepted_at, dpa_accepted_by FROM schools WHERE code = ?")
      .bind("0456")
      .first<RegistrySchoolRow>();
    expect(row?.dpa_version).toBe("2026-12-v1");
    expect(row?.dpa_accepted_at).toBe(1700000000000);
    expect(row?.dpa_accepted_by).toBe("head@school.uk");
  });

  it("auto-allocates 5-digit codes and forwards pupil routes on 6-digit URN & 7-digit hosts", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const adminEnv = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      ADMIN_ALLOWED_EMAILS: "owner@example.uk",
    };
    const schoolsEnv = {
      ASSETS: { fetch: async () => new Response("school-app") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
    };
    const authHeaders = {
      "Cf-Access-Authenticated-User-Email": "owner@example.uk",
      "Content-Type": "application/json",
    };

    const autoCreate = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ status: "pilot" }),
      }),
      adminEnv
    );
    expect(autoCreate.status).toBe(201);
    const autoData = (await autoCreate.json()) as { school: { code: string } };
    expect(autoData.school.code).toMatch(/^\d{5}$/);

    // 7-digit Scotland/Wales/NI code
    const sevenCreate = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ code: "5241234", status: "active" }),
      }),
      adminEnv
    );
    expect(sevenCreate.status).toBe(201);

    const pupilForward = await handleSchoolsRequest(
      new Request("https://learn-5241234.splive.uk/api/school/pupil/lookup?handle=blue-otter"),
      schoolsEnv
    );
    // Stub returns 404 for unmocked path, confirming it forwarded to SchoolTenantDO 5241234
    expect(pupilForward.status).toBe(404);
    expect(stubs.calls.some((c) => c.code === "5241234" && c.path === "/api/school/pupil/lookup")).toBe(
      true
    );
  });

  it("handles X-SPLive-School-Wiped by deleting registry row, auditing, and stripping header", async () => {
    const db = createInMemoryRegistry();
    await db
      .prepare(
        "INSERT INTO schools (code, status, auth_modes_json, max_pupils, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)"
      )
      .bind("134567", "active", JSON.stringify(["local"]), 600, 100, 100)
      .run();

    const schoolsEnv = {
      ASSETS: { fetch: async () => new Response("school-app") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: () => ({
        async fetch() {
          return Response.json(
            { wiped: true, code: "134567" },
            {
              status: 200,
              headers: { "X-SPLive-School-Wiped": "134567|admin@school.sch.uk" },
            }
          );
        },
      }),
    };

    const res = await handleSchoolsRequest(
      new Request("https://learn-134567.splive.uk/api/school/staff/gdpr-wipe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmCode: "134567" }),
      }),
      schoolsEnv
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("X-SPLive-School-Wiped")).toBeNull();

    const schoolRow = await db
      .prepare("SELECT code FROM schools WHERE code = ?")
      .bind("134567")
      .first();
    expect(schoolRow).toBeNull();

    const audit = await db
      .prepare("SELECT action, school_code, actor_email FROM admin_audit_log ORDER BY created_at DESC LIMIT 50")
      .all<{ action: string; school_code: string; actor_email: string }>();
    expect(audit.results).toHaveLength(1);
    expect(audit.results[0]).toMatchObject({
      action: "school_self_wipe",
      school_code: "134567",
      actor_email: "admin@school.sch.uk",
    });
  });

  it("supports @domain allowlist entries without matching lookalike domains", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const env = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      ADMIN_ALLOWED_EMAILS: "@example.uk",
    };

    const allowed = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/me", {
        headers: { "Cf-Access-Authenticated-User-Email": "alice@example.uk" },
      }),
      env
    );
    expect(allowed.status).toBe(200);
    expect(await allowed.json()).toMatchObject({ email: "alice@example.uk", authMode: "access" });

    const lookalike = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/me", {
        headers: { "Cf-Access-Authenticated-User-Email": "alice@evil-example.uk" },
      }),
      env
    );
    expect(lookalike.status).toBe(403);

    const other = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/me", {
        headers: { "Cf-Access-Authenticated-User-Email": "other@gmail.com" },
      }),
      env
    );
    expect(other.status).toBe(403);
  });

  it("returns 501 when break-glass secrets are missing and blocks Access header spoofing", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const env = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
    };

    const unconfigured = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "secret", totpCode: "123456" }),
      }),
      env
    );
    expect(unconfigured.status).toBe(501);

    const spoofed = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/schools", {
        headers: { "Cf-Access-Authenticated-User-Email": "alice@example.uk" },
      }),
      env
    );
    expect(spoofed.status).toBe(401);
  });

  it("enforces break-glass lockout, session cookie isolation, auditing, and logout", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const password = "correct-horse-battery-staple-long-breakglass-pass";
    const passwordHash = await hashSecret(password);
    const totpSecret = generateTotpSecret();
    const env = {
      ASSETS: {
        fetch: async (input: RequestInfo | URL) => {
          const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
          if (u.pathname === "/index.html") {
            return new Response('<html><script src="/assets/app.js"></script></html>', {
              headers: { "Content-Type": "text/html" },
            });
          }
          if (u.pathname === "/assets/app.js") {
            return new Response("console.log('ok');", {
              headers: { "Content-Type": "application/javascript" },
            });
          }
          return new Response("missing", { status: 404 });
        },
      },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      BREAKGLASS_PASSWORD_HASH: passwordHash,
      BREAKGLASS_TOTP_SECRET: totpSecret,
    };

    const pageRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass"),
      env
    );
    expect(pageRes.status).toBe(200);
    expect(await pageRes.text()).toContain('src="/breakglass/assets/app.js"');

    const assetRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/assets/app.js"),
      env
    );
    expect(assetRes.status).toBe(200);
    expect(await assetRes.text()).toBe("console.log('ok');");

    // 4 wrong attempts => 401, 5th => 429 lockout
    for (let i = 1; i <= 4; i += 1) {
      const fail = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/breakglass/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: "wrong", totpCode: "000000" }),
        }),
        env
      );
      expect(fail.status).toBe(401);
    }
    const fifth = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: "wrong", totpCode: "000000" }),
      }),
      env
    );
    expect(fifth.status).toBe(429);

    // Clear lockout directly in test DB to test successful sign-in
    await db
      .prepare(
        "INSERT INTO admin_breakglass_attempts (id, failed_count, locked_until, last_attempt_at) VALUES (1, 0, 0, ?)"
      )
      .bind(Date.now())
      .run();

    const validCode = await generateTotpCode(totpSecret);
    const loginRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, totpCode: validCode }),
      }),
      env
    );
    expect(loginRes.status).toBe(200);
    const setCookie = loginRes.headers.get("Set-Cookie") ?? "";
    expect(setCookie).toContain("splive_admin_bg=");
    expect(setCookie).toContain("Path=/breakglass");
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Secure");
    const cookieHeader = setCookie.split(";")[0];

    // Normal /api/admin/me must NOT accept break-glass cookie
    const accessCheck = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/me", {
        headers: { Cookie: cookieHeader },
      }),
      env
    );
    expect(accessCheck.status).toBe(401);

    const meRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/me", {
        headers: { Cookie: cookieHeader },
      }),
      env
    );
    expect(meRes.status).toBe(200);
    expect(await meRes.json()).toMatchObject({
      email: "breakglass@splive.internal",
      authMode: "breakglass",
    });

    const createRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookieHeader },
        body: JSON.stringify({ code: "123456", status: "pilot" }),
      }),
      env
    );
    expect(createRes.status).toBe(201);

    const audit = await db
      .prepare("SELECT action, school_code, actor_email FROM admin_audit_log ORDER BY created_at DESC LIMIT 50")
      .all<{ action: string; school_code: string; actor_email: string }>();
    expect(audit.results.some((a) => a.action === "breakglass_login_failed")).toBe(true);
    expect(audit.results.some((a) => a.action === "breakglass_login")).toBe(true);
    expect(
      audit.results.some(
        (a) =>
          a.action === "create_school" &&
          a.school_code === "123456" &&
          a.actor_email === "breakglass@splive.internal"
      )
    ).toBe(true);

    const logoutRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/logout", {
        method: "POST",
        headers: { Cookie: cookieHeader },
      }),
      env
    );
    expect(logoutRes.status).toBe(200);

    const afterLogout = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/breakglass/api/admin/me", {
        headers: { Cookie: cookieHeader },
      }),
      env
    );
    expect(afterLogout.status).toBe(401);
  });

  it("supports MAT CRUD, bulk feature flags, header forwarding, and zero-PII diagnostics", async () => {
    const db = createInMemoryRegistry();
    const stubs = createFakeTenantStubs();
    const adminEnv = {
      ASSETS: { fetch: async () => new Response("admin-ui") },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
      ADMIN_ALLOWED_EMAILS: "owner@example.uk",
    };
    const schoolsEnv = {
      ASSETS: { fetch: async () => new Response("<html>ok</html>", { status: 200 }) },
      SCHOOLS_REGISTRY: db,
      getTenantStub: stubs.getTenantStub,
    };
    const authHeaders = {
      "Cf-Access-Authenticated-User-Email": "owner@example.uk",
      "Content-Type": "application/json",
    };

    // Create MAT
    const matRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/mats", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ name: "Oakwood Academies Trust", notes: "Yorkshire pilot" }),
      }),
      adminEnv
    );
    expect(matRes.status).toBe(201);
    const { mat } = (await matRes.json()) as { mat: { id: string; name: string } };
    expect(mat.id.startsWith("mat_")).toBe(true);

    // Provision school assigned to MAT
    const schoolRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          code: "24681",
          status: "pilot",
          matId: mat.id,
          displayName: "Oakwood Primary",
        }),
      }),
      adminEnv
    );
    expect(schoolRes.status).toBe(201);

    // Update MAT name
    const matPatch = await handleAdminRequest(
      new Request(`https://learn-admin.splive.uk/api/admin/mats/${mat.id}`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ name: "Oakwood Trust" }),
      }),
      adminEnv
    );
    expect(matPatch.status).toBe(200);
    expect(((await matPatch.json()) as { mat: { name: string } }).mat.name).toBe("Oakwood Trust");

    // Bulk toggle farm=false and set pilot expiry
    const expiry = Date.UTC(2027, 2, 31, 23, 59, 59);
    const bulkRes = await handleAdminRequest(
      new Request(`https://learn-admin.splive.uk/api/admin/mats/${mat.id}/bulk`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ featureFlags: { farm: false }, pilotExpiresAt: expiry }),
      }),
      adminEnv
    );
    expect(bulkRes.status).toBe(200);
    expect(await bulkRes.json()).toMatchObject({ ok: true, updatedCount: 1 });

    // Confirm schools router forwards X-School-Feature-Flags with farm=false
    const fwdRes = await handleSchoolsRequest(
      new Request("https://learn-24681.splive.uk/api/school/pupil/me"),
      schoolsEnv
    );
    expect(fwdRes.status).toBe(200);
    const forwardedCall = stubs.calls.find((c) => c.path === "/api/school/pupil/me");
    expect(forwardedCall?.featureFlagsHeader).toBeTruthy();
    expect(JSON.parse(forwardedCall!.featureFlagsHeader!)).toMatchObject({
      farm: false,
      satsMocks: true,
    });

    // Diagnostics returns schemaOk, latencyMs, tableCounts, and no pupil names
    const diagRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools/24681/diagnostics", {
        headers: authHeaders,
      }),
      adminEnv
    );
    expect(diagRes.status).toBe(200);
    const diag = (await diagRes.json()) as Record<string, unknown>;
    expect(diag.schemaOk).toBe(true);
    expect(typeof diag.latencyMs).toBe("number");
    expect(diag.tableCounts).toBeTruthy();

    // Overview includes mat roll-up and school health
    const ovRes = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/overview", {
        headers: authHeaders,
      }),
      adminEnv
    );
    expect(ovRes.status).toBe(200);
    const ov = (await ovRes.json()) as {
      mats: Array<{ id: string; schoolCount: number; name: string }>;
      schools: Array<{ code: string; health: { level: string } }>;
    };
    expect(ov.mats[0]).toMatchObject({ id: mat.id, name: "Oakwood Trust", schoolCount: 1 });
    expect(ov.schools[0]?.health?.level).toBeTruthy();

    // Delete MAT detaches schools cleanly
    const delMat = await handleAdminRequest(
      new Request(`https://learn-admin.splive.uk/api/admin/mats/${mat.id}`, {
        method: "DELETE",
        headers: authHeaders,
      }),
      adminEnv
    );
    expect(delMat.status).toBe(200);
    const listAfter = await handleAdminRequest(
      new Request("https://learn-admin.splive.uk/api/admin/schools", {
        headers: authHeaders,
      }),
      adminEnv
    );
    const listJson = (await listAfter.json()) as {
      schools: Array<{ code: string; matId: string | null }>;
      mats: unknown[];
    };
    expect(listJson.mats).toHaveLength(0);
    expect(listJson.schools[0]?.matId).toBeNull();
  });
});
