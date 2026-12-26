import type { FeatureFlags } from "../school/featureFlags";
import type { SchoolStatus, StaffAuthMode } from "../school/tenantHost";
import type { PilotHealthResult } from "./pilotHealth";

export type AdminView = "overview" | "schools" | "mats" | "demo" | "new" | "audit";
export type StatusFilter = "all" | "pilot" | "active" | "suspended";
export type ThemePreference = "light" | "dark" | "system";

export interface MatRecord {
  id: string;
  name: string;
  notes: string | null;
  schoolCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface MatRollup extends MatRecord {
  activePupilCount: number;
  activePupils7d: number;
  rounds7d: number;
  atRiskCount: number;
  attentionCount: number;
}

export interface SchoolDiagnostics {
  code: string;
  checkedAt: number;
  latencyMs: number;
  schemaOk: boolean;
  missingTables: string[];
  tableCounts: Record<string, number>;
  activeLockouts: number;
  dpaAccepted: boolean;
  dpaVersion: string | null;
  ssoConfigured: {
    entraTenantId: boolean;
    googleHostedDomain: boolean;
    allowedDomainCount: number;
  };
  authModes: StaffAuthMode[];
  featureFlags: FeatureFlags;
  recentAuditActions: Array<{
    action: string;
    actorType: string;
    createdAt: number;
  }>;
}

export interface PublicMetricsDailyPoint {
  day: string;
  visits: number;
  rounds: number;
  questions: number;
}

export interface PublicMetricsData {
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
  topAppsToday: Array<{ app: string; visits: number }>;
  updatedAt: number;
}

export interface AdminOverviewSchoolRow {
  code: string;
  status: SchoolStatus;
  portalUrl: string;
  maxPupils: number;
  dpaAccepted: boolean;
  activePupilCount: number;
  livePupilCount: number;
  activePupils7d: number;
  activeStaffCount: number;
  classCount: number;
  rounds7d: number;
  totalQuestions: number;
  hasRosterVault: boolean;
  reachable: boolean;
  matId?: string | null;
  displayName?: string | null;
  pilotExpiresAt?: number | null;
  featureFlags?: FeatureFlags;
  health?: PilotHealthResult;
}

export interface AdminOverviewData {
  publicMetrics: PublicMetricsData | null;
  network: {
    schoolsTotal: number;
    schoolsActive: number;
    schoolsPilot: number;
    schoolsSuspended: number;
    dpaAccepted: number;
    dpaPending: number;
    totalStudents: number;
    liveStudentsNow: number;
    activeStudents7d: number;
    totalStaff: number;
    totalClasses: number;
    schoolRounds7d: number;
    schoolQuestionsTotal: number;
    vaultsConfigured: number;
    atRiskSchools?: number;
    attentionSchools?: number;
  };
  mats?: MatRollup[];
  schools: AdminOverviewSchoolRow[];
  updatedAt: number;
}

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
  matId: string | null;
  displayName: string | null;
  pilotExpiresAt: number | null;
  featureFlags: FeatureFlags;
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

export interface DemoCredentialsBanner {
  code: string;
  portalUrl: string;
  staffUrl: string;
  adminLogin: { email: string; password: string; role: string };
  teacherLogin: { email: string; password: string; role: string; classLabel: string };
  vaultPassphrase: string;
  recoveryKey: string;
  samplePupil: {
    displayName: string;
    classLabel: string;
    handle: string;
    pinType: string;
    pin: string;
  };
  counts: { classes: number; pupils: number; batches: number };
}

export interface DemoPackRecord extends DemoCredentialsBanner {
  createdAt: number;
  createdBy: string;
}

export function formatDemoPackText(demo: DemoCredentialsBanner): string {
  return [
    `SPLive Pilot School ${demo.code}`,
    `Staff Portal: ${demo.staffUrl}`,
    `Admin Login (Whole School): ${demo.adminLogin.email} / ${demo.adminLogin.password}`,
    `Teacher Login (${demo.teacherLogin.classLabel}): ${demo.teacherLogin.email} / ${demo.teacherLogin.password}`,
    `Name Vault Passphrase: ${demo.vaultPassphrase}`,
    `Recovery Key: ${demo.recoveryKey}`,
    `Pupil Portal: ${demo.portalUrl}`,
    `Sample Pupil (${demo.samplePupil.displayName}, ${demo.samplePupil.classLabel}): ${demo.samplePupil.handle} / ${demo.samplePupil.pin}`,
  ].join("\n");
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
