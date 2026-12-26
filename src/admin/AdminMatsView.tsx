import { Fragment, useState, type FormEvent } from "react";
import { FEATURE_FLAG_META, type FeatureFlagKey } from "../school/featureFlags";
import type { MatRecord, MatRollup, SchoolRecord } from "./adminTypes";

interface AdminMatsViewProps {
  loading: boolean;
  mats: MatRecord[];
  matRollups: MatRollup[];
  schools: SchoolRecord[];
  onCreateMat: (name: string, notes: string) => Promise<void>;
  onDeleteMat: (id: string, name: string) => Promise<void>;
  onBulkUpdate: (
    matId: string,
    payload: { featureFlags?: Partial<Record<FeatureFlagKey, boolean>>; pilotExpiresAt?: number | null }
  ) => Promise<void>;
}

export function AdminMatsView({
  loading,
  mats,
  matRollups,
  schools,
  onCreateMat,
  onDeleteMat,
  onBulkUpdate,
}: AdminMatsViewProps) {
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedMatId, setSelectedMatId] = useState<string | null>(null);
  const [bulkFlagKey, setBulkFlagKey] = useState<FeatureFlagKey>("elevenPlus");
  const [bulkFlagVal, setBulkFlagVal] = useState<"true" | "false">("true");
  const [bulkExpiry, setBulkExpiry] = useState("");
  const [busyId, setBusyId] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setCreating(true);
    try {
      await onCreateMat(name.trim(), notes.trim());
      setName("");
      setNotes("");
    } finally {
      setCreating(false);
    }
  }

  async function handleApplyFlag(matId: string) {
    setBusyId(matId);
    try {
      await onBulkUpdate(matId, { featureFlags: { [bulkFlagKey]: bulkFlagVal === "true" } });
    } finally {
      setBusyId("");
    }
  }

  async function handleApplyExpiry(matId: string) {
    setBusyId(matId);
    try {
      const ts = bulkExpiry ? new Date(`${bulkExpiry}T23:59:59Z`).getTime() : null;
      await onBulkUpdate(matId, { pilotExpiresAt: ts });
    } finally {
      setBusyId("");
    }
  }

  return (
    <section className="admin-workspace">
      <div className="admin-ov-band">
        <div className="admin-ov-head">
          <h2 className="admin-ov-title">Multi-Academy Trusts (MATs)</h2>
          <span className="admin-ov-note">Group schools for roll-ups &amp; bulk flag / expiry updates</span>
        </div>

        <form className="admin-mat-create-row" onSubmit={(e) => void handleSubmit(e)}>
          <input
            type="text"
            className="admin-inline-input"
            placeholder="MAT name (e.g. Oakwood Academies Trust)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />
          <input
            type="text"
            className="admin-inline-input"
            placeholder="Optional notes / region"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={400}
          />
          <button type="submit" className="admin-btn admin-btn--primary" disabled={creating}>
            {creating ? "Adding…" : "Add MAT"}
          </button>
        </form>
      </div>

      {loading && mats.length === 0 ? (
        <div className="admin-empty">Loading MATs…</div>
      ) : mats.length === 0 ? (
        <div className="admin-empty">
          No MATs created yet. Add a trust above, then assign schools via the Schools tab.
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Trust</th>
                <th>Schools</th>
                <th>Pupils</th>
                <th>Active 7d</th>
                <th>Rounds 7d</th>
                <th>Health</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mats.map((mat) => {
                const rollup = matRollups.find((r) => r.id === mat.id);
                const members = schools.filter((s) => s.matId === mat.id);
                const isExpanded = selectedMatId === mat.id;
                return (
                  <Fragment key={mat.id}>
                    <tr>
                      <td>
                        <strong>{mat.name}</strong>
                        {mat.notes && <div className="admin-cell-sub">{mat.notes}</div>}
                        {members.length > 0 && (
                          <div className="admin-cell-sub">
                            {members.map((m) => m.displayName || m.code).join(", ")}
                          </div>
                        )}
                      </td>
                      <td className="admin-mono-cell">{mat.schoolCount}</td>
                      <td className="admin-mono-cell">{rollup ? rollup.activePupilCount : "—"}</td>
                      <td className="admin-mono-cell">{rollup ? rollup.activePupils7d : "—"}</td>
                      <td className="admin-mono-cell">{rollup ? rollup.rounds7d : "—"}</td>
                      <td>
                        {rollup && rollup.atRiskCount > 0 ? (
                          <span className="admin-badge admin-badge--suspended">
                            {rollup.atRiskCount} at risk
                          </span>
                        ) : rollup && rollup.attentionCount > 0 ? (
                          <span className="admin-badge admin-badge--pilot">
                            {rollup.attentionCount} attention
                          </span>
                        ) : (
                          <span className="admin-badge admin-badge--active">Healthy</span>
                        )}
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="admin-btn admin-btn--secondary admin-btn--sm"
                            onClick={() => setSelectedMatId(isExpanded ? null : mat.id)}
                          >
                            {isExpanded ? "Close Bulk" : "Bulk Edit"}
                          </button>
                          <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            disabled={busyId === mat.id}
                            onClick={() => void onDeleteMat(mat.id, mat.name)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr key={`${mat.id}-bulk`} className="admin-bulk-row">
                        <td colSpan={7}>
                          <div className="admin-bulk-panel">
                            <div className="admin-bulk-group">
                              <span className="admin-bulk-label">Bulk Feature Flag:</span>
                              <select
                                className="admin-inline-input"
                                value={bulkFlagKey}
                                onChange={(e) => setBulkFlagKey(e.target.value as FeatureFlagKey)}
                              >
                                {FEATURE_FLAG_META.map((f) => (
                                  <option key={f.key} value={f.key}>
                                    {f.label}
                                  </option>
                                ))}
                              </select>
                              <select
                                className="admin-inline-input"
                                value={bulkFlagVal}
                                onChange={(e) => setBulkFlagVal(e.target.value as "true" | "false")}
                              >
                                <option value="true">Enable</option>
                                <option value="false">Disable</option>
                              </select>
                              <button
                                type="button"
                                className="admin-btn admin-btn--primary admin-btn--sm"
                                disabled={busyId === mat.id || members.length === 0}
                                onClick={() => void handleApplyFlag(mat.id)}
                              >
                                Apply to {members.length} school(s)
                              </button>
                            </div>
                            <div className="admin-bulk-group">
                              <span className="admin-bulk-label">Bulk Pilot Expiry:</span>
                              <input
                                type="date"
                                className="admin-inline-input"
                                value={bulkExpiry}
                                onChange={(e) => setBulkExpiry(e.target.value)}
                              />
                              <button
                                type="button"
                                className="admin-btn admin-btn--secondary admin-btn--sm"
                                disabled={busyId === mat.id || members.length === 0}
                                onClick={() => void handleApplyExpiry(mat.id)}
                              >
                                Set Expiry
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
