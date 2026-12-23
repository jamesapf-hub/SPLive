import { useEffect, useRef, useState } from "react";
import { isSchoolPortalHost, recordSkillBatch } from "../../shared/schoolSession";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { CelebrationEffect, getWellDoneMessage } from "../../shared/WellDone";
import { TONAL_BTN_SHADOW } from "../../shared/yearMeta";
import { loadA11yPrefs, speakQuestionText, stopQuestionSpeech, type A11yPrefs } from "../../shared/a11y";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { MathDisplay } from "../year6/components/MathDisplay";
import { QuickMathsVisual, hasQuickMathsVisual } from "./VisualMathsSvg";
import { EquationPrompt } from "../components/EquationPrompt";
import { generateQuickMaths, type QuickMathsQuestion, type QuickMathsTopic } from "./generator";

type Phase = "start" | "active" | "results";

const TOPICS: Array<{ id: QuickMathsTopic; label: string }> = [
  { id: "mixed", label: "Mixed (10 Qs)" },
  { id: "bonds", label: "Number Bonds" },
  { id: "doubles", label: "Doubles & Halves" },
  { id: "division", label: "Division Facts" },
  { id: "time", label: "Telling the Time" },
  { id: "money", label: "UK Money" },
  { id: "fractions", label: "Fractions" },
];

const ALL_TOPIC_IDS: QuickMathsTopic[] = [
  "mixed",
  "bonds",
  "doubles",
  "division",
  "time",
  "money",
  "fractions",
  "shapes",
  "number_sense",
  "measures",
  "geometry",
  "data",
];

const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function QuickMathsApp() {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [topic, setTopic] = useState<QuickMathsTopic>(() => {
    const t = new URLSearchParams(window.location.search).get("topic");
    return ALL_TOPIC_IDS.includes(t as QuickMathsTopic) ? (t as QuickMathsTopic) : "mixed";
  });
  const [questions, setQuestions] = useState<QuickMathsQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [results, setResults] = useState<Array<{ q: QuickMathsQuestion; user: string; ok: boolean }>>([]);
  const [copied, setCopied] = useState(false);
  const [showCert, setShowCert] = useState(false);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());
  const [calmMode, setCalmMode] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (!isSchoolPortalHost()) return undefined;
    let active = true;
    fetch("/api/school/pupil/me", { credentials: "same-origin", cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { prefs?: { calmMode?: boolean } } | null) => {
        if (active && data?.prefs?.calmMode) {
          setCalmMode(true);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (phase !== "active" || calmMode) return undefined;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [phase, calmMode]);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    if (reportedRef.current || results.length === 0) return;
    reportedRef.current = true;
    recordSkillBatch({
      subject: "maths",
      yearGroup: 3,
      skillId: `maths.quick.${topic}`,
      mode: "practice",
      correct: results.filter((r) => r.ok).length,
      total: results.length,
    });
  }, [phase, results, topic]);

  const q = questions[index];
  const isLast = index + 1 >= questions.length;

  useEffect(() => {
    stopQuestionSpeech();
  }, [index, phase]);

  useEffect(() => {
    if (phase !== "active" || !q || q.inputType !== "number") return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key >= "0" && e.key <= "9" && checked === null) {
        e.preventDefault();
        setInput((p) => (p.length < 4 ? p + e.key : p));
      } else if (e.key === "Backspace" && checked === null) {
        e.preventDefault();
        setInput((p) => p.slice(0, -1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (checked !== null) {
          setInput("");
          setChecked(null);
          if (isLast) setPhase("results");
          else setIndex((i) => i + 1);
        } else if (input.trim()) {
          const ok = input.trim() === q.answer;
          setChecked(ok);
          setResults((prev) => [...prev, { q, user: input.trim(), ok }]);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, q, checked, input, isLast]);

  const start = () => {
    setQuestions(generateQuickMaths(topic, 10));
    setIndex(0);
    setInput("");
    setChecked(null);
    setResults([]);
    setElapsedSec(0);
    setPhase("active");
  };

  const submitAnswer = (ans: string) => {
    if (!q || checked !== null) return;
    const ok = ans.trim() === q.answer;
    setInput(ans);
    setChecked(ok);
    setResults((prev) => [...prev, { q, user: ans.trim(), ok }]);
  };

  const next = () => {
    setChecked(null);
    setInput("");
    if (isLast) setPhase("results");
    else setIndex((i) => i + 1);
  };

  const handleShare = async () => {
    const ok = await copyShareUrl({ topic });
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      {phase === "start" && (
        <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="Quick-Fire Numbers">
          <div className="hub-nav-row hub-nav-row--split">
            {!isInstalled ? <a className="back-link" href="/maths/">← All Years</a> : <span />}
            <A11yBar allowReadAloud onPrefsChange={setA11y} />
          </div>

          <div className="blast-start-body">
            <div className="blast-hero">
              <h1 className="title">Quick-Fire Numbers</h1>
              <p className="subtitle">Number bonds, doubles &amp; halves, division facts, and clock reading.</p>
            </div>

            <div className="blast-controls-col">
              <div className="topic-grid topic-grid--7" aria-label="Choose topic">
                {TOPICS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`chip${topic === t.id ? " chip--sky" : ""}`}
                    onClick={() => setTopic(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <label className="checkbox-row" style={{ justifyContent: "center" }}>
                <input
                  type="checkbox"
                  checked={calmMode}
                  onChange={(e) => setCalmMode(e.target.checked)}
                />
                <span>Calm Mode (no timer — take your time)</span>
              </label>

              <button
                type="button"
                className="btn-primary btn-primary--sky"
                style={{ boxShadow: TONAL_BTN_SHADOW }}
                onClick={start}
              >
                Start Quick-Fire (10 Qs)
              </button>

              <InstallShareRow
                isInstalled={isInstalled}
                canPromptInstall={canPromptInstall}
                showIosInstallHint={showIosInstallHint}
                onInstall={() => void promptInstall()}
                onShare={() => void handleShare()}
                copied={copied}
              />
            </div>
          </div>
        </section>
      )}

      {phase === "active" && q && (
        <section
          className={`card card--rainbow y6-q-card${checked === true ? " card--answer-correct" : checked === false ? " card--answer-wrong" : ""}`}
          aria-label={`Question ${index + 1} of ${questions.length}`}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Back</button>
            <span className="q-label">
              Q{index + 1}/{questions.length}
              {!calmMode ? ` · ${elapsedSec}s` : ""}
            </span>
            <div className="top-right">
              {a11y.readAloud && (
                <button
                  type="button"
                  className="sub-chip"
                  aria-label="Read question aloud"
                  onClick={() => speakQuestionText(q.prompt, index + 1)}
                >
                  🔊
                </button>
              )}
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>
          </div>

          <div className="y6-q-body">
            <div className="y6-q-left">
              <div className={`y6-prompt-box${hasQuickMathsVisual(q) ? " y6-prompt-box--compact" : " y6-prompt-box--equation"}`}>
                <EquationPrompt
                  prompt={q.prompt}
                  answer={input}
                  correctAnswer={q.answer}
                  state={checked === null ? "idle" : checked ? "ok" : "bad"}
                  showSlot={q.inputType === "number"}
                />
              </div>

              {hasQuickMathsVisual(q) && (
                <div className="y6-diagram-box">
                  <QuickMathsVisual q={q} />
                </div>
              )}
            </div>

            <div className="y6-q-right">
              {q.inputType === "choice" ? (
                <div className="y6-choices y6-choices--grid">
                  {q.choices?.map((c) => {
                    const isPicked = input === c;
                    const showOk = checked !== null && c === q.answer;
                    const showBad = checked !== null && isPicked && c !== q.answer;
                    return (
                      <button
                        key={c}
                        type="button"
                        disabled={checked !== null}
                        className={`y6-choice-btn y6-choice-btn--center${showOk ? " gps-choice-btn--ok" : ""}${showBad ? " gps-choice-btn--bad" : ""}`}
                        onClick={() => submitAnswer(c)}
                      >
                        {showOk && <span className="y6-choice-check">✓</span>}
                        {showBad && <span className="y6-choice-check">✗</span>}
                        <MathDisplay text={c} />
                      </button>
                    );
                  })}
                </div>
              ) : (
                checked === null && (
                  <div className="y6-keypad" role="group" aria-label="Number keypad">
                    {PAD.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className="key-btn y6-key"
                        onClick={() => setInput((p) => (p.length < 4 ? p + d : p))}
                      >
                        {d}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="key-btn key-btn--back y6-key"
                      onClick={() => setInput((p) => p.slice(0, -1))}
                    >
                      ⌫
                    </button>
                    <button
                      type="button"
                      className="key-btn y6-key"
                      onClick={() => setInput((p) => (p.length < 4 ? p + "0" : p))}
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
                )
              )}

              {checked !== null && (
                <div className={`feedback ${checked ? "feedback--correct" : "feedback--wrong"}`} role="status">
                  <div className="feedback-head">
                    <span className={`feedback-badge${checked ? "" : " feedback-badge--wrong"}`}>
                      {checked ? "Correct!" : `Answer: ${q.answer}`}
                    </span>
                  </div>
                  <p className="y6-explanation">{q.explanation}</p>
                </div>
              )}

              {checked !== null && (
                <div className="y6-q-actions">
                  <button type="button" className="btn-primary btn-primary--sky" onClick={next}>
                    {isLast ? "See Results →" : "Next →"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {phase === "results" && (() => {
        const score = results.filter((r) => r.ok).length;
        const pct = Math.round((score / results.length) * 100);
        const topicLabel = TOPICS.find((t) => t.id === topic)?.label ?? "Quick-Fire Numbers";
        return (
          <>
            <CelebrationEffect score={score} total={results.length} />
            <section className="card card--rainbow card--results" aria-label="Quick Maths Results">
              <div className="results-header">
                <span className="badge badge--sky">{topicLabel}</span>
                <div className="score-ring">
                  <span className="score-main">{score}</span>
                  <span className="score-total">/ {results.length}</span>
                </div>
                <h2 className="results-message">{getWellDoneMessage(score, results.length)}</h2>
                <span className="pill pill--mint">{pct}%</span>
              </div>

            <div className="results-list" role="list">
              {results.map((r, i) => (
                <div
                  key={`${r.q.id}-${i}`}
                  role="listitem"
                  className={`result-row ${r.ok ? "result-row--correct" : "result-row--wrong"}`}
                >
                  <span className="result-num">{i + 1}</span>
                  <span className="result-target">{r.q.prompt}</span>
                  <span className={`result-answer ${r.ok ? "result-answer--ok" : "result-answer--bad"}`}>
                    {r.ok ? `✓ ${r.user}` : `${r.user} → ${r.q.answer}`}
                  </span>
                </div>
              ))}
            </div>

            <div className="results-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
                🖨 Print Certificate
              </button>
              <button type="button" className="btn-primary btn-primary--sky" onClick={start}>
                Play Again
              </button>
              <button type="button" className="btn-secondary" onClick={() => setPhase("start")}>
                Topics
              </button>
            </div>

            {showCert && (
              <CertificateModal
                title={`Quick-Fire Numbers — ${topicLabel}`}
                scoreText={`${score} / ${results.length} (${pct}%)`}
                onClose={() => setShowCert(false)}
              />
            )}
            </section>
          </>
        );
      })()}
    </main>
  );
}
