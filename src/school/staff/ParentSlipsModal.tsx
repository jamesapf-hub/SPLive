import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import { staffApi, yearGroupLabel, type ClassRecord, type HeatmapResponse } from "./api";

interface ParentSlipsModalProps {
  schoolCode: string;
  schoolName?: string;
  classes: ClassRecord[];
  initialClassId: string;
  decryptedNames: Record<string, string> | null;
  onClose: () => void;
}

export function ParentSlipsModal({
  schoolCode,
  schoolName,
  classes,
  initialClassId,
  decryptedNames,
  onClose,
}: ParentSlipsModalProps) {
  const [classId, setClassId] = useState(initialClassId || classes[0]?.id || "");
  const [heatmap, setHeatmap] = useState<HeatmapResponse | null>(null);
  const [qrUrl, setQrUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const portalUrl = `https://learn-${schoolCode}.splive.uk`;
  const activeClass = classes.find((c) => c.id === classId);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(portalUrl, { width: 120, margin: 1 })
      .then((d) => {
        if (active) setQrUrl(d);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [portalUrl]);

  useEffect(() => {
    if (!classId) return;
    setLoading(true);
    setError("");
    staffApi
      .getHeatmap({ classId, subject: "all", context: "all", days: "90" })
      .then((data) => setHeatmap(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load class data."))
      .finally(() => setLoading(false));
  }, [classId]);

  const title = schoolName || `School ${schoolCode}`;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Parents' Evening Progress Slips">
      <div className="modal-card modal-card--wide w3-print-modal">
        <div className="panel-header no-print">
          <h2 className="panel-title">Parents&apos; Evening Slips (2 per A4)</h2>
          <div className="w3-row-wrap">
            <select
              className="w3-select"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({yearGroupLabel(c.yearGroup)})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              disabled={!heatmap || heatmap.pupils.length === 0}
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
          {!decryptedNames && (
            <div className="banner banner--warning no-print">
              Name Vault is locked — slips will display anonymous login handles until unlocked.
            </div>
          )}
          {error && <div className="banner banner--error">{error}</div>}
          {loading && <p className="muted">Building slips…</p>}

          {heatmap && heatmap.pupils.length === 0 && !loading && (
            <p className="muted">No active pupils in this class yet.</p>
          )}

          {heatmap && heatmap.pupils.length > 0 && (
            <div className="w3-slips-grid">
              {heatmap.pupils.map((pupil) => {
                const displayName = decryptedNames?.[pupil.id] || pupil.handle;
                const ranked = Object.entries(pupil.cells)
                  .filter(([, cell]) => cell.attempts >= 3 && cell.pct !== null)
                  .map(([skillId, cell]) => ({
                    skillId,
                    pct: cell.pct ?? 0,
                    attempts: cell.attempts,
                  }))
                  .sort((a, b) => b.pct - a.pct);

                const strengths = ranked.slice(0, 2);
                const nextSteps = ranked.length > 2 ? [...ranked].reverse().slice(0, 2) : [];

                return (
                  <article key={pupil.id} className="w3-slip-card">
                    <div className="w3-slip-head">
                      <div>
                        <div className="w3-slip-kicker">
                          {title} · {activeClass?.label ?? yearGroupLabel(pupil.yearGroup)}
                        </div>
                        <h3 className="w3-slip-name">{displayName}</h3>
                        <div className="w3-slip-handle">Login handle: {pupil.handle}</div>
                      </div>
                      {qrUrl && (
                        <img
                          src={qrUrl}
                          alt={`QR code for ${portalUrl}`}
                          width={72}
                          height={72}
                          className="w3-slip-qr"
                        />
                      )}
                    </div>

                    <div className="w3-slip-cols">
                      <div>
                        <div className="w3-slip-section">Strengths</div>
                        {strengths.length === 0 ? (
                          <p className="w3-slip-note">Great start! Keep practising each week.</p>
                        ) : (
                          <ul className="w3-slip-list">
                            {strengths.map((s) => (
                              <li key={s.skillId}>
                                {formatSkillLabel(s.skillId)} ({s.pct}%)
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div>
                        <div className="w3-slip-section">Next Steps</div>
                        {nextSteps.length === 0 ? (
                          <p className="w3-slip-note">Try a 5-Min Blast twice this week at home.</p>
                        ) : (
                          <ul className="w3-slip-list">
                            {nextSteps.map((s) => (
                              <li key={s.skillId}>
                                {formatSkillLabel(s.skillId)} ({s.pct}%)
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="w3-slip-foot">
                      Home practice: <strong>{portalUrl}</strong> (scan QR to sign in with card)
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
