import { useEffect, useState } from "react";
import { staffApi, type HeatmapPupilRow, type MtcFactCell, type MtcFactStatus } from "./api";
import type { UnlockedVaultState } from "./VaultGateCard";

interface MtcGridPanelProps {
  classId: string;
  pupils: HeatmapPupilRow[];
  unlockedVault: UnlockedVaultState | null;
  whiteboardMode: boolean;
}

const STATUS_STYLE: Record<MtcFactStatus, { bg: string; fg: string }> = {
  fast_secure: { bg: "#dcfce7", fg: "#166534" },
  slow_secure: { bg: "#dbeafe", fg: "#1e40af" },
  developing: { bg: "#fef3c7", fg: "#92400e" },
  focus: { bg: "#fee2e2", fg: "#991b1b" },
  untested: { bg: "var(--surface-tint)", fg: "var(--ink-muted)" },
};

export function MtcGridPanel({
  classId,
  pupils,
  unlockedVault,
  whiteboardMode,
}: MtcGridPanelProps) {
  const [selectedPupilId, setSelectedPupilId] = useState("");
  const [facts, setFacts] = useState<MtcFactCell[]>([]);
  const [pupilCount, setPupilCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (whiteboardMode && selectedPupilId) {
      setSelectedPupilId("");
    }
  }, [whiteboardMode, selectedPupilId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    staffApi
      .getMtcHeatmap(selectedPupilId ? { pupilId: selectedPupilId } : { classId })
      .then((res) => {
        if (!active) return;
        setFacts(res.facts);
        setPupilCount(res.pupilCount);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load MTC grid.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [classId, selectedPupilId]);

  const byKey = new Map(facts.map((f) => [`${f.a}x${f.b}`, f]));

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h3 className="panel-title">12×12 MTC Fact Speed &amp; Accuracy Grid</h3>
          <p className="muted" style={{ margin: "2px 0 0" }}>
            {selectedPupilId ? "Single pupil view" : `Class average (${pupilCount} pupils)`} · Fast = ≤6.0s target for Year 4 MTC.
          </p>
        </div>
        {!whiteboardMode && (
          <label className="field" style={{ minWidth: 200 }}>
            <span>View</span>
            <select value={selectedPupilId} onChange={(e) => setSelectedPupilId(e.target.value)}>
              <option value="">Class Average</option>
              {pupils.map((p) => (
                <option key={p.id} value={p.id}>
                  {unlockedVault ? unlockedVault.names[p.handle] ?? p.handle : p.handle}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="hm-legend">
        <span className="hm-legend-item">
          <span className="hm-swatch" style={{ background: "#dcfce7" }} /> 80%+ ≤6s (Fast Secure)
        </span>
        <span className="hm-legend-item">
          <span className="hm-swatch" style={{ background: "#dbeafe" }} /> 80%+ &gt;6s (Accurate, Slow)
        </span>
        <span className="hm-legend-item">
          <span className="hm-swatch" style={{ background: "#fef3c7" }} /> 55–79% Developing
        </span>
        <span className="hm-legend-item">
          <span className="hm-swatch" style={{ background: "#fee2e2" }} /> &lt;55% Focus Fact
        </span>
      </div>

      {error && <div className="banner banner--error">{error}</div>}
      {loading ? (
        <p className="muted">Loading 12×12 multiplication grid…</p>
      ) : (
        <div className="table-wrap">
          <table className="hm-table" style={{ fontSize: "0.72rem", textAlign: "center" }}>
            <thead>
              <tr>
                <th className="hm-sticky-col">×</th>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((b) => (
                  <th key={b} style={{ padding: "6px 4px", minWidth: 52 }}>{b}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((a) => (
                <tr key={a}>
                  <td className="hm-sticky-col" style={{ fontWeight: 700 }}>{a}</td>
                  {Array.from({ length: 12 }, (_, j) => j + 1).map((b) => {
                    const cell = byKey.get(`${a}x${b}`);
                    const st = cell ? STATUS_STYLE[cell.status] : STATUS_STYLE.untested;
                    const secs = cell?.avgMs !== null && cell?.avgMs !== undefined ? (cell.avgMs / 1000).toFixed(1) : null;
                    return (
                      <td
                        key={b}
                        title={
                          cell && cell.attempts > 0
                            ? `${a}×${b}: ${cell.correct}/${cell.attempts} (${cell.pct}%) · avg ${secs}s`
                            : `${a}×${b}: not tested yet`
                        }
                        style={{
                          background: st.bg,
                          color: st.fg,
                          padding: "5px 3px",
                          fontWeight: 700,
                          borderRadius: 4,
                        }}
                      >
                        {cell && cell.attempts > 0 ? (
                          <div>
                            <div>{cell.pct}%</div>
                            <div style={{ fontSize: "0.64rem", opacity: 0.85 }}>{secs}s</div>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
