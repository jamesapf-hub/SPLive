import { useEffect, useMemo, useState } from "react";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { CelebrationEffect, getWellDoneMessage } from "../../shared/WellDone";
import { recordSkillBatch } from "../../shared/schoolSession";
import { getReadingDomainMeta, getReadingPassagesForYear } from "./passages";
import type { ReadingPassage } from "./types";

interface ReadingSatsPaperProps {
  onExit: () => void;
}

function pickThreePassages(): ReadingPassage[] {
  const pool = getReadingPassagesForYear(6);
  const classic = pool.find((p) => p.category === "classic");
  const nonFiction = pool.find((p) => p.category === "non_fiction");
  const fiction = pool.find((p) => p.category === "fiction");
  const picked = [classic, nonFiction, fiction].filter((p): p is ReadingPassage => Boolean(p));
  for (const p of pool) {
    if (picked.length >= 3) break;
    if (!picked.some((x) => x.id === p.id)) picked.push(p);
  }
  return picked.slice(0, 3);
}

export function ReadingSatsPaper({ onExit }: ReadingSatsPaperProps) {
  const passages = useMemo(() => pickThreePassages(), []);
  const [phase, setPhase] = useState<"intro" | "active" | "results">("intro");
  const [timed, setTimed] = useState(true);
  const [remainingSec, setRemainingSec] = useState(60 * 60);
  const [activeText, setActiveText] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showCert, setShowCert] = useState(false);

  const isExamActive = phase === "active" && timed;

  useEffect(() => {
    document.body.classList.toggle("exam-body", isExamActive);
    return () => document.body.classList.remove("exam-body");
  }, [isExamActive]);

  useEffect(() => {
    if (!isExamActive) return undefined;
    const id = window.setInterval(() => {
      setRemainingSec((s) => {
        if (s <= 1) {
          setPhase("results");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isExamActive]);

  const flatQuestions = useMemo(
    () =>
      passages.flatMap((p) =>
        p.questions.map((q, qi) => ({
          key: `${p.id}-${qi}`,
          passage: p,
          q,
        }))
      ),
    [passages]
  );

  const markPaper = () => {
    let correct = 0;
    for (const item of flatQuestions) {
      const picked = answers[item.key];
      if (item.q.kind === "choice" && picked === String(item.q.correctIndex)) correct += 1;
      else if (item.q.kind === "yes_no" && picked === String(item.q.answer)) correct += 1;
      else if (item.q.kind === "true_false" && picked === "self_ok") correct += 1;
      else if (item.q.kind === "find_word" && picked === "self_ok") correct += 1;
    }
    return { correct, total: flatQuestions.length };
  };

  const finishPaper = () => {
    const { correct, total } = markPaper();
    setPhase("results");
    recordSkillBatch({
      subject: "reading",
      yearGroup: 6,
      skillId: "reading.y6.sats_paper",
      mode: timed ? "test" : "practice",
      correct,
      total,
    });
  };

  const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const currentPassage = passages[activeText];
  const { correct: finalScore, total: finalTotal } = markPaper();

  const domainBreakdown = useMemo(() => {
    const map = new Map<string, { label: string; ok: number; total: number }>();
    for (const item of flatQuestions) {
      const dom = item.q.domain;
      const cur = map.get(dom) ?? { label: getReadingDomainMeta(dom, 6).label, ok: 0, total: 0 };
      cur.total += 1;
      const picked = answers[item.key];
      if (
        (item.q.kind === "choice" && picked === String(item.q.correctIndex)) ||
        (item.q.kind === "yes_no" && picked === String(item.q.answer)) ||
        ((item.q.kind === "true_false" || item.q.kind === "find_word") && picked === "self_ok")
      ) {
        cur.ok += 1;
      }
      map.set(dom, cur);
    }
    return Array.from(map.entries());
  }, [flatQuestions, answers]);

  return (
    <main className="app-shell">
      {phase === "intro" && (
        <section className="card card--rainbow card--wide start-screen" aria-label="Year 6 Reading SATs Paper">
          <div className="hub-nav-row hub-nav-row--split">
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Reading
            </button>
            <A11yBar allowReadAloud={false} />
          </div>
          <h1 className="title">KS2 Reading SATs-Format Mock</h1>
          <p className="subtitle">
            100% original SATs-format mock paper (never real STA past papers). 3 extracts ({passages.map((p) => p.title).join(" • ")}) — {flatQuestions.length} marks.
          </p>
          <div className="mode-toggle" style={{ maxWidth: 320, margin: "0 auto 14px" }}>
            <button
              type="button"
              className={`mode-btn${!timed ? " mode-btn--active" : ""}`}
              style={!timed ? { background: "#0D9488", color: "#fff" } : undefined}
              onClick={() => setTimed(false)}
            >
              Calm (Untimed)
            </button>
            <button
              type="button"
              className={`mode-btn${timed ? " mode-btn--active" : ""}`}
              style={timed ? { background: "#0D9488", color: "#fff" } : undefined}
              onClick={() => setTimed(true)}
            >
              60-Min Exam
            </button>
          </div>
          <button
            type="button"
            className="btn-primary"
            style={{ background: "#0D9488" }}
            onClick={() => {
              setRemainingSec(60 * 60);
              setPhase("active");
            }}
          >
            Start Reading Paper
          </button>
        </section>
      )}

      {phase === "active" && currentPassage && (
        <section className={`card card--wide${isExamActive ? " card--exam" : " card--rainbow"}`} aria-label="Active Reading SATs Paper">
          <div className="top-bar">
            <button type="button" className="back-link back-link--btn" onClick={() => setPhase("intro")}>
              ← Back
            </button>
            <span className="q-label">
              Text {activeText + 1}/{passages.length}
              {timed ? ` • ${fmtClock(remainingSec)}` : ""}
            </span>
            <A11yBar allowReadAloud={false} />
          </div>

          <div className="reading-filter-row">
            {passages.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                className={`sub-chip${activeText === idx ? " chip--purple" : ""}`}
                onClick={() => setActiveText(idx)}
              >
                Text {idx + 1}: {p.title}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14, textAlign: "left" }}>
            <div style={{ background: "#f8fafc", border: "2px solid #cbd5e1", borderRadius: 12, padding: 14, maxHeight: "50dvh", overflowY: "auto", lineHeight: 1.6 }}>
              <h3 style={{ margin: "0 0 8px" }}>{currentPassage.title}</h3>
              <p style={{ margin: 0, whiteSpace: "pre-line" }}>{currentPassage.text}</p>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: "50dvh", overflowY: "auto" }}>
              {currentPassage.questions.map((q, qi) => {
                const key = `${currentPassage.id}-${qi}`;
                const picked = answers[key];
                return (
                  <div key={key} style={{ background: "#fff", border: "1px solid #cbd5e1", borderRadius: 10, padding: 12 }}>
                    <p style={{ margin: "0 0 8px", fontWeight: 700 }}>{qi + 1}. {q.prompt}</p>
                    {q.kind === "choice" && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {q.options.map((opt, oi) => (
                          <button
                            key={opt}
                            type="button"
                            className={`chip${picked === String(oi) ? " chip--active" : ""}`}
                            style={{ textAlign: "left" }}
                            onClick={() => setAnswers((prev) => ({ ...prev, [key]: String(oi) }))}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    )}
                    {q.kind === "yes_no" && (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button type="button" className={`chip${picked === "true" ? " chip--active" : ""}`} onClick={() => setAnswers((prev) => ({ ...prev, [key]: "true" }))}>Yes</button>
                        <button type="button" className={`chip${picked === "false" ? " chip--active" : ""}`} onClick={() => setAnswers((prev) => ({ ...prev, [key]: "false" }))}>No</button>
                      </div>
                    )}
                    {(q.kind === "true_false" || q.kind === "find_word") && (
                      <button
                        type="button"
                        className={`chip${picked === "self_ok" ? " chip--active" : ""}`}
                        onClick={() => setAnswers((prev) => ({ ...prev, [key]: "self_ok" }))}
                      >
                        {picked === "self_ok" ? "✓ Answered on paper" : "Mark answered on paper"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="results-actions" style={{ marginTop: 14 }}>
            <button type="button" className="btn-primary" onClick={finishPaper}>
              Finish &amp; Mark Paper
            </button>
          </div>
        </section>
      )}

      {phase === "results" && (
        <section className="card card--rainbow card--wide results-screen" aria-label="Reading SATs Results">
          <CelebrationEffect score={finalScore} total={finalTotal} />
          <h1 className="title">{getWellDoneMessage(finalScore, finalTotal)}</h1>
          <p className="subtitle">
            Reading Paper: <strong>{finalScore}</strong> / {finalTotal}
          </p>
          <div className="results-list">
            {domainBreakdown.map(([dom, stats]) => (
              <div key={dom} className="result-row result-row--ok">
                <span className="result-mark">{dom}</span>
                <span className="result-text">
                  <strong>{stats.label}</strong>: {stats.ok}/{stats.total}
                </span>
              </div>
            ))}
          </div>
          <div className="results-actions">
            <button type="button" className="btn-primary" onClick={() => setShowCert(true)}>🏆 Certificate</button>
            <button type="button" className="btn-secondary" onClick={onExit}>Back to Reading</button>
          </div>
          {showCert && <CertificateModal title="KS2 Reading SATs-Format Mock" scoreText={`${finalScore} / ${finalTotal}`} onClose={() => setShowCert(false)} />}
        </section>
      )}
    </main>
  );
}
