import { useEffect, useState } from "react";
import { DailyBlastApp } from "../daily/DailyBlastApp";
import type { BlastYear } from "../daily/blastBuilder";
import { ElevenPlusApp } from "../elevenplus/ElevenPlusApp";
import { Year6GpsApp } from "../english/gps/Year6GpsApp";
import { YearSpagApp } from "../english/spag/YearSpagApp";
import { PhonicsApp } from "../english/phonics/PhonicsApp";
import { ReadingApp } from "../english/reading/ReadingApp";
import { getReadingPassagesForYear } from "../english/reading/passages";
import { ExploreApp } from "../explore/ExploreApp";
import type { YearCurriculumConfig } from "../explore/curriculumConfig";
import { IconTileGrid } from "../shared/IconTileGrid";
import { InstallShareRow } from "../shared/InstallShareRow";
import { PageHeader } from "../shared/PageHeader";
import { useSchoolYearCurriculum } from "../shared/schoolCurriculum";
import { copyShareUrl } from "../shared/shareLink";
import { usePwa } from "../shared/usePwa";
import { useVoice } from "../shared/voice";
import { YEAR_THEME, type SchoolYear } from "../shared/yearMeta";
import { FridaySpellingsApp } from "./FridaySpellingsApp";
import { WordsApp } from "./WordsApp";
import type { YearLevel } from "./data";
import {
  decodeFridayListHash,
  loadFridayList,
  type FridaySpellingList,
} from "./lib/fridaySpellings";
import { useOfflineAudio } from "./lib/offlineAudio";

type View = "hub" | "base" | "phonics" | "spag" | "reading" | "friday" | "blast" | "explore" | "elevenplus";

interface HubTile {
  view: Exclude<View, "hub">;
  icon: string;
  title: string;
  sub: string;
  accent: string;
  bg: string;
  border: string;
}

function getTilesForYear(
  year: SchoolYear,
  savedFriday: FridaySpellingList | null,
  curriculum: YearCurriculumConfig
): HubTile[] {
  const theme = YEAR_THEME[year];
  const extras: HubTile[] = [];
  if (curriculum.exploreEnabled && curriculum.exploreTopics.length > 0) {
    extras.push({
      view: "explore",
      icon: "🌍",
      title: "Explore",
      sub: year <= 2 ? "KS1 Science, Geography & History" : "Science, Geography, History & Languages",
      accent: "#0284C7",
      bg: "#F0F9FF",
      border: "#BAE6FD",
    });
  }
  if (curriculum.elevenPlusEnabled) {
    extras.push({
      view: "elevenplus",
      icon: "🧩",
      title: "11+ Prep",
      sub: "Non-verbal, spatial & verbal reasoning",
      accent: "#4F46E5",
      bg: "#EEF2FF",
      border: "#C7D2FE",
    });
  }
  const readingCount = getReadingPassagesForYear(year).length;
  const readingSub =
    year === 0
      ? `${readingCount} decodable captions & silly sentences`
      : year === 1
        ? `${readingCount} short stories & silly sentences`
        : year === 2
          ? `${readingCount} short classics & fact files`
          : year === 6
            ? `${readingCount} passages & classic extracts`
            : `${readingCount} classic & themed extracts`;
  const readingTile: HubTile = {
    view: "reading",
    icon: "📖",
    title: "Quick-Fire Reading",
    sub: readingSub,
    accent: "#0D9488",
    bg: "#F0FDFA",
    border: "#99F6E4",
  };
  const spellingSub = (fallback: string) =>
    savedFriday
      ? `50 words + ${savedFriday.items.length} Friday spellings`
      : fallback;
  if (year === 0) {
    return [
      {
        view: "phonics",
        icon: "🔤",
        title: "Reception Phonics",
        sub: "Phases 2–4 words, tricky & flashcards",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      readingTile,
      {
        view: "blast",
        icon: "⚡",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
      ...extras,
    ];
  }
  if (year === 1) {
    return [
      {
        view: "phonics",
        icon: "🔤",
        title: "Year 1 Phonics",
        sub: "Phase 5 & Screening Check mocks",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "spag",
        icon: "✏️",
        title: "Common Words",
        sub: "44 Year 1 exception words",
        accent: "#7C3AED",
        bg: "#F5F3FF",
        border: "#DDD6FE",
      },
      readingTile,
      {
        view: "blast",
        icon: "⚡",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
      ...extras,
    ];
  }
  if (year === 2) {
    return [
      {
        view: "phonics",
        icon: "🔤",
        title: "Phase 6 Phonics",
        sub: "Fluency, suffixes & word building",
        accent: "#0891B2",
        bg: "#ECFEFF",
        border: "#A5F3FC",
      },
      {
        view: "base",
        icon: "A",
        title: "Year 2 Spelling",
        sub: spellingSub("50 common exception words & Friday list"),
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "spag",
        icon: "✏️",
        title: "SPaG & Grammar",
        sub: "Word classes, tenses & homophones",
        accent: "#7C3AED",
        bg: "#F5F3FF",
        border: "#DDD6FE",
      },
      readingTile,
      ...extras,
    ];
  }
  if (year === 6) {
    return [
      {
        view: "base",
        icon: "A",
        title: "Year 6 Spelling",
        sub: spellingSub("50 statutory words & Friday list"),
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "spag",
        icon: "✏️",
        title: "SATs SPaG",
        sub: "SATs-format mocks & drills",
        accent: "#1E293B",
        bg: "#F1F5F9",
        border: "#CBD5E1",
      },
      readingTile,
      {
        view: "blast",
        icon: "⚡",
        title: "5-Min Blast",
        sub: "Daily 10-question challenge",
        accent: "#D97706",
        bg: "#FFFBEB",
        border: "#FDE68A",
      },
      ...extras,
    ];
  }
  return [
    {
      view: "base",
      icon: "A",
      title: `Year ${year} Spelling`,
      sub: spellingSub(`50 Year ${year} words & Friday list`),
      accent: theme.accent,
      bg: theme.bg,
      border: theme.border,
    },
    {
      view: "spag",
      icon: "✏️",
      title: "SPaG & Grammar",
      sub: "Punctuation, clauses & homophones",
      accent: "#7C3AED",
      bg: "#F5F3FF",
      border: "#DDD6FE",
    },
    readingTile,
    {
      view: "blast",
      icon: "⚡",
      title: "5-Min Blast",
      sub: "Daily 10-question challenge",
      accent: "#D97706",
      bg: "#FFFBEB",
      border: "#FDE68A",
    },
    ...extras,
  ];
}

export function YearWordsHub({ year }: { year: SchoolYear }) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const yearCurriculum = useSchoolYearCurriculum(year);
  const [voice] = useVoice();
  const [sharedFriday] = useState<FridaySpellingList | null>(() =>
    typeof window !== "undefined" ? decodeFridayListHash(window.location.hash) : null
  );
  const [view, setView] = useState<View>(() =>
    sharedFriday ? (year >= 2 ? "base" : "friday") : "hub"
  );
  const [savedFriday, setSavedFriday] = useState<FridaySpellingList | null>(() =>
    loadFridayList(year)
  );
  const [copied, setCopied] = useState(false);
  const yearLabel = YEAR_THEME[year].label;

  useEffect(() => {
    if (sharedFriday && typeof window !== "undefined" && window.location.hash.startsWith("#friday=")) {
      window.history.replaceState({}, "", window.location.pathname + window.location.search);
    }
  }, [sharedFriday]);

  useEffect(() => {
    if (view === "hub") {
      setSavedFriday(loadFridayList(year));
    }
  }, [view, year]);

  // Pre-cache spelling audio for Years 2–6 as soon as the parent/child opens the Year Words PWA.
  const audioYear = (year >= 2 ? year : 3) as YearLevel;
  const offlineAudio = useOfflineAudio(audioYear, year >= 2 && isOnline, voice);

  const tiles = getTilesForYear(year, savedFriday, yearCurriculum);

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  if (view === "blast") {
    return (
      <DailyBlastApp
        fixedYear={year as BlastYear}
        embedded
        onExit={() => setView("hub")}
      />
    );
  }

  if (view === "explore") {
    return (
      <ExploreApp
        initialStage={year <= 2 ? "ks1" : "ks2"}
        backLabel={`← ${yearLabel}`}
        yearCurriculum={yearCurriculum}
        onExit={() => setView("hub")}
      />
    );
  }

  if (view === "elevenplus") {
    return (
      <ElevenPlusApp
        backLabel={`← ${yearLabel}`}
        onExit={() => setView("hub")}
      />
    );
  }

  if (view === "phonics" && (year === 0 || year === 1 || year === 2)) {
    return <PhonicsApp fixedYear={year} embedded onExit={() => setView("hub")} />;
  }

  if (view === "base" && year >= 2) {
    return (
      <WordsApp
        year={year as YearLevel}
        embedded
        initialFridayList={sharedFriday}
        onExit={() => setView("hub")}
      />
    );
  }

  if (view === "spag" && year === 6) {
    return <Year6GpsApp embedded onExit={() => setView("hub")} />;
  }

  if (view === "spag" && year === 1) {
    return <YearSpagApp year={1} cewOnly onExit={() => setView("hub")} />;
  }

  if (view === "spag" && (year === 2 || year === 3 || year === 4 || year === 5)) {
    return <YearSpagApp year={year} onExit={() => setView("hub")} />;
  }

  if (view === "reading") {
    return <ReadingApp year={year} embedded onExit={() => setView("hub")} />;
  }

  if (view === "friday") {
    return (
      <FridaySpellingsApp
        year={year}
        initialSharedList={sharedFriday}
        onExit={() => setView("hub")}
      />
    );
  }

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      <section
        className="card card--rainbow card--wide start-screen"
        aria-label={`${yearLabel} Words`}
      >
        <PageHeader
          left={!isInstalled ? <a className="back-link" href="/english/">← All Years</a> : undefined}
        />

        <h1 className="title">{yearLabel} Words</h1>
        <p className="subtitle">Pick an activity to start.</p>

        <IconTileGrid
          ariaLabel={`Choose ${yearLabel} words activity`}
          items={tiles.map((t) => ({
            id: t.view,
            icon: t.icon,
            title: t.title,
            sub: t.sub,
            accent: t.accent,
            bg: t.bg,
            border: t.border,
            onClick: () => setView(t.view),
          }))}
        />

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
