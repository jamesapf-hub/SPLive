import { useCallback, useEffect, useRef, useState } from "react";
import { isSchoolPortalHost, recordSkillBatch } from "../shared/schoolSession";
import { useSchoolFeatureFlags } from "../shared/schoolFlags";
import { classifySpellingPattern, type SpellingPatternKey } from "./lib/spellingPatterns";
import { FridaySpellingsApp } from "./FridaySpellingsApp";
import { PracticeCard, type CardFeedback } from "./components/PracticeCard";
import { ResultsScreen } from "./components/ResultsScreen";
import { TestCard } from "./components/TestCard";
import { YearStartScreen } from "./components/YearStartScreen";
import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "./data";
import { loadFridayList, type FridaySpellingList } from "./lib/fridaySpellings";
import {
  buildOfficialTestRound,
  buildRound,
  isSpellingCorrect,
  pickNextHintIndex,
  recordAttempt,
  type MasteryStore,
  type PracticeMode,
  type RoundSize,
  type WordAttempt,
  type WordsSessionMode,
} from "./lib/game";
import { useOfflineAudio } from "./lib/offlineAudio";
import {
  playTestDictation,
  speakSentence,
  speakWord,
  stopSpeaking,
  useBritishSpeech,
} from "./lib/speech";
import {
  loadMastery,
  loadShowPicture,
  loadSoundEnabled,
  saveMastery,
  saveShowPicture,
  saveSoundEnabled,
} from "./lib/storage";
import { usePwa } from "../shared/usePwa";
import { parseCustomPracticeFromSearch } from "../shared/customPractice";
import { useVoice, type VoiceId } from "../shared/voice";

type Phase = "select" | "practice" | "test" | "results";

interface WordsAppProps {
  year: YearLevel;
  embedded?: boolean;
  initialFridayList?: FridaySpellingList | null;
  onExit?: () => void;
}

export function WordsApp({ year, embedded = false, initialFridayList = null, onExit }: WordsAppProps) {
  const { isOnline, isInstalled, canPromptInstall, showIosInstallHint, promptInstall } = usePwa();
  const [voice, setVoice] = useVoice();
  useOfflineAudio(year, isOnline, voice);
  const { britishSpeechAvailable } = useBritishSpeech();

  const [showFriday, setShowFriday] = useState(Boolean(initialFridayList));
  const [fridayCount, setFridayCount] = useState<number>(() =>
    initialFridayList ? initialFridayList.items.length : (loadFridayList(year)?.items.length ?? 0)
  );
  const [phase, setPhase] = useState<Phase>("select");
  const [sessionMode, setSessionMode] = useState<WordsSessionMode>("practice");
  const [roundSize, setRoundSize] = useState<RoundSize>(() => {
    if (typeof window === "undefined") return 10;
    const parsed = parseCustomPracticeFromSearch(window.location.search);
    if (parsed.count === 20) return 20;
    return 10;
  });
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("standard");
  const [mastery, setMastery] = useState<MasteryStore>(() => loadMastery(year));
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [showPicture, setShowPicture] = useState<boolean>(() =>
    year === 2 ? false : loadShowPicture()
  );

  const [roundWords, setRoundWords] = useState<WordEntry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<CardFeedback>({ state: "typing" });
  const [attempts, setAttempts] = useState<WordAttempt[]>([]);
  const [recordedCurrent, setRecordedCurrent] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const reportedRef = useRef(false);
  const wordBackspacesRef = useRef(0);
  const patternQueueRef = useRef<Array<{ patternKey: SpellingPatternKey; backspaces: number }>>([]);

  useEffect(() => {
    if (phase !== "results") {
      reportedRef.current = false;
      return;
    }
    if (reportedRef.current || attempts.length === 0) return;
    reportedRef.current = true;
    recordSkillBatch({
      subject: "words",
      yearGroup: year,
      skillId: `words.y${year}.${sessionMode}`,
      mode: sessionMode === "test" ? "test" : "practice",
      correct: attempts.filter((a) => a.correct).length,
      total: attempts.length,
    });
    if (isSchoolPortalHost() && featureFlags.spellingInsights && patternQueueRef.current.length > 0) {
      const items = patternQueueRef.current.slice(0, 30);
      patternQueueRef.current = [];
      void fetch("/api/school/pupil/spelling-patterns", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      }).catch(() => undefined);
    }
  }, [phase, attempts, year, sessionMode, featureFlags.spellingInsights]);

  const currentWord = roundWords[currentIndex];

  useEffect(() => {
    saveMastery(year, mastery);
  }, [year, mastery]);

  useEffect(() => {
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    saveShowPicture(showPicture);
  }, [showPicture]);

  useEffect(() => {
    const examActive = sessionMode === "test" && phase === "test";
    document.body.classList.toggle("exam-body", examActive);
    return () => {
      document.body.classList.remove("exam-body");
    };
  }, [sessionMode, phase]);

  // Auto-speak word in Practice Mode
  useEffect(() => {
    if (phase === "practice" && currentWord && soundEnabled && britishSpeechAvailable) {
      const timer = window.setTimeout(() => {
        speakWord(currentWord.word, false);
      }, 180);
      return () => {
        window.clearTimeout(timer);
        stopSpeaking();
      };
    }
    return undefined;
  }, [phase, currentWord, soundEnabled, britishSpeechAvailable]);

  // Auto-play DfE word -> sentence -> word dictation in Official Test Mode
  useEffect(() => {
    if (phase === "test" && currentWord && soundEnabled && britishSpeechAvailable) {
      const timer = window.setTimeout(() => {
        playTestDictation(currentWord.id, setIsDictating);
      }, 250);
      return () => {
        window.clearTimeout(timer);
        setIsDictating(false);
        stopSpeaking();
      };
    }
    return undefined;
  }, [phase, currentWord, soundEnabled, britishSpeechAvailable]);

  const startPractice = useCallback(
    (overrideMode?: PracticeMode) => {
      const activeMode = overrideMode ?? practiceMode;
      const fresh = buildRound(year, roundSize, activeMode, mastery);
      if (fresh.length === 0) return;

      setSessionMode("practice");
      setPracticeMode(activeMode);
      setRoundWords(fresh);
      setCurrentIndex(0);
      setTyped("");
      setRevealedIndices([]);
      setFeedback({ state: "typing" });
      setAttempts([]);
      setRecordedCurrent(false);
      setPhase("practice");
    },
    [mastery, practiceMode, roundSize, year]
  );

  const startOfficialTest = useCallback(() => {
    const fresh = buildOfficialTestRound(year);
    if (fresh.length === 0) return;

    setSessionMode("test");
    setRoundWords(fresh);
    setCurrentIndex(0);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setAttempts([]);
    setRecordedCurrent(false);
    setIsDictating(false);
    setPhase("test");
  }, [year]);

  const handleStart = useCallback(() => {
    if (sessionMode === "test") {
      startOfficialTest();
    } else {
      startPractice();
    }
  }, [sessionMode, startOfficialTest, startPractice]);

  const handleCheck = useCallback(() => {
    if (!currentWord || feedback.state !== "typing") return;
    if (typed.trim().length === 0) return;

    const correct = isSpellingCorrect(typed, currentWord.word);
    setFeedback({ state: correct ? "correct" : "wrong", typed });

    if (!recordedCurrent) {
      const hintsUsed = revealedIndices.length;
      if (!correct) {
        patternQueueRef.current.push({
          patternKey: classifySpellingPattern(currentWord.word, typed),
          backspaces: wordBackspacesRef.current,
        });
      }
      wordBackspacesRef.current = 0;
      setAttempts((prev) => [
        ...prev,
        {
          entry: currentWord,
          typed,
          correct,
          hintsUsed,
          gaveUp: false,
        },
      ]);
      setMastery((prev) => recordAttempt(prev, currentWord, correct, hintsUsed));
      setRecordedCurrent(true);
    }

    if (correct && soundEnabled && britishSpeechAvailable) {
      speakWord(currentWord.word, false);
    }
  }, [currentWord, feedback.state, recordedCurrent, revealedIndices.length, soundEnabled, britishSpeechAvailable, typed]);

  const handleHint = useCallback(() => {
    if (!currentWord || feedback.state !== "typing") return;
    const nextIdx = pickNextHintIndex(currentWord.word, revealedIndices);
    if (nextIdx === null) return;
    setRevealedIndices((prev) => [...prev, nextIdx]);
  }, [currentWord, feedback.state, revealedIndices]);

  const handleTryAgain = useCallback(() => {
    setTyped("");
    setFeedback({ state: "typing" });
  }, []);

  const handleNext = useCallback(() => {
    stopSpeaking();
    setIsDictating(false);
    if (currentIndex + 1 >= roundWords.length) {
      setPhase("results");
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setTyped("");
    setRevealedIndices([]);
    setFeedback({ state: "typing" });
    setRecordedCurrent(false);
  }, [currentIndex, roundWords.length]);

  const handleSubmitTestWord = useCallback(() => {
    if (!currentWord) return;
    stopSpeaking();
    setIsDictating(false);

    const correct = isSpellingCorrect(typed, currentWord.word);
    if (!correct) {
      patternQueueRef.current.push({
        patternKey: classifySpellingPattern(currentWord.word, typed),
        backspaces: wordBackspacesRef.current,
      });
    }
    wordBackspacesRef.current = 0;
    setAttempts((prev) => [
      ...prev,
      {
        entry: currentWord,
        typed,
        correct,
        hintsUsed: 0,
        gaveUp: false,
      },
    ]);
    setMastery((prev) => recordAttempt(prev, currentWord, correct, 0));

    if (currentIndex + 1 >= roundWords.length) {
      setTyped("");
      setPhase("results");
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setTyped("");
  }, [currentIndex, currentWord, roundWords.length, typed]);

  const handleSelectVoice = useCallback(
    (next: VoiceId) => {
      setVoice(next);
      if (soundEnabled && WORDS_BY_YEAR[year].length > 0) {
        speakWord(WORDS_BY_YEAR[year][0].id, false, next);
      }
    },
    [setVoice, soundEnabled, year]
  );

  const handleBackToStart = useCallback(() => {
    stopSpeaking();
    setIsDictating(false);
    setPhase("select");
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (phase === "practice" && feedback.state !== "typing" && event.key === "Enter") {
        event.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [feedback.state, handleNext, phase]);

  if (showFriday) {
    return (
      <FridaySpellingsApp
        year={year}
        initialSharedList={initialFridayList}
        embeddedInSpelling
        onSwitchSpellingMode={(nextMode) => {
          setFridayCount(loadFridayList(year)?.items.length ?? 0);
          setSessionMode(nextMode);
          setShowFriday(false);
        }}
        onExit={() => {
          setFridayCount(loadFridayList(year)?.items.length ?? 0);
          if (onExit) onExit();
          else setShowFriday(false);
        }}
      />
    );
  }

  return (
    <main className={`app-shell${phase === "results" ? " app-shell--top" : ""}`}>
      {!isOnline && (
        <div className="offline-pill" role="status" aria-live="polite">
          Offline mode • ready to play
        </div>
      )}

      {phase === "select" && (
        <YearStartScreen
          year={year}
          sessionMode={sessionMode}
          roundSize={roundSize}
          practiceMode={practiceMode}
          mastery={mastery}
          isInstalled={isInstalled}
          embedded={embedded}
          onExit={onExit}
          canPromptInstall={canPromptInstall}
          showIosInstallHint={showIosInstallHint}
          voice={voice}
          onSelectVoice={handleSelectVoice}
          onSessionModeChange={setSessionMode}
          onSelectSize={setRoundSize}
          onSelectPracticeMode={setPracticeMode}
          onSelectFriday={() => setShowFriday(true)}
          fridayCount={fridayCount}
          onStart={handleStart}
          onInstall={() => {
            void promptInstall();
          }}
        />
      )}

      {phase === "practice" && currentWord && (
        <PracticeCard
          entry={currentWord}
          wordNumber={currentIndex + 1}
          totalWords={roundWords.length}
          typed={typed}
          revealedIndices={revealedIndices}
          feedback={feedback}
          soundEnabled={soundEnabled}
          speechSupported={britishSpeechAvailable}
          showPicture={year === 2 ? false : showPicture}
          allowPicture={year >= 3}
          onToggleShowPicture={() => setShowPicture((prev) => !prev)}
          onChangeTyped={setTyped}
          onBackspace={() => {
            wordBackspacesRef.current += 1;
          }}
          onToggleSound={() => setSoundEnabled((prev) => !prev)}
          onSpeakWord={(slow = false) => speakWord(currentWord.word, slow)}
          onSpeakSentence={() => speakSentence(currentWord.id)}
          onHint={handleHint}
          onCheck={handleCheck}
          onTryAgain={handleTryAgain}
          onNext={handleNext}
          onBack={handleBackToStart}
        />
      )}

      {phase === "test" && currentWord && (
        <TestCard
          entry={currentWord}
          wordNumber={currentIndex + 1}
          totalWords={roundWords.length}
          typed={typed}
          isDictating={isDictating}
          soundEnabled={soundEnabled}
          onChangeTyped={setTyped}
          onBackspace={() => {
            wordBackspacesRef.current += 1;
          }}
          onToggleSound={() => {
            setSoundEnabled((prev) => {
              if (prev) {
                stopSpeaking();
                setIsDictating(false);
              }
              return !prev;
            });
          }}
          onReplayDictation={() => playTestDictation(currentWord.id, setIsDictating)}
          onSubmitWord={handleSubmitTestWord}
          onBack={handleBackToStart}
        />
      )}

      {phase === "results" && (
        <ResultsScreen
          year={year}
          sessionMode={sessionMode}
          attempts={attempts}
          speechSupported={britishSpeechAvailable}
          onSpeakWord={(word) => speakWord(word, false)}
          onPracticeMissed={() => startPractice("missed")}
          onPlayAgain={() => (sessionMode === "test" ? startOfficialTest() : startPractice("standard"))}
          onBackToStart={handleBackToStart}
        />
      )}
    </main>
  );
}
