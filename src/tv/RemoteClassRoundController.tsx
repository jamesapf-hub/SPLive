import { useEffect, useRef, useState } from "react";
import { BLAST_YEARS, BLAST_YEAR_META, type BlastYear } from "../daily/blastBuilder";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import { PageHeader } from "../shared/PageHeader";
import { resolveVoiceAudioUrl } from "../shared/voice";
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
import {
  MORNING_STARTER_PRESETS,
  resolveStarterYear,
  type MorningStarterPreset,
} from "./morningStarters";
import type { ClientToServerMsg, TvScreenState, TvTableScore } from "./protocol";

interface RemoteClassRoundControllerProps {
  send?: (msg: ClientToServerMsg) => boolean;
  localMode?: boolean;
  onExit: () => void;
}

type Phase = "setup" | "active" | "results";
type ScoringMode = "none" | "class" | "tables";

const TIMER_OPTIONS = [0, 10, 15, 30] as const;
const COUNT_OPTIONS = [5, 10, 15] as const;

export function RemoteClassRoundController({
  send,
  localMode = false,
  onExit,
}: RemoteClassRoundControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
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
    if (phase === "setup") {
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
    if (override) {
      setYear(targetYear);
      setTopic(targetTopic);
      setQuestionCount(targetCount);
      setTimerSec(targetTimer);
      setScoringMode(targetScoring);
      setAutoAudio(Boolean(override.autoAudio));
    }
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

  const launchMorningStarter = (preset: MorningStarterPreset) => {
    const targetYear = resolveStarterYear(preset, year);
    startRound({
      year: targetYear,
      topic: preset.topic,
      count: preset.questionCount,
      timer: preset.timerSec,
      scoring: preset.scoringMode,
      autoAudio: preset.autoAudio,
    });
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

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card tv-group-card" aria-label="Class Round setup">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Back
            </button>
          }
        />
        <div className="tv-setup-body">
          <h2 className="title">🏫 Class Round</h2>
          <p className="subtitle">
            Big whiteboard questions with optional countdown timer, reveal button, and team scores.
          </p>

          <div className="blast-controls-col" style={{ maxWidth: 520 }}>
            <div style={{ width: "100%", textAlign: "left" }}>
              <p style={{ margin: "0 0 6px", fontSize: "0.78rem", fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                ⚡ 1-Tap 5-Min Morning Starters
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
                {MORNING_STARTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="sub-chip"
                    style={{ justifyContent: "flex-start", textAlign: "left", padding: "9px 11px", fontWeight: 700 }}
                    onClick={() => launchMorningStarter(preset)}
                    title={preset.description}
                  >
                    {preset.emoji} {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="topic-grid topic-grid--7">
              {BLAST_YEARS.map((y) => {
                const meta = BLAST_YEAR_META[y];
                const active = year === y;
                return (
                  <button
                    key={y}
                    type="button"
                    className={`chip${active ? " chip--active" : ""}`}
                    style={active ? { backgroundColor: meta.accent, borderColor: meta.accent } : undefined}
                    onClick={() => selectYear(y)}
                  >
                    {y === 0 ? "R" : `Y${y}`}
                  </button>
                );
              })}
            </div>

            <div className="tv-scoreboard-wrap" role="tablist" aria-label="Choose topic">
              {validTopics.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={topic === t.id}
                  className={`chip${topic === t.id ? " chip--active" : ""}`}
                  onClick={() => setTopic(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mode-toggle mode-toggle--three" role="tablist" aria-label="Number of questions">
              {COUNT_OPTIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="tab"
                  aria-selected={questionCount === c}
                  className={`mode-btn${questionCount === c ? " mode-btn--active" : ""}`}
                  onClick={() => setQuestionCount(c)}
                >
                  {c} Qs
                </button>
              ))}
            </div>

            <div className="mode-toggle" role="tablist" aria-label="Countdown timer" style={{ gridTemplateColumns: "repeat(4, minmax(0, 1fr))" }}>
              {TIMER_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  role="tab"
                  aria-selected={timerSec === sec}
                  className={`mode-btn${timerSec === sec ? " mode-btn--active" : ""}`}
                  onClick={() => setTimerSec(sec)}
                >
                  {sec === 0 ? "No timer" : `${sec}s`}
                </button>
              ))}
            </div>

            <div className="mode-toggle mode-toggle--three" role="tablist" aria-label="Scoring mode">
              {(
                [
                  ["none", "No score"],
                  ["class", "Class pts"],
                  ["tables", "4 Tables"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={scoringMode === m}
                  className={`mode-btn${scoringMode === m ? " mode-btn--active" : ""}`}
                  onClick={() => setScoringMode(m)}
                >
                  {label}
                </button>
              ))}
            </div>

            <button type="button" className="btn-primary" style={{ maxWidth: "none" }} onClick={() => startRound()}>
              Start Class Round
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
