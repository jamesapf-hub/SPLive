import { useEffect, useState } from "react";
import type { ReadingPassage } from "../../english/reading/types";
import type { SpagQuestion } from "../../english/spag/types";
import { EquationPrompt } from "../../maths/components/EquationPrompt";
import { QuickMathsVisual, hasQuickMathsVisual } from "../../maths/quick/VisualMathsSvg";
import type { QuickMathsQuestion } from "../../maths/quick/generator";
import { MathDisplay } from "../../maths/year6/components/MathDisplay";
import { A11yBar } from "../../shared/A11yBar";
import { CertificateModal } from "../../shared/CertificateModal";
import { IconTileGrid } from "../../shared/IconTileGrid";
import { PageHeader } from "../../shared/PageHeader";
import type { TileIconName } from "../../shared/TileIcon";
import { CelebrationEffect, getWellDoneMessage } from "../../shared/WellDone";
import { loadA11yPrefs, speakQuestionText, type A11yPrefs } from "../../shared/a11y";
import { recordSkillBatch } from "../../shared/schoolSession";
import { TONAL_BTN_SHADOW, YEAR_THEME } from "../../shared/yearMeta";
import {
  KS1_SAT_PAPERS,
  generateKs1Gps,
  generateKs1MathsP1,
  generateKs1MathsP2,
  generateKs1Reading,
  type Ks1PaperId,
} from "./ks1SatsGenerator";
import "./ks1Sats.css";

interface Ks1SatsAppProps {
  onExit: () => void;
}

interface ScoreRow {
  label: string;
  user: string;
  expected: string;
  ok: boolean;
}

const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

const KS1_PAPER_STYLE: Record<Ks1PaperId, { icon: TileIconName; accent: string; bg: string; border: string }> = {
  maths_p1: { icon: "plus", accent: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
  maths_p2: { icon: "puzzle", accent: "#7C3AED", bg: "#F5F3FF", border: "#DDD6FE" },
  gps: { icon: "pen", accent: "#D97706", bg: "#FFFBEB", border: "#FDE68A" },
  reading: { icon: "book", accent: "#059669", bg: "#ECFDF5", border: "#A7F3D0" },
};

export function Ks1SatsApp({ onExit }: Ks1SatsAppProps) {
  const theme = YEAR_THEME[2];
  const [phase, setPhase] = useState<"start" | "active" | "results">("start");
  const [paperId, setPaperId] = useState<Ks1PaperId>("maths_p1");
  const [timed, setTimed] = useState(true);
  const [remainingSec, setRemainingSec] = useState(20 * 60);
  const [a11y, setA11y] = useState<A11yPrefs>(() => loadA11yPrefs());

  const [mathsQs, setMathsQs] = useState<QuickMathsQuestion[]>([]);
  const [gpsQs, setGpsQs] = useState<SpagQuestion[]>([]);
  const [passages, setPassages] = useState<ReadingPassage[]>([]);
  const [readIdx, setReadIdx] = useState<{ p: number; q: number }>({ p: 0, q: 0 });
  const [index, setIndex] = useState(0);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<boolean | null>(null);
  const [rows, setRows] = useState<ScoreRow[]>([]);
  const [showCert, setShowCert] = useState(false);

  const paperMeta = KS1_SAT_PAPERS.find((p) => p.id === paperId) ?? KS1_SAT_PAPERS[0];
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

  const startPaper = (id: Ks1PaperId) => {
    const meta = KS1_SAT_PAPERS.find((p) => p.id === id) ?? KS1_SAT_PAPERS[0];
    setPaperId(id);
    setRemainingSec(meta.minutes * 60);
    setIndex(0);
    setReadIdx({ p: 0, q: 0 });
    setInput("");
    setChecked(null);
    setRows([]);
    if (id === "maths_p1") {
      setMathsQs(generateKs1MathsP1());
      setGpsQs([]);
      setPassages([]);
    } else if (id === "maths_p2") {
      setMathsQs(generateKs1MathsP2());
      setGpsQs([]);
      setPassages([]);
    } else if (id === "gps") {
      setGpsQs(generateKs1Gps());
      setMathsQs([]);
      setPassages([]);
    } else {
      setPassages(generateKs1Reading());
      setMathsQs([]);
      setGpsQs([]);
    }
    setPhase("active");
  };

  const finish = (nextRows: ScoreRow[]) => {
    setRows(nextRows);
    setPhase("results");
    recordSkillBatch({
      subject: paperId === "gps" ? "gps" : paperId === "reading" ? "reading" : "maths",
      yearGroup: 2,
      skillId: `ks1_sats.y2.${paperId}`,
      mode: timed ? "test" : "practice",
      correct: nextRows.filter((r) => r.ok).length,
      total: nextRows.length,
    });
  };

  const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const qMaths = paperId === "maths_p1" || paperId === "maths_p2" ? mathsQs[index] : undefined;
  const qGps = paperId === "gps" ? gpsQs[index] : undefined;
  const curPassage = paperId === "reading" ? passages[readIdx.p] : undefined;
  const curReadQ = curPassage ? curPassage.questions[readIdx.q] : undefined;

  const totalItems =
    paperId === "reading"
      ? passages.reduce((sum, p) => sum + p.questions.length, 0)
      : paperId === "gps"
        ? gpsQs.length
        : mathsQs.length;

  const currentNumber =
    paperId === "reading"
      ? passages.slice(0, readIdx.p).reduce((s, p) => s + p.questions.length, 0) + readIdx.q + 1
      : index + 1;

  const score = rows.filter((r) => r.ok).length;

  const handleSubmitMaths = (val: string) => {
    if (!qMaths || checked !== null) return;
    const ok = val.trim() === qMaths.answer;
    setInput(val);
    setChecked(ok);
    setRows((prev) => [
      ...prev,
      { label: qMaths.prompt, user: val.trim(), expected: qMaths.answer, ok },
    ]);
  };

  const handleSubmitGps = (choice: string) => {
    if (!qGps || checked !== null) return;
    const ok = choice === qGps.answer;
    setInput(choice);
    setChecked(ok);
    setRows((prev) => [
      ...prev,
      { label: qGps.prompt, user: choice, expected: qGps.answer, ok },
    ]);
  };

  const handleSubmitRead = (idxChoice: number) => {
    if (!curReadQ || curReadQ.kind !== "choice" || checked !== null) return;
    const ok = idxChoice === curReadQ.correctIndex;
    const userTxt = curReadQ.options[idxChoice] ?? "";
    const expTxt = curReadQ.options[curReadQ.correctIndex] ?? "";
    setInput(userTxt);
    setChecked(ok);
    setRows((prev) => [...prev, { label: curReadQ.prompt, user: userTxt, expected: expTxt, ok }]);
  };

  const handleNext = () => {
    setInput("");
    setChecked(null);
    if (paperId === "reading") {
      if (!curPassage) return;
      if (readIdx.q + 1 < curPassage.questions.length) {
        setReadIdx({ p: readIdx.p, q: readIdx.q + 1 });
      } else if (readIdx.p + 1 < passages.length) {
        setReadIdx({ p: readIdx.p + 1, q: 0 });
      } else {
        finish(rows);
      }
      return;
    }
    if (index + 1 < totalItems) setIndex((i) => i + 1);
    else finish(rows);
  };

  return (
    <main className="app-shell">
      {phase === "start" && (
        <section className="card card--rainbow card--wide start-screen" aria-label="Year 2 SATs-Format Mocks">
          <PageHeader
            left={
              <button type="button" className="back-link back-link--btn" onClick={onExit}>
                ← Year 2
              </button>
            }
            allowReadAloud
            onPrefsChange={setA11y}
          />

          <h1 className="title">Year 2 SATs-Format Mocks</h1>
          <p className="subtitle">100% original SATs-format mock papers (never real STA past papers) — calm or timed.</p>

          <div className="mode-toggle" role="tablist" aria-label="Choose mode">
            <button
              type="button"
              role="tab"
              aria-selected={!timed}
              className={`mode-btn${!timed ? " mode-btn--active" : ""}`}
              style={!timed ? { background: theme.accent, color: "#fff" } : undefined}
              onClick={() => setTimed(false)}
            >
              Calm (Untimed)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={timed}
              className={`mode-btn${timed ? " mode-btn--active" : ""}`}
              style={timed ? { background: theme.accent, color: "#fff" } : undefined}
              onClick={() => setTimed(true)}
            >
              Timed Exam
            </button>
          </div>

          <IconTileGrid
            ariaLabel="Choose KS1 SATs mock paper"
            items={KS1_SAT_PAPERS.map((p) => {
              const style = KS1_PAPER_STYLE[p.id];
              return {
                id: p.id,
                icon: style.icon,
                title: p.title,
                sub: `${p.sub} • ${timed ? `${p.minutes} mins` : "Untimed"}`,
                accent: style.accent,
                bg: style.bg,
                border: style.border,
                onClick: () => startPaper(p.id),
              };
            })}
          />
        </section>
      )}

      {phase === "active" && (
        <section className={`card card--wide${isExamActive ? " card--exam" : " card--rainbow"}`} aria-label={paperMeta.title}>
          <div className="top-bar">
            <button type="button" className="back-link back-link--btn" onClick={() => setPhase("start")}>
              ← Back
            </button>
            <span className="q-label">
              Q{currentNumber}/{totalItems}
              {timed ? ` • ${fmtClock(remainingSec)}` : ""}
            </span>
            <div className="top-bar-right">
              {(qMaths || qGps || curReadQ) && (
                <button
                  type="button"
                  className="sub-chip"
                  onClick={() =>
                    speakQuestionText(
                      qMaths?.prompt ?? qGps?.prompt ?? curReadQ?.prompt ?? "",
                      currentNumber,
                      a11y.readSpeed
                    )
                  }
                  aria-label="Read question aloud"
                >
                  🔊
                </button>
              )}
              <A11yBar allowReadAloud onPrefsChange={setA11y} />
            </div>
          </div>

          {qMaths && (
            <>
              <EquationPrompt
                prompt={qMaths.prompt}
                answer={input}
                correctAnswer={qMaths.answer}
                state={checked === null ? "idle" : checked ? "ok" : "bad"}
                showSlot={qMaths.inputType === "number"}
                examLook={isExamActive}
              />
              {hasQuickMathsVisual(qMaths) && (
                <div className="qm-visual-wrap">
                  <QuickMathsVisual q={qMaths} />
                </div>
              )}
              {qMaths.inputType === "choice" && qMaths.choices ? (
                <div className="y6-choices y6-choices--grid">
                  {qMaths.choices.map((c) => {
                    let cls = "y6-choice-btn";
                    if (checked !== null) {
                      if (c === qMaths.answer) cls += " y6-choice-btn--correct";
                      else if (input === c) cls += " y6-choice-btn--wrong";
                    }
                    return (
                      <button
                        key={c}
                        type="button"
                        className={cls}
                        disabled={checked !== null}
                        onClick={() => handleSubmitMaths(c)}
                      >
                        <MathDisplay text={c} />
                      </button>
                    );
                  })}
                </div>
              ) : (
                checked === null && (
                  <div className="keypad" aria-label="Number pad">
                    {PAD.map((d) => (
                      <button key={d} type="button" className="key" onClick={() => setInput((v) => (v.length < 4 ? v + d : v))}>
                        {d}
                      </button>
                    ))}
                    <button type="button" className="key key--util" onClick={() => setInput((v) => v.slice(0, -1))}>⌫</button>
                    <button type="button" className="key" onClick={() => setInput((v) => (v.length < 4 ? v + "0" : v))}>0</button>
                    <button type="button" className="key key--go" disabled={!input.trim()} onClick={() => handleSubmitMaths(input)}>OK</button>
                  </div>
                )
              )}
            </>
          )}

          {qGps && (
            <>
              <h2 className="question-prompt">{qGps.prompt}</h2>
              {qGps.sentence && <p className="sentence-box">{qGps.sentence}</p>}
              <div className="y6-choices y6-choices--grid">
                {qGps.choices.map((c) => {
                  let cls = "y6-choice-btn";
                  if (checked !== null) {
                    if (c === qGps.answer) cls += " y6-choice-btn--correct";
                    else if (input === c) cls += " y6-choice-btn--wrong";
                  }
                  return (
                    <button key={c} type="button" className={cls} disabled={checked !== null} onClick={() => handleSubmitGps(c)}>
                      {c}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {curPassage && curReadQ && (
            <>
              <div className="ks1-passage-tabs">
                {passages.map((p, pi) => (
                  <span key={p.id} className={`chip${pi === readIdx.p ? " chip--active" : ""}`}>
                    Text {pi + 1}: {p.title}
                  </span>
                ))}
              </div>
              <div className="ks1-passage-box">{curPassage.text}</div>
              <h2 className="question-prompt">{curReadQ.prompt}</h2>
              {curReadQ.kind === "choice" ? (
                <div className="y6-choices y6-choices--grid">
                  {curReadQ.options.map((opt, oi) => {
                    let cls = "y6-choice-btn";
                    if (checked !== null) {
                      if (oi === curReadQ.correctIndex) cls += " y6-choice-btn--correct";
                      else if (input === opt) cls += " y6-choice-btn--wrong";
                    }
                    return (
                      <button key={opt} type="button" className={cls} disabled={checked !== null} onClick={() => handleSubmitRead(oi)}>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="y6-choices y6-choices--grid">
                  <button
                    type="button"
                    className="y6-choice-btn"
                    disabled={checked !== null}
                    onClick={() => {
                      const ok = true;
                      setChecked(ok);
                      setRows((prev) => [...prev, { label: curReadQ.prompt, user: "Checked", expected: "Checked", ok }]);
                    }}
                  >
                    Mark as Answered &amp; Continue
                  </button>
                </div>
              )}
            </>
          )}

          {checked !== null && (
            <div className={`feedback-box ${checked ? "feedback-box--ok" : "feedback-box--wrong"}`} role="status">
              <p className="feedback-title">{checked ? "✓ Well done!" : `✕ Answer: ${qMaths?.answer ?? qGps?.answer ?? ""}`}</p>
              <button type="button" className="btn-primary" style={!isExamActive ? { background: theme.accent, boxShadow: TONAL_BTN_SHADOW } : undefined} onClick={handleNext}>
                {currentNumber >= totalItems ? "Finish Paper" : "Next →"}
              </button>
            </div>
          )}
        </section>
      )}

      {phase === "results" && (
        <section className="card card--rainbow card--wide results-screen" aria-label="KS1 SATs Results">
          <CelebrationEffect score={score} total={Math.max(1, rows.length)} />
          <h1 className="title">{getWellDoneMessage(score, Math.max(1, rows.length))}</h1>
          <p className="subtitle">
            {paperMeta.title}: <strong>{score}</strong> / {rows.length}
          </p>
          <div className="results-actions">
            <button type="button" className="btn-primary" style={{ background: theme.accent, boxShadow: TONAL_BTN_SHADOW }} onClick={() => startPaper(paperId)}>
              Try Another Paper
            </button>
            <button type="button" className="btn-secondary" onClick={() => setShowCert(true)}>
              🏆 Certificate
            </button>
            <button type="button" className="btn-secondary" onClick={() => setPhase("start")}>
              All Papers
            </button>
          </div>
          {showCert && <CertificateModal title={paperMeta.title} scoreText={`${score} / ${rows.length}`} onClose={() => setShowCert(false)} />}
        </section>
      )}
    </main>
  );
}
