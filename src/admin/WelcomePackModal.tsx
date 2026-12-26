import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AUTH_MODE_LABELS, formatDateTime, type SchoolRecord } from "./adminTypes";

interface WelcomePackModalProps {
  school: SchoolRecord;
  setupUrl?: string;
  onClose: () => void;
}

export function WelcomePackModal({ school, setupUrl, onClose }: WelcomePackModalProps) {
  const [qrUrl, setQrUrl] = useState("");
  const [copied, setCopied] = useState(false);

  const staffUrl = `${school.portalUrl}/staff/`;
  const title = school.displayName ? `${school.displayName} (${school.code})` : `School ${school.code}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(school.portalUrl, { width: 180, margin: 1 })
      .then((data) => {
        if (active) setQrUrl(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [school.portalUrl]);

  const packText = [
    `Welcome to SPLive Primary Practice — ${title}`,
    `Pupil Portal: ${school.portalUrl}`,
    `Staff Portal: ${staffUrl}`,
    ...(setupUrl ? [`Initial Admin Setup Link: ${setupUrl}`] : []),
    `Login Modes: ${school.authModes.map((m) => AUTH_MODE_LABELS[m]).join(", ")}`,
    ...(school.pilotExpiresAt
      ? [`Pilot Window Ends: ${formatDateTime(school.pilotExpiresAt)}`]
      : []),
    "",
    "Quick-Start Checklist:",
    "1. Open the Staff Portal and sign the UK GDPR Data Processing Agreement.",
    "2. Set your Name Vault passphrase and save your Recovery Key securely.",
    "3. Import or add classes and pupils (names stay encrypted in your browser).",
    "4. Print pupil login cards or share the Pupil Portal QR code with families.",
    "5. Open learn.splive.uk/tv/ on any classroom whiteboard for 5-minute starters.",
  ].join("\n");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(packText);
      setCopied(true);
    } catch {
      // Ignore clipboard failure.
    }
  }

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Welcome Pack">
      <div className="admin-modal admin-modal--print">
        <div className="admin-modal-head no-print">
          <h2 className="admin-modal-title">Welcome Pack — {title}</h2>
          <div className="admin-action-group">
            <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={() => void handleCopy()}>
              {copied ? "Copied" : "Copy Text"}
            </button>
            <button type="button" className="admin-btn admin-btn--primary admin-btn--sm" onClick={() => window.print()}>
              Print / PDF
            </button>
            <button type="button" className="admin-btn admin-btn--secondary admin-btn--sm" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="admin-welcome-sheet">
          <div className="admin-welcome-header">
            <div>
              <div className="admin-welcome-kicker">SPLive Schools · Quick-Start Pack</div>
              <h3 className="admin-welcome-title">{title}</h3>
              <p className="admin-welcome-sub">
                EU-hosted zero-PII school portal · Pupil names stay encrypted on your device
              </p>
            </div>
            {qrUrl && (
              <div className="admin-welcome-qr">
                <img src={qrUrl} alt={`QR code for ${school.portalUrl}`} width={116} height={116} />
                <span>Pupil Portal</span>
              </div>
            )}
          </div>

          <div className="admin-welcome-links">
            <div>
              <strong>Pupil Portal:</strong> <code>{school.portalUrl}</code>
            </div>
            <div>
              <strong>Staff Portal:</strong> <code>{staffUrl}</code>
            </div>
            {setupUrl && (
              <div>
                <strong>Admin Setup Link:</strong> <code>{setupUrl}</code>
              </div>
            )}
            <div>
              <strong>Staff Sign-In:</strong>{" "}
              {school.authModes.map((m) => AUTH_MODE_LABELS[m]).join(" · ")}
            </div>
            {school.pilotExpiresAt && (
              <div>
                <strong>Pilot Ends:</strong> {formatDateTime(school.pilotExpiresAt)}
              </div>
            )}
          </div>

          <ol className="admin-welcome-steps">
            <li>Open the <strong>Staff Portal</strong> and accept the UK GDPR Data Processing Agreement.</li>
            <li>Create your <strong>Name Vault passphrase</strong> and store the Recovery Key safely.</li>
            <li>Add classes &amp; pupils manually or via <strong>MIS CSV Import</strong> (encrypted client-side).</li>
            <li>Print <strong>Pupil Login Cards</strong> and share this QR link with families for home practice.</li>
            <li>Launch <strong>TV Mode</strong> on interactive whiteboards for 1-tap morning starters.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
