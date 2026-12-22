import { describe, expect, it } from "vitest";
import { handleAdminRequest } from "../../worker/admin/router";
import type { DemoSeedResult } from "../../worker/schools/tenantDemoSeed";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import type {
  AuditLogRow,
  RegistrySchoolRow,
  SchoolRegistryDB,
  SchoolRegistryStatement,
} from "../../worker/schools/types";
import { unlockRosterVault, type EncryptedRosterVault } from "./cryptoVault";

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
      // No-op in unit test DB.
    },
  };
  return { db, sql };
}

function createRegistry() {
  const schools = new Map<string, RegistrySchoolRow>();
  const demoPacks = new Map<
    string,
    { school_code: string; payload_json: string; created_at: number; created_by: string }
  >();
  const audit: AuditLogRow[] = [];
  const db: SchoolRegistryDB = {
    prepare(query: string): SchoolRegistryStatement {
      let args: unknown[] = [];
      const stmt: SchoolRegistryStatement = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T>() {
          if (query.includes("FROM schools WHERE code = ?")) {
            return (schools.get(String(args[0])) ?? null) as T | null;
          }
          return null;
        },
        async all<T>() {
          if (query.includes("FROM admin_demo_packs")) {
            const joined = [...demoPacks.values()].filter(
              (d) => schools.get(d.school_code)?.status === "pilot"
            );
            return { results: joined as T[] };
          }
          if (query.includes("FROM schools")) {
            return { results: [...schools.values()] as T[] };
          }
          if (query.includes("FROM admin_audit_log")) {
            return { results: [...audit] as T[] };
          }
          return { results: [] as T[] };
        },
        async run() {
          if (query.startsWith("INSERT INTO admin_demo_packs")) {
            const [code, payloadJson, createdAt, createdBy] = args;
            demoPacks.set(String(code), {
              school_code: String(code),
              payload_json: String(payloadJson),
              created_at: Number(createdAt),
              created_by: String(createdBy),
            });
          } else if (query.startsWith("DELETE FROM admin_demo_packs")) {
            demoPacks.delete(String(args[0]));
          } else if (query.startsWith("UPDATE schools SET dpa_version = ?")) {
            const [dpaVersion, dpaAcceptedAt, dpaAcceptedBy, updatedAt, code] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                dpa_version: String(dpaVersion),
                dpa_accepted_at: Number(dpaAcceptedAt),
                dpa_accepted_by: String(dpaAcceptedBy),
                updated_at: Number(updatedAt),
              });
            }
          } else if (query.startsWith("UPDATE schools SET status = ?")) {
            const [status, authModesJson, maxPupils, updatedAt, code] = args;
            const prev = schools.get(String(code));
            if (prev) {
              schools.set(String(code), {
                ...prev,
                status: status as RegistrySchoolRow["status"],
                auth_modes_json: String(authModesJson),
                max_pupils: Number(maxPupils),
                updated_at: Number(updatedAt),
              });
            }
          } else if (query.startsWith("INSERT INTO admin_audit_log")) {
            const [id, actorEmail, action, schoolCode, detailsJson, createdAt] = args;
            audit.push({
              id: String(id),
              actor_email: String(actorEmail),
              action: String(action),
              school_code: String(schoolCode),
              details_json: detailsJson === null ? null : String(detailsJson),
              created_at: Number(createdAt),
            });
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { schools, audit, db };
}

describe("Pilot Demo Seeder", () => {
  it("blocks active/non-empty schools, seeds realistic E2EE demo data, and verifies RBAC & logins", async () => {
    const { db: sqliteDb, sql } = await openMemoryDb();
    try {
      const opts = { pbkdf2Iterations: 1000 };
      const reg = createRegistry();
      const now = Date.now();
      reg.schools.set("90001", {
        code: "90001",
        status: "pilot",
        auth_modes_json: '["local"]',
        max_pupils: 600,
        dpa_version: null,
        dpa_accepted_at: null,
        dpa_accepted_by: null,
        created_at: now,
        updated_at: now,
        delete_after: null,
      });
      reg.schools.set("12345", {
        code: "12345",
        status: "active",
        auth_modes_json: '["local"]',
        max_pupils: 600,
        dpa_version: null,
        dpa_accepted_at: null,
        dpa_accepted_by: null,
        created_at: now,
        updated_at: now,
        delete_after: null,
      });

      const adminEnv = {
        ASSETS: { fetch: async () => new Response("ok") },
        SCHOOLS_REGISTRY: reg.db,
        ADMIN_ALLOWED_EMAILS: "@example.uk",
        getTenantStub: () => ({
          fetch: (input: RequestInfo | URL, init?: RequestInit) =>
            handleTenantRequest(
              input instanceof Request ? input : new Request(String(input), init),
              sql,
              opts
            ),
        }),
      };
      const authHeaders = { "Cf-Access-Authenticated-User-Email": "op@example.uk" };

      // 1. Active school MUST be rejected with 403.
      const blockedActive = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/schools/12345/seed-demo", {
          method: "POST",
          headers: authHeaders,
        }),
        adminEnv
      );
      expect(blockedActive.status).toBe(403);

      // 2. Empty pilot school succeeds (201).
      const seedRes = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/schools/90001/seed-demo", {
          method: "POST",
          headers: authHeaders,
        }),
        adminEnv
      );
      expect(seedRes.status).toBe(201);
      const seeded = (await seedRes.json()) as DemoSeedResult & {
        code: string;
        portalUrl: string;
        staffUrl: string;
      };
      expect(seeded.counts.classes).toBe(3);
      expect(seeded.counts.pupils).toBe(24);
      expect(seeded.counts.batches).toBeGreaterThan(200);
      expect(reg.schools.get("90001")?.dpa_accepted_at).not.toBeNull();
      expect(reg.audit.some((a) => a.action === "seed_demo" && a.school_code === "90001")).toBe(
        true
      );

      // 3. Re-seeding non-empty pilot school returns 409.
      const secondSeed = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/schools/90001/seed-demo", {
          method: "POST",
          headers: authHeaders,
        }),
        adminEnv
      );
      expect(secondSeed.status).toBe(409);

      // 4. Demo Admin login & whole-school overview.
      const adminLoginRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: seeded.adminLogin.email,
            password: seeded.adminLogin.password,
          }),
        }),
        sql,
        opts
      );
      expect(adminLoginRes.status).toBe(200);
      const adminCookie = (adminLoginRes.headers.get("Set-Cookie") ?? "").split(";")[0];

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
        totalStudents: 24,
        totalClasses: 3,
        hasRosterVault: true,
        dpaAccepted: true,
      });

      // 5. Demo Year 4 Teacher login & RBAC-scoped overview + heatmap.
      const teacherLoginRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: seeded.teacherLogin.email,
            password: seeded.teacherLogin.password,
          }),
        }),
        sql,
        opts
      );
      expect(teacherLoginRes.status).toBe(200);
      const teacherCookie = (teacherLoginRes.headers.get("Set-Cookie") ?? "").split(";")[0];

      const teacherOvRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/overview", {
          headers: { Cookie: teacherCookie },
        }),
        sql,
        opts
      );
      expect(teacherOvRes.status).toBe(200);
      const teacherOv = (await teacherOvRes.json()) as {
        scope: string;
        totalStudents: number;
        totalClasses: number;
        classBreakdown: Array<{ classId: string; label: string }>;
      };
      expect(teacherOv.scope).toBe("classes");
      expect(teacherOv.totalStudents).toBe(8);
      expect(teacherOv.totalClasses).toBe(1);
      expect(teacherOv.classBreakdown[0].label).toBe("Y4 Oak");

      const y4ClassId = teacherOv.classBreakdown[0].classId;
      const hmRes = await handleTenantRequest(
        new Request(
          `https://tenant/api/school/staff/heatmap?classId=${encodeURIComponent(y4ClassId)}&subject=all&context=all&days=30`,
          { headers: { Cookie: teacherCookie } }
        ),
        sql,
        opts
      );
      expect(hmRes.status).toBe(200);
      const hmData = (await hmRes.json()) as { skills: Array<{ skillId: string }> };
      expect(hmData.skills.some((s) => s.skillId.startsWith("mtc.table."))).toBe(true);

      // 6. E2EE Vault decrypts cleanly with BOTH passphrase and recovery key.
      const vaultRes = await handleTenantRequest(
        new Request("https://tenant/api/school/staff/vault", {
          headers: { Cookie: adminCookie },
        }),
        sql,
        opts
      );
      const { payload } = (await vaultRes.json()) as { payload: EncryptedRosterVault };
      const byPass = await unlockRosterVault(payload, seeded.vaultPassphrase, "passphrase");
      const byRec = await unlockRosterVault(payload, seeded.recoveryKey, "recovery");
      expect(Object.keys(byPass.names)).toHaveLength(24);
      expect(Object.keys(byRec.names)).toHaveLength(24);

      // 7. Sample pupil can sign in with Picture PIN.
      const pupilLoginRes = await handleTenantRequest(
        new Request("https://tenant/api/school/pupil/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            handle: seeded.samplePupil.handle,
            pin: seeded.samplePupil.pin,
          }),
        }),
        sql,
        opts
      );
      expect(pupilLoginRes.status).toBe(200);

      // 8. Demo tab persistence (GET /api/admin/demos) & cleanup on promotion to Active.
      const demosRes = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/demos", {
          headers: authHeaders,
        }),
        adminEnv
      );
      expect(demosRes.status).toBe(200);
      const demosData = (await demosRes.json()) as {
        demos: Array<{ code: string; adminLogin: { email: string } }>;
      };
      expect(demosData.demos).toHaveLength(1);
      expect(demosData.demos[0].code).toBe("90001");
      expect(demosData.demos[0].adminLogin.email).toBe("headteacher@demo-school.example");

      const promoteRes = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/schools/90001", {
          method: "PATCH",
          headers: { ...authHeaders, "Content-Type": "application/json" },
          body: JSON.stringify({ status: "active" }),
        }),
        adminEnv
      );
      expect(promoteRes.status).toBe(200);

      const demosAfter = await handleAdminRequest(
        new Request("https://learn-admin.splive.uk/api/admin/demos", {
          headers: authHeaders,
        }),
        adminEnv
      );
      expect(((await demosAfter.json()) as { demos: unknown[] }).demos).toHaveLength(0);
    } finally {
      sqliteDb.close();
    }
  });
});
