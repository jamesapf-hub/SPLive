import { useCallback, useEffect, useRef, useState } from "react";
import { recordSkillBatch } from "../../shared/schoolSession";
import { recordQuestionOutcome } from "../../shared/questionHistory";
import { usePwa } from "../../shared/usePwa";
import { GpsQuestionCard } from "./components/GpsQuestionCard";
import { GpsResultsScreen } from "./components/GpsResultsScreen";
import { GpsSpellingTest } from "./components/GpsSpellingTest";
import { GpsStartScreen, type GpsMode } from "./components/GpsStartScreen";
import { GpsTrackerView } from "./components/GpsTrackerView";
import {
  generateGpsByDomains,
  generateGpsFullMock,
  generateGpsMiniMock,
  generateGpsPractice,
} from "./gpsGenerator";
import { checkGpsAnswer, diagnoseGpsMistake, isGpsDraftComplete } from "./marking";
import { PAPER1_GPS_SET_A } from "./paper1SetA";
import {
  clearGpsTracker,
  getWeakGpsDomains,
  loadGpsTracker,
  recordGpsDomainResult,
  saveGpsTracker,
  type GpsTrackerStore,
} from "./tracker";
import {
  GPS_DOMAIN_META,
  GPS_PRACTICE_GROUPS,
  type GpsAttempt,
  type GpsDomain,
  type GpsDraft,
  type GpsPaperKind,
  type GpsPracticeGroup,
  type GpsQuestion,
} from "./types";

type Phase = "start" | "tracker" | "active" | "spelling" | "results";

interface Year6GpsAppProps {
  embedded?: boolean;
  onExit?: () => void;
}

export function Year6GpsApp({ embedded = false, onExit }: Year6GpsAppProps = {}) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [phase, setPhase] = useState<Phase>("start");
  const [mode, setMode] = useState<GpsMode>(() => {
    const m = new URLSearchParams(window.location.search).get("mode");
    return m === "test" ? "test" : m === "timed5" ? "timed5" : "practice";
  });
  const isTimedTest = mode === "test" || mode === "timed5";
  const [practiceGroup, setPracticeGroup] = useState<GpsPracticeGroup>(() => {
    const t = new URLSearchParams(window.location.search).get("topic");
    return GPS_PRACTICE_GROUPS.some((g) => g.id === t) ? (t as GpsPracticeGroup) : "mixed";
  });
  const [selectedPaper, setSelectedPaper] = useState<GpsPaperKind>(() => {
    const p = new URLSearchParams(window.location.search).get("paper");
    if (p === "paper1_2026") return "paper1_setA";
    if (p === "paper2_2026") return "paper2_setA";
    if (p === "paper2_2025") return "paper2_setB";
    if (p === "paper2_2024") return "paper2_fresh";
    const valid: GpsPaperKind[] = [
      "paper1_setA",
      "paper1_mock",
      "mini_mock",
      "paper2_setA",
      "paper2_setB",
      "paper2_fresh",
    ];
    return p && valid.includes(p as GpsPaperKind) ? (p as GpsPaperKind) : "paper1_setA";
  });
  const [tracker, setTracker] = useState<GpsTrackerStore>(() => loadGpsTracker());

  const [questions, setQuestions] = useState<GpsQuestion[]>([]);
  const [sessionTitle, setSessionTitle] = useState("");
  const [includeOgl, setIncludeOgl] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, GpsDraft>>({});
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [checkedPractice, setCheckedPractice] = useState<{
    correct: boolean;
    marksAwarded: number;
    mistakeHint?: string;
  } | null>(null);
  const [practiceAttempts, setPracticeAttempts] = useState<GpsAttempt[]>([]);
  const [finalAttempts, setFinalAttempts] = useState<GpsAttempt[]>([]);
  const reportedRef = useRef(false);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    const source = isTimedTest ? finalAttempts : practiceAttempts;
    if (reportedRef.current || source.length === 0) return;
    reportedRef.current = true;
    const byDomain = new Map<string, { correct: number; total: number }>();
    for (const a of source) {
      if (a.question.kind === "self_mark") continue;
      const d = a.question.domain;
      const cur = byDomain.get(d) ?? { correct: 0, total: 0 };
      cur.total += 1;
      if (a.correct) cur.correct += 1;
      byDomain.set(d, cur);
    }
    for (const [domain, stats] of byDomain.entries()) {
      recordSkillBatch({
        subject: "gps",
        yearGroup: 6,
        skillId: `gps.y6.${domain}`,
        mode: isTimedTest ? "test" : "practice",
        correct: stats.correct,
        total: stats.total,
      });
    }
  }, [phase, isTimedTest, finalAttempts, practiceAttempts]);
  const [remainingSec, setRemainingSec] = useState(45 * 60);
  const [spellingFinished, setSpellingFinished] = useState(false);

  useEffect(() => {
    saveGpsTracker(tracker);
  }, [tracker]);

  useEffect(() => {
    const isExam = isTimedTest && (phase === "active" || (phase === "spelling" && !spellingFinished));
    document.body.classList.toggle("exam-body", isExam);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [isTimedTest, phase, spellingFinished]);

  const finishOfficialTest = useCallback(() => {
    const nextAttempts: GpsAttempt[] = questions.map((q, i) => {
      const d = drafts[i] ?? {};
      if (q.kind === "self_mark") {
        const hasText = (d.texts?.[0] ?? "").trim().length > 0;
        return {
          question: q,
          draft: d,
          correct: hasText,
          marksAwarded: hasText ? q.marks : 0,
          selfMarked: true,
        };
      }
      const res = checkGpsAnswer(q, d);
      const mistakeHint = res.correct ? undefined : diagnoseGpsMistake(q, d) ?? undefined;
      return {
        question: q,
        draft: d,
        correct: res.correct,
        marksAwarded: res.marksAwarded,
        mistakeHint,
      };
    });

    setTracker((prev) => {
      let cur = prev;
      for (const a of nextAttempts) {
        if (a.question.kind !== "self_mark") {
          cur = recordGpsDomainResult(cur, a.question.domain, a.correct);
          recordQuestionOutcome("gps-y6", a.question.id, a.correct);
        }
      }
      return cur;
    });

    setFinalAttempts(nextAttempts);
    setPhase("results");
  }, [drafts, questions]);

  useEffect(() => {
    if (phase !== "active" || !isTimedTest) return undefined;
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
  }, [phase, isTimedTest]);

  useEffect(() => {
    if (phase === "active" && isTimedTest && remainingSec === 0) {
      finishOfficialTest();
    }
  }, [phase, isTimedTest, remainingSec, finishOfficialTest]);

  const launchPractice = useCallback((qs: GpsQuestion[], title: string) => {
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
      if (
        selectedPaper === "paper2_setA" ||
        selectedPaper === "paper2_setB" ||
        selectedPaper === "paper2_fresh"
      ) {
        setSpellingFinished(false);
        setPhase("spelling");
        return;
      }
      const isMini = selectedPaper === "mini_mock";
      const isFullMock = selectedPaper === "paper1_mock";
      const qs = isMini
        ? generateGpsMiniMock()
        : isFullMock
          ? generateGpsFullMock()
          : PAPER1_GPS_SET_A;
      setQuestions(qs);
      setSessionTitle(
        isMini
          ? "Quick SPaG Mini-Mock"
          : isFullMock
            ? "Fresh Paper 1: Grammar & Punctuation"
            : "Paper 1 — Set A: Grammar & Punctuation"
      );
      setIncludeOgl(false);
      setCurrentIndex(0);
      setDrafts({});
      setFlagged(new Set());
      setCheckedPractice(null);
      setFinalAttempts([]);
      setRemainingSec((isMini ? 15 : 45) * 60);
      setPhase("active");
      return;
    }

    if (mode === "timed5") {
      const label =
        GPS_PRACTICE_GROUPS.find((g) => g.id === practiceGroup)?.label ?? "Mixed";
      setQuestions(generateGpsPractice(practiceGroup, 10));
      setSessionTitle(`${label} • 5-Min Test`);
      setIncludeOgl(false);
      setCurrentIndex(0);
      setDrafts({});
      setFlagged(new Set());
      setCheckedPractice(null);
      setPracticeAttempts([]);
      setFinalAttempts([]);
      setRemainingSec(300);
      setPhase("active");
      return;
    }

    const label =
      GPS_PRACTICE_GROUPS.find((g) => g.id === practiceGroup)?.label ?? "Quick-Fire SPaG";
    launchPractice(generateGpsPractice(practiceGroup, 10, undefined, "gps-y6"), label);
  }, [launchPractice, mode, practiceGroup, selectedPaper]);

  const handleDrillDomain = (domain: GpsDomain) => {
    launchPractice(
      generateGpsByDomains([domain], 10, undefined, "gps-y6"),
      `${GPS_DOMAIN_META[domain].label} Practice`
    );
  };

  const handlePracticeWeak = (domains: GpsDomain[]) => {
    if (domains.length === 0) return;
    launchPractice(generateGpsByDomains(domains, 10, undefined, "gps-y6"), "Weak Topics Practice");
  };

  const currentQuestion = questions[currentIndex];
  const currentDraft = drafts[currentIndex] ?? {};

  const answeredSet = new Set<number>();
  for (let i = 0; i < questions.length; i += 1) {
    if (isGpsDraftComplete(questions[i], drafts[i] ?? {})) {
      answeredSet.add(i);
    }
  }

  const handleCheckPractice = () => {
    if (!currentQuestion) return;
    const res = checkGpsAnswer(currentQuestion, currentDraft);
    const mistakeHint = res.correct
      ? undefined
      : diagnoseGpsMistake(currentQuestion, currentDraft) ?? undefined;
    setCheckedPractice({ ...res, mistakeHint });
    setTracker((prev) => recordGpsDomainResult(prev, currentQuestion.domain, res.correct));
    recordQuestionOutcome("gps-y6", currentQuestion.id, res.correct);
    setPracticeAttempts((prev) => [
      ...prev,
      {
        question: currentQuestion,
        draft: currentDraft,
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
    setTracker((prev) => recordGpsDomainResult(prev, currentQuestion.domain, correct));
    recordQuestionOutcome("gps-y6", currentQuestion.id, correct);
    setPracticeAttempts((prev) => [
      ...prev,
      {
        question: currentQuestion,
        draft: currentDraft,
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

  const weakDomains = getWeakGpsDomains(tracker);

  return (
    <main className="app-shell">
      {!isOnline && (
        <div className="offline-pill" role="status">
          Offline mode • ready to play
        </div>
      )}

      {phase === "start" && (
        <GpsStartScreen
          mode={mode}
          practiceGroup={practiceGroup}
          selectedPaper={selectedPaper}
          weakCount={weakDomains.length}
          isInstalled={isInstalled}
          embedded={embedded}
          onExit={onExit}
          canPromptInstall={canPromptInstall}
          showIosInstallHint={showIosInstallHint}
          onModeChange={setMode}
          onPracticeGroupChange={setPracticeGroup}
          onPaperChange={setSelectedPaper}
          onOpenTracker={() => setPhase("tracker")}
          onStart={startSession}
          onInstall={() => {
            void promptInstall();
          }}
        />
      )}

      {phase === "tracker" && (
        <GpsTrackerView
          tracker={tracker}
          onBack={() => setPhase("start")}
          onClear={() => {
            clearGpsTracker();
            setTracker({});
          }}
          onDrillDomain={handleDrillDomain}
          onPracticeWeak={handlePracticeWeak}
        />
      )}

      {phase === "spelling" && (
        <GpsSpellingTest
          paperKind={
            selectedPaper === "paper2_setB" || selectedPaper === "paper2_fresh"
              ? selectedPaper
              : "paper2_setA"
          }
          onBack={() => setPhase("start")}
          onFinishedChange={setSpellingFinished}
        />
      )}

      {phase === "active" && currentQuestion && (
        <GpsQuestionCard
          question={currentQuestion}
          index={currentIndex}
          total={questions.length}
          isTest={isTimedTest}
          remainingSec={isTimedTest ? remainingSec : undefined}
          draft={currentDraft}
          answeredSet={answeredSet}
          flaggedSet={flagged}
          checkedResult={checkedPractice}
          onChangeDraft={(next) =>
            setDrafts((prev) => ({ ...prev, [currentIndex]: next }))
          }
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
          onSelfMark={handleSelfMark}
          onNext={handleNext}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onFinishTest={finishOfficialTest}
          onBack={() => setPhase("start")}
        />
      )}

      {phase === "results" && (
        <GpsResultsScreen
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
