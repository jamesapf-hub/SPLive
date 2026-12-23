import { useState } from "react";

interface CertificateModalProps {
  title: string;
  scoreText: string;
  subtitle?: string;
  stickerBadge?: { label: string; color: string } | null;
  onClose: () => void;
}

function readEquippedSticker(): { label: string; color: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem("splive_pupil_sticker");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { label?: string; color?: string };
    return parsed?.label && parsed?.color ? { label: parsed.label, color: parsed.color } : null;
  } catch {
    return null;
  }
}

export function CertificateModal({
  title,
  scoreText,
  subtitle,
  stickerBadge,
  onClose,
}: CertificateModalProps) {
  // Optional name is held only in React state for printing — never stored or sent anywhere.
  const [name, setName] = useState("");
  const badge = stickerBadge ?? readEquippedSticker();
  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="cert-backdrop" role="dialog" aria-modal="true" aria-label="Print certificate">
      <div className="cert-modal">
        <div className="cert-controls no-print">
          <input
            type="text"
            className="word-input cert-name-input"
            value={name}
            maxLength={32}
            onChange={(e) => setName(e.target.value)}
            placeholder="First name (optional, for printout)"
          />
          <div className="cert-btn-row">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              🖨 Print
            </button>
          </div>
        </div>

        <article className="cert-sheet">
          <div className="cert-border">
            <span className="cert-kicker">Certificate of Achievement</span>
            <h2 className="cert-heading">{title}</h2>
            <p className="cert-awarded">Awarded to</p>
            <p className="cert-name">{name.trim() || "Super Learner"}</p>
            <div className="cert-score-pill">{scoreText}</div>
            {badge && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  marginTop: 10,
                  padding: "5px 12px",
                  borderRadius: 999,
                  background: badge.color,
                  color: "#FFFFFF",
                  fontWeight: 800,
                  fontSize: "0.85rem",
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                </svg>
                {badge.label}
              </div>
            )}
            {subtitle && <p className="cert-sub">{subtitle}</p>}
            <p className="cert-date">{today}</p>
          </div>
        </article>
      </div>
    </div>
  );
}
