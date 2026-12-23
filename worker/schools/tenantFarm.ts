import {
  ALL_PLACEABLES,
  CROP_MAP,
  type CropId,
  defaultTiles,
  EXPAND_5X4_COST,
  EXPAND_6X4_COST,
  FARM_CROPS,
  FARM_GOALS,
  type FarmTile,
  formatFarmState,
  GOAL_MAP,
  gridDims,
  GROWNUP_EXTENSION_MINS,
  isPlaceableItem,
  isSinglePlaceable,
  normalizePlotSize,
  normalizeTiles,
  rowRangeForGrid,
  WATER_BUY_COST,
} from "./farmCatalog";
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

export { FARM_CROPS, FARM_GOALS, WATER_BUY_COST, type CropId, type FarmTile } from "./farmCatalog";

interface FarmZonesState {
  barnCrops: Record<CropId, number>;
  greenhouseStage: number; // 0..6 seasonal bonus crop
  paddockFedAt: number | null;
  windmillLastAt: number | null;
}

function emptyBarnCrops(): Record<CropId, number> {
  return { corn: 0, carrot: 0, strawberry: 0, pumpkin: 0 };
}

function loadFarmZones(sql: SqlAdapter, pupilId: string): FarmZonesState {
  const row = sql
    .exec<{
      barn_crops_json: string;
      paddock_fed_at: number | null;
      windmill_last_at: number | null;
      greenhouse_tile_json: string | null;
    }>("SELECT * FROM pupil_farm_zones WHERE pupil_id = ?", pupilId)
    .toArray()[0];
  let barnCrops = emptyBarnCrops();
  if (row?.barn_crops_json) {
    try {
      const p = JSON.parse(row.barn_crops_json) as Partial<Record<CropId, number>>;
      barnCrops = {
        corn: Math.max(0, Number(p.corn ?? 0)),
        carrot: Math.max(0, Number(p.carrot ?? 0)),
        strawberry: Math.max(0, Number(p.strawberry ?? 0)),
        pumpkin: Math.max(0, Number(p.pumpkin ?? 0)),
      };
    } catch {
      barnCrops = emptyBarnCrops();
    }
  }
  let greenhouseStage = 0;
  if (row?.greenhouse_tile_json) {
    try {
      const gt = JSON.parse(row.greenhouse_tile_json) as { stage?: number };
      greenhouseStage = Math.min(6, Math.max(0, Number(gt.stage ?? 0)));
    } catch {
      greenhouseStage = 0;
    }
  }
  return {
    barnCrops,
    greenhouseStage,
    paddockFedAt: row?.paddock_fed_at ? Number(row.paddock_fed_at) : null,
    windmillLastAt: row?.windmill_last_at ? Number(row.windmill_last_at) : null,
  };
}

function saveFarmZones(sql: SqlAdapter, pupilId: string, zones: FarmZonesState, now = Date.now()): void {
  sql.exec(
    `INSERT INTO pupil_farm_zones (pupil_id, barn_crops_json, paddock_fed_at, windmill_last_at, greenhouse_tile_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(pupil_id) DO UPDATE SET
       barn_crops_json = excluded.barn_crops_json,
       paddock_fed_at = excluded.paddock_fed_at,
       windmill_last_at = excluded.windmill_last_at,
       greenhouse_tile_json = excluded.greenhouse_tile_json,
       updated_at = excluded.updated_at`,
    pupilId,
    JSON.stringify(zones.barnCrops),
    zones.paddockFedAt,
    zones.windmillLastAt,
    JSON.stringify({ stage: zones.greenhouseStage }),
    now
  );
}

function loadPupilFarm(sql: SqlAdapter, pupilId: string, now = Date.now()) {
  const row = sql
    .exec<{ plot_size: number; tiles_json: string; unlocks_json: string }>(
      "SELECT plot_size, tiles_json, unlocks_json FROM pupil_farm WHERE pupil_id = ?",
      pupilId
    )
    .toArray()[0];

  if (!row) {
    const tiles = defaultTiles(10);
    sql.exec(
      "INSERT OR IGNORE INTO pupil_farm (pupil_id, plot_size, tiles_json, unlocks_json, updated_at) VALUES (?, 10, ?, '[]', ?)",
      pupilId,
      JSON.stringify(tiles),
      now
    );
    return { plotSize: 10 as 10 | 18 | 22, tiles, unlocks: [] as string[] };
  }

  const plotSize = normalizePlotSize(Number(row.plot_size));
  let parsedTiles: unknown = [];
  try {
    parsedTiles = JSON.parse(row.tiles_json) as unknown;
  } catch {
    parsedTiles = [];
  }
  const tiles = normalizeTiles(parsedTiles, plotSize);

  let unlocks: string[] = [];
  try {
    const parsedU = JSON.parse(row.unlocks_json) as unknown;
    if (Array.isArray(parsedU)) {
      unlocks = parsedU.filter((x): x is string => typeof x === "string");
    }
  } catch {
    unlocks = [];
  }
  return { plotSize, tiles, unlocks };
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

function parseCropId(raw: unknown): CropId {
  if (raw === "carrot" || raw === "strawberry" || raw === "pumpkin") return raw;
  return "corn";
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
    const zones = loadFarmZones(sql, auth.pupil.id);
    const state = computeFarmAccessState(sql, auth.pupil.id, now);
    const expandPlotCost =
      farm.plotSize < 18 ? EXPAND_5X4_COST : farm.plotSize < 22 ? EXPAND_6X4_COST : 0;
    const nextExpandSize = farm.plotSize < 18 ? 18 : farm.plotSize < 22 ? 22 : null;

    return noStoreJson({
      farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
      zones,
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
        placeables: ALL_PLACEABLES,
        waterBuyCost: WATER_BUY_COST,
        expandPlotCost,
        nextExpandSize,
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
    const body = await readJsonBody<{ op?: unknown; amount?: unknown; goalId?: unknown }>(request);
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
      fromIndex?: unknown;
      toIndex?: unknown;
      item?: unknown;
      crop?: unknown;
      goalId?: unknown;
      rowIndex?: unknown;
      correct?: unknown;
      total?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    ensureWalletRow(sql, auth.pupil.id, now);
    const farm = loadPupilFarm(sql, auth.pupil.id, now);
    const action = typeof body.action === "string" ? body.action : "";

    if (action === "expand_plot") {
      if (farm.plotSize >= 22) {
        return noStoreJson({ error: "Your meadow is already expanded to 6×4!" }, 400);
      }
      const nextSize: 18 | 22 = farm.plotSize < 18 ? 18 : 22;
      const cost = nextSize === 18 ? EXPAND_5X4_COST : EXPAND_6X4_COST;
      const unlockId = nextSize === 18 ? "extra_plot" : "full_meadow";
      if (state.wallet.pocketCoins < cost) {
        return noStoreJson({ error: `Need ${cost} Pocket Coins to expand.` }, 400);
      }
      const nextTiles = [...farm.tiles];
      while (nextTiles.length < nextSize) {
        nextTiles.push({ index: nextTiles.length, kind: "grass", stage: 0, crop: null });
      }
      const nextUnlocks = farm.unlocks.includes(unlockId)
        ? farm.unlocks
        : [...farm.unlocks, unlockId];
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, updated_at = ? WHERE pupil_id = ?",
        cost,
        now,
        auth.pupil.id
      );
      savePupilFarm(sql, auth.pupil.id, nextSize, nextTiles, nextUnlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(nextSize, nextTiles, nextUnlocks),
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
      let nextPlotSize: 10 | 18 | 22 = farm.plotSize;
      const nextTiles = [...farm.tiles];
      if (goalId === "extra_plot" && nextPlotSize < 18) {
        nextPlotSize = 18;
        while (nextTiles.length < 18) {
          nextTiles.push({ index: nextTiles.length, kind: "grass", stage: 0, crop: null });
        }
      } else if (goalId === "full_meadow" && nextPlotSize < 22) {
        nextPlotSize = 22;
        while (nextTiles.length < 22) {
          nextTiles.push({ index: nextTiles.length, kind: "grass", stage: 0, crop: null });
        }
      } else if (isPlaceableItem(goalId) && isSinglePlaceable(goalId)) {
        const alreadyPlaced = nextTiles.some((t) => t.kind === goalId);
        if (!alreadyPlaced) {
          const emptyIdx = nextTiles.findIndex((t) => t.kind === "grass");
          if (emptyIdx >= 0) {
            nextTiles[emptyIdx] = { index: emptyIdx, kind: goalId, stage: 0, crop: null };
          }
        }
      }
      savePupilFarm(sql, auth.pupil.id, nextPlotSize, nextTiles, nextUnlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(nextPlotSize, nextTiles, nextUnlocks),
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    // --- Expandable Farmyard Zone Actions (#25) ---
    if (action === "feed_paddock") {
      const hasPaddock =
        farm.unlocks.includes("coop") || farm.unlocks.includes("sheep") || farm.unlocks.includes("cows");
      if (!hasPaddock) {
        return noStoreJson({ error: "Unlock the Chicken Coop, Sheep Paddock, or Dairy Pasture first!" }, 400);
      }
      const zones = loadFarmZones(sql, auth.pupil.id);
      const cropToUse: CropId | null =
        zones.barnCrops.corn > 0
          ? "corn"
          : zones.barnCrops.carrot > 0
            ? "carrot"
            : zones.barnCrops.strawberry > 0
              ? "strawberry"
              : zones.barnCrops.pumpkin > 0
                ? "pumpkin"
                : null;
      if (!cropToUse) {
        return noStoreJson({ error: "Harvest a crop first to feed your animals!" }, 400);
      }
      zones.barnCrops[cropToUse] -= 1;
      zones.paddockFedAt = now;
      saveFarmZones(sql, auth.pupil.id, zones, now);
      const bonus = farm.unlocks.includes("cows") ? 30 : farm.unlocks.includes("sheep") ? 22 : 12;
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins + ?, lifetime_coins = lifetime_coins + ?, updated_at = ? WHERE pupil_id = ?",
        bonus,
        bonus,
        now,
        auth.pupil.id
      );
      return noStoreJson({
        ok: true,
        coinsEarned: bonus,
        message: `Animals fed with ${cropToUse}! +${bonus} 🪙`,
        zones,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    if (action === "mill_grain") {
      if (!farm.unlocks.includes("windmill")) {
        return noStoreJson({ error: "Unlock the Windmill first!" }, 400);
      }
      const zones = loadFarmZones(sql, auth.pupil.id);
      if (zones.barnCrops.corn < 1) {
        return noStoreJson({ error: "Harvest corn first to mill artisan flour!" }, 400);
      }
      zones.barnCrops.corn -= 1;
      zones.windmillLastAt = now;
      saveFarmZones(sql, auth.pupil.id, zones, now);
      const bonus = 25;
      sql.exec(
        "UPDATE pupil_wallet SET pocket_coins = pocket_coins + ?, lifetime_coins = lifetime_coins + ?, updated_at = ? WHERE pupil_id = ?",
        bonus,
        bonus,
        now,
        auth.pupil.id
      );
      return noStoreJson({
        ok: true,
        coinsEarned: bonus,
        message: `Milled golden corn into flour! +${bonus} 🪙`,
        zones,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    if (action === "tractor_row") {
      if (!farm.unlocks.includes("tractor")) {
        return noStoreJson({ error: "Unlock the Red Tractor first!" }, 400);
      }
      const dims = gridDims(farm.plotSize);
      const rowIdx = Number(body.rowIndex ?? 0);
      if (!Number.isInteger(rowIdx) || rowIdx < 0 || rowIdx >= dims.rows) {
        return noStoreJson({ error: "Invalid row index." }, 400);
      }
      const range = rowRangeForGrid(farm.plotSize, rowIdx);
      const zones = loadFarmZones(sql, auth.pupil.id);
      let waterDrops = state.wallet.waterDrops;
      let pocketCoins = state.wallet.pocketCoins;
      let harvested = 0;
      let coinsDelta = 0;

      for (let offset = 0; offset < range.count; offset += 1) {
        const idx = range.start + offset;
        const t = { ...farm.tiles[idx] };
        if (t.kind !== "crop") continue;
        if (t.stage === 0) {
          t.stage = 1;
        } else if (t.stage === 6 && t.crop) {
          const def = CROP_MAP.get(t.crop) ?? FARM_CROPS[0];
          coinsDelta += def.harvestCoins;
          zones.barnCrops[def.id] = (zones.barnCrops[def.id] ?? 0) + 1;
          harvested += 1;
          t.stage = 0;
          t.crop = null;
        } else if (t.stage >= 2 && t.stage < 6) {
          if (waterDrops > 0) {
            waterDrops -= 1;
            t.stage += 1;
          } else if (pocketCoins >= WATER_BUY_COST) {
            pocketCoins -= WATER_BUY_COST;
            t.stage += 1;
          }
        }
        farm.tiles[idx] = t;
      }

      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      saveFarmZones(sql, auth.pupil.id, zones, now);
      sql.exec(
        "UPDATE pupil_wallet SET water_drops = ?, pocket_coins = ?, lifetime_coins = lifetime_coins + ?, lifetime_harvests = lifetime_harvests + ?, updated_at = ? WHERE pupil_id = ?",
        waterDrops,
        pocketCoins + coinsDelta,
        coinsDelta,
        harvested,
        now,
        auth.pupil.id
      );
      if (harvested > 0) {
        sql.exec(
          "INSERT INTO pupil_reward_events (idempotency_key, pupil_id, class_id, month_key, coins, water_drops, harvest_count, boosted, reason, created_at) VALUES (?, ?, ?, ?, ?, 0, ?, 0, 'harvest', ?)",
          `tractor-${crypto.randomUUID()}`,
          auth.pupil.id,
          auth.pupil.classId,
          state.london.monthKey,
          coinsDelta,
          harvested,
          now
        );
      }
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        zones,
        coinsEarned: coinsDelta,
        harvestedCount: harvested,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    if (action === "greenhouse_grow") {
      if (!farm.unlocks.includes("greenhouse")) {
        return noStoreJson({ error: "Unlock the Greenhouse first!" }, 400);
      }
      const zones = loadFarmZones(sql, auth.pupil.id);
      if (zones.greenhouseStage >= 6) {
        zones.greenhouseStage = 0;
        saveFarmZones(sql, auth.pupil.id, zones, now);
        const bonus = 45;
        sql.exec(
          "UPDATE pupil_wallet SET pocket_coins = pocket_coins + ?, lifetime_coins = lifetime_coins + ?, lifetime_harvests = lifetime_harvests + 1, updated_at = ? WHERE pupil_id = ?",
          bonus,
          bonus,
          now,
          auth.pupil.id
        );
        return noStoreJson({
          ok: true,
          coinsEarned: bonus,
          message: `Harvested seasonal Greenhouse crop! +${bonus} 🪙`,
          zones,
          wallet: loadPupilWallet(sql, auth.pupil.id, now),
        });
      }
      if (state.wallet.waterDrops >= 1) {
        sql.exec(
          "UPDATE pupil_wallet SET water_drops = water_drops - 1, updated_at = ? WHERE pupil_id = ?",
          now,
          auth.pupil.id
        );
      } else if (state.wallet.pocketCoins >= WATER_BUY_COST) {
        sql.exec(
          "UPDATE pupil_wallet SET pocket_coins = pocket_coins - ?, updated_at = ? WHERE pupil_id = ?",
          WATER_BUY_COST,
          now,
          auth.pupil.id
        );
      } else {
        return noStoreJson({ error: "Need 1 Free Water Drop or 5 Pocket Coins to grow in the Greenhouse." }, 400);
      }
      zones.greenhouseStage = Math.min(6, zones.greenhouseStage + 2);
      saveFarmZones(sql, auth.pupil.id, zones, now);
      return noStoreJson({
        ok: true,
        zones,
        message: "Greenhouse warmed your crop (+2 stages)!",
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    if (action === "move_tile") {
      const fromIndex = Number(body.fromIndex);
      const toIndex = Number(body.toIndex);
      if (
        !Number.isInteger(fromIndex) ||
        !Number.isInteger(toIndex) ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= farm.plotSize ||
        toIndex >= farm.plotSize ||
        fromIndex === toIndex
      ) {
        return noStoreJson({ error: "Choose an empty grass tile to move to." }, 400);
      }
      const fromTile = farm.tiles[fromIndex];
      const toTile = farm.tiles[toIndex];
      if (fromTile.kind === "grass") {
        return noStoreJson({ error: "Nothing to move on this grass tile." }, 400);
      }
      if (toTile.kind !== "grass") {
        return noStoreJson({ error: "You can only move items onto an empty grass tile." }, 400);
      }
      farm.tiles[toIndex] = { index: toIndex, kind: fromTile.kind, stage: fromTile.stage, crop: fromTile.crop };
      farm.tiles[fromIndex] = { index: fromIndex, kind: "grass", stage: 0, crop: null };
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
    }

    const tileIndex = Number(body.tileIndex);
    if (!Number.isInteger(tileIndex) || tileIndex < 0 || tileIndex >= farm.plotSize) {
      return noStoreJson({ error: "Invalid tile index." }, 400);
    }
    const tile = { ...farm.tiles[tileIndex] };

    if (action === "dig_plot") {
      if (tile.kind !== "grass") {
        return noStoreJson({ error: "Clear this tile to grass first." }, 400);
      }
      farm.tiles[tileIndex] = { index: tileIndex, kind: "crop", stage: 0, crop: null };
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
    }

    if (action === "place_item") {
      const itemId = typeof body.item === "string" ? body.item : "";
      if (!isPlaceableItem(itemId)) {
        return noStoreJson({ error: "Unknown farm item." }, 400);
      }
      if (!farm.unlocks.includes(itemId)) {
        return noStoreJson({ error: "Unlock this item in the Savings Jar first!" }, 400);
      }
      if (tile.kind !== "grass") {
        return noStoreJson({ error: "Choose an empty grass tile to place this item." }, 400);
      }
      if (isSinglePlaceable(itemId) && farm.tiles.some((t) => t.kind === itemId)) {
        return noStoreJson({ error: "Already placed on your farm — use Move to relocate it." }, 400);
      }
      farm.tiles[tileIndex] = { index: tileIndex, kind: itemId, stage: 0, crop: null };
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
    }

    if (action === "clear_tile") {
      farm.tiles[tileIndex] = { index: tileIndex, kind: "grass", stage: 0, crop: null };
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
    }

    if (tile.kind !== "crop") {
      return noStoreJson({ error: "Dig a crop plot first." }, 400);
    }

    if (action === "till") {
      if (tile.stage !== 0) return noStoreJson({ error: "Tile is already tilled." }, 400);
      tile.stage = 1;
      farm.tiles[tileIndex] = tile;
      savePupilFarm(sql, auth.pupil.id, farm.plotSize, farm.tiles, farm.unlocks, now);
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
    }

    if (action === "plant") {
      if (tile.stage !== 1) return noStoreJson({ error: "Till the soil before planting." }, 400);
      const crop = CROP_MAP.get(parseCropId(body.crop))!;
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
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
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
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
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
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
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
      return noStoreJson({
        ok: true,
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        wallet: state.wallet,
      });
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

      const zones = loadFarmZones(sql, auth.pupil.id);
      zones.barnCrops[crop.id] = (zones.barnCrops[crop.id] ?? 0) + 1;
      saveFarmZones(sql, auth.pupil.id, zones, now);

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
        farm: formatFarmState(farm.plotSize, farm.tiles, farm.unlocks),
        zones,
        wallet: loadPupilWallet(sql, auth.pupil.id, now),
      });
    }

    return noStoreJson({ error: "Unknown farm action." }, 400);
  }

  return noStoreJson({ error: "Not found" }, 404);
}
