import { useState, type CSSProperties } from "react";
import { DailyBlastApp } from "../daily/DailyBlastApp";
import type { BlastYear } from "../daily/blastBuilder";
import { Year6GpsApp } from "../english/gps/Year6GpsApp";
import { PhonicsApp } from "../english/phonics/PhonicsApp";
import { ReadingApp } from "../english/reading/ReadingApp";
import { getReadingPassagesForYear } from "../english/reading/passages";
import { A11yBar } from "../shared/A11yBar";
import { InstallShareRow } from "../shared/InstallShareRow";
import { copyShareUrl } from "../shared/shareLink";
import { usePwa } from "../shared/usePwa";
import { useVoice } from "../shared/voice";
import { YEAR_THEME, type PrimaryYear, type SchoolYear } from "../shared/yearMeta";
import { WordsApp } from "./WordsApp";
import type { YearLevel } from "./data";
import { useOfflineAudio } from "./lib/offlineAudio";

type View = "hub" | "base" | "phonics" | "phonics-p2" | "phonics-p3" | "phonics-p4" | "spag" | "reading" | "blast";

interface HubTile {
  view: Exclude<View, "hub">;
  title: string;
  sub: string;
  accent: string;
  bg: string;
  border: string;
}

function getTilesForYear(year: SchoolYear): HubTile[] {
  const theme = YEAR_THEME[year];
  if (year === 0) {
    return [
      {
        view: "phonics-p2",
        title: "Phase 2 Phonics",
        sub: "19 letters, ff/ll/ss & tricky words",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "phonics-p3",
        title: "Phase 3 Phonics",
        sub: "Digraphs, trigraphs & tricky words",
        accent: "#0D9488",
        bg: "#F0FDFA",
        border: "#99F6E4",
      },
      {
        view: "phonics-p4",
        title: "Phase 4 Phonics",
        sub: "Adjacent consonants & blends",
        accent: "#2563EB",
        bg: "#EFF6FF",
        border: "#BFDBFE",
      },
      {
        view: "phonics",
        title: "All Reception Mix",
        sub: "Phases 2–4 words, tricky & flashcards",
        accent: "#7C3AED",
        bg: "#F5F3FF",
        border: "#DDD6FE",
      },
    ];
  }
  const readingCount = getReadingPassagesForYear(year as PrimaryYear).length;
  const readingSub =
    year === 1
      ? `${readingCount} short stories & silly sentences`
      : year === 2
        ? `${readingCount} short classics & fact files`
        : year === 6
          ? `${readingCount} passages & classic extracts`
          : `${readingCount} classic & themed extracts`;
  const readingTile: HubTile = {
    view: "reading",
    title: "Quick-Fire Reading",
    sub: readingSub,
    accent: "#0D9488",
    bg: "#F0FDFA",
    border: "#99F6E4",
  };
  if (year === 1) {
    return [
      {
        view: "phonics",
        title: "Year 1 Phonics",
        sub: "Phase 5 & 2024–2025 Screening Check",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      readingTile,
      {
        view: "blast",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
    ];
  }
  if (year === 2) {
    return [
      {
        view: "phonics",
        title: "Phase 6 Phonics",
        sub: "Fluency, suffixes & word building",
        accent: "#0891B2",
        bg: "#ECFEFF",
        border: "#A5F3FC",
      },
      {
        view: "base",
        title: "Year 2 Spelling",
        sub: "50 common exception words & audio",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      readingTile,
      {
        view: "blast",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
    ];
  }
  if (year === 6) {
    return [
      {
        view: "base",
        title: "Year 6 Spelling",
        sub: "50 statutory words & audio",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "spag",
        title: "SATs SPaG",
        sub: "SATs-format mocks & drills",
        accent: "#1E293B",
        bg: "#F1F5F9",
        border: "#CBD5E1",
      },
      readingTile,
      {
        view: "blast",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
    ];
  }
  return [
    {
      view: "base",
      title: `Year ${year} Spelling`,
      sub: `50 Year ${year} statutory words & audio`,
      accent: theme.accent,
      bg: theme.bg,
      border: theme.border,
    },
    readingTile,
    {
      view: "blast",
      title: "5-Min Blast",
      sub: "Daily 10-question challenge",
      accent: "#D97706",
      bg: "#FFFBEB",
      border: "#FDE68A",
    },
  ];
}

export function YearWordsHub({ year }: { year: SchoolYear }) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [voice] = useVoice();
  const [view, setView] = useState<View>("hub");
  const [copied, setCopied] = useState(false);
  const yearLabel = YEAR_THEME[year].label;

  // Pre-cache spelling audio for Years 2–6 as soon as the parent/child opens the Year Words PWA.
  const audioYear = (year >= 2 ? year : 3) as YearLevel;
  const offlineAudio = useOfflineAudio(audioYear, year >= 2 && isOnline, voice);

  const tiles = getTilesForYear(year);
  const gridCls =
    tiles.length === 4
      ? "hub-grid hub-grid--four"
      : tiles.length === 3
        ? "hub-grid hub-grid--three"
        : "hub-grid hub-grid--two";

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (view === "blast" && year >= 1) {
    return (
      <DailyBlastApp
        fixedYear={year as BlastYear}
        embedded
        onExit={() => setView("hub")}
      />
    );
  }

  if (year === 0 && (view === "phonics" || view === "phonics-p2" || view === "phonics-p3" || view === "phonics-p4")) {
    const initialPhase =
      view === "phonics-p2" ? 2 : view === "phonics-p3" ? 3 : view === "phonics-p4" ? 4 : "all";
    return <PhonicsApp fixedYear={0} initialPhase={initialPhase} embedded onExit={() => setView("hub")} />;
  }

  if (view === "phonics" && (year === 1 || year === 2)) {
    return <PhonicsApp fixedYear={year} embedded onExit={() => setView("hub")} />;
  }

  if (view === "base" && year >= 2) {
    return <WordsApp year={year as YearLevel} embedded onExit={() => setView("hub")} />;
  }

  if (view === "spag" && year === 6) {
    return <Year6GpsApp embedded onExit={() => setView("hub")} />;
  }

  if (view === "reading" && year >= 1) {
    return <ReadingApp year={year as PrimaryYear} embedded onExit={() => setView("hub")} />;
  }

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      <section
        className="card card--rainbow card--wide start-screen"
        aria-label={`${yearLabel} Words`}
      >
        <div className="hub-nav-row hub-nav-row--split">
          {!isInstalled ? <a className="back-link" href="/english/">← All Years</a> : <span />}
          <A11yBar allowReadAloud={false} />
        </div>

        <h1 className="title">{yearLabel} Words</h1>
        <p className="subtitle">Pick an activity to start.</p>

        <div className={gridCls}>
          {tiles.map((t) => {
            const tileStyle = {
              borderColor: t.border,
              backgroundColor: t.bg,
              "--blast-hover": t.accent,
            } as CSSProperties;
            return (
              <button
                key={t.view}
                type="button"
                className="hub-card hub-card--blast-year hub-card--btn"
                style={tileStyle}
                onClick={() => setView(t.view)}
              >
                <span
                  className="hub-card-title hub-card-title--blast-year"
                  style={{ color: t.accent }}
                >
                  {t.title}
                </span>
                <span className="hub-card-sub">{t.sub}</span>
              </button>
            );
          })}
        </div>

        <div className="hub-footer-controls">
          {!isInstalled && (
            <InstallShareRow
              isInstalled={isInstalled}
              canPromptInstall={canPromptInstall}
              showIosInstallHint={showIosInstallHint}
              onInstall={() => void promptInstall()}
              onShare={() => void handleShare()}
              copied={copied}
            />
          )}

          {year >= 2 && offlineAudio.status === "ready" && (
            <span className="audio-sync-pill audio-sync-pill--ready" role="status">
              Offline audio ready ✓
            </span>
          )}
          {year >= 2 && offlineAudio.status === "caching" && (
            <span className="audio-sync-pill" role="status" aria-live="polite">
              Saving Year {year} audio {offlineAudio.cachedCount}/{offlineAudio.totalCount}…
            </span>
          )}
        </div>
      </section>
    </main>
  );
}
