import { useEffect, useRef, useState } from "react";
import { A11yBar } from "../../../shared/A11yBar";
import { loadA11yPrefs, speakQuestionText, stopQuestionSpeech, type A11yPrefs } from "../../../shared/a11y";
import { formatGpsExpectedAnswer, isGpsDraftComplete } from "../marking";
import type { GpsDraft, GpsQuestion } from "../types";

interface GpsQuestionCardProps {
  question: GpsQuestion;
  index: number;
  total: number;
  isTest: boolean;
  examStyle?: boolean;
  remainingSec?: number;
  elapsedSec?: number;
  draft: GpsDraft;
  answeredSet: Set<number>;
  flaggedSet: Set<number>;
  checkedResult: { correct: boolean; marksAwarded: number; mistakeHint?: string } | null;
  onChangeDraft: (draft: GpsDraft) => void;
  onToggleFlag: () => void;
  onJump: (idx: number) => void;
  onCheckPractice: () => void;
  onSelfMark?: (correct: boolean) => void;
  onNext: () => void;
  onPrev: () => void;
  onFinishTest: () => void;
  onBack: () => void;
}

const PAIR_COLORS = ["#0D9488", "#2563EB", "#7C3AED", "#D97706"];

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, "0")}`;
}

function formatGapSymbol(
  gapIdx: number,
  sym: string,
  gapMap: Record<number, string> | undefined
): string {
  if (sym !== "( )") return sym;
  const placed = Object.keys(gapMap ?? {})
    .map(Number)
    .sort((a, b) => a - b);
  return placed.indexOf(gapIdx) === 0 ? "(" : ")";
}

function buildGapPreview(
  tokens: string[],
  gapMap: Record<number, string> | undefined
): string {
  const map = gapMap ?? {};
  const placedQuotes = Object.entries(map)
    .filter(([, v]) => v === '"')
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);
  const placedBrackets = Object.entries(map)
    .filter(([, v]) => v === "( )")
    .map(([k]) => Number(k))
    .sort((a, b) => a - b);

  let out = "";
  let capNext = false;
  let attachNext = false;

  const applyGap = (g: number) => {
    const raw = map[g];
    if (!raw) return;
    if (raw === "ABC") {
      capNext = true;
      return;
    }
    if (raw === ". ABC") {
      out += ".";
      capNext = true;
      return;
    }
    if (raw === '"') {
      const isOpening = placedQuotes.indexOf(g) % 2 === 0;
      if (isOpening) {
        if (out && !attachNext) out += " ";
        out += '"';
        attachNext = true;
      } else {
        out += '"';
      }
      return;
    }
    if (raw === "( )") {
      const isOpening = placedBrackets.indexOf(g) % 2 === 0;
      if (isOpening) {
        if (out && !attachNext) out += " ";
        out += "(";
        attachNext = true;
      } else {
        out += ")";
      }
      return;
    }
    if (raw === "-") {
      out += "-";
      attachNext = true;
      return;
    }
    if (raw === "–") {
      out += out ? " –" : "–";
      return;
    }
    // Trailing single marks: ",", ";", "."
    out += raw;
  };

  for (let i = 0; i < tokens.length; i += 1) {
    applyGap(i);
    let word = tokens[i];
    if (capNext && word.length > 0) {
      word = word[0].toUpperCase() + word.slice(1);
      capNext = false;
    }
    if (out && !attachNext) out += " ";
    out += word;
    attachNext = false;
  }
  applyGap(tokens.length);
  return out;
}

function renderContextWithUnderline(context: string, underline?: string) {
  if (!underline || !context.includes(underline)) {
    return context;
  }
  const idx = context.indexOf(underline);
  return (
    <>
      {context.slice(0, idx)}
      <u className="gps-underline">{underline}</u>
      {context.slice(idx + underline.length)}
    </>
  );
}

export function GpsQuestionCard({
  question,
  index,
  total,
  isTest,
  examStyle = false,
  remainingSec,
  elapsedSec,
  draft,
  answeredSet,
  flaggedSet,
  checkedResult,
  onChangeDraft,
  onToggleFlag,
  onJump,
  onCheckPractice,
  onSelfMark,
  onNext,
  onPrev,
  onFinishTest,
  onBack,
}: GpsQuestionCardProps) {
  const [showGrid, setShowGrid] = useState(false);
  const [boardMode, setBoardMode] = useState(false);
  const [boardRevealed, setBoardRevealed] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const [activeLeft, setActiveLeft] = useState<number | null>(null);
  const [activeSymbol, setActiveSymbol] = useState<string>("");

  useEffect(() => {
    setActiveLeft(null);
    setBoardRevealed(false);
    stopQuestionSpeech();
    if (question.kind === "tap_gaps") {
      setActiveSymbol(question.selectableSymbols?.[0] ?? question.symbol);
    }
  }, [question.id, question.kind]);

  const isLast = index + 1 >= total;
  const isFlagged = flaggedSet.has(index);
  const showPracticeFeedback = !isTest && checkedResult !== null;
  const readyToCheck = isGpsDraftComplete(question, draft);
  const firstBlankRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (question.kind !== "short_text" || showPracticeFeedback) return undefined;
    const raf = window.requestAnimationFrame(() => firstBlankRef.current?.focus());
    return () => window.cancelAnimationFrame(raf);
  }, [question.id, question.kind, showPracticeFeedback]);

  const toggleWord = (tokenIdx: number) => {
    if (showPracticeFeedback || question.kind !== "tap_words") return;
    if (question.tokens[tokenIdx] === "/") return;
    const prev = draft.selectedIndices ?? [];
    const next = prev.includes(tokenIdx)
      ? prev.filter((i) => i !== tokenIdx)
      : prev.length < question.selectCount || question.selectCount === 1
        ? question.selectCount === 1
          ? [tokenIdx]
          : [...prev, tokenIdx]
        : prev;
    onChangeDraft({ ...draft, selectedIndices: next });
  };

  const toggleGap = (gapIdx: number) => {
    if (showPracticeFeedback || question.kind !== "tap_gaps") return;
    const sym = activeSymbol || question.symbol;
    const prev = { ...(draft.gapMap ?? {}) };
    if (prev[gapIdx] === sym) {
      delete prev[gapIdx];
    } else if (question.selectableSymbols && question.selectableSymbols.length > 1) {
      prev[gapIdx] = sym;
    } else if (prev[gapIdx]) {
      delete prev[gapIdx];
    } else {
      const maxGaps = question.correctGaps.length;
      if (Object.keys(prev).length >= maxGaps && maxGaps === 1) {
        for (const k of Object.keys(prev)) delete prev[Number(k)];
      }
      if (Object.keys(prev).length < maxGaps) {
        prev[gapIdx] = sym;
      }
    }
    onChangeDraft({ ...draft, gapMap: prev });
  };

  const handleMatchRight = (rightIdx: number) => {
    if (showPracticeFeedback || activeLeft === null || question.kind !== "match_pairs") return;
    const next = { ...(draft.pairMap ?? {}) };
    // Clear any previous left mapped to this right item so each right is used once.
    for (const [k, v] of Object.entries(next)) {
      if (v === rightIdx) delete next[Number(k)];
    }
    next[activeLeft] = rightIdx;
    setActiveLeft(null);
    onChangeDraft({ ...draft, pairMap: next });
  };

  const useExamVisuals = isTest || examStyle;

  return (
    <section
      className={`card gps-q-card${useExamVisuals ? " card--exam" : " card--rainbow"}${
        !isTest && checkedResult ? (checkedResult.correct ? " card--answer-correct" : " card--answer-wrong") : ""
      }`}
      aria-label={`Question ${index + 1} of ${total}`}
    >
      <div className="top-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← Back
        </button>
        <div className="y6-q-meta">
          <span className="q-label">
            Q{index + 1}/{total}
          </span>
          <span className="pill gps-mark-pill">1 mark</span>
        </div>
        <div className="top-right">
          {isTest && typeof remainingSec === "number" && (
            <span className={`exam-timer${remainingSec <= 300 ? " exam-timer--low" : ""}`}>
              {formatClock(remainingSec)}
            </span>
          )}
          {!isTest && typeof elapsedSec === "number" && (
            <span className="exam-timer">{formatClock(elapsedSec)}</span>
          )}
          <div className="top-tools">
            {a11y.readAloud && (
              <button
                type="button"
                className="sub-chip"
                aria-label="Read question aloud"
                onClick={() =>
                  speakQuestionText(
                    "context" in question && question.context
                      ? `${question.prompt} ${question.context}`
                      : question.prompt,
                    index + 1
                  )
                }
              >
                🔊
              </button>
            )}
            <A11yBar
              allowReadAloud
              onPrefsChange={setA11y}
              extraTools={[
                {
                  id: "board",
                  label: "👁 Whiteboard mode",
                  active: boardMode,
                  closeOnClick: true,
                  onClick: () => {
                    setBoardMode((b) => !b);
                    setBoardRevealed(false);
                  },
                },
              ]}
            />
            {isTest && (
              <button
                type="button"
                className={`sub-chip${isFlagged ? " y6-flag--on" : ""}`}
                aria-label={isFlagged ? "Unflag question" : "Flag question for review"}
                title={isFlagged ? "Flagged — tap to remove" : "Flag to review later"}
                onClick={onToggleFlag}
              >
                {isFlagged ? "⚑" : "⚐"}
                <span className="top-tool-text">{isFlagged ? " Flagged" : " Flag"}</span>
              </button>
            )}
          </div>
          {isTest && (
            <button
              type="button"
              className={`sub-chip${showGrid ? " sub-chip--active" : ""}`}
              onClick={() => setShowGrid((g) => !g)}
            >
              Grid
            </button>
          )}
        </div>
      </div>

      {showGrid ? (
        <div className="y6-nav-grid-panel">
          <div className="y6-nav-grid">
            {Array.from({ length: total }, (_, i) => {
              const answered = answeredSet.has(i);
              const flagged = flaggedSet.has(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={`y6-nav-cell${i === index ? " y6-nav-cell--current" : ""}${
                    answered ? " y6-nav-cell--answered" : ""
                  }${flagged ? " y6-nav-cell--flagged" : ""}`}
                  onClick={() => {
                    setShowGrid(false);
                    onJump(i);
                  }}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="hm-actions">
            <button type="button" className="btn-secondary" onClick={() => setShowGrid(false)}>
              Resume Q{index + 1}
            </button>
            <button type="button" className="btn-primary btn-primary--exam" onClick={onFinishTest}>
              Submit Test ({answeredSet.size}/{total})
            </button>
          </div>
        </div>
      ) : (
        <div className="gps-q-body">
          {(question.kind === "tap_words" || question.kind === "tap_gaps") && (
            <div className="y6-q-badges">
              {question.kind === "tap_words" && (
                <span className="pill gps-count-pill">
                  Selected {(draft.selectedIndices ?? []).length}/{question.selectCount}
                </span>
              )}
              {question.kind === "tap_gaps" && (
                <span className="pill gps-count-pill">
                  Placed {Object.keys(draft.gapMap ?? {}).length}/{question.correctGaps.length}
                </span>
              )}
            </div>
          )}

          <p className="gps-prompt">{question.prompt}</p>

          {"context" in question && question.context && (
            <div className="gps-context-box">
              {renderContextWithUnderline(
                question.context,
                question.kind === "choice" ? question.underline : undefined
              )}
            </div>
          )}

          {/* Interactive Answer Zone */}
          <div className="gps-answer-area">
            {boardMode && (
              <div className="board-panel">
                {boardRevealed ? (
                  <div className="feedback feedback--correct">
                    <div className="feedback-head">
                      <span className="feedback-badge">
                        Answer: {formatGpsExpectedAnswer(question)}
                      </span>
                    </div>
                    <p className="y6-explanation">{question.explanation}</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="btn-primary btn-primary--rose"
                    style={{ maxWidth: 320, margin: "0 auto" }}
                    onClick={() => setBoardRevealed(true)}
                  >
                    Reveal Answer &amp; Explanation
                  </button>
                )}
              </div>
            )}

            {!boardMode && (
              <>
            {question.kind === "choice" && (
              <div className="gps-choices-grid" role="radiogroup" aria-label="Options">
                {question.options.map((opt, i) => {
                  const active = draft.choiceIndex === i;
                  const showOk = showPracticeFeedback && i === question.correctIndex;
                  const showBad = showPracticeFeedback && active && i !== question.correctIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={showPracticeFeedback}
                      className={`y6-choice-btn${active ? " gps-choice-btn--active" : ""}${
                        showOk ? " gps-choice-btn--ok" : ""
                      }${showBad ? " gps-choice-btn--bad" : ""}`}
                      onClick={() => onChangeDraft({ ...draft, choiceIndex: i })}
                    >
                      <span className="y6-choice-check" aria-hidden="true">
                        {showOk ? "✓" : showBad ? "✗" : active ? "●" : "○"}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {question.kind === "tap_words" && (
              <div className="gps-sentence-tokens" role="group" aria-label="Tap words">
                {question.tokens.map((tok, i) => {
                  if (tok === "/") {
                    return (
                      <span key={i} className="gps-slash" aria-hidden="true">/</span>
                    );
                  }
                  const picked = (draft.selectedIndices ?? []).includes(i);
                  const isExpected = question.correctIndices.includes(i);
                  const showOk = showPracticeFeedback && isExpected;
                  const showBad = showPracticeFeedback && picked && !isExpected;
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={showPracticeFeedback}
                      className={`gps-word-btn${picked ? " gps-word-btn--selected" : ""}${
                        showOk ? " gps-word-btn--ok" : ""
                      }${showBad ? " gps-word-btn--bad" : ""}`}
                      onClick={() => toggleWord(i)}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>
            )}

            {question.kind === "tap_gaps" && (
              <div className="gps-gaps-wrap">
                {question.selectableSymbols && question.selectableSymbols.length > 1 && (
                  <div className="option-row" aria-label="Choose punctuation mark">
                    {question.selectableSymbols.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        className={`chip${activeSymbol === sym ? " chip--teal" : ""}`}
                        onClick={() => setActiveSymbol(sym)}
                      >
                        Insert: {sym}
                      </button>
                    ))}
                  </div>
                )}
                <div className="gps-sentence-tokens gps-sentence-tokens--gaps" role="group" aria-label="Tap gaps to insert punctuation">
                  {question.tokens.map((tok, i) => {
                    const allowedBefore = question.gapIndices
                      ? question.gapIndices.includes(i)
                      : i > 0;
                    const symBefore = (draft.gapMap ?? {})[i];
                    const showOkBefore = showPracticeFeedback && question.correctGaps.includes(i);
                    const showBadBefore =
                      showPracticeFeedback && Boolean(symBefore) && !question.correctGaps.includes(i);
                    return (
                      <span key={i} className="gps-gap-unit">
                        {allowedBefore && (
                          <button
                            type="button"
                            disabled={showPracticeFeedback}
                            aria-label={`Gap before ${tok}`}
                            className={`gps-gap-btn${symBefore ? " gps-gap-btn--filled" : ""}${
                              showOkBefore ? " gps-gap-btn--ok" : ""
                            }${showBadBefore ? " gps-gap-btn--bad" : ""}`}
                            onClick={() => toggleGap(i)}
                          >
                            {symBefore ? formatGapSymbol(i, symBefore, draft.gapMap) : "+"}
                          </button>
                        )}
                        <span className="gps-static-word">{tok}</span>
                      </span>
                    );
                  })}
                  {(!question.gapIndices || question.gapIndices.includes(question.tokens.length)) && (
                    <button
                      type="button"
                      disabled={showPracticeFeedback}
                      aria-label="Gap at end of sentence"
                      className={`gps-gap-btn${
                        (draft.gapMap ?? {})[question.tokens.length] ? " gps-gap-btn--filled" : ""
                      }${
                        showPracticeFeedback && question.correctGaps.includes(question.tokens.length)
                          ? " gps-gap-btn--ok"
                          : ""
                      }${
                        showPracticeFeedback &&
                        Boolean((draft.gapMap ?? {})[question.tokens.length]) &&
                        !question.correctGaps.includes(question.tokens.length)
                          ? " gps-gap-btn--bad"
                          : ""
                      }`}
                      onClick={() => toggleGap(question.tokens.length)}
                    >
                      {(draft.gapMap ?? {})[question.tokens.length]
                        ? formatGapSymbol(
                            question.tokens.length,
                            (draft.gapMap ?? {})[question.tokens.length],
                            draft.gapMap
                          )
                        : "+"}
                    </button>
                  )}
                </div>
                {Object.keys(draft.gapMap ?? {}).length > 0 && (
                  <p className="gps-gap-preview" aria-live="polite">
                    <span className="gps-gap-preview-label">Preview:</span>{" "}
                    {buildGapPreview(question.tokens, draft.gapMap)}
                  </p>
                )}
              </div>
            )}

            {question.kind === "match_pairs" && (
              <div className="gps-match-grid">
                <div className="gps-match-col">
                  <span className="gps-match-head">{question.leftHeader}</span>
                  {question.left.map((item, li) => {
                    const mappedR = (draft.pairMap ?? {})[li];
                    const color =
                      typeof mappedR === "number" ? PAIR_COLORS[li % PAIR_COLORS.length] : undefined;
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={showPracticeFeedback}
                        className={`gps-match-item${activeLeft === li ? " gps-match-item--active" : ""}`}
                        style={
                          color
                            ? { borderColor: color, backgroundColor: `${color}16`, color: "#0f172a" }
                            : undefined
                        }
                        onClick={() => setActiveLeft(activeLeft === li ? null : li)}
                      >
                        <span>{item}</span>
                        {typeof mappedR === "number" && (
                          <span className="gps-pair-tag">→ {question.right[mappedR]}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="gps-match-col">
                  <span className="gps-match-head">{question.rightHeader}</span>
                  {question.right.map((item, ri) => {
                    const matchedLeft = Object.entries(draft.pairMap ?? {}).find(
                      ([, v]) => v === ri
                    );
                    const li = matchedLeft ? Number(matchedLeft[0]) : -1;
                    const color = li >= 0 ? PAIR_COLORS[li % PAIR_COLORS.length] : undefined;
                    return (
                      <button
                        key={item}
                        type="button"
                        disabled={showPracticeFeedback || activeLeft === null}
                        className="gps-match-item"
                        style={
                          color
                            ? { borderColor: color, backgroundColor: `${color}16`, color: "#0f172a" }
                            : undefined
                        }
                        onClick={() => handleMatchRight(ri)}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {question.kind === "classify_rows" && (
              <div className="gps-classify-list">
                {question.rows.map((row, ri) => (
                  <div key={row.text} className="gps-classify-row">
                    <span className="gps-classify-text">{row.text}</span>
                    <div className="gps-classify-btns">
                      {question.categories.map((cat, ci) => {
                        const active = (draft.rowMap ?? {})[ri] === ci;
                        return (
                          <button
                            key={cat}
                            type="button"
                            disabled={showPracticeFeedback}
                            className={`sub-chip${active ? " chip--active" : ""}`}
                            onClick={() =>
                              onChangeDraft({
                                ...draft,
                                rowMap: { ...(draft.rowMap ?? {}), [ri]: ci },
                              })
                            }
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {question.kind === "short_text" && (
              <div className="gps-blanks">
                {question.blanks.map((blank, bi) => {
                  const val = draft.texts?.[bi] ?? "";
                  return (
                    <label key={blank.label} className="gps-blank-row">
                      <span className="gps-blank-label">{blank.label}</span>
                      <input
                        ref={bi === 0 ? firstBlankRef : undefined}
                        type="text"
                        className="word-input gps-blank-input"
                        value={val}
                        readOnly={showPracticeFeedback}
                        placeholder={blank.placeholder ?? "Type your answer…"}
                        autoComplete="off"
                        autoCorrect="off"
                        spellCheck={false}
                        onChange={(e) => {
                          const next = [...(draft.texts ?? [])];
                          next[bi] = e.target.value;
                          onChangeDraft({ ...draft, texts: next });
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {question.kind === "self_mark" && (
              <div className="typing-form">
                <textarea
                  className="word-input y6-textarea"
                  rows={3}
                  value={draft.texts?.[0] ?? ""}
                  onChange={(e) => onChangeDraft({ ...draft, texts: [e.target.value] })}
                  placeholder="Write your answer here…"
                />
                {!isTest && checkedResult === null && onSelfMark && (
                  <div className="y6-self-box">
                    <p className="y6-explanation">
                      <strong>Official examples:</strong> {question.markSchemeExamples.join(" • ")}
                    </p>
                    <div className="action-row">
                      <button type="button" className="btn-secondary" onClick={() => onSelfMark(false)}>
                        Not quite
                      </button>
                      <button type="button" className="btn-primary btn-primary--rose" onClick={() => onSelfMark(true)}>
                        Got it right!
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
              </>
            )}
          </div>

          {showPracticeFeedback && (
            <div
              className={`feedback ${checkedResult.correct ? "feedback--correct" : "feedback--wrong"}`}
              role="status"
              aria-live="polite"
            >
              <div className="feedback-head">
                <span
                  className={`feedback-badge${checkedResult.correct ? "" : " feedback-badge--wrong"}`}
                >
                  {checkedResult.correct ? "Correct! (+1)" : "Not quite"}
                </span>
              </div>
              {!checkedResult.correct && checkedResult.mistakeHint && (
                <p className="y6-mistake-hint">💡 {checkedResult.mistakeHint}</p>
              )}
              <p className="y6-explanation">{question.explanation}</p>
            </div>
          )}

          <div className="y6-q-actions gps-q-actions">
            {isTest ? (
              <>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={index === 0}
                  onClick={onPrev}
                >
                  ← Prev
                </button>
                {isLast ? (
                  <button type="button" className="btn-primary btn-primary--exam" onClick={onFinishTest}>
                    Finish Test
                  </button>
                ) : (
                  <button type="button" className="btn-primary btn-primary--exam" onClick={onNext}>
                    Next →
                  </button>
                )}
              </>
            ) : showPracticeFeedback ? (
              <button
                type="button"
                className={`btn-primary ${checkedResult?.correct ? "btn-primary--mint" : "btn-primary--rose"}`}
                onClick={onNext}
              >
                {isLast ? "See Results →" : "Next Question →"}
              </button>
            ) : question.kind !== "self_mark" ? (
              <button
                type="button"
                className="btn-primary btn-primary--rose btn-primary--confirm"
                disabled={!readyToCheck}
                onClick={onCheckPractice}
              >
                Check Answer
              </button>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
