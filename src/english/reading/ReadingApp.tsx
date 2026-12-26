import { useCallback, useEffect, useRef, useState } from "react";
import { A11yBar } from "../../shared/A11yBar";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { PageHeader } from "../../shared/PageHeader";
import { QuizResultsView } from "../../shared/QuizResultsView";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { ALL_SCHOOL_YEARS, getYearLabel, type SchoolYear } from "../../shared/yearMeta";
import {
  getReadingPassageAudioUrl,
  getReadingPromptAudioUrl,
  playReadingClip,
  stopReadingAudio,
} from "./audio";
import {
  READING_PASSAGES,
  cleanReadingToken,
  getReadingPassagesForYear,
  type ReadingCategory,
  type ReadingPassage,
} from "./passages";
import { loadReadingProgress, recordReadingScore, type ReadingProgressStore } from "./storage";
import { useSchoolFeatureFlags } from "../../shared/schoolFlags";
import { ReadingSatsPaper } from "./ReadingSatsPaper";
import { recordSkillBatch } from "../../shared/schoolSession";

type Phase = "start" | "active" | "results";
type FilterTab = "all" | ReadingCategory;

interface ReadingAppProps {
  year?: SchoolYear;
  embedded?: boolean;
  onExit?: () => void;
}

export function ReadingApp({ year, embedded = false, onExit }: ReadingAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [selectedYear, setSelectedYear] = useState<SchoolYear>(year ?? 6);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [page, setPage] = useState(0);
  const [isWide, setIsWide] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 820px)").matches : true
  );
  const touchStartXRef = useRef<number | null>(null);
  const [progress, setProgress] = useState<ReadingProgressStore>(() => loadReadingProgress());
  const [copied, setCopied] = useState(false);

  const activeYear: SchoolYear = year ?? selectedYear;
  const yearPassages = getReadingPassagesForYear(activeYear);
  const filterTabs: Array<{ id: FilterTab; label: string }> = [
    { id: "all", label: `All (${yearPassages.length})` },
    { id: "classic", label: "Classic Books" },
    { id: "non_fiction", label: "Non-Fiction" },
    { id: "fiction", label: "Short Stories" },
  ];

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const mq = window.matchMedia("(min-width: 820px)");
    const onChange = (e: MediaQueryListEvent) => setIsWide(e.matches);
    setIsWide(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const [passage, setPassage] = useState<ReadingPassage>(() => yearPassages[0] ?? READING_PASSAGES[0]);
  const [qIdx, setQIdx] = useState(0);
  const [choiceIdx, setChoiceIdx] = useState<number | null>(null);
  const [wordIdx, setWordIdx] = useState<number | null>(null);
  const [tfMap, setTfMap] = useState<Record<number, boolean>>({});
  const [yesNoVal, setYesNoVal] = useState<boolean | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);
  const [scores, setScores] = useState<Array<{ qPrompt: string; ok: boolean }>>([]);
  const featureFlags = useSchoolFeatureFlags();
  const [satsMockMode, setSatsMockMode] = useState(false);
  const passageScrollRef = useRef<HTMLDivElement | HTMLParagraphElement | null>(null);
  const [hasMorePassage, setHasMorePassage] = useState(false);

  const updatePassageScroll = useCallback(() => {
    const el = passageScrollRef.current;
    if (!el) {
      setHasMorePassage(false);
      return;
    }
    setHasMorePassage(el.scrollHeight - el.scrollTop - el.clientHeight > 6);
  }, []);

  useEffect(() => {
    if (phase !== "active") {
      setHasMorePassage(false);
      return undefined;
    }
    const el = passageScrollRef.current;
    if (!el) {
      setHasMorePassage(false);
      return undefined;
    }
    el.scrollTop = 0;
    updatePassageScroll();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updatePassageScroll) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [phase, passage.id, qIdx, updatePassageScroll]);

  useEffect(() => {
    if (phase !== "active") return;
    const raf = window.requestAnimationFrame(updatePassageScroll);
    return () => window.cancelAnimationFrame(raf);
  }, [phase, checked, updatePassageScroll]);

  useEffect(() => {
    return () => stopReadingAudio();
  }, []);

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const q = passage.questions[qIdx];
  const tokens = passage.text.split(/\s+/);
  const totalQs = passage.questions.length;
  const isLast = qIdx + 1 >= totalQs;

  const isTokenCorrect = (idx: number): boolean => {
    if (q.kind !== "find_word") return false;
    if (idx === q.correctTokenIndex) return true;
    if (q.targetWord) {
      return cleanReadingToken(tokens[idx] ?? "") === q.targetWord.toLowerCase();
    }
    return false;
  };

  const startPassage = (p: ReadingPassage) => {
    stopReadingAudio();
    setPassage(p);
    setQIdx(0);
    setChoiceIdx(null);
    setWordIdx(null);
    setTfMap({});
    setYesNoVal(null);
    setChecked(null);
    setScores([]);
    setPhase("active");
  };

  const pickSurprise = () => {
    const pool = filter === "all" ? yearPassages : yearPassages.filter((p) => p.category === filter);
    const unfinished = pool.filter((p) => !progress[p.id]);
    const list = unfinished.length > 0 ? unfinished : pool;
    const pick = list[Math.floor(Math.random() * list.length)] ?? yearPassages[0] ?? READING_PASSAGES[0];
    startPassage(pick);
  };

  const visiblePassages =
    filter === "all"
      ? yearPassages
      : yearPassages.filter((p) => p.category === filter);

  const handleYearChange = (nextYear: SchoolYear) => {
    setSelectedYear(nextYear);
    setFilter("all");
    setPage(0);
  };

  const pageSize = isWide ? 9 : 8;
  const totalPages = Math.max(1, Math.ceil(visiblePassages.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pagePassages = visiblePassages.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const handleFilterChange = (nextFilter: FilterTab) => {
    setFilter(nextFilter);
    setPage(0);
  };

  const handleGridTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleGridTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null || totalPages <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (delta < -40 && safePage < totalPages - 1) setPage(safePage + 1);
    else if (delta > 40 && safePage > 0) setPage(safePage - 1);
  };

  const canCheck =
    q.kind === "choice"
      ? choiceIdx !== null
      : q.kind === "find_word"
        ? wordIdx !== null
        : q.kind === "yes_no"
          ? yesNoVal !== null
          : Object.keys(tfMap).length === q.statements.length;

  const check = () => {
    let ok = false;
    if (q.kind === "choice") ok = choiceIdx === q.correctIndex;
    else if (q.kind === "find_word") ok = wordIdx !== null && isTokenCorrect(wordIdx);
    else if (q.kind === "yes_no") ok = yesNoVal === q.answer;
    else ok = q.statements.every((s, i) => tfMap[i] === s.answer);
    setChecked(ok);
    setScores((prev) => [...prev, { qPrompt: q.prompt, ok }]);
  };

  const next = () => {
    stopReadingAudio();
    setChoiceIdx(null);
    setWordIdx(null);
    setTfMap({});
    setYesNoVal(null);
    setChecked(null);
    if (isLast) {
      const okCount = scores.filter((s) => s.ok).length;
      setProgress(recordReadingScore(passage.id, okCount, totalQs));
      if (scores.length > 0) {
        recordSkillBatch({
          subject: "reading",
          yearGroup: activeYear,
          skillId: `reading.y${activeYear}_${passage.category}`,
          mode: "practice",
          correct: okCount,
          total: scores.length,
        });
      }
      setPhase("results");
    } else {
      setQIdx((i) => i + 1);
    }
  };

  const exitToStart = () => {
    stopReadingAudio();
    setYesNoVal(null);
    setPhase("start");
  };

  const startSubtitle =
    activeYear === 0
      ? `${yearPassages.length} decodable captions & silly sentences — 3 quick Qs each.`
      : activeYear === 1
        ? `${yearPassages.length} short stories & silly sentences — 3 quick Qs each.`
        : activeYear === 2
          ? `${yearPassages.length} short classics & fact files — 3 quick Qs each.`
          : activeYear === 6
            ? `${yearPassages.length} extracts from classic books, short stories & fact files — 4 SATs Qs each.`
            : `${yearPassages.length} classic & themed extracts for ${getYearLabel(activeYear)} — 4 reading Qs each.`;

  const activePassageText = q.kind === "yes_no" && q.sentence ? q.sentence : passage.text;
  const cardYearCls =
    passage.year <= 1 ? " reading-card--y1" : passage.year === 2 ? " reading-card--y2" : "";

  if (satsMockMode) {
    return <ReadingSatsPaper onExit={() => setSatsMockMode(false)} />;
  }

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      {phase === "start" && (
        <section className="card card--rainbow reading-start-card start-screen" aria-label="Quick-Fire Reading">
          <PageHeader
            left={
              embedded && onExit ? (
                <button type="button" className="back-link back-link--btn" onClick={onExit}>
                  ← {getYearLabel(activeYear)}
                </button>
              ) : !isInstalled ? (
                <a className="back-link" href="/english/">← All Years</a>
              ) : undefined
            }
          />

          <h1 className="title">{year !== undefined ? `${getYearLabel(year)} Reading` : "Quick-Fire Reading"}</h1>
          <p className="subtitle">{startSubtitle}</p>

          {year === undefined && (
            <div className="reading-filter-row" role="tablist" aria-label="Year groups">
              {ALL_SCHOOL_YEARS.map((y) => (
                <button
                  key={y}
                  type="button"
                  role="tab"
                  aria-selected={activeYear === y}
                  className={`sub-chip${activeYear === y ? " chip--purple" : ""}`}
                  onClick={() => handleYearChange(y)}
                >
                  {y === 0 ? "Rec" : `Y${y}`}
                </button>
              ))}
            </div>
          )}

          <div className="reading-filter-row" role="tablist" aria-label="Reading categories">
            {filterTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`sub-chip${filter === tab.id ? " chip--purple" : ""}`}
                onClick={() => handleFilterChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
            <button type="button" className="sub-chip reading-surprise-btn" onClick={pickSurprise}>
              🎲 Surprise Me
            </button>
            {activeYear === 6 && featureFlags.satsMocks && (
              <button
                type="button"
                className="sub-chip"
                onClick={() => setSatsMockMode(true)}
              >
                📝 SATs-Format Mock
              </button>
            )}
          </div>

          <div
            className="reading-grid"
            onTouchStart={handleGridTouchStart}
            onTouchEnd={handleGridTouchEnd}
          >
            {pagePassages.map((p) => {
              const rec = progress[p.id];
              const meta =
                p.category === "classic" && p.author
                  ? `${p.author} • ${p.questions.length} Qs`
                  : `${p.genre} • ${p.questions.length} Qs`;
              return (
                <button
                  key={p.id}
                  type="button"
                  className="y6-paper-btn reading-pick-btn"
                  onClick={() => startPassage(p)}
                >
                  <span className="reading-pick-head">
                    <span className="y6-paper-title">{p.icon ? `${p.icon} ` : ""}{p.title}</span>
                    {rec && (
                      <span className="reading-done-pill" aria-label={`Best score ${rec.best} out of ${rec.total}`}>
                        ✓ {rec.best}/{rec.total}
                      </span>
                    )}
                  </span>
                  <span className="y6-paper-meta">{meta}</span>
                </button>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="reading-pager" aria-label="Passage pages">
              <button
                type="button"
                className="sub-chip reading-pager-btn"
                aria-label="Previous page"
                disabled={safePage === 0}
                onClick={() => setPage(Math.max(0, safePage - 1))}
              >
                ‹
              </button>
              <div className="reading-dots">
                {Array.from({ length: totalPages }, (_, idx) => {
                  const active = idx === safePage;
                  return (
                    <button
                      key={idx}
                      type="button"
                      className={`reading-dot${active ? " reading-dot--active" : ""}`}
                      aria-label={`Page ${idx + 1} of ${totalPages}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setPage(idx)}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                className="sub-chip reading-pager-btn"
                aria-label="Next page"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage(Math.min(totalPages - 1, safePage + 1))}
              >
                ›
              </button>
            </nav>
          )}

          {!embedded && (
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
      )}

      {phase === "active" && (
        <section
          className={`card card--rainbow reading-card${cardYearCls}${checked === true ? " card--answer-correct" : checked === false ? " card--answer-wrong" : ""}`}
          aria-label={passage.title}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={exitToStart}>← Passages</button>
            <span className="q-label">Q{qIdx + 1}/{totalQs}</span>
            <A11yBar allowReadAloud />
          </div>

          <div className="reading-split">
            <div className="reading-passage-pane">
              <div className="reading-passage-head">
                <h2 className="reading-title">
                  {passage.icon ? `${passage.icon} ` : ""}{passage.title}
                </h2>
                <button
                  type="button"
                  className="sub-chip reading-listen-btn"
                  aria-label="Listen to passage"
                  onClick={() =>
                    playReadingClip(getReadingPassageAudioUrl(passage, q), activePassageText)
                  }
                >
                  🔊 Listen
                </button>
              </div>
              {passage.bookTitle && passage.author && (
                <p className="reading-source">
                  From <em>{passage.bookTitle}</em> by {passage.author}
                  {passage.yearPublished ? ` (${passage.yearPublished})` : ""}
                </p>
              )}

              <div className="reading-scroll-wrap">
                {q.kind === "yes_no" && q.sentence ? (
                  <p
                    ref={(node) => {
                      passageScrollRef.current = node;
                    }}
                    onScroll={updatePassageScroll}
                    className="reading-text reading-text--sentence"
                  >
                    {q.sentence}
                  </p>
                ) : q.kind === "find_word" ? (
                  <div
                    ref={(node) => {
                      passageScrollRef.current = node;
                    }}
                    onScroll={updatePassageScroll}
                    className="gps-sentence-tokens reading-tokens"
                    role="group"
                    aria-label="Tap a word in the passage"
                  >
                    {tokens.map((tok, i) => {
                      const picked = wordIdx === i;
                      const match = isTokenCorrect(i);
                      const showOk = checked !== null && match;
                      const showBad = checked !== null && picked && !match;
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={checked !== null}
                          className={`gps-word-btn${picked && checked === null ? " reading-word--selected" : ""}${
                            showOk ? " gps-word-btn--ok" : ""
                          }${showBad ? " gps-word-btn--bad" : ""}`}
                          onClick={() => setWordIdx(i)}
                        >
                          {tok}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p
                    ref={(node) => {
                      passageScrollRef.current = node;
                    }}
                    onScroll={updatePassageScroll}
                    className="reading-text"
                  >
                    {passage.text}
                  </p>
                )}
                {hasMorePassage && (
                  <div className="reading-scroll-cue" aria-hidden="true">
                    <span>Scroll ↓</span>
                  </div>
                )}
              </div>
            </div>

            <div className="reading-q-pane">
              <div className="reading-prompt-row">
                <p className="gps-prompt">{q.prompt}</p>
                <button
                  type="button"
                  className="sub-chip reading-listen-btn"
                  aria-label="Read question aloud"
                  title="Read question aloud"
                  onClick={() => playReadingClip(getReadingPromptAudioUrl(q.id), q.prompt)}
                >
                  🔊
                </button>
              </div>

              {q.kind === "yes_no" && (
                <div className="reading-yesno-row" role="group" aria-label="Choose Yes or No">
                  {[
                    { val: true, label: "✓ Yes" },
                    { val: false, label: "✗ No" },
                  ].map((opt) => {
                    const active = yesNoVal === opt.val;
                    const showOk = checked !== null && opt.val === q.answer;
                    const showBad = checked !== null && active && opt.val !== q.answer;
                    return (
                      <button
                        key={String(opt.val)}
                        type="button"
                        disabled={checked !== null}
                        className={`y6-choice-btn reading-yesno-btn${
                          active && checked === null ? " reading-choice--active" : ""
                        }${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                        onClick={() => setYesNoVal(opt.val)}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.kind === "choice" && (
                <div className="y6-choices">
                  {q.options.map((opt, i) => {
                    const active = choiceIdx === i;
                    const showOk = checked !== null && i === q.correctIndex;
                    const showBad = checked !== null && active && i !== q.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={checked !== null}
                        className={`y6-choice-btn${active && checked === null ? " reading-choice--active" : ""}${
                          showOk ? " gps-choice-btn--ok" : ""
                        }${showBad ? " gps-choice-btn--bad" : ""}`}
                        onClick={() => setChoiceIdx(i)}
                      >
                        <span className="y6-choice-check">{showOk ? "✓" : showBad ? "✗" : active ? "●" : "○"}</span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {q.kind === "true_false" && (
                <div className="gps-classify-list">
                  {q.statements.map((st, i) => {
                    const rowOk = checked !== null && tfMap[i] === st.answer;
                    const rowBad = checked !== null && tfMap[i] !== st.answer;
                    return (
                      <div
                        key={st.text}
                        className={`gps-classify-row${rowOk ? " reading-tf-row--ok" : ""}${rowBad ? " reading-tf-row--bad" : ""}`}
                      >
                        <span className="gps-classify-text">
                          {checked !== null && (
                            <span className="reading-tf-mark" aria-hidden="true">
                              {rowOk ? "✓ " : "✗ "}
                            </span>
                          )}
                          {st.text}
                        </span>
                        <div className="gps-classify-btns">
                          <button
                            type="button"
                            disabled={checked !== null}
                            className={`sub-chip${
                              tfMap[i] === true
                                ? checked === null
                                  ? " chip--purple"
                                  : st.answer
                                    ? " reading-tf-btn--ok"
                                    : " reading-tf-btn--bad"
                                : checked !== null && st.answer
                                  ? " reading-tf-btn--ok"
                                  : ""
                            }`}
                            onClick={() => setTfMap((p) => ({ ...p, [i]: true }))}
                          >
                            True
                          </button>
                          <button
                            type="button"
                            disabled={checked !== null}
                            className={`sub-chip${
                              tfMap[i] === false
                                ? checked === null
                                  ? " chip--purple"
                                  : !st.answer
                                    ? " reading-tf-btn--ok"
                                    : " reading-tf-btn--bad"
                                : checked !== null && !st.answer
                                  ? " reading-tf-btn--ok"
                                  : ""
                            }`}
                            onClick={() => setTfMap((p) => ({ ...p, [i]: false }))}
                          >
                            False
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {checked !== null && (
                <div className={`feedback ${checked ? "feedback--correct" : "feedback--wrong"}`} role="status">
                  <div className="feedback-head">
                    <span className={`feedback-badge${checked ? "" : " feedback-badge--wrong"}`}>
                      {checked ? "Correct!" : "Not quite"}
                    </span>
                  </div>
                  <p className="y6-explanation">{q.explanation}</p>
                </div>
              )}

              <div className="y6-q-actions">
                {checked === null ? (
                  <button
                    type="button"
                    className="btn-primary btn-primary--confirm"
                    disabled={!canCheck}
                    onClick={check}
                  >
                    {q.kind === "find_word"
                      ? wordIdx !== null
                        ? `Check “${cleanReadingToken(tokens[wordIdx])}”`
                        : "Tap a word above"
                      : "Check Answer"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className={`btn-primary${checked ? " btn-primary--mint" : ""}`}
                    onClick={next}
                  >
                    {isLast ? "See Results →" : "Next Question →"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {phase === "results" && (() => {
        const okCount = scores.filter((s) => s.ok).length;
        return (
          <QuizResultsView
            ariaLabel="Reading Results"
            headerTitle={passage.title}
            score={okCount}
            total={scores.length}
            accent="#0D9488"
            items={scores.map((s, i) => ({
              id: i,
              label: `Q${i + 1}`,
              prompt: s.qPrompt,
              ok: s.ok,
            }))}
            primaryLabel="Another Passage"
            onPrimary={() => setPhase("start")}
            certificate={{
              title: `${getYearLabel(passage.year)} Reading — ${passage.title}`,
              scoreText: `${okCount} / ${scores.length}`,
            }}
          />
        );
      })()}
    </main>
  );
}
