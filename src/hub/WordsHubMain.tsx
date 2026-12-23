import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { PageHeader } from "../shared/PageHeader";
import { registerRootServiceWorker } from "../shared/registerSw";
import { YEAR_META, WORDS_BY_YEAR, type YearLevel } from "../words/data";
import { loadMastery } from "../words/lib/storage";
import "../shared/styles.css";

function YearIcon({ year, color }: { year: YearLevel; color: string }) {
  return (
    <svg viewBox="0 0 40 40" className="year-icon" aria-hidden="true">
      <rect x={2} y={2} width={36} height={36} rx={12} fill={color} />
      {year === 2 && (
        <>
          <rect x={11} y={13} width={18} height={14} rx={5} fill="#FFFFFF" />
          <circle cx={20} cy={20} r={4} fill={color} />
        </>
      )}
      {year === 3 && (
        <>
          <circle cx={14} cy={22} r={5} fill="#FFFFFF" />
          <circle cx={26} cy={22} r={5} fill="#FFFFFF" />
          <rect x={14} y={14} width={12} height={4} rx={2} fill="#FDE68A" />
        </>
      )}
      {year === 4 && (
        <>
          <rect x={10} y={12} width={20} height={16} rx={4} fill="#FFFFFF" />
          <rect x={14} y={16} width={12} height={4} rx={2} fill={color} />
          <circle cx={16} cy={24} r={2} fill="#FACC15" />
          <circle cx={24} cy={24} r={2} fill="#FACC15" />
        </>
      )}
      {year === 5 && (
        <polygon
          points="20,9 23.2,16.2 31,17 25.2,22.2 26.8,30 20,26 13.2,30 14.8,22.2 9,17 16.8,16.2"
          fill="#FFFFFF"
        />
      )}
      {year === 6 && (
        <>
          <polygon points="10,27 13,14 20,20 27,14 30,27" fill="#FFFFFF" />
          <rect x={10} y={27} width={20} height={4} rx={2} fill="#FDE68A" />
        </>
      )}
    </svg>
  );
}

function WordsHubPage() {
  const [counts, setCounts] = useState<Record<YearLevel, number>>({ 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 });

  useEffect(() => {
    const next: Record<YearLevel, number> = { 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const meta of YEAR_META) {
      const store = loadMastery(meta.year);
      next[meta.year] = WORDS_BY_YEAR[meta.year].filter((w) => store[w.id]?.mastered).length;
    }
    setCounts(next);
  }, []);

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide start-screen" aria-label="Words year groups">
        <PageHeader left={<a className="back-link" href="/english/">← Words</a>} />

        <h1 className="title">Spelling</h1>
        <p className="subtitle">Each year group can be installed separately with its own offline audio.</p>

        <div className="year-grid">
          {YEAR_META.map((meta) => (
            <a
              key={meta.year}
              href={`/words/year-${meta.year}/`}
              className="year-card"
              style={{ borderColor: meta.border, backgroundColor: meta.bg }}
            >
              <YearIcon year={meta.year} color={meta.accent} />
              <div className="year-card-text">
                <span className="year-card-title">{meta.label}</span>
                <span className="year-card-ages">{meta.ages}</span>
              </div>
              <span
                className="year-card-progress"
                style={{ backgroundColor: "#FFFFFF", color: meta.accent }}
              >
                {counts[meta.year]}/50
              </span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <WordsHubPage />
    </StrictMode>
  );
}

registerRootServiceWorker();
