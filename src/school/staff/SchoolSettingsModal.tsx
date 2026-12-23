import { useEffect, useState, type FormEvent } from "react";
import { staffApi, type HolidayBlock, type SchoolSettings } from "./api";

interface SchoolSettingsModalProps {
  onClose: () => void;
  onSaved?: (settings: SchoolSettings) => void;
  onBrandingChanged?: () => void;
}

async function resizeImageToPngDataUrl(file: File, maxDim = 256): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not read image file."));
      img.src = objectUrl;
    });
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function minsToTime(mins: number): string {
  const safe = Math.min(1439, Math.max(0, Math.round(mins)));
  const hh = String(Math.floor(safe / 60)).padStart(2, "0");
  const mm = String(safe % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

function timeToMins(val: string, fallback: number): number {
  const match = /^(\d{2}):(\d{2})$/.exec(val);
  if (!match) return fallback;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function SchoolSettingsModal({ onClose, onSaved, onBrandingChanged }: SchoolSettingsModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [hasLogo, setHasLogo] = useState(false);
  const [logoUpdatedAt, setLogoUpdatedAt] = useState<number | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // New holiday block draft
  const [holLabel, setHolLabel] = useState("");
  const [holStart, setHolStart] = useState("");
  const [holEnd, setHolEnd] = useState("");

  useEffect(() => {
    let active = true;
    staffApi
      .getSettings()
      .then((res) => {
        if (!active) return;
        setSettings(res.settings);
        setCanEdit(res.canEdit);
        setHasLogo(Boolean(res.hasLogo));
        setLogoUpdatedAt(res.logoUpdatedAt ?? null);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleAddHoliday() {
    if (!settings || !canEdit) return;
    if (!holStart || !holEnd || holEnd < holStart) {
      setError("Enter a valid holiday start and end date.");
      return;
    }
    const block: HolidayBlock = {
      id: `${holStart}_${holEnd}_${Math.random().toString(36).slice(2, 6)}`,
      label: holLabel.trim() || "Half-Term / Holiday",
      startIso: holStart,
      endIso: holEnd,
    };
    const nextHolidays = [...settings.holidays, block].sort((a, b) =>
      a.startIso.localeCompare(b.startIso)
    );
    setSettings({ ...settings, holidays: nextHolidays });
    setHolLabel("");
    setHolStart("");
    setHolEnd("");
    setError("");
  }

  function handleRemoveHoliday(id: string) {
    if (!settings || !canEdit) return;
    setSettings({
      ...settings,
      holidays: settings.holidays.filter((h) => h.id !== id),
    });
  }

  async function handleLogoFile(file: File | null) {
    if (!file || !canEdit) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setError("Please upload a PNG, JPEG, or WebP logo (SVG is not allowed).");
      return;
    }
    setUploadingLogo(true);
    setError("");
    setNotice("");
    try {
      const dataUrl = await resizeImageToPngDataUrl(file, 256);
      const res = await staffApi.uploadLogo(dataUrl);
      setHasLogo(res.hasLogo);
      setLogoUpdatedAt(res.logoUpdatedAt);
      setNotice("School logo updated.");
      onBrandingChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload school logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleRemoveLogo() {
    if (!canEdit) return;
    setUploadingLogo(true);
    setError("");
    setNotice("");
    try {
      await staffApi.deleteLogo();
      setHasLogo(false);
      setLogoUpdatedAt(null);
      setNotice("School logo removed.");
      onBrandingChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove school logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!settings || !canEdit) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await staffApi.putSettings(settings);
      setSettings(res.settings);
      setHasLogo(Boolean(res.hasLogo));
      setLogoUpdatedAt(res.logoUpdatedAt ?? null);
      setNotice("School settings saved.");
      onSaved?.(res.settings);
      onBrandingChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="School Settings">
      <div className="modal-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">School Settings &amp; Term Calendar</h2>
            <p className="muted" style={{ margin: "2px 0 0" }}>
              Single source of truth for In-School vs Home hours, Spelling Calendar holidays, 3–5pm bonus window, and Farmyard guardrails.
            </p>
          </div>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        {loading ? (
          <div className="modal-body">
            <p className="muted">Loading school settings…</p>
          </div>
        ) : !settings ? (
          <div className="modal-body">
            <div className="banner banner--error">{error || "Unable to load settings."}</div>
          </div>
        ) : (
          <form className="modal-form" onSubmit={(e) => void handleSave(e)}>
            <div className="modal-body">
              {!canEdit && (
                <div className="banner banner--info">
                  Read-only view. Only Headteacher/SLT or School Admin accounts can modify school-wide hours, holiday dates, and Farmyard limits.
                </div>
              )}
              {error && <div className="banner banner--error" role="alert">{error}</div>}
              {notice && <div className="banner banner--success">{notice}</div>}

            <fieldset className="form-stack" disabled={!canEdit} style={{ border: "1px solid var(--hairline)", borderRadius: 10, padding: 14, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: "0.86rem", padding: "0 6px" }}>
                School Name &amp; Logo (School Portal Only)
              </legend>
              <label className="field">
                <span>School name (optional — falls back to School code if blank)</span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Pheneox School"
                  value={settings.schoolName ?? ""}
                  onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
                />
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                {hasLogo ? (
                  <img
                    src={`/api/school/logo?v=${logoUpdatedAt ?? 0}`}
                    alt="Current school logo"
                    style={{
                      width: 56,
                      height: 56,
                      objectFit: "contain",
                      borderRadius: 10,
                      background: "#ffffff",
                      border: "1px solid var(--hairline)",
                      padding: 4,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 10,
                      border: "1px dashed var(--hairline)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.72rem",
                      color: "var(--ink-muted)",
                    }}
                  >
                    No logo
                  </div>
                )}
                {canEdit && (
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <label className="btn btn--secondary btn--sm" style={{ cursor: uploadingLogo ? "wait" : "pointer" }}>
                      {uploadingLogo ? "Uploading…" : hasLogo ? "Change Logo" : "Upload Logo"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: "none" }}
                        disabled={uploadingLogo}
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          e.target.value = "";
                          void handleLogoFile(f);
                        }}
                      />
                    </label>
                    {hasLogo && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        disabled={uploadingLogo}
                        onClick={() => void handleRemoveLogo()}
                      >
                        Remove Logo
                      </button>
                    )}
                    <span className="muted" style={{ fontSize: "0.78rem" }}>
                      PNG, JPEG or WebP (auto-resized to 256×256)
                    </span>
                  </div>
                )}
              </div>
            </fieldset>

            <fieldset className="form-stack" disabled={!canEdit} style={{ border: "1px solid var(--hairline)", borderRadius: 10, padding: 14, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: "0.86rem", padding: "0 6px" }}>
                School Hours (Europe/London, GMT/BST)
              </legend>
              <div className="field-row">
                <label className="field">
                  <span>School day starts</span>
                  <input
                    type="time"
                    value={minsToTime(settings.schoolStartMins)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        schoolStartMins: timeToMins(e.target.value, settings.schoolStartMins),
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>School day ends</span>
                  <input
                    type="time"
                    value={minsToTime(settings.schoolEndMins)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        schoolEndMins: timeToMins(e.target.value, settings.schoolEndMins),
                      })
                    }
                  />
                </label>
              </div>
            </fieldset>

            <fieldset className="form-stack" disabled={!canEdit} style={{ border: "1px solid var(--hairline)", borderRadius: 10, padding: 14, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: "0.86rem", padding: "0 6px" }}>
                Half-Term &amp; Holiday Blocks (Shared with Spelling Calendar)
              </legend>
              {settings.holidays.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No holiday blocks added yet.</p>
              ) : (
                <div className="form-stack" style={{ gap: 6 }}>
                  {settings.holidays.map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: "1px solid var(--hairline)",
                        background: "var(--surface-tint)",
                        fontSize: "0.85rem",
                      }}
                    >
                      <span>
                        <strong>{h.label}</strong> · <code>{h.startIso}</code> to <code>{h.endIso}</code>
                      </span>
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={() => handleRemoveHoliday(h.id)}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canEdit && (
                <div className="field-row" style={{ alignItems: "end" }}>
                  <label className="field">
                    <span>Label</span>
                    <input
                      type="text"
                      placeholder="February Half-Term"
                      value={holLabel}
                      onChange={(e) => setHolLabel(e.target.value)}
                      maxLength={60}
                    />
                  </label>
                  <label className="field">
                    <span>Start date</span>
                    <input
                      type="date"
                      value={holStart}
                      onChange={(e) => setHolStart(e.target.value)}
                    />
                  </label>
                  <label className="field">
                    <span>End date</span>
                    <input
                      type="date"
                      value={holEnd}
                      onChange={(e) => setHolEnd(e.target.value)}
                    />
                  </label>
                  <button type="button" className="btn btn--secondary" onClick={handleAddHoliday}>
                    + Add Holiday
                  </button>
                </div>
              )}
            </fieldset>

            <fieldset className="form-stack" disabled={!canEdit} style={{ border: "1px solid var(--hairline)", borderRadius: 10, padding: 14, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: "0.86rem", padding: "0 6px" }}>
                After-School Extra Coins Window
              </legend>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={settings.bonusWindow.enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bonusWindow: { ...settings.bonusWindow, enabled: e.target.checked },
                    })
                  }
                />
                <span>Enable daily Extra Coins bonus window (+3 for 50–79%, +5 for 80%+)</span>
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Window starts</span>
                  <input
                    type="time"
                    value={minsToTime(settings.bonusWindow.startMins)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bonusWindow: {
                          ...settings.bonusWindow,
                          startMins: timeToMins(e.target.value, settings.bonusWindow.startMins),
                        },
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Window ends</span>
                  <input
                    type="time"
                    value={minsToTime(settings.bonusWindow.endMins)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bonusWindow: {
                          ...settings.bonusWindow,
                          endMins: timeToMins(e.target.value, settings.bonusWindow.endMins),
                        },
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Max boosted rounds / day</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={settings.bonusWindow.dailyBoostCap}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bonusWindow: {
                          ...settings.bonusWindow,
                          dailyBoostCap: Math.max(1, Math.min(20, Number(e.target.value) || 4)),
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={settings.bonusWindow.firstWeekendEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bonusWindow: {
                        ...settings.bonusWindow,
                        firstWeekendEnabled: e.target.checked,
                      },
                    })
                  }
                />
                <span>Also boost the 1st weekend of every month</span>
              </label>
            </fieldset>

            <fieldset className="form-stack" disabled={!canEdit} style={{ border: "1px solid var(--hairline)", borderRadius: 10, padding: 14, margin: 0 }}>
              <legend style={{ fontWeight: 700, fontSize: "0.86rem", padding: "0 6px" }}>
                Farmyard Guardrails (Learning Remains Unlimited)
              </legend>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={settings.farm.quietModeEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      farm: { ...settings.farm, quietModeEnabled: e.target.checked },
                    })
                  }
                />
                <span>Classroom Quiet Mode (require completed practice rounds before opening Farm during school hours)</span>
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Rounds to unlock Farm in school</span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={settings.farm.quietModeUnlockAfterRounds}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        farm: {
                          ...settings.farm,
                          quietModeUnlockAfterRounds: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                        },
                      })
                    }
                  />
                </label>
                <label className="field">
                  <span>Daily Farm-only time cap (mins, 0 = off)</span>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={settings.farm.farmDailyCapMins}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        farm: {
                          ...settings.farm,
                          farmDailyCapMins: Math.max(0, Math.min(180, Number(e.target.value) || 0)),
                        },
                      })
                    }
                  />
                </label>
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={settings.farm.allowGrownupExtension}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      farm: { ...settings.farm, allowGrownupExtension: e.target.checked },
                    })
                  }
                />
                <span>Allow zero-account Grown-Up Gate (+20 min extension at home only)</span>
              </label>
            </fieldset>
            </div>

            {canEdit && (
              <div className="modal-footer">
                <button type="button" className="btn btn--secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? "Saving…" : "Save Settings"}
                </button>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
