export interface MetricsSqlAdapter {
  exec<T extends Record<string, unknown> = Record<string, unknown>>(
    query: string,
    ...bindings: unknown[]
  ): { toArray(): T[] };
}

export interface LiveTabEntry {
  app: string;
  lastSeen: number;
}

export interface PublicMetricsDailyPoint {
  day: string;
  visits: number;
  rounds: number;
  questions: number;
}

export interface PublicMetricsAppCount {
  app: string;
  visits: number;
}

export interface PublicMetricsSnapshot {
  liveNow: number;
  liveByApp: Record<string, number>;
  totalVisits: number;
  visitsToday: number;
  visits7d: number;
  visits30d: number;
  totalRounds: number;
  roundsToday: number;
  rounds7d: number;
  totalQuestions: number;
  questionsToday: number;
  last14Days: PublicMetricsDailyPoint[];
  topAppsToday: PublicMetricsAppCount[];
  updatedAt: number;
}

export const LIVE_TAB_TTL_MS = 90_000;
export const MAX_SEEN_INIT_IDS = 20_000;

export const VALID_PUBLIC_APPS = new Set([
  "home",
  "blast",
  "maths",
  "times-tables",
  "quick-maths",
  "words",
  "phonics",
  "gps",
  "reading",
  "tv",
]);

function normalizeAppKey(raw: unknown): string {
  if (typeof raw !== "string") return "home";
  const cleaned = raw.trim().toLowerCase();
  return VALID_PUBLIC_APPS.has(cleaned) ? cleaned : "home";
}

function formatUtcDay(timestampMs: number): string {
  const d = new Date(timestampMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function ensureMetricsSchema(sql: MetricsSqlAdapter): void {
  sql.exec(
    `CREATE TABLE IF NOT EXISTS metrics_totals (
      key TEXT PRIMARY KEY,
      value INTEGER NOT NULL
    )`
  );
  sql.exec(
    `CREATE TABLE IF NOT EXISTS metrics_daily (
      day TEXT PRIMARY KEY,
      visits INTEGER NOT NULL DEFAULT 0,
      rounds INTEGER NOT NULL DEFAULT 0,
      questions INTEGER NOT NULL DEFAULT 0,
      apps_json TEXT NOT NULL DEFAULT '{}'
    )`
  );
}

function readTotal(sql: MetricsSqlAdapter, key: string): number {
  const rows = sql
    .exec<{ value: number }>("SELECT value FROM metrics_totals WHERE key = ?", key)
    .toArray();
  return rows.length > 0 ? Number(rows[0].value) : 0;
}

function addTotal(sql: MetricsSqlAdapter, key: string, delta: number): void {
  sql.exec(
    `INSERT INTO metrics_totals (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = value + excluded.value`,
    key,
    delta
  );
}

function pruneLiveTabs(liveMap: Map<string, LiveTabEntry>, now: number): void {
  const cutoff = now - LIVE_TAB_TTL_MS;
  for (const [id, entry] of liveMap.entries()) {
    if (entry.lastSeen < cutoff) {
      liveMap.delete(id);
    }
  }
}

function recordSeenInit(seenInitSet: Set<string>, id: string): boolean {
  if (seenInitSet.has(id)) return false;
  if (seenInitSet.size >= MAX_SEEN_INIT_IDS) {
    const removeCount = Math.floor(MAX_SEEN_INIT_IDS / 2);
    let removed = 0;
    for (const key of seenInitSet) {
      seenInitSet.delete(key);
      removed += 1;
      if (removed >= removeCount) break;
    }
  }
  seenInitSet.add(id);
  return true;
}

function isValidTabId(raw: unknown): raw is string {
  return typeof raw === "string" && raw.length >= 8 && raw.length <= 64;
}

function noStoreJson(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export async function handlePublicMetricsRequest(
  request: Request,
  sql: MetricsSqlAdapter,
  liveMap: Map<string, LiveTabEntry>,
  seenInitSet: Set<string>,
  now = Date.now()
): Promise<Response> {
  const url = new URL(request.url);
  pruneLiveTabs(liveMap, now);
  ensureMetricsSchema(sql);

  if (url.pathname === "/ping" && request.method === "POST") {
    let body: { id?: unknown; app?: unknown; initial?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return new Response(null, { status: 400 });
    }
    if (!isValidTabId(body.id)) {
      return new Response(null, { status: 400 });
    }

    const app = normalizeAppKey(body.app);
    liveMap.set(body.id, { app, lastSeen: now });

    if (body.initial === true && recordSeenInit(seenInitSet, body.id)) {
      const today = formatUtcDay(now);
      addTotal(sql, "total_visits", 1);

      const existing = sql
        .exec<{ apps_json: string }>("SELECT apps_json FROM metrics_daily WHERE day = ?", today)
        .toArray();
      let appsMap: Record<string, number> = {};
      if (existing.length > 0) {
        try {
          const parsed = JSON.parse(existing[0].apps_json) as Record<string, unknown>;
          if (parsed && typeof parsed === "object") {
            for (const [k, v] of Object.entries(parsed)) {
              if (typeof v === "number" && Number.isFinite(v)) appsMap[k] = v;
            }
          }
        } catch {
          appsMap = {};
        }
      }
      appsMap[app] = (appsMap[app] ?? 0) + 1;

      sql.exec(
        `INSERT INTO metrics_daily (day, visits, rounds, questions, apps_json)
         VALUES (?, 1, 0, 0, ?)
         ON CONFLICT(day) DO UPDATE SET
           visits = visits + 1,
           apps_json = excluded.apps_json`,
        today,
        JSON.stringify(appsMap)
      );
    }

    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  if (url.pathname === "/bye" && request.method === "POST") {
    let body: { id?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return new Response(null, { status: 204 });
    }
    if (isValidTabId(body.id)) {
      liveMap.delete(body.id);
    }
    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  if (url.pathname === "/round" && request.method === "POST") {
    let body: { subject?: unknown; questions?: unknown } = {};
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return new Response(null, { status: 400 });
    }
    const rawQ = Number(body.questions);
    const questions =
      Number.isFinite(rawQ) && rawQ > 0 ? Math.min(200, Math.max(1, Math.round(rawQ))) : 1;
    const today = formatUtcDay(now);

    addTotal(sql, "total_rounds", 1);
    addTotal(sql, "total_questions", questions);

    sql.exec(
      `INSERT INTO metrics_daily (day, visits, rounds, questions, apps_json)
       VALUES (?, 0, 1, ?, '{}')
       ON CONFLICT(day) DO UPDATE SET
         rounds = rounds + 1,
         questions = questions + excluded.questions`,
      today,
      questions
    );

    return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  }

  if (url.pathname === "/internal/metrics" && request.method === "GET") {
    const liveByApp: Record<string, number> = {};
    for (const entry of liveMap.values()) {
      liveByApp[entry.app] = (liveByApp[entry.app] ?? 0) + 1;
    }

    const today = formatUtcDay(now);
    const start30 = formatUtcDay(now - 29 * 86_400_000);
    const start7 = formatUtcDay(now - 6 * 86_400_000);

    const dailyRows = sql
      .exec<{ day: string; visits: number; rounds: number; questions: number; apps_json: string }>(
        `SELECT day, visits, rounds, questions, apps_json
         FROM metrics_daily
         WHERE day >= ?
         ORDER BY day ASC`,
        start30
      )
      .toArray();

    const byDay = new Map<string, (typeof dailyRows)[number]>();
    let visitsToday = 0;
    let visits7d = 0;
    let visits30d = 0;
    let roundsToday = 0;
    let rounds7d = 0;
    let questionsToday = 0;
    let todayAppsJson = "{}";

    for (const row of dailyRows) {
      byDay.set(row.day, row);
      visits30d += Number(row.visits);
      if (row.day >= start7) {
        visits7d += Number(row.visits);
        rounds7d += Number(row.rounds);
      }
      if (row.day === today) {
        visitsToday = Number(row.visits);
        roundsToday = Number(row.rounds);
        questionsToday = Number(row.questions);
        todayAppsJson = row.apps_json;
      }
    }

    const last14Days: PublicMetricsDailyPoint[] = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const day = formatUtcDay(now - offset * 86_400_000);
      const row = byDay.get(day);
      last14Days.push({
        day,
        visits: row ? Number(row.visits) : 0,
        rounds: row ? Number(row.rounds) : 0,
        questions: row ? Number(row.questions) : 0,
      });
    }

    let topAppsToday: PublicMetricsAppCount[] = [];
    try {
      const parsed = JSON.parse(todayAppsJson) as Record<string, unknown>;
      if (parsed && typeof parsed === "object") {
        topAppsToday = Object.entries(parsed)
          .filter((entry): entry is [string, number] => typeof entry[1] === "number" && entry[1] > 0)
          .map(([app, visits]) => ({ app, visits }))
          .sort((a, b) => b.visits - a.visits);
      }
    } catch {
      topAppsToday = [];
    }

    const snapshot: PublicMetricsSnapshot = {
      liveNow: liveMap.size,
      liveByApp,
      totalVisits: readTotal(sql, "total_visits"),
      visitsToday,
      visits7d,
      visits30d,
      totalRounds: readTotal(sql, "total_rounds"),
      roundsToday,
      rounds7d,
      totalQuestions: readTotal(sql, "total_questions"),
      questionsToday,
      last14Days,
      topAppsToday,
      updatedAt: now,
    };

    return noStoreJson(snapshot);
  }

  return noStoreJson({ error: "Not found" }, 404);
}
