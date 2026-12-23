import { describe, expect, it } from "vitest";
import {
  DEFAULT_SCHOOL_SETTINGS,
  addDaysIso,
  canEditSchoolSettings,
  getLondonParts,
  getMondayIso,
  inferTenantAttemptContext,
  isBonusWindowActive,
  isWeekFullyHoliday,
  shiftMondayWeekIso,
  type SchoolSettings,
} from "../../worker/schools/tenantCalendar";

describe("tenantCalendar (Europe/London, Monday-first UK weeks)", () => {
  it("always aligns any weekday or weekend to its preceding Monday", () => {
    // 2026-12-23 is Wednesday
    expect(getMondayIso("2026-12-23")).toBe("2026-12-21");
    // 2026-12-21 is Monday
    expect(getMondayIso("2026-12-21")).toBe("2026-12-21");
    // 2026-12-27 is Sunday -> belongs to Mon 2026-12-21
    expect(getMondayIso("2026-12-27")).toBe("2026-12-21");
    // 2026-12-28 is next Monday
    expect(getMondayIso("2026-12-28")).toBe("2026-12-28");
  });

  it("handles GMT vs BST transitions in Europe/London accurately", () => {
    // Winter GMT: 2026-01-14T15:30:00Z -> 15:30 London (school hours)
    const winterMs = Date.parse("2026-01-14T15:30:00Z");
    const winter = getLondonParts(winterMs);
    expect(winter.hour).toBe(15);
    expect(winter.minute).toBe(30);
    expect(inferTenantAttemptContext(winterMs, DEFAULT_SCHOOL_SETTINGS)).toBe("school");

    // Summer BST: 2026-07-14T15:30:00Z -> 16:30 London (after 15:45 -> home!)
    const summerMs = Date.parse("2026-07-14T15:30:00Z");
    const summer = getLondonParts(summerMs);
    expect(summer.hour).toBe(16);
    expect(summer.minute).toBe(30);
    expect(inferTenantAttemptContext(summerMs, DEFAULT_SCHOOL_SETTINGS)).toBe("home");
  });

  it("classifies configured holiday blocks and weekends as home", () => {
    const settings: SchoolSettings = {
      ...DEFAULT_SCHOOL_SETTINGS,
      holidays: [
        { id: "ht1", label: "Feb Half-Term", startIso: "2026-02-16", endIso: "2026-02-20" },
      ],
    };
    const holidayMidday = Date.parse("2026-02-18T10:30:00Z");
    expect(inferTenantAttemptContext(holidayMidday, settings)).toBe("home");
    expect(isWeekFullyHoliday("2026-02-16", settings.holidays)).toBe(true);
    expect(isWeekFullyHoliday("2026-02-09", settings.holidays)).toBe(false);

    // Saturday morning -> home
    const satMorning = Date.parse("2026-02-14T10:00:00Z");
    expect(inferTenantAttemptContext(satMorning, settings)).toBe("home");
  });

  it("shifts spelling weeks forward and back while skipping holiday weeks", () => {
    const holidays = [
      { id: "ht1", label: "Feb Half-Term", startIso: "2026-02-16", endIso: "2026-02-20" },
    ];
    expect(shiftMondayWeekIso("2026-02-09", 1, holidays)).toBe("2026-02-23");
    expect(shiftMondayWeekIso("2026-02-23", -1, holidays)).toBe("2026-02-09");
    expect(addDaysIso("2026-02-09", 7)).toBe("2026-02-16");
  });

  it("evaluates 3–5pm UK bonus window, class boost, and 1st-weekend bonus", () => {
    const windowMs = Date.parse("2026-01-14T15:30:00Z"); // Wed 15:30 GMT
    expect(isBonusWindowActive(windowMs, DEFAULT_SCHOOL_SETTINGS, null)).toEqual({
      active: true,
      source: "window",
    });

    const morningMs = Date.parse("2026-01-14T10:00:00Z"); // Wed 10:00 GMT
    expect(isBonusWindowActive(morningMs, DEFAULT_SCHOOL_SETTINGS, null)).toEqual({
      active: false,
      source: null,
    });
    expect(isBonusWindowActive(morningMs, DEFAULT_SCHOOL_SETTINGS, morningMs + 60_000)).toEqual({
      active: true,
      source: "class_boost",
    });

    // 2026-01-03 is the 1st Saturday of Jan 2026
    const firstSatMs = Date.parse("2026-01-03T11:00:00Z");
    expect(isBonusWindowActive(firstSatMs, DEFAULT_SCHOOL_SETTINGS, null)).toEqual({
      active: true,
      source: "weekend",
    });
  });

  it("restricts school settings editing strictly to admin and slt", () => {
    expect(canEditSchoolSettings({ role: "admin" })).toBe(true);
    expect(canEditSchoolSettings({ role: "slt" })).toBe(true);
    expect(canEditSchoolSettings({ role: "teacher" })).toBe(false);
  });
});
