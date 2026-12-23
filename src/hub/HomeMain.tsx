import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { IconTileGrid } from "../shared/IconTileGrid";
import { PageHeader } from "../shared/PageHeader";
import { TvIcon } from "../shared/StartActionBar";
import { resolveSkillPracticeHref } from "../shared/curriculumSkills";
import { registerRootServiceWorker } from "../shared/registerSw";
import { isSchoolPortalHost } from "../shared/schoolSession";
import "../shared/styles.css";

interface WeeklyFocusBanner {
  skillId: string;
  label: string;
  done: boolean;
}

function HomePage() {
  const isSchool = isSchoolPortalHost();
  const [weeklyFocus, setWeeklyFocus] = useState<WeeklyFocusBanner | null>(null);
  const [schoolName, setSchoolName] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isSchool) return undefined;
    let active = true;
    fetch("/api/school/pupil/me", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            weeklyFocus?: WeeklyFocusBanner | null;
            schoolName?: string;
            hasLogo?: boolean;
            logoUpdatedAt?: number | null;
          } | null
        ) => {
          if (!active || !data) return;
          if (data.weeklyFocus) setWeeklyFocus(data.weeklyFocus);
          if (typeof data.schoolName === "string") setSchoolName(data.schoolName);
          if (data.hasLogo) setLogoUrl(`/api/school/logo?v=${data.logoUpdatedAt ?? 0}`);
        }
      )
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isSchool]);

  const hasBrand = isSchool && Boolean(logoUrl || schoolName);

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide start-screen" aria-label="Primary Practice">
        <PageHeader
          left={
            hasBrand ? (
              <div className="hub-school-brand">
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt={schoolName ? `${schoolName} logo` : "School logo"}
                    className="hub-school-logo"
                  />
                )}
                {schoolName && <span className="hub-school-name">{schoolName}</span>}
              </div>
            ) : undefined
          }
        />
        <h1 className="title">Primary Practice</h1>
        <p className="subtitle">Pick a 5-minute blast, numbers, or words to start.</p>

        {isSchool && weeklyFocus && (
          <a
            href={resolveSkillPracticeHref(weeklyFocus.skillId)}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              width: "100%",
              maxWidth: 640,
              margin: "0 auto 14px",
              padding: "12px 16px",
              borderRadius: 16,
              background: weeklyFocus.done ? "#ECFDF5" : "#EFF6FF",
              border: `2px solid ${weeklyFocus.done ? "#6EE7B7" : "#93C5FD"}`,
              color: weeklyFocus.done ? "#065F46" : "#1E3A8A",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "0.95rem",
            }}
          >
            <span>
              🎯 This Week&apos;s Focus: {weeklyFocus.label}
              <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, opacity: 0.85 }}>
                {weeklyFocus.done
                  ? "Done! Practise again for more Coins + Free Water."
                  : "Complete a round to earn Coins + Free Water!"}
              </span>
            </span>
            <span style={{ whiteSpace: "nowrap" }}>
              {weeklyFocus.done ? "✓ Done" : "Go →"}
            </span>
          </a>
        )}

        <IconTileGrid
          ariaLabel="Choose learning area"
          items={[
            {
              id: "blast",
              href: "/blast/",
              icon: "bolt",
              title: "5-Min Blast",
              accent: "#D97706",
              bg: "#FFFBEB",
              border: "#FDE68A",
            },
            {
              id: "maths",
              href: "/maths/",
              icon: "multiply",
              title: "Numbers",
              accent: "#2563EB",
              bg: "#EFF6FF",
              border: "#BFDBFE",
            },
            {
              id: "english",
              href: "/english/",
              icon: "letters",
              title: "Words",
              accent: "#059669",
              bg: "#ECFDF5",
              border: "#A7F3D0",
            },
            {
              id: "explore",
              href: "/explore/",
              icon: "bulb",
              title: "Other Topics",
              accent: "#7C3AED",
              bg: "#F5F3FF",
              border: "#DDD6FE",
            },
          ]}
        />

        <div className="sub-actions-row">
          {isSchool && (
            <a className="sub-chip" href="/farm/">
              🌱 My Farm
            </a>
          )}
          <a className="sub-chip tv-hub-link" href="/tv/">
            <TvIcon /> TV Mode
          </a>
        </div>
      </section>
    </main>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <HomePage />
    </StrictMode>
  );
}

registerRootServiceWorker();
