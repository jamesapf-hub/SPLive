import {
  DEFAULT_FEATURE_FLAGS,
  normalizeFeatureFlags,
  parseFeatureFlagsJson,
  type FeatureFlags,
} from "../../src/school/featureFlags";
import {
  ALL_STAFF_AUTH_MODES,
  normalizeAuthModes,
  type StaffAuthMode,
} from "../../src/school/tenantHost";
import { randomTokenHex, sha256Hex } from "./crypto";

export const DPA_CURRENT_VERSION = "2026-12-v1";
export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const STAFF_SESSION_COOKIE = "splive_staff_session";
export const PUPIL_SESSION_COOKIE = "splive_pupil_session";
export const MAX_VAULT_BYTES = 512_000;

export type StaffRole = "admin" | "slt" | "teacher";

export interface AuthenticatedStaff {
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

export const EMPTY_SSO_POLICY: SsoPolicy = {
  allowedDomains: [],
  entraTenantId: null,
  googleHostedDomain: null,
  entraAdminGroupId: null,
  entraSltGroupId: null,
  entraTeacherGroupId: null,
};

export interface SqlAdapter {
  exec<T extends Record<string, unknown> = Record<string, unknown>>(
    query: string,
    ...bindings: unknown[]
  ): { toArray(): T[] };
  deleteAll(): Promise<void>;
}

const SCHEMA_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS school_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS staff_invites (
    token_hash TEXT PRIMARY KEY,
    email TEXT,
    role TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    used_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS staff_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL CHECK (role IN ('admin','slt','teacher')),
    auth_method TEXT NOT NULL CHECK (auth_method IN ('local','microsoft','google')),
    password_hash TEXT,
    totp_secret TEXT,
    mfa_enabled INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at INTEGER NOT NULL,
    last_login_at INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS staff_sessions (
    token_hash TEXT PRIMARY KEY,
    staff_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    label TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    academic_year TEXT NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS staff_classes (
    staff_id TEXT NOT NULL,
    class_id TEXT NOT NULL,
    PRIMARY KEY (staff_id, class_id)
  )`,
  `CREATE TABLE IF NOT EXISTS pupils (
    id TEXT PRIMARY KEY,
    handle TEXT NOT NULL UNIQUE,
    class_id TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    pin_type TEXT NOT NULL DEFAULT 'picture',
    pin_hash TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS roster_vault (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    version INTEGER NOT NULL,
    payload_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    updated_by TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_sessions (
    token_hash TEXT PRIMARY KEY,
    pupil_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    last_active_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS attempt_batches (
    idempotency_key TEXT PRIMARY KEY,
    pupil_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    skill_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    correct INTEGER NOT NULL,
    total INTEGER NOT NULL,
    avg_ms INTEGER,
    context TEXT NOT NULL DEFAULT 'school',
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_skill_rollup (
    pupil_id TEXT NOT NULL,
    skill_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    total_attempts INTEGER NOT NULL DEFAULT 0,
    total_correct INTEGER NOT NULL DEFAULT 0,
    recent_json TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (pupil_id, skill_id)
  )`,
  `CREATE TABLE IF NOT EXISTS sso_ephemeral (
    token_hash TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS support_sessions (
    token_hash TEXT PRIMARY KEY,
    actor_email TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS school_audit_log (
    id TEXT PRIMARY KEY,
    actor_email TEXT NOT NULL,
    actor_type TEXT NOT NULL,
    action TEXT NOT NULL,
    details_json TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_wallet (
    pupil_id TEXT PRIMARY KEY,
    pocket_coins INTEGER NOT NULL DEFAULT 0,
    savings_coins INTEGER NOT NULL DEFAULT 0,
    water_drops INTEGER NOT NULL DEFAULT 0,
    lifetime_coins INTEGER NOT NULL DEFAULT 0,
    lifetime_harvests INTEGER NOT NULL DEFAULT 0,
    pinned_goal_id TEXT,
    coop_last_week_iso TEXT,
    farm_minutes_today INTEGER NOT NULL DEFAULT 0,
    farm_day_iso TEXT,
    grownup_extended_iso TEXT,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_reward_events (
    idempotency_key TEXT PRIMARY KEY,
    pupil_id TEXT NOT NULL,
    class_id TEXT NOT NULL,
    month_key TEXT NOT NULL,
    coins INTEGER NOT NULL DEFAULT 0,
    water_drops INTEGER NOT NULL DEFAULT 0,
    harvest_count INTEGER NOT NULL DEFAULT 0,
    boosted INTEGER NOT NULL DEFAULT 0,
    reason TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS class_focus (
    class_id TEXT PRIMARY KEY,
    monthly_target INTEGER NOT NULL DEFAULT 250,
    focus_skill_id TEXT,
    focus_label TEXT,
    focus_starts_at INTEGER,
    boost_until INTEGER,
    updated_by TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS spelling_schedules (
    id TEXT PRIMARY KEY,
    scope_type TEXT NOT NULL CHECK (scope_type IN ('year','class')),
    year_group INTEGER NOT NULL,
    class_id TEXT,
    week_start_iso TEXT NOT NULL,
    title TEXT NOT NULL,
    items_json TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    archived INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_farm (
    pupil_id TEXT PRIMARY KEY,
    plot_size INTEGER NOT NULL DEFAULT 4,
    tiles_json TEXT NOT NULL,
    unlocks_json TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_farm_zones (
    pupil_id TEXT PRIMARY KEY,
    barn_crops_json TEXT NOT NULL DEFAULT '{}',
    paddock_fed_at INTEGER,
    windmill_last_at INTEGER,
    greenhouse_tile_json TEXT,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_prefs (
    pupil_id TEXT PRIMARY KEY,
    calm_mode INTEGER NOT NULL DEFAULT 0,
    equipped_sticker TEXT,
    equipped_celebration TEXT,
    equipped_frame TEXT,
    equipped_season TEXT,
    unlocked_stickers_json TEXT NOT NULL DEFAULT '[]',
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_mtc_facts (
    pupil_id TEXT NOT NULL,
    fact_a INTEGER NOT NULL,
    fact_b INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    correct INTEGER NOT NULL DEFAULT 0,
    total_ms INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (pupil_id, fact_a, fact_b)
  )`,
  `CREATE TABLE IF NOT EXISTS pupil_review_items (
    pupil_id TEXT NOT NULL,
    item_key TEXT NOT NULL,
    subject TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    box INTEGER NOT NULL DEFAULT 1,
    due_at INTEGER NOT NULL,
    wrong_count INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (pupil_id, item_key)
  )`,
  `CREATE TABLE IF NOT EXISTS class_assignments (
    id TEXT PRIMARY KEY,
    class_id TEXT NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    skill_id TEXT NOT NULL,
    target_rounds INTEGER NOT NULL DEFAULT 1,
    week_start_iso TEXT NOT NULL,
    due_iso TEXT,
    archived INTEGER NOT NULL DEFAULT 0,
    created_by TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS spelling_error_patterns (
    id TEXT PRIMARY KEY,
    pupil_id TEXT NOT NULL,
    class_id TEXT NOT NULL,
    year_group INTEGER NOT NULL,
    pattern_key TEXT NOT NULL,
    count INTEGER NOT NULL DEFAULT 1,
    backspaces INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
];

export function ensureSchema(sql: SqlAdapter): void {
  for (const stmt of SCHEMA_STATEMENTS) {
    sql.exec(stmt);
  }
}

export function getMeta(sql: SqlAdapter, key: string): string | null {
  const rows = sql
    .exec<{ value: string }>("SELECT value FROM school_meta WHERE key = ?", key)
    .toArray();
  return rows.length > 0 ? rows[0].value : null;
}

export function setMeta(sql: SqlAdapter, key: string, value: string): void {
  sql.exec(
    "INSERT INTO school_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value
  );
}

export function countTable(sql: SqlAdapter, query: string, ...bindings: unknown[]): number {
  const rows = sql.exec<{ cnt: number }>(query, ...bindings).toArray();
  return rows.length > 0 ? Number(rows[0].cnt) : 0;
}

export function readAuthModes(sql: SqlAdapter, headerOverride?: string | null): StaffAuthMode[] {
  if (headerOverride) {
    try {
      const parsed = normalizeAuthModes(JSON.parse(headerOverride));
      if (parsed.length > 0) return parsed;
    } catch {
      // Fall back to stored metadata.
    }
  }
  const raw = getMeta(sql, "auth_modes_json");
  if (!raw) return [...ALL_STAFF_AUTH_MODES];
  try {
    const parsed = normalizeAuthModes(JSON.parse(raw));
    return parsed.length > 0 ? parsed : [...ALL_STAFF_AUTH_MODES];
  } catch {
    return [...ALL_STAFF_AUTH_MODES];
  }
}

export function readFeatureFlags(sql: SqlAdapter, headerOverride?: string | null): FeatureFlags {
  if (headerOverride) {
    try {
      return normalizeFeatureFlags(JSON.parse(headerOverride));
    } catch {
      // Fall back to stored metadata.
    }
  }
  const raw = getMeta(sql, "feature_flags_json");
  if (!raw) return { ...DEFAULT_FEATURE_FLAGS };
  return parseFeatureFlagsJson(raw);
}

export async function mintStaffInvite(
  sql: SqlAdapter,
  email: string | null,
  role: StaffRole
): Promise<{ inviteToken: string; expiresAt: number }> {
  const inviteToken = randomTokenHex(24);
  const tokenHash = await sha256Hex(inviteToken);
  const now = Date.now();
  const expiresAt = now + INVITE_TTL_MS;
  sql.exec(
    "INSERT INTO staff_invites (token_hash, email, role, created_at, expires_at, used_at) VALUES (?, ?, ?, ?, ?, NULL)",
    tokenHash,
    email,
    role,
    now,
    expiresAt
  );
  return { inviteToken, expiresAt };
}

export function parseCookie(request: Request, name: string): string | null {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  const parts = header.split(";");
  for (const part of parts) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eq + 1).trim());
    }
  }
  return null;
}

export function buildSessionCookie(token: string, isSecure: boolean): string {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const secureFlag = isSecure ? "; Secure" : "";
  return `${STAFF_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureFlag}`;
}

export function clearSessionCookie(isSecure: boolean): string {
  const secureFlag = isSecure ? "; Secure" : "";
  return `${STAFF_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`;
}

export function buildPupilSessionCookie(token: string, isSecure: boolean): string {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const secureFlag = isSecure ? "; Secure" : "";
  return `${PUPIL_SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureFlag}`;
}

export function clearPupilSessionCookie(isSecure: boolean): string {
  const secureFlag = isSecure ? "; Secure" : "";
  return `${PUPIL_SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag}`;
}

export async function createStaffSession(
  sql: SqlAdapter,
  staffId: string,
  isSecure: boolean
): Promise<string> {
  const token = randomTokenHex(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  sql.exec(
    "INSERT INTO staff_sessions (token_hash, staff_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    tokenHash,
    staffId,
    now,
    now + SESSION_TTL_MS
  );
  return buildSessionCookie(token, isSecure);
}

export function loadStaffClassIds(sql: SqlAdapter, staffId: string): string[] {
  return sql
    .exec<{ class_id: string }>("SELECT class_id FROM staff_classes WHERE staff_id = ?", staffId)
    .toArray()
    .map((r) => r.class_id);
}

export async function authenticateStaff(
  request: Request,
  sql: SqlAdapter
): Promise<AuthenticatedStaff | null> {
  const token = parseCookie(request, STAFF_SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const rows = sql
    .exec<{
      id: string;
      email: string;
      role: StaffRole;
      auth_method: StaffAuthMode;
      mfa_enabled: number;
    }>(
      `SELECT u.id, u.email, u.role, u.auth_method, u.mfa_enabled
       FROM staff_sessions s
       JOIN staff_users u ON u.id = s.staff_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
      tokenHash,
      now
    )
    .toArray();
  if (rows.length > 0) {
    const row = rows[0];
    return {
      id: row.id,
      email: row.email,
      role: row.role,
      authMethod: row.auth_method,
      mfaEnabled: Number(row.mfa_enabled) === 1,
      classIds: loadStaffClassIds(sql, row.id),
    };
  }

  const supportRows = sql
    .exec<{ actor_email: string; reason: string; expires_at: number }>(
      "SELECT actor_email, reason, expires_at FROM support_sessions WHERE token_hash = ? AND expires_at > ?",
      tokenHash,
      now
    )
    .toArray();
  if (supportRows.length > 0) {
    const sr = supportRows[0];
    return {
      id: "support",
      email: sr.actor_email,
      role: "admin",
      authMethod: "local",
      mfaEnabled: true,
      classIds: [],
      isSupport: true,
      supportReason: sr.reason,
      supportExpiresAt: Number(sr.expires_at),
    };
  }
  return null;
}

export function writeSchoolAudit(
  sql: SqlAdapter,
  actorEmail: string,
  actorType: "staff" | "support",
  action: string,
  details?: Record<string, unknown>
): void {
  sql.exec(
    "INSERT INTO school_audit_log (id, actor_email, actor_type, action, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    crypto.randomUUID(),
    actorEmail,
    actorType,
    action,
    details ? JSON.stringify(details) : null,
    Date.now()
  );
}

export function readSsoPolicy(sql: SqlAdapter): SsoPolicy {
  const raw = getMeta(sql, "sso_policy_json");
  if (!raw) return { ...EMPTY_SSO_POLICY, allowedDomains: [] };
  try {
    const p = JSON.parse(raw) as Partial<SsoPolicy>;
    return {
      allowedDomains: Array.isArray(p.allowedDomains)
        ? p.allowedDomains.filter((d): d is string => typeof d === "string" && d.length > 0)
        : [],
      entraTenantId: typeof p.entraTenantId === "string" && p.entraTenantId ? p.entraTenantId : null,
      googleHostedDomain:
        typeof p.googleHostedDomain === "string" && p.googleHostedDomain
          ? p.googleHostedDomain
          : null,
      entraAdminGroupId:
        typeof p.entraAdminGroupId === "string" && p.entraAdminGroupId
          ? p.entraAdminGroupId
          : null,
      entraSltGroupId:
        typeof p.entraSltGroupId === "string" && p.entraSltGroupId ? p.entraSltGroupId : null,
      entraTeacherGroupId:
        typeof p.entraTeacherGroupId === "string" && p.entraTeacherGroupId
          ? p.entraTeacherGroupId
          : null,
    };
  } catch {
    return { ...EMPTY_SSO_POLICY, allowedDomains: [] };
  }
}

export function canAccessClass(staff: AuthenticatedStaff, classId: string): boolean {
  return staff.role === "admin" || staff.role === "slt" || staff.classIds.includes(classId);
}

export function canEditClassPupils(staff: AuthenticatedStaff, classId: string): boolean {
  return (
    staff.role === "admin" || (staff.role === "teacher" && staff.classIds.includes(classId))
  );
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

export function isValidVaultPayload(payload: unknown): boolean {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return false;
  const p = payload as Record<string, unknown>;
  if (p.version !== 1 || p.cipher !== "AES-GCM-256") return false;
  if (typeof p.ivB64 !== "string" || typeof p.ciphertextB64 !== "string") return false;
  const isWrap = (w: unknown) => {
    if (!w || typeof w !== "object" || Array.isArray(w)) return false;
    const obj = w as Record<string, unknown>;
    return (
      typeof obj.saltB64 === "string" &&
      typeof obj.ivB64 === "string" &&
      typeof obj.wrappedKeyB64 === "string" &&
      typeof obj.iterations === "number" &&
      obj.iterations >= 1000
    );
  };
  return isWrap(p.passphraseWrap) && isWrap(p.recoveryWrap);
}

export function noStoreJson(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

export async function readJsonBody<T extends Record<string, unknown>>(
  request: Request
): Promise<T | null> {
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export function isHttpsRequest(request: Request): boolean {
  const proto = request.headers.get("X-Forwarded-Proto");
  if (proto) return proto.toLowerCase() === "https";
  return new URL(request.url).protocol === "https:";
}
