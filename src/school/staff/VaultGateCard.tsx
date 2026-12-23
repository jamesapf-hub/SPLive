import { useState, type FormEvent } from "react";
import {
  createRosterVault,
  rotateVaultPassphrase,
  unlockRosterVault,
  type EncryptedRosterVault,
  type RosterNameMap,
} from "../cryptoVault";
import { staffApi, type StaffRole } from "./api";

export const VAULT_TAB_SESSION_KEY = "splive_vault_tab_passphrase";

export interface UnlockedVaultState {
  version: number;
  payload: EncryptedRosterVault;
  vaultKey: CryptoKey;
  names: RosterNameMap;
}

interface VaultGateCardProps {
  role: StaffRole;
  vaultVersion: number;
  vaultPayload: EncryptedRosterVault | null;
  onUnlocked: (state: UnlockedVaultState) => void;
  onVaultUpdated: (version: number, payload: EncryptedRosterVault) => void;
}

export function VaultGateCard({
  role,
  vaultVersion,
  vaultPayload,
  onUnlocked,
  onVaultUpdated,
}: VaultGateCardProps) {
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [unlockMode, setUnlockMode] = useState<"passphrase" | "recovery">("passphrase");
  const [newPassphrase, setNewPassphrase] = useState("");
  const [rotating, setRotating] = useState(false);

  // First-time setup recovery key acknowledgement step
  const [pendingSetup, setPendingSetup] = useState<{
    payload: EncryptedRosterVault;
    recoveryKey: string;
    vaultKey: CryptoKey;
  } | null>(null);
  const [savedRecoveryAck, setSavedRecoveryAck] = useState(false);
  const [chkPrinted, setChkPrinted] = useState(false);
  const [chkDeputy, setChkDeputy] = useState(false);
  const [chkPrefix, setChkPrefix] = useState(false);
  const [keepForTab, setKeepForTab] = useState(false);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleCreateVault(e: FormEvent) {
    e.preventDefault();
    if (passphrase.trim().length < 8) {
      setError("School Passphrase must be at least 8 characters.");
      return;
    }
    if (passphrase !== confirmPassphrase) {
      setError("Passphrases do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { payload, recoveryKey } = await createRosterVault(passphrase, {});
      const { vaultKey } = await unlockRosterVault(payload, passphrase, "passphrase");
      setPendingSetup({ payload, recoveryKey, vaultKey });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create encrypted name vault.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCommitVault() {
    if (!pendingSetup || !savedRecoveryAck) return;
    setBusy(true);
    setError("");
    try {
      const saved = await staffApi.putVault(vaultVersion, pendingSetup.payload);
      onVaultUpdated(saved.version, pendingSetup.payload);
      onUnlocked({
        version: saved.version,
        payload: pendingSetup.payload,
        vaultKey: pendingSetup.vaultKey,
        names: {},
      });
      setPendingSetup(null);
      setPassphrase("");
      setConfirmPassphrase("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save encrypted vault.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlock(e: FormEvent) {
    e.preventDefault();
    if (!vaultPayload) return;
    setBusy(true);
    setError("");
    try {
      const secret = passphrase;
      let activePayload = vaultPayload;
      let activeVersion = vaultVersion;

      if (unlockMode === "recovery" && rotating) {
        if (newPassphrase.trim().length < 8) {
          setError("New School Passphrase must be at least 8 characters.");
          setBusy(false);
          return;
        }
        const rotated = await rotateVaultPassphrase(
          vaultPayload,
          secret,
          "recovery",
          newPassphrase
        );
        const saved = await staffApi.putVault(vaultVersion, rotated);
        activePayload = rotated;
        activeVersion = saved.version;
        onVaultUpdated(activeVersion, activePayload);
      }

      const { names, vaultKey } = await unlockRosterVault(
        activePayload,
        secret,
        unlockMode
      );
      if (keepForTab && unlockMode === "passphrase") {
        try {
          window.sessionStorage.setItem(VAULT_TAB_SESSION_KEY, secret);
        } catch {
          // Ignore storage errors.
        }
      } else if (keepForTab && unlockMode === "recovery" && rotating) {
        try {
          window.sessionStorage.setItem(VAULT_TAB_SESSION_KEY, newPassphrase);
        } catch {
          // Ignore storage errors.
        }
      } else {
        try {
          window.sessionStorage.removeItem(VAULT_TAB_SESSION_KEY);
        } catch {
          // Ignore storage errors.
        }
      }
      setPassphrase("");
      setNewPassphrase("");
      setRotating(false);
      onUnlocked({
        version: activeVersion,
        payload: activePayload,
        vaultKey,
        names,
      });
    } catch {
      setError(
        unlockMode === "recovery"
          ? "Recovery Key did not unlock the name vault. Check for typos and try again."
          : "Incorrect School Passphrase. Try again or use your Recovery Key."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyRecovery() {
    if (!pendingSetup) return;
    try {
      await navigator.clipboard.writeText(pendingSetup.recoveryKey);
      setCopied(true);
    } catch {
      setError("Could not copy automatically. Please highlight and copy the key manually.");
    }
  }

  if (pendingSetup) {
    return (
      <section className="panel">
        <h2 className="panel-title">Save Your School Recovery Key</h2>
        <p className="muted">
          Your school&apos;s pupil name map is encrypted inside this browser before upload. SPLive
          cannot read or recover your passphrase. Print or store this Recovery Key securely in your
          school office folder / SharePoint before continuing.
        </p>
        {error && (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        )}
        <div className="recovery-key-box">{pendingSetup.recoveryKey}</div>
        <div className="action-group no-print">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void handleCopyRecovery()}
          >
            {copied ? "Copied" : "Copy Recovery Key"}
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => window.print()}
          >
            Print Recovery Key
          </button>
        </div>
        <div className="form-stack no-print" style={{ gap: 6 }}>
          <strong style={{ fontSize: "0.86rem" }}>Recommended Admin Onboarding Checklist</strong>
          <label className="checkbox-row">
            <input type="checkbox" checked={chkPrinted} onChange={(e) => setChkPrinted(e.target.checked)} />
            <span>Printed or saved in the school&apos;s secure office / SharePoint folder.</span>
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked={chkDeputy} onChange={(e) => setChkDeputy(e.target.checked)} />
            <span>A second authorised SLT/Admin knows where it is kept for holidays/cover.</span>
          </label>
          <label className="checkbox-row">
            <input type="checkbox" checked={chkPrefix} onChange={(e) => setChkPrefix(e.target.checked)} />
            <span>Confirmed the saved key starts with <code>SPLV-</code>.</span>
          </label>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={savedRecoveryAck}
              onChange={(e) => setSavedRecoveryAck(e.target.checked)}
            />
            <span>I have saved or printed this Recovery Key safely for our school.</span>
          </label>
        </div>
        <div className="no-print">
          <button
            type="button"
            className="btn btn--primary"
            disabled={!savedRecoveryAck || !chkPrinted || !chkPrefix || busy}
            onClick={() => void handleCommitVault()}
          >
            {busy ? "Saving encrypted vault…" : "Save Vault & Continue"}
          </button>
        </div>
      </section>
    );
  }

  if (!vaultPayload) {
    return (
      <section className="panel">
        <h2 className="panel-title">Set Up Encrypted Pupil Name Vault (Option B)</h2>
        <p className="muted">
          Real pupil names stay encrypted using AES-GCM-256 in your browser. SPLive servers only
          ever see generated handles like <code>blue-otter</code>.
        </p>
        {role !== "admin" ? (
          <div className="banner banner--info">
            Ask a School Admin to set the initial School Passphrase to enable real-name display.
          </div>
        ) : (
          <form className="form-stack" onSubmit={(e) => void handleCreateVault(e)}>
            {error && (
              <div className="banner banner--error" role="alert">
                {error}
              </div>
            )}
            <div className="field-row">
              <label className="field">
                <span>School Passphrase (8+ characters)</span>
                <input
                  type="password"
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>
              <label className="field">
                <span>Confirm School Passphrase</span>
                <input
                  type="password"
                  value={confirmPassphrase}
                  onChange={(e) => setConfirmPassphrase(e.target.value)}
                  minLength={8}
                  required
                  autoComplete="new-password"
                />
              </label>
            </div>
            <div>
              <button type="submit" className="btn btn--primary" disabled={busy}>
                {busy ? "Generating AES-GCM Vault…" : "Create Encrypted Name Vault"}
              </button>
            </div>
          </form>
        )}
      </section>
    );
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">Unlock Encrypted Pupil Names</h2>
          <p className="muted">
            Names are decrypted in memory only and cleared when you close this tab or sign out.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={() => {
            setUnlockMode((m) => (m === "passphrase" ? "recovery" : "passphrase"));
            setRotating(false);
            setPassphrase("");
            setNewPassphrase("");
            setError("");
          }}
        >
          {unlockMode === "passphrase" ? "Use Recovery Key" : "Use School Passphrase"}
        </button>
      </div>

      <form className="form-stack" onSubmit={(e) => void handleUnlock(e)}>
        {error && (
          <div className="banner banner--error" role="alert">
            {error}
          </div>
        )}
        <label className="field">
          <span>
            {unlockMode === "passphrase" ? "School Passphrase" : "Recovery Key (SPLV-…)"}
          </span>
          <input
            type={unlockMode === "passphrase" ? "password" : "text"}
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            required
            placeholder={
              unlockMode === "recovery" ? "SPLV-XXXX-XXXX-XXXX-XXXX-XXXX" : undefined
            }
          />
        </label>

        {unlockMode === "recovery" && role === "admin" && (
          <>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={rotating}
                onChange={(e) => setRotating(e.target.checked)}
              />
              <span>Set a new School Passphrase after unlocking</span>
            </label>
            {rotating && (
              <label className="field">
                <span>New School Passphrase (8+ characters)</span>
                <input
                  type="password"
                  value={newPassphrase}
                  onChange={(e) => setNewPassphrase(e.target.value)}
                  minLength={8}
                  required
                />
              </label>
            )}
          </>
        )}

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={keepForTab}
            onChange={(e) => setKeepForTab(e.target.checked)}
          />
          <span>
            Keep unlocked for this browser tab session (clears automatically on sign-out or when you close this tab)
          </span>
        </label>

        <div>
          <button type="submit" className="btn btn--primary" disabled={busy}>
            {busy ? "Decrypting locally…" : "Unlock Names"}
          </button>
        </div>
      </form>
    </section>
  );
}
