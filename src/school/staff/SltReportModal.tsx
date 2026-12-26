import { useEffect, useState } from "react";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import { staffApi, yearGroupLabel, type SltReportResponse } from "./api";

interface SltReportModalProps {
  onClose: () => void;
}

function fmtDelta(val: number | null, suffix = ""): string {
  if (val === null) return "—";
  if (val > 0) return `+${val}${suffix}`;
  return `${val}${suffix}`;
}

export function SltReportModal({ onClose }: SltReportModalProps) {
  const [report, setReport] = useState<SltReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    staffApi
      .getSltReport()
      .then((data) => setReport(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load report."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="SLT / Ofsted PDF Report">
      <div className="modal-card modal-card--wide w3-print-modal">
        <div className="panel-header no-print">
          <h2 className="panel-title">Term-on-Term SLT / Ofsted Report</h2>
          <div className="w3-row-wrap">
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={!report}
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="modal-body w3-print-body">
          {error && <div className="banner banner--error">{error}</div>}
          {loading && <p className="muted">Compiling 90-day term-on-term summary…</p>}

          {report && (
            <div className="w3-slt-sheet">
              <div className="w3-slt-head">
                <div>
                  <div className="w3-slip-kicker">Executive Learning Summary · Zero Pupil PII</div>
                  <h2 style={{ margin: "0.2rem 0" }}>
                    {report.schoolName || `School ${report.schoolCode}`}
                  </h2>
                  <p className="muted" style={{ margin: 0 }}>
                    Generated {new Date(report.generatedAt).toLocaleDateString("en-GB")} ·{" "}
                    {report.totalPupils} pupils · {report.totalClasses} active classes
                  </p>
                </div>
              </div>

              <div className="w3-slt-kpis">
                <div className="w3-slt-kpi">
                  <span>Active Pupils (90d)</span>
                  <strong>{report.currentTerm.activePupils}</strong>
                  <small>{fmtDelta(report.delta.activePupils)} vs prev term</small>
                </div>
                <div className="w3-slt-kpi">
                  <span>Rounds Completed</span>
                  <strong>{report.currentTerm.rounds}</strong>
                  <small>{fmtDelta(report.delta.rounds)} vs prev term</small>
                </div>
                <div className="w3-slt-kpi">
                  <span>Questions Answered</span>
                  <strong>{report.currentTerm.questions}</strong>
                  <small>{fmtDelta(report.delta.questions)} vs prev term</small>
                </div>
                <div className="w3-slt-kpi">
                  <span>Avg Accuracy</span>
                  <strong>
                    {report.currentTerm.accuracyPct !== null
                      ? `${report.currentTerm.accuracyPct}%`
                      : "—"}
                  </strong>
                  <small>{fmtDelta(report.delta.accuracyPct, "%")} vs prev term</small>
                </div>
              </div>

              <div className="w3-slt-split">
                <div>
                  <h3 className="w3-slt-h3">Year Group Breakdown</h3>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Year</th>
                        <th>Pupils</th>
                        <th>Active</th>
                        <th>Rounds</th>
                        <th>Accuracy</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.byYearGroup.map((yr) => (
                        <tr key={yr.yearGroup}>
                          <td>{yearGroupLabel(yr.yearGroup)}</td>
                          <td>{yr.pupils}</td>
                          <td>{yr.activePupils}</td>
                          <td>{yr.rounds}</td>
                          <td>{yr.accuracyPct !== null ? `${yr.accuracyPct}%` : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h3 className="w3-slt-h3">MTC &amp; Engagement</h3>
                  <p style={{ margin: "0 0 0.5rem" }}>
                    <strong>MTC Fact Attempts:</strong> {report.mtcReadiness.attempts}
                    <br />
                    <strong>MTC Accuracy:</strong>{" "}
                    {report.mtcReadiness.accuracyPct !== null
                      ? `${report.mtcReadiness.accuracyPct}%`
                      : "—"}
                    <br />
                    <strong>MTC Avg Speed:</strong>{" "}
                    {report.mtcReadiness.avgMs !== null
                      ? `${(report.mtcReadiness.avgMs / 1000).toFixed(1)}s`
                      : "—"}
                  </p>
                  <p style={{ margin: 0 }}>
                    <strong>School Rounds:</strong> {report.currentTerm.schoolRounds}
                    <br />
                    <strong>Home Rounds:</strong> {report.currentTerm.homeRounds}
                  </p>
                </div>
              </div>

              <div className="w3-slt-split">
                <div>
                  <h3 className="w3-slt-h3">Top Curriculum Strengths</h3>
                  {report.topStrengths.length === 0 ? (
                    <p className="muted">Not enough data yet (min 10 attempts per skill).</p>
                  ) : (
                    <ul className="w3-slip-list">
                      {report.topStrengths.map((s) => (
                        <li key={s.skillId}>
                          {formatSkillLabel(s.skillId)} — {s.accuracyPct}% ({s.attempts} Qs)
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <h3 className="w3-slt-h3">Priority Focus Areas</h3>
                  {report.priorityGaps.length === 0 ? (
                    <p className="muted">Not enough data yet (min 10 attempts per skill).</p>
                  ) : (
                    <ul className="w3-slip-list">
                      {report.priorityGaps.map((s) => (
                        <li key={s.skillId}>
                          {formatSkillLabel(s.skillId)} — {s.accuracyPct}% ({s.attempts} Qs)
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
