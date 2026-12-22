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

function req(path: string, init: RequestInit & { cookie?: string } = {}): Request {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (init.cookie) headers.set("Cookie", init.cookie);
  headers.set("X-School-Code", "134567");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("heatmaps, recency weighting, context filters, September rollover & GDPR wipe", () => {
  it("computes accurate recency-weighted heatmaps, enforces RBAC, rolls over years, and wipes cleanly", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "134567", authModes: ["local"] }),
        }),
        adapter,
        FAST
      );
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      const adminSetup = await handleTenantRequest(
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
      const adminCookie = cookieFrom(adminSetup);

      // Create Y4-Oak and Y6-Birch
      const oakId = (
        (await (
          await handleTenantRequest(
            req("/api/school/staff/classes", {
              method: "POST",
              cookie: adminCookie,
              body: JSON.stringify({ label: "Y4-Oak", yearGroup: 4 }),
            }),
            adapter,
            FAST
          )
        ).json()) as { class: { id: string } }
      ).class.id;

      const birchId = (
        (await (
          await handleTenantRequest(
            req("/api/school/staff/classes", {
              method: "POST",
              cookie: adminCookie,
              body: JSON.stringify({ label: "Y6-Birch", yearGroup: 6 }),
            }),
            adapter,
            FAST
          )
        ).json()) as { class: { id: string } }
      ).class.id;

      // Invite Teacher (assigned Y4-Oak only) and SLT (read-only whole school)
      const teacherInvite = (await (
        await handleTenantRequest(
          req("/api/school/staff/users", {
            method: "POST",
            cookie: adminCookie,
            body: JSON.stringify({
              email: "teacher@school.sch.uk",
              role: "teacher",
              authMethod: "local",
              classIds: [oakId],
            }),
          }),
          adapter,
          FAST
        )
      ).json()) as { setupUrlPath: string };
      const teacherToken = new URL(`https://x${teacherInvite.setupUrlPath}`).searchParams.get("token")!;
      const teacherCookie = cookieFrom(
        await handleTenantRequest(
          req("/api/school/staff/setup", {
            method: "POST",
            body: JSON.stringify({
              token: teacherToken,
              email: "teacher@school.sch.uk",
              password: "TeacherPassword123!",
            }),
          }),
          adapter,
          FAST
        )
      );

      const sltInvite = (await (
        await handleTenantRequest(
          req("/api/school/staff/users", {
            method: "POST",
            cookie: adminCookie,
            body: JSON.stringify({
              email: "slt@school.sch.uk",
              role: "slt",
              authMethod: "local",
              classIds: [],
            }),
          }),
          adapter,
          FAST
        )
      ).json()) as { setupUrlPath: string };
      const sltToken = new URL(`https://x${sltInvite.setupUrlPath}`).searchParams.get("token")!;
      const sltCookie = cookieFrom(
        await handleTenantRequest(
          req("/api/school/staff/setup", {
            method: "POST",
            body: JSON.stringify({
              token: sltToken,
              email: "slt@school.sch.uk",
              password: "SltPassword123!",
            }),
          }),
          adapter,
          FAST
        )
      );

      // Create 2 pupils in Y4-Oak and 1 pupil in Y6-Birch
      const y4Pupils = (
        (await (
          await handleTenantRequest(
            req(`/api/school/staff/classes/${oakId}/pupils/bulk`, {
              method: "POST",
              cookie: adminCookie,
              body: JSON.stringify({ count: 2, pinType: "picture" }),
            }),
            adapter,
            FAST
          )
        ).json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }
      ).created;

      const y6Pupils = (
        (await (
          await handleTenantRequest(
            req(`/api/school/staff/classes/${birchId}/pupils/bulk`, {
              method: "POST",
              cookie: adminCookie,
              body: JSON.stringify({ count: 1, pinType: "picture" }),
            }),
            adapter,
            FAST
          )
        ).json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }
      ).created;

      const now = Date.now();
      // Pupil 1: 3 attempts on fractions (<5 -> insufficient), 9/10 school on 7x, 10/10 home on time
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b1", y4Pupils[0].id, "maths", 4, "maths.y4.fractions", "practice", 1, 3, null, "school", now - 2000);
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b2", y4Pupils[0].id, "mtc", 4, "mtc.table.7", "practice", 9, 10, 2500, "school", now - 1000);
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b3", y4Pupils[0].id, "maths", 4, "maths.y4.time", "practice", 10, 10, null, "home", now - 500);

      // Pupil 2: older 2/10 (20%) and newer 8/10 (80%) -> recency weighting must exceed 50%!
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b4", y4Pupils[1].id, "mtc", 4, "mtc.table.7", "practice", 2, 10, 4000, "school", now - 86_400_000 * 5);
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b5", y4Pupils[1].id, "mtc", 4, "mtc.table.7", "practice", 8, 10, 3000, "school", now - 1000);

      // Y6 pupil attempt (to verify rollover deletes leaver data)
      db.prepare(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, avg_ms, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).run("b6", y6Pupils[0].id, "gps", 6, "gps.y6.verbs", "test", 7, 10, null, "school", now - 1000);

      // RBAC checks
      expect(
        (await handleTenantRequest(req(`/api/school/staff/heatmap?classId=${birchId}`, { cookie: teacherCookie }), adapter, FAST)).status
      ).toBe(403);
      expect(
        (await handleTenantRequest(req("/api/school/staff/heatmap?classId=all", { cookie: teacherCookie }), adapter, FAST)).status
      ).toBe(403);
      expect(
        (await handleTenantRequest(req("/api/school/staff/heatmap?classId=all", { cookie: sltCookie }), adapter, FAST)).status
      ).toBe(200);

      // Teacher heatmap with context=school excludes home-only maths.y4.time
      const schoolHmRes = await handleTenantRequest(
        req(`/api/school/staff/heatmap?classId=${oakId}&context=school&days=30`, { cookie: teacherCookie }),
        adapter,
        FAST
      );
      expect(schoolHmRes.status).toBe(200);
      const hm = (await schoolHmRes.json()) as {
        skills: Array<{ skillId: string; status: string; classPct: number | null }>;
        pupils: Array<{ id: string; cells: Record<string, { status: string; pct: number | null; attempts: number }> }>;
      };
      expect(hm.skills.map((s) => s.skillId)).not.toContain("maths.y4.time");

      const p1 = hm.pupils.find((p) => p.id === y4Pupils[0].id)!;
      expect(p1.cells["maths.y4.fractions"].status).toBe("insufficient");
      expect(p1.cells["maths.y4.fractions"].attempts).toBe(3);
      expect(p1.cells["mtc.table.7"].status).toBe("secure");
      expect(p1.cells["mtc.table.7"].pct).toBe(90);

      const p2 = hm.pupils.find((p) => p.id === y4Pupils[1].id)!;
      expect(p2.cells["mtc.table.7"].pct).toBeGreaterThan(50);

      // September rollover
      const rolloverRes = await handleTenantRequest(
        req("/api/school/staff/rollover", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ newAcademicYear: "2027-28", deleteLeaverData: true }),
        }),
        adapter,
        FAST
      );
      expect(rolloverRes.status).toBe(200);
      const rolled = (await rolloverRes.json()) as {
        promotedClasses: number;
        promotedPupils: number;
        archivedClasses: number;
        removedLeavers: number;
        removedLeaverHandles: string[];
      };
      expect(rolled.promotedClasses).toBe(1);
      expect(rolled.promotedPupils).toBe(2);
      expect(rolled.archivedClasses).toBe(1);
      expect(rolled.removedLeavers).toBe(1);
      expect(rolled.removedLeaverHandles).toEqual([y6Pupils[0].handle]);

      const oakAfter = db.prepare("SELECT label, year_group, academic_year FROM classes WHERE id = ?").all(oakId);
      expect(oakAfter).toEqual([{ label: "Y5-Oak", year_group: 5, academic_year: "2027-28" }]);
      const leaverBatches = db.prepare("SELECT COUNT(*) AS cnt FROM attempt_batches WHERE pupil_id = ?").all(y6Pupils[0].id) as Array<{ cnt: number }>;
      expect(leaverBatches[0].cnt).toBe(0);

      // Self-service GDPR wipe RBAC & confirmation guard
      expect(
        (await handleTenantRequest(
          req("/api/school/staff/gdpr-wipe", {
            method: "POST",
            cookie: teacherCookie,
            body: JSON.stringify({ confirmCode: "134567" }),
          }),
          adapter,
          FAST
        )).status
      ).toBe(403);
      expect(
        (await handleTenantRequest(
          req("/api/school/staff/gdpr-wipe", {
            method: "POST",
            cookie: adminCookie,
            body: JSON.stringify({ confirmCode: "000000" }),
          }),
          adapter,
          FAST
        )).status
      ).toBe(400);

      const wipeRes = await handleTenantRequest(
        req("/api/school/staff/gdpr-wipe", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ confirmCode: "134567" }),
        }),
        adapter,
        FAST
      );
      expect(wipeRes.status).toBe(200);
      expect(wipeRes.headers.get("X-SPLive-School-Wiped")).toBe("134567|admin@school.sch.uk");
      expect(wipeRes.headers.get("Set-Cookie")).toContain("Max-Age=0");
      const remainingTables = db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
        .all();
      expect(remainingTables).toHaveLength(0);
    } finally {
      db.close();
    }
  });
});
