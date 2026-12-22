export type SchoolStatus = "pilot" | "active" | "suspended" | "pending_delete";

export type StaffAuthMode = "local" | "microsoft" | "google";

export const ALL_STAFF_AUTH_MODES: readonly StaffAuthMode[] = [
  "local",
  "microsoft",
  "google",
] as const;

const VALID_AUTH_MODE_SET = new Set<string>(ALL_STAFF_AUTH_MODES);
const SCHOOL_CODE_RE = /^\d{4,7}$/;
const SCHOOL_HOST_RE = /^learn-(\d{4,7})\.splive\.uk$/;

function stripPort(hostname: string): string {
  return hostname.trim().toLowerCase().replace(/:\d+$/, "");
}

export function isValidSchoolCode(code: string): boolean {
  return SCHOOL_CODE_RE.test(code.trim());
}

export function parseSchoolCodeFromHost(hostname: string): string | null {
  const host = stripPort(hostname);
  const match = SCHOOL_HOST_RE.exec(host);
  return match ? match[1] : null;
}

export function isPublicLearnHost(hostname: string): boolean {
  return stripPort(hostname) === "learn.splive.uk";
}

export const AUTH_BROKER_ORIGIN = "https://auth.splive.uk";

export function isAdminHost(hostname: string): boolean {
  return stripPort(hostname) === "learn-admin.splive.uk";
}

export function isAuthBrokerHost(hostname: string): boolean {
  return stripPort(hostname) === "auth.splive.uk";
}

export function isLocalHost(hostname: string): boolean {
  const host = stripPort(hostname);
  return host === "localhost" || host === "127.0.0.1";
}

export function buildSchoolOrigin(code: string): string {
  return `https://learn-${code}.splive.uk`;
}

/**
 * Deduplicates and validates staff authentication modes.
 * Returns an empty array if input contains no valid modes so callers can
 * either reject invalid payloads or apply an explicit default.
 */
export function normalizeAuthModes(input: unknown): StaffAuthMode[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<StaffAuthMode>();
  const out: StaffAuthMode[] = [];
  for (const item of input) {
    if (typeof item === "string" && VALID_AUTH_MODE_SET.has(item)) {
      const mode = item as StaffAuthMode;
      if (!seen.has(mode)) {
        seen.add(mode);
        out.push(mode);
      }
    }
  }
  return out;
}
