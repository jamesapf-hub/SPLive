import { getLondonParts } from "./tenantCalendar";
import { authenticatePupil, loadPupilWallet } from "./tenantPupil";
import {
  clearPupilSessionCookie,
  noStoreJson,
  readJsonBody,
  type SqlAdapter,
} from "./tenantSchema";

export interface MonthlyStickerDef {
  id: string; // "month_01" .. "month_12"
  month: number;
  label: string;
  color: string;
}

export interface MilestoneDef {
  id: string;
  requiredCoins: number;
  celebration: string;
  celebrationLabel: string;
  frame: string;
  frameLabel: string;
  unlocksSeasonReplay?: boolean;
}

export const MONTHLY_STICKERS: readonly MonthlyStickerDef[] = [
  { id: "month_01", month: 1, label: "Frost Star", color: "#38BDF8" },
  { id: "month_02", month: 2, label: "Cosy Lantern", color: "#FB7185" },
  { id: "month_03", month: 3, label: "Book Blossom", color: "#F472B6" },
  { id: "month_04", month: 4, label: "Spring Meadow", color: "#4ADE80" },
  { id: "month_05", month: 5, label: "Honey Bee", color: "#FACC15" },
  { id: "month_06", month: 6, label: "Sports Bunting", color: "#F97316" },
  { id: "month_07", month: 7, label: "Seaside Shell", color: "#0EA5E9" },
  { id: "month_08", month: 8, label: "Explorer Badge", color: "#10B981" },
  { id: "month_09", month: 9, label: "Autumn Acorn", color: "#D97706" },
  { id: "month_10", month: 10, label: "Lantern Moon", color: "#A855F7" },
  { id: "month_11", month: 11, label: "Sparkler Glow", color: "#EF4444" },
  { id: "month_12", month: 12, label: "Winter Wreath", color: "#14B8A6" },
];

export const COSMETIC_MILESTONES: readonly MilestoneDef[] = [
  {
    id: "tier_1",
    requiredCoins: 25,
    celebration: "shooting_stars",
    celebrationLabel: "Shooting Stars",
    frame: "leaf",
    frameLabel: "Leaf Frame",
  },
  {
    id: "tier_2",
    requiredCoins: 75,
    celebration: "rockets",
    celebrationLabel: "Rockets",
    frame: "sunburst",
    frameLabel: "Sunburst Frame",
  },
  {
    id: "tier_3",
    requiredCoins: 180,
    celebration: "rainbows",
    celebrationLabel: "Rainbows",
    frame: "ocean",
    frameLabel: "Ocean Frame",
  },
  {
    id: "tier_4",
    requiredCoins: 350,
    celebration: "dinosaurs",
    celebrationLabel: "Dinosaurs",
    frame: "crown",
    frameLabel: "Golden Crown",
    unlocksSeasonReplay: true,
  },
];

const VALID_CELEBRATIONS = new Set(COSMETIC_MILESTONES.map((m) => m.celebration));
const VALID_FRAMES = new Set(COSMETIC_MILESTONES.map((m) => m.frame));
const VALID_SEASONS = new Set([
  "auto",
  "winter-frost",
  "feb-lanterns",
  "mar-books",
  "apr-spring",
  "may-bees",
  "jun-sports",
  "jul-seaside",
  "aug-explorer",
  "sep-acorns",
  "oct-halloween",
  "nov-bonfire",
  "dec-winter",
]);

function loadPrefsRow(sql: SqlAdapter, pupilId: string) {
  const row = sql
    .exec<{
      calm_mode: number;
      equipped_sticker: string | null;
      equipped_celebration: string | null;
      equipped_frame: string | null;
      equipped_season: string | null;
      unlocked_stickers_json: string;
    }>("SELECT * FROM pupil_prefs WHERE pupil_id = ?", pupilId)
    .toArray()[0];

  let unlockedStickers: string[] = [];
  if (row?.unlocked_stickers_json) {
    try {
      const parsed = JSON.parse(row.unlocked_stickers_json) as unknown;
      if (Array.isArray(parsed)) {
        unlockedStickers = parsed.filter((x): x is string => typeof x === "string");
      }
    } catch {
      unlockedStickers = [];
    }
  }
  return {
    calmMode: Number(row?.calm_mode ?? 0) === 1,
    equippedSticker: row?.equipped_sticker ?? null,
    equippedCelebration: row?.equipped_celebration ?? null,
    equippedFrame: row?.equipped_frame ?? null,
    equippedSeason: row?.equipped_season ?? null,
    unlockedStickers,
  };
}

function computeRewardsState(sql: SqlAdapter, pupilId: string, now = Date.now()) {
  const london = getLondonParts(now);
  const wallet = loadPupilWallet(sql, pupilId, now);
  const prefs = loadPrefsRow(sql, pupilId);

  // Forgiving Weekly Practice Bar: 0..5 filled across Mon–Sun UK week (missing days never reset!)
  const recentBatches = sql
    .exec<{ created_at: number }>(
      "SELECT created_at FROM attempt_batches WHERE pupil_id = ? AND created_at >= ?",
      pupilId,
      now - 8 * 86_400_000
    )
    .toArray();
  let weekSessions = 0;
  for (const r of recentBatches) {
    if (getLondonParts(Number(r.created_at)).mondayIso === london.mondayIso) {
      weekSessions += 1;
    }
  }
  const weeklyBar = {
    filled: Math.min(5, weekSessions),
    target: 5,
    mondayIso: london.mondayIso,
  };

  // Auto-unlock this calendar month's collectible sticker after >= 5 completed rounds/harvests.
  const monthEventCount = sql
    .exec<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM pupil_reward_events WHERE pupil_id = ? AND month_key = ?",
      pupilId,
      london.monthKey
    )
    .toArray()[0];
  const currentMonthSessions = Number(monthEventCount?.cnt ?? 0);
  const currentStickerId = `month_${String(london.month).padStart(2, "0")}`;
  const unlockedSet = new Set(prefs.unlockedStickers);

  if (currentMonthSessions >= 5 && !unlockedSet.has(currentStickerId)) {
    unlockedSet.add(currentStickerId);
    const nextList = [...unlockedSet].sort();
    sql.exec(
      `INSERT INTO pupil_prefs (pupil_id, unlocked_stickers_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(pupil_id) DO UPDATE SET
         unlocked_stickers_json = excluded.unlocked_stickers_json,
         updated_at = excluded.updated_at`,
      pupilId,
      JSON.stringify(nextList),
      now
    );
    prefs.unlockedStickers = nextList;
  }

  const stickers = MONTHLY_STICKERS.map((s) => ({
    ...s,
    unlocked: unlockedSet.has(s.id),
    progress: s.month === london.month ? Math.min(5, currentMonthSessions) : unlockedSet.has(s.id) ? 5 : 0,
    isCurrentMonth: s.month === london.month,
  }));

  const milestones = COSMETIC_MILESTONES.map((m) => ({
    ...m,
    unlocked: wallet.lifetimeCoins >= m.requiredCoins,
  }));

  return {
    weeklyBar,
    stickers,
    milestones,
    prefs,
    lifetimeCoins: wallet.lifetimeCoins,
    lifetimeHarvests: wallet.lifetimeHarvests,
  };
}

export async function handleRewardsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  isSecure: boolean
): Promise<Response | null> {
  if (
    url.pathname !== "/api/school/pupil/rewards" &&
    url.pathname !== "/api/school/pupil/prefs" &&
    url.pathname !== "/api/school/pupil/progress"
  ) {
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

  if (url.pathname === "/api/school/pupil/rewards" && request.method === "GET") {
    return noStoreJson(computeRewardsState(sql, auth.pupil.id));
  }

  if (url.pathname === "/api/school/pupil/prefs" && request.method === "PUT") {
    const body = await readJsonBody<{
      equippedSticker?: unknown;
      equippedCelebration?: unknown;
      equippedFrame?: unknown;
      equippedSeason?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const state = computeRewardsState(sql, auth.pupil.id);
    const unlockedStickers = new Set(state.prefs.unlockedStickers);
    const unlockedCelebrations = new Set(
      state.milestones.filter((m) => m.unlocked).map((m) => m.celebration)
    );
    const unlockedFrames = new Set(
      state.milestones.filter((m) => m.unlocked).map((m) => m.frame)
    );
    const canReplaySeasons = state.milestones.some((m) => m.unlocksSeasonReplay && m.unlocked);

    let nextSticker = state.prefs.equippedSticker;
    let nextCelebration = state.prefs.equippedCelebration;
    let nextFrame = state.prefs.equippedFrame;
    let nextSeason = state.prefs.equippedSeason;

    if (body.equippedSticker !== undefined) {
      if (body.equippedSticker === null || body.equippedSticker === "") {
        nextSticker = null;
      } else if (typeof body.equippedSticker === "string" && unlockedStickers.has(body.equippedSticker)) {
        nextSticker = body.equippedSticker;
      } else {
        return noStoreJson({ error: "That sticker is not unlocked yet." }, 403);
      }
    }

    if (body.equippedCelebration !== undefined) {
      if (body.equippedCelebration === null || body.equippedCelebration === "") {
        nextCelebration = null;
      } else if (
        typeof body.equippedCelebration === "string" &&
        VALID_CELEBRATIONS.has(body.equippedCelebration) &&
        unlockedCelebrations.has(body.equippedCelebration)
      ) {
        nextCelebration = body.equippedCelebration;
      } else {
        return noStoreJson({ error: "That celebration effect is not unlocked yet." }, 403);
      }
    }

    if (body.equippedFrame !== undefined) {
      if (body.equippedFrame === null || body.equippedFrame === "") {
        nextFrame = null;
      } else if (
        typeof body.equippedFrame === "string" &&
        VALID_FRAMES.has(body.equippedFrame) &&
        unlockedFrames.has(body.equippedFrame)
      ) {
        nextFrame = body.equippedFrame;
      } else {
        return noStoreJson({ error: "That mascot frame is not unlocked yet." }, 403);
      }
    }

    if (body.equippedSeason !== undefined) {
      if (body.equippedSeason === null || body.equippedSeason === "") {
        nextSeason = null;
      } else if (
        typeof body.equippedSeason === "string" &&
        VALID_SEASONS.has(body.equippedSeason) &&
        (body.equippedSeason === "auto" || canReplaySeasons)
      ) {
        nextSeason = body.equippedSeason;
      } else {
        return noStoreJson({ error: "Seasonal theme replay unlocks at 350 lifetime coins." }, 403);
      }
    }

    sql.exec(
      `INSERT INTO pupil_prefs (pupil_id, equipped_sticker, equipped_celebration, equipped_frame, equipped_season, unlocked_stickers_json, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(pupil_id) DO UPDATE SET
         equipped_sticker = excluded.equipped_sticker,
         equipped_celebration = excluded.equipped_celebration,
         equipped_frame = excluded.equipped_frame,
         equipped_season = excluded.equipped_season,
         updated_at = excluded.updated_at`,
      auth.pupil.id,
      nextSticker,
      nextCelebration,
      nextFrame,
      nextSeason,
      JSON.stringify(state.prefs.unlockedStickers),
      Date.now()
    );

    return noStoreJson({
      ok: true,
      prefs: loadPrefsRow(sql, auth.pupil.id),
    });
  }

  // Private pupil-only "My Progress" skill map (#19 — zero class averages, zero peer comparison)
  if (url.pathname === "/api/school/pupil/progress" && request.method === "GET") {
    const rows = sql
      .exec<{
        skill_id: string;
        subject: string;
        total_attempts: number;
        total_correct: number;
      }>(
        "SELECT skill_id, subject, total_attempts, total_correct FROM pupil_skill_rollup WHERE pupil_id = ? ORDER BY subject ASC, skill_id ASC",
        auth.pupil.id
      )
      .toArray();

    const skills = rows.map((r) => {
      const attempts = Number(r.total_attempts);
      const correct = Number(r.total_correct);
      const pct = attempts > 0 ? Math.round((correct / attempts) * 100) : 0;
      const status =
        attempts < 5 ? "building" : pct >= 80 ? "secure" : pct >= 55 ? "developing" : "next_step";
      return {
        skillId: r.skill_id,
        subject: r.subject,
        attempts,
        pct,
        status,
      };
    });

    return noStoreJson({
      skills,
      secureCount: skills.filter((s) => s.status === "secure").length,
      developingCount: skills.filter((s) => s.status === "developing").length,
      nextStepCount: skills.filter((s) => s.status === "next_step").length,
    });
  }

  return noStoreJson({ error: "Method not allowed" }, 405);
}
