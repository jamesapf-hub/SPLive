import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { StaffAuthMode } from "../tenantHost";
import {
  staffApi,
  type ClassRecord,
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
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => void handleToggleActive(user)}
                      >
                        {user.active ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
