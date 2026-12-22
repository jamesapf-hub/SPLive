import { describe, expect, it, vi } from "vitest";
import { handleSsoRequest } from "../../worker/schools/sso";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import type { SchoolRegistryDB, SchoolsRouterEnv } from "../../worker/schools/types";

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

function cookiePair(res: Response, name: string): string {
  const all = res.headers.get("Set-Cookie") ?? "";
  const match = new RegExp(`${name}=[^;]+`).exec(all);
  return match ? match[0] : "";
}

describe("Microsoft 365 & Google Workspace OIDC SSO (PKCE + CSRF)", () => {
  it("returns 501 when unconfigured and 403 when disabled for the school", async () => {
    const baseEnv: SchoolsRouterEnv = {
      ASSETS: { fetch: async () => new Response("ok") },
      SCHOOLS_REGISTRY: {} as SchoolRegistryDB,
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

  it("redirects with PKCE S256, blocks CSRF mismatch, and mints real sessions only for active invited staff", async () => {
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
            email: "admin@school.sch.uk",
            password: "AdminPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookiePair(adminSetup, "splive_staff_session");

      // Invite one active Microsoft teacher and one disabled Microsoft teacher
      await handleTenantRequest(
        new Request("https://tenant/api/school/staff/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: adminCookie,
            "X-School-Auth-Modes": JSON.stringify(["local", "microsoft"]),
          },
          body: JSON.stringify({
            email: "ms.teacher@school.sch.uk",
            role: "teacher",
            authMethod: "microsoft",
            classIds: [],
          }),
        }),
        adapter,
        FAST
      );

      const disabledRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/users", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: adminCookie,
            "X-School-Auth-Modes": JSON.stringify(["local", "microsoft"]),
          },
          body: JSON.stringify({
            email: "leaver@school.sch.uk",
            role: "teacher",
            authMethod: "microsoft",
            classIds: [],
          }),
        }),
        adapter,
        FAST
      );
      const disabledId = ((await disabledRes.json()) as { user: { id: string } }).user.id;
      await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/users/${disabledId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Cookie: adminCookie },
          body: JSON.stringify({ active: false }),
        }),
        adapter,
        FAST
      );

      let currentEmail = "ms.teacher@school.sch.uk";
      const ssoFetch = vi.fn(async (input: RequestInfo | URL) => {
        const u = typeof input === "string" ? input : input.toString();
        if (u.includes("/token")) {
          return Response.json({ access_token: "tok-123" });
        }
        return Response.json({ email: currentEmail, email_verified: true });
      });

      const env: SchoolsRouterEnv = {
        ASSETS: { fetch: async () => new Response("ok") },
        SCHOOLS_REGISTRY: {} as SchoolRegistryDB,
        MS_CLIENT_ID: "ms-client-id",
        MS_CLIENT_SECRET: "ms-client-secret",
        SSO_FETCH: ssoFetch as typeof fetch,
        getTenantStub: () => ({
          fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            handleTenantRequest(new Request(input, init), adapter, FAST),
        }),
      };

      // 1. Start redirect sets PKCE S256 + state cookie
      const startUrl = new URL("https://learn-134567.splive.uk/api/school/staff/sso/microsoft");
      const startRes = await handleSsoRequest(
        new Request(startUrl),
        startUrl,
        "134567",
        ["local", "microsoft"],
        env
      );
      expect(startRes?.status).toBe(302);
      const redirectTo = new URL(startRes!.headers.get("Location")!);
      expect(redirectTo.hostname).toBe("login.microsoftonline.com");
      expect(redirectTo.searchParams.get("code_challenge_method")).toBe("S256");
      const state = redirectTo.searchParams.get("state")!;
      const stateCookie = cookiePair(startRes!, "splive_sso_state");
      expect(stateCookie).toContain("splive_sso_state=");

      // 2. CSRF state mismatch rejected with 400
      const csrfUrl = new URL(
        "https://learn-134567.splive.uk/api/school/staff/sso/callback/microsoft?code=abc&state=wrong"
      );
      const csrfRes = await handleSsoRequest(
        new Request(csrfUrl, { headers: { Cookie: stateCookie } }),
        csrfUrl,
        "134567",
        ["local", "microsoft"],
        env
      );
      expect(csrfRes?.status).toBe(400);

      // 3. Valid callback for invited active teacher -> 302 /staff/ + real session cookie
      const cbUrl = new URL(
        `https://learn-134567.splive.uk/api/school/staff/sso/callback/microsoft?code=abc&state=${encodeURIComponent(state)}`
      );
      const okCb = await handleSsoRequest(
        new Request(cbUrl, { headers: { Cookie: stateCookie } }),
        cbUrl,
        "134567",
        ["local", "microsoft"],
        env
      );
      expect(okCb?.status).toBe(302);
      expect(okCb?.headers.get("Location")).toBe("/staff/");
      const staffCookie = cookiePair(okCb!, "splive_staff_session");
      expect(staffCookie).toContain("splive_staff_session=");

      const meRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/me", { headers: { Cookie: staffCookie } }),
        adapter,
        FAST
      );
      expect(meRes.status).toBe(200);
      expect(((await meRes.json()) as { staff: { email: string } }).staff.email).toBe(
        "ms.teacher@school.sch.uk"
      );

      // 4. Uninvited external email -> redirected with not_invited, no session cookie
      currentEmail = "stranger@outside.org";
      const strangerCb = await handleSsoRequest(
        new Request(cbUrl, { headers: { Cookie: stateCookie } }),
        cbUrl,
        "134567",
        ["local", "microsoft"],
        env
      );
      expect(strangerCb?.status).toBe(302);
      expect(strangerCb?.headers.get("Location")).toBe("/staff/?ssoError=not_invited");
      expect(cookiePair(strangerCb!, "splive_staff_session")).toBe("");

      // 5. Disabled teacher -> redirected with not_invited, no session cookie
      currentEmail = "leaver@school.sch.uk";
      const leaverCb = await handleSsoRequest(
        new Request(cbUrl, { headers: { Cookie: stateCookie } }),
        cbUrl,
        "134567",
        ["local", "microsoft"],
        env
      );
      expect(leaverCb?.status).toBe(302);
      expect(leaverCb?.headers.get("Location")).toBe("/staff/?ssoError=not_invited");
      expect(cookiePair(leaverCb!, "splive_staff_session")).toBe("");
    } finally {
      db.close();
    }
  });
});
