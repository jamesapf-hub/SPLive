import { useState } from "react";
import { copyShareUrl } from "../../shared/shareLink";
import { getTableStatus, getTrickyPairs, type HeatmapStore } from "../lib/heatmap";

interface TablePickerViewProps {
  selectedTables: number[];
  untimed: boolean;
  heatmap: HeatmapStore;
  onChangeTables: (tables: number[]) => void;
  onToggleUntimed: (untimed: boolean) => void;
  onStartPractice: () => void;
  onPracticeTricky: () => void;
  onBack: () => void;
}

const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const HARD_TABLES = [6, 7, 8, 9, 12];

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((n) => setB.has(n));
}

export function TablePickerView({
  selectedTables,
  untimed,
  heatmap,
  onChangeTables,
  onToggleUntimed,
  onStartPractice,
  onPracticeTricky,
  onBack,
}: TablePickerViewProps) {
  const [copied, setCopied] = useState(false);
  const trickyCount = getTrickyPairs(heatmap).length;
  const isAll = selectedTables.length === 0 || selectedTables.length === 12;
  const isHard = sameSet(selectedTables, HARD_TABLES);

  const handleShare = async () => {
    const ok = await copyShareUrl({
      tables: selectedTables.length > 0 ? selectedTables.join(",") : undefined,
      untimed: untimed ? "1" : undefined,
    });
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const toggleTable = (table: number) => {
    const active = new Set(selectedTables);
    if (active.has(table)) {
      active.delete(table);
    } else {
      active.add(table);
    }
    onChangeTables(Array.from(active).sort((a, b) => a - b));
  };

  const countLabel = isAll
    ? "Start All 1–12× (25 Qs)"
    : selectedTables.length === 1
      ? `Start ${selectedTables[0]}× Table (12 Qs)`
      : `Start Practice (${selectedTables.length} tables)`;

  return (
    <section className="card card--rainbow picker-card" aria-label="Practice setup">
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h2 className="hm-title">Practice Setup</h2>
        <button type="button" className="btn-ghost" onClick={onBack}>
          Done
        </button>
      </div>

      <div className="option-row" aria-label="Quick presets">
        <button
          type="button"
          className={`chip${isAll ? " chip--active" : ""}`}
          onClick={() => onChangeTables([])}
        >
          All (1–12×)
        </button>
        <button
          type="button"
          className={`chip${isHard ? " chip--active" : ""}`}
          onClick={() => onChangeTables([...HARD_TABLES])}
        >
          Hard (6, 7, 8, 9, 12)
        </button>
        {trickyCount > 0 && (
          <button
            type="button"
            className="chip chip--coral"
            onClick={onPracticeTricky}
          >
            My Tricky ({trickyCount})
          </button>
        )}
      </div>

      <div className="picker-grid" role="group" aria-label="Select times tables">
        {ALL_TABLES.map((t) => {
          const active = selectedTables.includes(t);
          const tableStatus = getTableStatus(heatmap, t);
          return (
            <button
              key={t}
              type="button"
              aria-pressed={active}
              className={`picker-table-btn${active ? " picker-table-btn--active" : ""}`}
              onClick={() => toggleTable(t)}
            >
              <span>{t}×</span>
              {(tableStatus === "missed" || tableStatus === "slow") && (
                <i
                  className={`hm-dot hm-dot--${tableStatus}`}
                  aria-label={tableStatus === "missed" ? "has missed facts" : "has slow facts"}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mode-toggle" role="tablist" aria-label="Timer option">
        <button
          type="button"
          role="tab"
          aria-selected={!untimed}
          className={`mode-btn${!untimed ? " mode-btn--active" : ""}`}
          onClick={() => onToggleUntimed(false)}
        >
          Timed (6s)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={untimed}
          className={`mode-btn${untimed ? " mode-btn--active" : ""}`}
          onClick={() => onToggleUntimed(true)}
        >
          Untimed (no timer)
        </button>
      </div>

      <div className="sub-actions-row">
        <button type="button" className="sub-chip" onClick={() => void handleShare()}>
          {copied ? "✓ Homework link copied" : "🔗 Copy homework link"}
        </button>
      </div>

      <button
        type="button"
        className="btn-primary"
        style={{ maxWidth: "none" }}
        onClick={onStartPractice}
      >
        {countLabel}
      </button>
    </section>
  );
}
