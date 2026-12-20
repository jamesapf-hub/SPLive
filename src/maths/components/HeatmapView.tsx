import { Fragment, useEffect, useState } from "react";
import {
  getFactStats,
  getTrickyPairs,
  summarizeHeatmap,
  type HeatmapStore,
} from "../lib/heatmap";

interface HeatmapViewProps {
  heatmap: HeatmapStore;
  onBack: () => void;
  onClear: () => void;
  onDrillTable: (table: number) => void;
  onPracticeTricky: () => void;
  onOpenPicker: () => void;
}

const TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function HeatmapView({
  heatmap,
  onBack,
  onClear,
  onDrillTable,
  onPracticeTricky,
  onOpenPicker,
}: HeatmapViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number } | null>(null);
  const [selectedTable, setSelectedTable] = useState<number | null>(null);

  const summary = summarizeHeatmap(heatmap);
  const tricky = getTrickyPairs(heatmap);

  useEffect(() => {
    if (!confirmClear) return undefined;
    const timer = window.setTimeout(() => setConfirmClear(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    setSelectedCell(null);
    setSelectedTable(null);
    onClear();
  };

  const selectedStats = selectedCell
    ? getFactStats(heatmap, selectedCell.r, selectedCell.c)
    : undefined;

  const statusLabel = selectedStats
    ? selectedStats.status === "fast"
      ? `Fast (${(selectedStats.lastMs / 1000).toFixed(1)}s)`
      : selectedStats.status === "slow"
        ? `Slow (${(selectedStats.lastMs / 1000).toFixed(1)}s)`
        : "Missed"
    : "Not tried yet";

  return (
    <section className="card card--rainbow heatmap-card" aria-label="12 by 12 personal heat map">
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <h2 className="hm-title">12×12 Heat Map</h2>
        <button
          type="button"
          className={`hm-clear-btn${confirmClear ? " hm-clear-btn--confirm" : ""}`}
          disabled={summary.totalSeen === 0 && !confirmClear}
          onClick={handleClearClick}
        >
          {confirmClear ? "Tap to clear" : "Clear"}
        </button>
      </div>

      <div className="hm-legend" aria-label="Heat map key">
        <span className="hm-legend-item">
          <i className="hm-dot hm-dot--fast" /> Fast ≤4s ({summary.fast})
        </span>
        <span className="hm-legend-item">
          <i className="hm-dot hm-dot--slow" /> Slow &gt;4s ({summary.slow})
        </span>
        <span className="hm-legend-item">
          <i className="hm-dot hm-dot--missed" /> Missed ({summary.missed})
        </span>
        <span className="hm-legend-item">
          <i className="hm-dot hm-dot--unseen" /> Untried
        </span>
      </div>

      <div className="heatmap-grid-wrap">
        <div className="heatmap-grid" role="grid" aria-label="Times tables 1 to 12 heat map">
          <div className="hm-corner" aria-hidden="true">×</div>
          {TABLES.map((c) => (
            <button
              key={`h-col-${c}`}
              type="button"
              className={`hm-head${selectedTable === c ? " hm-head--active" : ""}`}
              aria-label={`Select ${c} times table`}
              onClick={() => {
                setSelectedCell(null);
                setSelectedTable(c);
              }}
            >
              {c}
            </button>
          ))}

          {TABLES.map((r) => (
            <Fragment key={`row-${r}`}>
              <button
                type="button"
                className={`hm-head${selectedTable === r ? " hm-head--active" : ""}`}
                aria-label={`Select ${r} times table`}
                onClick={() => {
                  setSelectedCell(null);
                  setSelectedTable(r);
                }}
              >
                {r}
              </button>
              {TABLES.map((c) => {
                const stats = getFactStats(heatmap, r, c);
                const statusClass = stats ? `hm-cell--${stats.status}` : "hm-cell--unseen";
                const isSelected =
                  (selectedCell?.r === r && selectedCell?.c === c) ||
                  selectedTable === r ||
                  selectedTable === c;
                return (
                  <button
                    key={`${r}x${c}`}
                    type="button"
                    className={`hm-cell ${statusClass}${isSelected ? " hm-cell--selected" : ""}`}
                    aria-label={`${r} times ${c} equals ${r * c}, ${
                      stats ? stats.status : "not tried"
                    }`}
                    onClick={() => {
                      setSelectedTable(null);
                      setSelectedCell({ r, c });
                    }}
                  >
                    {r * c}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div className="hm-detail-bar" role="status" aria-live="polite">
        {selectedCell ? (
          <>
            <span className="hm-detail-text">
              <strong>
                {selectedCell.r} × {selectedCell.c} = {selectedCell.r * selectedCell.c}
              </strong>{" "}
              • {statusLabel}
              {selectedStats ? ` • ${selectedStats.correctCount}/${selectedStats.attempts} right` : ""}
            </span>
            <button
              type="button"
              className="chip chip--active hm-drill-btn"
              onClick={() => onDrillTable(selectedCell.r)}
            >
              Drill {selectedCell.r}×
            </button>
          </>
        ) : selectedTable !== null ? (
          <>
            <span className="hm-detail-text">
              <strong>{selectedTable}× table</strong> selected — tap Drill to practise all 12 facts.
            </span>
            <button
              type="button"
              className="chip chip--active hm-drill-btn"
              onClick={() => onDrillTable(selectedTable)}
            >
              Drill {selectedTable}×
            </button>
          </>
        ) : summary.totalSeen === 0 ? (
          <span className="hm-detail-text">
            Complete any round to light up your personal 12×12 heat map.
          </span>
        ) : (
          <span className="hm-detail-text">
            Tap any square or number header to see details and drill that table.
          </span>
        )}
      </div>

      <div className="hm-actions">
        {tricky.length > 0 && (
          <button type="button" className="btn-primary btn-primary--coral" onClick={onPracticeTricky}>
            Practise tricky ({tricky.length})
          </button>
        )}
        <button type="button" className="btn-secondary" onClick={onOpenPicker}>
          Pick tables…
        </button>
      </div>
    </section>
  );
}
