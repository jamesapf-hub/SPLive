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

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 4);
}

export function isValidRoomCode(code: string): boolean {
  return /^\d{4}$/.test(code);
}
