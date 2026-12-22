import { describe, expect, it } from "vitest";
import { generateTotpCode } from "../../worker/schools/crypto";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import { createRosterVault } from "./cryptoVault";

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
        const rows = db.prepare(query).all(...bindings) as T[];
        return { toArray: () => rows };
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

function extractSessionCookie(res: Response): string {
  const setCookie = res.headers.get("Set-Cookie") ?? "";
  return setCookie.split(";")[0];
}

function req(
  path: string,
  init: RequestInit & { cookie?: string; schoolCode?: string; maxPupils?: number } = {}
): Request {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (init.cookie) {
    headers.set("Cookie", init.cookie);
  }
  headers.set("X-School-Code", init.schoolCode ?? "0123");
  headers.set("X-School-Max-Pupils", String(init.maxPupils ?? 600));
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("handleTenantRequest (Phase 2 end-to-end against real SQLite)", () => {
  it("runs onboarding, DPA gate, local auth, TOTP MFA, class RBAC, bulk pupils, and E2EE vault", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      // 1. Init school tenant
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "0123", authModes: ["local", "microsoft"] }),
        }),
        adapter,
        FAST
      );
      expect(initRes.status).toBe(201);
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      // Invite check works
      const inviteCheck = await handleTenantRequest(
        req(`/api/school/staff/invite?token=${encodeURIComponent(inviteToken)}`),
        adapter,
        FAST
      );
      expect(inviteCheck.status).toBe(200);
      const inviteData = (await inviteCheck.json()) as { role: string; dpaAccepted: boolean };
      expect(inviteData.role).toBe("admin");
      expect(inviteData.dpaAccepted).toBe(false);

      // Setup rejects without acceptDpa
      const noDpaRes = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: inviteToken,
            email: "head@oakwood.sch.uk",
            password: "SuperSafePassword123!",
            acceptDpa: false,
          }),
        }),
        adapter,
        FAST
      );
      expect(noDpaRes.status).toBe(400);

      // Setup succeeds with acceptDpa: true and emits internal DPA sync header
      const setupRes = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: inviteToken,
            email: "head@oakwood.sch.uk",
            password: "SuperSafePassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      expect(setupRes.status).toBe(201);
      expect(setupRes.headers.get("X-SPLive-Dpa-Accepted")).toContain("head@oakwood.sch.uk|");
      const adminCookie = extractSessionCookie(setupRes);
      expect(adminCookie).toContain("splive_staff_session=");

      // Wrong password rejected
      const badLogin = await handleTenantRequest(
        req("/api/school/staff/login", {
          method: "POST",
          body: JSON.stringify({ email: "head@oakwood.sch.uk", password: "wrong-password" }),
        }),
        adapter,
        FAST
      );
      expect(badLogin.status).toBe(401);

      // 2. Enroll & verify TOTP MFA
      const enrollRes = await handleTenantRequest(
        req("/api/school/staff/mfa/enroll", { method: "POST", cookie: adminCookie }),
        adapter,
        FAST
      );
      expect(enrollRes.status).toBe(200);
      const { secret } = (await enrollRes.json()) as { secret: string };
      const totpNow = await generateTotpCode(secret);

      const verifyRes = await handleTenantRequest(
        req("/api/school/staff/mfa/verify", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ code: totpNow }),
        }),
        adapter,
        FAST
      );
      expect(verifyRes.status).toBe(200);

      // Login now requires MFA
      const mfaPrompt = await handleTenantRequest(
        req("/api/school/staff/login", {
          method: "POST",
          body: JSON.stringify({
            email: "head@oakwood.sch.uk",
            password: "SuperSafePassword123!",
          }),
        }),
        adapter,
        FAST
      );
      expect(mfaPrompt.status).toBe(200);
      expect(await mfaPrompt.json()).toEqual({ mfaRequired: true });

      const mfaSuccess = await handleTenantRequest(
        req("/api/school/staff/login", {
          method: "POST",
          body: JSON.stringify({
            email: "head@oakwood.sch.uk",
            password: "SuperSafePassword123!",
            totpCode: totpNow,
          }),
        }),
        adapter,
        FAST
      );
      expect(mfaSuccess.status).toBe(200);

      // 3. Create 2 classes & invite teacher assigned ONLY to Y4-Oak
      const c1Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "Y4-Oak", yearGroup: 4 }),
        }),
        adapter,
        FAST
      );
      const c2Res = await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: "Y5-Elm", yearGroup: 5 }),
        }),
        adapter,
        FAST
      );
      const oakId = ((await c1Res.json()) as { class: { id: string } }).class.id;
      const elmId = ((await c2Res.json()) as { class: { id: string } }).class.id;

      const inviteTeacherRes = await handleTenantRequest(
        req("/api/school/staff/users", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            email: "teacher@oakwood.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [oakId],
          }),
        }),
        adapter,
        FAST
      );
      expect(inviteTeacherRes.status).toBe(201);
      const teacherCreated = (await inviteTeacherRes.json()) as {
        user: { id: string };
        setupUrlPath: string;
      };
      const teacherToken = new URL(`https://x${teacherCreated.setupUrlPath}`).searchParams.get("token")!;

      const teacherSetup = await handleTenantRequest(
        req("/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: teacherToken,
            email: "teacher@oakwood.sch.uk",
            password: "TeacherPassword123!",
          }),
        }),
        adapter,
        FAST
      );
      expect(teacherSetup.status).toBe(201);
      const teacherCookie = extractSessionCookie(teacherSetup);

      // Teacher sees ONLY Y4-Oak
      const teacherClasses = (await (
        await handleTenantRequest(
          req("/api/school/staff/classes", { cookie: teacherCookie }),
          adapter,
          FAST
        )
      ).json()) as { classes: Array<{ id: string }> };
      expect(teacherClasses.classes.map((c) => c.id)).toEqual([oakId]);

      // Teacher blocked from viewing or adding pupils in Y5-Elm (403)
      const elmView = await handleTenantRequest(
        req(`/api/school/staff/classes/${elmId}/pupils`, { cookie: teacherCookie }),
        adapter,
        FAST
      );
      expect(elmView.status).toBe(403);

      const elmBulk = await handleTenantRequest(
        req(`/api/school/staff/classes/${elmId}/pupils/bulk`, {
          method: "POST",
          cookie: teacherCookie,
          body: JSON.stringify({ count: 2, pinType: "picture" }),
        }),
        adapter,
        FAST
      );
      expect(elmBulk.status).toBe(403);

      // 4. Bulk create pupils in Y4-Oak (zero real names sent to server)
      const bulkRes = await handleTenantRequest(
        req(`/api/school/staff/classes/${oakId}/pupils/bulk`, {
          method: "POST",
          cookie: teacherCookie,
          body: JSON.stringify({ count: 5, pinType: "picture" }),
        }),
        adapter,
        FAST
      );
      expect(bulkRes.status).toBe(201);
      const { created } = (await bulkRes.json()) as {
        created: Array<{ id: string; handle: string; initialPin: string }>;
      };
      expect(created).toHaveLength(5);
      expect(new Set(created.map((p) => p.handle)).size).toBe(5);

      const resetRes = await handleTenantRequest(
        req(`/api/school/staff/pupils/${created[0].id}/reset-pin`, {
          method: "POST",
          cookie: teacherCookie,
          body: JSON.stringify({ pinType: "word" }),
        }),
        adapter,
        FAST
      );
      expect(resetRes.status).toBe(200);
      const resetData = (await resetRes.json()) as { pinType: string; newPin: string };
      expect(resetData.pinType).toBe("word");
      expect(resetData.newPin).toMatch(/^[a-z]+[2-9]$/);

      // 5. Option B E2EE vault persistence & optimistic concurrency
      const { payload } = await createRosterVault(
        "school-passphrase-123",
        { [created[0].handle]: "John Smith" },
        { iterations: 1000 }
      );
      const badVault = await handleTenantRequest(
        req("/api/school/staff/vault", {
          method: "PUT",
          cookie: teacherCookie,
          body: JSON.stringify({ expectedVersion: 0, payload: { bad: true } }),
        }),
        adapter,
        FAST
      );
      expect(badVault.status).toBe(400);

      const saveVault = await handleTenantRequest(
        req("/api/school/staff/vault", {
          method: "PUT",
          cookie: teacherCookie,
          body: JSON.stringify({ expectedVersion: 0, payload }),
        }),
        adapter,
        FAST
      );
      expect(saveVault.status).toBe(200);
      expect(await saveVault.json()).toEqual({ version: 1 });

      // Stale expectedVersion rejected with 409
      const conflictVault = await handleTenantRequest(
        req("/api/school/staff/vault", {
          method: "PUT",
          cookie: teacherCookie,
          body: JSON.stringify({ expectedVersion: 0, payload }),
        }),
        adapter,
        FAST
      );
      expect(conflictVault.status).toBe(409);

      // Verify zero plaintext pupil name in any SQLite row
      const vaultRow = db.prepare("SELECT payload_json FROM roster_vault").all() as Array<{
        payload_json: string;
      }>;
      expect(vaultRow[0].payload_json).not.toContain("John Smith");

      // 6. Cannot disable last active Admin
      const meAdmin = (await (
        await handleTenantRequest(
          req("/api/school/staff/me", { cookie: adminCookie }),
          adapter,
          FAST
        )
      ).json()) as { staff: { id: string } };
      const disableLastAdmin = await handleTenantRequest(
        req(`/api/school/staff/users/${meAdmin.staff.id}`, {
          method: "PATCH",
          cookie: adminCookie,
          body: JSON.stringify({ active: false }),
        }),
        adapter,
        FAST
      );
      expect(disableLastAdmin.status).toBe(400);

      // Disabling teacher immediately revokes their active session cookie
      const disableTeacher = await handleTenantRequest(
        req(`/api/school/staff/users/${teacherCreated.user.id}`, {
          method: "PATCH",
          cookie: adminCookie,
          body: JSON.stringify({ active: false }),
        }),
        adapter,
        FAST
      );
      expect(disableTeacher.status).toBe(200);

      const revokedMe = await handleTenantRequest(
        req("/api/school/staff/me", { cookie: teacherCookie }),
        adapter,
        FAST
      );
      expect(revokedMe.status).toBe(401);
    } finally {
      db.close();
    }
  });
});
