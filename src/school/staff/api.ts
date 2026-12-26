import type { EncryptedRosterVault } from "../cryptoVault";
import type { SchoolCurriculumMap } from "../../explore/curriculumConfig";
import type { FeatureFlags } from "../featureFlags";
import type { StaffAuthMode } from "../tenantHost";

export type StaffRole = "admin" | "slt" | "teacher";

export interface StaffProfile {
  id: string;
  email: string;
  role: StaffRole;
  authMethod: StaffAuthMode;
  mfaEnabled: boolean;
  classIds: string[];
  isSupport?: boolean;
  supportReason?: string;
  supportExpiresAt?: number;
}

export interface SsoPolicy {
  allowedDomains: string[];
  entraTenantId: string | null;
  googleHostedDomain: string | null;
  entraAdminGroupId: string | null;
  entraSltGroupId: string | null;
  entraTeacherGroupId: string | null;
}

export interface SchoolOverviewResponse {
  scope: "school" | "classes";
  totalStudents: number;
  liveStudentsNow: number;
  activeStudentsToday: number;
  activeStudents7d: number;
  totalClasses: number;
  totalStaff: number | null;
  roundsToday: number;
  rounds7d: number;
  totalRounds: number;
  questionsToday: number;
  totalQuestions: number;
  avgAccuracy7d: number | null;
  homeVsSchool7d: { schoolRounds: number; homeRounds: number };
  subjectBreakdown7d: Array<{
    subject: string;
    rounds: number;
    questions: number;
    accuracyPct: number | null;
  }>;
  classBreakdown: Array<{
    classId: string;
    label: string;
    yearGroup: number;
    students: number;
    active7d: number;
    rounds7d: number;
    accuracy7d: number | null;
  }>;
  last14Days: Array<{ day: string; rounds: number; questions: number }>;
  dpaAccepted: boolean;
  hasRosterVault: boolean;
  supportAccessActive: boolean;
}

export interface SchoolAuditEntry {
  id: string;
  actor_email: string;
  actor_type: string;
  action: string;
  details_json: string | null;
  created_at: number;
}

export interface SchoolContext {
  code: string;
  schoolName?: string;
  hasLogo?: boolean;
  logoUpdatedAt?: number | null;
  dpaAccepted: boolean;
  dpaVersion: string;
  authModes: StaffAuthMode[];
  featureFlags?: FeatureFlags;
  hasRosterVault: boolean;
}

export interface StaffAssignmentRecord {
  id: string;
  classId: string;
  title: string;
  subject: string;
  skillId: string;
  targetRounds: number;
  weekStartIso: string;
  dueIso: string | null;
  createdAt: number;
}

export interface AssignmentsResponse {
  assignments: StaffAssignmentRecord[];
  pupils: Array<{
    id: string;
    handle: string;
    progress: Record<string, { completed: number; target: number; done: boolean }>;
  }>;
}

export interface SltReportResponse {
  generatedAt: number;
  schoolCode: string;
  schoolName?: string;
  hasLogo?: boolean;
  logoUpdatedAt?: number | null;
  totalPupils: number;
  totalClasses: number;
  currentTerm: {
    activePupils: number;
    rounds: number;
    questions: number;
    accuracyPct: number | null;
    schoolRounds: number;
    homeRounds: number;
  };
  previousTerm: {
    activePupils: number;
    rounds: number;
    questions: number;
    accuracyPct: number | null;
    schoolRounds: number;
    homeRounds: number;
  };
  delta: {
    rounds: number;
    questions: number;
    accuracyPct: number | null;
    activePupils: number;
  };
  byYearGroup: Array<{
    yearGroup: number;
    pupils: number;
    activePupils: number;
    rounds: number;
    accuracyPct: number | null;
  }>;
  mtcReadiness: {
    attempts: number;
    accuracyPct: number | null;
    avgMs: number | null;
  };
  topStrengths: Array<{
    skillId: string;
    subject: string;
    yearGroup: number;
    attempts: number;
    accuracyPct: number;
  }>;
  priorityGaps: Array<{
    skillId: string;
    subject: string;
    yearGroup: number;
    attempts: number;
    accuracyPct: number;
  }>;
}

export interface SpellingPatternsResponse {
  days: number;
  totalErrors: number;
  patterns: Array<{
    patternKey: string;
    label: string;
    tip: string;
    count: number;
    sharePct: number;
    avgBackspaces: number;
    affectedPupils: number;
  }>;
}

export interface StaffUserRecord {
  id: string;
  email: string;
  role: StaffRole;
  authMethod: StaffAuthMode;
  mfaEnabled: boolean;
  active: boolean;
  hasPassword: boolean;
  classIds: string[];
  createdAt: number;
  lastLoginAt: number | null;
}

export interface ClassRecord {
  id: string;
  label: string;
  yearGroup: number;
  academicYear: string;
  archived: boolean;
  pupilCount: number;
  createdAt: number;
}

export interface PupilRecord {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  pinType: "picture" | "word";
  active: boolean;
  calmMode?: boolean;
  createdAt: number;
}

export interface CreatedPupilRecord {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  pinType: "picture" | "word";
  initialPin: string;
}

export interface InviteInfo {
  valid: boolean;
  role: StaffRole;
  email: string | null;
  dpaAccepted: boolean;
  dpaVersion: string;
  code: string;
  authModes: StaffAuthMode[];
}

export interface VaultStateResponse {
  version: number;
  payload: EncryptedRosterVault | null;
  updatedAt?: number;
  updatedBy?: string;
}

export type HeatmapStatus = "secure" | "developing" | "focus" | "insufficient";

export interface HeatmapCell {
  attempts: number;
  correct: number;
  pct: number | null;
  status: HeatmapStatus;
  lastAt: number;
}

export interface HeatmapSkillSummary {
  skillId: string;
  subject: string;
  yearGroup: number;
  totalAttempts: number;
  assessedPupils: number;
  classPct: number | null;
  status: HeatmapStatus;
  focusCount: number;
  developingCount: number;
  secureCount: number;
  insufficientCount: number;
}

export interface HeatmapPupilRow {
  id: string;
  handle: string;
  classId: string;
  yearGroup: number;
  cells: Record<string, HeatmapCell>;
}

export interface HeatmapResponse {
  classId: string;
  filters: { subject: string; context: string; days: string };
  skills: HeatmapSkillSummary[];
  pupils: HeatmapPupilRow[];
}

export interface RolloverResponse {
  ok: boolean;
  newAcademicYear: string;
  promotedClasses: number;
  promotedPupils: number;
  archivedClasses: number;
  removedLeavers: number;
  removedLeaverHandles: string[];
  deletedLeaverData: boolean;
  shiftedSpellings?: number;
}

export interface HolidayBlock {
  id: string;
  label: string;
  startIso: string;
  endIso: string;
}

export interface SchoolSettings {
  timezone: "Europe/London";
  schoolName: string;
  schoolStartMins: number;
  schoolEndMins: number;
  holidays: HolidayBlock[];
  bonusWindow: {
    enabled: boolean;
    startMins: number;
    endMins: number;
    dailyBoostCap: number;
    firstWeekendEnabled: boolean;
  };
  farm: {
    quietModeEnabled: boolean;
    quietModeUnlockAfterRounds: number;
    farmDailyCapMins: number;
    allowGrownupExtension: boolean;
  };
  curriculum: SchoolCurriculumMap;
}

export interface SchoolSettingsResponse {
  settings: SchoolSettings;
  canEdit: boolean;
  londonTodayIso: string;
  londonMondayIso: string;
  hasLogo: boolean;
  logoUpdatedAt: number | null;
}

export interface SpellingScheduleItem {
  word: string;
  sentence?: string;
}

export interface SpellingScheduleRecord {
  id: string;
  scopeType: "year" | "class";
  yearGroup: number;
  classId: string | null;
  weekStartIso: string;
  title: string;
  items: SpellingScheduleItem[];
  sortOrder: number;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ClassFocusState {
  classId: string;
  monthlyTarget: number;
  currentMonthKey: string;
  monthRounds: number;
  monthHarvests: number;
  monthTotal: number;
  weeklyFocus: {
    skillId: string;
    label: string;
    startsAt: number;
  } | null;
  boostUntil: number | null;
  pupilCompletion: Record<string, boolean>;
}

export type MtcFactStatus = "fast_secure" | "slow_secure" | "developing" | "focus" | "untested";

export interface MtcFactCell {
  a: number;
  b: number;
  attempts: number;
  correct: number;
  pct: number | null;
  avgMs: number | null;
  status: MtcFactStatus;
}

export interface MtcHeatmapResponse {
  classId: string | null;
  pupilId: string | null;
  pupilCount: number;
  facts: MtcFactCell[];
}

export interface PupilDrilldownResponse {
  pupil: {
    id: string;
    handle: string;
    classId: string;
    yearGroup: number;
    calmMode: boolean;
  };
  days: number;
  totalRounds: number;
  totalQuestions: number;
  overallPct: number | null;
  schoolRounds: number;
  homeRounds: number;
  schoolPct?: number | null;
  homePct?: number | null;
  homeSchoolDivergence?: boolean;
  dueReviewCount?: number;
  dueReviewItems?: Array<{ itemKey: string; label: string; box: number; wrongCount: number }>;
  dailyTrend: Array<{ day: string; rounds: number; pct: number }>;
  strongestSkills: Array<{ skillId: string; attempts: number; pct: number }>;
  focusSkills: Array<{ skillId: string; attempts: number; pct: number }>;
  recentBatches: Array<{
    subject: string;
    skillId: string;
    correct: number;
    total: number;
    context: "school" | "home";
    createdAt: number;
  }>;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
    headers: {
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers ?? {}),
    },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const errMsg =
      data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const staffApi = {
  getSchoolStatus: () =>
    apiJson<{
      code: string;
      schoolName?: string;
      hasLogo?: boolean;
      logoUpdatedAt?: number | null;
      initialized: boolean;
      dpaAccepted: boolean;
      authModes: StaffAuthMode[];
    }>("/api/school/status"),
  getMe: () => apiJson<{ staff: StaffProfile; school: SchoolContext }>("/api/school/staff/me"),
  getInvite: (token: string) =>
    apiJson<InviteInfo>(`/api/school/staff/invite?token=${encodeURIComponent(token)}`),
  completeSetup: (body: {
    token: string;
    email: string;
    password: string;
    acceptDpa?: boolean;
  }) =>
    apiJson<{ staff: StaffProfile }>("/api/school/staff/setup", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string; totpCode?: string }) =>
    apiJson<{ staff?: StaffProfile; mfaRequired?: boolean }>("/api/school/staff/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  logout: () => apiJson<{ ok: boolean }>("/api/school/staff/logout", { method: "POST" }),
  enrollMfa: () =>
    apiJson<{ secret: string; otpauthUri: string }>("/api/school/staff/mfa/enroll", {
      method: "POST",
    }),
  verifyMfa: (code: string) =>
    apiJson<{ mfaEnabled: boolean }>("/api/school/staff/mfa/verify", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  disableMfa: (code: string) =>
    apiJson<{ mfaEnabled: boolean }>("/api/school/staff/mfa/disable", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  listUsers: () => apiJson<{ users: StaffUserRecord[] }>("/api/school/staff/users"),
  createUser: (body: {
    email: string;
    role: StaffRole;
    authMethod: StaffAuthMode;
    classIds: string[];
  }) =>
    apiJson<{ user: StaffUserRecord; setupUrlPath?: string; expiresAt?: number }>(
      "/api/school/staff/users",
      { method: "POST", body: JSON.stringify(body) }
    ),
  updateUser: (
    id: string,
    body: { role?: StaffRole; active?: boolean; classIds?: string[] }
  ) =>
    apiJson<{ ok: boolean; id: string; role: StaffRole; active: boolean; classIds: string[] }>(
      `/api/school/staff/users/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(body) }
    ),
  listClasses: () => apiJson<{ classes: ClassRecord[] }>("/api/school/staff/classes"),
  createClass: (body: { label: string; yearGroup: number; academicYear?: string }) =>
    apiJson<{ class: ClassRecord }>("/api/school/staff/classes", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listPupils: (classId: string) =>
    apiJson<{ pupils: PupilRecord[] }>(
      `/api/school/staff/classes/${encodeURIComponent(classId)}/pupils`
    ),
  bulkCreatePupils: (classId: string, body: { count: number; pinType: "picture" | "word" }) =>
    apiJson<{ created: CreatedPupilRecord[] }>(
      `/api/school/staff/classes/${encodeURIComponent(classId)}/pupils/bulk`,
      { method: "POST", body: JSON.stringify(body) }
    ),
  resetPupilPin: (pupilId: string, pinType?: "picture" | "word") =>
    apiJson<{ id: string; handle: string; pinType: "picture" | "word"; newPin: string }>(
      `/api/school/staff/pupils/${encodeURIComponent(pupilId)}/reset-pin`,
      { method: "POST", body: JSON.stringify(pinType ? { pinType } : {}) }
    ),
  updatePupil: (pupilId: string, body: { active?: boolean; classId?: string; calmMode?: boolean }) =>
    apiJson<{ ok: boolean; calmMode?: boolean }>(`/api/school/staff/pupils/${encodeURIComponent(pupilId)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
  getVault: () => apiJson<VaultStateResponse>("/api/school/staff/vault"),
  putVault: (expectedVersion: number, payload: EncryptedRosterVault) =>
    apiJson<{ version: number }>("/api/school/staff/vault", {
      method: "PUT",
      body: JSON.stringify({ expectedVersion, payload }),
    }),
  getHeatmap: (params: { classId: string; subject: string; context: string; days: string }) => {
    const qs = new URLSearchParams(params).toString();
    return apiJson<HeatmapResponse>(`/api/school/staff/heatmap?${qs}`);
  },
  runRollover: (body: {
    newAcademicYear: string;
    deleteLeaverData: boolean;
    classRenames: Record<string, string>;
    carrySpellingSchedules?: boolean;
  }) =>
    apiJson<RolloverResponse>("/api/school/staff/rollover", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getSettings: () => apiJson<SchoolSettingsResponse>("/api/school/staff/settings"),
  putSettings: (settings: SchoolSettings) =>
    apiJson<SchoolSettingsResponse>("/api/school/staff/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    }),
  uploadLogo: (dataUrl: string) =>
    apiJson<{ hasLogo: boolean; logoUpdatedAt: number | null }>("/api/school/staff/logo", {
      method: "PUT",
      body: JSON.stringify({ dataUrl }),
    }),
  deleteLogo: () =>
    apiJson<{ hasLogo: boolean; logoUpdatedAt: number | null }>("/api/school/staff/logo", {
      method: "DELETE",
    }),
  listSpellings: (params: { yearGroup?: number; classId?: string; includeArchived?: boolean } = {}) => {
    const qs = new URLSearchParams();
    if (params.yearGroup !== undefined) qs.set("yearGroup", String(params.yearGroup));
    if (params.classId) qs.set("classId", params.classId);
    if (params.includeArchived) qs.set("includeArchived", "1");
    const suffix = qs.toString();
    return apiJson<{ schedules: SpellingScheduleRecord[]; londonMondayIso: string }>(
      `/api/school/staff/spellings${suffix ? `?${suffix}` : ""}`
    );
  },
  saveSpelling: (body: {
    id?: string;
    scopeType: "year" | "class";
    yearGroup: number;
    classId?: string | null;
    weekStartIso: string;
    title: string;
    items: SpellingScheduleItem[];
    sortOrder?: number;
  }) =>
    body.id
      ? apiJson<{ schedule: SpellingScheduleRecord }>(
          `/api/school/staff/spellings/${encodeURIComponent(body.id)}`,
          { method: "PUT", body: JSON.stringify(body) }
        )
      : apiJson<{ schedule: SpellingScheduleRecord }>("/api/school/staff/spellings", {
          method: "POST",
          body: JSON.stringify(body),
        }),
  deleteSpelling: (id: string, hard = false) =>
    apiJson<{ ok: boolean; id: string; hard: boolean }>(
      `/api/school/staff/spellings/${encodeURIComponent(id)}${hard ? "?hard=1" : ""}`,
      { method: "DELETE" }
    ),
  bulkImportSpellings: (body: {
    scopeType: "year" | "class";
    yearGroup: number;
    classId?: string | null;
    startWeekIso: string;
    weeks: Array<{ title: string; items: SpellingScheduleItem[] }>;
  }) =>
    apiJson<{ imported: number; ids: string[] }>("/api/school/staff/spellings/bulk-import", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  shiftSpellings: (body: {
    scopeType: "year" | "class";
    yearGroup: number;
    classId?: string | null;
    fromWeekIso: string;
    delta: 1 | -1;
  }) =>
    apiJson<{ shifted: number; delta: number }>("/api/school/staff/spellings/shift", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getFocus: (classId: string) =>
    apiJson<ClassFocusState>(`/api/school/staff/focus?classId=${encodeURIComponent(classId)}`),
  getMtcHeatmap: (params: { classId?: string; pupilId?: string }) => {
    const qs = new URLSearchParams();
    if (params.classId) qs.set("classId", params.classId);
    if (params.pupilId) qs.set("pupilId", params.pupilId);
    return apiJson<MtcHeatmapResponse>(`/api/school/staff/mtc-heatmap?${qs.toString()}`);
  },
  getPupilDrilldown: (pupilId: string, days: 14 | 30 | 90 = 30) =>
    apiJson<PupilDrilldownResponse>(
      `/api/school/staff/pupil-drilldown?pupilId=${encodeURIComponent(pupilId)}&days=${days}`
    ),
  putFocus: (body: {
    classId: string;
    monthlyTarget?: number;
    focusSkillId?: string;
    focusLabel?: string;
    clearFocus?: boolean;
    activateClassBoost?: boolean;
    clearBoost?: boolean;
  }) =>
    apiJson<ClassFocusState>("/api/school/staff/focus", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  gdprWipe: (confirmCode: string) =>
    apiJson<{ wiped: boolean; code: string }>("/api/school/staff/gdpr-wipe", {
      method: "POST",
      body: JSON.stringify({ confirmCode }),
    }),
  getSsoPolicy: () =>
    apiJson<{ policy: SsoPolicy; supportAccessUntil: number }>("/api/school/staff/sso-policy"),
  putSsoPolicy: (policy: SsoPolicy) =>
    apiJson<{ policy: SsoPolicy }>("/api/school/staff/sso-policy", {
      method: "PUT",
      body: JSON.stringify(policy),
    }),
  setSupportAccess: (enabled: boolean) =>
    apiJson<{ supportAccessUntil: number }>("/api/school/staff/support-access", {
      method: "POST",
      body: JSON.stringify({ enabled }),
    }),
  resetStaffMfa: (id: string) =>
    apiJson<{ ok: boolean; id: string }>(
      `/api/school/staff/users/${encodeURIComponent(id)}/reset-mfa`,
      { method: "POST" }
    ),
  listAuditLog: () =>
    apiJson<{ entries: SchoolAuditEntry[] }>("/api/school/staff/audit"),
  getOverview: () =>
    apiJson<SchoolOverviewResponse>("/api/school/staff/overview"),
  listAssignments: (classId: string) =>
    apiJson<AssignmentsResponse>(
      `/api/school/staff/assignments?classId=${encodeURIComponent(classId)}`
    ),
  createAssignment: (body: {
    classId: string;
    title: string;
    subject: string;
    skillId: string;
    targetRounds: number;
    weekStartIso?: string;
    dueIso?: string;
  }) =>
    apiJson<{ assignment: StaffAssignmentRecord }>("/api/school/staff/assignments", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  deleteAssignment: (id: string) =>
    apiJson<{ ok: boolean; id: string }>(
      `/api/school/staff/assignments/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    ),
  getSltReport: () => apiJson<SltReportResponse>("/api/school/staff/slt-report"),
  getSpellingPatterns: (params: { classId?: string; days?: 14 | 30 | 90 } = {}) => {
    const qs = new URLSearchParams();
    if (params.classId) qs.set("classId", params.classId);
    if (params.days) qs.set("days", String(params.days));
    const suffix = qs.toString();
    return apiJson<SpellingPatternsResponse>(
      `/api/school/staff/spelling-patterns${suffix ? `?${suffix}` : ""}`
    );
  },
};

export function yearGroupLabel(year: number): string {
  return year === 0 ? "Reception" : `Year ${year}`;
}
