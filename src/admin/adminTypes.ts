import type { SchoolStatus, StaffAuthMode } from "../school/tenantHost";

export type AdminView = "schools" | "new" | "audit";
export type StatusFilter = "all" | "pilot" | "active" | "suspended";
export type ThemePreference = "light" | "dark" | "system";

export interface SchoolRecord {
  code: string;
  status: SchoolStatus;
  authModes: StaffAuthMode[];
  maxPupils: number;
  dpaVersion: string | null;
  dpaAcceptedAt: number | null;
  dpaAcceptedBy: string | null;
  createdAt: number;
  updatedAt: number;
  deleteAfter: number | null;
  portalUrl: string;
}

export interface AuditEntry {
  id: string;
  actor_email: string;
  action: string;
  school_code: string;
  details_json: string | null;
  created_at: number;
}

export interface SchoolSummary {
  code: string;
  initialized: boolean;
  dpaAccepted: boolean;
  dpaAcceptedAt: number | null;
  staffCount: number;
  activeStaffCount: number;
  classCount: number;
  activePupilCount: number;
  hasRosterVault: boolean;
  authModes: StaffAuthMode[];
}

export interface SetupLinkBanner {
  code: string;
  setupUrl: string;
  expiresAt: number;
  label?: string;
}

export const AUTH_MODE_LABELS: Record<StaffAuthMode, string> = {
  local: "School User List",
  microsoft: "Microsoft 365 SSO",
  google: "Google Workspace SSO",
};

export function formatDateTime(ms: number | null): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTimeOnly(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function getGreetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function deriveDisplayName(email: string): string {
  const clean = email.trim().toLowerCase();
  if (!clean) return "Operator";
  if (clean === "breakglass@splive.internal") return "Break-Glass";
  const localPart = clean.split("@")[0] ?? "";
  const firstToken = localPart.split(/[._-]+/).find(Boolean);
  if (!firstToken) return "Operator";
  return firstToken.charAt(0).toUpperCase() + firstToken.slice(1);
}

export function deriveInitials(email: string): string {
  const clean = email.trim().toLowerCase();
  if (!clean) return "OP";
  if (clean === "breakglass@splive.internal") return "BG";
  const localPart = clean.split("@")[0] ?? "";
  const tokens = localPart.split(/[._-]+/).filter(Boolean);
  if (tokens.length >= 2) {
    return `${tokens[0][0]}${tokens[tokens.length - 1][0]}`.toUpperCase();
  }
  if (tokens.length === 1) {
    return tokens[0].slice(0, 2).toUpperCase();
  }
  return "OP";
}

export function isPlainPrimaryClick(event: React.MouseEvent<HTMLAnchorElement>): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}
