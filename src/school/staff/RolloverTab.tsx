import { useCallback, useEffect, useState, type FormEvent } from "react";
import { encryptRosterWithVaultKey } from "../cryptoVault";
import {
  staffApi,
  yearGroupLabel,
  type ClassRecord,
  type SchoolAuditEntry,
} from "./api";
import type { UnlockedVaultState } from "./VaultGateCard";

interface RolloverTabProps {
  schoolCode: string;
  classes: ClassRecord[];
  isSupport?: boolean;
  unlockedVault: UnlockedVaultState | null;
  onClassesChanged: () => Promise<void>;
  onVaultUnlocked: (state: UnlockedVaultState) => void;
  onVaultMetaUpdated: (version: number, payload: UnlockedVaultState["payload"]) => void;
  onSchoolWiped: () => void;
}

function suggestNextAcademicYear(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const start = now.getUTCMonth() >= 8 ? year + 1 : year;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

function suggestNextLabel(label: string, currentYear: number): string {
  if (currentYear === 0) {
    if (/^(rec|reception)\b/i.test(label)) return label.replace(/^(rec|reception)/i, "Y1");
    if (/^y0\b/i.test(label)) return label.replace(/^y0/i, "Y1");
  }
  const re = new RegExp(`^(y|year\\s*)${currentYear}(?=[\\s\\-_]|$)`, "i");
  return re.test(label) ? label.replace(re, `$1${currentYear + 1}`) : label;
}

export function RolloverTab({
  schoolCode,
  classes,
  isSupport = false,
  unlockedVault,
  onClassesChanged,
  onVaultUnlocked,
  onVaultMetaUpdated,
  onSchoolWiped,
}: RolloverTabProps) {
  const [newAcademicYear, setNewAcademicYear] = useState(() => suggestNextAcademicYear());
  const [deleteLeaverData, setDeleteLeaverData] = useState(true);
  const [carrySpellingSchedules, setCarrySpellingSchedules] = useState(true);
  const [classRenames, setClassRenames] = useState<Record<string, string>>({});
  const [rollingOver, setRollingOver] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Support access & school audit log state
  const [supportAccessUntil, setSupportAccessUntil] = useState(0);
  const [auditEntries, setAuditEntries] = useState<SchoolAuditEntry[]>([]);
  const [togglingSupport, setTogglingSupport] = useState(false);

  // GDPR Wipe state
  const [confirmCode, setConfirmCode] = useState("");
  const [wiping, setWiping] = useState(false);

  const loadGovernance = useCallback(async () => {
    try {
      const [policyRes, auditRes] = await Promise.all([
        staffApi.getSsoPolicy(),
        staffApi.listAuditLog(),
      ]);
      setSupportAccessUntil(policyRes.supportAccessUntil);
      setAuditEntries(auditRes.entries);
    } catch {
      // Keep quiet if unavailable.
    }
  }, []);

  useEffect(() => {
    void loadGovernance();
  }, [loadGovernance]);

  async function handleToggleSupportAccess(enabled: boolean) {
    setTogglingSupport(true);
    setError("");
    try {
      const res = await staffApi.setSupportAccess(enabled);
      setSupportAccessUntil(res.supportAccessUntil);
      await loadGovernance();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update support access.");
    } finally {
      setTogglingSupport(false);
    }
  }

  useEffect(() => {
    const initial: Record<string, string> = {};
    for (const cls of classes) {
      if (cls.yearGroup < 6) {
        initial[cls.id] = suggestNextLabel(cls.label, cls.yearGroup);
      }
    }
    setClassRenames(initial);
  }, [classes]);

  async function handleRollover(e: FormEvent) {
    e.preventDefault();
    const ok = window.confirm(
      `Run September Rollover to ${newAcademicYear}?\n\nThis promotes Reception–Year 5 up one year, signs out all pupil devices, archives Year 6 classes${deleteLeaverData ? ", and permanently deletes Year 6 leaver scores & accounts." : "."}`
    );
    if (!ok) return;

    setRollingOver(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.runRollover({
        newAcademicYear: newAcademicYear.trim(),
        deleteLeaverData,
        classRenames,
        carrySpellingSchedules,
      });

      let vaultNote = "";
      if (unlockedVault && res.deletedLeaverData && res.removedLeaverHandles.length > 0) {
        const nextNames = { ...unlockedVault.names };
        let pruned = 0;
        for (const handle of res.removedLeaverHandles) {
          if (handle in nextNames) {
            delete nextNames[handle];
            pruned += 1;
          }
        }
        if (pruned > 0) {
          const encrypted = await encryptRosterWithVaultKey(
            unlockedVault.payload,
            unlockedVault.vaultKey,
            nextNames
          );
          const saved = await staffApi.putVault(unlockedVault.version, encrypted);
          onVaultMetaUpdated(saved.version, encrypted);
          onVaultUnlocked({
            ...unlockedVault,
            version: saved.version,
            payload: encrypted,
            names: nextNames,
          });
          vaultNote = ` Pruned ${pruned} Year 6 name(s) from the encrypted vault.`;
        }
      }

      await onClassesChanged();
      setNotice(
        `Rollover complete for ${res.newAcademicYear}: promoted ${res.promotedClasses} classes (${res.promotedPupils} pupils — Coins, Water & Farmyard preserved), archived ${res.archivedClasses} Year 6 classes, handled ${res.removedLeavers} leavers${res.shiftedSpellings ? `, carried ${res.shiftedSpellings} spelling schedule(s) forward` : ""}.${vaultNote}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rollover failed.");
    } finally {
      setRollingOver(false);
    }
  }

  async function handleGdprWipe(e: FormEvent) {
    e.preventDefault();
    if (confirmCode.trim() !== schoolCode) {
      setError(`Type ${schoolCode} exactly to confirm permanent erasure.`);
      return;
    }
    setWiping(true);
    setError("");
    try {
      await staffApi.gdprWipe(schoolCode);
      onSchoolWiped();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to wipe school data.");
    } finally {
      setWiping(false);
    }
  }

  return (
    <div className="form-stack">
      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}
      {notice && <div className="banner banner--success">{notice}</div>}

      <section className="panel">
        <div>
          <h2 className="panel-title">September Academic Year Rollover</h2>
          <p className="muted">
            Promote Reception–Year 5 up one year group, sign out classroom devices, archive Year 6
            classes, and purge leavers cleanly for UK GDPR data minimisation.
          </p>
        </div>

        <form className="form-stack" onSubmit={(e) => void handleRollover(e)}>
          <div className="field-row">
            <label className="field">
              <span>New academic year (YYYY-YY)</span>
              <input
                type="text"
                pattern="\d{4}-\d{2}"
                value={newAcademicYear}
                onChange={(e) => setNewAcademicYear(e.target.value)}
                required
              />
            </label>
          </div>

          {classes.length === 0 ? (
            <p className="muted">No active classes to roll over.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Current Class</th>
                    <th>Pupils</th>
                    <th>Rollover Action</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((cls) => (
                    <tr key={cls.id}>
                      <td>
                        <strong>{cls.label}</strong> ({yearGroupLabel(cls.yearGroup)})
                      </td>
                      <td>{cls.pupilCount}</td>
                      <td>
                        {cls.yearGroup >= 6 ? (
                          <span className="badge badge--disabled">
                            Archive &amp; remove Year 6 leavers
                          </span>
                        ) : (
                          <div className="action-group" style={{ alignItems: "center" }}>
                            <span className="badge badge--active">
                              → {yearGroupLabel(cls.yearGroup + 1)}
                            </span>
                            <input
                              type="text"
                              value={classRenames[cls.id] ?? cls.label}
                              onChange={(e) =>
                                setClassRenames((prev) => ({
                                  ...prev,
                                  [cls.id]: e.target.value,
                                }))
                              }
                              aria-label={`New label for ${cls.label}`}
                              maxLength={40}
                              style={{
                                padding: "5px 8px",
                                border: "1px solid #c5cdd6",
                                borderRadius: 6,
                              }}
                            />
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={deleteLeaverData}
              onChange={(e) => setDeleteLeaverData(e.target.checked)}
            />
            <span>
              Permanently delete Year 6 leaver accounts, attempts, and rollups (recommended for UK
              GDPR data minimisation)
            </span>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={carrySpellingSchedules}
              onChange={(e) => setCarrySpellingSchedules(e.target.checked)}
            />
            <span>
              Carry scheduled weekly spelling lists forward to next academic year (+52 weeks, aligned to Monday)
            </span>
          </label>

          <div>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={rollingOver || classes.length === 0}
            >
              {rollingOver ? "Running rollover…" : "Run September Rollover"}
            </button>
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Support Access &amp; School Audit Log</h2>
            <p className="muted">
              Temporarily allow SPLive support engineers to help configure classes, SSO, or 2FA
              resets. Real pupil names always stay encrypted.
            </p>
          </div>
          {!isSupport && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={togglingSupport}
              onClick={() => void handleToggleSupportAccess(supportAccessUntil <= Date.now())}
            >
              {supportAccessUntil > Date.now()
                ? "Revoke Support Access"
                : "Allow Support Access (4h)"}
            </button>
          )}
        </div>

        {supportAccessUntil > Date.now() && (
          <div className="banner banner--warning">
            Support Access is enabled until{" "}
            {new Date(supportAccessUntil).toLocaleString("en-GB", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
            .
          </div>
        )}

        {auditEntries.length === 0 ? (
          <p className="muted">No security or support events recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Type</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {auditEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      {new Date(entry.created_at).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>{entry.actor_email}</td>
                    <td>
                      <span
                        className={`badge ${
                          entry.actor_type === "support" ? "badge--pending" : "badge--role"
                        }`}
                      >
                        {entry.actor_type}
                      </span>
                    </td>
                    <td>
                      <code>{entry.action}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel danger-panel">
        <div>
          <h2 className="panel-title">Delete All School Data (UK GDPR Erasure)</h2>
          <p className="muted">
            Permanently erases your school&apos;s isolated EU SQLite database (all staff accounts,
            classes, pupil handles, scores, and encrypted name vault) and removes{" "}
            <code>learn-{schoolCode}.splive.uk</code>. This cannot be undone.
          </p>
        </div>

        {isSupport ? (
          <div className="banner banner--warning">
            Full GDPR erasure is disabled during Support Sessions.
          </div>
        ) : (
          <form className="form-stack" onSubmit={(e) => void handleGdprWipe(e)}>
            <label className="field" style={{ maxWidth: 280 }}>
              <span>Type {schoolCode} to confirm permanent deletion</span>
              <input
                type="text"
                inputMode="numeric"
                value={confirmCode}
                onChange={(e) => setConfirmCode(e.target.value)}
                placeholder={schoolCode}
                required
              />
            </label>
            <div>
              <button
                type="submit"
                className="btn btn--danger"
                disabled={wiping || confirmCode.trim() !== schoolCode}
              >
                {wiping ? "Erasing all data…" : "Permanently Delete All School Data"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
