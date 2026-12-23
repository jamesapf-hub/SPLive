export function TvIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="4" width="20" height="14" rx="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="18" x2="12" y2="21" />
    </svg>
  );
}

export function SheetIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

interface StartActionBarProps {
  onShare?: () => void;
  copied?: boolean;
  tvHref?: string;
  onSheet?: () => void;
  extraButton?: { label: string; onClick: () => void };
  canPromptInstall?: boolean;
  showIosInstallHint?: boolean;
  onInstall?: () => void;
  installLabel?: string;
}

export function StartActionBar({
  onShare,
  copied = false,
  tvHref,
  onSheet,
  extraButton,
  canPromptInstall = false,
  showIosInstallHint = false,
  onInstall,
  installLabel = "Install as app",
}: StartActionBarProps) {
  const hasRow = Boolean(onShare || tvHref || onSheet || extraButton);

  return (
    <>
      {hasRow && (
        <div className="start-action-bar">
          {onShare && (
            <button
              type="button"
              className={`blast-action-btn blast-action-btn--share${copied ? " blast-action-btn--copied" : ""}`}
              onClick={onShare}
            >
              {copied ? (
                <svg
                  width="15"
                  height="15"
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
                  width="15"
                  height="15"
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
          )}

          {tvHref && (
            <a
              className="blast-action-btn blast-action-btn--share tv-hub-link"
              href={tvHref}
            >
              <TvIcon />
              <span>TV</span>
            </a>
          )}

          {onSheet && (
            <button
              type="button"
              className="blast-action-btn blast-action-btn--share"
              onClick={onSheet}
            >
              <SheetIcon />
              <span>Sheet</span>
            </button>
          )}

          {extraButton && (
            <button
              type="button"
              className="blast-action-btn blast-action-btn--share"
              onClick={extraButton.onClick}
            >
              <span>{extraButton.label}</span>
            </button>
          )}
        </div>
      )}

      {canPromptInstall && onInstall ? (
        <div className="start-action-bar">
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
        </div>
      ) : (
        showIosInstallHint && (
          <p className="install-hint">
            Install: tap Share, then &ldquo;Add to Home Screen&rdquo;
          </p>
        )
      )}
    </>
  );
}
