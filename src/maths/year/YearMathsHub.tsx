import { useState } from "react";
import { DailyBlastApp } from "../../daily/DailyBlastApp";
import type { BlastYear } from "../../daily/blastBuilder";
import { ElevenPlusApp } from "../../elevenplus/ElevenPlusApp";
import { ExploreApp } from "../../explore/ExploreApp";
import type { YearCurriculumConfig } from "../../explore/curriculumConfig";
import { IconTileGrid } from "../../shared/IconTileGrid";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { PageHeader } from "../../shared/PageHeader";
import { useSchoolYearCurriculum } from "../../shared/schoolCurriculum";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { YEAR_THEME, type SchoolYear } from "../../shared/yearMeta";
import { Ks1SatsApp } from "../../sats/ks1/Ks1SatsApp";
import { TimesTablesApp } from "../TimesTablesApp";
import { Year6App } from "../year6/Year6App";
import { YearBaseMathsApp } from "./YearBaseMathsApp";
import type { YearMathsLevel } from "./yearMathsGenerator";

type View = "hub" | "base" | "mtc" | "sats" | "blast" | "explore" | "elevenplus";

interface HubTile {
  view: Exclude<View, "hub">;
  icon: string;
  title: string;
  sub: string;
  accent: string;
  bg: string;
  border: string;
}

function getTilesForYear(year: SchoolYear, curriculum: YearCurriculumConfig): HubTile[] {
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

  if (year === 4) {
    return [
      {
        view: "base",
        icon: "➕",
        title: "Base Learning",
        sub: "Bonds, ÷, clocks, coins & shapes",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "mtc",
        icon: "×",
        title: "Times Tables",
        sub: "1–12× MTC, practice & heat map",
        accent: "#0D9488",
        bg: "#F0FDFA",
        border: "#99F6E4",
      },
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
  if (year === 6) {
    return [
      {
        view: "base",
        icon: "➕",
        title: "Base Learning",
        sub: "Arithmetic & reasoning drills",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      {
        view: "sats",
        icon: "📝",
        title: "SATs Papers",
        sub: "Papers 1–3 SATs-format mocks",
        accent: "#1E293B",
        bg: "#F1F5F9",
        border: "#CBD5E1",
      },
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
        view: "base",
        icon: "➕",
        title: "Base Learning",
        sub: "Bar models, 2×/5×/10×, coins & charts",
        accent: theme.accent,
        bg: theme.bg,
        border: theme.border,
      },
      ...(curriculum.ks1MocksEnabled
        ? [
            {
              view: "sats" as const,
              icon: "📝",
              title: "KS1 Mocks",
              sub: "Original Y2 SATs-format mocks",
              accent: "#1E293B",
              bg: "#F1F5F9",
              border: "#CBD5E1",
            },
          ]
        : []),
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
  const baseSub: Record<number, string> = {
    0: "Bonds to 5 & 10, doubles & 2D shapes",
    1: "Bonds, doubles, clocks, coins & shapes",
    2: "Bonds, 2×/5×/10×, coins & fractions",
    3: "Tables, ÷, money, fractions & shapes",
    5: "Arithmetic, fractions & decimals",
  };
  return [
    {
      view: "base",
      icon: "➕",
      title: "Base Learning",
      sub: baseSub[year] ?? "Quick-fire maths practice",
      accent: theme.accent,
      bg: theme.bg,
      border: theme.border,
    },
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

export function YearMathsHub({ year }: { year: SchoolYear }) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const yearCurriculum = useSchoolYearCurriculum(year);
  const [view, setView] = useState<View>("hub");
  const [copied, setCopied] = useState(false);
  const yearLabel = YEAR_THEME[year].label;

  const tiles = getTilesForYear(year, yearCurriculum);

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

  if (view === "mtc" && year === 4) {
    return <TimesTablesApp embedded onExit={() => setView("hub")} />;
  }

  if (view === "sats" && year === 2) {
    return <Ks1SatsApp onExit={() => setView("hub")} />;
  }

  if (view === "base" && year !== 6) {
    return (
      <YearBaseMathsApp
        year={year as YearMathsLevel}
        onExit={() => setView("hub")}
      />
    );
  }

  if (year === 6 && (view === "base" || view === "sats")) {
    return (
      <Year6App
        embedded
        lockedMode={view === "base" ? "practice" : "test"}
        onExit={() => setView("hub")}
      />
    );
  }

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      <section
        className="card card--rainbow card--wide start-screen"
        aria-label={`${yearLabel} Numbers`}
      >
        <PageHeader
          left={!isInstalled ? <a className="back-link" href="/maths/">← All Years</a> : undefined}
        />

        <h1 className="title">{yearLabel} Numbers</h1>
        <p className="subtitle">Pick an activity to start.</p>

        <IconTileGrid
          ariaLabel={`Choose ${yearLabel} maths activity`}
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

        {!isInstalled && (
          <div className="hub-footer-controls">
            <InstallShareRow
              isInstalled={isInstalled}
              canPromptInstall={canPromptInstall}
              showIosInstallHint={showIosInstallHint}
              onInstall={() => void promptInstall()}
              onShare={() => void handleShare()}
              copied={copied}
            />
          </div>
        )}
      </section>
    </main>
  );
}
