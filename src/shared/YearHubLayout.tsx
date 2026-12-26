import { useState, type CSSProperties } from "react";
import { CustomPracticeModal } from "./CustomPracticeModal";
import type { CustomSubject } from "./customPractice";
import { PageHeader } from "./PageHeader";
import { YEAR_THEME, type SchoolYear } from "./yearMeta";

export interface YearHubItem {
  year: SchoolYear;
  href?: string;
  onClick?: () => void;
  summary: string;
}

interface YearHubLayoutProps {
  title: string;
  ariaLabel: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  items: YearHubItem[];
  customLinkSubject?: CustomSubject;
}

export function YearHubLayout({
  title,
  ariaLabel,
  subtitle = "Pick your year group.",
  backHref = "/",
  backLabel = "← Home",
  items,
  customLinkSubject,
}: YearHubLayoutProps) {
  const [showCustom, setShowCustom] = useState(false);
  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide start-screen" aria-label={ariaLabel}>
        <PageHeader
          left={
            <a className="back-link" href={backHref}>
              {backLabel}
            </a>
          }
        />

        <h1 className="title">{title}</h1>
        <p className="subtitle">{subtitle}</p>

        <div className={items.length === 7 ? "hub-grid hub-grid--seven" : "hub-grid hub-grid--six"}>
          {items.map((item) => {
            const theme = YEAR_THEME[item.year];
            const tileStyle = {
              borderColor: theme.border,
              backgroundColor: theme.bg,
              "--blast-hover": theme.accent,
            } as CSSProperties;
            const inner = (
              <>
                <span
                  className="hub-card-title hub-card-title--blast-year"
                  style={{ color: theme.accent }}
                >
                  {theme.label}
                </span>
                <span className="hub-card-sub">{item.summary}</span>
              </>
            );
            if (item.onClick) {
              return (
                <button
                  key={item.year}
                  type="button"
                  className="hub-card hub-card--blast-year hub-card--btn"
                  style={tileStyle}
                  onClick={item.onClick}
                >
                  {inner}
                </button>
              );
            }
            return (
              <a
                key={item.year}
                className="hub-card hub-card--blast-year"
                href={item.href}
                style={tileStyle}
              >
                {inner}
              </a>
            );
          })}
        </div>

        {customLinkSubject && (
          <div className="hub-footer-controls">
            <div className="blast-utility-row--single">
              <button
                type="button"
                className="blast-action-btn blast-action-btn--share"
                onClick={() => setShowCustom(true)}
              >
                <svg
                  viewBox="0 0 24 24"
                  width={15}
                  height={15}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                  <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                </svg>
                <span>Custom Link</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {showCustom && customLinkSubject && (
        <CustomPracticeModal
          defaultSubject={customLinkSubject}
          onClose={() => setShowCustom(false)}
        />
      )}
    </main>
  );
}
