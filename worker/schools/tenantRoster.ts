import { generateUniqueHandles } from "../../src/school/handleGenerator";
import {
  generateRandomPicturePin,
  generateRandomWordPin,
  hashSecret,
} from "./crypto";
import {
  MAX_VAULT_BYTES,
  canAccessClass,
  canEditClassPupils,
  countTable,
  isValidVaultPayload,
  noStoreJson,
  readJsonBody,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

function getCurrentAcademicYear(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const startYear = now.getUTCMonth() >= 8 ? year : year - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export async function handleRosterRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff,
  iterations: number
): Promise<Response | null> {
  // --- Classes ---
  if (url.pathname === "/api/school/staff/classes" && request.method === "GET") {
    const allClasses = sql
      .exec<{
        id: string;
        label: string;
        year_group: number;
        academic_year: string;
        archived: number;
        created_at: number;
      }>(
        "SELECT id, label, year_group, academic_year, archived, created_at FROM classes WHERE archived = 0 ORDER BY year_group ASC, label ASC"
      )
      .toArray();
    const visible =
      staff.role === "admin" || staff.role === "slt"
        ? allClasses
        : allClasses.filter((c) => staff.classIds.includes(c.id));
    const classes = visible.map((c) => ({
      id: c.id,
      label: c.label,
      yearGroup: Number(c.year_group),
      academicYear: c.academic_year,
      archived: Number(c.archived) === 1,
      pupilCount: countTable(
        sql,
        "SELECT COUNT(*) AS cnt FROM pupils WHERE class_id = ? AND active = 1",
        c.id
      ),
      createdAt: c.created_at,
    }));
    return noStoreJson({ classes });
  }

  if (url.pathname === "/api/school/staff/classes" && request.method === "POST") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const body = await readJsonBody<{
      label?: unknown;
      yearGroup?: unknown;
      academicYear?: unknown;
    }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const label = typeof body.label === "string" ? body.label.trim() : "";
    const yearGroup = Number(body.yearGroup);
    const academicYear =
      typeof body.academicYear === "string" && body.academicYear.trim()
        ? body.academicYear.trim()
        : getCurrentAcademicYear();
    if (!label || label.length > 40) {
      return noStoreJson({ error: "Class label must be 1 to 40 characters." }, 400);
    }
    if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
      return noStoreJson({ error: "Year group must be 0 (Reception) to 6." }, 400);
    }

    const id = crypto.randomUUID();
    const now = Date.now();
    sql.exec(
      "INSERT INTO classes (id, label, year_group, academic_year, archived, created_at) VALUES (?, ?, ?, ?, 0, ?)",
      id,
      label,
      yearGroup,
      academicYear,
      now
    );
    return noStoreJson(
      {
        class: { id, label, yearGroup, academicYear, archived: false, pupilCount: 0, createdAt: now },
      },
      201
    );
  }

  const classPatchMatch = /^\/api\/school\/staff\/classes\/([^/]+)$/.exec(url.pathname);
  if (classPatchMatch && request.method === "PATCH") {
    if (staff.role !== "admin") return noStoreJson({ error: "Admin access required." }, 403);
    const classId = classPatchMatch[1];
    const existing = sql
      .exec<{ id: string; label: string; year_group: number; archived: number }>(
        "SELECT id, label, year_group, archived FROM classes WHERE id = ?",
        classId
      )
      .toArray();
    if (existing.length === 0) return noStoreJson({ error: "Class not found." }, 404);
    const body = await readJsonBody<{ label?: unknown; yearGroup?: unknown; archived?: unknown }>(
      request
    );
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const label =
      typeof body.label === "string" && body.label.trim() ? body.label.trim() : existing[0].label;
    const yearGroup =
      body.yearGroup === undefined ? Number(existing[0].year_group) : Number(body.yearGroup);
    if (!Number.isInteger(yearGroup) || yearGroup < 0 || yearGroup > 6) {
      return noStoreJson({ error: "Year group must be 0 to 6." }, 400);
    }
    const archived =
      body.archived === undefined ? Number(existing[0].archived) === 1 : Boolean(body.archived);

    sql.exec(
      "UPDATE classes SET label = ?, year_group = ?, archived = ? WHERE id = ?",
      label,
      yearGroup,
      archived ? 1 : 0,
      classId
    );
    return noStoreJson({ ok: true, id: classId, label, yearGroup, archived });
  }

  // --- Pupils (zero real names on server) ---
  const classPupilsMatch = /^\/api\/school\/staff\/classes\/([^/]+)\/pupils$/.exec(url.pathname);
  if (classPupilsMatch && request.method === "GET") {
    const classId = classPupilsMatch[1];
    if (!canAccessClass(staff, classId)) {
      return noStoreJson({ error: "You do not have access to this class." }, 403);
    }
    const rows = sql
      .exec<{
        id: string;
        handle: string;
        class_id: string;
        year_group: number;
        pin_type: string;
        active: number;
        created_at: number;
        calm_mode: number | null;
      }>(
        `SELECT p.id, p.handle, p.class_id, p.year_group, p.pin_type, p.active, p.created_at, pr.calm_mode
         FROM pupils p
         LEFT JOIN pupil_prefs pr ON pr.pupil_id = p.id
         WHERE p.class_id = ?
         ORDER BY p.created_at ASC, p.handle ASC`,
        classId
      )
      .toArray();
    return noStoreJson({
      pupils: rows.map((p) => ({
        id: p.id,
        handle: p.handle,
        classId: p.class_id,
        yearGroup: Number(p.year_group),
        pinType: p.pin_type === "word" ? "word" : "picture",
        active: Number(p.active) === 1,
        calmMode: Number(p.calm_mode ?? 0) === 1,
        createdAt: p.created_at,
      })),
    });
  }

  const bulkPupilsMatch = /^\/api\/school\/staff\/classes\/([^/]+)\/pupils\/bulk$/.exec(
    url.pathname
  );
  if (bulkPupilsMatch && request.method === "POST") {
    const classId = bulkPupilsMatch[1];
    if (!canEditClassPupils(staff, classId)) {
      return noStoreJson({ error: "You cannot add pupils to this class." }, 403);
    }
    const cls = sql
      .exec<{ id: string; year_group: number }>(
        "SELECT id, year_group FROM classes WHERE id = ? AND archived = 0",
        classId
      )
      .toArray();
    if (cls.length === 0) return noStoreJson({ error: "Class not found." }, 404);

    const body = await readJsonBody<{ count?: unknown; pinType?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    const count = Number(body.count);
    const pinType: "picture" | "word" = body.pinType === "word" ? "word" : "picture";
    if (!Number.isInteger(count) || count < 1 || count > 60) {
      return noStoreJson({ error: "count must be an integer between 1 and 60." }, 400);
    }

    const maxPupilsHeader = Number(request.headers.get("X-School-Max-Pupils") ?? "600");
    const maxPupils =
      Number.isInteger(maxPupilsHeader) && maxPupilsHeader > 0 ? maxPupilsHeader : 600;
    const activeCount = countTable(sql, "SELECT COUNT(*) AS cnt FROM pupils WHERE active = 1");
    if (activeCount + count > maxPupils) {
      return noStoreJson(
        { error: `Adding ${count} pupils exceeds your school limit (${maxPupils}).` },
        400
      );
    }

    const existingHandles = sql
      .exec<{ handle: string }>("SELECT handle FROM pupils")
      .toArray()
      .map((r) => r.handle);
    const newHandles = generateUniqueHandles(count, existingHandles);
    const now = Date.now();
    const yearGroup = Number(cls[0].year_group);
    const created = [];

    for (const handle of newHandles) {
      const id = crypto.randomUUID();
      const initialPin =
        pinType === "word" ? generateRandomWordPin() : generateRandomPicturePin();
      const pinHash = await hashSecret(initialPin, iterations);
      sql.exec(
        "INSERT INTO pupils (id, handle, class_id, year_group, pin_type, pin_hash, active, failed_attempts, locked_until, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, 0, 0, ?)",
        id,
        handle,
        classId,
        yearGroup,
        pinType,
        pinHash,
        now
      );
      created.push({ id, handle, classId, yearGroup, pinType, initialPin });
    }
    return noStoreJson({ created }, 201);
  }

  const resetPinMatch = /^\/api\/school\/staff\/pupils\/([^/]+)\/reset-pin$/.exec(url.pathname);
  if (resetPinMatch && request.method === "POST") {
    const pupilId = resetPinMatch[1];
    const rows = sql
      .exec<{ id: string; handle: string; class_id: string; pin_type: string }>(
        "SELECT id, handle, class_id, pin_type FROM pupils WHERE id = ?",
        pupilId
      )
      .toArray();
    if (rows.length === 0) return noStoreJson({ error: "Pupil not found." }, 404);
    const pupil = rows[0];
    if (!canEditClassPupils(staff, pupil.class_id)) {
      return noStoreJson({ error: "You cannot reset PINs for this class." }, 403);
    }

    const body = await readJsonBody<{ pinType?: unknown }>(request);
    const pinType: "picture" | "word" =
      body?.pinType === "word" || body?.pinType === "picture"
        ? body.pinType
        : pupil.pin_type === "word"
          ? "word"
          : "picture";
    const newPin = pinType === "word" ? generateRandomWordPin() : generateRandomPicturePin();
    const pinHash = await hashSecret(newPin, iterations);
    sql.exec(
      "UPDATE pupils SET pin_type = ?, pin_hash = ?, failed_attempts = 0, locked_until = 0 WHERE id = ?",
      pinType,
      pinHash,
      pupil.id
    );
    return noStoreJson({ id: pupil.id, handle: pupil.handle, pinType, newPin });
  }

  const pupilPatchMatch = /^\/api\/school\/staff\/pupils\/([^/]+)$/.exec(url.pathname);
  if (pupilPatchMatch && request.method === "PATCH") {
    const pupilId = pupilPatchMatch[1];
    const rows = sql
      .exec<{ id: string; class_id: string; year_group: number; active: number }>(
        "SELECT id, class_id, year_group, active FROM pupils WHERE id = ?",
        pupilId
      )
      .toArray();
    if (rows.length === 0) return noStoreJson({ error: "Pupil not found." }, 404);
    const pupil = rows[0];
    if (!canEditClassPupils(staff, pupil.class_id)) {
      return noStoreJson({ error: "You cannot edit pupils in this class." }, 403);
    }

    const body = await readJsonBody<{ active?: unknown; classId?: unknown; calmMode?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    let nextClassId = pupil.class_id;
    let nextYearGroup = Number(pupil.year_group);
    if (typeof body.classId === "string" && body.classId !== pupil.class_id) {
      if (!canEditClassPupils(staff, body.classId)) {
        return noStoreJson({ error: "You cannot move pupils into that class." }, 403);
      }
      const target = sql
        .exec<{ id: string; year_group: number }>(
          "SELECT id, year_group FROM classes WHERE id = ? AND archived = 0",
          body.classId
        )
        .toArray();
      if (target.length === 0) return noStoreJson({ error: "Target class not found." }, 404);
      nextClassId = target[0].id;
      nextYearGroup = Number(target[0].year_group);
    }
    const nextActive =
      body.active === undefined ? Number(pupil.active) === 1 : Boolean(body.active);

    sql.exec(
      "UPDATE pupils SET class_id = ?, year_group = ?, active = ? WHERE id = ?",
      nextClassId,
      nextYearGroup,
      nextActive ? 1 : 0,
      pupilId
    );

    if (typeof body.calmMode === "boolean") {
      sql.exec(
        `INSERT INTO pupil_prefs (pupil_id, calm_mode, unlocked_stickers_json, updated_at)
         VALUES (?, ?, '[]', ?)
         ON CONFLICT(pupil_id) DO UPDATE SET
           calm_mode = excluded.calm_mode,
           updated_at = excluded.updated_at`,
        pupilId,
        body.calmMode ? 1 : 0,
        Date.now()
      );
    }

    const prefRow = sql
      .exec<{ calm_mode: number }>("SELECT calm_mode FROM pupil_prefs WHERE pupil_id = ?", pupilId)
      .toArray()[0];

    return noStoreJson({
      ok: true,
      id: pupilId,
      classId: nextClassId,
      yearGroup: nextYearGroup,
      active: nextActive,
      calmMode: Number(prefRow?.calm_mode ?? 0) === 1,
    });
  }

  // --- Option B E2EE Roster Vault (opaque ciphertext only) ---
  if (url.pathname === "/api/school/staff/vault" && request.method === "GET") {
    const rows = sql
      .exec<{ version: number; payload_json: string; updated_at: number; updated_by: string }>(
        "SELECT version, payload_json, updated_at, updated_by FROM roster_vault WHERE id = 1"
      )
      .toArray();
    if (rows.length === 0) {
      return noStoreJson({ version: 0, payload: null });
    }
    return noStoreJson({
      version: Number(rows[0].version),
      payload: JSON.parse(rows[0].payload_json),
      updatedAt: rows[0].updated_at,
      updatedBy: rows[0].updated_by,
    });
  }

  if (url.pathname === "/api/school/staff/vault" && request.method === "PUT") {
    if (staff.role === "slt") {
      return noStoreJson({ error: "SLT role has read-only access to the name vault." }, 403);
    }
    const body = await readJsonBody<{ expectedVersion?: unknown; payload?: unknown }>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);
    const expectedVersion = Number(body.expectedVersion);
    if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
      return noStoreJson({ error: "expectedVersion must be a non-negative integer." }, 400);
    }
    if (!isValidVaultPayload(body.payload)) {
      return noStoreJson({ error: "Invalid encrypted vault payload format." }, 400);
    }
    const payloadJson = JSON.stringify(body.payload);
    if (payloadJson.length > MAX_VAULT_BYTES) {
      return noStoreJson({ error: "Encrypted vault payload exceeds maximum size." }, 400);
    }

    const existing = sql
      .exec<{ version: number }>("SELECT version FROM roster_vault WHERE id = 1")
      .toArray();
    const currentVersion = existing.length > 0 ? Number(existing[0].version) : 0;
    if (expectedVersion !== currentVersion) {
      return noStoreJson(
        { error: "Name vault was updated by another teacher. Reload and try again." },
        409
      );
    }

    const nextVersion = currentVersion + 1;
    sql.exec(
      "INSERT INTO roster_vault (id, version, payload_json, updated_at, updated_by) VALUES (1, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET version = excluded.version, payload_json = excluded.payload_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by",
      nextVersion,
      payloadJson,
      Date.now(),
      staff.email
    );
    return noStoreJson({ version: nextVersion });
  }

  return null;
}
