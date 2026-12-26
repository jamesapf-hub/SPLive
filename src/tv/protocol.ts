export type TvUkCoin = 1 | 2 | 5 | 10 | 20 | 50 | 100 | 200;

export interface TvMoneySpec {
  coins?: TvUkCoin[];
  priceTag?: {
    item: string;
    price: string;
    paid: string;
    variant?: "counter" | "receipt";
  };
}

export interface TvFractionSpec {
  kind: "pie" | "bar";
  total: number;
  shaded: number;
}

export type TvShapeId =
  | "circle"
  | "triangle"
  | "square"
  | "rectangle"
  | "pentagon"
  | "hexagon"
  | "octagon"
  | "rhombus"
  | "trapezium"
  | "right_triangle";

export interface TvShapeSpec {
  shape: TvShapeId;
  showSymmetry?: boolean;
}

export type TvRole = "tv" | "phone";

export type TvYearLevel = 2 | 3 | 4 | 5 | 6;

export interface TvAudioCommand {
  type: "audio";
  action: "word" | "slow" | "sentence" | "dictation" | "stop" | "url";
  wordId?: string;
  url?: string;
}

export type TvWordsFeedback =
  | { state: "typing" }
  | { state: "correct"; typed: string }
  | { state: "wrong"; typed: string };

export interface TvWordsResultItem {
  wordId: string;
  typed: string;
  correct: boolean;
  hintsUsed: number;
}

export interface TvMathsResultItem {
  left: number;
  right: number;
  answer: number;
  userAnswer: number | null;
  correct: boolean;
  timedOut: boolean;
  elapsedMs: number;
}

export interface TvPhonicsResultItem {
  label: string;
  ok: boolean;
}

export interface TvBlastResultItem {
  label: string;
  user: string;
  expected: string;
  ok: boolean;
}

export interface TvFamilyPlayer {
  id: string;
  emoji: string;
  name: string;
  year: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  yearLabel: string;
  accent: string;
  score: number;
  turns: number;
}

export interface TvTableScore {
  id: string;
  label: string;
  color: string;
  score: number;
}

export interface TvGroupQuestionPayload {
  kind: "times_table" | "quick_maths" | "phonics" | "spelling" | "y6_maths" | "y6_gps";
  prompt: string;
  context?: string;
  sentenceWithBlank?: string;
  choices?: string[];
  clock?: { hours: number; minutes: number };
  money?: TvMoneySpec;
  fraction?: TvFractionSpec;
  shape?: TvShapeSpec;
  subitise?: { count: number; layout?: "dice" | "pair" | "scatter" };
  tenFrame?: { filled: number; secondColor?: number; frames?: 1 | 2 };
  partWhole?: { whole: number | "?"; left: number | "?"; right: number | "?" };
  numberLine?: { min: number; max: number; step: number; marker: number; hideMarkerLabel?: boolean };
  barModel?: { whole: number | "?"; parts: Array<number | "?"> };
  scale?: { kind: "ruler" | "jug" | "thermometer" | "weighing"; min: number; max: number; majorStep: number; value: number; unit: string };
  timetable?: { title: string; stops: string[]; columns: string[][] };
  shape3d?: { shape: "cube" | "cuboid" | "cylinder" | "cone" | "sphere" | "square_pyramid" | "triangular_prism" | "cube_net"; netPattern?: "t_shape" | "cross" | "l_row" | "bad_row" };
  angle?: { degrees: number; kind: "classify" | "straight_line" | "triangle"; otherDeg?: number };
  coords?: { quadrant: 1 | 4; point: [number, number]; label?: string };
  chart?: { kind: "pictogram" | "bar" | "line" | "pie" | "venn"; title: string; labels: string[]; values: number[]; keyStep?: number; unit?: string };
  diagram?: unknown;
  phonicsWord?: {
    word: string;
    graphemes: string[];
    isAlien: boolean;
    alienVariant?: number;
    showButtons: boolean;
  };
  expectedAnswer: string;
  explanation?: string;
}

export type TvPhonicsCardPayload =
  | {
      cardKind: "word";
      word: string;
      graphemes: string[];
      isAlien: boolean;
      alienVariant?: number;
      showButtons: boolean;
    }
  | { cardKind: "tricky"; word: string }
  | {
      cardKind: "suffix";
      word: string;
      root: string;
      suffix: string;
      ruleTip: string;
      showBreakdown: boolean;
    }
  | {
      cardKind: "gpc";
      grapheme: string;
      tip: string;
      exampleWord: string;
      revealed: boolean;
    };

export interface TvY6ResultItem {
  number: number;
  prompt: string;
  marks: number;
  marksAwarded: number;
  correct: boolean;
  userAnswer: string;
  expected: string;
}

export type TvScreenState =
  | { kind: "lobby" }
  | {
      kind: "words_practice";
      year: TvYearLevel;
      wordId: string;
      wordNumber: number;
      totalWords: number;
      typed: string;
      revealedIndices: number[];
      feedback: TvWordsFeedback;
    }
  | {
      kind: "words_test";
      year: TvYearLevel;
      wordId: string;
      wordNumber: number;
      totalWords: number;
    }
  | {
      kind: "words_results";
      year: TvYearLevel;
      sessionMode: "practice" | "test";
      attempts: TvWordsResultItem[];
    }
  | {
      kind: "maths_question";
      mode: "practice" | "test";
      isWarmup: boolean;
      untimed: boolean;
      left: number;
      right: number;
      questionNumber: number;
      totalQuestions: number;
      secondsLeft: number;
      progressPct: number;
      input: string;
    }
  | {
      kind: "maths_pause";
      mode: "practice" | "test";
      isWarmup: boolean;
      nextQuestionNumber: number;
      totalQuestions: number;
      secondsLeft: number;
    }
  | {
      kind: "maths_warmup_done";
      mode: "practice" | "test";
      questionCount: number;
      untimed: boolean;
    }
  | {
      kind: "maths_results";
      mode: "practice" | "test";
      results: TvMathsResultItem[];
    }
  | {
      kind: "y6_question";
      mode: "practice" | "test";
      questionNumber: number;
      totalQuestions: number;
      marks: number;
      domainLabel: string;
      prompt: string;
      diagram?: unknown;
      inputDisplay: string;
      unit?: string;
      remainingSec?: number;
      explanation?: string;
      mistakeHint?: string;
      correct?: boolean;
      expectedAnswer?: string;
    }
  | {
      kind: "y6_results";
      title: string;
      marks: number;
      maxMarks: number;
      bandLabel: string;
      items: TvY6ResultItem[];
    }
  | {
      kind: "gps_question";
      mode: "practice" | "test";
      questionNumber: number;
      totalQuestions: number;
      domainLabel: string;
      prompt: string;
      context?: string;
      inputDisplay: string;
      remainingSec?: number;
      correct?: boolean;
      mistakeHint?: string;
      explanation?: string;
      expectedAnswer?: string;
    }
  | {
      kind: "gps_results";
      title: string;
      marks: number;
      maxMarks: number;
      bandLabel: string;
      items: TvY6ResultItem[];
    }
  | {
      kind: "phonics_card";
      title: string;
      cardNumber: number;
      totalCards: number;
      correctSoFar: number;
      card: TvPhonicsCardPayload;
    }
  | {
      kind: "phonics_results";
      title: string;
      correctCount: number;
      totalCards: number;
      items: TvPhonicsResultItem[];
    }
  | {
      kind: "blast_question";
      yearLabel: string;
      mode: "daily" | "test" | "practice";
      questionNumber: number;
      totalQuestions: number;
      prompt: string;
      context?: string;
      sentenceWithBlank?: string;
      clock?: { hours: number; minutes: number };
      money?: TvMoneySpec;
      fraction?: TvFractionSpec;
      shape?: TvShapeSpec;
      diagram?: unknown;
      phonicsWord?: {
        word: string;
        graphemes: string[];
        isAlien: boolean;
        alienVariant?: number;
        showButtons: boolean;
      };
      inputDisplay: string;
      correct?: boolean;
      expectedAnswer?: string;
      explanation?: string;
    }
  | {
      kind: "blast_results";
      yearLabel: string;
      modeLabel: string;
      correctCount: number;
      totalQuestions: number;
      items: TvBlastResultItem[];
    }
  | {
      kind: "family_handoff";
      mode: "head_to_head" | "coop";
      roundNumber: number;
      totalRounds: number;
      turnNumber: number;
      totalTurns: number;
      activePlayer: TvFamilyPlayer;
      players: TvFamilyPlayer[];
      teamScore: number;
      teamTotal: number;
    }
  | {
      kind: "family_question";
      mode: "head_to_head" | "coop";
      turnNumber: number;
      totalTurns: number;
      activePlayer: TvFamilyPlayer;
      players: TvFamilyPlayer[];
      teamScore: number;
      teamTotal: number;
      question: TvGroupQuestionPayload;
      inputDisplay: string;
      checked?: {
        correct: boolean;
        expectedAnswer: string;
        explanation?: string;
      };
    }
  | {
      kind: "family_results";
      mode: "head_to_head" | "coop";
      players: TvFamilyPlayer[];
      teamScore: number;
      teamTotal: number;
    }
  | {
      kind: "class_question";
      yearLabel: string;
      topicLabel: string;
      questionNumber: number;
      totalQuestions: number;
      question: TvGroupQuestionPayload;
      timerSec: number;
      remainingSec: number;
      revealed: boolean;
      scoringMode: "none" | "class" | "tables";
      classCorrect: number;
      tableScores: TvTableScore[];
    }
  | {
      kind: "class_results";
      yearLabel: string;
      topicLabel: string;
      totalQuestions: number;
      scoringMode: "none" | "class" | "tables";
      classCorrect: number;
      tableScores: TvTableScore[];
    };

export type ClientToServerMsg =
  | { type: "state"; state: TvScreenState }
  | TvAudioCommand
  | { type: "ping" };

export type ServerToClientMsg =
  | { type: "presence"; tvConnected: boolean; phoneConnected: boolean }
  | { type: "state"; state: TvScreenState }
  | TvAudioCommand
  | { type: "pong" }
  | { type: "error"; message: string };

export const TV_MAX_PAYLOAD_BYTES = 64 * 1024;
export const TV_IDLE_TTL_MS = 30 * 60 * 1000;
const TV_RECENT_CODE_TTL_MS = 25 * 60 * 1000;

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 4);
}

export function isValidRoomCode(code: string): boolean {
  return /^\d{4}$/.test(code);
}

function recentCodeKey(role: TvRole): string {
  return `learn_tv_recent_${role}_v1`;
}

interface SimpleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getSessionStorage(): SimpleStorage | null {
  const win = (globalThis as { window?: { sessionStorage?: SimpleStorage } }).window;
  return win?.sessionStorage ?? null;
}

export function saveRecentTvCode(role: TvRole, code: string, now: number = Date.now()): void {
  const clean = normalizeRoomCode(code);
  if (!isValidRoomCode(clean)) return;
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(recentCodeKey(role), JSON.stringify({ code: clean, savedAt: now }));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function loadRecentTvCode(role: TvRole, now: number = Date.now()): string {
  const storage = getSessionStorage();
  if (!storage) return "";
  try {
    const raw = storage.getItem(recentCodeKey(role));
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { code?: unknown; savedAt?: unknown };
    if (typeof parsed.code !== "string" || typeof parsed.savedAt !== "number") return "";
    const clean = normalizeRoomCode(parsed.code);
    if (!isValidRoomCode(clean) || now - parsed.savedAt > TV_RECENT_CODE_TTL_MS || now < parsed.savedAt) {
      storage.removeItem(recentCodeKey(role));
      return "";
    }
    return clean;
  } catch {
    return "";
  }
}

export function clearRecentTvCode(role: TvRole): void {
  const storage = getSessionStorage();
  if (!storage) return;
  try {
    storage.removeItem(recentCodeKey(role));
  } catch {
    // Ignore storage errors.
  }
}
