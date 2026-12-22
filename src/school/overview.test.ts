import { describe, expect, it } from "vitest";
import { handleAdminRequest } from "../../worker/admin/router";
import {
  handlePublicMetricsRequest,
  LIVE_TAB_TTL_MS,
  type LiveTabEntry,
  type MetricsSqlAdapter,
  type PublicMetricsSnapshot,
} from "../../worker/publicMetricsLogic";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import type {
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolRegistryStatement,
} from "../../worker/schools/types";

interface NodeSqliteDb {
  exec(sql: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): Array<Record<string, unknown>>;
    run(...params: unknown[]): unknown;
  };
  close(): void;
}

async function openMemoryDb(): Promise<{ db: NodeSqliteDb; sql: SqlAdapter & MetricsSqlAdapter }> {
  const sqliteModule = "node:sqlite";
  const { DatabaseSync } = (await import(/* @vite-ignore */ sqliteModule)) as {
    DatabaseSync: new (path: string) => NodeSqliteDb;
  };
  const db = new DatabaseSync(":memory:");
  const sql: SqlAdapter & MetricsSqlAdapter = {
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
        const rows = stmt.all(...bindings) as T[];
        return { toArray: () => rows };
      }
      stmt.run(...bindings);
      return { toArray: () => [] as T[] };
    },
    async deleteAll() {
      // No-op in unit test DB.
    },
  };
  return { db, sql };
}

function createMemoryRegistry(rows: RegistrySchoolRow[]): SchoolRegistryDB {
  return {
    prepare(query: string): SchoolRegistryStatement {
      const stmt: SchoolRegistryStatement = {
        bind() {
          return stmt;
        },
        async first<T>() {
          return null as T | null;
        },
        async all<T>() {
          if (query.includes("FROM schools ORDER BY")) {
            return { results: rows as T[] };
          }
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

describe("PublicMetricsDO anonymous counters", () => {
  it("tracks live tabs, deduplicates initial visits, expires stale tabs, and counts rounds", async () => {
    const { db, sql } = await openMemoryDb();
    try {
      const liveMap = new Map<string, LiveTabEntry>();
      const seenInitSet = new Set<string>();
      const baseTime = Date.UTC(2026, 11, 22, 12, 0, 0);

      // Tab 1 initial ping + duplicate heartbeat
      await handlePublicMetricsRequest(
        new Request("https://metrics/ping", {
          method: "POST",
          body: JSON.stringify({ id: "tab-00001", app: "times-tables", initial: true }),
        }),
        sql,
        liveMap,
        seenInitSet,
        baseTime
      );
      await handlePublicMetricsRequest(
        new Request("https://metrics/ping", {
          method: "POST",
          body: JSON.stringify({ id: "tab-00001", app: "times-tables", initial: true }),
        }),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 30_000
      );
      // Tab 2 initial ping
      await handlePublicMetricsRequest(
        new Request("https://metrics/ping", {
          method: "POST",
          body: JSON.stringify({ id: "tab-00002", app: "phonics", initial: true }),
        }),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 35_000
      );
      // Round completed on learn.splive.uk
      await handlePublicMetricsRequest(
        new Request("https://metrics/round", {
          method: "POST",
          body: JSON.stringify({ subject: "mtc", questions: 25 }),
        }),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 40_000
      );

      let res = await handlePublicMetricsRequest(
        new Request("https://metrics/internal/metrics"),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 45_000
      );
      let snap = (await res.json()) as PublicMetricsSnapshot;
      expect(snap.liveNow).toBe(2);
      expect(snap.totalVisits).toBe(2);
      expect(snap.visitsToday).toBe(2);
      expect(snap.totalRounds).toBe(1);
      expect(snap.totalQuestions).toBe(25);
      expect(snap.last14Days).toHaveLength(14);
      expect(snap.topAppsToday.map((a) => a.app)).toEqual(
        expect.arrayContaining(["times-tables", "phonics"])
      );

      // Tab 2 sends /bye => drops liveNow to 1 immediately
      await handlePublicMetricsRequest(
        new Request("https://metrics/bye", {
          method: "POST",
          body: JSON.stringify({ id: "tab-00002" }),
        }),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 50_000
      );
      res = await handlePublicMetricsRequest(
        new Request("https://metrics/internal/metrics"),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 55_000
      );
      snap = (await res.json()) as PublicMetricsSnapshot;
      expect(snap.liveNow).toBe(1);

      // Advance past 90s TTL => Tab 1 expires
      res = await handlePublicMetricsRequest(
        new Request("https://metrics/internal/metrics"),
        sql,
        liveMap,
        seenInitSet,
        baseTime + 30_000 + LIVE_TAB_TTL_MS + 1000
      );
      snap = (await res.json()) as PublicMetricsSnapshot;
      expect(snap.liveNow).toBe(0);
      expect(snap.totalVisits).toBe(2);
    } finally {
      db.close();
    }
  });
});

describe("School overview RBAC & Admin overview aggregation", () => {
  it("computes real student/live/round totals and scopes teacher overview to assigned classes", async () => {
    const { db, sql } = await openMemoryDb();
    try {
      const opts = { pbkdf2Iterations: 1000 };

      // Initialise school
      const initRes = await handleTenantRequest(
        new Request("https://tenant/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "134567", authModes: ["local"] }),
        }),
        sql,
        opts
      );
      const { inviteToken } = (await initRes.json()) as { inviteToken: string };

      // Onboard admin
      const setupRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: inviteToken,
            email: "head@school.sch.uk",
            password: "VeryStrongPassword123!",
            acceptDpa: true,
          }),
        }),
        sql,
        opts
      );
      const adminCookie = (setupRes.headers.get("Set-Cookie") ?? "").split(";")[0];

      // Create two classes
      const clsARes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/classes", {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ label: "4A", yearGroup: 4 }),
        }),
        sql,
        opts
      );
      const clsA = ((await clsARes.json()) as { class: { id: string } }).class.id;

      const clsBRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/classes", {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ label: "5B", yearGroup: 5 }),
        }),
        sql,
        opts
      );
      const clsB = ((await clsBRes.json()) as { class: { id: string } }).class.id;

      // Add 2 pupils to 4A and 1 pupil to 5B
      const pARes = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/classes/${clsA}/pupils/bulk`, {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ count: 2, pinType: "picture" }),
        }),
        sql,
        opts
      );
      const pACreated = ((await pARes.json()) as { created: Array<{ id: string }> }).created;

      const pBRes = await handleTenantRequest(
        new Request(`https://tenant/api/school/staff/classes/${clsB}/pupils/bulk`, {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({ count: 1, pinType: "picture" }),
        }),
        sql,
        opts
      );
      const pBCreated = ((await pBRes.json()) as { created: Array<{ id: string }> }).created;

      // Seed live session for 1 pupil in 4A + attempt batches
      const now = Date.now();
      sql.exec(
        "INSERT INTO pupil_sessions (token_hash, pupil_id, created_at, expires_at, last_active_at) VALUES (?, ?, ?, ?, ?)",
        "hash-live-1",
        pACreated[0].id,
        now,
        now + 3600_000,
        now
      );
      sql.exec(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "k1",
        pACreated[0].id,
        "maths",
        4,
        "y4-add",
        "practice",
        8,
        10,
        "school",
        now
      );
      sql.exec(
        "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, context, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        "k2",
        pBCreated[0].id,
        "words",
        5,
        "y5-cew",
        "practice",
        6,
        10,
        "home",
        now
      );

      // Admin sees whole school
      const adminOvRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/overview", {
          headers: { Cookie: adminCookie },
        }),
        sql,
        opts
      );
      expect(adminOvRes.status).toBe(200);
      const adminOv = (await adminOvRes.json()) as Record<string, unknown>;
      expect(adminOv).toMatchObject({
        scope: "school",
        totalStudents: 3,
        liveStudentsNow: 1,
        activeStudents7d: 2,
        totalClasses: 2,
        totalStaff: 1,
        rounds7d: 2,
        totalQuestions: 20,
        avgAccuracy7d: 70,
        homeVsSchool7d: { schoolRounds: 1, homeRounds: 1 },
      });

      // Teacher assigned only to 4A sees ONLY 4A
      const teacherInviteRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/users", {
          method: "POST",
          headers: { Cookie: adminCookie },
          body: JSON.stringify({
            email: "t4a@school.sch.uk",
            role: "teacher",
            authMethod: "local",
            classIds: [clsA],
          }),
        }),
        sql,
        opts
      );
      const { setupUrlPath } = (await teacherInviteRes.json()) as {
        setupUrlPath: string;
      };
      const teacherToken = new URL(`https://x${setupUrlPath}`).searchParams.get("token")!;
      const tSetupRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/setup", {
          method: "POST",
          body: JSON.stringify({
            token: teacherToken,
            email: "t4a@school.sch.uk",
            password: "TeacherPassword123!",
          }),
        }),
        sql,
        opts
      );
      const teacherCookie = (tSetupRes.headers.get("Set-Cookie") ?? "").split(";")[0];

      const teacherOvRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/overview", {
          headers: { Cookie: teacherCookie },
        }),
        sql,
        opts
      );
      expect(teacherOvRes.status).toBe(200);
      const teacherOv = (await teacherOvRes.json()) as Record<string, unknown>;
      expect(teacherOv).toMatchObject({
        scope: "classes",
        totalStudents: 2,
        liveStudentsNow: 1,
        activeStudents7d: 1,
        totalClasses: 1,
        totalStaff: null,
        rounds7d: 1,
        totalQuestions: 10,
        avgAccuracy7d: 80,
      });

      // Test /api/admin/overview combining PublicMetricsDO + SchoolTenantDO summary
      const registry = createMemoryRegistry([
        {
          code: "134567",
          status: "active",
          auth_modes_json: '["local"]',
          max_pupils: 600,
          dpa_version: "2026-12-v1",
          dpa_accepted_at: now,
          dpa_accepted_by: "head@school.sch.uk",
          created_at: now,
          updated_at: now,
          delete_after: null,
        },
      ]);

      const adminApiRes = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/overview", {
          headers: { "Cf-Access-Authenticated-User-Email": "op@example.uk" },
        }),
        {
          ASSETS: { fetch: async () => new Response("ok") },
          SCHOOLS_REGISTRY: registry,
          ADMIN_ALLOWED_EMAILS: "@example.uk",
          getTenantStub: () => ({
            fetch: (input: RequestInfo | URL, init?: RequestInit) =>
              handleTenantRequest(
                input instanceof Request ? input : new Request(String(input), init),
                sql,
                opts
              ),
          }),
          getPublicMetricsStub: () => ({
            fetch: async () =>
              Response.json({
                liveNow: 7,
                liveByApp: { blast: 7 },
                totalVisits: 450,
                visitsToday: 30,
                visits7d: 140,
                visits30d: 420,
                totalRounds: 900,
                roundsToday: 60,
                rounds7d: 310,
                totalQuestions: 12000,
                questionsToday: 800,
                last14Days: [],
                topAppsToday: [{ app: "blast", visits: 18 }],
                updatedAt: now,
              }),
          }),
        }
      );

      expect(adminApiRes.status).toBe(200);
      const adminPayload = (await adminApiRes.json()) as {
        publicMetrics: { liveNow: number; totalVisits: number };
        network: Record<string, number>;
      };
      expect(adminPayload.publicMetrics.liveNow).toBe(7);
      expect(adminPayload.publicMetrics.totalVisits).toBe(450);
      expect(adminPayload.network).toMatchObject({
        schoolsTotal: 1,
        schoolsActive: 1,
        dpaAccepted: 1,
        totalStudents: 3,
        liveStudentsNow: 1,
        activeStudents7d: 2,
        totalStaff: 2,
        totalClasses: 2,
        schoolRounds7d: 2,
        schoolQuestionsTotal: 20,
      });
    } finally {
      db.close();
    }
  });
});
