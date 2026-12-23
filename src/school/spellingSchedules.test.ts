import { describe, expect, it } from "vitest";
import { getLondonParts } from "../../worker/schools/tenantCalendar";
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
  headers.set("X-School-Code", "987654");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("spelling schedules & holiday-aware calendar", () => {
  it("supports year-group defaults, class overrides, bulk import skipping holidays, shifts, and rollover carry-over", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "987654", authModes: ["local"] }),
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
            password: "StrongPassword123!",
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
          body: JSON.stringify({ label: "4B", yearGroup: 4 }),
        }),
        adapter,
        FAST
      );
      const classId = ((await clsRes.json()) as { class: { id: string } }).class.id;

      const pRes = await handleTenantRequest(
        req(`/api/school/staff/classes/${classId}/pupils/bulk`, {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ count: 1, pinType: "word" }),
        }),
        adapter,
        FAST
      );
      const pupil = ((await pRes.json()) as { created: Array<{ handle: string; initialPin: string }> }).created[0];

      // Add a holiday block for next Monday–Friday
      const thisMonday = getLondonParts(Date.now()).mondayIso;
      const setRes = await handleTenantRequest(
        req("/api/school/staff/settings", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            schoolStartMins: 495,
            schoolEndMins: 945,
            holidays: [
              { id: "h1", label: "Break Week", startIso: "2027-02-15", endIso: "2027-02-19" },
            ],
          }),
        }),
        adapter,
        FAST
      );
      expect(setRes.status).toBe(200);

      // Bulk import starting 2027-02-08 (week 2 MUST skip 2027-02-15 holiday and land on 2027-02-22)
      const bulkRes = await handleTenantRequest(
        req("/api/school/staff/spellings/bulk-import", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            scopeType: "year",
            yearGroup: 4,
            startWeekIso: "2027-02-08",
            weeks: [
              { title: "Before Break", items: [{ word: "because" }, { word: "friend" }] },
              { title: "After Break", items: [{ word: "believe" }, { word: "receive" }] },
            ],
          }),
        }),
        adapter,
        FAST
      );
      expect(bulkRes.status).toBe(201);

      const listRes = await handleTenantRequest(
        req("/api/school/staff/spellings?yearGroup=4", { method: "GET", cookie: adminCookie }),
        adapter,
        FAST
      );
      const listData = (await listRes.json()) as {
        schedules: Array<{ weekStartIso: string; title: string }>;
      };
      expect(listData.schedules.map((s) => s.weekStartIso)).toEqual(["2027-02-08", "2027-02-22"]);

      // Create year list AND class override for thisMonday -> pupil must see class override!
      await handleTenantRequest(
        req("/api/school/staff/spellings", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            scopeType: "year",
            yearGroup: 4,
            weekStartIso: thisMonday,
            title: "Shared Y4",
            items: [{ word: "shared" }],
          }),
        }),
        adapter,
        FAST
      );
      await handleTenantRequest(
        req("/api/school/staff/spellings", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            scopeType: "class",
            yearGroup: 4,
            classId,
            weekStartIso: thisMonday,
            title: "Class 4B Override",
            items: [{ word: "override" }],
          }),
        }),
        adapter,
        FAST
      );

      const pupilLogin = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: pupil.handle, pin: pupil.initialPin }),
        }),
        adapter,
        FAST
      );
      const pupilSpellings = await handleTenantRequest(
        req("/api/school/pupil/spellings", { method: "GET", cookie: cookieFrom(pupilLogin) }),
        adapter,
        FAST
      );
      const pupilData = (await pupilSpellings.json()) as {
        active: { title: string; scopeType: string } | null;
      };
      expect(pupilData.active?.title).toBe("Class 4B Override");
      expect(pupilData.active?.scopeType).toBe("class");

      // Rollover carries spelling schedules forward by +364 days (52 weeks)
      const rollRes = await handleTenantRequest(
        req("/api/school/staff/rollover", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({
            newAcademicYear: "2027-28",
            deleteLeaverData: true,
            classRenames: {},
            carrySpellingSchedules: true,
          }),
        }),
        adapter,
        FAST
      );
      const rollData = (await rollRes.json()) as { shiftedSpellings: number };
      expect(rollData.shiftedSpellings).toBeGreaterThanOrEqual(4);
    } finally {
      db.close();
    }
  });
});
