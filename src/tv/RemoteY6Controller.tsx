import { useCallback, useEffect, useState } from "react";
import { diagnoseY6Mistake } from "../maths/year6/diagnostics";
import { checkY6Answer, estimateScaledBand } from "../maths/year6/marking";
import { PAPER1_2024 } from "../maths/year6/paper1_2024";
import { PAPER1_2025 } from "../maths/year6/paper1_2025";
import { PAPER1_2026 } from "../maths/year6/paper1_2026";
import { generateArithmeticByDomain, generatePaper1Mock } from "../maths/year6/paper1Generator";
import { PAPER2_2026, PAPER3_2026 } from "../maths/year6/reasoning_2026";
import { generateReasoningDrill } from "../maths/year6/reasoningGenerator";
import { loadY6Tracker, recordY6DomainResult, saveY6Tracker } from "../maths/year6/tracker";
import {
  Y6_DOMAIN_META,
  type Y6Attempt,
  type Y6PaperKind,
  type Y6Question,
} from "../maths/year6/types";
import type { ClientToServerMsg } from "./protocol";

interface RemoteY6ControllerProps {
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type Phase = "setup" | "active" | "results";

export function RemoteY6Controller({ send, onExit }: RemoteY6ControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<"practice" | "test">("practice");
  const [paper, setPaper] = useState<Y6PaperKind>("paper1_2026");
  const [questions, setQuestions] = useState<Y6Question[]>([]);
  const [title, setTitle] = useState("");
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [choices, setChoices] = useState<string[]>([]);
  const [checked, setChecked] = useState<{ correct: boolean; marksAwarded: number; mistakeHint?: string } | null>(null);
  const [attempts, setAttempts] = useState<Y6Attempt[]>([]);
  const [remainingSec, setRemainingSec] = useState(1800);

  const q = questions[index];

  useEffect(() => {
    if (phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (phase === "active" && q) {
      send({
        type: "state",
        state: {
          kind: "y6_question",
          mode,
          questionNumber: index + 1,
          totalQuestions: questions.length,
          marks: q.marks,
          domainLabel: Y6_DOMAIN_META[q.domain].label,
          prompt: q.prompt,
          diagram: q.diagram,
          inputDisplay:
            q.inputType === "choice" || q.inputType === "multi_select"
              ? choices.join(", ")
              : value,
          unit: q.unit,
          ...(mode === "test" ? { remainingSec } : {}),
          ...(checked
            ? {
                correct: checked.correct,
                explanation: q.explanation,
                mistakeHint: checked.mistakeHint,
                expectedAnswer: q.acceptedAnswers[0],
              }
            : {}),
        },
      });
    }
  }, [checked, choices, index, mode, phase, q, questions.length, remainingSec, send, value]);

  useEffect(() => {
    if (phase !== "active" || mode !== "test") return undefined;
    const t = window.setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, mode]);

  const finishRound = useCallback(
    (finalAttempts: Y6Attempt[], roundTitle: string) => {
      let store = loadY6Tracker();
      for (const a of finalAttempts) {
        store = recordY6DomainResult(store, a.question.domain, a.correct);
      }
      saveY6Tracker(store);
      const maxMarks = finalAttempts.reduce((s, a) => s + a.question.marks, 0);
      const marks = finalAttempts.reduce((s, a) => s + a.marksAwarded, 0);
      const band = estimateScaledBand(marks, maxMarks);
      setAttempts(finalAttempts);
      setPhase("results");
      send({
        type: "state",
        state: {
          kind: "y6_results",
          title: roundTitle,
          marks,
          maxMarks,
          bandLabel: band.label,
          items: finalAttempts.map((a, i) => ({
            number: i + 1,
            prompt: a.question.prompt,
            marks: a.question.marks,
            marksAwarded: a.marksAwarded,
            correct: a.correct,
            userAnswer: a.rawInput || a.selectedChoices?.join(", ") || "",
            expected: a.question.acceptedAnswers[0],
          })),
        },
      });
    },
    [send]
  );

  const startPractice = (kind: "arithmetic" | "reasoning") => {
    const qs =
      kind === "arithmetic" ? generateArithmeticByDomain([], 10) : generateReasoningDrill([], 10);
    setMode("practice");
    setTitle(kind === "arithmetic" ? "Arithmetic Practice" : "Reasoning Practice");
    setQuestions(qs);
    setIndex(0);
    setValue("");
    setChoices([]);
    setChecked(null);
    setAttempts([]);
    setPhase("active");
  };

  const startTest = () => {
    const qs =
      paper === "paper1_2026"
        ? PAPER1_2026
        : paper === "paper1_2025"
          ? PAPER1_2025
          : paper === "paper1_2024"
            ? PAPER1_2024
            : paper === "paper1_mock"
              ? generatePaper1Mock()
              : paper === "paper2_2026"
                ? PAPER2_2026
                : PAPER3_2026;
    const mins = paper.startsWith("paper1") ? 30 : 40;
    const label =
      paper === "paper1_2026"
        ? "2026 Paper 1: Arithmetic"
        : paper === "paper1_2025"
          ? "2025 Paper 1: Arithmetic"
          : paper === "paper1_2024"
            ? "2024 Paper 1: Arithmetic"
            : paper === "paper1_mock"
              ? "Paper 1: Arithmetic Mock"
              : paper === "paper2_2026"
                ? "2026 Paper 2: Reasoning"
                : "2026 Paper 3: Reasoning";
    setMode("test");
    setTitle(label);
    setQuestions(qs);
    setIndex(0);
    setValue("");
    setChoices([]);
    setChecked(null);
    setAttempts([]);
    setRemainingSec(mins * 60);
    setPhase("active");
  };

  const handleSubmit = () => {
    if (!q) return;
    if (mode === "practice" && !checked) {
      const res = checkY6Answer(q, value, choices);
      const mistakeHint = res.correct ? undefined : diagnoseY6Mistake(q, value, choices) ?? undefined;
      setChecked({ ...res, mistakeHint });
      setAttempts((prev) => [
        ...prev,
        { question: q, rawInput: value, selectedChoices: choices, correct: res.correct, marksAwarded: res.marksAwarded, mistakeHint },
      ]);
      return;
    }

    let nextAttempts = attempts;
    if (mode === "test") {
      const res = checkY6Answer(q, value, choices);
      nextAttempts = [
        ...attempts,
        { question: q, rawInput: value, selectedChoices: choices, correct: res.correct, marksAwarded: res.marksAwarded },
      ];
      setAttempts(nextAttempts);
    }

    if (index + 1 >= questions.length) {
      finishRound(nextAttempts, title);
      return;
    }
    setIndex((i) => i + 1);
    setValue("");
    setChoices([]);
    setChecked(null);
  };

  if (phase === "setup") {
    return (
      <section className="card card--rainbow start-screen" aria-label="TV Remote Year 6 Maths">
        <div className="hub-nav-row">
          <button type="button" className="back-link back-link--btn" onClick={onExit}>
            ← Apps
          </button>
        </div>
        <span className="badge badge--indigo">Year 6 Maths • TV Remote</span>
        <h2 className="title">Control on Phone</h2>

        <div className="mode-toggle" role="tablist">
          <button
            type="button"
            className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
            onClick={() => setMode("practice")}
          >
            Practice
          </button>
          <button
            type="button"
            className={`mode-btn${mode === "test" ? " mode-btn--exam-active" : ""}`}
            onClick={() => setMode("test")}
          >
            Official Test
          </button>
        </div>

        {mode === "practice" ? (
          <div className="results-actions" style={{ width: "100%" }}>
            <button type="button" className="btn-primary btn-primary--indigo" onClick={() => startPractice("arithmetic")}>
              Arithmetic (10 Qs)
            </button>
            <button type="button" className="btn-secondary" onClick={() => startPractice("reasoning")}>
              Reasoning (10 Qs)
            </button>
          </div>
        ) : (
          <>
            <div className="option-row">
              {(["paper1_2026", "paper1_2025", "paper1_2024", "paper1_mock", "paper2_2026", "paper3_2026"] as Y6PaperKind[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip${paper === p ? " chip--active" : ""}`}
                  onClick={() => setPaper(p)}
                >
                  {p === "paper1_2026" ? "2026 P1" : p === "paper1_2025" ? "2025 P1" : p === "paper1_2024" ? "2024 P1" : p === "paper1_mock" ? "Mock P1" : p === "paper2_2026" ? "2026 P2" : "2026 P3"}
                </button>
              ))}
            </div>
            <button type="button" className="btn-primary btn-primary--exam" onClick={startTest}>
              Start Test on TV
            </button>
          </>
        )}
      </section>
    );
  }

  if (phase === "active" && q) {
    const isChoice = q.inputType === "choice" || q.inputType === "multi_select";
    return (
      <section className="card card--rainbow remote-card" aria-label="Year 6 Maths remote">
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={() => setPhase("setup")}>
            ← Stop
          </button>
          <span className="q-label">Q{index + 1}/{questions.length}</span>
          <span className="pill">{q.marks}m</span>
        </div>

        <p className="remote-hint">Question &amp; diagram are shown on the TV.</p>

        {isChoice ? (
          <div className="y6-choices">
            {q.choices?.map((c) => {
              const active = choices.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  className={`y6-choice-btn${active ? " y6-choice-btn--active" : ""}`}
                  onClick={() =>
                    setChoices((prev) =>
                      q.inputType === "multi_select"
                        ? prev.includes(c)
                          ? prev.filter((x) => x !== c)
                          : [...prev, c]
                        : [c]
                    )
                  }
                >
                  {c}
                </button>
              );
            })}
          </div>
        ) : (
          <input
            type="text"
            className="word-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={q.inputType === "fraction" ? "e.g. 3/4 or 1 1/2" : "Type answer…"}
          />
        )}

        <button
          type="button"
          className={`btn-primary${mode === "test" ? " btn-primary--exam" : checked ? " btn-primary--mint" : " btn-primary--indigo"}`}
          style={{ maxWidth: "none" }}
          onClick={handleSubmit}
        >
          {mode === "practice" && !checked
            ? "Check on TV"
            : index + 1 >= questions.length
              ? "Show Results on TV"
              : "Next on TV →"}
        </button>
      </section>
    );
  }

  const maxMarks = attempts.reduce((s, a) => s + a.question.marks, 0);
  const marks = attempts.reduce((s, a) => s + a.marksAwarded, 0);
  return (
    <section className="card card--rainbow start-screen">
      <span className="badge badge--indigo">Results shown on TV</span>
      <div className="score-ring">
        <span className="score-main">{marks}</span>
        <span className="score-total">/ {maxMarks}</span>
      </div>
      <button type="button" className="btn-primary btn-primary--indigo" onClick={() => setPhase("setup")}>
        Back to Setup
      </button>
    </section>
  );
}
