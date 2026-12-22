import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { StaffAuthMode } from "../tenantHost";
import {
  staffApi,
  type ClassRecord,
  type SsoPolicy,
  type StaffRole,
  type StaffUserRecord,
} from "./api";

interface StaffUsersTabProps {
  authModes: StaffAuthMode[];
  classes: ClassRecord[];
}

const AUTH_LABELS: Record<StaffAuthMode, string> = {
  local: "Dedicated School User List",
  microsoft: "Microsoft 365 SSO",
  google: "Google Workspace SSO",
};

export function StaffUsersTab({ authModes, classes }: StaffUsersTabProps) {
  const [users, setUsers] = useState<StaffUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inviteBanner, setInviteBanner] = useState<{ email: string; url: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Invite form state
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("teacher");
  const [authMethod, setAuthMethod] = useState<StaffAuthMode>(authModes[0] ?? "local");
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // SSO tenant lock & Entra group mapping state
  const [domainsInput, setDomainsInput] = useState("");
  const [entraTenantId, setEntraTenantId] = useState("");
  const [googleHd, setGoogleHd] = useState("");
  const [adminGroupId, setAdminGroupId] = useState("");
  const [sltGroupId, setSltGroupId] = useState("");
  const [teacherGroupId, setTeacherGroupId] = useState("");
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [policyNotice, setPolicyNotice] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.listUsers();
      setUsers(res.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load staff accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    void staffApi
      .getSsoPolicy()
      .then(({ policy }) => {
        setDomainsInput(policy.allowedDomains.join(", "));
        setEntraTenantId(policy.entraTenantId ?? "");
        setGoogleHd(policy.googleHostedDomain ?? "");
        setAdminGroupId(policy.entraAdminGroupId ?? "");
        setSltGroupId(policy.entraSltGroupId ?? "");
        setTeacherGroupId(policy.entraTeacherGroupId ?? "");
      })
      .catch(() => undefined);
  }, []);

  async function handleSavePolicy(e: FormEvent) {
    e.preventDefault();
    setSavingPolicy(true);
    setError("");
    setPolicyNotice("");
    try {
      const payload: SsoPolicy = {
        allowedDomains: domainsInput
          .split(",")
          .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
          .filter(Boolean),
        entraTenantId: entraTenantId.trim() || null,
        googleHostedDomain: googleHd.trim().toLowerCase() || null,
        entraAdminGroupId: adminGroupId.trim() || null,
        entraSltGroupId: sltGroupId.trim() || null,
        entraTeacherGroupId: teacherGroupId.trim() || null,
      };
      const res = await staffApi.putSsoPolicy(payload);
      setDomainsInput(res.policy.allowedDomains.join(", "));
      setPolicyNotice("SSO domain, tenant lock, and Entra group mapping saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save SSO policy.");
    } finally {
      setSavingPolicy(false);
    }
  }

  async function handleResetMfa(user: StaffUserRecord) {
    const ok = window.confirm(`Reset 2FA authenticator for ${user.email}?`);
    if (!ok) return;
    setError("");
    try {
      await staffApi.resetStaffMfa(user.id);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset 2FA.");
    }
  }

  function toggleInviteClass(classId: string) {
    setSelectedClassIds((prev) =>
      prev.includes(classId) ? prev.filter((id) => id !== classId) : [...prev, classId]
    );
  }

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError("");
    setInviteBanner(null);
    setCopied(false);
    try {
      const res = await staffApi.createUser({
        email: email.trim(),
        role,
        authMethod,
        classIds: role === "teacher" ? selectedClassIds : [],
      });
      if (res.setupUrlPath) {
        setInviteBanner({
          email: res.user.email,
          url: `${window.location.origin}${res.setupUrlPath}`,
        });
      }
      setEmail("");
      setSelectedClassIds([]);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite staff member.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(user: StaffUserRecord) {
    setError("");
    try {
      await staffApi.updateUser(user.id, { active: !user.active });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update staff account.");
    }
  }

  async function handleToggleUserClass(user: StaffUserRecord, classId: string) {
    setError("");
    const nextClassIds = user.classIds.includes(classId)
      ? user.classIds.filter((id) => id !== classId)
      : [...user.classIds, classId];
    try {
      await staffApi.updateUser(user.id, { classIds: nextClassIds });
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update class assignment.");
    }
  }

  async function handleCopyInvite() {
    if (!inviteBanner) return;
    try {
      await navigator.clipboard.writeText(inviteBanner.url);
      setCopied(true);
    } catch {
      setError("Clipboard copy failed. Please copy the invite link manually.");
    }
  }

  return (
    <div className="form-stack">
      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}

      {inviteBanner && (
        <div className="banner banner--success">
          <div>
            <strong>One-time setup link for {inviteBanner.email}</strong>
            <code className="code-block" style={{ marginTop: 6 }}>
              {inviteBanner.url}
            </code>
          </div>
          <div className="action-group">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => void handleCopyInvite()}
            >
              {copied ? "Copied" : "Copy Link"}
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setInviteBanner(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <section className="panel">
        <h2 className="panel-title">+ Invite Staff Member</h2>
        <form className="form-stack" onSubmit={(e) => void handleInvite(e)}>
          <div className="field-row">
            <label className="field">
              <span>Staff email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="teacher@school.sch.uk"
              />
            </label>
            <label className="field">
              <span>Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
                <option value="teacher">Teacher / TA (assigned classes only)</option>
                <option value="slt">SLT / Subject Lead (read-only whole school)</option>
                <option value="admin">School Admin (full control)</option>
              </select>
            </label>
            <label className="field">
              <span>Sign-in method</span>
              <select
                value={authMethod}
                onChange={(e) => setAuthMethod(e.target.value as StaffAuthMode)}
              >
                {authModes.map((m) => (
                  <option key={m} value={m}>
                    {AUTH_LABELS[m]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {role === "teacher" && classes.length > 0 && (
            <div className="field">
              <span>Assigned classes</span>
              <div className="checkbox-group">
                {classes.map((cls) => (
                  <label key={cls.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={selectedClassIds.includes(cls.id)}
                      onChange={() => toggleInviteClass(cls.id)}
                    />
                    <span>{cls.label}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <button type="submit" className="btn btn--primary" disabled={creating}>
              {creating ? "Creating invite…" : "Add Staff Account"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <h2 className="panel-title">Dedicated School Staff List ({users.length})</h2>
        {loading ? (
          <p className="muted">Loading staff accounts…</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Auth</th>
                  <th>2FA</th>
                  <th>Classes</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.email}</strong>
                      {user.authMethod === "local" && !user.hasPassword && (
                        <div>
                          <span className="badge badge--pending">Pending setup</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="badge badge--role">{user.role}</span>
                    </td>
                    <td>{user.authMethod}</td>
                    <td>{user.mfaEnabled ? "Enabled" : "Off"}</td>
                    <td>
                      {user.role === "admin" || user.role === "slt" ? (
                        <span className="muted">All classes</span>
                      ) : classes.length === 0 ? (
                        <span className="muted">No classes yet</span>
                      ) : (
                        <div className="checkbox-group">
                          {classes.map((cls) => (
                            <label key={cls.id} className="checkbox-row">
                              <input
                                type="checkbox"
                                checked={user.classIds.includes(cls.id)}
                                onChange={() => void handleToggleUserClass(user, cls.id)}
                              />
                              <span>{cls.label}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${user.active ? "badge--active" : "badge--disabled"}`}
                      >
                        {user.active ? "active" : "disabled"}
                      </span>
                    </td>
                    <td>
                      <div className="action-group">
                        {user.mfaEnabled && (
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => void handleResetMfa(user)}
                          >
                            Reset 2FA
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => void handleToggleActive(user)}
                        >
                          {user.active ? "Disable" : "Enable"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div>
          <h2 className="panel-title">SSO Domain Lock &amp; Microsoft Entra Groups</h2>
          <p className="muted">
            Restrict SSO sign-ins to your school&apos;s own domain, Microsoft Entra Tenant ID (
            <code>tid</code>), or Google Workspace Hosted Domain (<code>hd</code>). Central OAuth
            callback: <code>https://auth.splive.uk/sso/callback/microsoft</code> (or{" "}
            <code>/google</code>).
          </p>
        </div>

        {policyNotice && <div className="banner banner--success">{policyNotice}</div>}

        <form className="form-stack" onSubmit={(e) => void handleSavePolicy(e)}>
          <div className="field-row">
            <label className="field">
              <span>Allowed email domains (comma-separated)</span>
              <input
                type="text"
                placeholder="oakwood.sch.uk"
                value={domainsInput}
                onChange={(e) => setDomainsInput(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Microsoft Entra Tenant ID (tid)</span>
              <input
                type="text"
                placeholder="Optional GUID"
                value={entraTenantId}
                onChange={(e) => setEntraTenantId(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Google Hosted Domain (hd)</span>
              <input
                type="text"
                placeholder="e.g. oakwood.sch.uk"
                value={googleHd}
                onChange={(e) => setGoogleHd(e.target.value)}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Entra Admin Group Object ID (optional)</span>
              <input
                type="text"
                placeholder="Maps group → School Admin"
                value={adminGroupId}
                onChange={(e) => setAdminGroupId(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Entra SLT Group Object ID (optional)</span>
              <input
                type="text"
                placeholder="Maps group → SLT (read-only)"
                value={sltGroupId}
                onChange={(e) => setSltGroupId(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Entra Teacher Group Object ID (optional)</span>
              <input
                type="text"
                placeholder="Maps group → Teacher"
                value={teacherGroupId}
                onChange={(e) => setTeacherGroupId(e.target.value)}
              />
            </label>
          </div>

          <div>
            <button type="submit" className="btn btn--primary" disabled={savingPolicy}>
              {savingPolicy ? "Saving…" : "Save SSO & Group Policy"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
