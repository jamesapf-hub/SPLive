import { describe, expect, it } from "vitest";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";

interface NodeSqliteDb {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): Array<Record<string, unknown>>;
    run(...params: unknown[]): unknown;
  };
  close(): void;
}

async function openMemoryDb(): Promise<{ db: NodeSqliteDb; sql: SqlAdapter }> {
  const sqliteModule = "node:sqlite";
  const { DatabaseSync } = (await import(/* @vite-ignore */ sqliteModule)) as {
    DatabaseSync: new (path: string) => NodeSqliteDb;
  };
  const db = new DatabaseSync(":memory:");
  const sql: SqlAdapter = {
    exec<T extends Record<string, unknown> = Record<string, unknown>>(
      query: string,
      ...bindings: unknown[]
    ) {
      const trimmed = query.trim().toUpperCase();
      if (bindings.length === 0 && (trimmed.startsWith("CREATE ") || trimmed.startsWith("DROP "))) {
        db.exec(query);
        return { toArray: () => [] as T[] };
      }
      const stmt = db.prepare(query);
      if (trimmed.startsWith("SELECT")) {
        return { toArray: () => stmt.all(...bindings) as T[] };
      }
      stmt.run(...bindings);
      return { toArray: () => [] as T[] };
    },
    async deleteAll() {
      // No-op in unit tests.
    },
  };
  return { db, sql };
}

describe("Wave 3 school tools (assignments, SLT report, spelling patterns, flags)", () => {
  it("handles assignments CRUD + completion tracking, SLT RBAC, spelling patterns, and flag gates", async () => {
    const { db, sql } = await openMemoryDb();
    try {
      const opts = { pbkdf2Iterations: 1000 };

      // Init + onboard admin
      const initRes = await handleTenantRequest(
        new Request("https://tenant/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "40001", authModes: ["local"] }),
        }),
        sql,
        opts
      );
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      const setupRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: inviteToken,
            email: "head@oak.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        sql,
        opts
      );
      const adminCookie = (setupRes.headers.get("Set-Cookie") ?? "").split(";")[0];

      // Create class + pupil
      const clsRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/classes", {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ label: "Y4 Oak", yearGroup: 4 }),
        }),
        sql,
        opts
      );
      const classId = ((await clsRes.json()) as { class: { id: string } }).class.id;

      const pupilRes = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/classes/${classId}/pupils/bulk`, {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ count: 1, pinType: "picture" }),
        }),
        sql,
        opts
      );
      const pupil = ((await pupilRes.json()) as {
        created: Array<{ id: string; handle: string; initialPin: string[] }>;
      }).created[0];

      // Create teacher assigned to Y4 Oak
      const tInvRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/users", {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({
            email: "t4@oak.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [classId],
          }),
        }),
        sql,
        opts
      );
      const tTok = new URL(
        `https://x${((await tInvRes.json()) as { setupUrlPath: string }).setupUrlPath}`
      ).searchParams.get("token")!;
      const tSetup = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: tTok,
            email: "t4@oak.sch.uk",
            password: "TeacherPassword123!",
          }),
        }),
        sql,
        opts
      );
      const teacherCookie = (tSetup.headers.get("Set-Cookie") ?? "").split(";")[0];

      // Create assignment as teacher
      const assignRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/assignments", {
          method: "POST",
          headers: { Cookie: teacherCookie },
          body: JSON.stringify({
            classId,
            title: "MTC Practice",
            subject: "mtc",
            skillId: "*",
            targetRounds: 1,
          }),
        }),
        sql,
        opts
      );
      expect(assignRes.status).toBe(201);
      const assignmentId = ((await assignRes.json()) as { assignment: { id: string } }).assignment.id;

      // Sign in as pupil
      const pLogin = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: pupil.handle, pin: pupil.initialPin }),
        }),
        sql,
        opts
      );
      expect(pLogin.status).toBe(200);
      const pupilCookie = (pLogin.headers.get("Set-Cookie") ?? "").split(";")[0];

      // Pupil sees assigned task as not done yet
      let meRes = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/me", { headers: { Cookie: pupilCookie } }),
        sql,
        opts
      );
      let meJson = (await meRes.json()) as { assignedTasks: Array<{ id: string; done: boolean }> };
      expect(meJson.assignedTasks).toHaveLength(1);
      expect(meJson.assignedTasks[0].done).toBe(false);

      // Submit matching attempt + anonymized spelling error pattern
      await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/attempts", {
          method: "POST",
          headers: { Cookie: pupilCookie },
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "mtc-batch-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.mixed",
                mode: "practice",
                correct: 20,
                total: 25,
                avgMs: 2400,
              },
            ],
          }),
        }),
        sql,
        opts
      );

      const patPost = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/spelling-patterns", {
          method: "POST",
          headers: { Cookie: pupilCookie },
          body: JSON.stringify({
            items: [
              { patternKey: "ie_ei_swap", backspaces: 3 },
              { patternKey: "invalid_raw_text", backspaces: 1 },
            ],
          }),
        }),
        sql,
        opts
      );
      expect(patPost.status).toBe(200);
      expect(await patPost.json()).toMatchObject({ ok: true, recorded: 1 });

      // Assignment is now done for pupil and in teacher grid
      meRes = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/me", { headers: { Cookie: pupilCookie } }),
        sql,
        opts
      );
      meJson = (await meRes.json()) as { assignedTasks: Array<{ id: string; done: boolean }> };
      expect(meJson.assignedTasks[0].done).toBe(true);

      const gridRes = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/assignments?classId=${classId}`, {
          headers: { Cookie: teacherCookie },
        }),
        sql,
        opts
      );
      const grid = (await gridRes.json()) as {
        pupils: Array<{ progress: Record<string, { done: boolean }> }>;
      };
      expect(grid.pupils[0].progress[assignmentId].done).toBe(true);

      // Staff spelling error patterns returns aggregated ie_ei_swap only
      const patGet = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/spelling-patterns?classId=${classId}`, {
          headers: { Cookie: teacherCookie },
        }),
        sql,
        opts
      );
      expect(patGet.status).toBe(200);
      const patJson = (await patGet.json()) as {
        totalErrors: number;
        patterns: Array<{ patternKey: string; count: number }>;
      };
      expect(patJson.totalErrors).toBe(1);
      expect(patJson.patterns[0].patternKey).toBe("ie_ei_swap");

      // SLT report: teacher 403, admin 200
      const sltTeacher = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/slt-report", {
          headers: { Cookie: teacherCookie },
        }),
        sql,
        opts
      );
      expect(sltTeacher.status).toBe(403);

      const sltAdmin = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/slt-report", {
          headers: { Cookie: adminCookie },
        }),
        sql,
        opts
      );
      expect(sltAdmin.status).toBe(200);
      const sltJson = (await sltAdmin.json()) as { currentTerm: { rounds: number; questions: number } };
      expect(sltJson.currentTerm.rounds).toBe(1);
      expect(sltJson.currentTerm.questions).toBe(25);

      // Feature flag gating: farm=false blocks farm API; assignedTasks=false blocks assignments API
      const farmBlocked = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/farm", {
          headers: {
            Cookie: pupilCookie,
            "X-School-Feature-Flags": JSON.stringify({ farm: false }),
          },
        }),
        sql,
        opts
      );
      expect(farmBlocked.status).toBe(403);

      const assignBlocked = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/assignments?classId=${classId}`, {
          headers: {
            Cookie: teacherCookie,
            "X-School-Feature-Flags": JSON.stringify({ assignedTasks: false }),
          },
        }),
        sql,
        opts
      );
      expect(assignBlocked.status).toBe(403);
    } finally {
      db.close();
    }
  });
});
