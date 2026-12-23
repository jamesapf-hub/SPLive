import { useState } from "react";
import { PageHeader } from "../../shared/PageHeader";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { WorksheetModal } from "../../shared/WorksheetModal";
import { copyShareUrl } from "../../shared/shareLink";
import { VOICE_OPTIONS, type VoiceId } from "../../shared/voice";
import { TONAL_BTN_SHADOW } from "../../shared/yearMeta";
import { YEAR_META, type YearLevel } from "../data";
import {
  OFFICIAL_SPELLING_TEST_COUNT,
  countMastered,
  getMissedWords,
  type MasteryStore,
  type PracticeMode,
  type RoundSize,
  type WordsSessionMode,
} from "../lib/game";

interface YearStartScreenProps {
  year: YearLevel;
  sessionMode: WordsSessionMode;
  roundSize: RoundSize;
  practiceMode: PracticeMode;
  mastery: MasteryStore;
  isInstalled: boolean;
  embedded?: boolean;
  onExit?: () => void;
  canPromptInstall: boolean;
  showIosInstallHint: boolean;
  voice: VoiceId;
  onSelectVoice: (voice: VoiceId) => void;
  onSessionModeChange: (mode: WordsSessionMode) => void;
  onSelectSize: (size: RoundSize) => void;
  onSelectPracticeMode: (mode: PracticeMode) => void;
  onSelectFriday?: () => void;
  fridayCount?: number;
  onStart: () => void;
  onInstall: () => void;
}

const ROUND_SIZES: Array<{ value: RoundSize; label: string }> = [
  { value: 10, label: "10 words" },
  { value: 20, label: "20 words" },
  { value: 50, label: "All 50" },
];

export function YearStartScreen({
  year,
  sessionMode,
  roundSize,
  practiceMode,
  mastery,
  isInstalled,
  embedded = false,
  onExit,
  canPromptInstall,
  showIosInstallHint,
  voice,
  onSelectVoice,
  onSessionModeChange,
  onSelectSize,
  onSelectPracticeMode,
  onSelectFriday,
  fridayCount = 0,
  onStart,
  onInstall,
}: YearStartScreenProps) {
  const [copied, setCopied] = useState(false);
  const [showSheet, setShowSheet] = useState(false);
  const meta = YEAR_META.find((m) => m.year === year) ?? YEAR_META[0];
  const mastered = countMastered(year, mastery);
  const missedWords = getMissedWords(year, mastery);
  const missedCount = missedWords.length;
  const isTest = sessionMode === "test";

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
      aria-label={`Year ${year} Words`}
    >
      <PageHeader
        left={
          embedded && onExit ? (
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Year {year}
            </button>
          ) : !isInstalled ? (
            <a className="back-link" href="/english/">← All Years</a>
          ) : undefined
        }
      />

      <div className="blast-start-body">
        <div className="blast-hero">
          <h1 className="title">Year {year} Spelling</h1>
          <p className="subtitle">
            {isTest
              ? `${OFFICIAL_SPELLING_TEST_COUNT} words • Untimed • Word, sentence, word`
              : `${mastered}/50 mastered • Spell each word with audio & hints`}
          </p>
        </div>

        <div className="blast-controls-col">
          <div
            className={`mode-toggle${onSelectFriday ? " mode-toggle--three" : ""}`}
            role="tablist"
            aria-label="Choose mode"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isTest}
              className={`mode-btn${!isTest ? " mode-btn--active" : ""}`}
              style={!isTest ? { background: meta.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onSessionModeChange("practice")}
            >
              Practice
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isTest}
              className={`mode-btn${isTest ? " mode-btn--active" : ""}`}
              style={isTest ? { background: meta.accent, color: "#FFFFFF" } : undefined}
              onClick={() => onSessionModeChange("test")}
            >
              Official Test
            </button>
            {onSelectFriday && (
              <button
                type="button"
                role="tab"
                aria-selected={false}
                className="mode-btn"
                onClick={onSelectFriday}
              >
                {fridayCount > 0 ? `Friday (${fridayCount})` : "Friday List"}
              </button>
            )}
          </div>

          <div className="tab-panel-slot tab-panel-slot--sm">
            {!isTest ? (
              <div
                className={`topic-grid topic-grid--${missedCount > 0 ? ROUND_SIZES.length + 1 : ROUND_SIZES.length}`}
                aria-label="Round length"
              >
                {ROUND_SIZES.map((opt) => {
                  const active = practiceMode === "standard" && roundSize === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={`chip${active ? " chip--active" : ""}`}
                      style={
                        active
                          ? { backgroundColor: meta.accent, borderColor: meta.accent }
                          : undefined
                      }
                      onClick={() => {
                        onSelectPracticeMode("standard");
                        onSelectSize(opt.value);
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}

                {missedCount > 0 && (
                  <button
                    type="button"
                    className={`chip chip--coral${practiceMode === "missed" ? " chip--coral-active" : ""}`}
                    onClick={() => onSelectPracticeMode("missed")}
                  >
                    Tricky ({missedCount})
                  </button>
                )}
              </div>
            ) : (
              <p className="tab-panel-note">
                {OFFICIAL_SPELLING_TEST_COUNT} words • Untimed • Spoken in a sentence
              </p>
            )}
          </div>

          <div className="voice-picker-row" role="radiogroup" aria-label="Choose voice">
            <span className="voice-picker-label">Voice</span>
            {VOICE_OPTIONS.map((opt) => {
              const active = voice === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`chip${active ? " chip--active" : ""}`}
                  style={
                    active
                      ? { backgroundColor: meta.accent, borderColor: meta.accent }
                      : undefined
                  }
                  onClick={() => onSelectVoice(opt.id)}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ background: meta.accent, boxShadow: TONAL_BTN_SHADOW }}
            onClick={onStart}
          >
            {isTest ? "Start Official Test" : "Start Practice"}
          </button>

          <div className="sub-actions-row">
            <button
              type="button"
              className="sub-chip"
              onClick={() => setShowSheet(true)}
            >
              🖨 Print Sheet
            </button>
            <a className="sub-chip tv-hub-link" href={`/tv/?join=1&app=year-${year}`}>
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

      {showSheet && (
        <WorksheetModal
          kind="spelling"
          year={year}
          missedWords={missedWords}
          onClose={() => setShowSheet(false)}
        />
      )}
    </section>
  );
}
