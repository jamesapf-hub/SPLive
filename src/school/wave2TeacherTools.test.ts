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
  headers.set("X-School-Code", "334455");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("Wave 2 teacher tools (#12 MTC 12x12, #13 drill-down, #15 Calm Mode)", () => {
  it("supports per-pupil Calm Mode, 12x12 MTC speed/accuracy heatmap, and pupil drill-down with RBAC", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "334455", authModes: ["local"] }),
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
            email: "admin@w2.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookieFrom(setupRes);

      const c4Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "4A", yearGroup: 4 }),
        }),
        adapter,
        FAST
      );
      const c4Id = ((await c4Res.json()) as { class: { id: string } }).class.id;

      const c6Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "6A", yearGroup: 6 }),
        }),
        adapter,
        FAST
      );
      const c6Id = ((await c6Res.json()) as { class: { id: string } }).class.id;

      // Teacher assigned ONLY to 4A
      const tInv = await handleTenantRequest(
        req("/api/school/staff/users", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            email: "y4@w2.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [c4Id],
          }),
        }),
        adapter,
        FAST
      );
      const tPath = ((await tInv.json()) as { setupUrlPath: string }).setupUrlPath;
      const tTok = new URL(`https://tenant${tPath}`).searchParams.get("token")!;
      const tSetup = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: tTok,
            email: "y4@w2.sch.uk",
            password: "TeacherPassword123!",
          }),
        }),
        adapter,
        FAST
      );
      const teacherCookie = cookieFrom(tSetup);

      const p4 = (
        (
          await (
            await handleTenantRequest(
              req(`/api/school/staff/classes/${c4Id}/pupils/bulk`, {
                method: "POST",
                cookie: adminCookie,
                body: JSON.stringify({ count: 1, pinType: "word" }),
              }),
              adapter,
              FAST
            )
          ).json()
        ) as { created: Array<{ id: string; handle: string; initialPin: string }> }
      ).created[0];

      const p6 = (
        (
          await (
            await handleTenantRequest(
              req(`/api/school/staff/classes/${c6Id}/pupils/bulk`, {
                method: "POST",
                cookie: adminCookie,
                body: JSON.stringify({ count: 1, pinType: "word" }),
              }),
              adapter,
              FAST
            )
          ).json()
        ) as { created: Array<{ id: string; handle: string; initialPin: string }> }
      ).created[0];

      // Enable Calm Mode for p4 (#15)
      const patchRes = await handleTenantRequest(
        req(`/api/school/staff/pupils/${p4.id}`, {
          method: "PATCH",
          cookie: teacherCookie,
          body: JSON.stringify({ calmMode: true }),
        }),
        adapter,
        FAST
      );
      expect(patchRes.status).toBe(200);
      expect(await patchRes.json()).toMatchObject({ calmMode: true });

      // Log in p4 -> /me includes prefs.calmMode = true
      const p4Login = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: p4.handle, pin: p4.initialPin }),
        }),
        adapter,
        FAST
      );
      const p4Cookie = cookieFrom(p4Login);

      const meData = (await (
        await handleTenantRequest(req("/api/school/pupil/me", { cookie: p4Cookie }), adapter, FAST)
      ).json()) as { prefs: { calmMode: boolean } };
      expect(meData.prefs.calmMode).toBe(true);

      // Record MTC facts: 6x7 fast secure (3.2s), 7x8 slow secure (7.5s), 8x9 focus (0/2)
      await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p4Cookie,
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "mtc-facts-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.table.7",
                mode: "practice",
                correct: 5,
                total: 7,
                mtcFacts: [
                  { a: 6, b: 7, correct: 3, total: 3, totalMs: 9600 },
                  { a: 7, b: 8, correct: 2, total: 2, totalMs: 15000 },
                  { a: 8, b: 9, correct: 0, total: 2, totalMs: 12000 },
                ],
              },
            ],
          }),
        }),
        adapter,
        FAST
      );

      // Check 12x12 MTC Heatmap (#12)
      const mtcRes = await handleTenantRequest(
        req(`/api/school/staff/mtc-heatmap?classId=${c4Id}`, { cookie: teacherCookie }),
        adapter,
        FAST
      );
      const mtcData = (await mtcRes.json()) as {
        facts: Array<{ a: number; b: number; status: string; avgMs: number | null; pct: number | null }>;
      };
      expect(mtcData.facts).toHaveLength(144);
      expect(mtcData.facts.find((f) => f.a === 6 && f.b === 7)).toMatchObject({
        status: "fast_secure",
        pct: 100,
        avgMs: 3200,
      });
      expect(mtcData.facts.find((f) => f.a === 7 && f.b === 8)).toMatchObject({
        status: "slow_secure",
        pct: 100,
        avgMs: 7500,
      });
      expect(mtcData.facts.find((f) => f.a === 8 && f.b === 9)).toMatchObject({
        status: "focus",
        pct: 0,
      });

      // Check Pupil Drill-Down (#13) + Teacher RBAC (blocked from p6)
      const drillRes = await handleTenantRequest(
        req(`/api/school/staff/pupil-drilldown?pupilId=${p4.id}&days=30`, { cookie: teacherCookie }),
        adapter,
        FAST
      );
      expect(drillRes.status).toBe(200);
      const drill = (await drillRes.json()) as { totalRounds: number; totalQuestions: number; focusSkills: Array<{ skillId: string }> };
      expect(drill.totalRounds).toBe(1);
      expect(drill.totalQuestions).toBe(7);
      expect(drill.focusSkills[0]?.skillId).toBe("mtc.table.7");

      const forbiddenDrill = await handleTenantRequest(
        req(`/api/school/staff/pupil-drilldown?pupilId=${p6.id}&days=30`, { cookie: teacherCookie }),
        adapter,
        FAST
      );
      expect(forbiddenDrill.status).toBe(403);
    } finally {
      db.close();
    }
  });
});
