import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BLAST_YEARS, BLAST_YEAR_META, type BlastYear } from "../daily/blastBuilder";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import { IconTileGrid, type IconTileItem } from "../shared/IconTileGrid";
import { PageHeader } from "../shared/PageHeader";
import type { TileIconName } from "../shared/TileIcon";
import { resolveVoiceAudioUrl } from "../shared/voice";
import { YEAR_THEME } from "../shared/yearMeta";
import { speakSentence, speakWord, stopSpeaking } from "../words/lib/speech";
import { TvGroupScreens } from "./TvGroupScreens";
import {
  CLASS_TOPICS,
  DEFAULT_CLASS_TABLES,
  buildClassRoundQuestions,
  getTopicsForYear,
  type ClassRoundTopic,
  type GroupQuestionItem,
} from "./groupQuiz";
import type { ClientToServerMsg, TvScreenState, TvTableScore } from "./protocol";

interface RemoteClassRoundControllerProps {
  send?: (msg: ClientToServerMsg) => boolean;
  localMode?: boolean;
  onExit: () => void;
}

type Phase = "years" | "setup" | "active" | "results";
type ScoringMode = "none" | "class" | "tables";

const TIMER_OPTIONS = [0, 10, 15, 30] as const;
const COUNT_OPTIONS = [5, 10, 15] as const;
const SCORING_OPTIONS: readonly ScoringMode[] = ["none", "class", "tables"];

const CLASS_YEAR_SUMMARIES: Record<BlastYear, string> = {
  0: "Blast, Quick Maths & Phonics",
  1: "Blast, Quick Maths & Phonics",
  2: "Blast, Tables, Phonics & SPaG",
  3: "Blast, Tables, Maths & SPaG",
  4: "Blast, Tables, Maths & SPaG",
  5: "Blast, Tables, Maths & SPaG",
  6: "Blast, Tables, SPaG & Dictation",
};

const TOPIC_TILE_META: Record<
  ClassRoundTopic,
  { icon: TileIconName; sub: string; accent: string; bg: string; border: string; autoAudio?: boolean }
> = {
  blast: {
    icon: "bolt",
    sub: "Mixed maths & English",
    accent: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  times_tables: {
    icon: "multiply",
    sub: "Quick-fire multiplication",
    accent: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  quick_maths: {
    icon: "plus",
    sub: "Visual bonds, coins & clocks",
    accent: "#0284C7",
    bg: "#F0F9FF",
    border: "#BAE6FD",
  },
  phonics: {
    icon: "sound",
    sub: "Sound-button flashcards",
    accent: "#EA580C",
    bg: "#FFF7ED",
    border: "#FED7AA",
    autoAudio: true,
  },
  spag: {
    icon: "pen",
    sub: "Grammar & punctuation",
    accent: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  friday_dictation: {
    icon: "book",
    sub: "Read-aloud spelling list",
    accent: "#7C3AED",
    bg: "#F5F3FF",
    border: "#DDD6FE",
    autoAudio: true,
  },
  gps: {
    icon: "paper",
    sub: "KS2 SATs grammar & spelling",
    accent: "#0D9488",
    bg: "#F0FDFA",
    border: "#99F6E4",
  },
};

export function RemoteClassRoundController({
  send,
  localMode = false,
  onExit,
}: RemoteClassRoundControllerProps) {
  const [phase, setPhase] = useState<Phase>("years");
  const [year, setYear] = useState<BlastYear>(4);
  const [topic, setTopic] = useState<ClassRoundTopic>("times_tables");
  const [questionCount, setQuestionCount] = useState<(typeof COUNT_OPTIONS)[number]>(10);
  const [timerSec, setTimerSec] = useState<(typeof TIMER_OPTIONS)[number]>(15);
  const [scoringMode, setScoringMode] = useState<ScoringMode>("tables");
  const [autoAudio, setAutoAudio] = useState(false);

  const [questions, setQuestions] = useState<GroupQuestionItem[]>([]);
  const [index, setIndex] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [classCorrect, setClassCorrect] = useState(0);
  const [tableScores, setTableScores] = useState<TvTableScore[]>(() =>
    DEFAULT_CLASS_TABLES.map((t) => ({ ...t }))
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const cur = questions[index];
  const yearLabel = BLAST_YEAR_META[year].label;
  const topicLabel = CLASS_TOPICS.find((t) => t.id === topic)?.label ?? "Class Round";
  const validTopics = getTopicsForYear(year);

  const selectYear = (nextYear: BlastYear) => {
    setYear(nextYear);
    const allowed = getTopicsForYear(nextYear);
    if (!allowed.some((t) => t.id === topic)) {
      setTopic(allowed[0]?.id ?? "blast");
    }
  };

  useEffect(() => {
    if (phase !== "active" || timerSec === 0 || paused || revealed || remainingSec <= 0) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setRemainingSec((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, phase, remainingSec, revealed, timerSec]);

  const currentScreen: TvScreenState | null =
    phase === "active" && cur
      ? {
          kind: "class_question",
          yearLabel,
          topicLabel,
          questionNumber: index + 1,
          totalQuestions: questions.length,
          question: cur.payload,
          timerSec,
          remainingSec,
          revealed,
          scoringMode,
          classCorrect,
          tableScores,
        }
      : phase === "results"
        ? {
            kind: "class_results",
            yearLabel,
            topicLabel,
            totalQuestions: questions.length,
            scoringMode,
            classCorrect,
            tableScores,
          }
        : null;

  useEffect(() => {
    if (localMode || !send) return;
    if (phase === "years" || phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (currentScreen) {
      send({ type: "state", state: currentScreen });
    }
  }, [currentScreen, localMode, phase, send]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const startRound = (override?: {
    year: BlastYear;
    topic: ClassRoundTopic;
    count: (typeof COUNT_OPTIONS)[number];
    timer: (typeof TIMER_OPTIONS)[number];
    scoring: ScoringMode;
    autoAudio?: boolean;
  }) => {
    const targetYear = override ? override.year : year;
    const targetTopic = override ? override.topic : topic;
    const targetCount = override ? override.count : questionCount;
    const targetTimer = override ? override.timer : timerSec;
    const targetScoring = override ? override.scoring : scoringMode;
    const targetAutoAudio = override
      ? Boolean(override.autoAudio)
      : Boolean(TOPIC_TILE_META[targetTopic].autoAudio);
    if (override) {
      setYear(targetYear);
      setTopic(targetTopic);
      setQuestionCount(targetCount);
      setTimerSec(targetTimer);
      setScoringMode(targetScoring);
    }
    setAutoAudio(targetAutoAudio);
    const generated = buildClassRoundQuestions(targetYear, targetTopic, targetCount);
    setQuestions(generated);
    setIndex(0);
    setRemainingSec(targetTimer);
    setPaused(false);
    setRevealed(false);
    setClassCorrect(0);
    setTableScores(DEFAULT_CLASS_TABLES.map((t) => ({ ...t })));
    setPhase("active");
  };

  const cycleCount = () => {
    const idx = COUNT_OPTIONS.indexOf(questionCount);
    setQuestionCount(COUNT_OPTIONS[(idx + 1) % COUNT_OPTIONS.length]);
  };

  const cycleTimer = () => {
    const idx = TIMER_OPTIONS.indexOf(timerSec);
    setTimerSec(TIMER_OPTIONS[(idx + 1) % TIMER_OPTIONS.length]);
  };

  const cycleScoring = () => {
    const idx = SCORING_OPTIONS.indexOf(scoringMode);
    setScoringMode(SCORING_OPTIONS[(idx + 1) % SCORING_OPTIONS.length]);
  };

  const nextQuestion = () => {
    stopSpeaking();
    if (index + 1 >= questions.length) {
      setPhase("results");
      return;
    }
    setIndex((i) => i + 1);
    setRemainingSec(timerSec);
    setPaused(false);
    setRevealed(false);
  };

  const awardTable = (tableId: string) => {
    setTableScores((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, score: t.score + 1 } : t))
    );
  };

  useEffect(() => {
    if (phase !== "active" || !autoAudio || !cur) return;
    if (!cur.audioUrl && !cur.audioWordId) return;
    const id = window.setTimeout(() => {
      if (cur.audioUrl) {
        if (!localMode && send) send({ type: "audio", action: "url", url: cur.audioUrl });
        else {
          const audio = audioRef.current ?? new Audio();
          audioRef.current = audio;
          audio.src = resolveVoiceAudioUrl(cur.audioUrl);
          audio.play().catch(() => {});
        }
      } else if (cur.audioWordId) {
        if (!localMode && send) send({ type: "audio", action: "word", wordId: cur.audioWord });
        else speakWord(cur.audioWordId, false);
      }
    }, 350);
    return () => window.clearTimeout(id);
  }, [autoAudio, cur, index, localMode, phase, send]);

  const playQuestionAudio = () => {
    if (!cur) return;
    if (cur.audioUrl) {
      if (!localMode && send) {
        send({ type: "audio", action: "url", url: cur.audioUrl });
      } else {
        const audio = audioRef.current ?? new Audio();
        audioRef.current = audio;
        audio.src = resolveVoiceAudioUrl(cur.audioUrl);
        audio.play().catch(() => {});
      }
      return;
    }
    if (cur.audioWordId) {
      if (!localMode && send) {
        send({ type: "audio", action: "word", wordId: cur.audioWord });
      } else {
        speakWord(cur.audioWordId, false);
      }
    }
  };

  const playSentenceAudio = () => {
    if (!cur?.audioWordId) return;
    if (!localMode && send) {
      send({ type: "audio", action: "sentence", wordId: cur.audioWordId });
    } else {
      speakSentence(cur.audioWordId);
    }
  };

  if (phase === "years") {
    return (
      <section className="card card--rainbow card--wide start-screen" aria-label="Class Round year groups">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Back
            </button>
          }
        />

        <h1 className="title">Class Round</h1>
        <p className="subtitle">Pick your year group.</p>

        <div className="hub-grid hub-grid--seven">
          {BLAST_YEARS.map((y) => {
            const theme = YEAR_THEME[y];
            const tileStyle = {
              borderColor: theme.border,
              backgroundColor: theme.bg,
              "--blast-hover": theme.accent,
            } as CSSProperties;
            return (
              <button
                key={y}
                type="button"
                className="hub-card hub-card--blast-year hub-card--btn"
                style={tileStyle}
                onClick={() => {
                  selectYear(y);
                  setPhase("setup");
                }}
              >
                <span
                  className="hub-card-title hub-card-title--blast-year"
                  style={{ color: theme.accent }}
                >
                  {theme.label}
                </span>
                <span className="hub-card-sub">{CLASS_YEAR_SUMMARIES[y]}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (phase === "setup") {
    const topicTiles: IconTileItem[] = validTopics.map((t) => {
      const meta = TOPIC_TILE_META[t.id];
      return {
        id: t.id,
        title: t.label,
        sub: meta.sub,
        icon: meta.icon,
        accent: meta.accent,
        bg: meta.bg,
        border: meta.border,
        onClick: () =>
          startRound({
            year,
            topic: t.id,
            count: questionCount,
            timer: timerSec,
            scoring: scoringMode,
            autoAudio: meta.autoAudio,
          }),
      };
    });

    const timerLabel = timerSec === 0 ? "No timer" : `${timerSec}s timer`;
    const scoringLabel =
      scoringMode === "none" ? "No score" : scoringMode === "class" ? "Class pts" : "4 Tables";

    return (
      <section
        className="card card--rainbow card--wide start-screen"
        aria-label={`${yearLabel} Class Round topics`}
      >
        <PageHeader
          left={
            <button
              type="button"
              className="back-link back-link--btn"
              onClick={() => setPhase("years")}
            >
              ← All Years
            </button>
          }
        />

        <h1 className="title">{yearLabel} Class Round</h1>
        <p className="subtitle">Tap a topic to start on the board.</p>

        <IconTileGrid ariaLabel={`Choose ${yearLabel} Class Round topic`} items={topicTiles} />

        <div className="hub-footer-controls" style={{ maxWidth: 420 }}>
          <div className="tv-class-settings-row">
            <button
              type="button"
              className="blast-action-btn blast-action-btn--share"
              aria-label={`Questions per round: ${questionCount}. Tap to change.`}
              onClick={cycleCount}
            >
              {questionCount} Qs
            </button>
            <button
              type="button"
              className="blast-action-btn blast-action-btn--share"
              aria-label={`Timer setting: ${timerLabel}. Tap to change.`}
              onClick={cycleTimer}
            >
              {timerLabel}
            </button>
            <button
              type="button"
              className="blast-action-btn blast-action-btn--share"
              aria-label={`Scoring mode: ${scoringLabel}. Tap to change.`}
              onClick={cycleScoring}
            >
              {scoringLabel}
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === "active" && cur && currentScreen) {
    const isLast = index + 1 >= questions.length;
    const hasAudio = Boolean(cur.audioUrl || cur.audioWordId);

    return (
      <div className="tv-local-controls" style={{ width: "100%" }}>
        {localMode && <TvGroupScreens screen={currentScreen} compact />}

        <section className="card card--rainbow tv-group-card tv-group-card--compact" style={{ width: "100%" }}>
          {!localMode && (
            <>
              <div className="top-bar" style={{ width: "100%" }}>
                <span className="pill pill--soft">
                  {yearLabel} • {topicLabel}
                </span>
                <span className="q-label">
                  Q{index + 1}/{questions.length}
                </span>
                <button type="button" className="tv-mini-btn" onClick={() => setPhase("setup")}>
                  Quit
                </button>
              </div>
              <div className="tv-teacher-peek">
                <div style={{ fontSize: "0.75rem", fontWeight: 800, textTransform: "uppercase", color: "var(--ink-muted)" }}>
                  Teacher Preview (hidden on board)
                </div>
                <div style={{ fontWeight: 800, marginTop: 4 }}>
                  <MathDisplay text={cur.payload.prompt} />
                </div>
                <div style={{ color: "#059669", fontWeight: 900, marginTop: 6 }}>
                  Answer: <MathDisplay text={cur.payload.expectedAnswer} />
                </div>
                {cur.payload.explanation && (
                  <p className="y6-explanation" style={{ marginTop: 4 }}>
                    <MathDisplay text={cur.payload.explanation} />
                  </p>
                )}
              </div>
            </>
          )}

          <div className="tv-local-action-row">
            {timerSec > 0 && !revealed && (
              <button type="button" className="btn-secondary" onClick={() => setPaused((p) => !p)}>
                {paused ? "▶ Resume" : `⏸ Pause (${remainingSec}s)`}
              </button>
            )}
            {hasAudio && (
              <button type="button" className="btn-secondary" onClick={playQuestionAudio}>
                🔊 {localMode ? "Hear word" : "Play on TV"}
              </button>
            )}
            {cur.payload.kind === "spelling" && cur.audioWordId && (
              <button type="button" className="btn-secondary" onClick={playSentenceAudio}>
                🗣️ Sentence
              </button>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={() => setRevealed((r) => !r)}
            >
              {revealed ? "Hide Answer" : "✨ Reveal Answer"}
            </button>
            <button type="button" className="btn-primary btn-primary--mint" onClick={nextQuestion}>
              {isLast ? "Finish Round →" : "Next Q →"}
            </button>
            {localMode && (
              <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
                Quit
              </button>
            )}
          </div>

          {scoringMode === "class" && (
            <div className="tv-local-action-row">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setClassCorrect((c) => c + 1)}
              >
                +1 Class Point ({classCorrect})
              </button>
            </div>
          )}

          {scoringMode === "tables" && (
            <div className="tv-table-grid">
              {tableScores.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="tv-table-btn"
                  style={{ backgroundColor: t.color }}
                  onClick={() => awardTable(t.id)}
                >
                  +1 {t.label} ({t.score})
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="tv-local-controls" style={{ width: "100%" }}>
      {localMode && currentScreen && <TvGroupScreens screen={currentScreen} compact />}
      {!localMode && (
        <section className="card card--rainbow card--start start-screen" style={{ width: "100%" }}>
          <h2 className="title">Class Round Finished!</h2>
          <p className="subtitle">
            {scoringMode === "class"
              ? `Total Class Points: ${classCorrect}`
              : "Check the board for the final scoreboard."}
          </p>
        </section>
      )}
      <div className="tv-local-action-row">
        <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
          Change Setup
        </button>
        <button type="button" className="btn-primary" onClick={() => startRound()}>
          New Round
        </button>
        <button type="button" className="btn-secondary" onClick={onExit}>
          Done
        </button>
      </div>
    </div>
  );
}
