import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "../shared/PageHeader";
import { GpsQuestionCard } from "../english/gps/components/GpsQuestionCard";
import {
  generateGpsFullMock,
  generateGpsMiniMock,
  generateGpsPractice,
} from "../english/gps/gpsGenerator";
import {
  checkGpsAnswer,
  diagnoseGpsMistake,
  estimateGpsScaledBand,
  formatGpsExpectedAnswer,
  formatGpsUserAnswer,
  isGpsDraftComplete,
} from "../english/gps/marking";
import { PAPER1_GPS_SET_A } from "../english/gps/paper1SetA";
import { getPaper2SpellingItems, type Paper2Kind } from "../english/gps/paper2Papers";
import { loadGpsTracker, recordGpsDomainResult, saveGpsTracker } from "../english/gps/tracker";
import {
  GPS_DOMAIN_META,
  type GpsAttempt,
  type GpsDraft,
  type GpsPaperKind,
  type GpsQuestion,
  type GpsSpellingItem,
} from "../english/gps/types";
import type { ClientToServerMsg } from "./protocol";

interface RemoteGpsControllerProps {
  send: (msg: ClientToServerMsg) => boolean;
  onExit: () => void;
}

type Phase = "setup" | "active" | "spelling" | "results";

export function RemoteGpsController({ send, onExit }: RemoteGpsControllerProps) {
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<"practice" | "test">("practice");
  const [paper, setPaper] = useState<GpsPaperKind>("paper1_setA");
  const [questions, setQuestions] = useState<GpsQuestion[]>([]);
  const [title, setTitle] = useState("");
  const [index, setIndex] = useState(0);
  const [draft, setDraft] = useState<GpsDraft>({});
  const [checked, setChecked] = useState<{ correct: boolean; marksAwarded: number; mistakeHint?: string } | null>(null);
  const [attempts, setAttempts] = useState<GpsAttempt[]>([]);
  const [remainingSec, setRemainingSec] = useState(45 * 60);

  // Paper 2 Spelling state
  const [spellIdx, setSpellIdx] = useState(0);
  const [spellInput, setSpellInput] = useState("");
  const [spellLabel, setSpellLabel] = useState("Paper 2 — Set A: Spelling");
  const [activeSpellList, setActiveSpellList] = useState<GpsSpellingItem[]>(() =>
    getPaper2SpellingItems("paper2_setA")
  );
  const [spellResults, setSpellResults] = useState<Array<{ num: number; word: string; typed: string; correct: boolean }>>([]);

  const q = questions[index];
  const spellItem = activeSpellList[spellIdx];

  useEffect(() => {
    if (phase === "setup") {
      send({ type: "state", state: { kind: "lobby" } });
      return;
    }
    if (phase === "active" && q) {
      send({
        type: "state",
        state: {
          kind: "gps_question",
          mode,
          questionNumber: index + 1,
          totalQuestions: questions.length,
          domainLabel: GPS_DOMAIN_META[q.domain].label,
          prompt: q.prompt,
          context: "context" in q ? q.context : undefined,
          inputDisplay: isGpsDraftComplete(q, draft) ? formatGpsUserAnswer(q, draft) : "",
          ...(mode === "test" ? { remainingSec } : {}),
          ...(checked
            ? {
                correct: checked.correct,
                mistakeHint: checked.mistakeHint,
                explanation: q.explanation,
                expectedAnswer: formatGpsExpectedAnswer(q),
              }
            : {}),
        },
      });
    }
    if (phase === "spelling" && spellItem) {
      const blanked = spellItem.sentence.replace("_____", "__________");
      send({
        type: "state",
        state: {
          kind: "gps_question",
          mode: "test",
          questionNumber: spellItem.number,
          totalQuestions: activeSpellList.length,
          domainLabel: `${spellLabel} (${spellItem.domainCodes.join("/")})`,
          prompt: `Spelling ${spellItem.number} of 20 — listen on the TV and type the missing word.`,
          context: blanked,
          inputDisplay: spellInput,
        },
      });
    }
  }, [activeSpellList.length, checked, draft, index, mode, phase, q, questions.length, remainingSec, send, spellInput, spellItem, spellLabel]);

  useEffect(() => {
    if (phase !== "active" || mode !== "test") return undefined;
    const t = window.setInterval(() => {
      setRemainingSec((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, mode]);

  const finishRound = useCallback(
    (finalAttempts: GpsAttempt[], roundTitle: string) => {
      let store = loadGpsTracker();
      for (const a of finalAttempts) {
        if (a.question.kind !== "self_mark") {
          store = recordGpsDomainResult(store, a.question.domain, a.correct);
        }
      }
      saveGpsTracker(store);
      const maxMarks = finalAttempts.reduce((s, a) => s + a.question.marks, 0);
      const marks = finalAttempts.reduce((s, a) => s + a.marksAwarded, 0);
      const band = estimateGpsScaledBand(marks, maxMarks);
      setAttempts(finalAttempts);
      setPhase("results");
      send({
        type: "state",
        state: {
          kind: "gps_results",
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
            userAnswer: formatGpsUserAnswer(a.question, a.draft),
            expected: formatGpsExpectedAnswer(a.question),
          })),
        },
      });
    },
    [send]
  );

  const startPractice = () => {
    setMode("practice");
    setTitle("Quick-Fire SPaG (10 Qs)");
    setQuestions(generateGpsPractice("mixed", 10));
    setIndex(0);
    setDraft({});
    setChecked(null);
    setAttempts([]);
    setPhase("active");
  };

  const startTest = () => {
    if (paper === "paper2_setA" || paper === "paper2_setB" || paper === "paper2_fresh") {
      const kind: Paper2Kind = paper;
      const list = getPaper2SpellingItems(kind);
      setSpellLabel(
        kind === "paper2_setB"
          ? "Paper 2 — Set B: Spelling"
          : kind === "paper2_fresh"
            ? "Fresh Paper 2: Spelling"
            : "Paper 2 — Set A: Spelling"
      );
      setActiveSpellList(list);
      setSpellIdx(0);
      setSpellInput("");
      setSpellResults([]);
      setPhase("spelling");
      send({ type: "audio", action: "url", url: list[0].wordAudioUrl });
      return;
    }
    const isMini = paper === "mini_mock";
    const isFull = paper === "paper1_mock";
    setMode("test");
    setTitle(isMini ? "Quick SPaG Mini-Mock" : isFull ? "Fresh Paper 1: GPS" : "Paper 1 — Set A: GPS");
    setQuestions(isMini ? generateGpsMiniMock() : isFull ? generateGpsFullMock() : PAPER1_GPS_SET_A);
    setIndex(0);
    setDraft({});
    setChecked(null);
    setAttempts([]);
    setRemainingSec((isMini ? 15 : 45) * 60);
    setPhase("active");
  };

  const handleCheck = () => {
    if (!q) return;
    const res = checkGpsAnswer(q, draft);
    const mistakeHint = res.correct ? undefined : diagnoseGpsMistake(q, draft) ?? undefined;
    setChecked({ ...res, mistakeHint });
    setAttempts((prev) => [...prev, { question: q, draft, correct: res.correct, marksAwarded: res.marksAwarded, mistakeHint }]);
  };

  const handleNext = () => {
    if (!q) return;
    let nextAttempts = attempts;
    if (mode === "test") {
      const res = q.kind === "self_mark"
        ? { correct: Boolean(draft.texts?.[0]?.trim()), marksAwarded: draft.texts?.[0]?.trim() ? 1 : 0 }
        : checkGpsAnswer(q, draft);
      nextAttempts = [...attempts, { question: q, draft, correct: res.correct, marksAwarded: res.marksAwarded }];
      setAttempts(nextAttempts);
    }
    if (index + 1 >= questions.length) {
      finishRound(nextAttempts, title);
      return;
    }
    setIndex((i) => i + 1);
    setDraft({});
    setChecked(null);
  };

  if (phase === "setup") {
    return (
      <section className="card card--rainbow card--start start-screen blast-start-card" aria-label="TV Remote Year 6 SPaG">
        <PageHeader
          left={
            <button type="button" className="back-link back-link--btn" onClick={onExit}>
              ← Apps
            </button>
          }
        />
        <div className="tv-setup-body">
          <span className="badge badge--teal">Year 6 SPaG • TV Remote</span>
          <h2 className="title">Control on Phone</h2>

          <div className="mode-toggle" role="tablist">
            <button
              type="button"
              className={`mode-btn${mode === "practice" ? " mode-btn--active" : ""}`}
              onClick={() => setMode("practice")}
            >
              Quick-Fire
            </button>
            <button
              type="button"
              className={`mode-btn${mode === "test" ? " mode-btn--exam-active" : ""}`}
              onClick={() => setMode("test")}
            >
              Mock Test
            </button>
          </div>

          {mode === "practice" ? (
            <button type="button" className="btn-primary btn-primary--teal" onClick={startPractice}>
              Start Quick-Fire (10 Qs)
            </button>
          ) : (
            <>
              <div className="option-row">
                {(["paper1_setA", "paper1_mock", "mini_mock", "paper2_setA", "paper2_setB", "paper2_fresh"] as GpsPaperKind[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`chip${paper === p ? " chip--teal" : ""}`}
                    onClick={() => setPaper(p)}
                  >
                    {p === "paper1_setA" ? "Set A P1" : p === "paper1_mock" ? "Fresh P1" : p === "mini_mock" ? "Mini-Mock" : p === "paper2_setA" ? "Set A P2" : p === "paper2_setB" ? "Set B P2" : "Fresh P2"}
                  </button>
                ))}
              </div>
              <button type="button" className="btn-primary btn-primary--exam" onClick={startTest}>
                Start Test on TV
              </button>
            </>
          )}
        </div>
      </section>
    );
  }

  if (phase === "spelling" && spellItem) {
    const isLast = spellIdx + 1 >= activeSpellList.length;
    return (
      <section className="card card--rainbow remote-card" aria-label={`${spellLabel} Remote`}>
        <div className="top-bar">
          <button type="button" className="btn-ghost" onClick={() => setPhase("setup")}>← Stop</button>
          <span className="q-label">Spelling {spellItem.number}/{activeSpellList.length}</span>
        </div>
        <div className="audio-row">
          <button
            type="button"
            className="sub-chip"
            onClick={() => send({ type: "audio", action: "url", url: spellItem.wordAudioUrl })}
          >
            🔊 Word on TV
          </button>
          <button
            type="button"
            className="sub-chip"
            onClick={() => send({ type: "audio", action: "url", url: spellItem.sentenceAudioUrl })}
          >
            💬 Sentence on TV
          </button>
        </div>
        <input
          type="text"
          className="word-input"
          value={spellInput}
          onChange={(e) => setSpellInput(e.target.value)}
          placeholder="Type the missing word…"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <button
          type="button"
          className="btn-primary btn-primary--exam"
          style={{ maxWidth: "none" }}
          onClick={() => {
            const correct = spellInput.trim().toLowerCase() === spellItem.word.toLowerCase();
            const nextRes = [...spellResults, { num: spellItem.number, word: spellItem.word, typed: spellInput.trim(), correct }];
            if (isLast) {
              const marks = nextRes.filter((r) => r.correct).length;
              const band = estimateGpsScaledBand(marks, 20);
              setSpellResults(nextRes);
              setPhase("results");
              send({
                type: "state",
                state: {
                  kind: "gps_results",
                  title: spellLabel,
                  marks,
                  maxMarks: 20,
                  bandLabel: band.label,
                  items: nextRes.map((r) => ({
                    number: r.num,
                    prompt: r.word,
                    marks: 1,
                    marksAwarded: r.correct ? 1 : 0,
                    correct: r.correct,
                    userAnswer: r.typed || "(blank)",
                    expected: r.word,
                  })),
                },
              });
              return;
            }
            setSpellResults(nextRes);
            setSpellIdx((i) => i + 1);
            setSpellInput("");
            send({ type: "audio", action: "url", url: activeSpellList[spellIdx + 1].wordAudioUrl });
          }}
        >
          {isLast ? "Finish Spelling on TV" : "Next Word →"}
        </button>
      </section>
    );
  }

  if (phase === "active" && q) {
    return (
      <GpsQuestionCard
        question={q}
        index={index}
        total={questions.length}
        isTest={mode === "test"}
        remainingSec={mode === "test" ? remainingSec : undefined}
        draft={draft}
        answeredSet={new Set()}
        flaggedSet={new Set()}
        checkedResult={checked}
        onChangeDraft={setDraft}
        onToggleFlag={() => {}}
        onJump={() => {}}
        onCheckPractice={handleCheck}
        onSelfMark={(ok) => {
          const res = { correct: ok, marksAwarded: ok ? 1 : 0 };
          setChecked(res);
          setAttempts((prev) => [...prev, { question: q, draft, correct: ok, marksAwarded: res.marksAwarded, selfMarked: true }]);
        }}
        onNext={handleNext}
        onPrev={() => setIndex((i) => Math.max(0, i - 1))}
        onFinishTest={handleNext}
        onBack={() => setPhase("setup")}
      />
    );
  }

  const maxMarks = attempts.length > 0 ? attempts.reduce((s, a) => s + a.question.marks, 0) : 20;
  const marks =
    attempts.length > 0
      ? attempts.reduce((s, a) => s + a.marksAwarded, 0)
      : spellResults.filter((r) => r.correct).length;
  return (
    <section className="card card--rainbow start-screen">
      <span className="badge badge--teal">Results shown on TV</span>
      <div className="score-ring">
        <span className="score-main">{marks}</span>
        <span className="score-total">/ {maxMarks}</span>
      </div>
      <button type="button" className="btn-primary btn-primary--teal" onClick={() => setPhase("setup")}>
        Back to Setup
      </button>
    </section>
  );
}
