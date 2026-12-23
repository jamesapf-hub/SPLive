const FRIDAY_MAX_WORDS = 25;

interface FridayWordItem {
  word: string;
  sentence?: string;
}

function cleanFridayWord(raw: string): string {
  return raw
    .replace(/^\s*(?:\d+[.)]\s*|[-*•]\s*)/, "")
    .replace(/[^a-zA-Z' -]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
}
import {
  addDaysIso,
  getLondonParts,
  getMondayIso,
  isValidIsoDate,
  isWeekFullyHoliday,
  readSchoolSettings,
  shiftMondayWeekIso,
} from "./tenantCalendar";
import {
  canAccessClass,
  noStoreJson,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

export interface SpellingScheduleRecord {
  id: string;
  scopeType: "year" | "class";
  yearGroup: number;
  classId: string | null;
  weekStartIso: string;
  title: string;
  items: FridayWordItem[];
  sortOrder: number;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
}

type SpellingScheduleRow = {
  id: string;
  scope_type: string;
  year_group: number;
  class_id: string | null;
  week_start_iso: string;
  title: string;
  items_json: string;
  sort_order: number;
  archived: number;
  created_at: number;
  updated_at: number;
};

function parseItemsJson(raw: string): FridayWordItem[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FridayWordItem[]) : [];
  } catch {
    return [];
  }
}

function rowToRecord(row: SpellingScheduleRow): SpellingScheduleRecord {
  return {
    id: row.id,
    scopeType: row.scope_type === "class" ? "class" : "year",
    yearGroup: Number(row.year_group),
    classId: row.class_id,
    weekStartIso: row.week_start_iso,
    title: row.title,
    items: parseItemsJson(row.items_json),
    sortOrder: Number(row.sort_order),
    archived: Number(row.archived) === 1,
    createdAt: Number(row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

export function sanitizeSpellingItems(raw: unknown): FridayWordItem[] | null {
  if (!Array.isArray(raw)) return null;
  const seen = new Set<string>();
  const out: FridayWordItem[] = [];
  for (const entry of raw) {
    if (out.length >= FRIDAY_MAX_WORDS) break;
    if (typeof entry === "string") {
      const word = cleanFridayWord(entry);
      if (!word) continue;
      const key = word.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ word });
    } else if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const obj = entry as Record<string, unknown>;
      const word = typeof obj.word === "string" ? cleanFridayWord(obj.word) : "";
      if (!word) continue;
      const key = word.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const sentence =
        typeof obj.sentence === "string" && obj.sentence.trim()
          ? obj.sentence.trim().slice(0, 180)
          : undefined;
      out.push(sentence ? { word, sentence } : { word });
    }
  }
  return out.length > 0 ? out : null;
}

function teacherYearGroups(sql: SqlAdapter, staff: AuthenticatedStaff): Set<number> {
  if (staff.role === "admin" || staff.role === "slt") {
    return new Set([0, 1, 2, 3, 4, 5, 6]);
  }
  if (staff.classIds.length === 0) return new Set();
  const placeholders = staff.classIds.map(() => "?").join(", ");
  const rows = sql
    .exec<{ year_group: number }>(
      `SELECT DISTINCT year_group FROM classes WHERE id IN (${placeholders}) AND archived = 0`,
      ...staff.classIds
    )
    .toArray();
  return new Set(rows.map((r) => Number(r.year_group)));
}

function canManageScope(
  sql: SqlAdapter,
  staff: AuthenticatedStaff,
  scopeType: "year" | "class",
  yearGroup: number,
  classId: string | null
): boolean {
  if (staff.role === "admin" || staff.role === "slt") return true;
  if (scopeType === "class" && classId) {
    return canAccessClass(staff, classId);
  }
  return teacherYearGroups(sql, staff).has(yearGroup);
}

export async function handleSpellingsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  if (!url.pathname.startsWith("/api/school/staff/spellings")) {
    return null;
  }

  // --- List schedules ---
  if (url.pathname === "/api/school/staff/spellings" && request.method === "GET") {
    const yearParam = url.searchParams.get("yearGroup");
    const classIdParam = url.searchParams.get("classId")?.trim() || null;
    const includeArchived = url.searchParams.get("includeArchived") === "1";

    const conditions: string[] = [];
    const bindings: unknown[] = [];
    if (!includeArchived) conditions.push("archived = 0");

    if (yearParam !== null && yearParam !== "") {
      const y = Number(yearParam);
      if (!Number.isInteger(y) || y < 0 || y > 6) {
        return noStoreJson({ error: "Invalid yearGroup." }, 400);
      }
      if (!teacherYearGroups(sql, staff).has(y) && !classIdParam) {
        return noStoreJson({ error: "You do not have access to this year group." }, 403);
      }
      conditions.push("year_group = ?");
      bindings.push(y);
    }

    if (classIdParam) {
      if (!canAccessClass(staff, classIdParam)) {
        return noStoreJson({ error: "You do not have access to this class." }, 403);
      }
      conditions.push("(class_id = ? OR scope_type = 'year')");
      bindings.push(classIdParam);
    } else if (staff.role === "teacher") {
      const years = [...teacherYearGroups(sql, staff)];
      if (years.length === 0) {
        return noStoreJson({
          schedules: [],
          londonMondayIso: getLondonParts(Date.now()).mondayIso,
        });
      }
      const yp = years.map(() => "?").join(", ");
      const cp = staff.classIds.map(() => "?").join(", ");
      conditions.push(`((scope_type = 'year' AND year_group IN (${yp})) OR class_id IN (${cp}))`);
      bindings.push(...years, ...staff.classIds);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = sql
      .exec<SpellingScheduleRow>(
        `SELECT * FROM spelling_schedules ${where} ORDER BY week_start_iso ASC, scope_type DESC, sort_order ASC`,
        ...bindings
      )
      .toArray();

    return noStoreJson({
      schedules: rows.map(rowToRecord),
      londonMondayIso: getLondonParts(Date.now()).mondayIso,
    });
  }

  // --- Create single weekly schedule ---
  if (url.pathname === "/api/school/staff/spellings" && request.method === "POST") {
    const body = await readJsonBody<{
      scopeType?: unknown;
      yearGroup?: unknown;
      classId?: unknown;
      weekStartIso?: unknown;
      title?: unknown;
      items?: unknown;
      sortOrder?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const scopeType: "year" | "class" = body.scopeType === "class" ? "class" : "year";
    const yearGroup = Number(body.yearGroup);
    if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
      return noStoreJson({ error: "Invalid yearGroup." }, 400);
    }
    const classId =
      scopeType === "class" && typeof body.classId === "string" && body.classId.trim()
        ? body.classId.trim()
        : null;
    if (scopeType === "class" && !classId) {
      return noStoreJson({ error: "classId is required for class overrides." }, 400);
    }
    if (!canManageScope(sql, staff, scopeType, yearGroup, classId)) {
      return noStoreJson({ error: "You do not have access to this spelling scope." }, 403);
    }
    if (!isValidIsoDate(body.weekStartIso)) {
      return noStoreJson({ error: "weekStartIso must be YYYY-MM-DD." }, 400);
    }
    const weekStartIso = getMondayIso(body.weekStartIso);
    const items = sanitizeSpellingItems(body.items);
    if (!items) {
      return noStoreJson({ error: "Provide at least one valid spelling word." }, 400);
    }
    const title =
      typeof body.title === "string" && body.title.trim()
        ? body.title.trim().slice(0, 64)
        : `Week of ${weekStartIso}`;
    const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 0;
    const now = Date.now();

    // Upsert if an active schedule already exists for this exact scope + Monday week.
    const existing = sql
      .exec<{ id: string }>(
        scopeType === "class"
          ? "SELECT id FROM spelling_schedules WHERE scope_type = 'class' AND class_id = ? AND week_start_iso = ? AND archived = 0"
          : "SELECT id FROM spelling_schedules WHERE scope_type = 'year' AND year_group = ? AND week_start_iso = ? AND archived = 0",
        scopeType === "class" ? classId : yearGroup,
        weekStartIso
      )
      .toArray();

    let id: string;
    if (existing.length > 0) {
      id = existing[0].id;
      sql.exec(
        "UPDATE spelling_schedules SET title = ?, items_json = ?, sort_order = ?, updated_at = ? WHERE id = ?",
        title,
        JSON.stringify(items),
        sortOrder,
        now,
        id
      );
    } else {
      id = crypto.randomUUID();
      sql.exec(
        "INSERT INTO spelling_schedules (id, scope_type, year_group, class_id, week_start_iso, title, items_json, sort_order, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
        id,
        scopeType,
        yearGroup,
        classId,
        weekStartIso,
        title,
        JSON.stringify(items),
        sortOrder,
        now,
        now
      );
    }

    const row = sql
      .exec<SpellingScheduleRow>("SELECT * FROM spelling_schedules WHERE id = ?", id)
      .toArray()[0];
    return noStoreJson({ schedule: rowToRecord(row) }, existing.length > 0 ? 200 : 201);
  }

  // --- Bulk import term / whole-year spelling schedule ---
  if (url.pathname === "/api/school/staff/spellings/bulk-import" && request.method === "POST") {
    const body = await readJsonBody<{
      scopeType?: unknown;
      yearGroup?: unknown;
      classId?: unknown;
      startWeekIso?: unknown;
      weeks?: unknown;
    }>(request);
    if (!body || !Array.isArray(body.weeks) || body.weeks.length === 0) {
      return noStoreJson({ error: "Provide at least one week to import." }, 400);
    }
    if (body.weeks.length > 42) {
      return noStoreJson({ error: "Maximum 42 weeks per bulk import." }, 400);
    }

    const scopeType: "year" | "class" = body.scopeType === "class" ? "class" : "year";
    const yearGroup = Number(body.yearGroup);
    if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
      return noStoreJson({ error: "Invalid yearGroup." }, 400);
    }
    const classId =
      scopeType === "class" && typeof body.classId === "string" && body.classId.trim()
        ? body.classId.trim()
        : null;
    if (scopeType === "class" && !classId) {
      return noStoreJson({ error: "classId is required for class overrides." }, 400);
    }
    if (!canManageScope(sql, staff, scopeType, yearGroup, classId)) {
      return noStoreJson({ error: "You do not have access to this spelling scope." }, 403);
    }
    if (!isValidIsoDate(body.startWeekIso)) {
      return noStoreJson({ error: "startWeekIso must be YYYY-MM-DD." }, 400);
    }

    const settings = readSchoolSettings(sql);
    let cursor = getMondayIso(body.startWeekIso);
    const now = Date.now();
    const createdIds: string[] = [];

    for (let i = 0; i < body.weeks.length; i += 1) {
      // Advance past any fully-holiday school week automatically.
      let guard = 0;
      while (isWeekFullyHoliday(cursor, settings.holidays) && guard < 52) {
        cursor = addDaysIso(cursor, 7);
        guard += 1;
      }

      const rawWeek = body.weeks[i] as Record<string, unknown>;
      const items = sanitizeSpellingItems(rawWeek?.items);
      if (!items) continue;
      const title =
        typeof rawWeek?.title === "string" && rawWeek.title.trim()
          ? rawWeek.title.trim().slice(0, 64)
          : `Week ${i + 1}`;

      const existing = sql
        .exec<{ id: string }>(
          scopeType === "class"
            ? "SELECT id FROM spelling_schedules WHERE scope_type = 'class' AND class_id = ? AND week_start_iso = ? AND archived = 0"
            : "SELECT id FROM spelling_schedules WHERE scope_type = 'year' AND year_group = ? AND week_start_iso = ? AND archived = 0",
          scopeType === "class" ? classId : yearGroup,
          cursor
        )
        .toArray();

      if (existing.length > 0) {
        sql.exec(
          "UPDATE spelling_schedules SET title = ?, items_json = ?, sort_order = ?, updated_at = ? WHERE id = ?",
          title,
          JSON.stringify(items),
          i,
          now,
          existing[0].id
        );
        createdIds.push(existing[0].id);
      } else {
        const id = crypto.randomUUID();
        sql.exec(
          "INSERT INTO spelling_schedules (id, scope_type, year_group, class_id, week_start_iso, title, items_json, sort_order, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)",
          id,
          scopeType,
          yearGroup,
          classId,
          cursor,
          title,
          JSON.stringify(items),
          i,
          now,
          now
        );
        createdIds.push(id);
      }

      cursor = addDaysIso(cursor, 7);
    }

    return noStoreJson({ imported: createdIds.length, ids: createdIds }, 201);
  }

  // --- Shift forward/back 1 school week (skipping holiday blocks) ---
  if (url.pathname === "/api/school/staff/spellings/shift" && request.method === "POST") {
    const body = await readJsonBody<{
      scopeType?: unknown;
      yearGroup?: unknown;
      classId?: unknown;
      fromWeekIso?: unknown;
      delta?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const scopeType: "year" | "class" = body.scopeType === "class" ? "class" : "year";
    const yearGroup = Number(body.yearGroup);
    if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
      return noStoreJson({ error: "Invalid yearGroup." }, 400);
    }
    const classId =
      scopeType === "class" && typeof body.classId === "string" && body.classId.trim()
        ? body.classId.trim()
        : null;
    if (!canManageScope(sql, staff, scopeType, yearGroup, classId)) {
      return noStoreJson({ error: "You do not have access to this spelling scope." }, 403);
    }
    if (!isValidIsoDate(body.fromWeekIso)) {
      return noStoreJson({ error: "fromWeekIso must be YYYY-MM-DD." }, 400);
    }
    const delta: 1 | -1 = Number(body.delta) < 0 ? -1 : 1;
    const fromMonday = getMondayIso(body.fromWeekIso);
    const settings = readSchoolSettings(sql);

    const rows = sql
      .exec<{ id: string; week_start_iso: string }>(
        scopeType === "class"
          ? "SELECT id, week_start_iso FROM spelling_schedules WHERE scope_type = 'class' AND class_id = ? AND week_start_iso >= ? AND archived = 0 ORDER BY week_start_iso ASC"
          : "SELECT id, week_start_iso FROM spelling_schedules WHERE scope_type = 'year' AND year_group = ? AND week_start_iso >= ? AND archived = 0 ORDER BY week_start_iso ASC",
        scopeType === "class" ? classId : yearGroup,
        fromMonday
      )
      .toArray();

    const ordered = delta > 0 ? [...rows].reverse() : rows;
    const now = Date.now();
    for (const row of ordered) {
      const nextMonday = shiftMondayWeekIso(row.week_start_iso, delta, settings.holidays);
      sql.exec(
        "UPDATE spelling_schedules SET week_start_iso = ?, updated_at = ? WHERE id = ?",
        nextMonday,
        now,
        row.id
      );
    }

    return noStoreJson({ shifted: ordered.length, delta });
  }

  // --- Update or archive a specific schedule ---
  const itemMatch = /^\/api\/school\/staff\/spellings\/([^/]+)$/.exec(url.pathname);
  if (itemMatch) {
    const id = itemMatch[1];
    const existing = sql
      .exec<SpellingScheduleRow>("SELECT * FROM spelling_schedules WHERE id = ?", id)
      .toArray();
    if (existing.length === 0) {
      return noStoreJson({ error: "Spelling schedule not found." }, 404);
    }
    const rec = rowToRecord(existing[0]);
    if (!canManageScope(sql, staff, rec.scopeType, rec.yearGroup, rec.classId)) {
      return noStoreJson({ error: "You do not have access to this spelling schedule." }, 403);
    }

    if (request.method === "PUT") {
      const body = await readJsonBody<{
        title?: unknown;
        items?: unknown;
        weekStartIso?: unknown;
        sortOrder?: unknown;
        archived?: unknown;
      }>(request);
      if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

      const nextTitle =
        typeof body.title === "string" && body.title.trim()
          ? body.title.trim().slice(0, 64)
          : rec.title;
      const nextItems = body.items !== undefined ? sanitizeSpellingItems(body.items) : rec.items;
      if (!nextItems) {
        return noStoreJson({ error: "Provide at least one valid spelling word." }, 400);
      }
      const nextWeek =
        body.weekStartIso !== undefined
          ? isValidIsoDate(body.weekStartIso)
            ? getMondayIso(body.weekStartIso)
            : null
          : rec.weekStartIso;
      if (!nextWeek) {
        return noStoreJson({ error: "weekStartIso must be YYYY-MM-DD." }, 400);
      }
      const nextSort =
        body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
          ? Math.round(Number(body.sortOrder))
          : rec.sortOrder;
      const nextArchived = body.archived === undefined ? rec.archived : Boolean(body.archived);

      sql.exec(
        "UPDATE spelling_schedules SET title = ?, items_json = ?, week_start_iso = ?, sort_order = ?, archived = ?, updated_at = ? WHERE id = ?",
        nextTitle,
        JSON.stringify(nextItems),
        nextWeek,
        nextSort,
        nextArchived ? 1 : 0,
        Date.now(),
        id
      );
      const updated = sql
        .exec<SpellingScheduleRow>("SELECT * FROM spelling_schedules WHERE id = ?", id)
        .toArray()[0];
      return noStoreJson({ schedule: rowToRecord(updated) });
    }

    if (request.method === "DELETE") {
      const hard = url.searchParams.get("hard") === "1";
      if (hard) {
        sql.exec("DELETE FROM spelling_schedules WHERE id = ?", id);
      } else {
        sql.exec(
          "UPDATE spelling_schedules SET archived = 1, updated_at = ? WHERE id = ?",
          Date.now(),
          id
        );
      }
      return noStoreJson({ ok: true, id, hard });
    }

    return noStoreJson({ error: "Method not allowed" }, 405);
  }

  return noStoreJson({ error: "Not found" }, 404);
}
