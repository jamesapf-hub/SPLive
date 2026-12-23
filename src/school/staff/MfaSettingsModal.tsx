import { useState, type FormEvent } from "react";
import QRCode from "qrcode";
import { staffApi } from "./api";

interface MfaSettingsModalProps {
  mfaEnabled: boolean;
  onChanged: (enabled: boolean) => void;
  onClose: () => void;
}

export function MfaSettingsModal({ mfaEnabled, onChanged, onClose }: MfaSettingsModalProps) {
  const [secret, setSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleStartEnroll() {
    setBusy(true);
    setError("");
    try {
      const res = await staffApi.enrollMfa();
      setSecret(res.secret);
      const dataUrl = await QRCode.toDataURL(res.otpauthUri, { width: 196, margin: 1 });
      setQrDataUrl(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start 2FA setup.");
    } finally {
      setBusy(false);
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await staffApi.verifyMfa(code.trim());
      onChanged(true);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid 6-digit code.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await staffApi.disableMfa(code.trim());
      onChanged(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid 6-digit code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="2FA Security Settings">
      <div className="modal-card modal-card--narrow">
        <div className="panel-header">
          <h2 className="panel-title">Two-Factor Authentication (TOTP)</h2>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="banner banner--error" role="alert">
              {error}
            </div>
          )}

          {mfaEnabled ? (
          <form className="form-stack" onSubmit={(e) => void handleDisable(e)}>
            <div className="banner banner--success">
              Authenticator app 2FA is enabled on your account.
            </div>
            <label className="field">
              <span>Enter current 6-digit code to disable</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="btn btn--danger" disabled={busy}>
              {busy ? "Disabling…" : "Disable 2FA"}
            </button>
          </form>
        ) : !secret ? (
          <div className="form-stack">
            <p className="muted">
              Protect your staff login with Microsoft Authenticator, Google Authenticator, or any
              standard TOTP app.
            </p>
            <button
              type="button"
              className="btn btn--primary"
              disabled={busy}
              onClick={() => void handleStartEnroll()}
            >
              {busy ? "Generating secret…" : "Set Up Authenticator App"}
            </button>
          </div>
        ) : (
          <form className="form-stack" onSubmit={(e) => void handleVerify(e)}>
            <p className="muted">Scan this QR code in your authenticator app (or enter the key):</p>
            {qrDataUrl && (
              <img src={qrDataUrl} alt="TOTP 2FA QR code" className="qr-preview" width={196} height={196} />
            )}
            <code className="code-block">{secret}</code>
            <label className="field">
              <span>Enter the 6-digit code shown in your app</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                autoFocus
              />
            </label>
            <button type="submit" className="btn btn--primary" disabled={busy}>
              {busy ? "Verifying…" : "Verify & Enable 2FA"}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
}
