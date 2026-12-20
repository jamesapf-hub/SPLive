import { useState } from "react";

interface CertificateModalProps {
  title: string;
  scoreText: string;
  subtitle?: string;
  onClose: () => void;
}

export function CertificateModal({ title, scoreText, subtitle, onClose }: CertificateModalProps) {
  // Optional name is held only in React state for printing — never stored or sent anywhere.
  const [name, setName] = useState("");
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
            {subtitle && <p className="cert-sub">{subtitle}</p>}
            <p className="cert-date">{today}</p>
          </div>
        </article>
      </div>
    </div>
  );
}
