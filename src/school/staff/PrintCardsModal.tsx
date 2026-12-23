import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { PICTURE_PIN_ICONS } from "../handleGenerator";

export interface PrintablePupilCard {
  handle: string;
  displayName: string;
  classLabel: string;
  pinType: "picture" | "word";
  pin?: string;
}

interface PrintCardsModalProps {
  schoolCode: string;
  schoolName?: string;
  logoUrl?: string | null;
  cards: PrintablePupilCard[];
  onClose: () => void;
}

const ICON_MAP = new Map(PICTURE_PIN_ICONS.map((icon) => [icon.id, icon]));

function formatPinDisplay(pinType: "picture" | "word", pin?: string): string {
  if (!pin) return "Use existing PIN (or reset PIN)";
  if (pinType === "word") return `Password: ${pin}`;
  const labels = pin
    .split("-")
    .map((id) => {
      const icon = ICON_MAP.get(id);
      return icon ? `${icon.emoji} ${icon.label}` : id;
    })
    .join(" · ");
  return `PIN: ${labels}`;
}

export function PrintCardsModal({
  schoolCode,
  schoolName,
  logoUrl,
  cards,
  onClose,
}: PrintCardsModalProps) {
  const [qrUrls, setQrUrls] = useState<Record<string, string>>({});
  const host = schoolCode ? `learn-${schoolCode}.splive.uk` : window.location.host;

  useEffect(() => {
    let cancelled = false;
    async function renderQrs() {
      const entries = await Promise.all(
        cards.map(async (card) => {
          const url = `https://${host}/?h=${encodeURIComponent(card.handle)}`;
          const dataUrl = await QRCode.toDataURL(url, { width: 176, margin: 1 });
          return [card.handle, dataUrl] as const;
        })
      );
      if (!cancelled) {
        setQrUrls(Object.fromEntries(entries));
      }
    }
    void renderQrs();
    return () => {
      cancelled = true;
    };
  }, [cards, host]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Printable login cards">
      <div className="modal-card modal-card--wide">
        <div className="panel-header no-print">
          <div>
            <h2 className="panel-title">Printable Class Login Cards ({cards.length})</h2>
            <p className="muted">
              Rendered locally in your browser — real pupil names never leave this device.
            </p>
          </div>
          <div className="action-group">
            <button type="button" className="btn btn--primary" onClick={() => window.print()}>
              Print Cards
            </button>
            <button type="button" className="btn btn--secondary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div className="cards-grid">
          {cards.map((card) => (
            <div key={card.handle} className="login-card">
              <div className="login-card-info">
                {(logoUrl || schoolName) && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    {logoUrl && (
                      <img
                        src={logoUrl}
                        alt=""
                        style={{ width: 20, height: 20, objectFit: "contain", borderRadius: 4 }}
                      />
                    )}
                    {schoolName && (
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#334155" }}>
                        {schoolName}
                      </span>
                    )}
                  </div>
                )}
                <div className="login-card-name">{card.displayName}</div>
                <div className="login-card-url">
                  {host} · {card.classLabel}
                </div>
                <div className="login-card-handle">{card.handle}</div>
                <div className="login-card-pin">{formatPinDisplay(card.pinType, card.pin)}</div>
              </div>
              {qrUrls[card.handle] ? (
                <img
                  src={qrUrls[card.handle]}
                  alt={`QR login for ${card.handle}`}
                  className="login-card-qr"
                />
              ) : (
                <div className="login-card-qr" />
              )}
            </div>
          ))}
          </div>
        </div>
      </div>
    </div>
  );
}
