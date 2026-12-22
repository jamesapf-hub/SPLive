import { useState } from "react";
import {
  formatDateTime,
  formatDemoPackText,
  type DemoPackRecord,
  type SchoolRecord,
} from "./adminTypes";

interface AdminDemoViewProps {
  loading: boolean;
  demos: DemoPackRecord[];
  emptyPilotSchools: SchoolRecord[];
  busyCode: string;
  creatingDemo: boolean;
  onCreateDemoSchool: () => void;
  onSeedDemo: (code: string) => void;
  onWipeSchool: (code: string) => void;
  onError: (msg: string) => void;
}

function CopyButton({
  value,
  label,
  onError,
}: {
  value: string;
  label?: string;
  onError: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onError("Clipboard copy failed. Please copy manually.");
    }
  }

  return (
    <button
      type="button"
      className="admin-btn admin-btn--secondary admin-btn--sm"
      onClick={() => void handleCopy()}
    >
      {copied ? "Copied" : (label ?? "Copy")}
    </button>
  );
}

export function AdminDemoView({
  loading,
  demos,
  emptyPilotSchools,
  busyCode,
  creatingDemo,
  onCreateDemoSchool,
  onSeedDemo,
  onWipeSchool,
  onError,
}: AdminDemoViewProps) {
  return (
    <div className="admin-workspace">
      {/* Top action strip */}
      <div className="admin-ov-band">
        <div className="admin-ov-head">
          <div>
            <h2 className="admin-ov-title">Pilot Demo Schools</h2>
            <p className="admin-demo-lead">
              Every demo school runs on real isolated EU storage with 3 classes, 24 fictional pupils, an encrypted Name Vault, and 14 days of practice history. Credentials auto-delete if a school is promoted to Active or wiped.
            </p>
          </div>
          <div className="admin-strip-actions">
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              disabled={creatingDemo}
              onClick={onCreateDemoSchool}
            >
              {creatingDemo ? "Creating Demo…" : "Create Demo School"}
            </button>
          </div>
        </div>

        {emptyPilotSchools.length > 0 && (
          <div className="admin-demo-empty-pilots">
            <span className="admin-ov-subhead">Unseeded Pilot Schools</span>
            <div className="admin-strip-actions">
              {emptyPilotSchools.map((s) => (
                <button
                  key={s.code}
                  type="button"
                  className="admin-btn admin-btn--secondary admin-btn--sm"
                  disabled={busyCode === s.code}
                  onClick={() => onSeedDemo(s.code)}
                >
                  {busyCode === s.code ? "Loading…" : `Load Demo into ${s.code}`}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Persisted Demo Schools */}
      {loading && demos.length === 0 ? (
        <div className="admin-empty">Loading demo schools…</div>
      ) : demos.length === 0 ? (
        <div className="admin-empty">
          No demo schools seeded yet. Click <strong>Create Demo School</strong> above to spin one up in a single click.
        </div>
      ) : (
        demos.map((demo) => {
          const isBusy = busyCode === demo.code;
          return (
            <section key={demo.code} className="admin-ov-band">
              <div className="admin-ov-head">
                <div>
                  <div className="admin-demo-title-row">
                    <h2 className="admin-ov-title">School {demo.code}</h2>
                    <span className="admin-badge admin-badge--pilot">pilot</span>
                    <span className="admin-ov-note">
                      {demo.counts.classes} classes · {demo.counts.pupils} pupils ·{" "}
                      {demo.counts.batches} rounds · Created {formatDateTime(demo.createdAt)}
                    </span>
                  </div>
                </div>
                <div className="admin-strip-actions">
                  <a
                    className="admin-btn admin-btn--primary admin-btn--sm"
                    href={demo.staffUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open Staff Portal
                  </a>
                  <a
                    className="admin-btn admin-btn--secondary admin-btn--sm"
                    href={demo.portalUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open Pupil Portal
                  </a>
                  <CopyButton
                    value={formatDemoPackText(demo)}
                    label="Copy Demo Pack"
                    onError={onError}
                  />
                  <button
                    type="button"
                    className="admin-btn admin-btn--danger admin-btn--sm"
                    disabled={isBusy}
                    onClick={() => onWipeSchool(demo.code)}
                  >
                    GDPR Wipe
                  </button>
                </div>
              </div>

              <div className="admin-demo-grid">
                <div className="admin-demo-cell">
                  <span className="admin-kpi-label">School Admin</span>
                  <span className="admin-ov-note">Whole-school overview, heatmaps, staff &amp; rollover</span>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.adminLogin.email}</code>
                    <CopyButton value={demo.adminLogin.email} onError={onError} />
                  </div>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.adminLogin.password}</code>
                    <CopyButton value={demo.adminLogin.password} onError={onError} />
                  </div>
                </div>

                <div className="admin-demo-cell">
                  <span className="admin-kpi-label">Teacher ({demo.teacherLogin.classLabel})</span>
                  <span className="admin-ov-note">Scoped strictly to {demo.teacherLogin.classLabel}</span>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.teacherLogin.email}</code>
                    <CopyButton value={demo.teacherLogin.email} onError={onError} />
                  </div>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.teacherLogin.password}</code>
                    <CopyButton value={demo.teacherLogin.password} onError={onError} />
                  </div>
                </div>

                <div className="admin-demo-cell">
                  <span className="admin-kpi-label">Encrypted Name Vault</span>
                  <span className="admin-ov-note">Unlocks fictional pupil names in browser memory</span>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.vaultPassphrase}</code>
                    <CopyButton value={demo.vaultPassphrase} label="Copy Pass" onError={onError} />
                  </div>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.recoveryKey}</code>
                    <CopyButton value={demo.recoveryKey} label="Copy Key" onError={onError} />
                  </div>
                </div>

                <div className="admin-demo-cell">
                  <span className="admin-kpi-label">Sample Pupil ({demo.samplePupil.classLabel})</span>
                  <span className="admin-ov-note">
                    {demo.samplePupil.displayName} · {demo.samplePupil.pinType} PIN
                  </span>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.samplePupil.handle}</code>
                    <CopyButton value={demo.samplePupil.handle} label="Copy Handle" onError={onError} />
                  </div>
                  <div className="admin-demo-row">
                    <code className="admin-demo-val">{demo.samplePupil.pin}</code>
                    <CopyButton value={demo.samplePupil.pin} label="Copy PIN" onError={onError} />
                  </div>
                </div>
              </div>

              <div className="admin-demo-steps">
                <span className="admin-ov-subhead">Suggested Teacher Walkthrough</span>
                <ol>
                  <li>Sign in as <strong>School Admin</strong> to explore Overview, 14-day bars, and whole-school Heatmaps.</li>
                  <li>Click <strong>Unlock Names</strong> with the Name Vault Passphrase to reveal the fictional pupil names.</li>
                  <li>Switch to <strong>Whiteboard Safe Mode</strong> (hides names/handles) and preview <strong>Print Login Cards</strong>.</li>
                  <li>Sign in as the <strong>{demo.teacherLogin.classLabel} Teacher</strong> to see class RBAC, then try the <strong>Sample Pupil</strong> portal.</li>
                </ol>
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
