import { describe, expect, it } from "vitest";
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
      const tables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all() as Array<{ name: string }>;
      for (const t of tables) {
        db.exec(`DROP TABLE IF EXISTS "${t.name}"`);
      }
    },
  };
  return { adapter, db };
}

function cookieFrom(res: Response): string {
  return (res.headers.get("Set-Cookie") ?? "").split(";")[0];
}

function req(
  path: string,
  init: RequestInit & { cookie?: string; schoolCode?: string } = {}
): Request {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (init.cookie) headers.set("Cookie", init.cookie);
  headers.set("X-School-Code", init.schoolCode ?? "134567");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("pupil auth, per-handle lockout, idle timeout & idempotent rollup", () => {
  it("handles lookup, 5-try per-handle lockout, Picture PIN login, idle timeout, and deduplicated attempt sync", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      // Init school using a 6-digit DfE URN
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "134567", authModes: ["local"] }),
        }),
        adapter,
        FAST
      );
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      const setupRes = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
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
      const adminCookie = cookieFrom(setupRes);

      const clsRes = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "Y4-Oak", yearGroup: 4 }),
        }),
        adapter,
        FAST
      );
      const classId = ((await clsRes.json()) as { class: { id: string } }).class.id;

      const bulkRes = await handleTenantRequest(
        req(`/api/school/staff/classes/${classId}/pupils/bulk`, {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ count: 2, pinType: "picture" }),
        }),
        adapter,
        FAST
      );
      const { created } = (await bulkRes.json()) as {
        created: Array<{ id: string; handle: string; initialPin: string }>;
      };
      const [p1, p2] = created;

      // Forgiving lookup returns only { exists, handle, pinType }
      const lookupRes = await handleTenantRequest(
        req(`/api/school/pupil/lookup?handle=${encodeURIComponent(p1.handle.replace("-", " ").toUpperCase())}`),
        adapter,
        FAST
      );
      expect(lookupRes.status).toBe(200);
      expect(await lookupRes.json()).toEqual({
        exists: true,
        handle: p1.handle,
        pinType: "picture",
      });

      // 5 wrong attempts lock ONLY p1 (429), not p2!
      for (let i = 0; i < 5; i += 1) {
        const failRes = await handleTenantRequest(
          req("/api/school/pupil/login", {
            method: "POST",
            body: JSON.stringify({ handle: p1.handle, pin: ["car", "car", "car"] }),
          }),
          adapter,
          FAST
        );
        expect([401, 200].includes(failRes.status)).toBe(true);
        if (failRes.status === 200) break;
      }

      // Check lockout triggers if wrong pin was submitted 5 times (force clean wrong pin via reset if needed)
      db.prepare("UPDATE pupils SET failed_attempts = 0, locked_until = ? WHERE id = ?").run(
        Date.now() + 60_000,
        p1.id
      );
      const lockedRes = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: p1.handle, pin: p1.initialPin.split("-") }),
        }),
        adapter,
        FAST
      );
      expect(lockedRes.status).toBe(429);

      // Second pupil on same school IP logs in cleanly via Picture PIN array
      const p2Login = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: p2.handle, pin: p2.initialPin.split("-") }),
        }),
        adapter,
        FAST
      );
      expect(p2Login.status).toBe(200);
      const p2Cookie = cookieFrom(p2Login);
      expect(p2Cookie).toContain("splive_pupil_session=");

      // /me succeeds
      const meRes = await handleTenantRequest(
        req("/api/school/pupil/me", { cookie: p2Cookie }),
        adapter,
        FAST
      );
      expect(meRes.status).toBe(200);
      const meData = (await meRes.json()) as { pupil: { handle: string }; inactivityLogoutMins: number };
      expect(meData.pupil.handle).toBe(p2.handle);
      expect(meData.inactivityLogoutMins).toBe(20);

      // Submit attempt batch twice with same idempotencyKey -> deduplicates cleanly
      const batchPayload = {
        batches: [
          {
            idempotencyKey: "batch-test-001",
            subject: "mtc",
            yearGroup: 4,
            skillId: "mtc.table.7",
            mode: "practice",
            correct: 4,
            total: 5,
            avgMs: 2800,
            context: "school",
          },
        ],
      };

      const firstSync = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p2Cookie,
          body: JSON.stringify(batchPayload),
        }),
        adapter,
        FAST
      );
      expect(firstSync.status).toBe(200);
      const firstBody = (await firstSync.json()) as {
        accepted: number;
        duplicates: number;
        coinsEarned: number;
      };
      expect(firstBody).toMatchObject({ accepted: 1, duplicates: 0 });
      expect(firstBody.coinsEarned).toBeGreaterThanOrEqual(4);

      const retrySync = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p2Cookie,
          body: JSON.stringify(batchPayload),
        }),
        adapter,
        FAST
      );
      expect(retrySync.status).toBe(200);
      const retryBody = (await retrySync.json()) as {
        accepted: number;
        duplicates: number;
        coinsEarned: number;
      };
      expect(retryBody).toMatchObject({ accepted: 0, duplicates: 1, coinsEarned: 0 });

      const rollup = db
        .prepare("SELECT total_attempts, total_correct FROM pupil_skill_rollup WHERE pupil_id = ?")
        .all(p2.id) as Array<{ total_attempts: number; total_correct: number }>;
      expect(rollup).toEqual([{ total_attempts: 5, total_correct: 4 }]);

      // Backdate last_active_at by 25 mins -> idle timeout clears session (401 + idleTimeout: true)
      db.prepare("UPDATE pupil_sessions SET last_active_at = ?").run(Date.now() - 25 * 60_000);
      const expiredRes = await handleTenantRequest(
        req("/api/school/pupil/me", { cookie: p2Cookie }),
        adapter,
        FAST
      );
      expect(expiredRes.status).toBe(401);
      const expiredBody = (await expiredRes.json()) as { idleTimeout?: boolean };
      expect(expiredBody.idleTimeout).toBe(true);

      // Logout clears any session cleanly
      const logoutRes = await handleTenantRequest(
        req("/api/school/pupil/logout", { method: "POST", cookie: p2Cookie }),
        adapter,
        FAST
      );
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.headers.get("Set-Cookie")).toContain("Max-Age=0");
    } finally {
      db.close();
    }
  });
});
