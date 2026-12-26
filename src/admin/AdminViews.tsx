import type { FormEvent } from "react";
import { ALL_STAFF_AUTH_MODES, type StaffAuthMode } from "../school/tenantHost";
import {
  AUTH_MODE_LABELS,
  formatDateTime,
  isPlainPrimaryClick,
  type AuditEntry,
  type DemoCredentialsBanner,
  type MatRecord,
  type SchoolRecord,
  type SchoolSummary,
  type StatusFilter,
} from "./adminTypes";

const STATUS_TABS: Array<{ id: StatusFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "pilot", label: "Pilot" },
  { id: "active", label: "Active" },
  { id: "suspended", label: "Suspended" },
];

export interface BreakGlassLoginViewProps {
  error: string;
  password: string;
  totpCode: string;
  submitting: boolean;
  onPasswordChange: (value: string) => void;
  onTotpChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}

export function BreakGlassLoginView({
  error,
  password,
  totpCode,
  submitting,
  onPasswordChange,
  onTotpChange,
  onSubmit,
}: BreakGlassLoginViewProps) {
  return (
    <div className="admin-login-shell">
      <div className="admin-ambient-top" aria-hidden="true" />
      <div className="admin-ambient-bottom" aria-hidden="true" />
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <span className="admin-brand-mark" aria-hidden="true">SP</span>
          <div>
            <h1 className="admin-login-title">Break-Glass Login</h1>
            <p className="admin-login-subtitle">Emergency operator access · Audited</p>
          </div>
        </div>

        {error && (
          <div className="admin-banner admin-banner--error" role="alert">
            {error}
          </div>
        )}

        <form className="admin-form" onSubmit={onSubmit}>
          <label className="admin-field">
            <span>Passphrase</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              required
            />
          </label>
          <label className="admin-field">
            <span>Authenticator Code</span>
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              autoComplete="one-time-code"
              placeholder="123456"
              value={totpCode}
              onChange={(e) => onTotpChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
            />
          </label>
          <button type="submit" className="admin-btn admin-btn--primary" disabled={submitting}>
            {submitting ? "Verifying…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export interface SchoolsViewProps {
  loading: boolean;
  totalSchoolsCount: number;
  schools: SchoolRecord[];
  mats: MatRecord[];
  summaries: Record<string, SchoolSummary>;
  busyCode: string;
  statusFilter: StatusFilter;
  statusCounts: Record<StatusFilter, number>;
  onStatusChange: (next: StatusFilter) => void;
  onLoadSummary: (code: string) => void;
  onSeedDemo: (code: string) => void;
  onOpenSupport: (code: string) => void;
  onNewInvite: (code: string) => void;
  onOpenSettings: (school: SchoolRecord) => void;
  onOpenWelcome: (school: SchoolRecord) => void;
  onOpenDiagnostics: (code: string) => void;
  onToggleSuspend: (school: SchoolRecord) => void;
  onWipeSchool: (code: string) => void;
}

export function SchoolsView({
  loading,
  totalSchoolsCount,
  schools,
  mats,
  summaries,
  busyCode,
  statusFilter,
  statusCounts,
  onStatusChange,
  onLoadSummary,
  onSeedDemo,
  onOpenSupport,
  onNewInvite,
  onOpenSettings,
  onOpenWelcome,
  onOpenDiagnostics,
  onToggleSuspend,
  onWipeSchool,
}: SchoolsViewProps) {
  return (
    <section className="admin-workspace">
      <div className="admin-tabs" role="tablist" aria-label="Filter schools by status">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={statusFilter === tab.id}
            className={`admin-tab${statusFilter === tab.id ? " admin-tab--active" : ""}`}
            onClick={() => onStatusChange(tab.id)}
          >
            <span>{tab.label}</span>
            <span className="admin-tab-count">{statusCounts[tab.id]}</span>
          </button>
        ))}
      </div>

      {loading && totalSchoolsCount === 0 ? (
        <div className="admin-empty">Loading schools…</div>
      ) : schools.length === 0 ? (
        <div className="admin-empty">
          {totalSchoolsCount === 0
            ? "No school tenants provisioned yet."
            : "No schools match the current filter."}
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Portal</th>
                <th>Status</th>
                <th>Login Modes</th>
                <th>DPA</th>
                <th>Counts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schools.map((school) => {
                const summary = summaries[school.code];
                const isBusy = busyCode === school.code;
                const matName = school.matId ? mats.find((m) => m.id === school.matId)?.name : null;
                const disabledFlagsCount = Object.values(school.featureFlags).filter((v) => !v).length;
                return (
                  <tr key={school.code}>
                    <td>
                      <a
                        className="admin-portal-link"
                        href={school.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {school.displayName ? `${school.displayName} (${school.code})` : `learn-${school.code}.splive.uk`}
                      </a>
                      <div className="admin-cell-sub">
                        Max {school.maxPupils} pupils
                        {matName ? ` · ${matName}` : ""}
                        {disabledFlagsCount > 0 ? ` · ${disabledFlagsCount} flag(s) off` : ""}
                        {school.pilotExpiresAt
                          ? ` · Pilot ends ${formatDateTime(school.pilotExpiresAt).slice(0, 11)}`
                          : ""}
                      </div>
                    </td>
                    <td>
                      <span className={`admin-badge admin-badge--${school.status}`}>
                        {school.status}
                      </span>
                    </td>
                    <td>
                      <div className="admin-badge-group">
                        {school.authModes.map((mode) => (
                          <span key={mode} className="admin-badge admin-badge--mode">
                            {mode}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      {school.dpaAcceptedAt ? (
                        <span className="admin-mono-cell">
                          {formatDateTime(school.dpaAcceptedAt)}
                        </span>
                      ) : (
                        <span className="admin-muted">Pending</span>
                      )}
                    </td>
                    <td>
                      {summary ? (
                        <span className="admin-mono-cell">
                          {summary.activeStaffCount} staff · {summary.classCount} classes ·{" "}
                          {summary.activePupilCount} pupils
                        </span>
                      ) : (
                        <span className="admin-muted">Not loaded</span>
                      )}
                    </td>
                    <td>
                      <div className="admin-action-group">
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onLoadSummary(school.code)}
                        >
                          Counts
                        </button>
                        {school.status === "pilot" && (
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            disabled={isBusy}
                            onClick={() => onSeedDemo(school.code)}
                          >
                            Load Demo
                          </button>
                        )}
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy || school.status === "suspended"}
                          onClick={() => onOpenSupport(school.code)}
                        >
                          Support Login
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onNewInvite(school.code)}
                        >
                          New Invite
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onOpenSettings(school)}
                        >
                          Flags &amp; MAT
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onOpenWelcome(school)}
                        >
                          Welcome Pack
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onOpenDiagnostics(school.code)}
                        >
                          Diagnostics
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--secondary admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onToggleSuspend(school)}
                        >
                          {school.status === "suspended" ? "Activate" : "Suspend"}
                        </button>
                        <button
                          type="button"
                          className="admin-btn admin-btn--danger admin-btn--sm"
                          disabled={isBusy}
                          onClick={() => onWipeSchool(school.code)}
                        >
                          GDPR Wipe
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export interface ProvisionSchoolViewProps {
  code: string;
  displayName: string;
  matId: string;
  pilotExpiry: string;
  mats: MatRecord[];
  status: "pilot" | "active";
  maxPupils: string;
  authModes: StaffAuthMode[];
  creating: boolean;
  cancelHref: string;
  onCodeChange: (value: string) => void;
  onDisplayNameChange: (value: string) => void;
  onMatIdChange: (value: string) => void;
  onPilotExpiryChange: (value: string) => void;
  onStatusChange: (value: "pilot" | "active") => void;
  onMaxPupilsChange: (value: string) => void;
  onToggleAuthMode: (mode: StaffAuthMode) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}

export function ProvisionSchoolView({
  code,
  displayName,
  matId,
  pilotExpiry,
  mats,
  status,
  maxPupils,
  authModes,
  creating,
  cancelHref,
  onCodeChange,
  onDisplayNameChange,
  onMatIdChange,
  onPilotExpiryChange,
  onStatusChange,
  onMaxPupilsChange,
  onToggleAuthMode,
  onSubmit,
  onCancel,
}: ProvisionSchoolViewProps) {
  return (
    <section className="admin-form-section">
      <div className="admin-form-inner">
        <p className="admin-section-lead">
          Create an isolated school portal and database. Leave the code blank to assign a random 5-digit number, or enter a 4–7 digit DfE URN.
        </p>

        <form className="admin-form" onSubmit={onSubmit}>
          <div className="admin-field-grid">
            <label className="admin-field">
              <span>School Code</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{4,7}"
                placeholder="e.g. 134567"
                value={code}
                onChange={(e) => onCodeChange(e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Display Name (optional)</span>
              <input
                type="text"
                placeholder="e.g. Oakwood Primary"
                value={displayName}
                onChange={(e) => onDisplayNameChange(e.target.value)}
                maxLength={100}
              />
            </label>
            <label className="admin-field">
              <span>MAT / Trust (optional)</span>
              <select value={matId} onChange={(e) => onMatIdChange(e.target.value)}>
                <option value="">Independent (None)</option>
                {mats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Pilot Expiry (optional)</span>
              <input
                type="date"
                value={pilotExpiry}
                onChange={(e) => onPilotExpiryChange(e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Initial Status</span>
              <select
                value={status}
                onChange={(e) => onStatusChange(e.target.value as "pilot" | "active")}
              >
                <option value="pilot">Pilot</option>
                <option value="active">Active</option>
              </select>
            </label>
            <label className="admin-field">
              <span>Max Pupils</span>
              <input
                type="number"
                min={10}
                max={5000}
                value={maxPupils}
                onChange={(e) => onMaxPupilsChange(e.target.value)}
                required
              />
            </label>
          </div>

          <fieldset className="admin-fieldset">
            <legend>Staff Login Modes</legend>
            <div className="admin-check-row">
              {ALL_STAFF_AUTH_MODES.map((mode) => (
                <label key={mode} className="admin-check">
                  <input
                    type="checkbox"
                    checked={authModes.includes(mode)}
                    onChange={() => onToggleAuthMode(mode)}
                  />
                  <span>{AUTH_MODE_LABELS[mode]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-strip-actions">
            <button type="submit" className="admin-btn admin-btn--primary" disabled={creating}>
              {creating ? "Provisioning…" : "Create School"}
            </button>
            <a
              href={cancelHref}
              className="admin-btn admin-btn--secondary"
              onClick={(e) => {
                if (!isPlainPrimaryClick(e)) return;
                e.preventDefault();
                onCancel();
              }}
            >
              Cancel
            </a>
          </div>
        </form>
      </div>
    </section>
  );
}

export interface AuditLogViewProps {
  totalAuditCount: number;
  entries: AuditEntry[];
}

export function DemoBannerStrip({
  banner,
  copied,
  onCopy,
  onDismiss,
}: {
  banner: DemoCredentialsBanner;
  copied: boolean;
  onCopy: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="admin-strip admin-strip--success">
      <div className="admin-strip-body">
        <strong>
          Demo data loaded for School {banner.code} ({banner.counts.classes} classes ·{" "}
          {banner.counts.pupils} pupils · {banner.counts.batches} rounds)
        </strong>
        <span className="admin-strip-meta">
          Save these one-time credentials to share with teachers. Passwords are not shown again.
        </span>
        <code className="admin-code-url">
          {`Staff Portal: ${banner.staffUrl}\nAdmin: ${banner.adminLogin.email} / ${banner.adminLogin.password}\nTeacher (${banner.teacherLogin.classLabel}): ${banner.teacherLogin.email} / ${banner.teacherLogin.password}\nName Vault Passphrase: ${banner.vaultPassphrase}\nRecovery Key: ${banner.recoveryKey}\nPupil Portal: ${banner.portalUrl}\nSample Pupil (${banner.samplePupil.displayName}, ${banner.samplePupil.classLabel}): ${banner.samplePupil.handle} / ${banner.samplePupil.pin}`}
        </code>
      </div>
      <div className="admin-strip-actions">
        <a
          className="admin-btn admin-btn--primary admin-btn--sm"
          href={banner.staffUrl}
          target="_blank"
          rel="noreferrer"
        >
          Open Staff Portal
        </a>
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onCopy}>
          {copied ? "Copied" : "Copy Demo Pack"}
        </button>
        <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}

export function AuditLogView({ totalAuditCount, entries }: AuditLogViewProps) {
  return (
    <section className="admin-workspace">
      {entries.length === 0 ? (
        <div className="admin-empty">
          {totalAuditCount === 0
            ? "No operator actions recorded yet."
            : "No audit entries match your search."}
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Operator</th>
                <th>Action</th>
                <th>School</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="admin-mono-cell">{formatDateTime(entry.created_at)}</td>
                  <td>{entry.actor_email}</td>
                  <td>
                    <code className="admin-action-code">{entry.action}</code>
                  </td>
                  <td className="admin-mono-cell">{entry.school_code}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
