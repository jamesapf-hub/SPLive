import { useState } from "react";
import { buildDailyBlast, type BlastYear } from "../daily/blastBuilder";
import { generateElevenPlusQuestions } from "../elevenplus/generator";
import { NvrDiagram } from "../elevenplus/nvrSvg";
import type { ElevenPlusTopic } from "../elevenplus/types";
import { generateExploreQuestions } from "../explore/generator";
import type { ExploreStage, ExploreSubject, ExploreTopicId, LanguageChoice } from "../explore/types";
import { generateCewDrill, generateYearSpag } from "../english/spag/spagGenerator";
import type { SpagTopic, SpagYear } from "../english/spag/types";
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
    }
  | {
      kind: "spag";
      year: 1 | SpagYear;
      topic: SpagTopic;
      cewOnly?: boolean;
      onClose: () => void;
    }
  | {
      kind: "elevenplus";
      topic: ElevenPlusTopic;
      onClose: () => void;
    }
  | {
      kind: "blast";
      year: BlastYear;
      onClose: () => void;
    }
  | {
      kind: "explore";
      subject: ExploreSubject;
      stage: ExploreStage | "all";
      language: LanguageChoice;
      year?: number;
      allowedTopics?: readonly ExploreTopicId[];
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
            <div style={{ display: "inline-flex", gap: 8 }} role="tablist" aria-label="Question count">
              {([10, 16] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  role="tab"
                  aria-selected={count === n}
                  className={`chip${count === n ? " chip--active" : ""}`}
                  onClick={() => regenerate(n)}
                >
                  {n} Qs
                </button>
              ))}
            </div>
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

        <div className="worksheet-body">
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
          <div
            className="worksheet-control-group"
            role={!isCustom && missedWords.length > 0 ? "tablist" : undefined}
            aria-label={!isCustom && missedWords.length > 0 ? "Word list source" : undefined}
          >
            <button
              type="button"
              role={!isCustom && missedWords.length > 0 ? "tab" : undefined}
              aria-selected={!isCustom && missedWords.length > 0 ? source === "all" : undefined}
              className={`chip${source === "all" ? " chip--active" : ""}`}
              onClick={() => reshuffle("all")}
            >
              {isCustom ? "Shuffle Order" : "Shuffle 10 Words"}
            </button>
            {!isCustom && missedWords.length > 0 && (
              <button
                type="button"
                role="tab"
                aria-selected={source === "tricky"}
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

        <div className="worksheet-body">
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
    </div>
  );
}

function GenericChoiceWorksheet({
  title,
  items,
  onRegenerate,
  onClose,
}: {
  title: string;
  items: Array<{ prompt: string; sub?: string; choices?: string[]; answer: string; visual?: React.ReactNode }>;
  onRegenerate: () => void;
  onClose: () => void;
}) {
  const [showAnswers, setShowAnswers] = useState(true);
  const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="cert-backdrop" role="dialog" aria-modal="true" aria-label={`Print ${title}`}>
      <div className="cert-modal worksheet-modal">
        <div className="worksheet-controls no-print">
          <div className="worksheet-control-group">
            <button type="button" className="chip" onClick={onRegenerate}>↻ New Questions</button>
            <button type="button" className={`chip${showAnswers ? " chip--active" : ""}`} onClick={() => setShowAnswers((s) => !s)}>
              Answer Key: {showAnswers ? "On" : "Off"}
            </button>
          </div>
          <div className="cert-btn-row">
            <button type="button" className="btn-secondary" onClick={onClose}>Close</button>
            <button type="button" className="btn-primary" onClick={() => window.print()}>🖨 Print</button>
          </div>
        </div>
        <div className="worksheet-body">
          <article className="worksheet-sheet">
            <header className="worksheet-header">
              <div>
                <h2 className="worksheet-title">{title}</h2>
                <p className="worksheet-meta">Name: ________________________ &nbsp;&nbsp; Date: {today}</p>
              </div>
              <span className="worksheet-score-box">Score: &nbsp;&nbsp;&nbsp; / {items.length}</span>
            </header>
            <ol className="worksheet-grid">
              {items.map((item, idx) => (
                <li key={idx} className="worksheet-q-card">
                  <div className="worksheet-q-head">
                    <span className="worksheet-q-num">{idx + 1}.</span>
                    <span className="worksheet-q-prompt">{item.prompt}</span>
                  </div>
                  {item.sub && <p className="worksheet-meta" style={{ margin: "4px 0" }}>{item.sub}</p>}
                  {item.visual && <div className="worksheet-q-visual">{item.visual}</div>}
                  {item.choices && item.choices.length > 0 && (
                    <div className="worksheet-q-choices">
                      {item.choices.map((c) => (
                        <span key={c} className="worksheet-choice-chip">{c}</span>
                      ))}
                    </div>
                  )}
                  <div className="worksheet-answer-box" aria-hidden="true">Answer:</div>
                </li>
              ))}
            </ol>
            {showAnswers && (
              <section className="worksheet-answers">
                <h3 className="worksheet-answers-title">Answer Key</h3>
                <div className="worksheet-answers-grid">
                  {items.map((item, idx) => (
                    <div key={idx} className="worksheet-answer-item"><strong>{idx + 1}.</strong> {item.answer}</div>
                  ))}
                </div>
              </section>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}

function SpagWorksheet({ year, topic, cewOnly, onClose }: { year: 1 | SpagYear; topic: SpagTopic; cewOnly?: boolean; onClose: () => void }) {
  const [qs, setQs] = useState(() => (cewOnly || year === 1 ? generateCewDrill(year === 2 ? 2 : 1, 10) : generateYearSpag(year as SpagYear, topic, 10)));
  return (
    <GenericChoiceWorksheet
      title={cewOnly || year === 1 ? `Year ${year} Common Exception Words` : `Year ${year} SPaG Practice`}
      items={qs.map((q) => ({ prompt: q.prompt, sub: q.sentence, choices: q.choices, answer: q.answer }))}
      onRegenerate={() => setQs(cewOnly || year === 1 ? generateCewDrill(year === 2 ? 2 : 1, 10) : generateYearSpag(year as SpagYear, topic, 10))}
      onClose={onClose}
    />
  );
}

function ElevenPlusWorksheet({ topic, onClose }: { topic: ElevenPlusTopic; onClose: () => void }) {
  const [qs, setQs] = useState(() => generateElevenPlusQuestions(topic, 10));
  return (
    <GenericChoiceWorksheet
      title="11+ Reasoning Practice Sheet"
      items={qs.map((q) => ({
        prompt: q.prompt,
        sub: q.clue,
        choices: q.choices,
        visual: q.diagram ? <NvrDiagram spec={q.diagram} uid={`ws-${q.id}`} /> : undefined,
        answer: q.choices ? q.choices[q.answerIndex] : `Option ${q.answerIndex + 1}`,
      }))}
      onRegenerate={() => setQs(generateElevenPlusQuestions(topic, 10))}
      onClose={onClose}
    />
  );
}

function BlastWorksheet({ year, onClose }: { year: BlastYear; onClose: () => void }) {
  const [items, setItems] = useState(() => buildDailyBlast(year));
  return (
    <GenericChoiceWorksheet
      title={`${YEAR_THEME[year].label} 5-Min Blast Sheet`}
      items={items.map((it) => {
        if (it.kind === "times_table") return { prompt: `${it.left} × ${it.right} =`, answer: String(it.answer) };
        if (it.kind === "quick_maths") return { prompt: it.q.prompt, choices: it.q.choices, visual: hasQuickMathsVisual(it.q) ? <QuickMathsVisual q={it.q} compact /> : undefined, answer: it.q.answer };
        if (it.kind === "phonics") return { prompt: `Read & write: ${it.word.word}`, answer: it.word.word };
        if (it.kind === "spelling") return { prompt: "Spell the missing word", sub: it.entry.sentence, answer: it.entry.word };
        if (it.kind === "y6_maths") return { prompt: it.q.prompt, answer: it.q.acceptedAnswers[0] ?? "" };
        return { prompt: it.q.prompt, answer: it.q.explanation };
      })}
      onRegenerate={() => setItems(buildDailyBlast(year))}
      onClose={onClose}
    />
  );
}

function ExploreWorksheet({ subject, stage, language, year, allowedTopics, onClose }: { subject: ExploreSubject; stage: ExploreStage | "all"; language: LanguageChoice; year?: number; allowedTopics?: readonly ExploreTopicId[]; onClose: () => void }) {
  const [qs, setQs] = useState(() => generateExploreQuestions(subject, stage, language, 8, undefined, allowedTopics, year));
  const yearLabel = year !== undefined ? YEAR_THEME[year as SchoolYear]?.label : "";
  const subjectLabel = subject.charAt(0).toUpperCase() + subject.slice(1);
  return (
    <GenericChoiceWorksheet
      title={`${yearLabel ? `${yearLabel} ` : ""}Other Topics — ${subjectLabel} Practice Sheet`}
      items={qs.map((q) => ({ prompt: q.prompt, choices: q.choices, answer: q.answer }))}
      onRegenerate={() => setQs(generateExploreQuestions(subject, stage, language, 8, undefined, allowedTopics, year))}
      onClose={onClose}
    />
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
  if (props.kind === "spag") {
    return <SpagWorksheet year={props.year} topic={props.topic} cewOnly={props.cewOnly} onClose={props.onClose} />;
  }
  if (props.kind === "elevenplus") {
    return <ElevenPlusWorksheet topic={props.topic} onClose={props.onClose} />;
  }
  if (props.kind === "blast") {
    return <BlastWorksheet year={props.year} onClose={props.onClose} />;
  }
  if (props.kind === "explore") {
    return <ExploreWorksheet subject={props.subject} stage={props.stage} language={props.language} year={props.year} allowedTopics={props.allowedTopics} onClose={props.onClose} />;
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
