import { useState } from "react";
import { QuickMathsVisual, hasQuickMathsVisual } from "../maths/quick/VisualMathsSvg";
import type { QuickMathsQuestion } from "../maths/quick/generator";
import {
  generateYear5Maths,
  generateYearQuickMaths,
  type YearMathsLevel,
} from "../maths/year/yearMathsGenerator";
import { MathDisplay } from "../maths/year6/components/MathDisplay";
import type { Y6Question } from "../maths/year6/types";
import { YEAR_THEME, type SchoolYear } from "./yearMeta";
import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "../words/data";

type WorksheetModalProps =
  | {
      kind: "maths";
      year: YearMathsLevel;
      topic: string;
      topicLabel: string;
      onClose: () => void;
    }
  | {
      kind: "spelling";
      year: SchoolYear;
      missedWords?: WordEntry[];
      customWords?: WordEntry[];
      customTitle?: string;
      onClose: () => void;
    };

function pickTenWords(pool: readonly WordEntry[]): WordEntry[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(10, copy.length));
}

function MathsWorksheet({
  year,
  topic,
  topicLabel,
  onClose,
}: {
  year: YearMathsLevel;
  topic: string;
  topicLabel: string;
  onClose: () => void;
}) {
  const [count, setCount] = useState<10 | 16>(10);
  const [showAnswers, setShowAnswers] = useState(true);
  const [quickQs, setQuickQs] = useState<QuickMathsQuestion[]>(() =>
    year === 5 ? [] : generateYearQuickMaths(year, topic, 10)
  );
  const [y5Qs, setY5Qs] = useState<Y6Question[]>(() =>
    year === 5 ? generateYear5Maths(topic, 10) : []
  );

  const regenerate = (nextCount: 10 | 16 = count) => {
    setCount(nextCount);
    if (year === 5) {
      setY5Qs(generateYear5Maths(topic, nextCount));
      setQuickQs([]);
    } else {
      setQuickQs(generateYearQuickMaths(year, topic, nextCount));
      setY5Qs([]);
    }
  };

  const yearLabel = YEAR_THEME[year].label;
  const items: Array<{
    prompt: string;
    answer: string;
    quick?: QuickMathsQuestion;
  }> =
    year === 5
      ? y5Qs.map((q) => ({ prompt: q.prompt, answer: q.acceptedAnswers[0] ?? "" }))
      : quickQs.map((q) => ({ prompt: q.prompt, answer: q.answer, quick: q }));

  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  return (
    <div className="cert-backdrop" role="dialog" aria-modal="true" aria-label="Print maths worksheet">
      <div className="cert-modal worksheet-modal">
        <div className="worksheet-controls no-print">
          <div className="worksheet-control-group">
            {([10, 16] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`chip${count === n ? " chip--active" : ""}`}
                onClick={() => regenerate(n)}
              >
                {n} Qs
              </button>
            ))}
            <button type="button" className="chip" onClick={() => regenerate(count)}>
              ↻ New Questions
            </button>
            <button
              type="button"
              className={`chip${showAnswers ? " chip--active" : ""}`}
              onClick={() => setShowAnswers((s) => !s)}
            >
              Answer Key: {showAnswers ? "On" : "Off"}
            </button>
          </div>
          <div className="cert-btn-row">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              🖨 Print
            </button>
          </div>
        </div>

        <article className="worksheet-sheet">
          <header className="worksheet-header">
            <div>
              <h2 className="worksheet-title">
                {yearLabel} Numbers — {topicLabel}
              </h2>
              <p className="worksheet-meta">Name: ________________________ &nbsp;&nbsp; Date: {today}</p>
            </div>
            <span className="worksheet-score-box">Score: &nbsp;&nbsp;&nbsp; / {items.length}</span>
          </header>

          <ol className="worksheet-grid">
            {items.map((item, idx) => (
              <li key={idx} className="worksheet-q-card">
                <div className="worksheet-q-head">
                  <span className="worksheet-q-num">{idx + 1}.</span>
                  <span className="worksheet-q-prompt">
                    <MathDisplay text={item.prompt} />
                  </span>
                </div>
                {item.quick && hasQuickMathsVisual(item.quick) && (
                  <div className="worksheet-q-visual">
                    <QuickMathsVisual q={item.quick} compact />
                  </div>
                )}
                {item.quick?.choices && item.quick.choices.length > 0 ? (
                  <div className="worksheet-q-choices">
                    {item.quick.choices.map((c) => (
                      <span key={c} className="worksheet-choice-chip">
                        <MathDisplay text={c} />
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="worksheet-answer-box" aria-hidden="true">
                  Answer:
                </div>
              </li>
            ))}
          </ol>

          {showAnswers && (
            <section className="worksheet-answers">
              <h3 className="worksheet-answers-title">Answer Key</h3>
              <div className="worksheet-answers-grid">
                {items.map((item, idx) => (
                  <div key={idx} className="worksheet-answer-item">
                    <strong>{idx + 1}.</strong> <MathDisplay text={item.answer} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  );
}

function shuffleArray<T>(pool: readonly T[]): T[] {
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function SpellingWorksheet({
  year,
  missedWords = [],
  customWords,
  customTitle,
  onClose,
}: {
  year: SchoolYear;
  missedWords?: WordEntry[];
  customWords?: WordEntry[];
  customTitle?: string;
  onClose: () => void;
}) {
  const isCustom = Boolean(customWords && customWords.length > 0);
  const bankPool = year >= 2 ? WORDS_BY_YEAR[year as YearLevel] : [];
  const [source, setSource] = useState<"all" | "tricky">("all");
  const [words, setWords] = useState<WordEntry[]>(() =>
    isCustom ? (customWords ?? []).slice(0, 15) : pickTenWords(bankPool)
  );

  const reshuffle = (nextSource: "all" | "tricky" = source) => {
    setSource(nextSource);
    if (isCustom) {
      setWords(shuffleArray((customWords ?? []).slice(0, 15)));
      return;
    }
    const pool = nextSource === "tricky" && missedWords.length > 0 ? missedWords : bankPool;
    setWords(pickTenWords(pool));
  };

  const today = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const heading = isCustom
    ? customTitle || "Friday Spellings — Look – Cover – Write – Check"
    : `${YEAR_THEME[year].label} Look – Cover – Write – Check`;

  return (
    <div className="cert-backdrop" role="dialog" aria-modal="true" aria-label="Print spelling sheet">
      <div className="cert-modal worksheet-modal">
        <div className="worksheet-controls no-print">
          <div className="worksheet-control-group">
            <button
              type="button"
              className={`chip${source === "all" ? " chip--active" : ""}`}
              onClick={() => reshuffle("all")}
            >
              {isCustom ? "Shuffle Order" : "Shuffle 10 Words"}
            </button>
            {!isCustom && missedWords.length > 0 && (
              <button
                type="button"
                className={`chip${source === "tricky" ? " chip--active" : ""}`}
                onClick={() => reshuffle("tricky")}
              >
                Tricky Words ({missedWords.length})
              </button>
            )}
          </div>
          <div className="cert-btn-row">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>
              🖨 Print
            </button>
          </div>
        </div>

        <article className="worksheet-sheet">
          <header className="worksheet-header">
            <div>
              <h2 className="worksheet-title">{heading}</h2>
              <p className="worksheet-meta">
                Name: ________________________ &nbsp;&nbsp; Date: {today}
              </p>
            </div>
            <span className="worksheet-score-box">
              {source === "tricky" ? "Tricky List" : `${words.length} Words`}
            </span>
          </header>

          <p className="worksheet-instructions">
            Read the word carefully, copy it once, then fold the first column back and write it twice from memory.
          </p>

          <table className="lcwc-table">
            <thead>
              <tr>
                <th>Word</th>
                <th>Look &amp; Copy</th>
                <th>Cover &amp; Write 1</th>
                <th>Cover &amp; Write 2</th>
                <th>✓</th>
              </tr>
            </thead>
            <tbody>
              {words.map((entry) => (
                <tr key={entry.id}>
                  <td className="lcwc-word">{entry.word}</td>
                  <td />
                  <td />
                  <td />
                  <td className="lcwc-check" />
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      </div>
    </div>
  );
}

export function WorksheetModal(props: WorksheetModalProps) {
  if (props.kind === "maths") {
    return (
      <MathsWorksheet
        year={props.year}
        topic={props.topic}
        topicLabel={props.topicLabel}
        onClose={props.onClose}
      />
    );
  }
  return (
    <SpellingWorksheet
      year={props.year}
      missedWords={props.missedWords}
      customWords={props.customWords}
      customTitle={props.customTitle}
      onClose={props.onClose}
    />
  );
}
