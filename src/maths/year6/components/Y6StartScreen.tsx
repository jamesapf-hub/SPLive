import { useState } from "react";
import { PageHeader } from "../../../shared/PageHeader";
import { InstallShareRow } from "../../../shared/InstallShareRow";
import { copyShareUrl } from "../../../shared/shareLink";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../../shared/yearMeta";
import {
  ARITHMETIC_DOMAINS,
  REASONING_DOMAINS,
  Y6_DOMAIN_META,
  type Y6Domain,
  type Y6PaperKind,
} from "../types";

export type Y6Mode = "practice" | "test";
export type Y6PracticeGroup = "arithmetic" | "reasoning";

interface Y6StartScreenProps {
  mode: Y6Mode;
  practiceGroup: Y6PracticeGroup;
  selectedDomain: Y6Domain | "mixed";
  selectedPaper: Y6PaperKind;
  weakCount: number;
  isInstalled: boolean;
  embedded?: boolean;
  onExit?: () => void;
  lockedMode?: Y6Mode;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  onModeChange: (mode: Y6Mode) => void;
  onPracticeGroupChange: (group: Y6PracticeGroup) => void;
  onDomainChange: (domain: Y6Domain | "mixed") => void;
  onPaperChange: (paper: Y6PaperKind) => void;
  onOpenTracker: () => void;
  onStart: () => void;
  onInstall: () => void;
}

const PAPERS: Array<{ id: Y6PaperKind; title: string; meta: string }> = [
  { id: "paper1_setA", title: "Paper 1 — Set A", meta: "Arithmetic • 36 Qs • 40m • 30 min" },
  { id: "paper1_setB", title: "Paper 1 — Set B", meta: "Arithmetic • 36 Qs • 40m • 30 min" },
  { id: "paper1_mock", title: "Fresh Paper 1", meta: "New numbers • 36 Qs • 40m • 30 min" },
  { id: "paper2_setA", title: "Paper 2 — Set A", meta: "Reasoning • 24 Qs • 35m • 40 min" },
  { id: "paper3_setA", title: "Paper 3 — Set A", meta: "Reasoning • 24 Qs • 35m • 40 min" },
  { id: "reasoning_mock", title: "Fresh Reasoning", meta: "New questions • 25 Qs • 35m • 40 min" },
];

export function Y6StartScreen({
  mode,
  practiceGroup,
  selectedDomain,
  selectedPaper,
  weakCount,
  isInstalled,
  embedded = false,
  onExit,
  lockedMode,
  canPromptInstall,
  showIosInstallHint,
  onModeChange,
  onPracticeGroupChange,
  onDomainChange,
  onPaperChange,
  onOpenTracker,
  onStart,
  onInstall,
}: Y6StartScreenProps) {
  const [copied, setCopied] = useState(false);
  const isTest = mode === "test";
  const y6 = YEAR_THEME[6];
  const domainList = practiceGroup === "arithmetic" ? ARITHMETIC_DOMAINS : REASONING_DOMAINS;

  const handleShare = async () => {
    const ok = await copyShareUrl(
      isTest
        ? { mode: "test", paper: selectedPaper }
        : { mode: "practice", group: practiceGroup, topic: selectedDomain }
    );
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      className="card card--rainbow card--start start-screen blast-start-card y6-start-card"
      aria-label="Year 6 Numbers"
    >
      <PageHeader
        left={
          embedded && onExit ? (
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Year 6
            </button>
          ) : !isInstalled ? (
            <a className="back-link" href="/maths/">← All Years</a>
          ) : undefined
        }
        allowReadAloud
      />

      <div className="blast-start-body blast-start-body--wide">
        <div className="blast-hero">
          <h1 className="title">
            {lockedMode === "test"
              ? "Year 6 SATs Papers"
              : lockedMode === "practice"
                ? "Year 6 Base Learning"
                : "Year 6 Numbers"}
          </h1>
          <p className="subtitle">
            {isTest
              ? "SATs-format practice papers & fresh mocks — original data so schools can keep past papers for assessments."
              : "Focused arithmetic and reasoning topic drills."}
          </p>
        </div>

        <div className="blast-controls-col blast-controls-col--wide">
          {!lockedMode && (
            <div className="mode-toggle" role="tablist" aria-label="Choose mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isTest}
                className={`mode-btn${!isTest ? " mode-btn--active" : ""}`}
                style={!isTest ? { background: y6.accent, color: "#FFFFFF" } : undefined}
                onClick={() => onModeChange("practice")}
              >
                Practice
              </button>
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
            </div>
          )}

          <div className="tab-panel-slot tab-panel-slot--lg">
            {!isTest ? (
              <>
                <div className="topic-grid topic-grid--2">
                  <button
                    type="button"
                    className={`chip${practiceGroup === "arithmetic" ? " chip--active" : ""}`}
                    style={
                      practiceGroup === "arithmetic"
                        ? { backgroundColor: y6.accent, borderColor: y6.accent, color: "#FFFFFF" }
                        : undefined
                    }
                    onClick={() => {
                      onPracticeGroupChange("arithmetic");
                      onDomainChange("mixed");
                    }}
                  >
                    Arithmetic
                  </button>
                  <button
                    type="button"
                    className={`chip${practiceGroup === "reasoning" ? " chip--active" : ""}`}
                    style={
                      practiceGroup === "reasoning"
                        ? { backgroundColor: y6.accent, borderColor: y6.accent, color: "#FFFFFF" }
                        : undefined
                    }
                    onClick={() => {
                      onPracticeGroupChange("reasoning");
                      onDomainChange("mixed");
                    }}
                  >
                    Reasoning
                  </button>
                </div>

                <div
                  className={`topic-grid ${
                    practiceGroup === "reasoning" ? "topic-grid--1-plus-4" : "topic-grid--7"
                  }`}
                  aria-label="Choose topic"
                >
                  <button
                    type="button"
                    className={`chip${selectedDomain === "mixed" ? " chip--active" : ""}`}
                    style={
                      selectedDomain === "mixed"
                        ? { backgroundColor: y6.accent, borderColor: y6.accent, color: "#FFFFFF" }
                        : undefined
                    }
                    onClick={() => onDomainChange("mixed")}
                  >
                    Mixed (10 Qs)
                  </button>
                  {domainList.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`chip${selectedDomain === d ? " chip--active" : ""}`}
                      style={
                        selectedDomain === d
                          ? { backgroundColor: y6.accent, borderColor: y6.accent, color: "#FFFFFF" }
                          : undefined
                      }
                      onClick={() => onDomainChange(d)}
                    >
                      {Y6_DOMAIN_META[d].shortLabel}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="y6-paper-grid" role="radiogroup" aria-label="Choose SATs paper">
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
            {isTest ? "Start Mock Test" : "Start Practice"}
          </button>

          <div className="sub-actions-row">
            <button type="button" className="sub-chip" onClick={onOpenTracker}>
              Topic Tracker{weakCount > 0 ? ` (${weakCount} weak)` : ""}
            </button>
            <a className="sub-chip tv-hub-link" href="/tv/?join=1&app=year-6-maths">
              📺 TV
            </a>
          </div>

          {!embedded && (
            <InstallShareRow
              isInstalled={isInstalled}
              canPromptInstall={canPromptInstall}
              showIosInstallHint={showIosInstallHint}
              onInstall={onInstall}
              onShare={() => void handleShare()}
              copied={copied}
            />
          )}
        </div>
      </div>

      <p className="hub-footer-note">
        Original SATs-style practice papers matching KS2 question counts, marks &amp; timers — safe alongside school past-paper assessments.
      </p>
    </section>
  );
}
