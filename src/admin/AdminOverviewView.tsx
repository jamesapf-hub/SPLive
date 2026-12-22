import type { AdminOverviewData } from "./adminTypes";

interface AdminOverviewViewProps {
  loading: boolean;
  overview: AdminOverviewData | null;
  onOpenSchools: () => void;
  onOpenProvision: () => void;
}

const APP_LABELS: Record<string, string> = {
  home: "Hub",
  blast: "5-Min Blast",
  maths: "Year Maths",
  "times-tables": "Times Tables",
  "quick-maths": "Quick Maths",
  words: "Spellings",
  phonics: "Phonics",
  gps: "Year 6 GPS",
  reading: "Reading",
  tv: "TV Mode",
};

function formatNum(value: number): string {
  return value.toLocaleString("en-GB");
}

function formatShortDay(isoDay: string): string {
  const parts = isoDay.split("-");
  if (parts.length !== 3) return isoDay;
  return `${parts[2]}/${parts[1]}`;
}

export function AdminOverviewView({
  loading,
  overview,
  onOpenSchools,
  onOpenProvision,
}: AdminOverviewViewProps) {
  if (loading && !overview) {
    return <div className="admin-empty">Loading overview metrics…</div>;
  }

  if (!overview) {
    return <div className="admin-empty">Overview metrics are currently unavailable.</div>;
  }

  const pub = overview.publicMetrics;
  const net = overview.network;
  const maxPublicVisits = pub
    ? Math.max(1, ...pub.last14Days.map((d) => d.visits))
    : 1;

  return (
    <div className="admin-workspace">
      {/* Section 1: Public learn.splive.uk */}
      <div className="admin-ov-band">
        <div className="admin-ov-head">
          <h2 className="admin-ov-title">learn.splive.uk Public Practice</h2>
          <span className="admin-ov-note">Anonymous · Zero cookies or IPs</span>
        </div>

        <div className="admin-kpi-grid">
          <div className="admin-kpi">
            <span className="admin-kpi-label">Live Now</span>
            <span className="admin-kpi-value admin-kpi-value--mint">
              {pub ? formatNum(pub.liveNow) : "—"}
            </span>
            <span className="admin-kpi-sub">Active tabs in last 90s</span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Total Visits</span>
            <span className="admin-kpi-value">
              {pub ? formatNum(pub.totalVisits) : "—"}
            </span>
            <span className="admin-kpi-sub">
              {pub
                ? `${formatNum(pub.visitsToday)} today · ${formatNum(pub.visits7d)} 7d · ${formatNum(pub.visits30d)} 30d`
                : "Metrics binding unavailable"}
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Public Rounds</span>
            <span className="admin-kpi-value">
              {pub ? formatNum(pub.totalRounds) : "—"}
            </span>
            <span className="admin-kpi-sub">
              {pub
                ? `${formatNum(pub.roundsToday)} today · ${formatNum(pub.rounds7d)} 7d`
                : "—"}
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Questions Answered</span>
            <span className="admin-kpi-value">
              {pub ? formatNum(pub.totalQuestions) : "—"}
            </span>
            <span className="admin-kpi-sub">
              {pub ? `${formatNum(pub.questionsToday)} today` : "—"}
            </span>
          </div>
        </div>

        {pub && (
          <div className="admin-ov-split">
            <div className="admin-ov-pane">
              <div className="admin-ov-subhead">Daily Visits — Last 14 Days</div>
              <div className="admin-bars" role="img" aria-label="14-day public visit counts">
                {pub.last14Days.map((pt) => {
                  const pct = Math.max(pt.visits > 0 ? 6 : 0, Math.round((pt.visits / maxPublicVisits) * 100));
                  return (
                    <div
                      key={pt.day}
                      className="admin-bar-col"
                      title={`${formatShortDay(pt.day)}: ${pt.visits} visits · ${pt.rounds} rounds · ${pt.questions} questions`}
                    >
                      <div className="admin-bar-track">
                        <div className="admin-bar-fill" style={{ height: `${pct}%` }} />
                      </div>
                      <span className="admin-bar-label">{pt.day.slice(8)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="admin-ov-pane">
              <div className="admin-ov-subhead">Today&apos;s Top Areas</div>
              {pub.topAppsToday.length === 0 ? (
                <p className="admin-muted">No visits recorded today yet.</p>
              ) : (
                <div className="admin-app-list">
                  {pub.topAppsToday.slice(0, 6).map((item) => (
                    <div key={item.app} className="admin-app-row">
                      <span>{APP_LABELS[item.app] ?? item.app}</span>
                      <span className="admin-mono-cell">{formatNum(item.visits)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Section 2: Schools Network */}
      <div className="admin-ov-band">
        <div className="admin-ov-head">
          <h2 className="admin-ov-title">SPLive Schools Network</h2>
          <div className="admin-strip-actions">
            <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onOpenSchools}>
              Manage Schools
            </button>
            <button type="button" className="admin-btn admin-btn--primary admin-btn--sm" onClick={onOpenProvision}>
              New School
            </button>
          </div>
        </div>

        <div className="admin-kpi-grid">
          <div className="admin-kpi">
            <span className="admin-kpi-label">Schools</span>
            <span className="admin-kpi-value">{formatNum(net.schoolsTotal)}</span>
            <span className="admin-kpi-sub">
              {net.schoolsActive} active · {net.schoolsPilot} pilot · {net.schoolsSuspended} suspended
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Total Students</span>
            <span className="admin-kpi-value">{formatNum(net.totalStudents)}</span>
            <span className="admin-kpi-sub">
              {formatNum(net.liveStudentsNow)} live · {formatNum(net.activeStudents7d)} active 7d
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">Staff &amp; Classes</span>
            <span className="admin-kpi-value">{formatNum(net.totalStaff)}</span>
            <span className="admin-kpi-sub">
              {formatNum(net.totalClasses)} active classes · {net.vaultsConfigured}/{net.schoolsTotal} vaults
            </span>
          </div>
          <div className="admin-kpi">
            <span className="admin-kpi-label">School Practice</span>
            <span className="admin-kpi-value">{formatNum(net.schoolRounds7d)}</span>
            <span className="admin-kpi-sub">
              Rounds 7d · {formatNum(net.schoolQuestionsTotal)} questions · {net.dpaAccepted} DPA signed
            </span>
          </div>
        </div>
      </div>

      {/* Section 3: Schools Snapshot Table */}
      <div className="admin-ov-band admin-ov-band--flush">
        <div className="admin-ov-head admin-ov-head--padded">
          <h2 className="admin-ov-title">Schools Snapshot</h2>
          <span className="admin-ov-note">Counts only · Pupil names encrypted</span>
        </div>

        {overview.schools.length === 0 ? (
          <div className="admin-empty">No school tenants provisioned yet.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Portal</th>
                  <th>Status</th>
                  <th>Students</th>
                  <th>Live</th>
                  <th>Active 7d</th>
                  <th>Classes</th>
                  <th>Rounds 7d</th>
                  <th>DPA</th>
                  <th>Vault</th>
                </tr>
              </thead>
              <tbody>
                {overview.schools.map((row) => (
                  <tr key={row.code}>
                    <td>
                      <a
                        className="admin-portal-link"
                        href={row.portalUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        learn-{row.code}.splive.uk
                      </a>
                    </td>
                    <td>
                      <span className={`admin-badge admin-badge--${row.status}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="admin-mono-cell">
                      {row.reachable ? formatNum(row.activePupilCount) : "—"}
                    </td>
                    <td className="admin-mono-cell">
                      {row.reachable ? formatNum(row.livePupilCount) : "—"}
                    </td>
                    <td className="admin-mono-cell">
                      {row.reachable ? formatNum(row.activePupils7d) : "—"}
                    </td>
                    <td className="admin-mono-cell">
                      {row.reachable ? formatNum(row.classCount) : "—"}
                    </td>
                    <td className="admin-mono-cell">
                      {row.reachable ? formatNum(row.rounds7d) : "—"}
                    </td>
                    <td>
                      <span className={row.dpaAccepted ? "admin-mono-cell" : "admin-muted"}>
                        {row.dpaAccepted ? "Signed" : "Pending"}
                      </span>
                    </td>
                    <td>
                      <span className={row.hasRosterVault ? "admin-mono-cell" : "admin-muted"}>
                        {row.hasRosterVault ? "Set" : "None"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
