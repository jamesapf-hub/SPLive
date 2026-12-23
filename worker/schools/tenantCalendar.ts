import {
  cloneDefaultCurriculum,
  normalizeCurriculum,
  type SchoolCurriculumMap,
} from "../../src/explore/curriculumConfig";
import { getMeta, setMeta, type AuthenticatedStaff, type SqlAdapter } from "./tenantSchema";

export interface HolidayBlock {
  id: string;
  label: string;
  startIso: string; // YYYY-MM-DD inclusive
  endIso: string;   // YYYY-MM-DD inclusive
}

export interface BonusWindowSettings {
  enabled: boolean;
  startMins: number;          // minutes since midnight Europe/London (default 900 = 15:00)
  endMins: number;            // minutes since midnight Europe/London (default 1020 = 17:00)
  dailyBoostCap: number;      // max boosted sessions/day (default 4)
  firstWeekendEnabled: boolean;
}

export interface FarmSettings {
  quietModeEnabled: boolean;
  quietModeUnlockAfterRounds: number; // default 1
  farmDailyCapMins: number;           // default 20; 0 = unlimited
  allowGrownupExtension: boolean;     // default true (home only)
}

export interface SchoolSettings {
  timezone: "Europe/London";
  schoolName: string;
  schoolStartMins: number; // default 495 (08:15)
  schoolEndMins: number;   // default 945 (15:45)
  holidays: HolidayBlock[];
  bonusWindow: BonusWindowSettings;
  farm: FarmSettings;
  curriculum: SchoolCurriculumMap;
}

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  timezone: "Europe/London",
  schoolName: "",
  schoolStartMins: 8 * 60 + 15,
  schoolEndMins: 15 * 60 + 45,
  holidays: [],
  bonusWindow: {
    enabled: true,
    startMins: 15 * 60,
    endMins: 17 * 60,
    dailyBoostCap: 4,
    firstWeekendEnabled: true,
  },
  farm: {
    quietModeEnabled: true,
    quietModeUnlockAfterRounds: 1,
    farmDailyCapMins: 20,
    allowGrownupExtension: true,
  },
  curriculum: cloneDefaultCurriculum(),
};

export interface LondonDateParts {
  year: number;
  month: number;   // 1..12
  day: number;     // 1..31
  weekday: number; // 1=Mon .. 7=Sun
  hour: number;    // 0..23
  minute: number;  // 0..59
  minsOfDay: number;
  dateIso: string;   // YYYY-MM-DD
  monthKey: string;  // YYYY-MM
  mondayIso: string; // YYYY-MM-DD (Monday of current UK week)
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

const LONDON_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function isValidIsoDate(raw: unknown): raw is string {
  if (typeof raw !== "string" || !ISO_DATE_RE.test(raw)) return false;
  const [y, m, d] = raw.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function addDaysIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

/** Strictly Monday-first UK week start ISO date (YYYY-MM-DD). */
export function getMondayIso(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const utcDay = dt.getUTCDay(); // 0=Sun..6=Sat
  const daysFromMonday = utcDay === 0 ? 6 : utcDay - 1;
  return addDaysIso(dateIso, -daysFromMonday);
}

export function getLondonParts(ms: number): LondonDateParts {
  const parts = LONDON_FORMATTER.formatToParts(new Date(ms));
  let year = 1970;
  let month = 1;
  let day = 1;
  let weekday = 1;
  let hour = 0;
  let minute = 0;

  for (const part of parts) {
    if (part.type === "year") year = Number(part.value);
    else if (part.type === "month") month = Number(part.value);
    else if (part.type === "day") day = Number(part.value);
    else if (part.type === "weekday") weekday = WEEKDAY_MAP[part.value] ?? 1;
    else if (part.type === "hour") hour = Number(part.value) % 24;
    else if (part.type === "minute") minute = Number(part.value);
  }

  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const dateIso = `${year}-${mm}-${dd}`;
  return {
    year,
    month,
    day,
    weekday,
    hour,
    minute,
    minsOfDay: hour * 60 + minute,
    dateIso,
    monthKey: `${year}-${mm}`,
    mondayIso: getMondayIso(dateIso),
  };
}

export function isDateInHolidays(dateIso: string, holidays: readonly HolidayBlock[]): boolean {
  for (const block of holidays) {
    if (dateIso >= block.startIso && dateIso <= block.endIso) return true;
  }
  return false;
}

/** True when all 5 Mon–Fri school days of the given Monday week fall inside holiday blocks. */
export function isWeekFullyHoliday(mondayIso: string, holidays: readonly HolidayBlock[]): boolean {
  if (holidays.length === 0) return false;
  for (let i = 0; i < 5; i += 1) {
    if (!isDateInHolidays(addDaysIso(mondayIso, i), holidays)) return false;
  }
  return true;
}

/** True when the given date falls on the first Saturday or Sunday of its calendar month. */
export function isFirstWeekendOfMonth(parts: LondonDateParts): boolean {
  return (parts.weekday === 6 || parts.weekday === 7) && parts.day <= 7;
}

/** Shifts a Monday ISO week forward/back by 1 school week, skipping fully-holiday weeks. */
export function shiftMondayWeekIso(
  weekStartIso: string,
  delta: 1 | -1,
  holidays: readonly HolidayBlock[]
): string {
  let cursor = getMondayIso(weekStartIso);
  for (let step = 0; step < 52; step += 1) {
    cursor = addDaysIso(cursor, delta * 7);
    if (!isWeekFullyHoliday(cursor, holidays)) {
      return cursor;
    }
  }
  return addDaysIso(getMondayIso(weekStartIso), delta * 7);
}

/** Authoritative Europe/London school-hours & holiday-aware In-School vs Home classification. */
export function inferTenantAttemptContext(
  ms: number,
  settings: SchoolSettings
): "school" | "home" {
  const parts = getLondonParts(ms);
  if (parts.weekday === 6 || parts.weekday === 7) return "home";
  if (isDateInHolidays(parts.dateIso, settings.holidays)) return "home";
  if (parts.minsOfDay >= settings.schoolStartMins && parts.minsOfDay <= settings.schoolEndMins) {
    return "school";
  }
  return "home";
}

export function isBonusWindowActive(
  ms: number,
  settings: SchoolSettings,
  classBoostUntil: number | null
): { active: boolean; source: "window" | "class_boost" | "weekend" | null } {
  if (classBoostUntil !== null && classBoostUntil > ms) {
    return { active: true, source: "class_boost" };
  }
  if (!settings.bonusWindow.enabled) {
    return { active: false, source: null };
  }
  const parts = getLondonParts(ms);
  if (settings.bonusWindow.firstWeekendEnabled && isFirstWeekendOfMonth(parts)) {
    return { active: true, source: "weekend" };
  }
  if (
    parts.minsOfDay >= settings.bonusWindow.startMins &&
    parts.minsOfDay < settings.bonusWindow.endMins
  ) {
    return { active: true, source: "window" };
  }
  return { active: false, source: null };
}

export function canEditSchoolSettings(staff: Pick<AuthenticatedStaff, "role">): boolean {
  return staff.role === "admin" || staff.role === "slt";
}

export function cloneDefaultSchoolSettings(): SchoolSettings {
  return {
    timezone: "Europe/London",
    schoolName: "",
    schoolStartMins: DEFAULT_SCHOOL_SETTINGS.schoolStartMins,
    schoolEndMins: DEFAULT_SCHOOL_SETTINGS.schoolEndMins,
    holidays: [],
    bonusWindow: { ...DEFAULT_SCHOOL_SETTINGS.bonusWindow },
    farm: { ...DEFAULT_SCHOOL_SETTINGS.farm },
    curriculum: cloneDefaultCurriculum(),
  };
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeSchoolSettings(raw: unknown): SchoolSettings {
  const base = cloneDefaultSchoolSettings();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.schoolName === "string") {
    base.schoolName = obj.schoolName.trim().slice(0, 80);
  }

  const startMins = clampInt(obj.schoolStartMins, 0, 1438, base.schoolStartMins);
  const endMins = clampInt(obj.schoolEndMins, startMins + 1, 1439, base.schoolEndMins);
  base.schoolStartMins = startMins;
  base.schoolEndMins = endMins;

  if (Array.isArray(obj.holidays)) {
    const out: HolidayBlock[] = [];
    for (const h of obj.holidays.slice(0, 40)) {
      if (!h || typeof h !== "object" || Array.isArray(h)) continue;
      const item = h as Record<string, unknown>;
      const startIso = item.startIso;
      const endIso = item.endIso;
      if (!isValidIsoDate(startIso) || !isValidIsoDate(endIso) || endIso < startIso) continue;
      const label =
        typeof item.label === "string" && item.label.trim()
          ? item.label.trim().slice(0, 60)
          : "School Holiday";
      const id =
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim().slice(0, 48)
          : `${startIso}_${endIso}`;
      out.push({ id, label, startIso, endIso });
    }
    out.sort((a, b) => a.startIso.localeCompare(b.startIso));
    base.holidays = out;
  }

  if (obj.bonusWindow && typeof obj.bonusWindow === "object" && !Array.isArray(obj.bonusWindow)) {
    const bw = obj.bonusWindow as Record<string, unknown>;
    const bwStart = clampInt(bw.startMins, 0, 1438, base.bonusWindow.startMins);
    const bwEnd = clampInt(bw.endMins, bwStart + 1, 1439, base.bonusWindow.endMins);
    base.bonusWindow = {
      enabled: bw.enabled !== false,
      startMins: bwStart,
      endMins: bwEnd,
      dailyBoostCap: clampInt(bw.dailyBoostCap, 1, 20, base.bonusWindow.dailyBoostCap),
      firstWeekendEnabled: bw.firstWeekendEnabled !== false,
    };
  }

  if (obj.farm && typeof obj.farm === "object" && !Array.isArray(obj.farm)) {
    const fm = obj.farm as Record<string, unknown>;
    base.farm = {
      quietModeEnabled: fm.quietModeEnabled !== false,
      quietModeUnlockAfterRounds: clampInt(
        fm.quietModeUnlockAfterRounds,
        0,
        10,
        base.farm.quietModeUnlockAfterRounds
      ),
      farmDailyCapMins: clampInt(fm.farmDailyCapMins, 0, 180, base.farm.farmDailyCapMins),
      allowGrownupExtension: fm.allowGrownupExtension !== false,
    };
  }

  base.curriculum = normalizeCurriculum(obj.curriculum);

  return base;
}

export function readSchoolSettings(sql: SqlAdapter): SchoolSettings {
  const raw = getMeta(sql, "school_settings_json");
  if (!raw) return cloneDefaultSchoolSettings();
  try {
    return normalizeSchoolSettings(JSON.parse(raw));
  } catch {
    return cloneDefaultSchoolSettings();
  }
}

export function writeSchoolSettings(sql: SqlAdapter, settings: SchoolSettings): void {
  setMeta(sql, "school_settings_json", JSON.stringify(settings));
}

export function formatMinsAsTime(mins: number): string {
  const clamped = Math.min(1439, Math.max(0, Math.round(mins)));
  const hh = String(Math.floor(clamped / 60)).padStart(2, "0");
  const mm = String(clamped % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}
