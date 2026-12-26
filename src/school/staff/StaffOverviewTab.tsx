import { useCallback, useEffect, useState } from "react";
import { staffApi, type SchoolOverviewResponse, type StaffRole } from "./api";
import { SltReportModal } from "./SltReportModal";

interface StaffOverviewTabProps {
  role?: StaffRole;
  onOpenHeatmap: () => void;
  onOpenPupils: () => void;
}

const SUBJECT_LABELS: Record<string, string> = {
  maths: "Year Maths",
  words: "Spellings",
  phonics: "Phonics",
  gps: "Year 6 GPS",
  reading: "Reading",
  mtc: "Times Tables",
  blast: "5-Min Blast",
};

function formatNum(value: number): string {
  return value.toLocaleString("en-GB");
}

function formatYearLabel(yearGroup: number): string {
  return yearGroup === 0 ? "Reception" : `Year ${yearGroup}`;
}

function formatShortDay(isoDay: string): string {
  const parts = isoDay.split("-");
  if (parts.length !== 3) return isoDay;
  return `${parts[2]}/${parts[1]}`;
}

export function StaffOverviewTab({ role, onOpenHeatmap, onOpenPupils }: StaffOverviewTabProps) {
  const [data, setData] = useState<SchoolOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showSltReport, setShowSltReport] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.getOverview();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading && !data) {
    return (
      <section className="panel">
        <p className="muted">Loading overview…</p>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="panel">
        <div className="banner banner--error" role="alert">
          <span>{error || "Overview is currently unavailable."}</span>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => void loadOverview()}>
            Retry
          </button>
        </div>
      </section>
    );
  }

  const maxDailyRounds = Math.max(1, ...data.last14Days.map((d) => d.rounds));
  const totalSplit = data.homeVsSchool7d.schoolRounds + data.homeVsSchool7d.homeRounds;
  const schoolPct =
    totalSplit > 0 ? Math.round((data.homeVsSchool7d.schoolRounds / totalSplit) * 100) : null;

  return (
    <div className="staff-ov-wrap">
      {/* Section 1: Headline Totals */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              {data.scope === "school" ? "Whole-School Snapshot" : "Your Classes Snapshot"}
            </h2>
            <p className="muted">
              {data.dpaAccepted ? "DPA signed" : "DPA pending"} ·{" "}
              {data.hasRosterVault ? "Encrypted name vault ready" : "Name vault not set up yet"}
              {data.supportAccessActive ? " · Support access currently open" : ""}
            </p>
          </div>
          <div className="action-group">
            {(role === "admin" || role === "slt") && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setShowSltReport(true)}
              >
                SLT / Ofsted Report
              </button>
            )}
            <button type="button" className="btn btn--secondary btn--sm" onClick={onOpenPupils}>
              Classes &amp; Pupils
            </button>
            <button type="button" className="btn btn--primary btn--sm" onClick={onOpenHeatmap}>
              Open Heatmaps
            </button>
          </div>
        </div>

        <div className="staff-kpi-grid">
          <div className="staff-kpi">
            <span className="staff-kpi-label">Total Students</span>
            <span className="staff-kpi-value">{formatNum(data.totalStudents)}</span>
            <span className="staff-kpi-sub">
              {formatNum(data.liveStudentsNow)} live · {formatNum(data.activeStudents7d)} active 7d
            </span>
          </div>
          <div className="staff-kpi">
            <span className="staff-kpi-label">Classes</span>
            <span className="staff-kpi-value">{formatNum(data.totalClasses)}</span>
            <span className="staff-kpi-sub">
              {data.totalStaff !== null
                ? `${formatNum(data.totalStaff)} active staff`
                : `${formatNum(data.activeStudentsToday)} pupils practised today`}
            </span>
          </div>
          <div className="staff-kpi">
            <span className="staff-kpi-label">Rounds This Week</span>
            <span className="staff-kpi-value">{formatNum(data.rounds7d)}</span>
            <span className="staff-kpi-sub">
              {formatNum(data.roundsToday)} today · {formatNum(data.totalRounds)} all time
            </span>
          </div>
          <div className="staff-kpi">
            <span className="staff-kpi-label">7-Day Accuracy</span>
            <span className="staff-kpi-value staff-kpi-value--mint">
              {data.avgAccuracy7d !== null ? `${data.avgAccuracy7d}%` : "—"}
            </span>
            <span className="staff-kpi-sub">
              {formatNum(data.questionsToday)} Qs today · {formatNum(data.totalQuestions)} total
            </span>
          </div>
        </div>
      </section>

      {/* Section 2: 14-Day Activity & Subject Breakdown */}
      <section className="panel">
        <div className="staff-ov-split">
          <div className="staff-ov-pane">
            <div className="staff-ov-subhead">Daily Rounds — Last 14 Days</div>
            <div className="staff-bars" role="img" aria-label="14-day practice rounds">
              {data.last14Days.map((pt) => {
                const pct = Math.max(
                  pt.rounds > 0 ? 6 : 0,
                  Math.round((pt.rounds / maxDailyRounds) * 100)
                );
                return (
                  <div
                    key={pt.day}
                    className="staff-bar-col"
                    title={`${formatShortDay(pt.day)}: ${pt.rounds} rounds · ${pt.questions} questions`}
                  >
                    <div className="staff-bar-track">
                      <div className="staff-bar-fill" style={{ height: `${pct}%` }} />
                    </div>
                    <span className="staff-bar-label">{pt.day.slice(8)}</span>
                  </div>
                );
              })}
            </div>
            {schoolPct !== null && (
              <p className="muted">
                7-day split: {schoolPct}% school ({formatNum(data.homeVsSchool7d.schoolRounds)}) ·{" "}
                {100 - schoolPct}% home ({formatNum(data.homeVsSchool7d.homeRounds)})
              </p>
            )}
          </div>

          <div className="staff-ov-pane">
            <div className="staff-ov-subhead">Subjects — Last 7 Days</div>
            {data.subjectBreakdown7d.length === 0 ? (
              <p className="muted">No practice completed in the last 7 days yet.</p>
            ) : (
              <div className="staff-subject-list">
                {data.subjectBreakdown7d.map((item) => (
                  <div key={item.subject} className="staff-subject-row">
                    <span>{SUBJECT_LABELS[item.subject] ?? item.subject}</span>
                    <span className="staff-mono">
                      {formatNum(item.rounds)} rds ·{" "}
                      {item.accuracyPct !== null ? `${item.accuracyPct}%` : "—"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Classes Breakdown */}
      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Classes Breakdown</h2>
          <span className="muted">Counts only · Real pupil names stay encrypted</span>
        </div>

        {data.classBreakdown.length === 0 ? (
          <p className="muted">No active classes yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Year Group</th>
                  <th>Students</th>
                  <th>Active 7d</th>
                  <th>Rounds 7d</th>
                  <th>Accuracy 7d</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.classBreakdown.map((cls) => (
                  <tr key={cls.classId}>
                    <td>
                      <strong>{cls.label}</strong>
                    </td>
                    <td>{formatYearLabel(cls.yearGroup)}</td>
                    <td className="staff-mono">{formatNum(cls.students)}</td>
                    <td className="staff-mono">{formatNum(cls.active7d)}</td>
                    <td className="staff-mono">{formatNum(cls.rounds7d)}</td>
                    <td className="staff-mono">
                      {cls.accuracy7d !== null ? `${cls.accuracy7d}%` : "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={onOpenHeatmap}
                      >
                        Heatmap
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* Keep modal mounted cleanly inside overview */}
      {showSltReport && <SltReportModal onClose={() => setShowSltReport(false)} />}
    </div>
  );
}
