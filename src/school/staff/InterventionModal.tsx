import { useState } from "react";
import type { YearMathsLevel } from "../../maths/year/yearMathsGenerator";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import { WorksheetModal } from "../../shared/WorksheetModal";
import type { SchoolYear } from "../../shared/yearMeta";
import type { HeatmapPupilRow, HeatmapSkillSummary } from "./api";
import type { UnlockedVaultState } from "./VaultGateCard";

interface InterventionModalProps {
  skill: HeatmapSkillSummary;
  pupils: HeatmapPupilRow[];
  unlockedVault: UnlockedVaultState | null;
  canPinFocus: boolean;
  isCurrentFocus: boolean;
  onPinFocus: (skillId: string, label: string) => Promise<void>;
  onClose: () => void;
}

function mapSkillToWorksheet(skill: HeatmapSkillSummary):
  | { kind: "maths"; year: YearMathsLevel; topic: string; topicLabel: string }
  | { kind: "spelling"; year: SchoolYear; customTitle?: string } {
  const yearClamped = Math.min(6, Math.max(0, skill.yearGroup)) as SchoolYear;
  if (skill.subject === "words" || skill.subject === "phonics") {
    return {
      kind: "spelling",
      year: yearClamped,
      customTitle: `Intervention Pack — ${formatSkillLabel(skill.skillId)}`,
    };
  }
  const mathsYear = Math.min(5, Math.max(0, skill.yearGroup)) as YearMathsLevel;
  const parts = skill.skillId.split(".");
  const rawTopic = parts.length === 3 && parts[0] === "maths" ? parts[2] : "mixed";
  return {
    kind: "maths",
    year: mathsYear,
    topic: rawTopic,
    topicLabel: `Intervention: ${formatSkillLabel(skill.skillId)}`,
  };
}

export function InterventionModal({
  skill,
  pupils,
  unlockedVault,
  canPinFocus,
  isCurrentFocus,
  onPinFocus,
  onClose,
}: InterventionModalProps) {
  const [pinning, setPinning] = useState(false);
  const [showWorksheet, setShowWorksheet] = useState(false);
  const [pinnedMsg, setPinnedMsg] = useState("");

  const label = formatSkillLabel(skill.skillId);
  const focusGroup = pupils.filter((p) => p.cells[skill.skillId]?.status === "focus");
  const developingGroup = pupils.filter((p) => p.cells[skill.skillId]?.status === "developing");

  const displayName = (p: HeatmapPupilRow) =>
    unlockedVault ? unlockedVault.names[p.handle] ?? p.handle : p.handle;

  async function handlePin() {
    setPinning(true);
    try {
      await onPinFocus(skill.skillId, label);
      setPinnedMsg("Pinned as This Week's Focus!");
    } finally {
      setPinning(false);
    }
  }

  if (showWorksheet) {
    const ws = mapSkillToWorksheet(skill);
    if (ws.kind === "maths") {
      return (
        <WorksheetModal
          kind="maths"
          year={ws.year}
          topic={ws.topic}
          topicLabel={ws.topicLabel}
          onClose={() => setShowWorksheet(false)}
        />
      );
    }
    return (
      <WorksheetModal
        kind="spelling"
        year={ws.year}
        customTitle={ws.customTitle}
        onClose={() => setShowWorksheet(false)}
      />
    );
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={`Intervention group for ${label}`}>
      <div className="modal-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Intervention Group: {label}</h2>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              Class average: {skill.classPct !== null ? `${skill.classPct}%` : "Building data"} ·{" "}
              {focusGroup.length} focus / {developingGroup.length} developing
            </p>
          </div>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-body">
          {!unlockedVault && (
            <div className="banner banner--info">
              Unlock the E2EE roster vault to view real pupil names here (never sent to the server).
            </div>
          )}

          {pinnedMsg && <div className="banner banner--success">{pinnedMsg}</div>}

          <div className="form-stack">
            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                Focus Group (&lt;55%) — {focusGroup.length}
              </h3>
              {focusGroup.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No pupils currently in Focus.</p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {focusGroup.map((p) => (
                    <span key={p.id} className="badge hm-badge--focus">
                      {displayName(p)} ({p.cells[skill.skillId]?.pct ?? 0}%)
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 style={{ margin: "0 0 6px", fontSize: "0.9rem" }}>
                Developing Group (55–79%) — {developingGroup.length}
              </h3>
              {developingGroup.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No pupils currently in Developing.</p>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {developingGroup.map((p) => (
                    <span key={p.id} className="badge hm-badge--developing">
                      {displayName(p)} ({p.cells[skill.skillId]?.pct ?? 0}%)
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setShowWorksheet(true)}
          >
            🖨 Print Small-Group Worksheet Pack
          </button>
          {canPinFocus && (
            <button
              type="button"
              className="btn btn--primary"
              disabled={pinning || isCurrentFocus}
              onClick={() => void handlePin()}
            >
              {isCurrentFocus
                ? "✓ Pinned This Week"
                : pinning
                  ? "Pinning…"
                  : "Pin as This Week's Focus"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
