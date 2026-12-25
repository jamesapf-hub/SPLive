import { useEffect, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import {
  BLAST_YEARS,
  BLAST_YEAR_META,
  buildDailyBlast,
  buildDailyChallenge,
  getTodayDateKey,
  type BlastItem,
  type BlastMode,
  type BlastYear,
} from "../daily/blastBuilder";
import { checkGpsAnswer, diagnoseGpsMistake, formatGpsUserAnswer } from "../english/gps/marking";
import {
  applyBackspace,
  applyDecimal,
  applyDigit,
  applyFractionKey,
  applyMinus,
  emptyAnswerState,
  getIncompleteAnswerReason,
  selectFractionMode,
  serializeAnswerState,
  setFocusPart,
  type MathsAnswerState,
} from "../maths/components/fractionInput";
import { MathsAnswerField, MathsKeypad } from "../maths/components/MathsAnswerInput";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import { checkY6Answer } from "../maths/year6/marking";
import { diagnoseY6Mistake } from "../maths/year6/diagnostics";
import type { ClientToServerMsg, TvBlastResultItem } from "./protocol";

interface RemoteBlastControllerProps {
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type Phase = "setup" | "active" | "results";
const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

function getModeLabel(mode: BlastMode): string {
  if (mode === "daily") return "Today's Challenge";
  if (mode === "test") return "5-Min Test";
  return "Practice";
}

export function RemoteBlastController({ send, onExit }: RemoteBlastControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [year, setYear] = useState<BlastYear>(4);
  const [mode, setMode] = useState<BlastMode>("daily");
  const [items, setItems] = useState<BlastItem[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<TvBlastResultItem[]>([]);
  const [input, setInput] = useState("");
  const [answerState, setAnswerState] = useState<MathsAnswerState>(() => emptyAnswerState());
  const [incompleteHint, setIncompleteHint] = useState<string | null>(null);
  const [showButtons, setShowButtons] = useState(true);
  const [checked, setChecked] = useState<{
    correct: boolean;
    expected: string;
    explanation?: string;
  } | null>(null);

  const cur = items[index];
  const isSilent = mode === "test" || mode === "daily";
  const yearMeta = BLAST_YEAR_META[year];
  const correctCount = results.filter((r) => r.ok).length;

  // Sync current question/results to TV
  useEffect(() => {
    if (phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (phase === "results") {
      send({
        type: "state",
        state: {
          kind: "blast_results",
          yearLabel: yearMeta.label,
          modeLabel: getModeLabel(mode),
          correctCount,
          totalQuestions: items.length,
          items: results,
        },
      });
      return;
    }
    if (!cur) return;

    const base = {
      kind: "blast_question" as const,
      yearLabel: yearMeta.label,
      mode,
      questionNumber: index + 1,
      totalQuestions: items.length,
      inputDisplay: mode === "test" ? "" : input,
      correct: checked?.correct,
      expectedAnswer: checked?.expected,
      explanation: checked?.explanation,
    };

    if (cur.kind === "times_table") {
      send({
        type: "state",
        state: {
          ...base,
          prompt: `${cur.left} × ${cur.right} =`,
        },
      });
    } else if (cur.kind === "quick_maths") {
      send({
        type: "state",
        state: {
          ...base,
          prompt: cur.q.prompt,
          clock: cur.q.clock,
          money: cur.q.money,
          fraction: cur.q.fraction,
          shape: cur.q.shape,
        },
      });
    } else if (cur.kind === "phonics") {
      send({
        type: "state",
        state: {
          ...base,
          prompt: cur.word.isAlien ? "Read this alien word" : "Read this word",
          phonicsWord: {
            word: cur.word.word,
            graphemes: cur.word.graphemes,
            isAlien: cur.word.isAlien,
            alienVariant: cur.word.alienVariant,
            showButtons,
          },
        },
      });
    } else if (cur.kind === "spelling") {
      send({
        type: "state",
        state: {
          ...base,
          prompt: "Spell the missing word",
          sentenceWithBlank: cur.entry.sentence,
        },
      });
    } else if (cur.kind === "y6_maths") {
      send({
        type: "state",
        state: {
          ...base,
          prompt: cur.q.prompt,
          diagram: cur.q.diagram,
        },
      });
    } else {
      send({
        type: "state",
        state: {
          ...base,
          prompt: cur.q.prompt,
          context: "context" in cur.q ? cur.q.context : undefined,
        },
      });
    }
  }, [phase, cur, index, items.length, results, input, showButtons, checked, mode, yearMeta.label, correctCount, send]);

  const commitAnswer = (next: MathsAnswerState) => {
    setAnswerState(next);
    setIncompleteHint(null);
    setInput(serializeAnswerState(next));
  };

  const resetInputs = () => {
    setInput("");
    setAnswerState(emptyAnswerState());
    setIncompleteHint(null);
  };

  const start = () => {
    const dateKey = getTodayDateKey();
    const list = mode === "daily" ? buildDailyChallenge(year, dateKey) : buildDailyBlast(year);
    setItems(list);
    setIndex(0);
    setResults([]);
    resetInputs();
    setChecked(null);
    setPhase("active");
  };

  const advance = (row: TvBlastResultItem, explanation?: string) => {
    const nextResults = [...results, row];
    if (isSilent) {
      setResults(nextResults);
      resetInputs();
      setChecked(null);
      if (index + 1 >= items.length) setPhase("results");
      else setIndex((i) => i + 1);
      return;
    }
    setResults(nextResults);
    setChecked({ correct: row.ok, expected: row.expected, explanation });
  };

  const nextAfterFeedback = () => {
    resetInputs();
    setChecked(null);
    if (index + 1 >= items.length) setPhase("results");
    else setIndex((i) => i + 1);
  };

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="5-Min Blast TV setup">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Apps
            </button>
          }
        />
        <div className="tv-setup-body">
          <h2 className="title">5-Min Blast on TV</h2>

          <div className="blast-controls-col">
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
                    onClick={() => setYear(y)}
                  >
                    {y === 0 ? "Reception" : `Year ${y}`}
                  </button>
                );
              })}
            </div>

            <div className="mode-toggle" role="tablist">
              {(
                [
                  ["daily", "Today's"],
                  ["test", "5-Min Test"],
                  ["practice", "Practice"],
                ] as const
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  className={`mode-btn${mode === m ? " mode-btn--active" : ""}`}
                  style={mode === m ? { background: yearMeta.accent, color: "#FFFFFF" } : undefined}
                  onClick={() => setMode(m)}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ background: yearMeta.accent }}
              onClick={start}
            >
              Start on TV
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (phase === "results") {
    return (
      <section className="card card--rainbow" aria-label="5-Min Blast TV results">
        <div className="results-header">
          <h2 className="results-message">Blast complete!</h2>
          <div className="score-ring">
            <span className="score-main">{correctCount}</span>
            <span className="score-total">/ {items.length}</span>
          </div>
        </div>
        <div className="results-actions">
          <button type="button" className="btn-primary" onClick={start}>
            Play Again
          </button>
          <button type="button" className="btn-secondary" onClick={() => setPhase("setup")}>
            Change Year
          </button>
        </div>
      </section>
    );
  }

  if (!cur) return null;

  return (
    <section className="card card--rainbow" aria-label="5-Min Blast TV controller">
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={() => setPhase("setup")}>
          ← Setup
        </button>
        <span className="q-label">
          Q{index + 1}/{items.length}
        </span>
        <span className="pill pill--mint">✓ {correctCount}</span>
      </div>

      {cur.kind === "phonics" && (
        <div className="tv-remote-preview">
          <div className="phonics-big-word" style={{ fontSize: "2.2rem" }}>
            {cur.word.word}
          </div>
          <div className="topic-grid topic-grid--2" style={{ maxWidth: 340 }}>
            {cur.word.audioUrl && (
              <button
                type="button"
                className="chip"
                onClick={() => send({ type: "audio", action: "url", url: cur.word.audioUrl })}
              >
                🔊 Play on TV
              </button>
            )}
            <button
              type="button"
              className={`chip${showButtons ? " chip--active" : ""}`}
              onClick={() => setShowButtons((b) => !b)}
            >
              Buttons: {showButtons ? "On" : "Off"}
            </button>
          </div>
          <div className="remote-mark-row">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => advance({ label: cur.word.word, user: "✗", expected: cur.word.word, ok: false })}
            >
              Try again ✗
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => advance({ label: cur.word.word, user: "✓", expected: cur.word.word, ok: true })}
            >
              Got it ✓
            </button>
          </div>
        </div>
      )}

      {cur.kind === "spelling" && (
        <div className="tv-remote-preview">
          <div className="topic-grid topic-grid--3" style={{ maxWidth: 360 }}>
            <button
              type="button"
              className="chip"
              onClick={() => send({ type: "audio", action: "word", wordId: cur.entry.word })}
            >
              🔊 Word
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => send({ type: "audio", action: "slow", wordId: cur.entry.word })}
            >
              🐢 Slow
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => send({ type: "audio", action: "sentence", wordId: cur.entry.id })}
            >
              💬 Sentence
            </button>
          </div>
          <form
            className="typing-form"
            style={{ width: "100%", maxWidth: 360 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!input.trim() || checked) return;
              const ok = input.trim().toLowerCase() === cur.entry.word.toLowerCase();
              advance(
                { label: cur.entry.word, user: input.trim(), expected: cur.entry.word, ok },
                ok ? undefined : `Correct spelling: ${cur.entry.word}`
              );
            }}
          >
            <input
              type="text"
              className="word-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type spelling…"
              disabled={checked !== null}
            />
            {checked === null && (
              <button type="submit" className="btn-primary" disabled={!input.trim()}>
                Check
              </button>
            )}
          </form>
        </div>
      )}

      {(cur.kind === "times_table" || (cur.kind === "quick_maths" && cur.q.inputType === "number")) && (
        <div className="tv-remote-preview">
          <div className="tv-remote-eq">
            {cur.kind === "times_table" ? `${cur.left} × ${cur.right} = ${input || "?"}` : `${cur.q.prompt} ${input}`}
          </div>
          {checked === null && (
            <div className="y6-keypad" style={{ maxWidth: 280 }}>
              {PAD.map((d) => (
                <button
                  key={d}
                  type="button"
                  className="key-btn y6-key"
                  onClick={() => setInput((v) => (v.length < 4 ? v + d : v))}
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
                onClick={() => setInput((v) => (v.length < 4 ? v + "0" : v))}
              >
                0
              </button>
              <button
                type="button"
                className="key-btn key-btn--enter y6-key"
                disabled={!input.trim()}
                onClick={() => {
                  const expected = cur.kind === "times_table" ? String(cur.answer) : cur.q.answer;
                  const label = cur.kind === "times_table" ? `${cur.left} × ${cur.right}` : cur.q.prompt;
                  const ok = input.trim() === expected;
                  advance(
                    { label, user: input.trim(), expected, ok },
                    cur.kind === "quick_maths" ? cur.q.explanation : `${cur.left} × ${cur.right} = ${cur.answer}`
                  );
                }}
              >
                ✓
              </button>
            </div>
          )}
        </div>
      )}

      {cur.kind === "quick_maths" && cur.q.inputType === "choice" && cur.q.choices && (
        <div className="tv-remote-preview">
          <p className="subtitle" style={{ margin: 0 }}>{cur.q.prompt}</p>
          <div className="y6-choices y6-choices--grid" style={{ width: "100%", maxWidth: 360 }}>
            {cur.q.choices.map((c) => (
              <button
                key={c}
                type="button"
                disabled={checked !== null}
                className="y6-choice-btn y6-choice-btn--center"
                onClick={() => {
                  setInput(c);
                  advance(
                    { label: cur.q.prompt, user: c, expected: cur.q.answer, ok: c === cur.q.answer },
                    cur.q.explanation
                  );
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {cur.kind === "y6_maths" && (
        <div className="tv-remote-preview">
          <p className="subtitle" style={{ margin: 0 }}>
            <MathDisplay text={cur.q.prompt} />
          </p>
          {cur.q.inputType === "number" || cur.q.inputType === "fraction" ? (
            <form
              className="typing-form"
              style={{ width: "100%", maxWidth: 340 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim() || checked) return;
                const reason = getIncompleteAnswerReason(answerState);
                if (reason) {
                  setIncompleteHint(reason.message);
                  setAnswerState((prev) => setFocusPart(prev, reason.focus));
                  return;
                }
                setIncompleteHint(null);
                const res = checkY6Answer(cur.q, input, []);
                const hint = res.correct
                  ? cur.q.explanation
                  : (diagnoseY6Mistake(cur.q, input, []) ?? cur.q.explanation);
                advance(
                  { label: cur.q.prompt, user: input.trim(), expected: cur.q.acceptedAnswers[0], ok: res.correct },
                  hint
                );
              }}
            >
              <MathsAnswerField
                state={answerState}
                unit={cur.q.unit}
                examLook={mode === "test"}
                readOnly={checked !== null}
                onFocusPart={(part) => setAnswerState((prev) => setFocusPart(prev, part))}
              />
              {checked === null && (
                <>
                  <MathsKeypad
                    compact
                    state={answerState}
                    onDigit={(d) => commitAnswer(applyDigit(answerState, d))}
                    onDecimal={() => commitAnswer(applyDecimal(answerState))}
                    onMinus={() => commitAnswer(applyMinus(answerState))}
                    onSlash={() => commitAnswer(applyFractionKey(answerState))}
                    onChooseMode={(m) => commitAnswer(selectFractionMode(answerState, m))}
                    onBackspace={() => commitAnswer(applyBackspace(answerState))}
                  />
                  {incompleteHint && (
                    <p className="frac-incomplete-hint" role="alert">
                      {incompleteHint}
                    </p>
                  )}
                  <button type="submit" className="btn-primary" disabled={!input.trim()}>
                    Check
                  </button>
                </>
              )}
            </form>
          ) : (
            <form
              className="typing-form"
              style={{ width: "100%", maxWidth: 340 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim() || checked) return;
                const res = checkY6Answer(cur.q, input, []);
                const hint = res.correct ? cur.q.explanation : (diagnoseY6Mistake(cur.q, input, []) ?? cur.q.explanation);
                advance(
                  { label: cur.q.prompt, user: input.trim(), expected: cur.q.acceptedAnswers[0], ok: res.correct },
                  hint
                );
              }}
            >
              <input
                type="text"
                className="word-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Answer…"
                disabled={checked !== null}
              />
              {checked === null && (
                <button type="submit" className="btn-primary" disabled={!input.trim()}>
                  Check
                </button>
              )}
            </form>
          )}
        </div>
      )}

      {cur.kind === "y6_gps" && (
        <div className="tv-remote-preview">
          <p className="subtitle" style={{ margin: 0 }}>{cur.q.prompt}</p>
          {cur.q.kind === "choice" ? (
            <div className="y6-choices" style={{ width: "100%", maxWidth: 360 }}>
              {cur.q.options.map((opt, optIdx) => (
                <button
                  key={opt}
                  type="button"
                  disabled={checked !== null}
                  className="y6-choice-btn"
                  onClick={() => {
                    const draft = { choiceIndex: optIdx };
                    const res = checkGpsAnswer(cur.q, draft);
                    const expected = cur.q.kind === "choice" ? cur.q.options[cur.q.correctIndex] : "";
                    const hint = res.correct
                      ? cur.q.explanation
                      : (diagnoseGpsMistake(cur.q, draft) ?? cur.q.explanation);
                    advance(
                      {
                        label: cur.q.prompt,
                        user: formatGpsUserAnswer(cur.q, draft),
                        expected,
                        ok: res.correct,
                      },
                      hint
                    );
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : cur.q.kind === "short_text" ? (
            <form
              className="typing-form"
              style={{ width: "100%", maxWidth: 360 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim() || checked) return;
                const draft = { texts: [input] };
                const res = checkGpsAnswer(cur.q, draft);
                const expected = cur.q.kind === "short_text" ? (cur.q.blanks[0]?.accepted[0] ?? "") : "";
                const hint = res.correct
                  ? cur.q.explanation
                  : (diagnoseGpsMistake(cur.q, draft) ?? cur.q.explanation);
                advance(
                  {
                    label: cur.q.prompt,
                    user: input.trim(),
                    expected,
                    ok: res.correct,
                  },
                  hint
                );
              }}
            >
              <input
                type="text"
                className="word-input"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type answer…"
                disabled={checked !== null}
              />
              {checked === null && (
                <button type="submit" className="btn-primary" disabled={!input.trim()}>
                  Check
                </button>
              )}
            </form>
          ) : (
            <div className="remote-mark-row" style={{ width: "100%", maxWidth: 360 }}>
              <button
                type="button"
                className="btn-secondary"
                disabled={checked !== null}
                onClick={() =>
                  advance(
                    { label: cur.q.prompt, user: "✗", expected: "Check explanation", ok: false },
                    cur.q.explanation
                  )
                }
              >
                Try again ✗
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={checked !== null}
                onClick={() =>
                  advance(
                    { label: cur.q.prompt, user: "✓", expected: "✓", ok: true },
                    cur.q.explanation
                  )
                }
              >
                Got it ✓
              </button>
            </div>
          )}
        </div>
      )}

      {checked && (
        <button type="button" className="btn-primary" onClick={nextAfterFeedback}>
          {index + 1 >= items.length ? "See Results →" : "Next Question →"}
        </button>
      )}
    </section>
  );
}
