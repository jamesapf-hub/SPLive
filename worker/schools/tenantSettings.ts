import {
  canEditSchoolSettings,
  getLondonParts,
  isValidIsoDate,
  normalizeSchoolSettings,
  readSchoolSettings,
  writeSchoolSettings,
  type SchoolSettings,
} from "./tenantCalendar";
import {
  getMeta,
  noStoreJson,
  readJsonBody,
  setMeta,
  writeSchoolAudit,
  type AuthenticatedStaff,
  type SqlAdapter,
} from "./tenantSchema";

export const SCHOOL_LOGO_META_KEY = "school_logo_data_url";
export const SCHOOL_LOGO_UPDATED_META_KEY = "school_logo_updated_at";
const LOGO_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_LOGO_DATA_URL_LENGTH = 135_000;

export function getSchoolLogoMeta(sql: SqlAdapter): { hasLogo: boolean; logoUpdatedAt: number | null } {
  const dataUrl = getMeta(sql, SCHOOL_LOGO_META_KEY);
  const updatedRaw = Number(getMeta(sql, SCHOOL_LOGO_UPDATED_META_KEY) ?? "0");
  return {
    hasLogo: Boolean(dataUrl),
    logoUpdatedAt: dataUrl && Number.isFinite(updatedRaw) && updatedRaw > 0 ? updatedRaw : null,
  };
}

export function handleSchoolLogoGet(sql: SqlAdapter): Response {
  const dataUrl = getMeta(sql, SCHOOL_LOGO_META_KEY);
  if (!dataUrl) {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const match = LOGO_DATA_URL_RE.exec(dataUrl);
  if (!match) {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const mime = `image/${match[1]}`;
  const binaryStr = atob(match[2]);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i += 1) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": mime,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function validateSettingsPayload(body: Record<string, unknown>): {
  ok: true;
  settings: SchoolSettings;
} | { ok: false; error: string } {
  const startMins = Number(body.schoolStartMins);
  const endMins = Number(body.schoolEndMins);
  if (
    !Number.isFinite(startMins) ||
    !Number.isFinite(endMins) ||
    startMins < 0 ||
    endMins > 1439 ||
    startMins >= endMins
  ) {
    return { ok: false, error: "School start time must be earlier than end time." };
  }

  if (body.holidays !== undefined) {
    if (!Array.isArray(body.holidays)) {
      return { ok: false, error: "holidays must be an array." };
    }
    if (body.holidays.length > 40) {
      return { ok: false, error: "Maximum 40 holiday blocks allowed." };
    }
    for (const h of body.holidays) {
      if (!h || typeof h !== "object" || Array.isArray(h)) {
        return { ok: false, error: "Invalid holiday block." };
      }
      const item = h as Record<string, unknown>;
      if (!isValidIsoDate(item.startIso) || !isValidIsoDate(item.endIso)) {
        return { ok: false, error: "Holiday dates must use YYYY-MM-DD." };
      }
      if (item.endIso < item.startIso) {
        return { ok: false, error: "Holiday end date cannot be before start date." };
      }
    }
  }

  if (body.bonusWindow !== undefined) {
    if (!body.bonusWindow || typeof body.bonusWindow !== "object" || Array.isArray(body.bonusWindow)) {
      return { ok: false, error: "Invalid bonusWindow settings." };
    }
    const bw = body.bonusWindow as Record<string, unknown>;
    const bwStart = Number(bw.startMins);
    const bwEnd = Number(bw.endMins);
    if (!Number.isFinite(bwStart) || !Number.isFinite(bwEnd) || bwStart >= bwEnd) {
      return { ok: false, error: "Bonus window start time must be earlier than end time." };
    }
    const cap = Number(bw.dailyBoostCap);
    if (!Number.isFinite(cap) || cap < 1 || cap > 20) {
      return { ok: false, error: "Daily bonus session cap must be between 1 and 20." };
    }
  }

  if (body.farm !== undefined) {
    if (!body.farm || typeof body.farm !== "object" || Array.isArray(body.farm)) {
      return { ok: false, error: "Invalid farm settings." };
    }
    const fm = body.farm as Record<string, unknown>;
    const farmCap = Number(fm.farmDailyCapMins);
    if (!Number.isFinite(farmCap) || farmCap < 0 || farmCap > 180) {
      return { ok: false, error: "Farm daily cap must be between 0 (unlimited) and 180 minutes." };
    }
    const unlockAfter = Number(fm.quietModeUnlockAfterRounds);
    if (!Number.isFinite(unlockAfter) || unlockAfter < 0 || unlockAfter > 10) {
      return { ok: false, error: "Quiet mode unlock rounds must be between 0 and 10." };
    }
  }

  return { ok: true, settings: normalizeSchoolSettings(body) };
}

export async function handleSettingsRequest(
  request: Request,
  url: URL,
  sql: SqlAdapter,
  staff: AuthenticatedStaff
): Promise<Response | null> {
  if (url.pathname === "/api/school/staff/logo") {
    if (request.method === "PUT") {
      if (!canEditSchoolSettings(staff)) {
        return noStoreJson(
          { error: "Only School Admin or Headteacher/SLT accounts can update the school logo." },
          403
        );
      }
      const body = await readJsonBody<{ dataUrl?: unknown }>(request);
      if (!body || typeof body.dataUrl !== "string") {
        return noStoreJson({ error: "dataUrl is required." }, 400);
      }
      const dataUrl = body.dataUrl.trim();
      if (dataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
        return noStoreJson({ error: "Logo image is too large (max ~96 KB after resizing)." }, 400);
      }
      if (!LOGO_DATA_URL_RE.test(dataUrl)) {
        return noStoreJson(
          { error: "Only PNG, JPEG, or WebP images are allowed (SVG is blocked for security)." },
          400
        );
      }
      const now = Date.now();
      setMeta(sql, SCHOOL_LOGO_META_KEY, dataUrl);
      setMeta(sql, SCHOOL_LOGO_UPDATED_META_KEY, String(now));
      writeSchoolAudit(
        sql,
        staff.email,
        staff.isSupport ? "support" : "staff",
        "update_school_logo",
        { bytes: dataUrl.length }
      );
      return noStoreJson({ hasLogo: true, logoUpdatedAt: now });
    }

    if (request.method === "DELETE") {
      if (!canEditSchoolSettings(staff)) {
        return noStoreJson(
          { error: "Only School Admin or Headteacher/SLT accounts can remove the school logo." },
          403
        );
      }
      sql.exec("DELETE FROM school_meta WHERE key IN (?, ?)", SCHOOL_LOGO_META_KEY, SCHOOL_LOGO_UPDATED_META_KEY);
      writeSchoolAudit(
        sql,
        staff.email,
        staff.isSupport ? "support" : "staff",
        "remove_school_logo"
      );
      return noStoreJson({ hasLogo: false, logoUpdatedAt: null });
    }

    return noStoreJson({ error: "Method not allowed" }, 405);
  }

  if (url.pathname !== "/api/school/staff/settings") {
    return null;
  }

  if (request.method === "GET") {
    const settings = readSchoolSettings(sql);
    const london = getLondonParts(Date.now());
    const logoMeta = getSchoolLogoMeta(sql);
    return noStoreJson({
      settings,
      canEdit: canEditSchoolSettings(staff),
      londonTodayIso: london.dateIso,
      londonMondayIso: london.mondayIso,
      ...logoMeta,
    });
  }

  if (request.method === "PUT") {
    if (!canEditSchoolSettings(staff)) {
      return noStoreJson(
        { error: "Only School Admin or Headteacher/SLT accounts can update school settings." },
        403
      );
    }

    const body = await readJsonBody<Record<string, unknown>>(request);
    if (!body) return noStoreJson({ error: "Invalid JSON body." }, 400);

    const validated = validateSettingsPayload(body);
    if (!validated.ok) {
      return noStoreJson({ error: validated.error }, 400);
    }

    writeSchoolSettings(sql, validated.settings);
    writeSchoolAudit(
      sql,
      staff.email,
      staff.isSupport ? "support" : "staff",
      "update_school_settings",
      {
        schoolName: validated.settings.schoolName || null,
        holidays: validated.settings.holidays.length,
        farmDailyCapMins: validated.settings.farm.farmDailyCapMins,
        quietModeEnabled: validated.settings.farm.quietModeEnabled,
        bonusEnabled: validated.settings.bonusWindow.enabled,
      }
    );

    const london = getLondonParts(Date.now());
    const logoMeta = getSchoolLogoMeta(sql);
    return noStoreJson({
      settings: validated.settings,
      canEdit: true,
      londonTodayIso: london.dateIso,
      londonMondayIso: london.mondayIso,
      ...logoMeta,
    });
  }

  return noStoreJson({ error: "Method not allowed" }, 405);
}
