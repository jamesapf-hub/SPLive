import { afterEach, describe, expect, it, vi } from "vitest";
import { handleTenantRequest } from "../../worker/schools/tenantLogic";
import {
  buildSmartSessionPlan,
  upsertReviewOutcomes,
} from "../../worker/schools/tenantLearning";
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
      for (const t of tables) db.exec(`DROP TABLE IF EXISTS "${t.name}"`);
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
  headers.set("X-School-Code", "991122");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

async function setupSchoolAndPupil(adapter: SqlAdapter, yearGroup = 5) {
  const initRes = await handleTenantRequest(
    req("/internal/init", {
      method: "POST",
      body: JSON.stringify({ code: "991122", authModes: ["local"] }),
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
        email: "admin@smart.sch.uk",
        password: "StrongPassword123!",
        acceptDpa: true,
      }),
    }),
    adapter,
    FAST
  );
  const adminCookie = cookieFrom(setupRes);
  const clsId = (
    (await (
      await handleTenantRequest(
        req("/api/school/staff/classes", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ label: `${yearGroup}A`, yearGroup }),
        }),
        adapter,
        FAST
      )
    ).json()) as { class: { id: string } }
  ).class.id;
  const pupil = (
    (await (
      await handleTenantRequest(
        req(`/api/school/staff/classes/${clsId}/pupils/bulk`, {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ count: 1, pinType: "word" }),
        }),
        adapter,
        FAST
      )
    ).json()) as { created: Array<{ id: string; handle: string; initialPin: string }> }
  ).created[0];
  const pCookie = cookieFrom(
    await handleTenantRequest(
      req("/api/school/pupil/login", {
        method: "POST",
        body: JSON.stringify({ handle: pupil.handle, pin: pupil.initialPin }),
      }),
      adapter,
      FAST
    )
  );
  return { adminCookie, clsId, pupil, pCookie };
}

describe("SPLive Adaptive Learning Engine & Anti-Cheating Safeguards", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("enforces Leitner Home Mastery Ceiling (Box 3 max at home, Box 4-5 in school), mashing filter & slow-MTC cap", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const { pupil } = await setupSchoolAndPupil(adapter, 4);
      const t0 = Date.UTC(2026, 0, 14, 10, 0, 0);

      // Miss 7x8 -> enters Box 1
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: false, elapsedMs: 2500 }],
        "school",
        2500,
        t0
      );
      const readBox = () =>
        Number(
          adapter
            .exec<{ box: number }>("SELECT box FROM pupil_review_items WHERE pupil_id = ? AND item_key = 'mtc:7x8'", pupil.id)
            .toArray()[0]?.box ?? 0
        );
      expect(readBox()).toBe(1);

      // Fast suspect (<400ms) does NOT advance
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 250 }],
        "school",
        2500,
        t0 + 1000
      );
      expect(readBox()).toBe(1);

      // Whole-round mashing (avgMs < 500ms) does NOT advance
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 1800 }],
        "school",
        380,
        t0 + 2000
      );
      expect(readBox()).toBe(1);

      // 4 clean HOME answers advance Box 1 -> 2 -> 3, then cap at Box 3 (Home Mastery Ceiling!)
      for (let i = 1; i <= 4; i += 1) {
        upsertReviewOutcomes(
          adapter,
          pupil.id,
          [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 1800 }],
          "home",
          1800,
          t0 + i * 86_400_000
        );
      }
      expect(readBox()).toBe(3);

      // Clean SCHOOL answers confirm Box 3 -> 4 -> 5
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 1600 }],
        "school",
        1600,
        t0 + 5 * 86_400_000
      );
      expect(readBox()).toBe(4);
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:7x8", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 1500 }],
        "school",
        1500,
        t0 + 6 * 86_400_000
      );
      expect(readBox()).toBe(5);

      // Slow correct MTC (>4200ms) is capped at Box 2 (active review)
      upsertReviewOutcomes(
        adapter,
        pupil.id,
        [{ itemKey: "mtc:6x9", subject: "mtc", yearGroup: 4, correct: true, elapsedMs: 5100 }],
        "school",
        5100,
        t0 + 7 * 86_400_000
      );
      const box69 = Number(
        adapter
          .exec<{ box: number }>("SELECT box FROM pupil_review_items WHERE pupil_id = ? AND item_key = 'mtc:6x9'", pupil.id)
          .toArray()[0]?.box ?? 0
      );
      expect(box69).toBe(1);
    } finally {
      db.close();
    }
  });

  it("plans 70/30 smart session with Weekly Focus priority, due review, step-back scaffolding & freshness refresh", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const { adminCookie, clsId, pupil } = await setupSchoolAndPupil(adapter, 5);
      const now = Date.UTC(2026, 1, 10, 10, 0, 0);

      // Teacher pins Weekly Focus
      await handleTenantRequest(
        req("/api/school/staff/focus", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            classId: clsId,
            focusSkillId: "maths.y5.decimals",
            focusLabel: "Y5 Decimals",
          }),
        }),
        adapter,
        FAST
      );

      // Insert 1 due review item (mtc:7x8)
      adapter.exec(
        "INSERT INTO pupil_review_items (pupil_id, item_key, subject, year_group, box, due_at, wrong_count, streak, updated_at) VALUES (?, 'mtc:7x8', 'mtc', 5, 1, ?, 2, 0, ?)",
        pupil.id,
        now - 3600_000,
        now - 86_400_000
      );

      // Insert 1 weak skill (<45% -> triggers step-back to Year 4!)
      adapter.exec(
        "INSERT INTO pupil_skill_rollup (pupil_id, skill_id, subject, year_group, total_attempts, total_correct, recent_json, updated_at) VALUES (?, 'maths.y5.fractions', 'maths', 5, 10, 3, ?, ?)",
        pupil.id,
        JSON.stringify([{ c: 3, t: 10, at: now - 3600_000, m: "practice", ctx: "school" }]),
        now - 3600_000
      );

      // Insert 1 secure skill untouched for 25 days (-> freshness check!)
      const oldAt = now - 25 * 86_400_000;
      adapter.exec(
        "INSERT INTO pupil_skill_rollup (pupil_id, skill_id, subject, year_group, total_attempts, total_correct, recent_json, updated_at) VALUES (?, 'maths.y5.place_value', 'maths', 5, 10, 9, ?, ?)",
        pupil.id,
        JSON.stringify([{ c: 9, t: 10, at: oldAt, m: "practice", ctx: "school" }]),
        oldAt
      );

      const plan = buildSmartSessionPlan(adapter, { id: pupil.id, classId: clsId, yearGroup: 5 }, 10, now);
      expect(plan.slots.some((s) => s.reason === "focus" && s.skillId === "maths.y5.decimals")).toBe(true);
      expect(plan.slots.some((s) => s.reason === "review" && s.key === "mtc:7x8")).toBe(true);
      const stepBack = plan.slots.find((s) => s.skillId === "maths.y5.fractions");
      expect(stepBack?.reason).toBe("step_back");
      expect(stepBack?.stepBackYear).toBe(4);
      expect(plan.slots.some((s) => s.reason === "freshness" && s.skillId === "maths.y5.place_value")).toBe(true);
      expect(plan.recommendedMtcPairs).toEqual([{ a: 7, b: 8, status: "missed" }]);
    } finally {
      db.close();
    }
  });

  it("flags Home vs School divergence in teacher drilldown & prunes review items on Year 6 rollover", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const { adminCookie, pupil } = await setupSchoolAndPupil(adapter, 6);
      const now = Date.now();

      // 2 school rounds at 50% vs 2 home rounds at 100% (+50% divergence -> flagged!)
      for (let i = 0; i < 2; i += 1) {
        adapter.exec(
          "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, context, created_at) VALUES (?, ?, 'maths', 6, 'maths.y6.fractions', 'practice', 5, 10, 'school', ?)",
          `sch-${i}`,
          pupil.id,
          now - 1000 * (i + 1)
        );
        adapter.exec(
          "INSERT INTO attempt_batches (idempotency_key, pupil_id, subject, year_group, skill_id, mode, correct, total, context, created_at) VALUES (?, ?, 'maths', 6, 'maths.y6.fractions', 'practice', 10, 10, 'home', ?)",
          `hom-${i}`,
          pupil.id,
          now - 1000 * (i + 10)
        );
      }

      adapter.exec(
        "INSERT INTO pupil_review_items (pupil_id, item_key, subject, year_group, box, due_at, wrong_count, streak, updated_at) VALUES (?, 'mtc:7x8', 'mtc', 6, 1, ?, 1, 0, ?)",
        pupil.id,
        now - 1000,
        now - 2000
      );

      const drillRes = await handleTenantRequest(
        req(`/api/school/staff/pupil-drilldown?pupilId=${pupil.id}&days=30`, { cookie: adminCookie }),
        adapter,
        FAST
      );
      expect(drillRes.status).toBe(200);
      const drill = (await drillRes.json()) as {
        schoolPct: number;
        homePct: number;
        homeSchoolDivergence: boolean;
        dueReviewCount: number;
        dueReviewItems: Array<{ label: string }>;
      };
      expect(drill.schoolPct).toBe(50);
      expect(drill.homePct).toBe(100);
      expect(drill.homeSchoolDivergence).toBe(true);
      expect(drill.dueReviewCount).toBe(1);
      expect(drill.dueReviewItems[0].label).toBe("7 × 8");

      // Academic Rollover with deleteLeaverData deletes Y6 pupil_review_items
      const rollRes = await handleTenantRequest(
        req("/api/school/staff/rollover", {
          method: "POST",
          cookie: adminCookie,
          body: JSON.stringify({ newAcademicYear: "2027-28", deleteLeaverData: true }),
        }),
        adapter,
        FAST
      );
      expect(rollRes.status).toBe(200);
      const remaining = adapter
        .exec<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM pupil_review_items WHERE pupil_id = ?", pupil.id)
        .toArray()[0];
      expect(Number(remaining?.cnt ?? 0)).toBe(0);
    } finally {
      db.close();
    }
  });
});
