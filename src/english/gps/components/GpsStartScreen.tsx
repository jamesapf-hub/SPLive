import { useEffect, useState } from "react";
import { PageHeader } from "../../../shared/PageHeader";
import { useSchoolFeatureFlags } from "../../../shared/schoolFlags";
import { StartActionBar } from "../../../shared/StartActionBar";
import { copyShareUrl } from "../../../shared/shareLink";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../../shared/yearMeta";
import {
  GPS_PRACTICE_GROUPS,
  type GpsPaperKind,
  type GpsPracticeGroup,
} from "../types";

export type GpsMode = "practice" | "timed5" | "test";

interface GpsStartScreenProps {
  mode: GpsMode;
  practiceGroup: GpsPracticeGroup;
  selectedPaper: GpsPaperKind;
  weakCount: number;
  isInstalled: boolean;
  embedded?: boolean;
  onExit?: () => void;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  onModeChange: (mode: GpsMode) => void;
  onPracticeGroupChange: (group: GpsPracticeGroup) => void;
  onPaperChange: (paper: GpsPaperKind) => void;
  onOpenTracker: () => void;
  onStart: () => void;
  onInstall: () => void;
}

const PAPERS: Array<{ id: GpsPaperKind; title: string; meta: string }> = [
  { id: "paper1_setA", title: "Paper 1 — Set A", meta: "Grammar & Punctuation • 50 Qs • 45 min" },
  { id: "paper1_mock", title: "Fresh Paper 1", meta: "Mixed 50 Qs • G1–G7 • 45 min" },
  { id: "mini_mock", title: "Quick Mini-Mock", meta: "Mixed G1–G7 • 20 Qs • 15 min" },
  { id: "paper2_setA", title: "Paper 2 — Set A", meta: "Spelling • 20 words • Audio" },
  { id: "paper2_setB", title: "Paper 2 — Set B", meta: "Spelling • 20 words • Audio" },
  { id: "paper2_fresh", title: "Fresh Paper 2", meta: "Random 20 words • Audio" },
];

export function GpsStartScreen({
  mode,
  practiceGroup,
  selectedPaper,
  weakCount,
  isInstalled,
  embedded = false,
  onExit,
  canPromptInstall,
  showIosInstallHint,
  onModeChange,
  onPracticeGroupChange,
  onPaperChange,
  onOpenTracker,
  onStart,
  onInstall,
}: GpsStartScreenProps) {
  const [copied, setCopied] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const isTest = featureFlags.satsMocks && mode === "test";
  const isTimed5 = mode === "timed5";
  const y6 = YEAR_THEME[6];

  useEffect(() => {
    if (!featureFlags.satsMocks && mode === "test") {
      onModeChange("practice");
    }
  }, [featureFlags.satsMocks, mode, onModeChange]);

  const handleShare = async () => {
    const ok = await copyShareUrl(
      isTest
        ? { mode: "test", paper: selectedPaper }
        : { mode: isTimed5 ? "timed5" : "practice", topic: practiceGroup }
    );
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      className="card card--rainbow card--start start-screen blast-start-card gps-start-card"
      aria-label="Year 6 SPaG"
    >
      <PageHeader
        left={
          embedded && onExit ? (
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Year 6
            </button>
          ) : !isInstalled ? (
            <a className="back-link" href="/english/">← All Years</a>
          ) : undefined
        }
        allowReadAloud
      />

      <div className="blast-start-body blast-start-body--wide">
        <div className="blast-hero">
          <h1 className="title">Year 6 SPaG</h1>
          <p className="subtitle">
            {isTest
              ? "SATs-format Paper 1 & Paper 2 audio mocks — original content so schools can keep past papers for assessments."
              : isTimed5
                ? "10 questions against a 5-minute countdown — score at the end."
                : "Grammar, punctuation & vocabulary — instant feedback."}
          </p>
        </div>

        <div className="blast-controls-col blast-controls-col--wide">
          <div
            className={`mode-toggle${featureFlags.satsMocks ? " mode-toggle--three" : ""}`}
            role="tablist"
            aria-label="Choose mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "practice"}
              className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
              style={mode === "practice" ? { background: y6.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onModeChange("practice")}
            >
              Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isTimed5}
              className={`mode-btn${isTimed5 ? " mode-btn--active" : ""}`}
              style={isTimed5 ? { background: y6.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onModeChange("timed5")}
            >
              5-Min Test
            </button>
            {featureFlags.satsMocks && (
              <button
                type="button"
                role="tab"
                aria-selected={isTest}
                className={`mode-btn${isTest ? " mode-btn--active" : ""}`}
                style={isTest ? { background: y6.accent, color: "#FFFFFF" } : undefined}
                onClick={() => onModeChange("test")}
              >
                Mock Test
              </button>
            )}
          </div>

          <div className="tab-panel-slot tab-panel-slot--lg">
            {!isTest ? (
              <div className={`topic-grid topic-grid--${GPS_PRACTICE_GROUPS.length}`} aria-label="Choose topic">
                {GPS_PRACTICE_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`chip${practiceGroup === g.id ? " chip--active" : ""}`}
                    style={
                      practiceGroup === g.id
                        ? { backgroundColor: y6.accent, borderColor: y6.accent, color: "#FFFFFF" }
                        : undefined
                    }
                    onClick={() => onPracticeGroupChange(g.id)}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="gps-paper-grid" role="radiogroup" aria-label="Choose SATs GPS paper">
                {PAPERS.map((p) => {
                  const active = selectedPaper === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`y6-paper-btn${active ? " y6-paper-btn--active" : ""}`}
                      onClick={() => onPaperChange(p.id)}
                    >
                      <span className="y6-paper-title">{p.title}</span>
                      <span className="y6-paper-meta">{p.meta}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ background: y6.accent, boxShadow: TONAL_BTN_SHADOW }}
            onClick={onStart}
          >
            {isTest
              ? "Start Mock Test"
              : isTimed5
                ? "Start 5-Min Test (10 Qs)"
                : "Start Practice (10 Qs)"}
          </button>

          <StartActionBar
            onShare={() => void handleShare()}
            copied={copied}
            tvHref="/tv/?join=1&app=year-6-gps"
            extraButton={{
              label: `Tracker${weakCount > 0 ? ` (${weakCount})` : ""}`,
              onClick: onOpenTracker,
            }}
            canPromptInstall={!embedded && !isInstalled && canPromptInstall}
            showIosInstallHint={!embedded && !isInstalled && showIosInstallHint}
            onInstall={onInstall}
          />
        </div>
      </div>

      <p className="hub-footer-note" style={{ marginBottom: 6, paddingBottom: 4 }}>
        Original SATs-style practice papers matching KS2 domains, marks &amp; timers — safe alongside school past-paper assessments.
      </p>
    </section>
  );
}
