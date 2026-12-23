import { useEffect, useState } from "react";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import { staffApi, yearGroupLabel, type PupilDrilldownResponse } from "./api";

interface PupilDrilldownModalProps {
  pupilId: string;
  displayName: string;
  handle: string;
  onClose: () => void;
}

export function PupilDrilldownModal({
  pupilId,
  displayName,
  handle,
  onClose,
}: PupilDrilldownModalProps) {
  const [days, setDays] = useState<14 | 30 | 90>(30);
  const [data, setData] = useState<PupilDrilldownResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    staffApi
      .getPupilDrilldown(pupilId, days)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load pupil progress.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pupilId, days]);

  const maxRounds = Math.max(1, ...(data?.dailyTrend.map((d) => d.rounds) ?? [1]));

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Progress summary for ${displayName}`}>
      <div className="modal-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">{displayName}</h2>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              Handle: <code>{handle}</code>
              {data ? ` · ${yearGroupLabel(data.pupil.yearGroup)}` : ""}
              {data?.pupil.calmMode ? " · Calm Mode Default" : ""}
              {" · "}Parents&apos; Evening summary rendered strictly in browser memory.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8 }} className="no-print">
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => window.print()}>
              🖨 Print Summary
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="action-group modal-tabs no-print" role="tablist" aria-label="Timeframe">
          {([14, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={days === d}
              className={`btn btn--sm ${days === d ? "btn--primary" : "btn--secondary"}`}
              onClick={() => setDays(d)}
            >
              Last {d} days
            </button>
          ))}
        </div>

        <div className="modal-body">
          {error && <div className="banner banner--error">{error}</div>}
          {!data ? (
            <p className="muted">Loading pupil progress…</p>
          ) : (
            <div className="form-stack" style={{ opacity: loading ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            <div className="staff-kpi-grid" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              <div className="staff-kpi">
                <span className="staff-kpi-label">Rounds</span>
                <span className="staff-kpi-value">{data.totalRounds}</span>
              </div>
              <div className="staff-kpi">
                <span className="staff-kpi-label">Questions</span>
                <span className="staff-kpi-value">{data.totalQuestions}</span>
              </div>
              <div className="staff-kpi">
                <span className="staff-kpi-label">Accuracy</span>
                <span className="staff-kpi-value">
                  {data.overallPct !== null ? `${data.overallPct}%` : "—"}
                </span>
              </div>
              <div className="staff-kpi">
                <span className="staff-kpi-label">School / Home</span>
                <span className="staff-kpi-value" style={{ fontSize: "1.1rem" }}>
                  {data.schoolRounds} / {data.homeRounds}
                </span>
              </div>
            </div>

            {data.homeSchoolDivergence && (
              <div
                className="banner"
                style={{
                  background: "#EFF6FF",
                  borderColor: "#93C5FD",
                  color: "#1E3A8A",
                  fontSize: "0.86rem",
                  fontWeight: 700,
                }}
              >
                ℹ️ Home ({data.homePct}%) vs School ({data.schoolPct}%) gap — likely receiving helpful support at home. Smart Practice prioritises in-school results.
              </div>
            )}

            {typeof data.dueReviewCount === "number" && (
              <div className="staff-ov-pane" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span className="staff-ov-subhead" style={{ margin: 0 }}>
                  🧠 Smart Practice Queue: {data.dueReviewCount} item{data.dueReviewCount === 1 ? "" : "s"} due for review
                </span>
                {data.dueReviewItems && data.dueReviewItems.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {data.dueReviewItems.map((it) => (
                      <span
                        key={it.itemKey}
                        className="chip"
                        style={{ fontSize: "0.75rem", padding: "2px 8px" }}
                        title={`Leitner Box ${it.box} · missed ${it.wrongCount}×`}
                      >
                        {it.label} (B{it.box})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {data.dailyTrend.length > 0 && (
              <div className="staff-ov-pane">
                <span className="staff-ov-subhead">Daily Activity Trend (Last {data.days} days)</span>
                <div className="staff-bars" style={{ height: 84, gridTemplateColumns: `repeat(${data.dailyTrend.length}, minmax(0, 1fr))` }}>
                  {data.dailyTrend.map((pt) => (
                    <div key={pt.day} className="staff-bar-col" title={`${pt.day}: ${pt.rounds} round(s), ${pt.pct}%`}>
                      <div className="staff-bar-track">
                        <div className="staff-bar-fill" style={{ height: `${Math.round((pt.rounds / maxRounds) * 100)}%` }} />
                      </div>
                      <span className="staff-bar-label">{pt.day.slice(5)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="field-row">
              <div className="staff-ov-pane">
                <span className="staff-ov-subhead">Strongest Skills</span>
                {data.strongestSkills.length === 0 ? (
                  <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>Building secure skills yet.</p>
                ) : (
                  <div className="staff-subject-list">
                    {data.strongestSkills.map((s) => (
                      <div key={s.skillId} className="staff-subject-row">
                        <span>{formatSkillLabel(s.skillId)}</span>
                        <strong style={{ color: "var(--mint-dark)" }}>{s.pct}%</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="staff-ov-pane">
                <span className="staff-ov-subhead">Top Next Steps</span>
                {data.focusSkills.length === 0 ? (
                  <p className="muted" style={{ margin: 0, fontSize: "0.84rem" }}>No priority gaps right now.</p>
                ) : (
                  <div className="staff-subject-list">
                    {data.focusSkills.map((s) => (
                      <div key={s.skillId} className="staff-subject-row">
                        <span>{formatSkillLabel(s.skillId)}</span>
                        <strong style={{ color: "var(--amber-text)" }}>{s.pct}%</strong>
                      </div>
                    ))}
                  </div>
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
