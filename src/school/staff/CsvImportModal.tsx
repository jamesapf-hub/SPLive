import { useMemo, useState, type ChangeEvent } from "react";
import { encryptRosterWithVaultKey, type EncryptedRosterVault } from "../cryptoVault";
import { staffApi, yearGroupLabel, type ClassRecord } from "./api";
import { parseMisCsv } from "./csvImport";
import type { UnlockedVaultState } from "./VaultGateCard";

interface CsvImportModalProps {
  classes: ClassRecord[];
  vaultVersion: number;
  vaultPayload: EncryptedRosterVault | null;
  unlockedVault: UnlockedVaultState | null;
  onClassesChanged: () => Promise<void>;
  onVaultUpdated: (next: UnlockedVaultState) => void;
  onClose: () => void;
}

export function CsvImportModal({
  classes,
  vaultVersion,
  vaultPayload,
  unlockedVault,
  onClassesChanged,
  onVaultUpdated,
  onClose,
}: CsvImportModalProps) {
  const [csvText, setCsvText] = useState("");
  const [pinType, setPinType] = useState<"picture" | "word">("picture");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");

  const parsed = useMemo(() => (csvText.trim() ? parseMisCsv(csvText) : null), [csvText]);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setSummary("");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setCsvText(reader.result);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    if (!parsed || parsed.pupils.length === 0) {
      setError("Upload or paste a valid CSV with at least one pupil row.");
      return;
    }
    if (!unlockedVault || !vaultPayload) {
      setError("Unlock the Name Vault first so pupil names can be encrypted locally before saving.");
      return;
    }

    setImporting(true);
    setError("");
    setSummary("");
    try {
      const classByKey = new Map<string, ClassRecord>();
      for (const c of classes) {
        if (!c.archived) {
          classByKey.set(`${c.yearGroup}|${c.label.toLowerCase()}`, c);
        }
      }

      const grouped = new Map<string, { label: string; yearGroup: number; names: string[] }>();
      for (const p of parsed.pupils) {
        const key = `${p.yearGroup}|${p.classLabel.toLowerCase()}`;
        const existing = grouped.get(key) ?? {
          label: p.classLabel,
          yearGroup: p.yearGroup,
          names: [],
        };
        existing.names.push(p.displayName);
        grouped.set(key, existing);
      }

      const nextNames: Record<string, string> = { ...unlockedVault.names };
      let classesCreated = 0;
      let pupilsCreated = 0;

      for (const [key, group] of grouped.entries()) {
        let cls = classByKey.get(key);
        if (!cls) {
          const created = await staffApi.createClass({
            label: group.label,
            yearGroup: group.yearGroup,
          });
          cls = created.class;
          classByKey.set(key, cls);
          classesCreated += 1;
        }
        const bulk = await staffApi.bulkCreatePupils(cls.id, {
          count: group.names.length,
          pinType,
        });
        for (let i = 0; i < bulk.created.length && i < group.names.length; i += 1) {
          nextNames[bulk.created[i].id] = group.names[i];
          pupilsCreated += 1;
        }
      }

      const encrypted = await encryptRosterWithVaultKey(
        vaultPayload,
        unlockedVault.vaultKey,
        nextNames
      );
      const saved = await staffApi.putVault(vaultVersion, encrypted);
      onVaultUpdated({
        version: saved.version,
        payload: encrypted,
        vaultKey: unlockedVault.vaultKey,
        names: nextNames,
      });
      await onClassesChanged();
      setSummary(
        `Imported ${pupilsCreated} pupil(s) across ${grouped.size} class(es) (${classesCreated} new class(es) created). Names were encrypted locally in your browser.`
      );
      setCsvText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Import MIS CSV">
      <div className="modal-card">
        <div className="panel-header">
          <h2 className="panel-title">Import MIS CSV (Arbor / SIMS / Bromcom)</h2>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-body" style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
          <p className="muted" style={{ margin: 0 }}>
            <strong>Zero-PII import:</strong> Your CSV is parsed strictly inside this browser tab. Only anonymous counts and year groups are sent to create login handles; real names are AES-GCM-256 encrypted before saving to your vault.
          </p>

          {!unlockedVault && (
            <div className="banner banner--warning">
              Unlock your school Name Vault before importing so names can be encrypted locally.
            </div>
          )}
          {error && <div className="banner banner--error" role="alert">{error}</div>}
          {summary && <div className="banner banner--success" role="status">{summary}</div>}

          <div className="w3-row-wrap">
            <label className="field" style={{ flex: 1 }}>
              <span>Upload CSV File</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileChange} />
            </label>
            <label className="field">
              <span>PIN Style</span>
              <select
                value={pinType}
                onChange={(e) => setPinType(e.target.value as "picture" | "word")}
              >
                <option value="picture">Picture PIN (3 icons)</option>
                <option value="word">Word PIN (2 words)</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Or paste CSV rows</span>
            <textarea
              className="w3-textarea"
              rows={5}
              placeholder={"Forename,Surname,Year Group,Reg Group\nAmira,Khan,Year 4,4A\nLeo,Smith,Reception,Oak"}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setError("");
                setSummary("");
              }}
            />
          </label>

          {parsed && (
            <div className="w3-preview-box">
              <div style={{ fontWeight: 700, marginBottom: 6 }}>
                Preview: {parsed.pupils.length} pupil(s) · {parsed.classes.length} class(es)
                {parsed.skippedRows > 0 ? ` · ${parsed.skippedRows} skipped` : ""}
              </div>
              {parsed.warnings.map((w) => (
                <div key={w} className="muted" style={{ fontSize: "0.82rem" }}>
                  {w}
                </div>
              ))}
              {parsed.classes.length > 0 && (
                <div className="w3-chip-row">
                  {parsed.classes.map((c) => (
                    <span key={`${c.yearGroup}-${c.label}`} className="badge">
                      {c.label} ({yearGroupLabel(c.yearGroup)}): {c.count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="w3-row-wrap" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={importing || !unlockedVault || !parsed || parsed.pupils.length === 0}
              onClick={() => void handleImport()}
            >
              {importing ? "Encrypting & Importing…" : `Import ${parsed?.pupils.length ?? 0} Pupils`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
