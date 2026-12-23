import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleSchoolsRequest } from "../../worker/schools/router";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import type { SqlAdapter } from "../../worker/schools/tenantSchema";
import type { SchoolRegistryDB, SchoolRegistryStatement } from "../../worker/schools/types";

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
  headers.set("X-School-Code", "556677");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("Farmyard Core MVP, Savings Jar & Public Isolation", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("blocks /farm and /farm/* on public splive-learn worker config and entrypoint", () => {
    const workerSrc = readFileSync("worker/index.ts", "utf8");
    const wranglerSrc = readFileSync("wrangler.jsonc", "utf8");
    expect(workerSrc).toContain('url.pathname === "/farm"');
    expect(workerSrc).toContain('url.pathname.startsWith("/farm/")');
    expect(wranglerSrc).toContain('"/farm"');
    expect(wranglerSrc).toContain('"/farm/*"');
  });

  it("forwards GET /api/school/logo cleanly through splive-schools router", async () => {
    const stmt: SchoolRegistryStatement = {
      bind: () => stmt,
      first: async <T>() =>
        ({
          code: "0000000",
          status: "pilot",
          auth_modes_json: '["local"]',
          max_pupils: 600,
          dpa_version: "2026-12-v1",
          dpa_accepted_at: Date.now(),
        }) as T,
      all: async <T>() => ({ results: [] as T[] }),
      run: async () => ({ success: true }),
    };
    const db = { prepare: () => stmt } as SchoolRegistryDB;
    const stubCalls: string[] = [];
    const res = await handleSchoolsRequest(
      new Request("https://learn-0000000.splive.uk/api/school/logo"),
      {
        ASSETS: { fetch: async () => new Response("asset") },
        SCHOOLS_REGISTRY: db,
        getTenantStub: () => ({
          fetch: async (input: RequestInfo | URL) => {
            stubCalls.push(String(input));
            return new Response(new Uint8Array([137, 80, 78, 71]), {
              status: 200,
              headers: {
                "Content-Type": "image/png",
                "Cache-Control": "private, max-age=300",
              },
            });
          },
        }),
      }
    );
    expect(stubCalls).toEqual(["https://tenant/api/school/logo"]);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("image/png");
    expect(res.headers.get("X-SPLive-School")).toBe("0000000");
  });

  it("enforces Quiet Mode, free corn growth loop, mini-burst >=2/3, harvest payout, Savings Jar, Co-op bonus & home Grown-Up Gate", async () => {
    // Start during school hours (Wed 2026-01-14 10:30 GMT)
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-14T10:30:00Z"));

    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "556677", authModes: ["local"] }),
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
            email: "admin@farm.sch.uk",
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
          body: JSON.stringify({ label: "4A", yearGroup: 4 }),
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
      const pupil = ((await pRes.json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }).created[0];

      const loginRes = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: pupil.handle, pin: pupil.initialPin }),
        }),
        adapter,
        FAST
      );
      const pupilCookie = cookieFrom(loginRes);

      // Quiet mode blocks farm actions in school hours before completing 1 round
      const blockedRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "till", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(blockedRes.status).toBe(403);

      // Grown-up extend is blocked during school hours
      const extendInSchool = await handleTenantRequest(
        req("/api/school/pupil/farm/grownup-extend", { method: "POST", cookie: pupilCookie }),
        adapter,
        FAST
      );
      expect(extendInSchool.status).toBe(403);

      // Complete 3 rounds (unlocks Quiet Mode + Co-op bonus eligibility + earns Free Water from gaps mode)
      for (let i = 1; i <= 3; i += 1) {
        await handleTenantRequest(
          req("/api/school/pupil/attempts", {
            method: "POST",
            cookie: pupilCookie,
            body: JSON.stringify({
              batches: [
                {
                  idempotencyKey: `farm-round-${i}`,
                  subject: "maths",
                  yearGroup: 4,
                  skillId: "maths.y4.fractions",
                  mode: i === 1 ? "gaps" : "practice",
                  correct: 10,
                  total: 10,
                },
              ],
            }),
          }),
          adapter,
          FAST
        );
      }

      // Till -> plant FREE corn (0 coins) -> water_free -> water_buy -> mini_burst(1/3 rejected, 2/3 ok) -> grow to 6 -> harvest
      const tillRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "till", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(tillRes.status).toBe(200);

      const plantRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "plant", tileIndex: 0, crop: "corn" }),
        }),
        adapter,
        FAST
      );
      expect(plantRes.status).toBe(200);

      // Stage 2 -> 3 with Free Water drop earned from gaps round
      const wfRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "water_free", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(wfRes.status).toBe(200);

      // Stage 3 -> 4 via water_buy (5 coins)
      const wbRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "water_buy", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(wbRes.status).toBe(200);

      // Mini-burst with 1/3 right is rejected
      const badBurst = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "mini_burst_advance", tileIndex: 0, correct: 1, total: 3 }),
        }),
        adapter,
        FAST
      );
      expect(badBurst.status).toBe(400);

      // Stage 4 -> 5 -> 6 via valid 2/3 mini-bursts
      expect(
        (
          await handleTenantRequest(
            req("/api/school/pupil/farm/action", {
              method: "POST",
              cookie: pupilCookie,
              body: JSON.stringify({ action: "mini_burst_advance", tileIndex: 0, correct: 2, total: 3 }),
            }),
            adapter,
            FAST
          )
        ).status
      ).toBe(200);
      expect(
        (
          await handleTenantRequest(
            req("/api/school/pupil/farm/action", {
              method: "POST",
              cookie: pupilCookie,
              body: JSON.stringify({ action: "mini_burst_advance", tileIndex: 0, correct: 3, total: 3 }),
            }),
            adapter,
            FAST
          )
        ).status
      ).toBe(200);

      // Harvest ripe corn -> +15 coins & increments class monthly harvest total
      const harvestRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ action: "harvest", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      const harvestJson = (await harvestRes.json()) as { coinsEarned: number };
      expect(harvestJson.coinsEarned).toBe(15);

      const focusRes = await handleTenantRequest(
        req(`/api/school/staff/focus?classId=${classId}`, { method: "GET", cookie: adminCookie }),
        adapter,
        FAST
      );
      const focusJson = (await focusRes.json()) as { monthHarvests: number };
      expect(focusJson.monthHarvests).toBe(1);

      // Deposit 20 coins into Savings Jar & claim weekly +10% Co-op bonus
      const depRes = await handleTenantRequest(
        req("/api/school/pupil/farm/savings", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ op: "deposit", amount: 20 }),
        }),
        adapter,
        FAST
      );
      expect(depRes.status).toBe(200);

      const coopRes = await handleTenantRequest(
        req("/api/school/pupil/farm/savings", {
          method: "POST",
          cookie: pupilCookie,
          body: JSON.stringify({ op: "claim_coop_bonus" }),
        }),
        adapter,
        FAST
      );
      const coopJson = (await coopRes.json()) as { bonusCoins: number };
      expect(coopJson.bonusCoins).toBe(5); // min +5 bonus

      // Move to evening at home (18:30 GMT), sign pupil back in (8h > 20m idle timeout), and hit 20-min farm cap
      vi.setSystemTime(new Date("2026-01-14T18:30:00Z"));
      const homeLogin = await handleTenantRequest(
        req("/api/school/pupil/login", {
          method: "POST",
          body: JSON.stringify({ handle: pupil.handle, pin: pupil.initialPin }),
        }),
        adapter,
        FAST
      );
      const homeCookie = cookieFrom(homeLogin);

      adapter.exec(
        "UPDATE pupil_wallet SET farm_minutes_today = 20, farm_day_iso = '2026-01-14' WHERE pupil_id = ?",
        pupil.id
      );

      const cappedAction = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: homeCookie,
          body: JSON.stringify({ action: "till", tileIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(cappedAction.status).toBe(403);

      const extendHome = await handleTenantRequest(
        req("/api/school/pupil/farm/grownup-extend", { method: "POST", cookie: homeCookie }),
        adapter,
        FAST
      );
      expect(extendHome.status).toBe(200);
      const extendJson = (await extendHome.json()) as { remainingMins: number };
      expect(extendJson.remainingMins).toBe(20);

      // Re-using Grown-Up Gate a second time on the same day is blocked
      const extendAgain = await handleTenantRequest(
        req("/api/school/pupil/farm/grownup-extend", { method: "POST", cookie: homeCookie }),
        adapter,
        FAST
      );
      expect(extendAgain.status).toBe(400);
    } finally {
      db.close();
    }
  });
});
