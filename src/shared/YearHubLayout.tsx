import type { CSSProperties } from "react";
import { A11yBar } from "./A11yBar";
import { YEAR_THEME, type PrimaryYear } from "./yearMeta";

export interface YearHubItem {
  year: PrimaryYear;
  href: string;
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
        <div className="hub-nav-row hub-nav-row--split">
          <a className="back-link" href={backHref}>
            {backLabel}
          </a>
          <A11yBar allowReadAloud={false} />
        </div>

        <h1 className="title">{title}</h1>
        <p className="subtitle">{subtitle}</p>

        <div className="hub-grid hub-grid--six">
          {items.map((item) => {
            const theme = YEAR_THEME[item.year];
            const tileStyle = {
              borderColor: theme.border,
              backgroundColor: theme.bg,
              "--blast-hover": theme.accent,
            } as CSSProperties;
            return (
              <a
                key={item.year}
                className="hub-card hub-card--blast-year"
                href={item.href}
                style={tileStyle}
              >
                <span
                  className="hub-card-title hub-card-title--blast-year"
                  style={{ color: theme.accent }}
                >
                  {theme.label}
                </span>
                <span className="hub-card-sub">{item.summary}</span>
              </a>
            );
          })}
        </div>
      </section>
    </main>
  );
}
