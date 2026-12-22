import { describe, expect, it } from "vitest";
import { handleAdminRequest } from "../../worker/admin/router";
import { handleSchoolsRequest } from "../../worker/schools/router";
import type {
  AuditLogRow,
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolRegistryStatement,
  SchoolTenantStub,
} from "../../worker/schools/types";

function createInMemoryRegistry(): SchoolRegistryDB {
  const schools = new Map<string, RegistrySchoolRow>();
  const audit: AuditLogRow[] = [];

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
          return null;
        },
        async all<T>() {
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
          if (query.startsWith("INSERT INTO schools")) {
            const [code, status, authModesJson, maxPupils, createdAt, updatedAt] = args;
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
            });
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
            const [status, authModesJson, maxPupils, updatedAt, code] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                status: status as RegistrySchoolRow["status"],
                auth_modes_json: String(authModesJson),
                max_pupils: Number(maxPupils),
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
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function createFakeTenantStubs() {
  const calls: Array<{ code: string; path: string; method: string }> = [];
  const state = new Map<string, { initialized: boolean; authModes: string[]; status?: string }>();

  function getTenantStub(code: string): SchoolTenantStub {
    return {
      async fetch(input: RequestInfo | URL, init?: RequestInit) {
        const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
        const method = init?.method ?? (input instanceof Request ? input.method : "GET");
        calls.push({ code, path: url.pathname, method });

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
            hasRosterVault: true,
            authModes: current?.authModes ?? ["local"],
          });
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
});
