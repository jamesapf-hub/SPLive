import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  decryptRosterWithVaultKey,
  encryptRosterWithVaultKey,
  type EncryptedRosterVault,
} from "../cryptoVault";
import {
  staffApi,
  yearGroupLabel,
  type ClassRecord,
  type PupilRecord,
  type StaffRole,
} from "./api";
import { CsvImportModal } from "./CsvImportModal";
import { ParentSlipsModal } from "./ParentSlipsModal";
import { PrintCardsModal, type PrintablePupilCard } from "./PrintCardsModal";
import { VaultGateCard, type UnlockedVaultState } from "./VaultGateCard";

interface PupilRosterTabProps {
  schoolCode: string;
  schoolName?: string;
  logoUrl?: string | null;
  role: StaffRole;
  classes: ClassRecord[];
  parentSlipsEnabled?: boolean;
  onClassesChanged: () => Promise<void>;
  vaultVersion: number;
  vaultPayload: EncryptedRosterVault | null;
  unlockedVault: UnlockedVaultState | null;
  onVaultUnlocked: (state: UnlockedVaultState) => void;
  onVaultMetaUpdated: (version: number, payload: EncryptedRosterVault) => void;
}

export function PupilRosterTab({
  schoolCode,
  schoolName,
  logoUrl,
  role,
  classes,
  parentSlipsEnabled = true,
  onClassesChanged,
  vaultVersion,
  vaultPayload,
  unlockedVault,
  onVaultUnlocked,
  onVaultMetaUpdated,
}: PupilRosterTabProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [pupils, setPupils] = useState<PupilRecord[]>([]);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [showParentSlips, setShowParentSlips] = useState(false);
  const [loadingPupils, setLoadingPupils] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create class state (Admin)
  const [newClassLabel, setNewClassLabel] = useState("");
  const [newClassYear, setNewClassYear] = useState<number>(4);
  const [creatingClass, setCreatingClass] = useState(false);

  // Bulk add pupils state
  const [bulkNamesText, setBulkNamesText] = useState("");
  const [pinType, setPinType] = useState<"picture" | "word">("picture");
  const [addingPupils, setAddingPupils] = useState(false);

  // Freshly minted/reset PINs held in memory for immediate printing
  const [recentPins, setRecentPins] = useState<Record<string, string>>({});
  const [printCards, setPrintCards] = useState<PrintablePupilCard[] | null>(null);

  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const loadPupils = useCallback(async (classId: string) => {
    if (!classId) {
      setPupils([]);
      return;
    }
    setLoadingPupils(true);
    setError("");
    try {
      const res = await staffApi.listPupils(classId);
      setPupils(res.pupils);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pupils.");
    } finally {
      setLoadingPupils(false);
    }
  }, []);

  useEffect(() => {
    void loadPupils(selectedClassId);
  }, [selectedClassId, loadPupils]);

  const selectedClass = classes.find((c) => c.id === selectedClassId) ?? null;
  const canEdit = role === "admin" || role === "teacher";

  async function handleCreateClass(e: FormEvent) {
    e.preventDefault();
    if (!newClassLabel.trim()) return;
    setCreatingClass(true);
    setError("");
    try {
      const res = await staffApi.createClass({
        label: newClassLabel.trim(),
        yearGroup: newClassYear,
      });
      setNewClassLabel("");
      await onClassesChanged();
      setSelectedClassId(res.class.id);
      setNotice(`Created class ${res.class.label}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create class.");
    } finally {
      setCreatingClass(false);
    }
  }

  async function handleBulkAddPupils(e: FormEvent) {
    e.preventDefault();
    if (!selectedClass) return;
    if (!unlockedVault) {
      setError("Unlock the encrypted name vault first so real names never touch the server.");
      return;
    }

    const lines = bulkNamesText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setError("Paste at least one pupil name (one per line).");
      return;
    }
    if (lines.length > 60) {
      setError("Add up to 60 pupils per batch.");
      return;
    }

    setAddingPupils(true);
    setError("");
    setNotice("");
    try {
      // Server receives ONLY { count, pinType } — zero pupil names ever leave this browser.
      const res = await staffApi.bulkCreatePupils(selectedClass.id, {
        count: lines.length,
        pinType,
      });

      const addedEntries: Record<string, string> = {};
      const pinMap: Record<string, string> = {};
      const cards: PrintablePupilCard[] = [];

      res.created.forEach((pupil, index) => {
        const displayName = lines[index] ?? pupil.handle;
        addedEntries[pupil.handle] = displayName;
        pinMap[pupil.id] = pupil.initialPin;
        cards.push({
          handle: pupil.handle,
          displayName,
          classLabel: selectedClass.label,
          pinType: pupil.pinType,
          pin: pupil.initialPin,
        });
      });

      let nextNames = { ...unlockedVault.names, ...addedEntries };
      let encrypted = await encryptRosterWithVaultKey(
        unlockedVault.payload,
        unlockedVault.vaultKey,
        nextNames
      );
      let savedVault: { version: number };
      try {
        savedVault = await staffApi.putVault(unlockedVault.version, encrypted);
      } catch (err) {
        const status = (err as { status?: number }).status;
        if (status !== 409) throw err;
        // Another teacher updated the vault concurrently — fetch, decrypt in RAM, merge, and retry once.
        const latest = await staffApi.getVault();
        if (!latest.payload) throw err;
        const latestNames = await decryptRosterWithVaultKey(
          latest.payload,
          unlockedVault.vaultKey
        );
        nextNames = { ...latestNames, ...addedEntries };
        encrypted = await encryptRosterWithVaultKey(
          latest.payload,
          unlockedVault.vaultKey,
          nextNames
        );
        savedVault = await staffApi.putVault(latest.version, encrypted);
      }

      onVaultMetaUpdated(savedVault.version, encrypted);
      onVaultUnlocked({
        ...unlockedVault,
        version: savedVault.version,
        payload: encrypted,
        names: nextNames,
      });
      setRecentPins((prev) => ({ ...prev, ...pinMap }));
      setBulkNamesText("");
      setPrintCards(cards);
      await Promise.all([loadPupils(selectedClass.id), onClassesChanged()]);
      setNotice(`Added ${res.created.length} pupil accounts and updated the encrypted name vault.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add pupils.");
    } finally {
      setAddingPupils(false);
    }
  }

  async function handleResetPin(pupil: PupilRecord) {
    if (!selectedClass) return;
    setError("");
    setNotice("");
    try {
      const res = await staffApi.resetPupilPin(pupil.id);
      setRecentPins((prev) => ({ ...prev, [pupil.id]: res.newPin }));
      const displayName = unlockedVault?.names[pupil.handle] ?? pupil.handle;
      setPrintCards([
        {
          handle: pupil.handle,
          displayName,
          classLabel: selectedClass.label,
          pinType: res.pinType,
          pin: res.newPin,
        },
      ]);
      setNotice(`Reset PIN for ${displayName} (${pupil.handle}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset PIN.");
    }
  }

  async function handleTogglePupilActive(pupil: PupilRecord) {
    if (!selectedClass) return;
    setError("");
    try {
      await staffApi.updatePupil(pupil.id, { active: !pupil.active });
      await Promise.all([loadPupils(selectedClass.id), onClassesChanged()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update pupil.");
    }
  }

  function handlePrintClassCards() {
    if (!selectedClass) return;
    const activePupils = pupils.filter((p) => p.active);
    setPrintCards(
      activePupils.map((p) => ({
        handle: p.handle,
        displayName: unlockedVault?.names[p.handle] ?? p.handle,
        classLabel: selectedClass.label,
        pinType: p.pinType,
        pin: recentPins[p.id],
      }))
    );
  }

  return (
    <div className="form-stack">
      {error && (
        <div className="banner banner--error" role="alert">
          {error}
        </div>
      )}
      {notice && <div className="banner banner--success">{notice}</div>}

      {!unlockedVault && (
        <VaultGateCard
          role={role}
          vaultVersion={vaultVersion}
          vaultPayload={vaultPayload}
          onUnlocked={onVaultUnlocked}
          onVaultUpdated={onVaultMetaUpdated}
        />
      )}

      {role === "admin" && (
        <section className="panel">
          <h2 className="panel-title">+ New Class</h2>
          <form className="field-row" onSubmit={(e) => void handleCreateClass(e)}>
            <label className="field">
              <span>Class label</span>
              <input
                type="text"
                placeholder="e.g. Y4-Oak"
                value={newClassLabel}
                onChange={(e) => setNewClassLabel(e.target.value)}
                required
                maxLength={40}
              />
            </label>
            <label className="field">
              <span>Year group</span>
              <select
                value={newClassYear}
                onChange={(e) => setNewClassYear(Number(e.target.value))}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((y) => (
                  <option key={y} value={y}>
                    {yearGroupLabel(y)}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: "flex", alignItems: "flex-end" }}>
              <button type="submit" className="btn btn--primary" disabled={creatingClass}>
                {creatingClass ? "Creating…" : "Create Class"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Classes &amp; Pupils</h2>
          <div className="action-group">
            {role === "admin" && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setShowCsvImport(true)}
              >
                Import MIS CSV
              </button>
            )}
            {classes.length > 0 && (
              <>
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  aria-label="Select class"
                  style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #c5cdd6" }}
                >
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.label} ({yearGroupLabel(cls.yearGroup)} · {cls.pupilCount})
                    </option>
                  ))}
                </select>
                {parentSlipsEnabled && selectedClass && pupils.some((p) => p.active) && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setShowParentSlips(true)}
                  >
                    Parents&apos; Evening Slips
                  </button>
                )}
                {selectedClass && pupils.some((p) => p.active) && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={handlePrintClassCards}
                  >
                    Print Class QR Cards
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {classes.length === 0 ? (
          <p className="muted">
            {role === "admin"
              ? "Create your first class above to generate blue-otter pupil logins."
              : "No classes are assigned to your account yet. Ask your School Admin to assign your class."}
          </p>
        ) : (
          <>
            {canEdit && selectedClass && unlockedVault && (
              <form className="form-stack" onSubmit={(e) => void handleBulkAddPupils(e)}>
                <label className="field">
                  <span>Bulk Add Pupils to {selectedClass.label} (1 name per line — encrypted locally)</span>
                  <textarea
                    placeholder={"John Smith\nAmira Patel\nNoah Davies"}
                    value={bulkNamesText}
                    onChange={(e) => setBulkNamesText(e.target.value)}
                  />
                </label>
                <div className="action-group" style={{ alignItems: "center" }}>
                  <select
                    value={pinType}
                    onChange={(e) => setPinType(e.target.value as "picture" | "word")}
                    aria-label="Pupil PIN type"
                    style={{ padding: "7px 10px", borderRadius: 6, border: "1px solid #c5cdd6" }}
                  >
                    <option value="picture">Picture PIN (3 icons — ideal for KS1/KS2)</option>
                    <option value="word">Short Word + Digit (e.g. sunny4)</option>
                  </select>
                  <button type="submit" className="btn btn--primary" disabled={addingPupils}>
                    {addingPupils ? "Generating handles…" : "Generate Pupil Logins & Cards"}
                  </button>
                </div>
              </form>
            )}

            {loadingPupils ? (
              <p className="muted">Loading pupils…</p>
            ) : pupils.length === 0 ? (
              <p className="muted">No pupils in this class yet.</p>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Pupil Name</th>
                      <th>Login Handle</th>
                      <th>PIN Type</th>
                      <th>Status</th>
                      {canEdit && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {pupils.map((pupil) => {
                      const realName = unlockedVault
                        ? unlockedVault.names[pupil.handle] ?? "(Unmapped)"
                        : "Locked";
                      return (
                        <tr key={pupil.id}>
                          <td>
                            <strong>{realName}</strong>
                          </td>
                          <td>
                            <code>{pupil.handle}</code>
                          </td>
                          <td>{pupil.pinType === "word" ? "Word + digit" : "Picture PIN"}</td>
                          <td>
                            <span
                              className={`badge ${
                                pupil.active ? "badge--active" : "badge--disabled"
                              }`}
                            >
                              {pupil.active ? "active" : "disabled"}
                            </span>
                          </td>
                          {canEdit && (
                            <td>
                              <div className="action-group">
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => void handleResetPin(pupil)}
                                >
                                  Reset PIN
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => {
                                    const nextCalm = !pupil.calmMode;
                                    void staffApi
                                      .updatePupil(pupil.id, { calmMode: nextCalm })
                                      .then(() =>
                                        setPupils((prev) =>
                                          prev.map((p) =>
                                            p.id === pupil.id ? { ...p, calmMode: nextCalm } : p
                                          )
                                        )
                                      )
                                      .catch((err: unknown) =>
                                        setError(
                                          err instanceof Error ? err.message : "Failed to update Calm Mode."
                                        )
                                      );
                                  }}
                                >
                                  {pupil.calmMode ? "Calm: On" : "Calm: Off"}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => void handleTogglePupilActive(pupil)}
                                >
                                  {pupil.active ? "Disable" : "Enable"}
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </section>

      {printCards && (
        <PrintCardsModal
          schoolCode={schoolCode}
          schoolName={schoolName}
          logoUrl={logoUrl}
          cards={printCards}
          onClose={() => setPrintCards(null)}
        />
      )}

      {showCsvImport && (
        <CsvImportModal
          classes={classes}
          vaultVersion={vaultVersion}
          vaultPayload={vaultPayload}
          unlockedVault={unlockedVault}
          onClassesChanged={onClassesChanged}
          onVaultUpdated={(next) => {
            onVaultMetaUpdated(next.version, next.payload);
            onVaultUnlocked(next);
          }}
          onClose={() => setShowCsvImport(false)}
        />
      )}

      {showParentSlips && (
        <ParentSlipsModal
          schoolCode={schoolCode}
          schoolName={schoolName}
          classes={classes}
          initialClassId={selectedClassId}
          decryptedNames={unlockedVault?.names ?? null}
          onClose={() => setShowParentSlips(false)}
        />
      )}
    </div>
  );
}
