import { describe, expect, it } from "vitest";
import { generateTotpCode } from "../../worker/schools/crypto";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";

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

describe("audited 30-min Support Mode, 2FA reset & school audit log", () => {
  it("gates access without grant or break-glass, audits support actions, blocks GDPR wipe, and terminates cleanly", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        new Request("https://tenant/internal/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: "134567", authModes: ["local"] }),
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
            email: "head@school.sch.uk",
            password: "HeadPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookiePair(adminSetup, "splive_staff_session");
      const adminId = ((await adminSetup.json()) as { staff: { id: string } }).staff.id;

      // Enable 2FA on Headteacher account
      const enrollRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/mfa/enroll", {
          method: "POST",
          headers: { Cookie: adminCookie },
        }),
        adapter,
        FAST
      );
      const { secret } = (await enrollRes.json()) as { secret: string };
      await handleTenantRequest(
        new Request("https://tenant/api/school/staff/mfa/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: adminCookie },
          body: JSON.stringify({ code: await generateTotpCode(secret) }),
        }),
        adapter,
        FAST
      );

      // 1. Denied without school grant or break-glass
      const denied = await handleTenantRequest(
        new Request("https://tenant/internal/support-ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            actorEmail: "support@operator.example",
            reason: "Ticket #101 help reset 2FA",
          }),
        }),
        adapter,
        FAST
      );
      expect(denied.status).toBe(403);
      expect(await denied.json()).toMatchObject({ requiresBreakGlass: true });

      // 2. Break-glass ticket succeeds and enters 30-min Support Mode
      const ticketRes = await handleTenantRequest(
        new Request("https://tenant/internal/support-ticket", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            actorEmail: "support@operator.example",
            reason: "Ticket #101 locked out headteacher 2FA",
            breakGlass: true,
          }),
        }),
        adapter,
        FAST
      );
      expect(ticketRes.status).toBe(200);
      const { ticket } = (await ticketRes.json()) as { ticket: string };

      const enterRes = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/support/enter?ticket=${encodeURIComponent(ticket)}`),
        adapter,
        FAST
      );
      expect(enterRes.status).toBe(302);
      const supportCookie = cookiePair(enterRes, "splive_staff_session");
      expect(supportCookie).toContain("splive_staff_session=");

      const meRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/me", { headers: { Cookie: supportCookie } }),
        adapter,
        FAST
      );
      expect(meRes.status).toBe(200);
      const me = (await meRes.json()) as { staff: { isSupport?: boolean; role: string } };
      expect(me.staff.isSupport).toBe(true);
      expect(me.staff.role).toBe("admin");

      // 3. Support cannot self-grant 4h Support Access or trigger GDPR wipe
      const selfGrant = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/support-access", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: supportCookie },
          body: JSON.stringify({ enabled: true }),
        }),
        adapter,
        FAST
      );
      expect(selfGrant.status).toBe(403);

      const wipeBlocked = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/gdpr-wipe", {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: supportCookie },
          body: JSON.stringify({ confirmCode: "134567" }),
        }),
        adapter,
        FAST
      );
      expect(wipeBlocked.status).toBe(403);

      // 4. Support resets Headteacher's broken 2FA -> audited!
      const resetMfa = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/users/${adminId}/reset-mfa`, {
          method: "POST",
          headers: { Cookie: supportCookie },
        }),
        adapter,
        FAST
      );
      expect(resetMfa.status).toBe(200);

      const audit = (await (
        await handleTenantRequest(
          new Request("https://tenant/api/school/staff/audit", { headers: { Cookie: adminCookie } }),
          adapter,
          FAST
        )
      ).json()) as { entries: Array<{ action: string; actor_type: string }> };
      expect(audit.entries.map((e) => e.action)).toEqual([
        "reset_staff_mfa",
        "support_session_started",
      ]);

      // 5. Ending Support Session revokes session immediately
      await handleTenantRequest(
        new Request("https://tenant/api/school/staff/logout", {
          method: "POST",
          headers: { Cookie: supportCookie },
        }),
        adapter,
        FAST
      );
      const afterLogout = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/me", { headers: { Cookie: supportCookie } }),
        adapter,
        FAST
      );
      expect(afterLogout.status).toBe(401);
    } finally {
      db.close();
    }
  });
});
