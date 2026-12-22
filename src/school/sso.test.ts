import { describe, expect, it, vi } from "vitest";
import { handleAuthBrokerRequest, handleSsoRequest } from "../../worker/schools/sso";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import type {
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolRegistryStatement,
  SchoolsRouterEnv,
} from "../../worker/schools/types";

interface NodeSqliteDb {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): Record<string, unknown>[];
    run(...params: unknown[]): unknown;
  };
  close(): void;
}

const FAST = { pbkdf2Iterations: 1000 };

async function createSqliteAdapter(): Promise<{ adapter: SqlAdapter; db: NodeSqliteDb }> {
  const sqliteModule = "node:sqlite";
  const mod = (await import(/* @vite-ignore */ sqliteModule)) as {
    DatabaseSync: new (location: string) => NodeSqliteDb;
  };
  const db = new mod.DatabaseSync(":memory:");
  const adapter: SqlAdapter = {
    exec<T extends Record<string, unknown> = Record<string, unknown>>(
      query: string,
      ...bindings: unknown[]
    ) {
      const trimmed = query.trim().toUpperCase();
      if (trimmed.startsWith("SELECT")) {
        return { toArray: () => db.prepare(query).all(...bindings) as T[] };
      }
      db.prepare(query).run(...bindings);
      return { toArray: () => [] as T[] };
    },
    async deleteAll() {
      db.exec("DELETE FROM staff_users");
    },
  };
  return { adapter, db };
}

function makeRegistry(code: string, authModes: string[]): SchoolRegistryDB {
  const row: RegistrySchoolRow = {
    code,
    status: "active",
    auth_modes_json: JSON.stringify(authModes),
    max_pupils: 600,
    dpa_version: "2026-12-v1",
    dpa_accepted_at: Date.now(),
    dpa_accepted_by: "admin@oakwood.sch.uk",
    created_at: Date.now(),
    updated_at: Date.now(),
    delete_after: null,
  };
  return {
    prepare(): SchoolRegistryStatement {
      let args: unknown[] = [];
      const stmt: SchoolRegistryStatement = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T>() {
          return (String(args[0]) === code ? row : null) as T | null;
        },
        async all<T>() {
          return { results: [] as T[] };
        },
        async run() {
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function makeFakeJwt(payload: Record<string, unknown>): string {
  const enc = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  return `${enc({ alg: "RS256" })}.${enc(payload)}.sig`;
}

function cookiePair(res: Response, name: string): string {
  const all = res.headers.get("Set-Cookie") ?? "";
  const match = new RegExp(`${name}=[^;]+`).exec(all);
  return match ? match[0] : "";
}

describe("auth.splive.uk central multi-tenant SSO broker (tid, domains & Entra groups)", () => {
  it("returns 501 when unconfigured and 403 when disabled for the school", async () => {
    const baseEnv: SchoolsRouterEnv = {
      ASSETS: { fetch: async () => new Response("ok") },
      SCHOOLS_REGISTRY: makeRegistry("134567", ["local", "microsoft"]),
      getTenantStub: () => ({ fetch: async () => new Response("ok") }),
    };

    const unconfiguredMs = await handleSsoRequest(
      new Request("https://learn-134567.splive.uk/api/school/staff/sso/microsoft"),
      new URL("https://learn-134567.splive.uk/api/school/staff/sso/microsoft"),
      "134567",
      ["local", "microsoft"],
      baseEnv
    );
    expect(unconfiguredMs?.status).toBe(501);

    const disabledGoogle = await handleSsoRequest(
      new Request("https://learn-134567.splive.uk/api/school/staff/sso/google"),
      new URL("https://learn-134567.splive.uk/api/school/staff/sso/google"),
      "134567",
      ["local", "microsoft"],
      baseEnv
    );
    expect(disabledGoogle?.status).toBe(403);
  });

  it("brokers via auth.splive.uk, enforces tid/domain lock, JIT-provisions Entra group, and prevents replay", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        new Request("https://tenant/internal/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: "134567", authModes: ["local", "microsoft"] }),
        }),
        adapter,
        FAST
      );
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      const adminSetup = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: inviteToken,
            email: "admin@oakwood.sch.uk",
            password: "AdminPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookiePair(adminSetup, "splive_staff_session");

      // Pin school to Oakwood's domain, Entra tid, and Teacher Security Group ID
      const policyRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/sso-policy", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Cookie: adminCookie },
          body: JSON.stringify({
            allowedDomains: ["oakwood.sch.uk"],
            entraTenantId: "11111111-2222-3333-4444-555555555555",
            googleHostedDomain: "oakwood.sch.uk",
            entraAdminGroupId: "grp-admin",
            entraSltGroupId: "grp-slt",
            entraTeacherGroupId: "grp-teachers",
          }),
        }),
        adapter,
        FAST
      );
      expect(policyRes.status).toBe(200);

      let fakeUser = {
        email: "new.teacher@oakwood.sch.uk",
        tid: "11111111-2222-3333-4444-555555555555",
        groups: ["grp-teachers"],
      };

      const ssoFetch = vi.fn(async (input: RequestInfo | URL) => {
        const u = typeof input === "string" ? input : input.toString();
        if (u.includes("/token")) {
          return Response.json({
            access_token: "tok-abc",
            id_token: makeFakeJwt({ tid: fakeUser.tid, groups: fakeUser.groups }),
          });
        }
        return Response.json({ email: fakeUser.email, email_verified: true });
      });

      const env: SchoolsRouterEnv = {
        ASSETS: { fetch: async () => new Response("ok") },
        SCHOOLS_REGISTRY: makeRegistry("134567", ["local", "microsoft"]),
        MS_CLIENT_ID: "ms-client-id",
        MS_CLIENT_SECRET: "ms-client-secret",
        SSO_FETCH: ssoFetch as typeof fetch,
        getTenantStub: () => ({
          fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            handleTenantRequest(new Request(input, init), adapter, FAST),
        }),
      };

      const startAndGetState = async () => {
        const startUrl = new URL("https://learn-134567.splive.uk/api/school/staff/sso/microsoft");
        const res = await handleSsoRequest(
          new Request(startUrl),
          startUrl,
          "134567",
          ["local", "microsoft"],
          env
        );
        expect(res?.status).toBe(302);
        const redirectTo = new URL(res!.headers.get("Location")!);
        expect(redirectTo.searchParams.get("redirect_uri")).toBe(
          "https://auth.splive.uk/sso/callback/microsoft"
        );
        return redirectTo.searchParams.get("state")!;
      };

      // 1. Disallowed domain rejected
      const s1 = await startAndGetState();
      fakeUser = {
        email: "outsider@gmail.com",
        tid: "11111111-2222-3333-4444-555555555555",
        groups: ["grp-teachers"],
      };
      const domRes = await handleAuthBrokerRequest(
        new Request(`https://auth.splive.uk/sso/callback/microsoft?code=c1&state=${encodeURIComponent(s1)}`),
        new URL(`https://auth.splive.uk/sso/callback/microsoft?code=c1&state=${encodeURIComponent(s1)}`),
        env
      );
      expect(domRes.headers.get("Location")).toBe(
        "https://learn-134567.splive.uk/staff/?ssoError=domain_not_allowed"
      );

      // 2. Replaying consumed state fails with 400
      const replayRes = await handleAuthBrokerRequest(
        new Request(`https://auth.splive.uk/sso/callback/microsoft?code=c1&state=${encodeURIComponent(s1)}`),
        new URL(`https://auth.splive.uk/sso/callback/microsoft?code=c1&state=${encodeURIComponent(s1)}`),
        env
      );
      expect(replayRes.status).toBe(400);

      // 3. Tenant ID mismatch rejected
      const s2 = await startAndGetState();
      fakeUser = {
        email: "teacher@oakwood.sch.uk",
        tid: "99999999-9999-9999-9999-999999999999",
        groups: ["grp-teachers"],
      };
      const tidRes = await handleAuthBrokerRequest(
        new Request(`https://auth.splive.uk/sso/callback/microsoft?code=c2&state=${encodeURIComponent(s2)}`),
        new URL(`https://auth.splive.uk/sso/callback/microsoft?code=c2&state=${encodeURIComponent(s2)}`),
        env
      );
      expect(tidRes.headers.get("Location")).toBe(
        "https://learn-134567.splive.uk/staff/?ssoError=tenant_mismatch"
      );

      // 4. Matching tid + domain + Entra Teacher group -> JIT provision + 60s ticket -> session!
      const s3 = await startAndGetState();
      fakeUser = {
        email: "new.teacher@oakwood.sch.uk",
        tid: "11111111-2222-3333-4444-555555555555",
        groups: ["grp-teachers"],
      };
      const okBroker = await handleAuthBrokerRequest(
        new Request(`https://auth.splive.uk/sso/callback/microsoft?code=c3&state=${encodeURIComponent(s3)}`),
        new URL(`https://auth.splive.uk/sso/callback/microsoft?code=c3&state=${encodeURIComponent(s3)}`),
        env
      );
      expect(okBroker.status).toBe(302);
      const finishUrl = new URL(okBroker.headers.get("Location")!);
      expect(finishUrl.origin).toBe("https://learn-134567.splive.uk");
      expect(finishUrl.pathname).toBe("/api/school/staff/sso/finish");

      const finishRes = await handleTenantRequest(
        new Request(`https://tenant${finishUrl.pathname}${finishUrl.search}`),
        adapter,
        FAST
      );
      expect(finishRes.status).toBe(302);
      expect(finishRes.headers.get("Location")).toBe("/staff/");
      const teacherCookie = cookiePair(finishRes, "splive_staff_session");
      expect(teacherCookie).toContain("splive_staff_session=");

      const meRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/me", { headers: { Cookie: teacherCookie } }),
        adapter,
        FAST
      );
      expect(meRes.status).toBe(200);
      const me = (await meRes.json()) as { staff: { email: string; role: string } };
      expect(me.staff).toMatchObject({ email: "new.teacher@oakwood.sch.uk", role: "teacher" });

      // 5. Replaying consumed 60s ticket fails
      const ticketReplay = await handleTenantRequest(
        new Request(`https://tenant${finishUrl.pathname}${finishUrl.search}`),
        adapter,
        FAST
      );
      expect(ticketReplay.headers.get("Location")).toBe("/staff/?ssoError=failed");
    } finally {
      db.close();
    }
  });
});
