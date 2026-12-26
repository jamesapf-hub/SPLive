import { formatDateTime, type SchoolDiagnostics } from "./adminTypes";

interface TenantDiagnosticsModalProps {
  loading: boolean;
  error: string;
  diagnostics: SchoolDiagnostics | null;
  schoolCode: string;
  onRefresh: () => void;
  onClose: () => void;
}

export function TenantDiagnosticsModal({
  loading,
  error,
  diagnostics,
  schoolCode,
  onRefresh,
  onClose,
}: TenantDiagnosticsModalProps) {
  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Tenant Diagnostics">
      <div className="admin-modal">
        <div className="admin-modal-head">
          <h2 className="admin-modal-title">Diagnostics — School {schoolCode}</h2>
          <div className="admin-action-group">
            <button
              type="button"
              className="admin-btn admin-btn--secondary admin-btn--sm"
              disabled={loading}
              onClick={onRefresh}
            >
              {loading ? "Checking…" : "Re-run"}
            </button>
            <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <p className="admin-muted" style={{ marginTop: 0 }}>
          Zero pupil PII — infrastructure health, table counts, SSO flags, and audit action types only.
        </p>

        {error && <div className="admin-strip admin-strip--error">{error}</div>}
        {loading && !diagnostics && <div className="admin-empty">Running tenant diagnostics…</div>}

        {diagnostics && (
          <div className="admin-diag-grid">
            <div className="admin-diag-card">
              <div className="admin-kpi-label">DO Latency</div>
              <div className="admin-kpi-value">{diagnostics.latencyMs} ms</div>
              <div className="admin-kpi-sub">Checked {formatDateTime(diagnostics.checkedAt)}</div>
            </div>
            <div className="admin-diag-card">
              <div className="admin-kpi-label">Schema Health</div>
              <div className="admin-kpi-value">
                {diagnostics.schemaOk ? "OK" : `${diagnostics.missingTables.length} missing`}
              </div>
              <div className="admin-kpi-sub">
                {diagnostics.schemaOk
                  ? "All expected tables present"
                  : diagnostics.missingTables.join(", ")}
              </div>
            </div>
            <div className="admin-diag-card">
              <div className="admin-kpi-label">Active Lockouts</div>
              <div className="admin-kpi-value">{diagnostics.activeLockouts}</div>
              <div className="admin-kpi-sub">
                DPA: {diagnostics.dpaAccepted ? `Signed (${diagnostics.dpaVersion ?? "v1"})` : "Pending"}
              </div>
            </div>
            <div className="admin-diag-card">
              <div className="admin-kpi-label">SSO Configuration</div>
              <div className="admin-kpi-sub" style={{ marginTop: "0.35rem" }}>
                Entra ID: {diagnostics.ssoConfigured.entraTenantId ? "Configured" : "Not set"}
                <br />
                Google HD: {diagnostics.ssoConfigured.googleHostedDomain ? "Configured" : "Not set"}
                <br />
                Allowed Domains: {diagnostics.ssoConfigured.allowedDomainCount}
              </div>
            </div>

            <div className="admin-diag-wide">
              <h3 className="admin-ov-subhead">Row Counts</h3>
              <div className="admin-diag-counts">
                {Object.entries(diagnostics.tableCounts).map(([key, count]) => (
                  <span key={key} className="admin-badge admin-badge--mode">
                    {key}: {count}
                  </span>
                ))}
              </div>
            </div>

            <div className="admin-diag-wide">
              <h3 className="admin-ov-subhead">Recent Audit Actions</h3>
              {diagnostics.recentAuditActions.length === 0 ? (
                <p className="admin-muted">No tenant audit entries recorded yet.</p>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Action</th>
                        <th>Actor Type</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {diagnostics.recentAuditActions.map((entry, idx) => (
                        <tr key={`${entry.action}-${entry.createdAt}-${idx}`}>
                          <td><code className="admin-action-code">{entry.action}</code></td>
                          <td className="admin-mono-cell">{entry.actorType}</td>
                          <td className="admin-mono-cell">{formatDateTime(entry.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
