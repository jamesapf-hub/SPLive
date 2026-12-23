import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { A11yBar } from "../shared/A11yBar";
import { resolveSkillPracticeHref } from "../shared/curriculumSkills";
import { registerRootServiceWorker } from "../shared/registerSw";
import { isSchoolPortalHost } from "../shared/schoolSession";
import "../shared/styles.css";

interface WeeklyFocusBanner {
  skillId: string;
  label: string;
  done: boolean;
}

interface SmartPracticeSummary {
  dueReviewCount: number;
  weakSkillCount: number;
  freshnessCount: number;
  hasWeeklyFocus: boolean;
  weeklyFocusLabel: string | null;
}

function HomePage() {
  const isSchool = isSchoolPortalHost();
  const [weeklyFocus, setWeeklyFocus] = useState<WeeklyFocusBanner | null>(null);
  const [smartSummary, setSmartSummary] = useState<SmartPracticeSummary | null>(null);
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
    fetch("/api/school/pupil/smart-session?summaryOnly=1", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { summary?: SmartPracticeSummary } | null) => {
        if (active && data?.summary) setSmartSummary(data.summary);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isSchool]);

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide start-screen" aria-label="Primary Practice">
        <div className="hub-nav-row hub-nav-row--end">
          <A11yBar allowReadAloud={false} />
        </div>
        {isSchool && (logoUrl || schoolName) && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              marginBottom: 4,
            }}
          >
            {logoUrl && (
              <img
                src={logoUrl}
                alt={schoolName ? `${schoolName} logo` : "School logo"}
                style={{ maxHeight: 40, maxWidth: 140, objectFit: "contain" }}
              />
            )}
            {schoolName && (
              <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "#334155" }}>
                {schoolName}
              </span>
            )}
          </div>
        )}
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

        {isSchool && (
          <a
            href="/blast/?mode=smart"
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
              background: "#F5F3FF",
              border: "2px solid #C4B5FD",
              color: "#4C1D95",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "0.95rem",
            }}
          >
            <span>
              🧠 My Smart Practice
              <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 700, opacity: 0.85 }}>
                {smartSummary && (smartSummary.dueReviewCount > 0 || smartSummary.weakSkillCount > 0)
                  ? `${smartSummary.dueReviewCount} quick review${smartSummary.dueReviewCount === 1 ? "" : "s"} & ${smartSummary.weakSkillCount} next step${smartSummary.weakSkillCount === 1 ? "" : "s"} ready · Coins + Free Water!`
                  : "Balanced 70/30 mix tailored to your progress · earns Coins + Free Water!"}
              </span>
            </span>
            <span style={{ whiteSpace: "nowrap" }}>Start →</span>
          </a>
        )}

        <div className="hub-grid hub-grid--three">
          <a className="hub-card hub-card--amber" href="/blast/">
            <span className="hub-icon-box hub-icon-box--amber" aria-hidden="true">⚡</span>
            <span className="hub-card-title">5-Min Blast</span>
          </a>

          <a className="hub-card hub-card--blue" href="/maths/">
            <span className="hub-icon-box hub-icon-box--blue" aria-hidden="true">×</span>
            <span className="hub-card-title">Numbers</span>
          </a>

          <a className="hub-card hub-card--mint" href="/english/">
            <span className="hub-icon-box hub-icon-box--mint" aria-hidden="true">A</span>
            <span className="hub-card-title">Words</span>
          </a>
        </div>

        <div className="sub-actions-row">
          {isSchool && (
            <a className="sub-chip" href="/farm/">
              🌱 My Farm
            </a>
          )}
          <a className="sub-chip tv-hub-link" href="/tv/">
            📺 TV Mode
          </a>
          <a className="sub-chip" href="/explore/">
            🌍 Explore
          </a>
          <a className="sub-chip" href="/eleven-plus/">
            🧩 11+ Prep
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
