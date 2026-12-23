import type { CSSProperties } from "react";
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
}

export function YearHubLayout({
  title,
  ariaLabel,
  subtitle = "Pick your year group.",
  backHref = "/",
  backLabel = "← Home",
  items,
}: YearHubLayoutProps) {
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
      </section>
    </main>
  );
}
