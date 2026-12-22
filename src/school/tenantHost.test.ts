import { describe, expect, it } from "vitest";
import {
  buildSchoolOrigin,
  isAdminHost,
  isLocalHost,
  isPublicLearnHost,
  isValidSchoolCode,
  normalizeAuthModes,
  parseSchoolCodeFromHost,
} from "./tenantHost";

describe("tenantHost", () => {
  it("parses valid 4- to 7-digit school/URN subdomains (case-insensitive, with optional port)", () => {
    expect(parseSchoolCodeFromHost("learn-0123.splive.uk")).toBe("0123");
    expect(parseSchoolCodeFromHost("learn-48291.splive.uk")).toBe("48291");
    expect(parseSchoolCodeFromHost("LEARN-134567.SPLIVE.UK")).toBe("134567");
    expect(parseSchoolCodeFromHost("learn-5241234.splive.uk")).toBe("5241234");
    expect(parseSchoolCodeFromHost("learn-0420.splive.uk:443")).toBe("0420");
    expect(buildSchoolOrigin("134567")).toBe("https://learn-134567.splive.uk");
  });

  it("rejects non-school, nested, malformed, and lookalike hostnames", () => {
    expect(parseSchoolCodeFromHost("learn.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("learn-admin.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("learn-abc.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("learn-123.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("learn-12345678.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("0123.schools.splive.uk")).toBeNull();
    expect(parseSchoolCodeFromHost("learn-0123.splive.uk.evil.com")).toBeNull();
    expect(parseSchoolCodeFromHost("splive.uk")).toBeNull();
  });

  it("validates public, admin, local hosts and school codes", () => {
    expect(isPublicLearnHost("learn.splive.uk")).toBe(true);
    expect(isPublicLearnHost("LEARN.SPLIVE.UK:443")).toBe(true);
    expect(isPublicLearnHost("learn-0123.splive.uk")).toBe(false);

    expect(isAdminHost("learn-admin.splive.uk")).toBe(true);
    expect(isAdminHost("learn.splive.uk")).toBe(false);

    expect(isLocalHost("localhost:5173")).toBe(true);
    expect(isLocalHost("127.0.0.1:8787")).toBe(true);
    expect(isLocalHost("learn-0123.splive.uk")).toBe(false);

    expect(isValidSchoolCode("0123")).toBe(true);
    expect(isValidSchoolCode("48291")).toBe(true);
    expect(isValidSchoolCode("134567")).toBe(true);
    expect(isValidSchoolCode("5241234")).toBe(true);
    expect(isValidSchoolCode("123")).toBe(false);
    expect(isValidSchoolCode("12345678")).toBe(false);
    expect(isValidSchoolCode("012a")).toBe(false);
  });

  it("deduplicates and filters staff auth modes", () => {
    expect(normalizeAuthModes(["local", "microsoft", "local", "invalid", 42])).toEqual([
      "local",
      "microsoft",
    ]);
    expect(normalizeAuthModes(["google", "local"])).toEqual(["google", "local"]);
    expect(normalizeAuthModes([])).toEqual([]);
    expect(normalizeAuthModes("local")).toEqual([]);
  });
});
