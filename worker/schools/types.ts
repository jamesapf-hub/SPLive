import type { SchoolStatus, StaffAuthMode } from "../../src/school/tenantHost";

export interface RegistrySchoolRow {
  code: string;
  status: SchoolStatus;
  auth_modes_json: string;
  max_pupils: number;
  dpa_version: string | null;
  dpa_accepted_at: number | null;
  dpa_accepted_by: string | null;
  created_at: number;
  updated_at: number;
  delete_after: number | null;
}

export interface AuditLogRow {
  id: string;
  actor_email: string;
  action: string;
  school_code: string;
  details_json: string | null;
  created_at: number;
}

export interface TenantSummary {
  code: string;
  initialized: boolean;
  dpaAccepted: boolean;
  dpaAcceptedAt: number | null;
  staffCount: number;
  activeStaffCount: number;
  classCount: number;
  activePupilCount: number;
  livePupilCount: number;
  activePupils7d: number;
  rounds7d: number;
  totalQuestions: number;
  hasRosterVault: boolean;
  authModes: StaffAuthMode[];
}

export interface TenantInitResult {
  code: string;
  initialized: boolean;
  inviteToken: string;
  expiresAt: number;
}

export interface SchoolTenantStub {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

export interface SchoolRegistryStatement {
  bind(...values: unknown[]): SchoolRegistryStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}

export interface SchoolRegistryDB {
  prepare(query: string): SchoolRegistryStatement;
}

export interface SchoolsRouterEnv {
  ASSETS: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  SCHOOLS_REGISTRY: SchoolRegistryDB;
  getTenantStub(code: string): SchoolTenantStub;
  MS_CLIENT_ID?: string;
  MS_CLIENT_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  AUTH_BROKER_ORIGIN?: string;
  SSO_FETCH?: typeof fetch;
}
