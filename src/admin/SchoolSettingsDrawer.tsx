import { useState, type FormEvent } from "react";
import {
  FEATURE_FLAG_META,
  type FeatureFlagKey,
  type FeatureFlags,
} from "../school/featureFlags";
import type { MatRecord, SchoolRecord } from "./adminTypes";

interface SchoolSettingsDrawerProps {
  school: SchoolRecord;
  mats: MatRecord[];
  saving: boolean;
  onSave: (
    code: string,
    payload: {
      displayName: string | null;
      matId: string | null;
      pilotExpiresAt: number | null;
      featureFlags: FeatureFlags;
    }
  ) => Promise<void>;
  onClose: () => void;
}

function toDateInputValue(ms: number | null): string {
  if (!ms) return "";
  return new Date(ms).toISOString().slice(0, 10);
}

export function SchoolSettingsDrawer({
  school,
  mats,
  saving,
  onSave,
  onClose,
}: SchoolSettingsDrawerProps) {
  const [displayName, setDisplayName] = useState(school.displayName ?? "");
  const [matId, setMatId] = useState(school.matId ?? "");
  const [pilotExpiry, setPilotExpiry] = useState(toDateInputValue(school.pilotExpiresAt));
  const [flags, setFlags] = useState<FeatureFlags>({ ...school.featureFlags });

  function toggleFlag(key: FeatureFlagKey) {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const expiryMs = pilotExpiry ? new Date(`${pilotExpiry}T23:59:59Z`).getTime() : null;
    await onSave(school.code, {
      displayName: displayName.trim() || null,
      matId: matId || null,
      pilotExpiresAt: expiryMs,
      featureFlags: flags,
    });
  }

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="School Settings & Feature Flags">
      <div className="admin-modal">
        <div className="admin-modal-head">
          <h2 className="admin-modal-title">School {school.code} — Trust &amp; Flags</h2>
          <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        <form className="admin-form" onSubmit={(e) => void handleSubmit(e)}>
          <div className="admin-field-grid">
            <label className="admin-field">
              <span>Display Name</span>
              <input
                type="text"
                placeholder="e.g. Oakwood Primary"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={100}
              />
            </label>
            <label className="admin-field">
              <span>MAT / Trust</span>
              <select value={matId} onChange={(e) => setMatId(e.target.value)}>
                <option value="">Independent (None)</option>
                {mats.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Pilot Expiry Date</span>
              <input
                type="date"
                value={pilotExpiry}
                onChange={(e) => setPilotExpiry(e.target.value)}
              />
            </label>
          </div>

          <fieldset className="admin-fieldset">
            <legend>Per-Tenant Feature Flags</legend>
            <div className="admin-flags-grid">
              {FEATURE_FLAG_META.map((flag) => (
                <label key={flag.key} className="admin-flag-card">
                  <input
                    type="checkbox"
                    checked={flags[flag.key]}
                    onChange={() => toggleFlag(flag.key)}
                  />
                  <span>
                    <strong>{flag.label}</strong>
                    <span className="admin-cell-sub">{flag.description}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-strip-actions">
            <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
              {saving ? "Saving…" : "Save Settings"}
            </button>
            <button type="button" className="admin-btn admin-btn--secondary" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
