import { useEffect, useRef, useState } from "react";
import { BLAST_YEARS, BLAST_YEAR_META, type BlastYear } from "../daily/blastBuilder";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import { PageHeader } from "../shared/PageHeader";
import { resolveVoiceAudioUrl } from "../shared/voice";
import { speakSentence, speakWord, stopSpeaking } from "../words/lib/speech";
import { TvGroupScreens } from "./TvGroupScreens";
import {
  FAMILY_AVATARS,
  MAX_FAMILY_PLAYERS,
  MIN_FAMILY_PLAYERS,
  buildFamilyTurnQueue,
  checkGroupAnswer,
  type FamilyPlayerConfig,
  type FamilyTurn,
} from "./groupQuiz";
import type { ClientToServerMsg, TvFamilyPlayer, TvScreenState } from "./protocol";

interface RemoteFamilyControllerProps {
  send?: (msg: ClientToServerMsg) => boolean;
  localMode?: boolean;
  onExit: () => void;
}

type Phase = "setup" | "handoff" | "active" | "results";
const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

function makePlayer(idx: number, year: BlastYear): FamilyPlayerConfig {
  const avatar = FAMILY_AVATARS[idx % FAMILY_AVATARS.length];
  return {
    id: `p-${idx}-${avatar.name.toLowerCase()}`,
    emoji: avatar.emoji,
    name: avatar.name,
    year,
  };
}

function toTvPlayers(
  players: readonly FamilyPlayerConfig[],
  scores: Record<string, number>,
  turns: Record<string, number>
): TvFamilyPlayer[] {
  return players.map((p) => ({
    id: p.id,
    emoji: p.emoji,
    name: p.name,
    year: p.year,
    yearLabel: BLAST_YEAR_META[p.year].label,
    accent: BLAST_YEAR_META[p.year].accent,
    score: scores[p.id] ?? 0,
    turns: turns[p.id] ?? 0,
  }));
}

export function RemoteFamilyController({
  send,
  localMode = false,
  onExit,
}: RemoteFamilyControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [players, setPlayers] = useState<FamilyPlayerConfig[]>(() => [
    makePlayer(0, 2),
    makePlayer(1, 5),
  ]);
  const [mode, setMode] = useState<"head_to_head" | "coop">("head_to_head");
  const [turnsPerPlayer, setTurnsPerPlayer] = useState<2 | 3 | 5>(3);

  const [queue, setQueue] = useState<FamilyTurn[]>([]);
  const [turnIdx, setTurnIdx] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [turnsTaken, setTurnsTaken] = useState<Record<string, number>>({});
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<{
    correct: boolean;
    expectedAnswer: string;
    explanation?: string;
  } | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentTurn = queue[turnIdx];
  const activeConfig = currentTurn ? players[currentTurn.playerIndex] : players[0];
  const tvPlayers = toTvPlayers(players, scores, turnsTaken);
  const activeTvPlayer = tvPlayers.find((p) => p.id === activeConfig?.id) ?? tvPlayers[0];
  const teamScore = Object.values(scores).reduce((sum, n) => sum + n, 0);
  const teamTotal = queue.length;

  const currentScreen: TvScreenState | null =
    phase === "handoff" && currentTurn && activeTvPlayer
      ? {
          kind: "family_handoff",
          mode,
          roundNumber: currentTurn.roundNumber,
          totalRounds: turnsPerPlayer,
          turnNumber: turnIdx + 1,
          totalTurns: queue.length,
          activePlayer: activeTvPlayer,
          players: tvPlayers,
          teamScore,
          teamTotal,
        }
      : phase === "active" && currentTurn && activeTvPlayer
        ? {
            kind: "family_question",
            mode,
            turnNumber: turnIdx + 1,
            totalTurns: queue.length,
            activePlayer: activeTvPlayer,
            players: tvPlayers,
            teamScore,
            teamTotal,
            question: currentTurn.item.payload,
            inputDisplay: input,
            checked: checked ?? undefined,
          }
        : phase === "results"
          ? {
              kind: "family_results",
              mode,
              players: tvPlayers,
              teamScore,
              teamTotal,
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

  const addPlayer = () => {
    if (players.length >= MAX_FAMILY_PLAYERS) return;
    const used = new Set(players.map((p) => p.name));
    const nextIdx = FAMILY_AVATARS.findIndex((a) => !used.has(a.name));
    const avatarIdx = nextIdx === -1 ? players.length : nextIdx;
    setPlayers((prev) => [...prev, makePlayer(avatarIdx, 3)]);
  };

  const removePlayer = (id: string) => {
    if (players.length <= MIN_FAMILY_PLAYERS) return;
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const setPlayerYear = (id: string, year: BlastYear) => {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, year } : p)));
  };

  const startGame = () => {
    const nextQueue = buildFamilyTurnQueue(players, turnsPerPlayer);
    setQueue(nextQueue);
    setTurnIdx(0);
    setScores({});
    setTurnsTaken({});
    setInput("");
    setChecked(null);
    setPhase("handoff");
  };

  const submitAnswer = (value: string, choiceIndex?: number) => {
    if (!currentTurn || !activeConfig || checked) return;
    const result = checkGroupAnswer(currentTurn.item, value, choiceIndex);
    setChecked(result);
    setTurnsTaken((prev) => ({
      ...prev,
      [activeConfig.id]: (prev[activeConfig.id] ?? 0) + 1,
    }));
    if (result.correct) {
      setScores((prev) => ({
        ...prev,
        [activeConfig.id]: (prev[activeConfig.id] ?? 0) + 1,
      }));
    }
  };

  const nextTurn = () => {
    setInput("");
    setChecked(null);
    stopSpeaking();
    if (turnIdx + 1 >= queue.length) {
      setPhase("results");
    } else {
      setTurnIdx((i) => i + 1);
      setPhase("handoff");
    }
  };

  const triggerSpellingAudio = (action: "word" | "slow" | "sentence") => {
    const item = currentTurn?.item;
    if (!item) return;
    if (!localMode && send) {
      send({
        type: "audio",
        action,
        wordId: action === "sentence" ? item.audioWordId : item.audioWord,
      });
      return;
    }
    if (action === "sentence" && item.audioWordId) {
      speakSentence(item.audioWordId);
    } else if (item.audioWordId) {
      speakWord(item.audioWordId, action === "slow");
    }
  };

  const triggerPhonicsAudio = () => {
    const url = currentTurn?.item.audioUrl;
    if (!url) return;
    if (!localMode && send) {
      send({ type: "audio", action: "url", url });
      return;
    }
    const audio = audioRef.current ?? new Audio();
    audioRef.current = audio;
    audio.src = resolveVoiceAudioUrl(url);
    audio.play().catch(() => {});
  };

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card tv-group-card" aria-label="Family Quiz setup">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Back
            </button>
          }
        />
        <div className="tv-setup-body">
          <h2 className="title">🎉 Family Quiz</h2>
          <p className="subtitle">
            Pick 2–8 players and each person&apos;s Year group. Everyone gets fair questions for their level.
          </p>

          <div className="tv-family-list" role="list" aria-label="Players">
            {players.map((p) => (
              <div key={p.id} className="tv-player-row" role="listitem">
                <div className="tv-player-head">
                  <span className="tv-player-badge">
                    <span aria-hidden="true">{p.emoji}</span>
                    <span>{p.name}</span>
                  </span>
                  {players.length > MIN_FAMILY_PLAYERS && (
                    <button
                      type="button"
                      className="tv-remove-btn"
                      aria-label={`Remove ${p.name}`}
                      onClick={() => removePlayer(p.id)}
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="tv-player-years" role="radiogroup" aria-label={`${p.name} year group`}>
                  {BLAST_YEARS.map((y) => {
                    const active = p.year === y;
                    return (
                      <button
                        key={y}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`tv-year-mini${active ? " tv-year-mini--on" : ""}`}
                        style={active ? { backgroundColor: BLAST_YEAR_META[y].accent } : undefined}
                        onClick={() => setPlayerYear(p.id, y)}
                      >
                        {y === 0 ? "R" : `Y${y}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn-secondary"
            style={{ maxWidth: 320 }}
            disabled={players.length >= MAX_FAMILY_PLAYERS}
            onClick={addPlayer}
          >
            + Add Player ({players.length}/{MAX_FAMILY_PLAYERS})
          </button>

          <div className="blast-controls-col">
            <div className="mode-toggle" role="tablist" aria-label="Game style">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "head_to_head"}
                className={`mode-btn${mode === "head_to_head" ? " mode-btn--active" : ""}`}
                onClick={() => setMode("head_to_head")}
              >
                Friendly Match
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "coop"}
                className={`mode-btn${mode === "coop" ? " mode-btn--active" : ""}`}
                onClick={() => setMode("coop")}
              >
                Family Team
              </button>
            </div>

            <div className="mode-toggle mode-toggle--three" role="tablist" aria-label="Turns per player">
              {([2, 3, 5] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={turnsPerPlayer === t}
                  className={`mode-btn${turnsPerPlayer === t ? " mode-btn--active" : ""}`}
                  onClick={() => setTurnsPerPlayer(t)}
                >
                  {t} turns
                </button>
              ))}
            </div>

            <p className="subtitle" style={{ margin: 0, fontSize: "0.86rem" }}>
              {players.length} players × {turnsPerPlayer} turns = {players.length * turnsPerPlayer} questions
            </p>

            <button type="button" className="btn-primary" style={{ maxWidth: "none" }} onClick={startGame}>
              Start Family Quiz
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === "handoff" && currentScreen) {
    return (
      <div className="tv-local-controls">
        {localMode && <TvGroupScreens screen={currentScreen} compact />}
        {!localMode && (
          <section className="card card--rainbow card--start start-screen" style={{ width: "100%" }}>
            <div className="tv-handoff-stage">
              <span className="tv-handoff-avatar">{activeTvPlayer.emoji}</span>
              <h2 className="tv-handoff-title">Pass to {activeTvPlayer.name}!</h2>
              <span className="pill pill--soft">{activeTvPlayer.yearLabel} Question</span>
            </div>
          </section>
        )}
        <div className="tv-local-action-row">
          <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
            ← Players
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setPhase("active")}
          >
            I&apos;m Ready! Show Question
          </button>
        </div>
      </div>
    );
  }

  if (phase === "active" && currentTurn && currentScreen) {
    const item = currentTurn.item;
    const isLast = turnIdx + 1 >= queue.length;

    return (
      <div className="tv-local-controls">
        {localMode && <TvGroupScreens screen={currentScreen} compact />}

        <section className="card card--rainbow tv-group-card tv-group-card--compact" style={{ width: "100%" }}>
          {!localMode && (
            <div className="top-bar" style={{ width: "100%" }}>
              <span className="pill pill--soft">
                {activeTvPlayer.emoji} {activeTvPlayer.name} • {activeTvPlayer.yearLabel}
              </span>
              <span className="q-label">
                Turn {turnIdx + 1}/{queue.length}
              </span>
              <button type="button" className="tv-mini-btn" onClick={() => setPhase("setup")}>
                Quit
              </button>
            </div>
          )}

          {!localMode && (
            <div className="tv-remote-eq" style={{ textAlign: "center" }}>
              <MathDisplay text={item.payload.prompt} />
            </div>
          )}

          {item.inputMode === "phonics" && (
            <div className="tv-local-controls">
              {item.audioUrl && (
                <button type="button" className="chip" onClick={triggerPhonicsAudio}>
                  🔊 Hear word
                </button>
              )}
              {!checked && (
                <div className="remote-mark-row" style={{ width: "100%", maxWidth: 380 }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => submitAnswer("tricky")}
                  >
                    ✗ Tricky
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-primary--mint"
                    onClick={() => submitAnswer("ok")}
                  >
                    ✓ Got it!
                  </button>
                </div>
              )}
            </div>
          )}

          {item.inputMode === "choice" && item.payload.choices && (
            <div className="y6-choices y6-choices--grid" style={{ width: "100%", maxWidth: 520, margin: "0 auto" }}>
              {item.payload.choices.map((c, cIdx) => {
                const isOk = checked !== null && c === item.payload.expectedAnswer;
                return (
                  <button
                    key={c}
                    type="button"
                    disabled={checked !== null}
                    className={`y6-choice-btn y6-choice-btn--center${isOk ? " gps-choice-btn--ok" : ""}`}
                    onClick={() => submitAnswer(c, cIdx)}
                  >
                    {isOk && <span className="y6-choice-check">✓</span>}
                    <MathDisplay text={c} />
                  </button>
                );
              })}
            </div>
          )}

          {item.inputMode === "number" && checked === null && (
            <div className="y6-keypad" style={{ maxWidth: 290, margin: "0 auto" }}>
              {PAD.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="key-btn y6-key"
                  onClick={() => setInput((v) => (v.length < 5 ? v + d : v))}
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                className="key-btn key-btn--back y6-key"
                onClick={() => setInput((v) => v.slice(0, -1))}
              >
                ⌫
              </button>
              <button
                type="button"
                className="key-btn y6-key"
                onClick={() => setInput((v) => (v.length < 5 ? v + "0" : v))}
              >
                0
              </button>
              <button
                type="button"
                className="key-btn key-btn--enter y6-key"
                disabled={!input.trim()}
                onClick={() => submitAnswer(input)}
              >
                ✓
              </button>
            </div>
          )}

          {item.inputMode === "text" && (
            <div className="tv-local-controls">
              {item.payload.kind === "spelling" && (
                <div className="audio-row">
                  <button type="button" className="sub-chip" onClick={() => triggerSpellingAudio("word")}>
                    🔊 Word
                  </button>
                  <button type="button" className="sub-chip" onClick={() => triggerSpellingAudio("slow")}>
                    🐢 Slow
                  </button>
                  <button type="button" className="sub-chip" onClick={() => triggerSpellingAudio("sentence")}>
                    🗣️ Sentence
                  </button>
                </div>
              )}
              {checked === null && (
                <form
                  className="typing-form"
                  style={{ width: "100%", maxWidth: 400 }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (input.trim()) submitAnswer(input);
                  }}
                >
                  <input
                    type="text"
                    className="word-input"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type answer…"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                  />
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ maxWidth: "none" }}
                    disabled={!input.trim()}
                  >
                    Check Answer
                  </button>
                </form>
              )}
            </div>
          )}

          {checked && (
            <div className="tv-local-action-row">
              {localMode && (
                <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
                  Quit
                </button>
              )}
              <button type="button" className="btn-primary" onClick={nextTurn}>
                {isLast ? "See Final Scores →" : "Next Player →"}
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  // Results phase
  return (
    <div className="tv-local-controls">
      {localMode && currentScreen && <TvGroupScreens screen={currentScreen} compact />}
      {!localMode && (
        <section className="card card--rainbow card--start start-screen" style={{ width: "100%" }}>
          <h2 className="title">Family Quiz Finished!</h2>
          <p className="subtitle">
            {mode === "coop"
              ? `Team Score: ${teamScore}/${teamTotal}`
              : "Check the TV for the full Family Scoreboard!"}
          </p>
        </section>
      )}
      <div className="tv-local-action-row">
        <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
          Change Players
        </button>
        <button type="button" className="btn-primary" onClick={startGame}>
          Play Again
        </button>
        <button type="button" className="btn-secondary" onClick={onExit}>
          Done
        </button>
      </div>
    </div>
  );
}
