import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ALL_STAFF_AUTH_MODES,
  type SchoolStatus,
  type StaffAuthMode,
} from "../school/tenantHost";

interface SchoolRecord {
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

interface AuditEntry {
  id: string;
  actor_email: string;
  action: string;
  school_code: string;
  details_json: string | null;
  created_at: number;
}

interface SchoolSummary {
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

interface SetupLinkBanner {
  code: string;
  setupUrl: string;
  expiresAt: number;
  label?: string;
}

const AUTH_MODE_LABELS: Record<StaffAuthMode, string> = {
  local: "Dedicated School User List",
  microsoft: "Microsoft 365 SSO",
  google: "Google Workspace SSO",
};

function formatDateTime(ms: number | null): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    if (data.error) return data.error;
  } catch {
    // Fallback to HTTP status text.
  }
  return `Request failed (${res.status})`;
}

export function AdminApp() {
  const isBreakGlassMode = window.location.pathname.startsWith("/breakglass");
  const apiBase = isBreakGlassMode ? "/breakglass/api/admin" : "/api/admin";

  const [operatorEmail, setOperatorEmail] = useState<string>("");
  const [authMode, setAuthMode] = useState<"access" | "breakglass" | null>(null);
  const [breakGlassExpiresAt, setBreakGlassExpiresAt] = useState<number | null>(null);
  const [needsBreakGlassLogin, setNeedsBreakGlassLogin] = useState<boolean>(false);
  const [bgPassword, setBgPassword] = useState<string>("");
  const [bgTotp, setBgTotp] = useState<string>("");
  const [bgSubmitting, setBgSubmitting] = useState<boolean>(false);

  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>([]);
  const [summaries, setSummaries] = useState<Record<string, SchoolSummary>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [busyCode, setBusyCode] = useState<string>("");
  const [setupBanner, setSetupBanner] = useState<SetupLinkBanner | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  // Create form state
  const [newCode, setNewCode] = useState<string>("");
  const [newStatus, setNewStatus] = useState<"pilot" | "active">("pilot");
  const [newMaxPupils, setNewMaxPupils] = useState<string>("600");
  const [newAuthModes, setNewAuthModes] = useState<StaffAuthMode[]>([...ALL_STAFF_AUTH_MODES]);
  const [creating, setCreating] = useState<boolean>(false);

  // Support session state
  const [supportTarget, setSupportTarget] = useState<string | null>(null);
  const [supportReason, setSupportReason] = useState<string>("");
  const [supportBreakGlass, setSupportBreakGlass] = useState<boolean>(false);
  const [supportNeedsBreakGlass, setSupportNeedsBreakGlass] = useState<boolean>(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      if (isBreakGlassMode) {
        const meRes = await fetch(`${apiBase}/me`, { cache: "no-store" });
        if (meRes.status === 401) {
          setNeedsBreakGlassLogin(true);
          setOperatorEmail("");
          setAuthMode(null);
          setBreakGlassExpiresAt(null);
          return;
        }
        if (meRes.status === 501) {
          setNeedsBreakGlassLogin(true);
          setError(await readErrorMessage(meRes));
          return;
        }
        if (!meRes.ok) throw new Error(await readErrorMessage(meRes));
        const listRes = await fetch(`${apiBase}/schools`, { cache: "no-store" });
        if (listRes.status === 401) {
          setNeedsBreakGlassLogin(true);
          return;
        }
        if (!listRes.ok) throw new Error(await readErrorMessage(listRes));

        const meData = (await meRes.json()) as {
          email: string;
          authMode?: "access" | "breakglass";
          expiresAt?: number;
        };
        const listData = (await listRes.json()) as {
          schools: SchoolRecord[];
          auditLog: AuditEntry[];
        };
        setNeedsBreakGlassLogin(false);
        setOperatorEmail(meData.email);
        setAuthMode(meData.authMode ?? "breakglass");
        setBreakGlassExpiresAt(meData.expiresAt ?? null);
        setSchools(listData.schools);
        setAuditLog(listData.auditLog);
        return;
      }

      const [meRes, listRes] = await Promise.all([
        fetch(`${apiBase}/me`, { cache: "no-store" }),
        fetch(`${apiBase}/schools`, { cache: "no-store" }),
      ]);
      if (!meRes.ok) throw new Error(await readErrorMessage(meRes));
      if (!listRes.ok) throw new Error(await readErrorMessage(listRes));

      const meData = (await meRes.json()) as {
        email: string;
        authMode?: "access" | "breakglass";
        expiresAt?: number;
      };
      const listData = (await listRes.json()) as {
        schools: SchoolRecord[];
        auditLog: AuditEntry[];
      };
      setOperatorEmail(meData.email);
      setAuthMode(meData.authMode ?? "access");
      setBreakGlassExpiresAt(meData.expiresAt ?? null);
      setSchools(listData.schools);
      setAuditLog(listData.auditLog);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load operator console.");
    } finally {
      setLoading(false);
    }
  }, [apiBase, isBreakGlassMode]);

  async function handleBreakGlassLoginSubmit(event: FormEvent) {
    event.preventDefault();
    setBgSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password: bgPassword,
          totpCode: bgTotp.trim(),
        }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      setBgPassword("");
      setBgTotp("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Break-glass sign-in failed.");
    } finally {
      setBgSubmitting(false);
    }
  }

  async function handleBreakGlassLogout() {
    setError("");
    try {
      await fetch(`${apiBase}/logout`, { method: "POST" });
    } finally {
      setOperatorEmail("");
      setAuthMode(null);
      setBreakGlassExpiresAt(null);
      setSchools([]);
      setAuditLog([]);
      setSummaries({});
      setSetupBanner(null);
      setNeedsBreakGlassLogin(true);
    }
  }

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function toggleAuthMode(mode: StaffAuthMode) {
    setNewAuthModes((prev) =>
      prev.includes(mode) ? prev.filter((item) => item !== mode) : [...prev, mode]
    );
  }

  async function handleCreateSchool(event: FormEvent) {
    event.preventDefault();
    if (newAuthModes.length === 0) {
      setError("Select at least one staff login mode.");
      return;
    }
    setCreating(true);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode.trim() || undefined,
          status: newStatus,
          maxPupils: Number(newMaxPupils),
          authModes: newAuthModes,
        }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as {
        school: SchoolRecord;
        setupUrl: string;
        inviteExpiresAt: number;
      };
      setSetupBanner({
        code: data.school.code,
        setupUrl: data.setupUrl,
        expiresAt: data.inviteExpiresAt,
      });
      setNewCode("");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create school.");
    } finally {
      setCreating(false);
    }
  }

  async function handleLoadSummary(code: string) {
    setBusyCode(code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${code}/summary`, { cache: "no-store" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const summary = (await res.json()) as SchoolSummary;
      setSummaries((prev) => ({ ...prev, [code]: summary }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tenant counts.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleNewInvite(code: string) {
    setBusyCode(code);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools/${code}/invite`, { method: "POST" });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      const data = (await res.json()) as { setupUrl: string; inviteExpiresAt: number };
      setSetupBanner({
        code,
        setupUrl: data.setupUrl,
        expiresAt: data.inviteExpiresAt,
      });
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create setup invite.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleToggleSuspend(school: SchoolRecord) {
    const nextStatus = school.status === "suspended" ? "active" : "suspended";
    setBusyCode(school.code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${school.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update school status.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleWipeSchool(code: string) {
    const typed = window.prompt(
      `GDPR Wipe permanently deletes School ${code}'s isolated EU database and registry record.\n\nType ${code} to confirm:`
    );
    if (typed === null) return;
    if (typed.trim() !== code) {
      setError(`Wipe cancelled: entered value did not match ${code}.`);
      return;
    }
    setBusyCode(code);
    setError("");
    try {
      const res = await fetch(`${apiBase}/schools/${code}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmCode: code }),
      });
      if (!res.ok) throw new Error(await readErrorMessage(res));
      setSummaries((prev) => {
        const next = { ...prev };
        delete next[code];
        return next;
      });
      if (setupBanner?.code === code) setSetupBanner(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to wipe school.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleStartSupport(event: FormEvent) {
    event.preventDefault();
    if (!supportTarget) return;
    setBusyCode(supportTarget);
    setError("");
    setCopied(false);
    try {
      const res = await fetch(`${apiBase}/schools/${supportTarget}/support-session`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: supportReason.trim(),
          breakGlass: supportBreakGlass,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        supportUrl?: string;
        expiresAt?: number;
        error?: string;
        requiresBreakGlass?: boolean;
      } | null;
      if (!res.ok || !data?.supportUrl) {
        if (data?.requiresBreakGlass) {
          setSupportNeedsBreakGlass(true);
        }
        setError(data?.error ?? `Support session failed (${res.status})`);
        return;
      }
      setSetupBanner({
        code: supportTarget,
        setupUrl: data.supportUrl,
        expiresAt: data.expiresAt ?? Date.now() + 30 * 60_000,
        label: `Audited 30-min Support Session for School ${supportTarget}`,
      });
      setSupportTarget(null);
      setSupportReason("");
      setSupportBreakGlass(false);
      setSupportNeedsBreakGlass(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create support session.");
    } finally {
      setBusyCode("");
    }
  }

  async function handleCopySetupUrl() {
    if (!setupBanner) return;
    try {
      await navigator.clipboard.writeText(setupBanner.setupUrl);
      setCopied(true);
    } catch {
      setError("Clipboard copy failed. Please copy the link manually.");
    }
  }

  if (isBreakGlassMode && needsBreakGlassLogin) {
    return (
      <div className="admin-shell" style={{ maxWidth: 460, paddingTop: 48 }}>
        <header className="admin-header">
          <div>
            <h1 className="admin-title">SPLive Break-Glass Login</h1>
            <p className="admin-subtitle">Emergency operator access · Audited</p>
          </div>
        </header>

        {error && (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        )}

        <section className="panel">
          <form className="create-form" onSubmit={(e) => void handleBreakGlassLoginSubmit(e)}>
            <label className="field">
              <span>Break-glass passphrase</span>
              <input
                type="password"
                autoComplete="current-password"
                value={bgPassword}
                onChange={(e) => setBgPassword(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>6-digit authenticator code</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                autoComplete="one-time-code"
                placeholder="123456"
                value={bgTotp}
                onChange={(e) => setBgTotp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </label>
            <button type="submit" className="btn btn--primary" disabled={bgSubmitting}>
              {bgSubmitting ? "Verifying…" : "Sign In"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <h1 className="admin-title">SPLive Operator Console</h1>
          <p className="admin-subtitle">learn-admin.splive.uk · Zero access to pupil names or scores</p>
        </div>
        <div className="admin-actor">
          <span className="admin-pill">{operatorEmail || "Authenticating…"}</span>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadData()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
      </header>

      {authMode === "breakglass" && (
        <div className="banner banner--warning" role="status">
          <div>
            <strong>Break-Glass Emergency Session</strong>
            <div className="banner-meta">
              Signed in as {operatorEmail || "breakglass@splive.internal"}
              {breakGlassExpiresAt
                ? ` · expires ${new Date(breakGlassExpiresAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
                : ""}
            </div>
          </div>
          <div className="banner-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => void handleBreakGlassLogout()}
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}

      {setupBanner && (
        <div className="banner banner--success">
          <div>
            <strong>{setupBanner.label ?? `One-time setup link for School ${setupBanner.code}`}</strong>
            <div className="banner-meta">
              Expires {formatDateTime(setupBanner.expiresAt)} · {setupBanner.label ? "Real pupil names stay encrypted." : "Share directly with the School Admin."}
            </div>
            <code className="setup-url">{setupBanner.setupUrl}</code>
          </div>
          <div className="banner-actions">
            {setupBanner.label && (
              <a
                className="btn btn--primary"
                href={setupBanner.setupUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open Support Session
              </a>
            )}
            <button type="button" className="btn btn--primary" onClick={() => void handleCopySetupUrl()}>
              {copied ? "Copied" : "Copy Link"}
            </button>
            <button type="button" className="btn btn--secondary" onClick={() => setSetupBanner(null)}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <section className="panel">
        <h2 className="panel-title">+ New School</h2>
        <form className="create-form" onSubmit={(e) => void handleCreateSchool(e)}>
          <div className="field-row">
            <label className="field">
              <span>School code or DfE URN (optional, 4–7 digits)</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{4,7}"
                placeholder="Auto 5-digit or DfE URN (e.g. 134567)"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Initial status</span>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as "pilot" | "active")}
              >
                <option value="pilot">Pilot</option>
                <option value="active">Active</option>
              </select>
            </label>
            <label className="field">
              <span>Max pupils</span>
              <input
                type="number"
                min={10}
                max={5000}
                value={newMaxPupils}
                onChange={(e) => setNewMaxPupils(e.target.value)}
                required
              />
            </label>
          </div>

          <fieldset className="mode-fieldset">
            <legend>Allowed staff login modes</legend>
            <div className="mode-options">
              {ALL_STAFF_AUTH_MODES.map((mode) => (
                <label key={mode} className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={newAuthModes.includes(mode)}
                    onChange={() => toggleAuthMode(mode)}
                  />
                  <span>{AUTH_MODE_LABELS[mode]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <button type="submit" className="btn btn--primary" disabled={creating}>
              {creating ? "Provisioning EU Tenant…" : "Create School Tenant"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2 className="panel-title">Schools ({schools.length})</h2>
        {loading && schools.length === 0 ? (
          <p className="muted">Loading schools…</p>
        ) : schools.length === 0 ? (
          <p className="muted">No school tenants provisioned yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Portal</th>
                  <th>Status</th>
                  <th>Staff Auth Modes</th>
                  <th>DPA</th>
                  <th>Aggregate Counts</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {schools.map((school) => {
                  const summary = summaries[school.code];
                  const isBusy = busyCode === school.code;
                  return (
                    <tr key={school.code}>
                      <td>
                        <a href={school.portalUrl} target="_blank" rel="noreferrer">
                          learn-{school.code}.splive.uk
                        </a>
                        <div className="cell-sub">Max {school.maxPupils} pupils</div>
                      </td>
                      <td>
                        <span className={`badge badge--${school.status}`}>{school.status}</span>
                      </td>
                      <td>
                        <div className="badge-group">
                          {school.authModes.map((mode) => (
                            <span key={mode} className="badge badge--mode">
                              {mode}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        {school.dpaAcceptedAt ? (
                          <span>Accepted {formatDateTime(school.dpaAcceptedAt)}</span>
                        ) : (
                          <span className="muted">Pending</span>
                        )}
                      </td>
                      <td>
                        {summary ? (
                          <div className="cell-sub">
                            {summary.activeStaffCount} staff · {summary.classCount} classes ·{" "}
                            {summary.activePupilCount} pupils · vault:{" "}
                            {summary.hasRosterVault ? "yes" : "no"}
                          </div>
                        ) : (
                          <span className="muted">Not loaded</span>
                        )}
                      </td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            disabled={isBusy}
                            onClick={() => void handleLoadSummary(school.code)}
                          >
                            Counts
                          </button>
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            disabled={isBusy || school.status === "suspended"}
                            onClick={() => {
                              setSupportTarget(school.code);
                              setSupportReason("");
                              setSupportBreakGlass(false);
                              setSupportNeedsBreakGlass(false);
                              setError("");
                            }}
                          >
                            Support Login
                          </button>
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            disabled={isBusy}
                            onClick={() => void handleNewInvite(school.code)}
                          >
                            New Invite
                          </button>
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            disabled={isBusy}
                            onClick={() => void handleToggleSuspend(school)}
                          >
                            {school.status === "suspended" ? "Activate" : "Suspend"}
                          </button>
                          <button
                            type="button"
                            className="btn btn--danger btn--sm"
                            disabled={isBusy}
                            onClick={() => void handleWipeSchool(school.code)}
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

      <section className="panel">
        <h2 className="panel-title">Recent Audit Log</h2>
        {auditLog.length === 0 ? (
          <p className="muted">No operator actions recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Operator</th>
                  <th>Action</th>
                  <th>School</th>
                </tr>
              </thead>
              <tbody>
                {auditLog.map((entry) => (
                  <tr key={entry.id}>
                    <td>{formatDateTime(entry.created_at)}</td>
                    <td>{entry.actor_email}</td>
                    <td><code>{entry.action}</code></td>
                    <td>{entry.school_code}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {supportTarget && (
        <section className="panel" style={{ borderColor: "#d97706", background: "#fffbeb" }}>
          <h2 className="panel-title">Open Audited Support Session — School {supportTarget}</h2>
          <form className="create-form" onSubmit={(e) => void handleStartSupport(e)}>
            <label className="field">
              <span>Ticket / Reason (recorded in both Operator &amp; School audit logs)</span>
              <input
                type="text"
                placeholder="e.g. Ticket #412 — reset Year 4 teacher 2FA"
                value={supportReason}
                onChange={(e) => setSupportReason(e.target.value)}
                minLength={5}
                required
              />
            </label>
            {supportNeedsBreakGlass && (
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={supportBreakGlass}
                  onChange={(e) => setSupportBreakGlass(e.target.checked)}
                />
                <span>
                  Break-Glass override (school has not enabled 4h Support Access; logged prominently)
                </span>
              </label>
            )}
            <div className="banner-actions">
              <button
                type="submit"
                className="btn btn--primary"
                disabled={busyCode === supportTarget}
              >
                {busyCode === supportTarget ? "Generating…" : "Generate 30-Min Support Link"}
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setSupportTarget(null);
                  setSupportNeedsBreakGlass(false);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
