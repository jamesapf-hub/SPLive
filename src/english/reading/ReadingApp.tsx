import { useState } from "react";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { InstallShareRow } from "../../shared/InstallShareRow";
import { CelebrationEffect, getWellDoneMessage } from "../../shared/WellDone";
import { copyShareUrl } from "../../shared/shareLink";
import { usePwa } from "../../shared/usePwa";
import { READING_DOMAIN_META, READING_PASSAGES, type ReadingPassage } from "./passages";

type Phase = "start" | "active" | "results";

interface ReadingAppProps {
  embedded?: boolean;
  onExit?: () => void;
}

export function ReadingApp({ embedded = false, onExit }: ReadingAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const ok = await copyShareUrl({});
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };
  const [passage, setPassage] = useState<ReadingPassage>(READING_PASSAGES[0]);
  const [qIdx, setQIdx] = useState(0);
  const [choiceIdx, setChoiceIdx] = useState<number | null>(null);
  const [wordIdx, setWordIdx] = useState<number | null>(null);
  const [tfMap, setTfMap] = useState<Record<number, boolean>>({});
  const [checked, setChecked] = useState<boolean | null>(null);
  const [scores, setScores] = useState<Array<{ qPrompt: string; ok: boolean }>>([]);
  const [showCert, setShowCert] = useState(false);

  const q = passage.questions[qIdx];
  const tokens = passage.text.split(/\s+/);
  const isLast = qIdx + 1 >= passage.questions.length;

  const startPassage = (p: ReadingPassage) => {
    setPassage(p);
    setQIdx(0);
    setChoiceIdx(null);
    setWordIdx(null);
    setTfMap({});
    setChecked(null);
    setScores([]);
    setPhase("active");
  };

  const canCheck =
    q.kind === "choice"
      ? choiceIdx !== null
      : q.kind === "find_word"
        ? wordIdx !== null
        : Object.keys(tfMap).length === q.statements.length;

  const check = () => {
    let ok = false;
    if (q.kind === "choice") ok = choiceIdx === q.correctIndex;
    else if (q.kind === "find_word") ok = wordIdx === q.correctTokenIndex;
    else ok = q.statements.every((s, i) => tfMap[i] === s.answer);
    setChecked(ok);
    setScores((prev) => [...prev, { qPrompt: q.prompt, ok }]);
  };

  const next = () => {
    setChoiceIdx(null);
    setWordIdx(null);
    setTfMap({});
    setChecked(null);
    if (isLast) setPhase("results");
    else setQIdx((i) => i + 1);
  };

  return (
    <main className="app-shell">
      {!isOnline && <div className="offline-pill" role="status">Offline mode • ready to play</div>}

      {phase === "start" && (
        <section className="card card--rainbow reading-start-card start-screen" aria-label="Quick-Fire Reading">
          <div className="hub-nav-row hub-nav-row--split">
            {embedded && onExit ? (
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← Year 6
              </button>
            ) : !isInstalled ? (
              <a className="back-link" href="/english/">← All Years</a>
            ) : (
              <span />
            )}
            <A11yBar allowReadAloud={false} />
          </div>

          <h1 className="title">Quick-Fire Reading</h1>
          <p className="subtitle">Pick a short story or fact file — 3 SATs-style questions each.</p>

          <div className="reading-grid">
            {READING_PASSAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                className="y6-paper-btn reading-pick-btn"
                onClick={() => startPassage(p)}
              >
                <span className="y6-paper-title">{p.title}</span>
                <span className="y6-paper-meta">{p.genre} • 3 questions</span>
              </button>
            ))}
          </div>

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
          className={`card card--rainbow reading-card${checked === true ? " card--answer-correct" : checked === false ? " card--answer-wrong" : ""}`}
          aria-label={passage.title}
        >
          <div className="top-bar">
            <button type="button" className="btn-ghost" onClick={() => setPhase("start")}>← Passages</button>
            <span className="q-label">Q{qIdx + 1}/3</span>
            <A11yBar allowReadAloud={false} />
          </div>

          <div className="reading-split">
            <div className="reading-passage-pane">
              <div className="y6-q-badges">
                <h2 className="reading-title">{passage.title}</h2>
              </div>

              {q.kind === "find_word" ? (
                <div className="gps-sentence-tokens reading-tokens" role="group" aria-label="Tap a word in the passage">
                  {tokens.map((tok, i) => {
                    const picked = wordIdx === i;
                    const showOk = checked !== null && i === q.correctTokenIndex;
                    const showBad = checked !== null && picked && i !== q.correctTokenIndex;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={checked !== null}
                        className={`gps-word-btn${picked ? " reading-word--selected" : ""}${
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
                <p className="reading-text">{passage.text}</p>
              )}
            </div>

            <div className="reading-q-pane">
              <span
                className="y6-domain-tag"
                style={{
                  alignSelf: "flex-start",
                  backgroundColor: `${READING_DOMAIN_META[q.domain].color}18`,
                  color: READING_DOMAIN_META[q.domain].color,
                }}
              >
                {READING_DOMAIN_META[q.domain].label}
              </span>

              <p className="gps-prompt">{q.prompt}</p>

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
                        className={`y6-choice-btn${active ? " reading-choice--active" : ""}${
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
                  {q.statements.map((st, i) => (
                    <div key={st.text} className="gps-classify-row">
                      <span className="gps-classify-text">{st.text}</span>
                      <div className="gps-classify-btns">
                        <button
                          type="button"
                          disabled={checked !== null}
                          className={`sub-chip${tfMap[i] === true ? " chip--purple" : ""}`}
                          onClick={() => setTfMap((p) => ({ ...p, [i]: true }))}
                        >
                          True
                        </button>
                        <button
                          type="button"
                          disabled={checked !== null}
                          className={`sub-chip${tfMap[i] === false ? " chip--purple" : ""}`}
                          onClick={() => setTfMap((p) => ({ ...p, [i]: false }))}
                        >
                          False
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {q.kind === "find_word" && wordIdx !== null && (
                <p className="gps-gap-preview">
                  <span className="gps-gap-preview-label">Picked:</span> {tokens[wordIdx].replace(/[.,!?]+$/g, "")}
                </p>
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
                    className="btn-primary btn-primary--purple"
                    disabled={!canCheck}
                    onClick={check}
                  >
                    Check Answer
                  </button>
                ) : (
                  <button type="button" className="btn-primary btn-primary--purple" onClick={next}>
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
          <>
            <CelebrationEffect score={okCount} total={scores.length} />
            <section className="card card--rainbow card--results" aria-label="Reading Results">
              <div className="results-header">
                <span className="badge badge--purple">{passage.title}</span>
                <div className="score-ring">
                  <span className="score-main">{okCount}</span>
                  <span className="score-total">/ {scores.length}</span>
                </div>
                <h2 className="results-message">{getWellDoneMessage(okCount, scores.length)}</h2>
              </div>

            <div className="results-list" role="list">
              {scores.map((s, i) => (
                <div key={i} className={`result-row ${s.ok ? "result-row--correct" : "result-row--wrong"}`}>
                  <span className="result-num">Q{i + 1}</span>
                  <span className="y6-res-prompt">{s.qPrompt}</span>
                  <span className={`result-status ${s.ok ? "result-status--ok" : "result-status--bad"}`}>
                    {s.ok ? "✓" : "✗"}
                  </span>
                </div>
              ))}
            </div>

            <div className="results-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
                🖨 Print Certificate
              </button>
              <button type="button" className="btn-primary btn-primary--purple" onClick={() => setPhase("start")}>
                Another Passage
              </button>
            </div>

            {showCert && (
              <CertificateModal
                title={`Quick-Fire Reading — ${passage.title}`}
                scoreText={`${okCount} / ${scores.length}`}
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
