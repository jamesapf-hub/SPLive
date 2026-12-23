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
  headers.set("X-School-Code", "778899");
  headers.set("X-School-Max-Pupils", "600");
  return new Request(`https://tenant${path}`, { ...init, headers });
}

describe("Batch B: Rewards (#6, #7, #19) & Expandable Farmyard Zones (#25)", () => {
  it("tracks weekly practice bar, auto-unlocks monthly sticker at 5 rounds, enforces cosmetic lockouts, and runs zone actions", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "778899", authModes: ["local"] }),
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
            email: "admin@zones.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookieFrom(setupRes);

      // Disable quiet mode so test can run farm actions at any clock hour
      await handleTenantRequest(
        req("/api/school/staff/settings", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            schoolStartMins: 495,
            schoolEndMins: 945,
            farm: {
              quietModeEnabled: false,
              quietModeUnlockAfterRounds: 0,
              farmDailyCapMins: 0,
              allowGrownupExtension: true,
            },
          }),
        }),
        adapter,
        FAST
      );

      const clsId = (
        (
          await (
            await handleTenantRequest(
              req("/api/school/staff/classes", {
                method: "POST",
                cookie: adminCookie,
                body: JSON.stringify({ label: "5A", yearGroup: 5 }),
              }),
              adapter,
              FAST
            )
          ).json()
        ) as { class: { id: string } }
      ).class.id;

      const pupil = (
        (
          await (
            await handleTenantRequest(
              req(`/api/school/staff/classes/${clsId}/pupils/bulk`, {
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

      // Locked high-tier cosmetic is rejected with 403
      const lockedEquip = await handleTenantRequest(
        req("/api/school/pupil/prefs", {
          method: "PUT",
          cookie: pCookie,
          body: JSON.stringify({ equippedCelebration: "dinosaurs" }),
        }),
        adapter,
        FAST
      );
      expect(lockedEquip.status).toBe(403);

      // Complete 5 rounds (earns >= 50 lifetime coins -> unlocks Shooting Stars & current month sticker)
      for (let i = 1; i <= 5; i += 1) {
        await handleTenantRequest(
          req("/api/school/pupil/attempts", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({
              batches: [
                {
                  idempotencyKey: `batch-b-${i}`,
                  subject: "maths",
                  yearGroup: 5,
                  skillId: "maths.y5.fractions",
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
      }

      const rewardsData = (await (
        await handleTenantRequest(req("/api/school/pupil/rewards", { cookie: pCookie }), adapter, FAST)
      ).json()) as {
        weeklyBar: { filled: number; target: number };
        stickers: Array<{ id: string; unlocked: boolean; isCurrentMonth: boolean }>;
        milestones: Array<{ id: string; unlocked: boolean }>;
      };
      expect(rewardsData.weeklyBar.filled).toBe(5);
      expect(rewardsData.stickers.find((s) => s.isCurrentMonth)?.unlocked).toBe(true);
      expect(rewardsData.milestones.find((m) => m.id === "tier_1")?.unlocked).toBe(true);

      // Equip unlocked Shooting Stars celebration
      const eqRes = await handleTenantRequest(
        req("/api/school/pupil/prefs", {
          method: "PUT",
          cookie: pCookie,
          body: JSON.stringify({ equippedCelebration: "shooting_stars" }),
        }),
        adapter,
        FAST
      );
      expect(eqRes.status).toBe(200);

      // Private /progress returns ONLY pupil's own skills (no peer/class average fields)
      const progRes = await handleTenantRequest(
        req("/api/school/pupil/progress", { cookie: pCookie }),
        adapter,
        FAST
      );
      const progData = (await progRes.json()) as Record<string, unknown>;
      expect(progData.secureCount).toBe(1);
      expect("classPct" in progData).toBe(false);
      expect("rank" in progData).toBe(false);

      // Locked zone action returns 400
      const lockedZone = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "mill_grain" }),
        }),
        adapter,
        FAST
      );
      expect(lockedZone.status).toBe(400);

      // Seed unlocked zones & barn stock and test feed_paddock, mill_grain, tractor_row, greenhouse_grow
      adapter.exec(
        "INSERT OR REPLACE INTO pupil_farm (pupil_id, plot_size, tiles_json, unlocks_json, updated_at) VALUES (?, 4, ?, ?, ?)",
        pupil.id,
        JSON.stringify([
          { index: 0, stage: 0, crop: null },
          { index: 1, stage: 6, crop: "corn" },
          { index: 2, stage: 0, crop: null },
          { index: 3, stage: 0, crop: null },
        ]),
        JSON.stringify(["coop", "windmill", "tractor", "greenhouse"]),
        Date.now()
      );
      adapter.exec(
        "INSERT OR REPLACE INTO pupil_farm_zones (pupil_id, barn_crops_json, greenhouse_tile_json, updated_at) VALUES (?, ?, ?, ?)",
        pupil.id,
        JSON.stringify({ corn: 2, strawberry: 0, pumpkin: 0 }),
        JSON.stringify({ stage: 6 }),
        Date.now()
      );

      // Feed Animal Paddock (consumes 1 corn, +12 coins)
      const feedRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "feed_paddock" }),
        }),
        adapter,
        FAST
      );
      expect(feedRes.status).toBe(200);
      expect((await feedRes.json()) as { coinsEarned: number }).toMatchObject({ coinsEarned: 12 });

      // Mill Corn (consumes 1 corn, +25 coins)
      const millRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "mill_grain" }),
        }),
        adapter,
        FAST
      );
      expect(millRes.status).toBe(200);
      expect((await millRes.json()) as { coinsEarned: number }).toMatchObject({ coinsEarned: 25 });

      // Tractor row 0 tills tile 0 AND harvests ripe corn on tile 1
      const trRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "tractor_row", rowIndex: 0 }),
        }),
        adapter,
        FAST
      );
      expect(trRes.status).toBe(200);
      expect((await trRes.json()) as { harvestedCount: number; coinsEarned: number }).toMatchObject({
        harvestedCount: 1,
        coinsEarned: 15,
      });

      // Greenhouse harvest yields +45 coins
      const ghRes = await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "greenhouse_grow" }),
        }),
        adapter,
        FAST
      );
      expect(ghRes.status).toBe(200);
      expect((await ghRes.json()) as { coinsEarned: number }).toMatchObject({ coinsEarned: 45 });
    } finally {
      db.close();
    }
  });

  it("supports expandable 4×3 → 5×4 → 6×4 placeable grid, free carrots, movable buildings, and 3-tier farmhouse upgrades", async () => {
    const { adapter, db } = await createSqliteAdapter();
    try {
      const initRes = await handleTenantRequest(
        req("/internal/init", {
          method: "POST",
          body: JSON.stringify({ code: "778899", authModes: ["local"] }),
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
            email: "admin@grid.sch.uk",
            password: "StrongPassword123!",
            acceptDpa: true,
          }),
        }),
        adapter,
        FAST
      );
      const adminCookie = cookieFrom(setupRes);
      await handleTenantRequest(
        req("/api/school/staff/settings", {
          method: "PUT",
          cookie: adminCookie,
          body: JSON.stringify({
            schoolStartMins: 495,
            schoolEndMins: 945,
            farm: {
              quietModeEnabled: false,
              quietModeUnlockAfterRounds: 0,
              farmDailyCapMins: 0,
              allowGrownupExtension: true,
            },
          }),
        }),
        adapter,
        FAST
      );

      const clsId = (
        (await (
          await handleTenantRequest(
            req("/api/school/staff/classes", {
              method: "POST",
              cookie: adminCookie,
              body: JSON.stringify({ label: "6A", yearGroup: 6 }),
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

      // Starter farm is 4x3 (2x1 Farmhouse corner + 10 playable tiles: 4 crop + 6 grass, houseLevel 1)
      const initial = (await (
        await handleTenantRequest(req("/api/school/pupil/farm", { cookie: pCookie }), adapter, FAST)
      ).json()) as { farm: { plotSize: number; cols: number; rows: number; houseLevel: number; tiles: Array<{ kind: string }> } };
      expect(initial.farm.plotSize).toBe(10);
      expect(initial.farm.cols).toBe(4);
      expect(initial.farm.rows).toBe(3);
      expect(initial.farm.houseLevel).toBe(1);
      expect(initial.farm.tiles.filter((t) => t.kind === "crop").length).toBe(4);
      expect(initial.farm.tiles.filter((t) => t.kind === "grass").length).toBe(6);

      // Give pupil coins & water drops to test full upgrade + carrot + placement loop
      adapter.exec(
        `INSERT INTO pupil_wallet (pupil_id, pocket_coins, savings_coins, water_drops, lifetime_coins, lifetime_harvests, updated_at)
         VALUES (?, 900, 0, 10, 900, 0, ?)
         ON CONFLICT(pupil_id) DO UPDATE SET pocket_coins = 900, water_drops = 10`,
        pupil.id,
        Date.now()
      );

      // Dig grass tile 5 -> free crop plot -> till -> plant FREE carrot -> water x4 -> harvest into barnCrops.carrot
      await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "dig_plot", tileIndex: 5 }),
        }),
        adapter,
        FAST
      );
      await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "till", tileIndex: 5 }),
        }),
        adapter,
        FAST
      );
      await handleTenantRequest(
        req("/api/school/pupil/farm/action", {
          method: "POST",
          cookie: pCookie,
          body: JSON.stringify({ action: "plant", tileIndex: 5, crop: "carrot" }),
        }),
        adapter,
        FAST
      );
      for (let i = 0; i < 4; i += 1) {
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "water_free", tileIndex: 5 }),
          }),
          adapter,
          FAST
        );
      }
      const carrotHarvest = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "harvest", tileIndex: 5 }),
          }),
          adapter,
          FAST
        )
      ).json()) as { harvestedCrop: string; zones: { barnCrops: { carrot: number } } };
      expect(carrotHarvest.harvestedCrop).toBe("Carrots");
      expect(carrotHarvest.zones.barnCrops.carrot).toBe(1);

      // Buy Chicken Coop -> auto-placed on first grass tile (index 4)
      const buyCoop = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "buy_goal", goalId: "coop" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { tiles: Array<{ kind: string }>; unplacedItems: string[] } };
      expect(buyCoop.farm.tiles[4].kind).toBe("coop");
      expect(buyCoop.farm.unplacedItems).not.toContain("coop");

      // Move coop from tile 4 -> tile 9
      const moved = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "move_tile", fromIndex: 4, toIndex: 9 }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { tiles: Array<{ kind: string }> } };
      expect(moved.farm.tiles[4].kind).toBe("grass");
      expect(moved.farm.tiles[9].kind).toBe("coop");

      // Pack away coop -> returns to unplacedItems without losing unlock
      const packed = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "clear_tile", tileIndex: 9 }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { tiles: Array<{ kind: string }>; unplacedItems: string[]; unlocks: string[] } };
      expect(packed.farm.tiles[9].kind).toBe("grass");
      expect(packed.farm.unlocks).toContain("coop");
      expect(packed.farm.unplacedItems).toContain("coop");

      // Re-place coop at tile 8
      const placed = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "place_item", tileIndex: 8, item: "coop" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { tiles: Array<{ kind: string }> } };
      expect(placed.farm.tiles[8].kind).toBe("coop");

      // Expand 4x3 (10) -> 5x4 (18) -> 6x4 (22)
      const exp1 = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "expand_plot" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { plotSize: number; cols: number; rows: number } };
      expect(exp1.farm).toMatchObject({ plotSize: 18, cols: 5, rows: 4 });

      const exp2 = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "expand_plot" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { plotSize: number; cols: number; rows: number } };
      expect(exp2.farm).toMatchObject({ plotSize: 22, cols: 6, rows: 4 });

      // Upgrade Farmhouse Lv1 -> Lv2 -> Lv3
      const h2 = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "buy_goal", goalId: "house_2" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { houseLevel: number } };
      expect(h2.farm.houseLevel).toBe(2);

      const h3 = (await (
        await handleTenantRequest(
          req("/api/school/pupil/farm/action", {
            method: "POST",
            cookie: pCookie,
            body: JSON.stringify({ action: "buy_goal", goalId: "house_3" }),
          }),
          adapter,
          FAST
        )
      ).json()) as { farm: { houseLevel: number } };
      expect(h3.farm.houseLevel).toBe(3);
    } finally {
      db.close();
    }
  });
});
