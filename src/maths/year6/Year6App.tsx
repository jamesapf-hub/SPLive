import { useCallback, useEffect, useRef, useState } from "react";
import { recordSkillBatch } from "../../shared/schoolSession";
import { usePwa } from "../../shared/usePwa";
import { Y6QuestionCard } from "./components/Y6QuestionCard";
import { Y6ResultsScreen } from "./components/Y6ResultsScreen";
import {
  Y6StartScreen,
  type Y6Mode,
  type Y6PracticeGroup,
} from "./components/Y6StartScreen";
import { Y6TrackerView } from "./components/Y6TrackerView";
import { diagnoseY6Mistake } from "./diagnostics";
import { checkY6Answer } from "./marking";
import {
  PAPER1_SET_A,
  PAPER1_SET_B,
  generateArithmeticByDomain,
  generatePaper1Mock,
} from "./paper1Generator";
import { PAPER2_SET_A } from "./paper2SetA";
import { PAPER3_SET_A } from "./paper3SetA";
import { generateReasoningDrill, generateReasoningMock } from "./reasoningGenerator";
import {
  clearY6Tracker,
  getWeakDomains,
  loadY6Tracker,
  recordY6DomainResult,
  saveY6Tracker,
  type Y6TrackerStore,
} from "./tracker";
import {
  ARITHMETIC_DOMAINS,
  Y6_DOMAIN_META,
  type Y6Attempt,
  type Y6Domain,
  type Y6PaperKind,
  type Y6Question,
} from "./types";

type Phase = "start" | "tracker" | "active" | "results";

interface AnswerDraft {
  value: string;
  choices: string[];
}

interface Year6AppProps {
  embedded?: boolean;
  onExit?: () => void;
  lockedMode?: Y6Mode;
}

export function Year6App({ embedded = false, onExit, lockedMode }: Year6AppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [mode, setMode] = useState<Y6Mode>(() => {
    if (lockedMode) return lockedMode;
    const m = new URLSearchParams(window.location.search).get("mode");
    return m === "test" ? "test" : "practice";
  });
  const [practiceGroup, setPracticeGroup] = useState<Y6PracticeGroup>(() => {
    const g = new URLSearchParams(window.location.search).get("group");
    return g === "reasoning" ? "reasoning" : "arithmetic";
  });
  const [selectedDomain, setSelectedDomain] = useState<Y6Domain | "mixed">(() => {
    const t = new URLSearchParams(window.location.search).get("topic");
    return t && t in Y6_DOMAIN_META ? (t as Y6Domain) : "mixed";
  });
  const [selectedPaper, setSelectedPaper] = useState<Y6PaperKind>(() => {
    const p = new URLSearchParams(window.location.search).get("paper");
    if (p === "paper1_2026" || p === "paper1_2025" || p === "paper1_2024") return "paper1_setA";
    if (p === "paper2_2026") return "paper2_setA";
    if (p === "paper3_2026") return "paper3_setA";
    const valid: Y6PaperKind[] = [
      "paper1_setA",
      "paper1_setB",
      "paper1_mock",
      "paper2_setA",
      "paper3_setA",
      "reasoning_mock",
    ];
    return p && valid.includes(p as Y6PaperKind) ? (p as Y6PaperKind) : "paper1_setA";
  });
  const [tracker, setTracker] = useState<Y6TrackerStore>(() => loadY6Tracker());

  const [questions, setQuestions] = useState<Y6Question[]>([]);
  const [sessionTitle, setSessionTitle] = useState("");
  const [includeOgl, setIncludeOgl] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, AnswerDraft>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [checkedPractice, setCheckedPractice] = useState<{ correct: boolean; marksAwarded: number; mistakeHint?: string } | null>(null);
  const [practiceAttempts, setPracticeAttempts] = useState<Y6Attempt[]>([]);
  const [finalAttempts, setFinalAttempts] = useState<Y6Attempt[]>([]);
  const [remainingSec, setRemainingSec] = useState<number>(30 * 60);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    const source = mode === "test" ? finalAttempts : practiceAttempts;
    if (reportedRef.current || source.length === 0) return;
    reportedRef.current = true;
    const byDomain = new Map<string, { correct: number; total: number }>();
    for (const a of source) {
      if (a.question.inputType === "self_mark") continue;
      const d = a.question.domain;
      const cur = byDomain.get(d) ?? { correct: 0, total: 0 };
      cur.total += 1;
      if (a.correct) cur.correct += 1;
      byDomain.set(d, cur);
    }
    for (const [domain, stats] of byDomain.entries()) {
      recordSkillBatch({
        subject: "maths",
        yearGroup: 6,
        skillId: `maths.y6.${domain}`,
        mode: mode === "test" ? "test" : "practice",
        correct: stats.correct,
        total: stats.total,
      });
    }
  }, [phase, mode, finalAttempts, practiceAttempts]);

  useEffect(() => {
    saveY6Tracker(tracker);
  }, [tracker]);

  useEffect(() => {
    const isExam = mode === "test" && phase === "active";
    document.body.classList.toggle("exam-body", isExam);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [mode, phase]);

  const finishOfficialTest = useCallback(() => {
    const nextAttempts: Y6Attempt[] = questions.map((q, i) => {
      const d = drafts[i] ?? { value: "", choices: [] };
      if (q.inputType === "self_mark") {
        const hasText = d.value.trim().length > 0;
        return {
          question: q,
          rawInput: d.value,
          correct: hasText,
          marksAwarded: hasText ? q.marks : 0,
          selfMarked: true,
        };
      }
      const res = checkY6Answer(q, d.value, d.choices);
      const mistakeHint = res.correct ? undefined : diagnoseY6Mistake(q, d.value, d.choices) ?? undefined;
      return {
        question: q,
        rawInput: d.value,
        selectedChoices: d.choices,
        correct: res.correct,
        marksAwarded: res.marksAwarded,
        mistakeHint,
      };
    });

    setTracker((prev) => {
      let cur = prev;
      for (const a of nextAttempts) {
        if (a.question.inputType !== "self_mark") {
          cur = recordY6DomainResult(cur, a.question.domain, a.correct);
        }
      }
      return cur;
    });

    setFinalAttempts(nextAttempts);
    setPhase("results");
  }, [drafts, questions]);

  useEffect(() => {
    if (phase !== "active" || mode !== "test") return undefined;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, mode]);

  useEffect(() => {
    if (phase === "active" && mode === "test" && remainingSec === 0) {
      finishOfficialTest();
    }
  }, [phase, mode, remainingSec, finishOfficialTest]);

  const launchPractice = useCallback((qs: Y6Question[], title: string) => {
    setMode("practice");
    setQuestions(qs);
    setSessionTitle(title);
    setIncludeOgl(false);
    setCurrentIndex(0);
    setDrafts({});
    setFlagged(new Set());
    setCheckedPractice(null);
    setPracticeAttempts([]);
    setFinalAttempts([]);
    setPhase("active");
  }, []);

  const startSession = useCallback(() => {
    if (mode === "test") {
      let qs: Y6Question[] = PAPER1_SET_A;
      let mins = 30;
      let title = "Paper 1 — Set A: Arithmetic";
      const ogl = false;

      if (selectedPaper === "paper1_setB") {
        qs = PAPER1_SET_B;
        mins = 30;
        title = "Paper 1 — Set B: Arithmetic";
      } else if (selectedPaper === "paper1_mock") {
        qs = generatePaper1Mock();
        mins = 30;
        title = "Fresh Paper 1: Arithmetic Mock";
      } else if (selectedPaper === "paper2_setA") {
        qs = PAPER2_SET_A;
        mins = 40;
        title = "Paper 2 — Set A: Reasoning";
      } else if (selectedPaper === "paper3_setA") {
        qs = PAPER3_SET_A;
        mins = 40;
        title = "Paper 3 — Set A: Reasoning";
      } else if (selectedPaper === "reasoning_mock") {
        qs = generateReasoningMock();
        mins = 40;
        title = "Fresh Reasoning Mock";
      }

      setQuestions(qs);
      setSessionTitle(title);
      setIncludeOgl(ogl);
      setCurrentIndex(0);
      setDrafts({});
      setFlagged(new Set());
      setCheckedPractice(null);
      setFinalAttempts([]);
      setRemainingSec(mins * 60);
      setPhase("active");
      return;
    }

    const domains = selectedDomain === "mixed" ? [] : [selectedDomain];
    const label =
      selectedDomain === "mixed"
        ? practiceGroup === "arithmetic"
          ? "Arithmetic Practice"
          : "Reasoning Practice"
        : `${Y6_DOMAIN_META[selectedDomain].label} Practice`;
    const qs =
      practiceGroup === "arithmetic"
        ? generateArithmeticByDomain(domains, 10)
        : generateReasoningDrill(domains, 10);
    launchPractice(qs, label);
  }, [launchPractice, mode, practiceGroup, selectedDomain, selectedPaper]);

  const handleDrillDomain = (domain: Y6Domain) => {
    const isArith = ARITHMETIC_DOMAINS.includes(domain);
    const qs = isArith
      ? generateArithmeticByDomain([domain], 10)
      : generateReasoningDrill([domain], 10);
    launchPractice(qs, `${Y6_DOMAIN_META[domain].label} Practice`);
  };

  const handlePracticeWeak = (domains: Y6Domain[]) => {
    if (domains.length === 0) return;
    const arith = domains.filter((d) => ARITHMETIC_DOMAINS.includes(d));
    const reas = domains.filter((d) => !ARITHMETIC_DOMAINS.includes(d));
    const qs = [
      ...(arith.length > 0 ? generateArithmeticByDomain(arith, reas.length > 0 ? 5 : 10) : []),
      ...(reas.length > 0 ? generateReasoningDrill(reas, arith.length > 0 ? 5 : 10) : []),
    ];
    launchPractice(qs, "Weak Topics Practice");
  };

  const currentQuestion = questions[currentIndex];
  const currentDraft = drafts[currentIndex] ?? { value: "", choices: [] };

  const answeredSet = new Set<number>();
  for (let i = 0; i < questions.length; i += 1) {
    const d = drafts[i];
    if (d && (d.value.trim().length > 0 || d.choices.length > 0)) {
      answeredSet.add(i);
    }
  }

  const updateDraftValue = (val: string) => {
    setDrafts((prev) => ({
      ...prev,
      [currentIndex]: { ...(prev[currentIndex] ?? { value: "", choices: [] }), value: val },
    }));
  };

  const toggleChoice = (choice: string, multi: boolean) => {
    setDrafts((prev) => {
      const existing = prev[currentIndex] ?? { value: "", choices: [] };
      const nextChoices = multi
        ? existing.choices.includes(choice)
          ? existing.choices.filter((c) => c !== choice)
          : [...existing.choices, choice]
        : [choice];
      return {
        ...prev,
        [currentIndex]: { ...existing, choices: nextChoices },
      };
    });
  };

  const handleCheckPractice = () => {
    if (!currentQuestion) return;
    const res = checkY6Answer(currentQuestion, currentDraft.value, currentDraft.choices);
    const mistakeHint = res.correct
      ? undefined
      : diagnoseY6Mistake(currentQuestion, currentDraft.value, currentDraft.choices) ?? undefined;
    setCheckedPractice({ ...res, mistakeHint });
    setTracker((prev) => recordY6DomainResult(prev, currentQuestion.domain, res.correct));
    setPracticeAttempts((prev) => [
      ...prev,
      {
        question: currentQuestion,
        rawInput: currentDraft.value,
        selectedChoices: currentDraft.choices,
        correct: res.correct,
        marksAwarded: res.marksAwarded,
        mistakeHint,
      },
    ]);
  };

  const handleSelfMark = (correct: boolean) => {
    if (!currentQuestion) return;
    const res = { correct, marksAwarded: correct ? currentQuestion.marks : 0 };
    setCheckedPractice(res);
    setTracker((prev) => recordY6DomainResult(prev, currentQuestion.domain, correct));
    setPracticeAttempts((prev) => [
      ...prev,
      {
        question: currentQuestion,
        rawInput: currentDraft.value,
        correct,
        marksAwarded: res.marksAwarded,
        selfMarked: true,
      },
    ]);
  };

  const handleNext = () => {
    setCheckedPractice(null);
    if (currentIndex + 1 >= questions.length) {
      if (mode === "practice") {
        setFinalAttempts(practiceAttempts);
        setPhase("results");
      }
      return;
    }
    setCurrentIndex((i) => i + 1);
  };

  const weakDomains = getWeakDomains(tracker);

  return (
    <main className="app-shell">
      {!isOnline && (
        <div className="offline-pill" role="status">
          Offline mode • ready to play
        </div>
      )}

      {phase === "start" && (
        <Y6StartScreen
          mode={mode}
          practiceGroup={practiceGroup}
          selectedDomain={selectedDomain}
          selectedPaper={selectedPaper}
          weakCount={weakDomains.length}
          isInstalled={isInstalled}
          embedded={embedded}
          onExit={onExit}
          lockedMode={lockedMode}
          canPromptInstall={canPromptInstall}
          showIosInstallHint={showIosInstallHint}
          onModeChange={setMode}
          onPracticeGroupChange={setPracticeGroup}
          onDomainChange={setSelectedDomain}
          onPaperChange={setSelectedPaper}
          onOpenTracker={() => setPhase("tracker")}
          onStart={startSession}
          onInstall={() => {
            void promptInstall();
          }}
        />
      )}

      {phase === "tracker" && (
        <Y6TrackerView
          tracker={tracker}
          onBack={() => setPhase("start")}
          onClear={() => {
            clearY6Tracker();
            setTracker({});
          }}
          onDrillDomain={handleDrillDomain}
          onPracticeWeak={handlePracticeWeak}
        />
      )}

      {phase === "active" && currentQuestion && (
        <Y6QuestionCard
          question={currentQuestion}
          index={currentIndex}
          total={questions.length}
          isTest={mode === "test"}
          remainingSec={mode === "test" ? remainingSec : undefined}
          value={currentDraft.value}
          selectedChoices={currentDraft.choices}
          answeredSet={answeredSet}
          flaggedSet={flagged}
          checkedResult={checkedPractice}
          onChangeValue={updateDraftValue}
          onToggleChoice={toggleChoice}
          onToggleFlag={() =>
            setFlagged((prev) => {
              const next = new Set(prev);
              if (next.has(currentIndex)) next.delete(currentIndex);
              else next.add(currentIndex);
              return next;
            })
          }
          onJump={(idx) => setCurrentIndex(idx)}
          onCheckPractice={handleCheckPractice}
          onNext={handleNext}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onFinishTest={finishOfficialTest}
          onSelfMark={handleSelfMark}
          onBack={() => setPhase("start")}
        />
      )}

      {phase === "results" && (
        <Y6ResultsScreen
          title={sessionTitle}
          attempts={finalAttempts}
          weakDomains={weakDomains}
          includeOglAttribution={includeOgl}
          onPracticeWeak={handlePracticeWeak}
          onOpenTracker={() => setPhase("tracker")}
          onBackToStart={() => setPhase("start")}
        />
      )}
    </main>
  );
}
