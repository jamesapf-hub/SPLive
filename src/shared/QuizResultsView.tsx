import { useState, type ReactNode } from "react";
import { CertificateModal } from "./CertificateModal";
import { PageHeader } from "./PageHeader";
import { CelebrationEffect, getWellDoneMessage } from "./WellDone";
import { copyShareUrl } from "./shareLink";

export interface QuizResultItem {
  id: string | number;
  label?: string;
  prompt: ReactNode;
  ok: boolean;
  answer?: ReactNode;
  userAnswer?: ReactNode;
  expectedAnswer?: ReactNode;
  hint?: ReactNode;
  trailing?: ReactNode;
}

export interface QuizResultsCertificate {
  title: string;
  scoreText?: string;
  subtitle?: string;
}

export interface QuizResultsViewProps {
  ariaLabel?: string;
  headerTitle: string;
  score: number;
  total: number;
  accent?: string;
  heading?: string;
  metaLine?: string;
  items: QuizResultItem[];
  primaryLabel: string;
  onPrimary: () => void;
  onRetry?: () => void;
  retryLabel?: string;
  onShare?: () => void | Promise<void>;
  shareCopied?: boolean;
  shareText?: string;
  certificate?: QuizResultsCertificate;
  extraButton?: { label: string; onClick: () => void; tone?: "coral" | "neutral" };
  secondaryExtraButton?: { label: string; onClick: () => void };
  showCelebration?: boolean;
}

function ScoreRing({ score, total, pct }: { score: number; total: number; pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const ratio = total > 0 ? Math.max(0, Math.min(1, score / total)) : 0;
  const dash = c * ratio;
  const ringColor = pct >= 80 ? "#10B981" : pct >= 50 ? "#D97706" : "#E11D48";

  return (
    <svg
      viewBox="0 0 84 84"
      className="qrv-ring"
      role="img"
      aria-label={`Score ${score} out of ${total}`}
    >
      <circle cx={42} cy={42} r={r} fill="none" stroke="#E2E8F0" strokeWidth={8} />
      <circle
        cx={42}
        cy={42}
        r={r}
        fill="none"
        stroke={ringColor}
        strokeWidth={8}
        strokeLinecap="round"
        strokeDasharray={`${dash.toFixed(1)} ${c.toFixed(1)}`}
        transform="rotate(-90 42 42)"
      />
      <text
        x={42}
        y={36}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={22}
        fontWeight={900}
        fill="#0F172A"
      >
        {score}
      </text>
      <text
        x={42}
        y={58}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={11}
        fontWeight={700}
        fill="#64748B"
      >
        of {total}
      </text>
    </svg>
  );
}

function ActionIcon({ name }: { name: "back" | "print" | "retry" | "share" | "check" | "cross" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={15}
      height={15}
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "check" || name === "cross" ? 2.6 : 2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {name === "back" && <path d="m15 18-6-6 6-6" />}
      {name === "print" && (
        <>
          <path d="M6 9V2h12v7" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x={6} y={14} width={12} height={8} />
        </>
      )}
      {name === "retry" && (
        <>
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </>
      )}
      {name === "share" && (
        <>
          <circle cx={18} cy={5} r={3} />
          <circle cx={6} cy={12} r={3} />
          <circle cx={18} cy={19} r={3} />
          <line x1={8.59} y1={13.51} x2={15.42} y2={17.49} />
          <line x1={15.41} y1={6.51} x2={8.59} y2={10.49} />
        </>
      )}
      {name === "check" && <path d="m5 12 5 5L20 7" />}
      {name === "cross" && <path d="M18 6 6 18M6 6l12 12" />}
    </svg>
  );
}

function renderColumn(
  slice: QuizResultItem[],
  startIndex: number,
  stretch: boolean,
  rowCount: number
) {
  const cls = stretch ? "qrv-col qrv-col--stretch" : "qrv-col qrv-col--scroll";
  return (
    <div
      className={cls}
      role="list"
      style={stretch ? ({ "--qrv-rows": rowCount } as React.CSSProperties) : undefined}
    >
      {slice.map((item, offset) => {
        const idx = startIndex + offset;
        const label = item.label ?? `Q${idx + 1}`;
        return (
          <div
            key={item.id}
            role="listitem"
            className={`qrv-row ${item.ok ? "qrv-row--ok" : "qrv-row--bad"}`}
          >
            <div className="qrv-row-main">
              <div className="qrv-row-left">
                <span className="qrv-row-num">{label}</span>
                <span className="qrv-row-prompt">{item.prompt}</span>
              </div>
              <div className="qrv-row-right">
                {item.ok ? (
                  <>
                    {item.answer !== undefined && (
                      <span className="qrv-ans-ok">{item.answer}</span>
                    )}
                    <span className="qrv-icon-ok" aria-label="Correct">
                      <ActionIcon name="check" />
                    </span>
                  </>
                ) : (
                  <>
                    {item.userAnswer !== undefined && (
                      <span className="qrv-ans-wrong">{item.userAnswer}</span>
                    )}
                    {item.expectedAnswer !== undefined && (
                      <span className="qrv-ans-expected">→ {item.expectedAnswer}</span>
                    )}
                    <span className="qrv-icon-bad" aria-label="Incorrect">
                      <ActionIcon name="cross" />
                    </span>
                  </>
                )}
                {item.trailing}
              </div>
            </div>
            {!item.ok && item.hint && <div className="qrv-row-hint">{item.hint}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function QuizResultsView({
  ariaLabel = "Results",
  headerTitle,
  score,
  total,
  accent = "#2563EB",
  heading,
  metaLine,
  items,
  primaryLabel,
  onPrimary,
  onRetry,
  retryLabel = "Retry",
  onShare,
  shareCopied,
  shareText,
  certificate,
  extraButton,
  secondaryExtraButton,
  showCelebration = true,
}: QuizResultsViewProps) {
  const [showCert, setShowCert] = useState(false);
  const [localCopied, setLocalCopied] = useState(false);

  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const rawHeading = heading ?? getWellDoneMessage(score, Math.max(1, total));
  const resolvedHeading = rawHeading
    .replace(/\s*[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]+$/gu, "")
    .trim();
  const resolvedMeta = metaLine ?? `${pct}%`;
  const pctColor = pct >= 80 ? "#059669" : pct >= 50 ? "#B45309" : "#BE123C";
  const pctPrefixRe = new RegExp(`^${pct}%\\s*[·•]\\s*`);
  const strippedMeta = metaLine
    ? metaLine.trim() === `${pct}%`
      ? ""
      : metaLine.trim().replace(pctPrefixRe, "").trim()
    : "";
  const missed = Math.max(0, total - score);
  const mobileSubLine =
    strippedMeta ||
    (total > 0 && missed === 0
      ? `All ${total} right!`
      : `${score} right · ${missed} to check`);
  const isCopied = shareCopied ?? localCopied;

  const handleDefaultShare = async () => {
    if (onShare) {
      await onShare();
      return;
    }
    const text =
      shareText ?? `${headerTitle}: ${score}/${total} (${pct}%) on learn.splive.uk`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setLocalCopied(true);
        window.setTimeout(() => setLocalCopied(false), 2000);
        return;
      }
    } catch {
      // Fallback to URL copy below.
    }
    const ok = await copyShareUrl({});
    if (ok) {
      setLocalCopied(true);
      window.setTimeout(() => setLocalCopied(false), 2000);
    }
  };

  const mid = Math.ceil(items.length / 2);
  const leftItems = items.slice(0, mid);
  const rightItems = items.slice(mid);
  const stretchRows = mid <= 6;

  return (
    <>
      {showCelebration && <CelebrationEffect score={score} total={Math.max(1, total)} />}

      <section className="card card--rainbow card--results qrv-card" aria-label={ariaLabel}>
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onPrimary}>
              ← Back
            </button>
          }
          center={<span className="qrv-header-title">{headerTitle}</span>}
        />

        <div className={`qrv-body ${stretchRows ? "qrv-body--compact" : "qrv-body--scroll"}`}>
          <div className="qrv-summary">
            <div className="qrv-hero">
              <ScoreRing score={score} total={total} pct={pct} />
              <div className="qrv-hero-copy">
                <h2 className="qrv-heading">{resolvedHeading}</h2>
                <p className="qrv-meta">{resolvedMeta}</p>
                <p className="qrv-meta-mobile">{mobileSubLine}</p>
              </div>
              <span className="qrv-pct-mobile" style={{ color: pctColor }} aria-hidden="true">
                {pct}%
              </span>
            </div>

            <div className="qrv-actions">
              {extraButton && (
                <button
                  type="button"
                  className={`qrv-extra-btn${extraButton.tone === "coral" ? " qrv-extra-btn--coral" : ""}`}
                  onClick={extraButton.onClick}
                >
                  {extraButton.label}
                </button>
              )}

              <button
                type="button"
                className="qrv-primary-btn"
                style={{ background: accent }}
                onClick={onPrimary}
              >
                <ActionIcon name="back" />
                <span>{primaryLabel}</span>
              </button>

              <div className="qrv-sub-actions">
                {certificate && (
                  <button
                    type="button"
                    className="qrv-sub-btn"
                    onClick={() => setShowCert(true)}
                  >
                    <ActionIcon name="print" />
                    <span>Cert</span>
                  </button>
                )}

                {onRetry && (
                  <button type="button" className="qrv-sub-btn" onClick={onRetry}>
                    <ActionIcon name="retry" />
                    <span>{retryLabel}</span>
                  </button>
                )}

                <button
                  type="button"
                  className={`qrv-sub-btn${isCopied ? " qrv-sub-btn--copied" : ""}`}
                  onClick={() => void handleDefaultShare()}
                >
                  <ActionIcon name={isCopied ? "check" : "share"} />
                  <span>{isCopied ? "Copied" : "Share"}</span>
                </button>
              </div>

              {secondaryExtraButton && (
                <button
                  type="button"
                  className="qrv-secondary-link"
                  onClick={secondaryExtraButton.onClick}
                >
                  {secondaryExtraButton.label}
                </button>
              )}
            </div>
          </div>

          <div className="qrv-list-wrap">
            {renderColumn(leftItems, 0, stretchRows, mid)}
            {rightItems.length > 0 && renderColumn(rightItems, mid, stretchRows, mid)}
          </div>
        </div>

        {showCert && certificate && (
          <CertificateModal
            title={certificate.title}
            scoreText={certificate.scoreText ?? `${score} / ${total} (${pct}%)`}
            subtitle={certificate.subtitle}
            onClose={() => setShowCert(false)}
          />
        )}
      </section>
    </>
  );
}
