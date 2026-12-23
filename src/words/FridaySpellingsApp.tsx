import { useCallback, useEffect, useMemo, useState } from "react";
import { CertificateModal } from "../shared/CertificateModal";
import { CelebrationEffect, getWellDoneMessage } from "../shared/WellDone";
import { PageHeader } from "../shared/PageHeader";
import { WorksheetModal } from "../shared/WorksheetModal";
import { sanitizeSkillId } from "../shared/curriculumSkills";
import { isSchoolPortalHost, recordSkillBatch } from "../shared/schoolSession";
import { TONAL_BTN_SHADOW, YEAR_THEME, type SchoolYear } from "../shared/yearMeta";
import { PracticeCard, type CardFeedback } from "./components/PracticeCard";
import { TestCard } from "./components/TestCard";
import type { WordEntry } from "./data";
import { isSpellingCorrect, pickNextHintIndex, shuffleArray } from "./lib/game";
import {
  FRIDAY_MAX_WORDS,
  buildFridayWordEntries,
  clearFridayList,
  countStudioAudioMatches,
  encodeFridayListHash,
  formatFridayWordsInput,
  isSameFridayList,
  loadFridayList,
  parseFridayWordsInput,
  playFridayDictation,
  saveFridayList,
  speakFridaySentence,
  speakFridayWord,
  stopFridaySpeech,
  type FridaySpellingList,
} from "./lib/fridaySpellings";

type Phase = "start" | "edit" | "practice" | "test" | "results";
type SessionMode = "practice" | "test";

interface AttemptRow {
  entry: WordEntry;
  typed: string;
  correct: boolean;
}

interface FridaySpellingsAppProps {
  year: SchoolYear;
  initialSharedList?: FridaySpellingList | null;
  embeddedInSpelling?: boolean;
  onSwitchSpellingMode?: (mode: "practice" | "test") => void;
  onExit: () => void;
}

export function FridaySpellingsApp({
  year,
  initialSharedList = null,
  embeddedInSpelling = false,
  onSwitchSpellingMode,
  onExit,
}: FridaySpellingsAppProps) {
  const theme = YEAR_THEME[year];
  const [initState] = useState<{
    saved: FridaySpellingList | null;
    pending: FridaySpellingList | null;
    loaded: boolean;
  }>(() => {
    const existing = loadFridayList(year);
    if (!initialSharedList) {
      return { saved: existing, pending: null, loaded: false };
    }
    if (!existing) {
      saveFridayList(year, initialSharedList);
      return { saved: initialSharedList, pending: null, loaded: true };
    }
    if (isSameFridayList(existing, initialSharedList)) {
      return { saved: existing, pending: null, loaded: false };
    }
    return { saved: existing, pending: initialSharedList, loaded: false };
  });
  const [savedList, setSavedList] = useState<FridaySpellingList | null>(initState.saved);
  const [pendingSharedList, setPendingSharedList] = useState<FridaySpellingList | null>(
    initState.pending
  );
  const [sharedLoaded, setSharedLoaded] = useState(initState.loaded);
  const [phase, setPhase] = useState<Phase>("start");
  const [sessionMode, setSessionMode] = useState<SessionMode>("practice");

  // Editor state
  const [titleDraft, setTitleDraft] = useState("");
  const [wordsDraft, setWordsDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [shuffleOrder, setShuffleOrder] = useState(true);

  // Active round state
  const [roundEntries, setRoundEntries] = useState<WordEntry[]>([]);
  const [bankMatchById, setBankMatchById] = useState<Record<string, WordEntry>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<CardFeedback>({ state: "typing" });
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [recordedCurrent, setRecordedCurrent] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showPicture, setShowPicture] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [showSheet, setShowSheet] = useState(false);

  // School portal scheduled weekly lists (strictly skipped on public learn.splive.uk).
  interface SchoolSpellingWeek {
    id: string;
    weekStartIso: string;
    title: string;
    scopeType: "year" | "class";
    items: FridaySpellingList["items"];
  }
  const isSchool = isSchoolPortalHost();
  const [schoolWeeks, setSchoolWeeks] = useState<SchoolSpellingWeek[]>([]);
  const [activeSchoolWeekId, setActiveSchoolWeekId] = useState<string | null>(null);
  const activeSchoolWeek = useMemo(
    () => schoolWeeks.find((w) => w.id === activeSchoolWeekId) ?? null,
    [schoolWeeks, activeSchoolWeekId]
  );

  useEffect(() => {
    if (!isSchool) return undefined;
    let active = true;
    fetch("/api/school/pupil/spellings", { credentials: "same-origin", cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { active?: SchoolSpellingWeek | null; recent?: SchoolSpellingWeek[] } | null) => {
        if (!active || !data) return;
        const weeks: SchoolSpellingWeek[] = [];
        if (data.active) weeks.push(data.active);
        if (Array.isArray(data.recent)) weeks.push(...data.recent);
        if (weeks.length === 0) return;
        setSchoolWeeks(weeks);
        const first = data.active ?? weeks[0];
        setActiveSchoolWeekId(first.id);
        setSavedList({
          title: first.title,
          items: first.items,
          updatedAt: Date.now(),
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isSchool]);

  const selectSchoolWeek = (week: SchoolSpellingWeek) => {
    setActiveSchoolWeekId(week.id);
    setSavedList({
      title: week.title,
      items: week.items,
      updatedAt: Date.now(),
    });
  };

  const currentEntry = roundEntries[currentIndex];
  const currentBankMatch = currentEntry ? bankMatchById[currentEntry.id] : undefined;

  const builtAll = useMemo(
    () => (savedList ? buildFridayWordEntries(savedList, year) : null),
    [savedList, year]
  );

  const parsedDraft = useMemo(() => parseFridayWordsInput(wordsDraft), [wordsDraft]);
  const draftStudioCount = useMemo(() => countStudioAudioMatches(parsedDraft), [parsedDraft]);

  useEffect(() => {
    const examActive = sessionMode === "test" && phase === "test";
    document.body.classList.toggle("exam-body", examActive);
    return () => {
      document.body.classList.remove("exam-body");
      stopFridaySpeech();
    };
  }, [phase, sessionMode]);

  useEffect(() => {
    if (!currentEntry || !soundEnabled) return;
    if (phase === "practice") {
      speakFridayWord(currentEntry, currentBankMatch, false);
    } else if (phase === "test") {
      playFridayDictation(currentEntry, currentBankMatch, setIsDictating);
    }
  }, [currentBankMatch, currentEntry, phase, soundEnabled]);

  const openEditor = () => {
    setTitleDraft(savedList?.title ?? "");
    setWordsDraft(savedList ? formatFridayWordsInput(savedList.items) : "");
    setSharedLoaded(false);
    setPhase("edit");
  };

  const handleSaveList = () => {
    if (parsedDraft.length === 0) return;
    const next: FridaySpellingList = {
      title: titleDraft.trim().slice(0, 48),
      items: parsedDraft,
      updatedAt: Date.now(),
    };
    saveFridayList(year, next);
    setSavedList(next);
    setSharedLoaded(false);
    setPhase("start");
  };

  const handleClearList = () => {
    clearFridayList(year);
    setSavedList(null);
    setTitleDraft("");
    setWordsDraft("");
    setSharedLoaded(false);
    setPhase("start");
  };

  const startRound = (entries: WordEntry[], matches: Record<string, WordEntry>, mode: SessionMode) => {
    if (entries.length === 0) return;
    setRoundEntries(shuffleOrder ? shuffleArray(entries) : [...entries]);
    setBankMatchById(matches);
    setCurrentIndex(0);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setAttempts([]);
    setRecordedCurrent(false);
    setShowPicture(false);
    setSessionMode(mode);
    setPhase(mode === "test" ? "test" : "practice");
  };

  const handleStart = () => {
    if (!builtAll) return;
    startRound(builtAll.entries, builtAll.bankMatchById, sessionMode);
  };

  const handleShare = async () => {
    if (!savedList) return;
    const url = `${window.location.origin}${window.location.pathname}${encodeFridayListHash(savedList)}`;
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      try {
        window.prompt("Copy this shareable Friday Spellings link:", url);
        ok = true;
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleCheck = () => {
    if (!currentEntry || !typed.trim()) return;
    const correct = isSpellingCorrect(typed, currentEntry.word);
    if (!recordedCurrent) {
      setAttempts((prev) => [...prev, { entry: currentEntry, typed: typed.trim(), correct }]);
      setRecordedCurrent(true);
    }
    setFeedback({ state: correct ? "correct" : "wrong", typed: typed.trim() });
  };

  const handleHint = () => {
    if (!currentEntry) return;
    const nextIdx = pickNextHintIndex(currentEntry.word, revealedIndices);
    if (nextIdx !== null) {
      setRevealedIndices((prev) => [...prev, nextIdx]);
    }
  };

  const reportFridayResult = useCallback(
    (rows: AttemptRow[]) => {
      if (rows.length === 0) return;
      const okCount = rows.filter((r) => r.correct).length;
      const skillId = activeSchoolWeek
        ? sanitizeSkillId(`words.y${year}.friday_${activeSchoolWeek.weekStartIso}`)
        : `words.y${year}.friday`;
      recordSkillBatch({
        subject: "words",
        yearGroup: year,
        skillId,
        mode: sessionMode === "test" ? "test" : "practice",
        correct: okCount,
        total: rows.length,
      });
    },
    [activeSchoolWeek, sessionMode, year]
  );

  const handleNext = useCallback(() => {
    stopFridaySpeech();
    if (currentIndex + 1 >= roundEntries.length) {
      reportFridayResult(attempts);
      setPhase("results");
      return;
    }
    setCurrentIndex((i) => i + 1);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setRecordedCurrent(false);
    setShowPicture(false);
  }, [attempts, currentIndex, reportFridayResult, roundEntries.length]);

  const handleSubmitTestWord = () => {
    if (!currentEntry) return;
    const correct = isSpellingCorrect(typed, currentEntry.word);
    const nextAttempts = [...attempts, { entry: currentEntry, typed: typed.trim(), correct }];
    setAttempts(nextAttempts);
    stopFridaySpeech();
    setIsDictating(false);
    if (currentIndex + 1 >= roundEntries.length) {
      reportFridayResult(nextAttempts);
      setPhase("results");
      return;
    }
    setCurrentIndex((i) => i + 1);
    setTyped("");
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (phase === "practice" && feedback.state !== "typing" && e.key === "Enter") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [feedback.state, handleNext, phase]);

  const handleBackToStart = () => {
    stopFridaySpeech();
    setIsDictating(false);
    setPhase("start");
  };

  const isTestMode = sessionMode === "test";

  return (
    <main className={`app-shell${phase === "results" ? " app-shell--top" : ""}`}>
      {phase === "start" && (
        <section
          className="card card--rainbow card--start start-screen blast-start-card"
          aria-label="Friday Spellings"
        >
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← {theme.label}
              </button>
            }
          />

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">{embeddedInSpelling ? `${theme.label} Spelling` : "Friday Spellings"}</h1>
              <p className="subtitle">
                {savedList
                  ? savedList.title || `${savedList.items.length} weekly words saved on this device`
                  : "Paste or type your school's weekly word list to practise, test, or print."}
              </p>
              {sharedLoaded && (
                <span className="pill pill--mint" role="status">
                  Shared list loaded ✓
                </span>
              )}
            </div>

            <div className="blast-controls-col">
              {embeddedInSpelling && onSwitchSpellingMode && (
                <div className="mode-toggle mode-toggle--three" role="tablist" aria-label="Choose mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={false}
                    className="mode-btn"
                    onClick={() => onSwitchSpellingMode("practice")}
                  >
                    Practice
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={false}
                    className="mode-btn"
                    onClick={() => onSwitchSpellingMode("test")}
                  >
                    Official Test
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected
                    className="mode-btn mode-btn--active"
                    style={{ background: theme.accent, color: "#FFFFFF" }}
                  >
                    {savedList ? `Friday (${savedList.items.length})` : "Friday List"}
                  </button>
                </div>
              )}

              {pendingSharedList && (
                <div className="friday-confirm-banner" role="alertdialog" aria-label="Replace saved spelling list">
                  <p className="friday-confirm-title">
                    New shared list:{" "}
                    <strong>{pendingSharedList.title || "Friday Spellings"}</strong> (
                    {pendingSharedList.items.length}{" "}
                    {pendingSharedList.items.length === 1 ? "word" : "words"})
                  </p>
                  <div className="friday-word-chips friday-confirm-words">
                    {pendingSharedList.items.slice(0, 8).map((item) => (
                      <span key={item.word} className="friday-word-chip">
                        {item.word}
                      </span>
                    ))}
                    {pendingSharedList.items.length > 8 && (
                      <span className="friday-word-chip friday-word-chip--more">
                        +{pendingSharedList.items.length - 8} more
                      </span>
                    )}
                  </div>
                  <div className="friday-confirm-actions">
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                      onClick={() => {
                        saveFridayList(year, pendingSharedList);
                        setSavedList(pendingSharedList);
                        setPendingSharedList(null);
                        setSharedLoaded(true);
                      }}
                    >
                      Replace my list
                    </button>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setPendingSharedList(null)}
                    >
                      Keep current
                    </button>
                  </div>
                </div>
              )}

              {!savedList ? (
                <button
                  type="button"
                  className="btn-primary blast-start-btn"
                  style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                  onClick={openEditor}
                >
                  ✏️ Create My Spelling List
                </button>
              ) : (
                <>
                  <div className="topic-grid topic-grid--2" role="group" aria-label="Friday session mode">
                    <button
                      type="button"
                      className={`chip${!isTestMode ? " chip--active" : ""}`}
                      style={!isTestMode ? { backgroundColor: theme.accent, borderColor: theme.accent } : undefined}
                      onClick={() => setSessionMode("practice")}
                    >
                      Practice
                    </button>
                    <button
                      type="button"
                      className={`chip${isTestMode ? " chip--active" : ""}`}
                      style={isTestMode ? { backgroundColor: theme.accent, borderColor: theme.accent } : undefined}
                      onClick={() => setSessionMode("test")}
                    >
                      Friday Test
                    </button>
                  </div>

                  {isSchool && schoolWeeks.length > 0 && (
                    <div className="sub-actions-row" role="group" aria-label="School weekly spelling lists">
                      {schoolWeeks.map((week, idx) => (
                        <button
                          key={week.id}
                          type="button"
                          className={`sub-chip${activeSchoolWeekId === week.id ? " chip--active" : ""}`}
                          style={
                            activeSchoolWeekId === week.id
                              ? { backgroundColor: theme.accent, borderColor: theme.accent, color: "#FFFFFF" }
                              : undefined
                          }
                          onClick={() => selectSchoolWeek(week)}
                        >
                          {idx === 0 ? `This Week: ${week.title}` : week.weekStartIso}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="friday-preview-box" aria-label="Saved words">
                    <div className="friday-word-chips">
                      {savedList.items.slice(0, 12).map((item) => (
                        <span key={item.word} className="friday-word-chip">
                          {item.word}
                        </span>
                      ))}
                      {savedList.items.length > 12 && (
                        <span className="friday-word-chip friday-word-chip--more">
                          +{savedList.items.length - 12} more
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-primary blast-start-btn"
                    style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                    onClick={handleStart}
                  >
                    {isTestMode
                      ? `Start Friday Test (${savedList.items.length})`
                      : `Start Practice (${savedList.items.length})`}
                  </button>

                  <div className="sub-actions-row">
                    <a
                      className="sub-chip tv-hub-link"
                      href={year >= 2 ? `/tv/?join=1&app=year-${year}` : "/tv/?join=1"}
                    >
                      📺 TV
                    </a>
                    <button type="button" className="sub-chip" onClick={() => setShowSheet(true)}>
                      🖨 Sheet
                    </button>
                    <button
                      type="button"
                      className={`sub-chip${shuffleOrder ? " chip--active" : ""}`}
                      aria-pressed={shuffleOrder}
                      style={
                        shuffleOrder
                          ? { backgroundColor: theme.accent, borderColor: theme.accent, color: "#FFFFFF" }
                          : undefined
                      }
                      onClick={() => setShuffleOrder((s) => !s)}
                    >
                      🔀 Shuffle: {shuffleOrder ? "On" : "Off"}
                    </button>
                    <button type="button" className="sub-chip" onClick={openEditor}>
                      ✏️ Edit List
                    </button>
                    <button type="button" className="sub-chip" onClick={() => void handleShare()}>
                      {copied ? "✓ Link Copied" : "🔗 Share List"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {showSheet && builtAll && (
            <WorksheetModal
              kind="spelling"
              year={year}
              customWords={builtAll.entries}
              customTitle={
                savedList?.title
                  ? `Friday Spellings — ${savedList.title}`
                  : "Friday Spellings — Look – Cover – Write – Check"
              }
              onClose={() => setShowSheet(false)}
            />
          )}
        </section>
      )}

      {phase === "edit" && (
        <section className="card card--rainbow card--start start-screen friday-editor-card" aria-label="Edit Friday Spellings">
          <div className="hub-nav-row hub-nav-row--split">
            <button type="button" className="back-link back-link--btn" onClick={() => setPhase("start")}>
              ← Back
            </button>
            <span className="pill pill--soft">
              {parsedDraft.length}/{FRIDAY_MAX_WORDS} words
            </span>
          </div>

          <h2 className="title" style={{ marginBottom: 4 }}>My Weekly Words</h2>
          <p className="subtitle" style={{ marginBottom: 10 }}>
            One word per line (or comma-separated). Saved only on this device.
          </p>

          <div className="friday-editor">
            <input
              type="text"
              className="word-input friday-title-input"
              value={titleDraft}
              maxLength={48}
              onChange={(e) => setTitleDraft(e.target.value)}
              placeholder="List title (optional, e.g. Week 6 – silent letters)"
            />

            <textarea
              className="friday-textarea"
              value={wordsDraft}
              onChange={(e) => setWordsDraft(e.target.value)}
              placeholder={"friend\nschool\nbecause\nknife | Use a sharp knife carefully."}
              rows={7}
              aria-label="Weekly spelling words"
            />

            <p className="friday-hint">
              Tip: paste straight from ClassDojo or email. Add <code>| sentence</code> for a custom dictation sentence.
              {parsedDraft.length > 0 && draftStudioCount > 0 && (
                <> • <strong>{draftStudioCount}</strong> matched to studio Oliver/Maisie audio.</>
              )}
            </p>

            <div className="friday-editor-actions">
              <button
                type="button"
                className="btn-primary"
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                disabled={parsedDraft.length === 0}
                onClick={handleSaveList}
              >
                Save List ({parsedDraft.length})
              </button>
              <button type="button" className="btn-secondary" onClick={() => setPhase("start")}>
                Cancel
              </button>
              {savedList && (
                <button type="button" className="sub-chip" onClick={handleClearList}>
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {phase === "practice" && currentEntry && (
        <PracticeCard
          entry={currentEntry}
          wordNumber={currentIndex + 1}
          totalWords={roundEntries.length}
          typed={typed}
          revealedIndices={revealedIndices}
          feedback={feedback}
          soundEnabled={soundEnabled}
          speechSupported
          showPicture={Boolean(currentBankMatch && currentBankMatch.year >= 3 && showPicture)}
          allowPicture={Boolean(currentBankMatch && currentBankMatch.year >= 3)}
          onToggleShowPicture={() => setShowPicture((p) => !p)}
          onChangeTyped={setTyped}
          onToggleSound={() => setSoundEnabled((s) => !s)}
          onSpeakWord={(slow = false) => speakFridayWord(currentEntry, currentBankMatch, slow)}
          onSpeakSentence={() => speakFridaySentence(currentEntry, currentBankMatch)}
          onHint={handleHint}
          onCheck={handleCheck}
          onTryAgain={() => {
            setTyped("");
            setFeedback({ state: "typing" });
          }}
          onNext={handleNext}
          onBack={handleBackToStart}
        />
      )}

      {phase === "test" && currentEntry && (
        <TestCard
          entry={currentEntry}
          wordNumber={currentIndex + 1}
          totalWords={roundEntries.length}
          typed={typed}
          isDictating={isDictating}
          soundEnabled={soundEnabled}
          onChangeTyped={setTyped}
          onToggleSound={() => {
            setSoundEnabled((prev) => {
              if (prev) {
                stopFridaySpeech();
                setIsDictating(false);
              }
              return !prev;
            });
          }}
          onReplayDictation={() => playFridayDictation(currentEntry, currentBankMatch, setIsDictating)}
          onSubmitWord={handleSubmitTestWord}
          onBack={handleBackToStart}
        />
      )}

      {phase === "results" && (() => {
        const okCount = attempts.filter((a) => a.correct).length;
        const total = attempts.length;
        const pct = total > 0 ? Math.round((okCount / total) * 100) : 0;
        const missed = attempts.filter((a) => !a.correct).map((a) => a.entry);
        const msg = getWellDoneMessage(okCount, total);

        return (
          <section className="card card--rainbow card--results" aria-label="Friday Spellings Results">
            <CelebrationEffect score={okCount} total={total} />
            <div className="results-header">
              <div>
                <h2 className="results-message">{msg}</h2>
                {savedList?.title && <p className="subtitle" style={{ margin: 0 }}>{savedList.title}</p>}
              </div>
              <div className="score-ring" aria-label={`Score ${okCount} out of ${total}`}>
                <span className="score-main">{okCount}</span>
                <span className="score-total">/ {total}</span>
              </div>
              <span className="pill pill--mint">{pct}%</span>
            </div>

            <div className="results-list">
              {attempts.map((row, idx) => (
                <div
                  key={`${row.entry.id}-${idx}`}
                  className={`result-row ${row.correct ? "result-row--correct" : "result-row--wrong"}`}
                >
                  <span className="result-num">{idx + 1}</span>
                  <span className="result-eq">{row.entry.word}</span>
                  <span className={`result-answer ${row.correct ? "result-answer--ok" : "result-answer--bad"}`}>
                    {row.correct ? "✓" : `${row.typed || "(blank)"} → ${row.entry.word}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="results-actions">
              {missed.length > 0 && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ background: "#E11D48", boxShadow: TONAL_BTN_SHADOW }}
                  onClick={() => startRound(missed, bankMatchById, "practice")}
                >
                  Practise Tricky ({missed.length})
                </button>
              )}
              <button
                type="button"
                className="btn-primary"
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={handleStart}
              >
                Play Again
              </button>
              <button type="button" className="btn-secondary" onClick={() => setShowSheet(true)}>
                🖨 Print Sheet
              </button>
              <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
                🏆 Certificate
              </button>
              <button type="button" className="btn-secondary" onClick={() => setPhase("start")}>
                ← Back
              </button>
            </div>

            {showCert && (
              <CertificateModal
                title={savedList?.title ? `Friday Spellings — ${savedList.title}` : "Friday Spellings"}
                scoreText={`${okCount} / ${total} (${pct}%)`}
                onClose={() => setShowCert(false)}
              />
            )}

            {showSheet && builtAll && (
              <WorksheetModal
                kind="spelling"
                year={year}
                customWords={builtAll.entries}
                customTitle={
                  savedList?.title
                    ? `Friday Spellings — ${savedList.title}`
                    : "Friday Spellings — Look – Cover – Write – Check"
                }
                onClose={() => setShowSheet(false)}
              />
            )}
          </section>
        );
      })()}
    </main>
  );
}
