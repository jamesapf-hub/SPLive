interface InstallShareRowProps {
  isInstalled: boolean;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  onInstall: () => void;
  onShare: () => void;
  copied: boolean;
  hideInstall?: boolean;
  installLabel?: string;
}

export function InstallShareRow({
  isInstalled,
  canPromptInstall,
  showIosInstallHint,
  onInstall,
  onShare,
  copied,
  hideInstall = false,
  installLabel = "Install as app",
}: InstallShareRowProps) {
  if (isInstalled) return null;

  const showInstallBtn = !hideInstall && canPromptInstall;

  return (
    <>
      <div
        className={`blast-utility-row${showInstallBtn ? " blast-utility-row--pair" : " blast-utility-row--single"}`}
      >
        {showInstallBtn && (
          <button
            type="button"
            className="blast-action-btn blast-action-btn--install"
            onClick={onInstall}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 21h14" />
            </svg>
            <span>{installLabel}</span>
          </button>
        )}

        <button
          type="button"
          className={`blast-action-btn blast-action-btn--share${copied ? " blast-action-btn--copied" : ""}`}
          onClick={onShare}
        >
          {copied ? (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m5 12 5 5L20 7" />
            </svg>
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
            </svg>
          )}
          <span>{copied ? "Copied" : "Share"}</span>
        </button>
      </div>

      {!hideInstall && !canPromptInstall && showIosInstallHint && (
        <p className="install-hint">
          Install: tap Share, then &ldquo;Add to Home Screen&rdquo;
        </p>
      )}
    </>
  );
}
