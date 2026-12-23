import { useCallback, useEffect, useState } from "react";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import type { EncryptedRosterVault } from "../cryptoVault";
import {
  staffApi,
  yearGroupLabel,
  type ClassFocusState,
  type ClassRecord,
  type HeatmapCell,
  type HeatmapResponse,
  type HeatmapSkillSummary,
  type HeatmapStatus,
  type StaffRole,
} from "./api";
import { InterventionModal } from "./InterventionModal";
import { MtcGridPanel } from "./MtcGridPanel";
import { PupilDrilldownModal } from "./PupilDrilldownModal";
import { VaultGateCard, type UnlockedVaultState } from "./VaultGateCard";

interface HeatmapTabProps {
  role: StaffRole;
  classes: ClassRecord[];
  vaultVersion: number;
  vaultPayload: EncryptedRosterVault | null;
  unlockedVault: UnlockedVaultState | null;
  onVaultUnlocked: (state: UnlockedVaultState) => void;
  onVaultMetaUpdated: (version: number, payload: EncryptedRosterVault) => void;
}

const STATUS_LABEL: Record<HeatmapStatus, string> = {
  secure: "Secure",
  developing: "Developing",
  focus: "Focus Area",
  insufficient: "Building Data",
};

function formatShortDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

function cellTooltip(label: string, cell: HeatmapCell): string {
  return `${label}: ${cell.correct}/${cell.attempts} correct (${cell.pct ?? 0}% weighted) · last ${formatShortDate(cell.lastAt)}`;
}

export function HeatmapTab({
  role,
  classes,
  vaultVersion,
  vaultPayload,
  unlockedVault,
  onVaultUnlocked,
  onVaultMetaUpdated,
}: HeatmapTabProps) {
  const canWholeSchool = role === "admin" || role === "slt";
  const [selectedClassId, setSelectedClassId] = useState<string>(() => {
    if (classes.length > 0) return classes[0].id;
    return canWholeSchool ? "all" : "";
  });
  const [subject, setSubject] = useState("all");
  const [context, setContext] = useState("all");
  const [days, setDays] = useState("30");
  const [whiteboardMode, setWhiteboardMode] = useState(false);

  const [data, setData] = useState<HeatmapResponse | null>(null);
  const [focusState, setFocusState] = useState<ClassFocusState | null>(null);
  const [targetDraft, setTargetDraft] = useState("250");
  const [savingFocus, setSavingFocus] = useState(false);
  const [interventionSkill, setInterventionSkill] = useState<HeatmapSkillSummary | null>(null);
  const [viewMode, setViewMode] = useState<"skills" | "mtc">("skills");
  const [drilldownPupil, setDrilldownPupil] = useState<{
    id: string;
    handle: string;
    displayName: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const loadHeatmap = useCallback(async () => {
    if (!selectedClassId) return;
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.getHeatmap({
        classId: selectedClassId,
        subject,
        context,
        days,
      });
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load heatmap.");
    } finally {
      setLoading(false);
    }
  }, [selectedClassId, subject, context, days]);

  useEffect(() => {
    void loadHeatmap();
  }, [loadHeatmap]);

  const loadFocus = useCallback(async () => {
    if (!selectedClassId || selectedClassId === "all") {
      setFocusState(null);
      return;
    }
    try {
      const f = await staffApi.getFocus(selectedClassId);
      setFocusState(f);
      setTargetDraft(String(f.monthlyTarget));
    } catch {
      setFocusState(null);
    }
  }, [selectedClassId]);

  useEffect(() => {
    void loadFocus();
  }, [loadFocus]);

  async function handlePinFocus(skillId: string, label: string) {
    if (!selectedClassId || selectedClassId === "all") return;
    setSavingFocus(true);
    try {
      const updated = await staffApi.putFocus({
        classId: selectedClassId,
        focusSkillId: skillId,
        focusLabel: label,
      });
      setFocusState(updated);
    } finally {
      setSavingFocus(false);
    }
  }

  async function handleClearFocus() {
    if (!selectedClassId || selectedClassId === "all") return;
    setSavingFocus(true);
    try {
      const updated = await staffApi.putFocus({
        classId: selectedClassId,
        clearFocus: true,
      });
      setFocusState(updated);
    } finally {
      setSavingFocus(false);
    }
  }

  async function handleSaveTarget() {
    if (!selectedClassId || selectedClassId === "all") return;
    const target = Math.max(20, Math.min(10000, Math.round(Number(targetDraft) || 250)));
    setSavingFocus(true);
    try {
      const updated = await staffApi.putFocus({ classId: selectedClassId, monthlyTarget: target });
      setFocusState(updated);
    } finally {
      setSavingFocus(false);
    }
  }

  async function handleToggleBoost(activate: boolean) {
    if (!selectedClassId || selectedClassId === "all") return;
    setSavingFocus(true);
    try {
      const updated = await staffApi.putFocus({
        classId: selectedClassId,
        ...(activate ? { activateClassBoost: true } : { clearBoost: true }),
      });
      setFocusState(updated);
    } finally {
      setSavingFocus(false);
    }
  }

  const prioritySkills =
    data?.skills
      .filter((s) => s.status === "focus" || s.status === "developing")
      .slice(0, 3) ?? [];

  if (!canWholeSchool && classes.length === 0) {
    return (
      <section className="panel">
        <h2 className="panel-title">Class Heatmap</h2>
        <p className="muted">
          No classes are assigned to your account yet. Ask your School Admin to assign your class.
        </p>
      </section>
    );
  }

  return (
    <div className="form-stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Learning Heatmap</h2>
            <p className="muted">
              Recency-weighted · Grey cells need at least 5 attempts before scoring red/amber/green.
            </p>
          </div>
          <button
            type="button"
            className={`btn btn--sm ${whiteboardMode ? "btn--wb-active" : "btn--secondary"}`}
            onClick={() => setWhiteboardMode((v) => !v)}
            aria-pressed={whiteboardMode}
          >
            {whiteboardMode ? "Exit Whiteboard Mode" : "Whiteboard Safe Mode"}
          </button>
        </div>

        <div className="filter-bar">
          <label className="field">
            <span>Class</span>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              {canWholeSchool && <option value="all">Whole School</option>}
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.label} ({yearGroupLabel(cls.yearGroup)})
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Subject</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="all">All Subjects</option>
              <option value="maths">Maths</option>
              <option value="mtc">Times Tables (MTC)</option>
              <option value="words">Spelling / Words</option>
              <option value="phonics">Phonics</option>
              <option value="gps">Year 6 GPS</option>
              <option value="reading">Reading</option>
              <option value="blast">5-Min Blast</option>
            </select>
          </label>

          <label className="field">
            <span>Where Practised</span>
            <select value={context} onChange={(e) => setContext(e.target.value)}>
              <option value="all">All Practice</option>
              <option value="school">In-School Hours Only</option>
              <option value="home">Home Practice Only</option>
            </select>
          </label>

          <label className="field">
            <span>Timeframe</span>
            <select value={days} onChange={(e) => setDays(e.target.value)}>
              <option value="14">Last 14 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </select>
          </label>
        </div>

        <div className="hm-legend">
          <span className="hm-legend-item">
            <span className="hm-swatch hm-cell--secure" /> 80%+ Secure
          </span>
          <span className="hm-legend-item">
            <span className="hm-swatch hm-cell--developing" /> 55–79% Developing
          </span>
          <span className="hm-legend-item">
            <span className="hm-swatch hm-cell--focus" /> &lt;55% Focus Area
          </span>
          <span className="hm-legend-item">
            <span className="hm-swatch hm-cell--insufficient" /> &lt;5 attempts (Building)
          </span>
          <span style={{ marginLeft: "auto", display: "inline-flex", gap: 6 }}>
            <button
              type="button"
              className={`btn btn--sm ${viewMode === "skills" ? "btn--primary" : "btn--secondary"}`}
              onClick={() => setViewMode("skills")}
            >
              Skill Heatmap
            </button>
            <button
              type="button"
              className={`btn btn--sm ${viewMode === "mtc" ? "btn--primary" : "btn--secondary"}`}
              onClick={() => setViewMode("mtc")}
            >
              12×12 MTC Grid
            </button>
          </span>
        </div>
      </section>

      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}

      {!whiteboardMode && !unlockedVault && (
        <VaultGateCard
          role={role}
          vaultVersion={vaultVersion}
          vaultPayload={vaultPayload}
          onUnlocked={onVaultUnlocked}
          onVaultUpdated={onVaultMetaUpdated}
        />
      )}

      {focusState && (
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">
                Class Monthly Target ({focusState.currentMonthKey}) — {focusState.monthTotal} / {focusState.monthlyTarget}
              </h3>
              <p className="muted" style={{ margin: "2px 0 0" }}>
                {focusState.monthRounds} rounds + {focusState.monthHarvests} crop harvests (collaborative class total, zero pupil rankings).
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {focusState.boostUntil ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={savingFocus}
                  onClick={() => void handleToggleBoost(false)}
                >
                  ⚡ Class Boost Active — End
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={savingFocus}
                  onClick={() => void handleToggleBoost(true)}
                >
                  ⚡ Class Boost (1 hr)
                </button>
              )}
              {!whiteboardMode && (
                <>
                  <input
                    type="number"
                    min={20}
                    max={10000}
                    value={targetDraft}
                    onChange={(e) => setTargetDraft(e.target.value)}
                    aria-label="Class monthly target"
                    style={{ width: 84, padding: "5px 8px", borderRadius: 6, border: "1px solid var(--hairline)" }}
                  />
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    disabled={savingFocus}
                    onClick={() => void handleSaveTarget()}
                  >
                    Set Target
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="wb-bar-track" style={{ height: 14 }}>
            <div
              className="wb-bar-fill hm-cell--secure"
              style={{
                width: `${Math.min(100, Math.round((focusState.monthTotal / Math.max(1, focusState.monthlyTarget)) * 100))}%`,
              }}
            />
          </div>

          {focusState.weeklyFocus && (
            <div className="banner banner--info" style={{ alignItems: "center" }}>
              <span>
                🎯 <strong>This Week&apos;s Focus:</strong> {focusState.weeklyFocus.label} (earns pupils Coins + Free Water!)
              </span>
              {!whiteboardMode && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  disabled={savingFocus}
                  onClick={() => void handleClearFocus()}
                >
                  Clear Focus
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {loading ? (
        <section className="panel">
          <p className="muted">Loading heatmap data…</p>
        </section>
      ) : viewMode === "mtc" ? (
        <MtcGridPanel
          classId={selectedClassId}
          pupils={data?.pupils ?? []}
          unlockedVault={unlockedVault}
          whiteboardMode={whiteboardMode}
        />
      ) : !data || data.skills.length === 0 ? (
        <section className="panel">
          <p className="muted">
            No completed pupil rounds match these filters yet. Once pupils finish a round on{" "}
            <code>learn-&#123;code&#125;.splive.uk</code>, progress will appear here automatically.
          </p>
        </section>
      ) : whiteboardMode ? (
        <section className="panel">
          <div className="banner banner--info">
            Whiteboard Safe Mode active — all individual pupil names and handles are hidden.
            {focusState && focusState.monthHarvests > 0 && (
              <strong> · 🌾 Class Harvests this month: {focusState.monthHarvests}</strong>
            )}
          </div>
          <div className="wb-grid">
            {data.skills.map((skill) => (
              <div key={skill.skillId} className="wb-card">
                <div className="wb-card-top">
                  <strong>{formatSkillLabel(skill.skillId)}</strong>
                  <span className={`badge hm-badge--${skill.status}`}>
                    {STATUS_LABEL[skill.status]}
                  </span>
                </div>
                <div className="wb-pct">
                  {skill.classPct !== null ? `${skill.classPct}%` : "—"}
                </div>
                <div className="wb-bar-track">
                  <div
                    className={`wb-bar-fill hm-cell--${skill.status}`}
                    style={{ width: `${skill.classPct ?? 0}%` }}
                  />
                </div>
                <div className="wb-meta">
                  {skill.assessedPupils} assessed · {skill.totalAttempts} questions answered
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {prioritySkills.length > 0 && (
            <section className="panel">
              <h3 className="panel-title">Priority Teaching Focus</h3>
              <div className="priority-row">
                {prioritySkills.map((skill) => (
                  <button
                    key={skill.skillId}
                    type="button"
                    className={`priority-chip hm-cell--${skill.status}`}
                    style={{ border: "1px solid var(--hairline)", textAlign: "left", cursor: "pointer" }}
                    onClick={() => setInterventionSkill(skill)}
                  >
                    <strong>{formatSkillLabel(skill.skillId)}</strong>
                    <span>
                      {skill.classPct}% · {skill.focusCount} red / {skill.developingCount} amber → Open Group
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="panel">
            <div className="table-wrap">
              <table className="hm-table">
                <thead>
                  <tr>
                    <th className="hm-sticky-col">Pupil</th>
                    {focusState?.weeklyFocus && <th className="hm-skill-col">Weekly Focus</th>}
                    {data.skills.map((skill) => (
                      <th key={skill.skillId} className="hm-skill-col">
                        <button
                          type="button"
                          onClick={() => setInterventionSkill(skill)}
                          style={{
                            background: "transparent",
                            border: 0,
                            color: "inherit",
                            font: "inherit",
                            cursor: "pointer",
                            textDecoration: "underline dotted",
                            padding: 0,
                          }}
                          title="Open intervention group & print worksheet pack"
                        >
                          {formatSkillLabel(skill.skillId)}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="hm-summary-row">
                    <td className="hm-sticky-col">
                      <strong>Class Average</strong>
                    </td>
                    {focusState?.weeklyFocus && (
                      <td className="hm-cell hm-cell--empty">
                        {Object.values(focusState.pupilCompletion).filter(Boolean).length}/
                        {data.pupils.length}
                      </td>
                    )}
                    {data.skills.map((skill) => (
                      <td
                        key={skill.skillId}
                        className={`hm-cell hm-cell--${skill.status}`}
                        title={`${skill.assessedPupils} pupils assessed · ${skill.totalAttempts} attempts`}
                      >
                        {skill.classPct !== null ? `${skill.classPct}%` : `${skill.totalAttempts}/5`}
                      </td>
                    ))}
                  </tr>

                  {data.pupils.map((pupil) => {
                    const label = unlockedVault
                      ? unlockedVault.names[pupil.handle] ?? pupil.handle
                      : pupil.handle;
                    return (
                      <tr key={pupil.id}>
                        <td className="hm-sticky-col">
                          <button
                            type="button"
                            onClick={() =>
                              setDrilldownPupil({ id: pupil.id, handle: pupil.handle, displayName: label })
                            }
                            style={{
                              background: "transparent",
                              border: 0,
                              padding: 0,
                              font: "inherit",
                              fontWeight: 700,
                              color: "inherit",
                              cursor: "pointer",
                              textDecoration: "underline dotted",
                            }}
                            title="View pupil progress drill-down & Parents' Evening summary"
                          >
                            {label}
                          </button>
                          {!unlockedVault && <span className="hm-lock-tag">locked</span>}
                        </td>
                        {focusState?.weeklyFocus && (
                          <td
                            className={`hm-cell ${
                              focusState.pupilCompletion[pupil.id]
                                ? "hm-cell--secure"
                                : "hm-cell--insufficient"
                            }`}
                          >
                            {focusState.pupilCompletion[pupil.id] ? "Done" : "Not yet"}
                          </td>
                        )}
                        {data.skills.map((skill) => {
                          const cell = pupil.cells[skill.skillId];
                          if (!cell) {
                            return (
                              <td key={skill.skillId} className="hm-cell hm-cell--empty">
                                —
                              </td>
                            );
                          }
                          return (
                            <td
                              key={skill.skillId}
                              className={`hm-cell hm-cell--${cell.status}`}
                              title={cellTooltip(formatSkillLabel(skill.skillId), cell)}
                            >
                              {cell.status === "insufficient"
                                ? `${cell.attempts}/5`
                                : `${cell.pct}%`}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {interventionSkill && data && (
        <InterventionModal
          skill={interventionSkill}
          pupils={data.pupils}
          unlockedVault={unlockedVault}
          canPinFocus={Boolean(selectedClassId && selectedClassId !== "all")}
          isCurrentFocus={focusState?.weeklyFocus?.skillId === interventionSkill.skillId}
          onPinFocus={handlePinFocus}
          onClose={() => setInterventionSkill(null)}
        />
      )}

      {drilldownPupil && (
        <PupilDrilldownModal
          pupilId={drilldownPupil.id}
          displayName={drilldownPupil.displayName}
          handle={drilldownPupil.handle}
          onClose={() => setDrilldownPupil(null)}
        />
      )}
    </div>
  );
}
