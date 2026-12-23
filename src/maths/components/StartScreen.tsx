import { useState } from "react";
import { PageHeader } from "../../shared/PageHeader";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { copyShareUrl } from "../../shared/shareLink";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import { MTC_QUESTION_COUNT, MTC_TIME_LIMIT_MS, MTC_WARMUP_COUNT, type MtcMode } from "../lib/mtc";

interface StartScreenProps {
  mode: MtcMode;
  hideKeypad: boolean;
  selectedTables: number[];
  untimed: boolean;
  trickyCount: number;
  isInstalled: boolean;
  embedded?: boolean;
  onExit?: () => void;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  onModeChange: (mode: MtcMode) => void;
  onToggleHideKeypad: (hide: boolean) => void;
  onToggleUntimed: (untimed: boolean) => void;
  onOpenPicker: () => void;
  onOpenHeatmap: () => void;
  onResetPracticeSetup: () => void;
  onStart: () => void;
  onStartWithWarmup: () => void;
  onInstall: () => void;
}

export function StartScreen({
  mode,
  hideKeypad,
  selectedTables,
  untimed,
  trickyCount,
  isInstalled,
  embedded = false,
  onExit,
  canPromptInstall,
  showIosInstallHint,
  onModeChange,
  onToggleHideKeypad,
  onToggleUntimed,
  onOpenPicker,
  onOpenHeatmap,
  onResetPracticeSetup,
  onStart,
  onStartWithWarmup,
  onInstall,
}: StartScreenProps) {
  const [copied, setCopied] = useState(false);
  const seconds = MTC_TIME_LIMIT_MS / 1000;
  const isTest = mode === "test";
  const y4 = YEAR_THEME[4];
  const hasCustomTables = selectedTables.length > 0 && selectedTables.length < 12;
  const isCustomized = hasCustomTables || untimed;
  const summaryText = isTest
    ? `${MTC_WARMUP_COUNT} warm-up + ${MTC_QUESTION_COUNT} real • ${seconds}s each • 2×–12×`
    : `${
        selectedTables.length === 1
          ? `${selectedTables[0]}× table (12 Qs)`
          : hasCustomTables
            ? `${selectedTables.join(", ")}× tables`
            : `${MTC_QUESTION_COUNT} questions (1×–12×)`
      } • ${untimed ? "Untimed" : `${seconds}s each`}`;

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section
      className="card card--rainbow card--start start-screen blast-start-card"
      aria-label="Times Tables Check"
    >
      <PageHeader
        left={
          embedded && onExit ? (
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Year 4
            </button>
          ) : !isInstalled ? (
            <a className="back-link" href="/maths/">← All Years</a>
          ) : undefined
        }
      />

      <div className="blast-start-body">
        <div className="blast-hero">
          <h1 className="title">Times Tables Check</h1>
          <p className="subtitle">{summaryText}</p>
        </div>

        <div className="blast-controls-col">
          <div className="mode-toggle" role="tablist" aria-label="Choose mode">
            <button
              type="button"
              role="tab"
              aria-selected={!isTest}
              className={`mode-btn${!isTest ? " mode-btn--active" : ""}`}
              style={!isTest ? { background: y4.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onModeChange("practice")}
            >
              Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isTest}
              className={`mode-btn${isTest ? " mode-btn--active" : ""}`}
              style={isTest ? { background: y4.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onModeChange("test")}
            >
              Official Test
            </button>
          </div>

          {isTest ? (
            <label className="checkbox-row" style={{ justifyContent: "center" }}>
              <input
                type="checkbox"
                checked={hideKeypad}
                onChange={(e) => onToggleHideKeypad(e.target.checked)}
              />
              <span>Hide on-screen keypad (keyboard only)</span>
            </label>
          ) : (
            <label className="checkbox-row" style={{ justifyContent: "center" }}>
              <input
                type="checkbox"
                checked={untimed}
                onChange={(e) => onToggleUntimed(e.target.checked)}
              />
              <span>Calm Mode (no timer — take your time)</span>
            </label>
          )}

          <div className="tab-panel-slot--cta">
            {isTest ? (
              <button
                type="button"
                className="btn-primary"
                style={{ background: y4.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={onStart}
              >
                Start Warm-Up
              </button>
            ) : (
              <div className="start-cta-col">
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: y4.accent, boxShadow: TONAL_BTN_SHADOW }}
                  onClick={onStart}
                >
                  Start
                </button>
                <button type="button" className="btn-secondary btn-secondary--full" onClick={onStartWithWarmup}>
                  1 Warm-Up + Start
                </button>
              </div>
            )}
          </div>

          <div className="sub-actions-row">
            {!isTest && (
              <button type="button" className="sub-chip" onClick={onOpenPicker}>
                {isCustomized ? "Edit tables" : "Choose tables"}
              </button>
            )}
            <button type="button" className="sub-chip" onClick={onOpenHeatmap}>
              Heat Map{trickyCount > 0 ? ` (${trickyCount})` : ""}
            </button>
            <a className="sub-chip tv-hub-link" href="/tv/?join=1&app=maths">
              📺 TV
            </a>
            {!isTest && isCustomized && (
              <button type="button" className="sub-chip sub-chip--muted" onClick={onResetPracticeSetup}>
                Reset
              </button>
            )}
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
    </section>
  );
}
