import { useEffect, useRef, useState } from "react";
import { recordSkillBatch } from "../../shared/schoolSession";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { PageHeader } from "../../shared/PageHeader";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { resolveVoiceAudioUrl } from "../../shared/voice";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import { AlienSvg } from "./AlienSvg";
import {
  FlashcardDisplay,
  SoundWord,
  SuffixWordDisplay,
  TrickyWordDisplay,
} from "./PhonicsCardDisplay";
import { PHONICS_2024, PHONICS_2025, type PhonicsWord } from "./data";
import {
  PHASE_5_FLASHCARDS,
  PHASE_5_TRICKY,
  PHASE_5_WORDS,
  PHASE_6_FLASHCARDS,
  PHASE_6_FLUENCY_WORDS,
  PHASE_6_SUFFIX_WORDS,
  PHASE_META,
  PHONICS_YEAR_META,
  getCardsForReceptionPhase,
  getTrickyForReceptionPhase,
  getWordsForReceptionPhase,
  type GpcFlashcard,
  type PhaseWord,
  type PhonicsYear,
  type SuffixGroup,
  type SuffixWord,
  type TrickyWord,
} from "./phaseData";

type Phase = "start" | "active" | "results";
type RecMode = "words" | "tricky" | "cards";
type Y1Mode = "phase5" | "check" | "practice";
type Y1P5Sub = "words" | "tricky" | "cards";
type Y2Mode = "suffixes" | "fluency" | "rules";
type RecPhaseFilter = 2 | 3 | 4 | "all";
type Y2SuffixFilter = "all" | Exclude<SuffixGroup, "s_es_ment_ness">;

type SessionItem =
  | { kind: "screening"; data: PhonicsWord }
  | { kind: "word"; data: PhaseWord }
  | { kind: "tricky"; data: TrickyWord }
  | { kind: "card"; data: GpcFlashcard }
  | { kind: "suffix"; data: SuffixWord };

function parseInitialYear(fixedYear?: PhonicsYear): PhonicsYear {
  if (fixedYear !== undefined) return fixedYear;
  if (typeof window === "undefined") return 1;
  const raw = new URLSearchParams(window.location.search).get("year")?.toLowerCase();
  if (raw === "0" || raw === "reception" || raw === "r") return 0;
  if (raw === "2") return 2;
  return 1;
}

function getItemLabel(item: SessionItem): string {
  if (item.kind === "card") return item.data.grapheme;
  return item.data.word;
}

function getItemAudioUrl(item: SessionItem): string | undefined {
  if (item.kind === "card") return undefined;
  return item.data.audioUrl;
}

interface PhonicsAppProps {
  fixedYear?: PhonicsYear;
  initialPhase?: RecPhaseFilter;
  embedded?: boolean;
  onExit?: () => void;
}

export function PhonicsApp({
  fixedYear,
  initialPhase = "all",
  embedded = false,
  onExit,
}: PhonicsAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [activeYear, setActiveYear] = useState<PhonicsYear>(() => parseInitialYear(fixedYear));

  // Reception controls
  const [recMode, setRecMode] = useState<RecMode>("words");
  const [recPhase, setRecPhase] = useState<RecPhaseFilter>(initialPhase);

  // Year 1 controls
  const [y1Mode, setY1Mode] = useState<Y1Mode>("phase5");
  const [y1P5Sub, setY1P5Sub] = useState<Y1P5Sub>("words");
  const [screeningYear, setScreeningYear] = useState<2025 | 2024>(2025);

  // Year 2 controls
  const [y2Mode, setY2Mode] = useState<Y2Mode>("suffixes");
  const [y2SuffixFilter, setY2SuffixFilter] = useState<Y2SuffixFilter>("all");

  // Shared options
  const [showButtons, setShowButtons] = useState(true);
  const [items, setItems] = useState<SessionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<boolean[]>([]);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionIsOfficial40, setSessionIsOfficial40] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [copied, setCopied] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    if (reportedRef.current || scores.length === 0) return;
    reportedRef.current = true;
    const phaseKey =
      activeYear === 0
        ? `rec_${recPhase}`
        : activeYear === 1
          ? `y1_${y1Mode}`
          : `y2_${y2Mode}`;
    recordSkillBatch({
      subject: "phonics",
      yearGroup: activeYear,
      skillId: `phonics.${phaseKey}`,
      mode: sessionIsOfficial40 ? "test" : "practice",
      correct: scores.filter(Boolean).length,
      total: scores.length,
    });
  }, [phase, scores, activeYear, recPhase, y1Mode, y2Mode, sessionIsOfficial40]);

  const theme = YEAR_THEME[activeYear];
  const isY1Screening = activeYear === 1 && (y1Mode === "check" || y1Mode === "practice");
  const activeChipStyle = {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
    color: "#FFFFFF",
  };
  const activeModeStyle = { background: theme.accent, color: "#FFFFFF" };

  const handleShare = async () => {
    const ok = await copyShareUrl(fixedYear === undefined ? { year: activeYear } : {});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const getStartTitle = (): string => {
    if (activeYear === 0) {
      return recPhase === "all" ? "Reception Phonics" : `Reception ${PHASE_META[recPhase].shortLabel}`;
    }
    if (activeYear === 1) {
      return isY1Screening ? "Phonics Screening" : "Year 1 Phonics";
    }
    return "Year 2 Phonics";
  };

  const getStartSubtitle = (): string => {
    if (activeYear === 0) {
      if (recPhase === "all") return PHONICS_YEAR_META[0].summary;
      return PHASE_META[recPhase].tip;
    }
    if (activeYear === 1) {
      if (isY1Screening) return "Real words and silly alien words with sound buttons.";
      return PHASE_META[5].tip;
    }
    if (y2Mode === "fluency") return "Read longer multisyllabic words aloud or silently with confidence.";
    return PHASE_META[6].tip;
  };

  const start = () => {
    let list: SessionItem[] = [];
    let title = "";
    let isOfficial40 = false;

    if (activeYear === 0) {
      const pLabel = recPhase === "all" ? "Phases 2–4" : PHASE_META[recPhase].shortLabel;
      if (recMode === "words") {
        list = getWordsForReceptionPhase(recPhase).map((data) => ({ kind: "word", data }));
        title = `Reception ${pLabel} Phonics`;
      } else if (recMode === "tricky") {
        list = getTrickyForReceptionPhase(recPhase).map((data) => ({ kind: "tricky", data }));
        title = `Reception ${pLabel} Tricky Words`;
      } else {
        list = getCardsForReceptionPhase(recPhase).map((data) => ({ kind: "card", data }));
        title = `Reception ${pLabel} Flashcards`;
      }
    } else if (activeYear === 1) {
      if (y1Mode === "phase5") {
        if (y1P5Sub === "words") {
          list = PHASE_5_WORDS.map((data) => ({ kind: "word", data }));
          title = "Year 1 Phase 5 Phonics";
        } else if (y1P5Sub === "tricky") {
          list = PHASE_5_TRICKY.map((data) => ({ kind: "tricky", data }));
          title = "Year 1 Phase 5 Tricky Words";
        } else {
          list = PHASE_5_FLASHCARDS.map((data) => ({ kind: "card", data }));
          title = "Year 1 Phase 5 Flashcards";
        }
      } else {
        const bank = screeningYear === 2025 ? PHONICS_2025 : PHONICS_2024;
        const selected =
          y1Mode === "check"
            ? bank
            : [...bank].sort(() => Math.random() - 0.5).slice(0, 10);
        list = selected.map((data) => ({ kind: "screening", data }));
        title = `${screeningYear} Year 1 Phonics Screening`;
        isOfficial40 = y1Mode === "check";
      }
    } else {
      if (y2Mode === "suffixes") {
        const filtered =
          y2SuffixFilter === "all"
            ? PHASE_6_SUFFIX_WORDS
            : PHASE_6_SUFFIX_WORDS.filter((w) => w.suffixGroup === y2SuffixFilter);
        list = filtered.map((data) => ({ kind: "suffix", data }));
        title = "Year 2 Phase 6 Suffixes";
      } else if (y2Mode === "fluency") {
        list = PHASE_6_FLUENCY_WORDS.map((data) => ({ kind: "word", data }));
        title = "Year 2 Phase 6 Fluency";
      } else {
        list = PHASE_6_FLASHCARDS.map((data) => ({ kind: "card", data }));
        title = "Year 2 Phase 6 Suffix Rules";
      }
    }

    setItems(list);
    setSessionTitle(title);
    setSessionIsOfficial40(isOfficial40);
    setIndex(0);
    setScores([]);
    setCardRevealed(false);
    setPhase("active");
  };

  const playAudio = (url?: string) => {
    if (!url) return;
    const a = audioRef.current ?? new Audio();
    audioRef.current = a;
    a.src = resolveVoiceAudioUrl(url);
    a.play().catch(() => {});
  };

  const record = (ok: boolean) => {
    const next = [...scores, ok];
    setScores(next);
    setCardRevealed(false);
    if (index + 1 >= items.length) {
      setPhase("results");
    } else {
      setIndex((i) => i + 1);
    }
  };

  const cur = items[index];
  const curIsCard = cur?.kind === "card";
  const curCanToggleButtons = cur?.kind === "screening" || cur?.kind === "word" || cur?.kind === "suffix";
  const curAudioUrl = cur ? getItemAudioUrl(cur) : undefined;

  const getStartButtonLabel = (): string => {
    if (activeYear === 0) {
      const noun = recMode === "cards" ? "Flashcards" : recMode === "tricky" ? "Tricky Words" : "Phonics";
      return `Start ${noun}`;
    }
    if (activeYear === 1) {
      if (isY1Screening) return "Start Phonics Check";
      if (y1P5Sub === "cards") return "Start Flashcards";
      if (y1P5Sub === "tricky") return "Start Tricky Words";
      return "Start Phase 5";
    }
    if (y2Mode === "rules") return "Start Suffix Rules";
    if (y2Mode === "fluency") return "Start Fluency Words";
    return "Start Suffixes";
  };

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      {phase === "start" && (
        <section
          className="card card--rainbow card--start start-screen blast-start-card"
          aria-label={getStartTitle()}
        >
          <PageHeader
            left={
              embedded && onExit ? (
                <button type="button" className="back-link back-link--btn" onClick={onExit}>
                  ← {theme.label}
                </button>
              ) : !isInstalled ? (
                <a className="back-link" href="/english/">← All Years</a>
              ) : undefined
            }
          />

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">{getStartTitle()}</h1>
              <p className="subtitle">{getStartSubtitle()}</p>
            </div>

            <div className="blast-controls-col">
              {fixedYear === undefined && (
                <div className="topic-grid topic-grid--3" role="radiogroup" aria-label="Choose year group">
                  {([0, 1, 2] as const).map((y) => {
                    const active = activeYear === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`chip${active ? " chip--active" : ""}`}
                        style={
                          active
                            ? {
                                backgroundColor: YEAR_THEME[y].accent,
                                borderColor: YEAR_THEME[y].accent,
                                color: "#FFFFFF",
                              }
                            : undefined
                        }
                        onClick={() => setActiveYear(y)}
                      >
                        {YEAR_THEME[y].label}
                      </button>
                    );
                  })}
                </div>
              )}

              {activeYear === 0 && (
                <>
                  <div className="mode-toggle mode-toggle--three" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={recMode === "words"}
                      className={`mode-btn${recMode === "words" ? " mode-btn--active" : ""}`}
                      style={recMode === "words" ? activeModeStyle : undefined}
                      onClick={() => setRecMode("words")}
                    >
                      Words
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={recMode === "tricky"}
                      className={`mode-btn${recMode === "tricky" ? " mode-btn--active" : ""}`}
                      style={recMode === "tricky" ? activeModeStyle : undefined}
                      onClick={() => setRecMode("tricky")}
                    >
                      Tricky Words
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={recMode === "cards"}
                      className={`mode-btn${recMode === "cards" ? " mode-btn--active" : ""}`}
                      style={recMode === "cards" ? activeModeStyle : undefined}
                      onClick={() => setRecMode("cards")}
                    >
                      Flashcards
                    </button>
                  </div>

                  <div className="tab-panel-slot tab-panel-slot--md">
                    <div className="topic-grid topic-grid--4" role="group" aria-label="Choose Reception phase">
                      {([
                        ["all", "All (2–4)"],
                        [2, "Phase 2"],
                        [3, "Phase 3"],
                        [4, "Phase 4"],
                      ] as const).map(([val, label]) => (
                        <button
                          key={String(val)}
                          type="button"
                          className={`chip${recPhase === val ? " chip--active" : ""}`}
                          style={recPhase === val ? activeChipStyle : undefined}
                          onClick={() => setRecPhase(val)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {recMode === "words" && (
                      <button
                        type="button"
                        className={`chip${showButtons ? " chip--active" : ""}`}
                        style={{ alignSelf: "center" }}
                        onClick={() => setShowButtons((b) => !b)}
                      >
                        Sound buttons: {showButtons ? "On" : "Off"}
                      </button>
                    )}
                  </div>
                </>
              )}

              {activeYear === 1 && (
                <>
                  <div className="mode-toggle mode-toggle--three" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y1Mode === "phase5"}
                      className={`mode-btn${y1Mode === "phase5" ? " mode-btn--active" : ""}`}
                      style={y1Mode === "phase5" ? activeModeStyle : undefined}
                      onClick={() => setY1Mode("phase5")}
                    >
                      Phase 5
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y1Mode === "check"}
                      className={`mode-btn${y1Mode === "check" ? " mode-btn--active" : ""}`}
                      style={y1Mode === "check" ? activeModeStyle : undefined}
                      onClick={() => setY1Mode("check")}
                    >
                      Screening (40)
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y1Mode === "practice"}
                      className={`mode-btn${y1Mode === "practice" ? " mode-btn--active" : ""}`}
                      style={y1Mode === "practice" ? activeModeStyle : undefined}
                      onClick={() => setY1Mode("practice")}
                    >
                      Quick 10
                    </button>
                  </div>

                  <div className="tab-panel-slot tab-panel-slot--md">
                    {y1Mode === "phase5" ? (
                      <div className="topic-grid topic-grid--4" role="group" aria-label="Phase 5 practice">
                        <button
                          type="button"
                          className={`chip${y1P5Sub === "words" ? " chip--orange" : ""}`}
                          onClick={() => setY1P5Sub("words")}
                        >
                          Phase 5 Words
                        </button>
                        <button
                          type="button"
                          className={`chip${y1P5Sub === "tricky" ? " chip--orange" : ""}`}
                          onClick={() => setY1P5Sub("tricky")}
                        >
                          Tricky Words
                        </button>
                        <button
                          type="button"
                          className={`chip${y1P5Sub === "cards" ? " chip--orange" : ""}`}
                          onClick={() => setY1P5Sub("cards")}
                        >
                          GPC Flashcards
                        </button>
                        <button
                          type="button"
                          className={`chip${showButtons ? " chip--active" : ""}`}
                          onClick={() => setShowButtons((b) => !b)}
                        >
                          Sound buttons: {showButtons ? "On" : "Off"}
                        </button>
                      </div>
                    ) : (
                      <div className="topic-grid topic-grid--3">
                        <button
                          type="button"
                          className={`chip${screeningYear === 2025 ? " chip--orange" : ""}`}
                          onClick={() => setScreeningYear(2025)}
                        >
                          2025 Official
                        </button>
                        <button
                          type="button"
                          className={`chip${screeningYear === 2024 ? " chip--orange" : ""}`}
                          onClick={() => setScreeningYear(2024)}
                        >
                          2024 Official
                        </button>
                        <button
                          type="button"
                          className={`chip${showButtons ? " chip--active" : ""}`}
                          onClick={() => setShowButtons((b) => !b)}
                        >
                          Sound buttons: {showButtons ? "On" : "Off"}
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}

              {activeYear === 2 && (
                <>
                  <div className="mode-toggle mode-toggle--three" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y2Mode === "suffixes"}
                      className={`mode-btn${y2Mode === "suffixes" ? " mode-btn--active" : ""}`}
                      style={y2Mode === "suffixes" ? activeModeStyle : undefined}
                      onClick={() => setY2Mode("suffixes")}
                    >
                      Suffixes
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y2Mode === "fluency"}
                      className={`mode-btn${y2Mode === "fluency" ? " mode-btn--active" : ""}`}
                      style={y2Mode === "fluency" ? activeModeStyle : undefined}
                      onClick={() => setY2Mode("fluency")}
                    >
                      Fluency
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={y2Mode === "rules"}
                      className={`mode-btn${y2Mode === "rules" ? " mode-btn--active" : ""}`}
                      style={y2Mode === "rules" ? activeModeStyle : undefined}
                      onClick={() => setY2Mode("rules")}
                    >
                      Suffix Rules
                    </button>
                  </div>

                  <div className="tab-panel-slot tab-panel-slot--md">
                    {y2Mode === "suffixes" && (
                      <>
                        <div className="topic-grid topic-grid--4" role="group" aria-label="Suffix group">
                          {([
                            ["all", "All Suffixes"],
                            ["ed_ing", "-ed / -ing"],
                            ["er_est", "-er / -est"],
                            ["ful_less_ly", "-ful / -less / -ly"],
                          ] as const).map(([val, label]) => (
                            <button
                              key={val}
                              type="button"
                              className={`chip${y2SuffixFilter === val ? " chip--active" : ""}`}
                              style={y2SuffixFilter === val ? activeChipStyle : undefined}
                              onClick={() => setY2SuffixFilter(val)}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          className={`chip${showButtons ? " chip--active" : ""}`}
                          style={{ alignSelf: "center" }}
                          onClick={() => setShowButtons((b) => !b)}
                        >
                          Breakdown: {showButtons ? "On" : "Off"}
                        </button>
                      </>
                    )}

                    {y2Mode === "fluency" && (
                      <button
                        type="button"
                        className={`chip${showButtons ? " chip--active" : ""}`}
                        style={{ alignSelf: "center" }}
                        onClick={() => setShowButtons((b) => !b)}
                      >
                        Sound buttons: {showButtons ? "On" : "Off"}
                      </button>
                    )}

                    {y2Mode === "rules" && (
                      <p className="tab-panel-note">
                        Learn doubling, drop-e &amp; y-to-i suffix rules
                      </p>
                    )}
                  </div>
                </>
              )}

              <button
                type="button"
                className="btn-primary"
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                {getStartButtonLabel()}
              </button>

              <div className="sub-actions-row">
                <a className="sub-chip tv-hub-link" href="/tv/?join=1&app=phonics">
                  📺 TV
                </a>
              </div>

              {!embedded && (
                <InstallShareRow
                  isInstalled={isInstalled}
                  canPromptInstall={canPromptInstall}
                  showIosInstallHint={showIosInstallHint}
                  onInstall={() => void promptInstall()}
                  onShare={() => void handleShare()}
                  copied={copied}
                />
              )}
            </div>
          </div>

          {isY1Screening && (
            <p className="hub-footer-note">
              2024–2025 checks: © Crown copyright (STA / GOV.UK) • Open Government Licence v3.0
            </p>
          )}
        </section>
      )}

      {phase === "active" && cur && (
        <section
          className="card card--rainbow phonics-card"
          aria-label={`${curIsCard ? "Card" : "Word"} ${index + 1} of ${items.length}`}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
            <span className="q-label">{curIsCard ? "Card" : "Word"} {index + 1}/{items.length}</span>
            <div className="top-right">
              {curCanToggleButtons && (
                <button
                  type="button"
                  className={`sub-chip${showButtons ? " sub-chip--active" : ""}`}
                  onClick={() => setShowButtons((b) => !b)}
                  aria-label={cur.kind === "suffix" ? "Toggle root and suffix breakdown" : "Toggle sound buttons"}
                >
                  {cur.kind === "suffix" ? "a+b" : "• —"}
                </button>
              )}
              <A11yBar allowReadAloud={false} />
            </div>
          </div>

          <div className="phonics-stage">
            <div className="phonics-kind-pill">
              {cur.kind === "screening" && (
                <>
                  <span className={`badge${cur.data.isAlien ? " badge--orange" : " badge--teal"}`}>
                    {cur.data.isAlien ? "👾 Alien Word (not real)" : "✓ Real Word"}
                  </span>
                  <span className="pill">Section {cur.data.section}</span>
                </>
              )}
              {cur.kind === "word" && (
                <>
                  <span className="badge badge--teal">Phase {cur.data.phase}</span>
                  {cur.data.pattern && <span className="pill">{cur.data.pattern}</span>}
                </>
              )}
              {cur.kind === "tricky" && (
                <>
                  <span className="badge badge--orange">Tricky Word</span>
                  <span className="pill">Phase {cur.data.phase}</span>
                </>
              )}
              {cur.kind === "card" && (
                <>
                  <span className="badge badge--teal">{cur.data.category}</span>
                  <span className="pill">Phase {cur.data.phase}</span>
                </>
              )}
              {cur.kind === "suffix" && (
                <>
                  <span className="badge badge--orange">Suffix -{cur.data.suffix}</span>
                  <span className="pill">Phase 6</span>
                </>
              )}
            </div>

            {cur.kind === "screening" && cur.data.isAlien && (
              <AlienSvg variant={cur.data.alienVariant ?? 0} />
            )}

            {cur.kind === "screening" && (
              <SoundWord
                word={cur.data.word}
                graphemes={cur.data.graphemes}
                showButtons={showButtons}
              />
            )}
            {cur.kind === "word" && (
              <SoundWord
                word={cur.data.word}
                graphemes={cur.data.graphemes}
                showButtons={showButtons}
              />
            )}
            {cur.kind === "tricky" && <TrickyWordDisplay word={cur.data.word} />}
            {cur.kind === "suffix" && (
              <SuffixWordDisplay entry={cur.data} showBreakdown={showButtons} />
            )}
            {cur.kind === "card" && (
              <FlashcardDisplay
                card={cur.data}
                revealed={cardRevealed}
                onToggleReveal={() => setCardRevealed((r) => !r)}
                onPlayExample={playAudio}
              />
            )}

            {curAudioUrl && (
              <button type="button" className="sub-chip" onClick={() => playAudio(curAudioUrl)}>
                {cur.kind === "screening" ? "🔊 Hear real word" : "🔊 Hear word"}
              </button>
            )}
          </div>

          <div className="phonics-score-row">
            <button type="button" className="btn-secondary phonics-btn-bad" onClick={() => record(false)}>
              ✗ Tricky
            </button>
            <button type="button" className="btn-primary btn-primary--mint" style={{ maxWidth: "none" }} onClick={() => record(true)}>
              ✓ Got it!
            </button>
          </div>
        </section>
      )}

      {phase === "results" && (() => {
        const correctCount = scores.filter(Boolean).length;
        const total = items.length;
        const passGuide = sessionIsOfficial40
          ? correctCount >= 32
            ? "Expected standard (32+/40 guide)"
            : "Keep practising (<32/40 guide)"
          : `${Math.round((correctCount / total) * 100)}%`;
        return (
          <section className="card card--rainbow card--results" aria-label="Phonics Results">
            <div className="results-header">
              <span className="badge badge--orange">{sessionTitle}</span>
              <div className="score-ring">
                <span className="score-main">{correctCount}</span>
                <span className="score-total">/ {total}</span>
              </div>
              <span className="pill pill--mint">{passGuide}</span>
            </div>

            <div className="results-list" role="list">
              {items.map((item, i) => {
                const label = getItemLabel(item);
                const isAlien = item.kind === "screening" && item.data.isAlien;
                return (
                  <div
                    key={`${label}-${i}`}
                    role="listitem"
                    className={`result-row ${scores[i] ? "result-row--correct" : "result-row--wrong"}`}
                  >
                    <span className="result-num">{i + 1}</span>
                    <span className="result-target">
                      {label} {isAlien ? "👾" : ""}
                    </span>
                    <span className={`result-status ${scores[i] ? "result-status--ok" : "result-status--bad"}`}>
                      {scores[i] ? "✓" : "✗"}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="results-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
                🖨 Print Certificate
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }}
                onClick={() => setPhase("start")}
              >
                Back to Start
              </button>
            </div>

            {showCert && (
              <CertificateModal
                title={sessionTitle}
                scoreText={`${correctCount} / ${total}`}
                subtitle={passGuide}
                onClose={() => setShowCert(false)}
              />
            )}
          </section>
        );
      })()}
    </main>
  );
}
