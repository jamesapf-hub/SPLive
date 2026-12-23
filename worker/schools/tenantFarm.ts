import {
  getLondonParts,
  inferTenantAttemptContext,
  readSchoolSettings,
} from "./tenantCalendar";
import {
  authenticatePupil,
  countPupilRoundsToday,
  loadPupilWallet,
} from "./tenantPupil";
import {
  clearPupilSessionCookie,
  noStoreJson,
  readJsonBody,
  type SqlAdapter,
} from "./tenantSchema";

export type CropId = "corn" | "strawberry" | "pumpkin";

export interface CropDef {
  id: CropId;
  label: string;
  seedCost: number;
  harvestCoins: number;
}

export interface GoalDef {
  id: string;
  tier: 1 | 2 | 3 | 4;
  label: string;
  cost: number;
  icon: string;
}

export interface FarmTile {
  index: number;
  /** 0 bare, 1 tilled, 2 planted, 3 sprout, 4 growing, 5 tall, 6 ripe harvest */
  stage: number;
  crop: CropId | null;
}

export const FARM_CROPS: readonly CropDef[] = [
  { id: "corn", label: "Corn", seedCost: 0, harvestCoins: 15 },
  { id: "strawberry", label: "Strawberries", seedCost: 10, harvestCoins: 32 },
  { id: "pumpkin", label: "Pumpkins", seedCost: 25, harvestCoins: 65 },
];

export const FARM_GOALS: readonly GoalDef[] = [
  { id: "fence", tier: 1, label: "Wooden Fence", cost: 15, icon: "🪵" },
  { id: "path", tier: 1, label: "Stone Path", cost: 20, icon: "🪨" },
  { id: "extra_plot", tier: 2, label: "3×3 Meadow Plot", cost: 40, icon: "🌱" },
  { id: "coop", tier: 2, label: "Chicken Coop", cost: 75, icon: "🐔" },
  { id: "sheep", tier: 3, label: "Sheep Paddock", cost: 150, icon: "🐑" },
  { id: "windmill", tier: 3, label: "Windmill", cost: 220, icon: "🌬️" },
  { id: "greenhouse", tier: 3, label: "Greenhouse", cost: 250, icon: "🏡" },
  { id: "tractor", tier: 4, label: "Red Tractor", cost: 400, icon: "🚜" },
  { id: "barn", tier: 4, label: "Big Red Barn", cost: 500, icon: "🏠" },
  { id: "orchard", tier: 4, label: "Apple Orchard", cost: 600, icon: "🍎" },
];

export const WATER_BUY_COST = 5;
export const EXPAND_PLOT_COST = 40;
export const GROWNUP_EXTENSION_MINS = 20;

const CROP_MAP = new Map(FARM_CROPS.map((c) => [c.id, c]));
const GOAL_MAP = new Map(FARM_GOALS.map((g) => [g.id, g]));

function defaultTiles(size: number): FarmTile[] {
  return Array.from({ length: size }, (_, index) => ({
    index,
    stage: 0,
    crop: null,
  }));
}

function loadPupilFarm(sql: SqlAdapter, pupilId: string, now = Date.now()) {
  const row = sql
    .exec<{ plot_size: number; tiles_json: string; unlocks_json: string }>(
      "SELECT plot_size, tiles_json, unlocks_json FROM pupil_farm WHERE pupil_id = ?",
      pupilId
    )
    .toArray()[0];

  if (!row) {
    const tiles = defaultTiles(4);
    sql.exec(
      "INSERT OR IGNORE INTO pupil_farm (pupil_id, plot_size, tiles_json, unlocks_json, updated_at) VALUES (?, 4, ?, '[]', ?)",
      pupilId,
      JSON.stringify(tiles),
      now
    );
    return { plotSize: 4, tiles, unlocks: [] as string[] };
  }

  const plotSize = Number(row.plot_size) === 9 ? 9 : 4;
  let tiles: FarmTile[] = defaultTiles(plotSize);
  let unlocks: string[] = [];
  try {
    const parsed = JSON.parse(row.tiles_json) as unknown;
    if (Array.isArray(parsed)) tiles = parsed as FarmTile[];
  } catch {
    tiles = defaultTiles(plotSize);
  }
  while (tiles.length < plotSize) {
    tiles.push({ index: tiles.length, stage: 0, crop: null });
  }
  try {
    const parsedU = JSON.parse(row.unlocks_json) as unknown;
    if (Array.isArray(parsedU)) {
      unlocks = parsedU.filter((x): x is string => typeof x === "string");
    }
  } catch {
    unlocks = [];
  }
  return { plotSize, tiles: tiles.slice(0, plotSize), unlocks };
}

function savePupilFarm(
  sql: SqlAdapter,
  pupilId: string,
  plotSize: number,
  tiles: FarmTile[],
  unlocks: string[],
  now = Date.now()
): void {
  sql.exec(
    `INSERT INTO pupil_farm (pupil_id, plot_size, tiles_json, unlocks_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(pupil_id) DO UPDATE SET
       plot_size = excluded.plot_size,
       tiles_json = excluded.tiles_json,
       unlocks_json = excluded.unlocks_json,
       updated_at = excluded.updated_at`,
    pupilId,
    plotSize,
    JSON.stringify(tiles),
    JSON.stringify(unlocks),
    now
  );
}

function ensureWalletRow(sql: SqlAdapter, pupilId: string, now = Date.now()): void {
  sql.exec(
    `INSERT OR IGNORE INTO pupil_wallet (pupil_id, pocket_coins, savings_coins, water_drops, lifetime_coins, lifetime_harvests, updated_at)
     VALUES (?, 0, 0, 0, 0, 0, ?)`,
    pupilId,
    now
  );
}

function countRoundsThisMondayWeek(sql: SqlAdapter, pupilId: string, mondayIso: string, now = Date.now()): number {
  const rows = sql
    .exec<{ created_at: number }>(
      "SELECT created_at FROM attempt_batches WHERE pupil_id = ? AND created_at >= ?",
      pupilId,
      now - 8 * 86_400_000
    )
    .toArray();
  let count = 0;
  for (const r of rows) {
    if (getLondonParts(Number(r.created_at)).mondayIso === mondayIso) count += 1;
  }
  return count;
}

function computeFarmAccessState(sql: SqlAdapter, pupilId: string, now = Date.now()) {
  const settings = readSchoolSettings(sql);
  const london = getLondonParts(now);
  const context = inferTenantAttemptContext(now, settings);
  const wallet = loadPupilWallet(sql, pupilId, now);
  const roundsToday = countPupilRoundsToday(sql, pupilId, now);
  const quietModeActive =
    settings.farm.quietModeEnabled &&
    context === "school" &&
    roundsToday < settings.farm.quietModeUnlockAfterRounds;

  const baseCap = settings.farm.farmDailyCapMins;
  const extendedToday = wallet.grownupExtendedIso === london.dateIso;
  const effectiveCapMins =
    baseCap > 0 ? baseCap + (extendedToday ? GROWNUP_EXTENSION_MINS : 0) : 0;
  const capReached = effectiveCapMins > 0 && wallet.farmMinutesToday >= effectiveCapMins;
  const remainingMins =
    effectiveCapMins > 0 ? Math.max(0, effectiveCapMins - wallet.farmMinutesToday) : null;
  const canUseGrownupExtend =
    capReached &&
    context === "home" &&
    settings.farm.allowGrownupExtension &&
    !extendedToday;

  const roundsThisWeek = countRoundsThisMondayWeek(sql, pupilId, london.mondayIso, now);
  const coopAlreadyClaimed = wallet.coopLastWeekIso === london.mondayIso;
  const coopEligible = !coopAlreadyClaimed && wallet.savingsCoins >= 10 && roundsThisWeek >= 3;

  return {
    settings,
    london,
    context,
    wallet,
    roundsToday,
    roundsThisWeek,
    quietModeActive,
    effectiveCapMins,
    remainingMins,
    capReached,
    extendedToday,
    canUseGrownupExtend,
    coopEligible,
    coopAlreadyClaimed,
  };
}

export async function handleFarmRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/school/pupil/farm")) {
    return null;
  }

  const auth = await authenticatePupil(request, sql);
  if (auth.status === "timed_out") {
    return noStoreJson(
      { error: "Session timed out. Please sign in again.", idleTimeout: true },
      401,
      { "Set-Cookie": clearPupilSessionCookie(isSecure) }
    );
  }
  if (auth.status === "missing") {
    return noStoreJson({ error: "Not signed in." }, 401);
  }

  const now = Date.now();

  if (url.pathname === "/api/school/pupil/farm" && request.method === "GET") {
    const farm = loadPupilFarm(sql, auth.pupil.id, now);
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    return noStoreJson({
      farm,
      wallet: state.wallet,
      policy: {
        context: state.context,
        quietModeActive: state.quietModeActive,
        quietModeUnlockAfterRounds: state.settings.farm.quietModeUnlockAfterRounds,
        roundsToday: state.roundsToday,
        dailyCapMins: state.settings.farm.farmDailyCapMins,
        effectiveCapMins: state.effectiveCapMins,
        remainingMins: state.remainingMins,
        extendedToday: state.extendedToday,
        allowGrownupExtension: state.settings.farm.allowGrownupExtension,
      },
      capReached: state.capReached,
      canUseGrownupExtend: state.canUseGrownupExtend,
      coopEligible: state.coopEligible,
      coopAlreadyClaimed: state.coopAlreadyClaimed,
      roundsThisWeek: state.roundsThisWeek,
      catalog: {
        crops: FARM_CROPS,
        goals: FARM_GOALS,
        waterBuyCost: WATER_BUY_COST,
        expandPlotCost: EXPAND_PLOT_COST,
      },
    });
  }

  if (url.pathname === "/api/school/pupil/farm/heartbeat" && request.method === "POST") {
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    if (state.quietModeActive) {
      return noStoreJson({
        quietModeActive: true,
        capReached: state.capReached,
        remainingMins: state.remainingMins,
        farmMinutesToday: state.wallet.farmMinutesToday,
      });
    }
    ensureWalletRow(sql, auth.pupil.id, now);
    const nextMinutes = state.capReached
      ? state.wallet.farmMinutesToday
      : state.wallet.farmMinutesToday + 1;
    sql.exec(
      "UPDATE pupil_wallet SET farm_minutes_today = ?, farm_day_iso = ?, updated_at = ? WHERE pupil_id = ?",
      nextMinutes,
      state.london.dateIso,
      now,
      auth.pupil.id
    );
    const after = computeFarmAccessState(sql, auth.pupil.id, now);
    return noStoreJson({
      farmMinutesToday: after.wallet.farmMinutesToday,
      remainingMins: after.remainingMins,
      capReached: after.capReached,
      canUseGrownupExtend: after.canUseGrownupExtend,
      effectiveCapMins: after.effectiveCapMins,
    });
  }

  if (url.pathname === "/api/school/pupil/farm/grownup-extend" && request.method === "POST") {
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    if (state.context !== "home") {
      return noStoreJson(
        { error: "Extra farm time can only be unlocked at home outside school hours." },
        403
      );
    }
    if (!state.settings.farm.allowGrownupExtension) {
      return noStoreJson(
        { error: "Your school has turned off extra home farm time." },
        403
      );
    }
    if (state.extendedToday) {
      return noStoreJson(
        { error: "Extra 20 minutes was already unlocked for today." },
        400
      );
    }
    ensureWalletRow(sql, auth.pupil.id, now);
    sql.exec(
      "UPDATE pupil_wallet SET grownup_extended_iso = ?, updated_at = ? WHERE pupil_id = ?",
      state.london.dateIso,
      now,
      auth.pupil.id
    );
    const after = computeFarmAccessState(sql, auth.pupil.id, now);
    return noStoreJson({
      ok: true,
      extendedToday: true,
      effectiveCapMins: after.effectiveCapMins,
      remainingMins: after.remainingMins,
      capReached: after.capReached,
    });
  }

  if (url.pathname === "/api/school/pupil/farm/savings" && request.method === "POST") {
    const body = await readJsonBody<{
      op?: unknown;
      amount?: unknown;
      goalId?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    ensureWalletRow(sql, auth.pupil.id, now);
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    const op = typeof body.op === "string" ? body.op : "";

    if (op === "deposit") {
      const amount = Math.round(Number(body.amount));
      if (!Number.isFinite(amount) || amount < 1 || amount > state.wallet.pocketCoins) {
        return noStoreJson({ error: "Not enough Pocket Coins to put in the jar." }, 400);
      }
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, savings_coins = savings_coins + ?, updated_at = ? WHERE pupil_id = ?",
        amount,
        amount,
        now,
        auth.pupil.id
      );
      return noStoreJson({ ok: true, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (op === "withdraw") {
      const amount = Math.round(Number(body.amount));
      if (!Number.isFinite(amount) || amount < 1 || amount > state.wallet.savingsCoins) {
        return noStoreJson({ error: "Not enough coins in your Savings Jar." }, 400);
      }
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins + ?, savings_coins = savings_coins - ?, updated_at = ? WHERE pupil_id = ?",
        amount,
        amount,
        now,
        auth.pupil.id
      );
      return noStoreJson({ ok: true, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (op === "pin_goal") {
      const goalId = typeof body.goalId === "string" && body.goalId ? body.goalId : null;
      if (goalId && !GOAL_MAP.has(goalId)) {
        return noStoreJson({ error: "Unknown saving goal." }, 400);
      }
      sql.exec(
        "UPDATE pupil_wallet SET pinned_goal_id = ?, updated_at = ? WHERE pupil_id = ?",
        goalId,
        now,
        auth.pupil.id
      );
      return noStoreJson({ ok: true, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (op === "claim_coop_bonus") {
      if (state.coopAlreadyClaimed) {
        return noStoreJson({ error: "You already claimed this week's Co-op Saving Bonus!" }, 400);
      }
      if (state.roundsThisWeek < 3) {
        return noStoreJson({ error: "Complete 3 practice rounds this week to unlock your +10% bonus." }, 400);
      }
      if (state.wallet.savingsCoins < 10) {
        return noStoreJson({ error: "Save at least 10 coins in your jar first." }, 400);
      }
      const bonus = Math.max(5, Math.round(state.wallet.savingsCoins * 0.1));
      sql.exec(
        "UPDATE pupil_wallet SET savings_coins = savings_coins + ?, lifetime_coins = lifetime_coins + ?, coop_last_week_iso = ?, updated_at = ? WHERE pupil_id = ?",
        bonus,
        bonus,
        state.london.mondayIso,
        now,
        auth.pupil.id
      );
      return noStoreJson({
        ok: true,
        bonusCoins: bonus,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    return noStoreJson({ error: "Unknown savings action." }, 400);
  }

  if (url.pathname === "/api/school/pupil/farm/action" && request.method === "POST") {
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    if (state.quietModeActive) {
      return noStoreJson(
        {
          error: `Classroom Quiet Mode: complete ${state.settings.farm.quietModeUnlockAfterRounds} practice round(s) first to open your farm.`,
          quietModeActive: true,
        },
        403
      );
    }
    if (state.capReached) {
      return noStoreJson(
        {
          error: "Your farm is resting until tomorrow — you can still practise and save Coins & Water!",
          capReached: true,
          canUseGrownupExtend: state.canUseGrownupExtend,
        },
        403
      );
    }

    const body = await readJsonBody<{
      action?: unknown;
      tileIndex?: unknown;
      crop?: unknown;
      goalId?: unknown;
      correct?: unknown;
      total?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    ensureWalletRow(sql, auth.pupil.id, now);
    const farm = loadPupilFarm(sql, auth.pupil.id, now);
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "expand_plot") {
      if (farm.plotSize >= 9) {
        return noStoreJson({ error: "Your meadow is already expanded to 3×3!" }, 400);
      }
      if (state.wallet.pocketCoins < EXPAND_PLOT_COST) {
        return noStoreJson({ error: `Need ${EXPAND_PLOT_COST} Pocket Coins to expand.` }, 400);
      }
      const nextTiles = [...farm.tiles];
      while (nextTiles.length < 9) {
        nextTiles.push({ index: nextTiles.length, stage: 0, crop: null });
      }
      const nextUnlocks = farm.unlocks.includes("extra_plot")
        ? farm.unlocks
        : [...farm.unlocks, "extra_plot"];
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, updated_at = ? WHERE pupil_id = ?",
        EXPAND_PLOT_COST,
        now,
        auth.pupil.id
      );
      savePupilFarm(sql, auth.pupil.id, 9, nextTiles, nextUnlocks, now);
      return noStoreJson({
        ok: true,
        farm: { plotSize: 9, tiles: nextTiles, unlocks: nextUnlocks },
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    if (action === "buy_goal") {
      const goalId = typeof body.goalId === "string" ? body.goalId : "";
      const goal = GOAL_MAP.get(goalId);
      if (!goal) return noStoreJson({ error: "Unknown goal item." }, 400);
      if (farm.unlocks.includes(goalId)) {
        return noStoreJson({ error: "Already unlocked!" }, 400);
      }
      const totalAvailable = state.wallet.pocketCoins + state.wallet.savingsCoins;
      if (totalAvailable < goal.cost) {
        return noStoreJson({ error: `Save ${goal.cost} coins to unlock ${goal.label}.` }, 400);
      }
      // Spend from Savings Jar first if goal is pinned, otherwise Pocket Coins first.
      let takeSavings = 0;
      let takePocket = 0;
      if (state.wallet.pinnedGoalId === goalId) {
        takeSavings = Math.min(state.wallet.savingsCoins, goal.cost);
        takePocket = goal.cost - takeSavings;
      } else {
        takePocket = Math.min(state.wallet.pocketCoins, goal.cost);
        takeSavings = goal.cost - takePocket;
      }
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, savings_coins = savings_coins - ?, pinned_goal_id = CASE WHEN pinned_goal_id = ? THEN NULL ELSE pinned_goal_id END, updated_at = ? WHERE pupil_id = ?",
        takePocket,
        takeSavings,
        goalId,
        now,
        auth.pupil.id
      );
      const nextUnlocks = [...farm.unlocks, goalId];
      let nextPlotSize = farm.plotSize;
      const nextTiles = [...farm.tiles];
      if (goalId === "extra_plot" && nextPlotSize < 9) {
        nextPlotSize = 9;
        while (nextTiles.length < 9) {
          nextTiles.push({ index: nextTiles.length, stage: 0, crop: null });
        }
      }
      savePupilFarm(sql, auth.pupil.id, nextPlotSize, nextTiles, nextUnlocks, now);
      return noStoreJson({
        ok: true,
        farm: { plotSize: nextPlotSize, tiles: nextTiles, unlocks: nextUnlocks },
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    const tileIndex = Number(body.tileIndex);
    if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= farm.plotSize) {
      return noStoreJson({ error: "Invalid tile index." }, 400);
    }
    const tile = { ...farm.tiles[tileIndex] };

    if (action === "till") {
      if (tile.stage !== 0) return noStoreJson({ error: "Tile is already tilled." }, 400);
      tile.stage = 1;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({ ok: true, farm, wallet: state.wallet });
    }

    if (action === "plant") {
      if (tile.stage !== 1) return noStoreJson({ error: "Till the soil before planting." }, 400);
      const cropId: CropId =
        body.crop === "strawberry" || body.crop === "pumpkin" ? body.crop : "corn";
      const crop = CROP_MAP.get(cropId)!;
      if (state.wallet.pocketCoins < crop.seedCost) {
        return noStoreJson({ error: `Need ${crop.seedCost} Pocket Coins for ${crop.label} seeds.` }, 400);
      }
      if (crop.seedCost > 0) {
        sql.exec(
          "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, updated_at = ? WHERE pupil_id = ?",
          crop.seedCost,
          now,
          auth.pupil.id
        );
      }
      tile.stage = 2;
      tile.crop = crop.id;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({ ok: true, farm, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (action === "water_free") {
      if (tile.stage < 2 || tile.stage >= 6) {
        return noStoreJson({ error: "Plant a crop before watering." }, 400);
      }
      if (state.wallet.waterDrops < 1) {
        return noStoreJson({ error: "No free Water Drops — earn some in My Next Steps or buy water!" }, 400);
      }
      sql.exec(
        "UPDATE pupil_wallet SET water_drops = water_drops - 1, updated_at = ? WHERE pupil_id = ?",
        now,
        auth.pupil.id
      );
      tile.stage += 1;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({ ok: true, farm, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (action === "water_buy") {
      if (tile.stage < 2 || tile.stage >= 6) {
        return noStoreJson({ error: "Plant a crop before watering." }, 400);
      }
      if (state.wallet.pocketCoins < WATER_BUY_COST) {
        return noStoreJson({ error: `Need ${WATER_BUY_COST} Pocket Coins to buy water.` }, 400);
      }
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, updated_at = ? WHERE pupil_id = ?",
        WATER_BUY_COST,
        now,
        auth.pupil.id
      );
      tile.stage += 1;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({ ok: true, farm, wallet: loadPupilWallet(sql, auth.pupil.id, now) });
    }

    if (action === "mini_burst_advance") {
      if (tile.stage < 2 || tile.stage >= 6) {
        return noStoreJson({ error: "Plant a crop first to grow it with a mini-burst." }, 400);
      }
      const correct = Number(body.correct);
      const total = Number(body.total);
      if (!Number.isInteger(total) || total < 3 || !Number.isInteger(correct) || correct < 2 || correct > total) {
        return noStoreJson({ error: "Get at least 2 out of 3 right to grow this crop." }, 400);
      }
      tile.stage += 1;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({ ok: true, farm, wallet: state.wallet });
    }

    if (action === "harvest") {
      if (tile.stage !== 6 || !tile.crop) {
        return noStoreJson({ error: "This crop isn't ripe yet!" }, 400);
      }
      const crop = CROP_MAP.get(tile.crop) ?? FARM_CROPS[0];
      tile.stage = 0;
      tile.crop = null;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);

      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins + ?, lifetime_coins = lifetime_coins + ?, lifetime_harvests = lifetime_harvests + 1, updated_at = ? WHERE pupil_id = ?",
        crop.harvestCoins,
        crop.harvestCoins,
        now,
        auth.pupil.id
      );
      sql.exec(
        "INSERT INTO pupil_reward_events (idempotency_key, pupil_id, class_id, month_key, coins, water_drops, harvest_count, boosted, reason, created_at) VALUES (?, ?, ?, ?, ?, 0, 1, 0, 'harvest', ?)",
        `harvest-${crypto.randomUUID()}`,
        auth.pupil.id,
        auth.pupil.classId,
        state.london.monthKey,
        crop.harvestCoins,
        now
      );
      return noStoreJson({
        ok: true,
        harvestedCrop: crop.label,
        coinsEarned: crop.harvestCoins,
        farm,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    return noStoreJson({ error: "Unknown farm action." }, 400);
  }

  return noStoreJson({ error: "Not found" }, 404);
}
