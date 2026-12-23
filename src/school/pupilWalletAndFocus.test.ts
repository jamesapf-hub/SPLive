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
  headers.set("X-School-Code", "246810");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("pupil Coins + Free Water engine, Weekly Focus & Settings RBAC", () => {
  it("enforces >=50% Coin gate, awards Free Water on gaps/Weekly Focus, deduplicates idempotency, and respects rollover", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      // Init tenant & Admin
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "246810", authModes: ["local"] }),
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
            email: "head@school.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookieFrom(setupRes);

      // Create Year 4 class + Year 6 class
      const y4Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "4A", yearGroup: 4 }),
        }),
        adapter,
        FAST
      );
      const y4ClassId = ((await y4Res.json()) as { class: { id: string } }).class.id;

      const y6Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "6A", yearGroup: 6 }),
        }),
        adapter,
        FAST
      );
      const y6ClassId = ((await y6Res.json()) as { class: { id: string } }).class.id;

      // Create a teacher assigned to 4A & verify teacher cannot PUT /settings
      const teacherInviteRes = await handleTenantRequest(
        req("/api/school/staff/users", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            email: "teacher@school.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [y4ClassId],
          }),
        }),
        adapter,
        FAST
      );
      const { setupUrlPath } = (await teacherInviteRes.json()) as { setupUrlPath: string };
      const teacherToken = new URL(`https://tenant${setupUrlPath}`).searchParams.get("token")!;
      const tSetup = await handleTenantRequest(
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
      );
      const teacherCookie = cookieFrom(tSetup);

      const forbiddenRes = await handleTenantRequest(
        req("/api/school/staff/settings", {
          method: "PUT",
          cookie: teacherCookie,
          body: JSON.stringify({ schoolStartMins: 500, schoolEndMins: 950 }),
        }),
        adapter,
        FAST
      );
      expect(forbiddenRes.status).toBe(403);

      // Pin Weekly Focus skill for 4A & activate Class Boost
      const pinRes = await handleTenantRequest(
        req("/api/school/staff/focus", {
          method: "PUT",
          cookie: teacherCookie,
          body: JSON.stringify({
            classId: y4ClassId,
            focusSkillId: "mtc.table.7",
            focusLabel: "7× Table",
            monthlyTarget: 100,
          }),
        }),
        adapter,
        FAST
      );
      expect(pinRes.status).toBe(200);

      // Create 1 pupil in 4A and 1 in 6A
      const p4Res = await handleTenantRequest(
        req(`/api/school/staff/classes/${y4ClassId}/pupils/bulk`, {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ count: 1, pinType: "word" }),
        }),
        adapter,
        FAST
      );
      const p4 = ((await p4Res.json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }).created[0];

      const p6Res = await handleTenantRequest(
        req(`/api/school/staff/classes/${y6ClassId}/pupils/bulk`, {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ count: 1, pinType: "word" }),
        }),
        adapter,
        FAST
      );
      const p6 = ((await p6Res.json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }).created[0];

      // Log in pupil 4A
      const login4 = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: p4.handle, pin: p4.initialPin }),
        }),
        adapter,
        FAST
      );
      const p4Cookie = cookieFrom(login4);

      // 1) Below 50% -> 0 coins, 0 water
      const lowRes = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p4Cookie,
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "batch-low-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.table.8",
                mode: "practice",
                correct: 4,
                total: 10,
              },
            ],
          }),
        }),
        adapter,
        FAST
      );
      const lowData = (await lowRes.json()) as { coinsEarned: number; waterEarned: number; wallet: { pocketCoins: number } };
      expect(lowData.coinsEarned).toBe(0);
      expect(lowData.waterEarned).toBe(0);
      expect(lowData.wallet.pocketCoins).toBe(0);

      // 2) Normal round 8/10 -> >= 8 coins, 0 water
      const okRes = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p4Cookie,
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "batch-ok-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.table.6",
                mode: "practice",
                correct: 8,
                total: 10,
              },
            ],
          }),
        }),
        adapter,
        FAST
      );
      const okData = (await okRes.json()) as { coinsEarned: number; waterEarned: number };
      expect(okData.coinsEarned).toBeGreaterThanOrEqual(8);
      expect(okData.waterEarned).toBe(0);

      // 3) Replay same idempotencyKey -> 0 extra payout
      const dupRes = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p4Cookie,
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "batch-ok-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.table.6",
                mode: "practice",
                correct: 8,
                total: 10,
              },
            ],
          }),
        }),
        adapter,
        FAST
      );
      const dupData = (await dupRes.json()) as { duplicates: number; coinsEarned: number };
      expect(dupData.duplicates).toBe(1);
      expect(dupData.coinsEarned).toBe(0);

      // 4) Weekly Focus match 10/10 -> Coins + 2 Free Water drops
      const focusAttemptRes = await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: p4Cookie,
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "batch-focus-1",
                subject: "mtc",
                yearGroup: 4,
                skillId: "mtc.table.7",
                mode: "practice",
                correct: 10,
                total: 10,
              },
            ],
          }),
        }),
        adapter,
        FAST
      );
      const focusAttempt = (await focusAttemptRes.json()) as {
        coinsEarned: number;
        waterEarned: number;
        weeklyFocusDone: boolean;
      };
      expect(focusAttempt.coinsEarned).toBeGreaterThanOrEqual(10);
      expect(focusAttempt.waterEarned).toBe(2);
      expect(focusAttempt.weeklyFocusDone).toBe(true);

      // 5) Check adaptive /gaps endpoint surfaces mtc.table.8 (<55%)
      const gapsRes = await handleTenantRequest(
        req("/api/school/pupil/gaps", { method: "GET", cookie: p4Cookie }),
        adapter,
        FAST
      );
      const gapsData = (await gapsRes.json()) as { focusSkillIds: string[] };
      expect(gapsData.focusSkillIds).toContain("mtc.table.8");

      // 6) Verify Staff focus endpoint marks p4 as Done and aggregates monthly class rounds
      const staffFocusRes = await handleTenantRequest(
        req(`/api/school/staff/focus?classId=${y4ClassId}`, {
          method: "GET",
          cookie: teacherCookie,
        }),
        adapter,
        FAST
      );
      const staffFocus = (await staffFocusRes.json()) as {
        monthRounds: number;
        pupilCompletion: Record<string, boolean>;
      };
      expect(staffFocus.monthRounds).toBe(3);
      expect(staffFocus.pupilCompletion[p4.id]).toBe(true);

      // 7) Give p6 coins, run September Rollover -> p4 keeps wallet, p6 deleted
      const login6 = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: p6.handle, pin: p6.initialPin }),
        }),
        adapter,
        FAST
      );
      await handleTenantRequest(
        req("/api/school/pupil/attempts", {
          method: "POST",
          cookie: cookieFrom(login6),
          body: JSON.stringify({
            batches: [
              {
                idempotencyKey: "batch-y6-1",
                subject: "maths",
                yearGroup: 6,
                skillId: "maths.y6.fractions",
                mode: "practice",
                correct: 7,
                total: 10,
              },
            ],
          }),
        }),
        adapter,
        FAST
      );

      const rollRes = await handleTenantRequest(
        req("/api/school/staff/rollover", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            newAcademicYear: "2027-28",
            deleteLeaverData: true,
            classRenames: {},
          }),
        }),
        adapter,
        FAST
      );
      expect(rollRes.status).toBe(200);

      const p4WalletRows = adapter
        .exec<{ water_drops: number }>("SELECT water_drops FROM pupil_wallet WHERE pupil_id = ?", p4.id)
        .toArray();
      expect(p4WalletRows).toHaveLength(1);
      expect(Number(p4WalletRows[0].water_drops)).toBe(2);

      const p6WalletRows = adapter
        .exec<{ water_drops: number }>("SELECT water_drops FROM pupil_wallet WHERE pupil_id = ?", p6.id)
        .toArray();
      expect(p6WalletRows).toHaveLength(0);
    } finally {
      db.close();
    }
  });

  it("supports admin/slt School Name & Logo upload/delete while rejecting teacher edits and SVG logos", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "0000000", authModes: ["local"] }),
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
            email: "head@pheneox.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookieFrom(setupRes);

      // Invite a teacher to verify RBAC
      const teacherInviteRes = await handleTenantRequest(
        req("/api/school/staff/users", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            email: "teacher@pheneox.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [],
          }),
        }),
        adapter,
        FAST
      );
      const { setupUrlPath } = (await teacherInviteRes.json()) as { setupUrlPath: string };
      const teacherToken = new URL(`https://tenant${setupUrlPath}`).searchParams.get("token")!;
      const tSetup = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: teacherToken,
            email: "teacher@pheneox.sch.uk",
            password: "TeacherPassword123!",
          }),
        }),
        adapter,
        FAST
      );
      const teacherCookie = cookieFrom(tSetup);

      // Save School Name
      const nameRes = await handleTenantRequest(
        req("/api/school/staff/settings", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            schoolName: "Pheneox School",
            schoolStartMins: 495,
            schoolEndMins: 945,
          }),
        }),
        adapter,
        FAST
      );
      expect(nameRes.status).toBe(200);

      // 1x1 PNG base64
      const validPng =
        "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

      // Teacher blocked on PUT/DELETE logo
      expect(
        (
          await handleTenantRequest(
            req("/api/school/staff/logo", {
              method: "PUT",
              cookie: teacherCookie,
              body: JSON.stringify({ dataUrl: validPng }),
            }),
            adapter,
            FAST
          )
        ).status
      ).toBe(403);
      expect(
        (
          await handleTenantRequest(
            req("/api/school/staff/logo", { method: "DELETE", cookie: teacherCookie }),
            adapter,
            FAST
          )
        ).status
      ).toBe(403);

      // SVG rejected with 400
      const svgRes = await handleTenantRequest(
        req("/api/school/staff/logo", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            dataUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
          }),
        }),
        adapter,
        FAST
      );
      expect(svgRes.status).toBe(400);

      // Admin uploads valid PNG logo
      const uploadRes = await handleTenantRequest(
        req("/api/school/staff/logo", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({ dataUrl: validPng }),
        }),
        adapter,
        FAST
      );
      expect(uploadRes.status).toBe(200);
      expect((await uploadRes.json()) as { hasLogo: boolean }).toMatchObject({ hasLogo: true });

      // /api/school/status exposes schoolName and hasLogo
      const statusRes = await handleTenantRequest(
        req("/api/school/status", { method: "GET" }),
        adapter,
        FAST
      );
      expect(await statusRes.json()).toMatchObject({
        schoolName: "Pheneox School",
        hasLogo: true,
      });

      // GET /api/school/logo returns binary image/png
      const logoRes = await handleTenantRequest(
        req("/api/school/logo", { method: "GET" }),
        adapter,
        FAST
      );
      expect(logoRes.status).toBe(200);
      expect(logoRes.headers.get("Content-Type")).toBe("image/png");
      expect(logoRes.headers.get("X-Content-Type-Options")).toBe("nosniff");
      const bytes = await logoRes.arrayBuffer();
      expect(bytes.byteLength).toBeGreaterThan(20);

      // DELETE clears logo -> GET returns 404
      const delRes = await handleTenantRequest(
        req("/api/school/staff/logo", { method: "DELETE", cookie: adminCookie }),
        adapter,
        FAST
      );
      expect(delRes.status).toBe(200);

      const afterDel = await handleTenantRequest(
        req("/api/school/logo", { method: "GET" }),
        adapter,
        FAST
      );
      expect(afterDel.status).toBe(404);
    } finally {
      db.close();
    }
  });
});
