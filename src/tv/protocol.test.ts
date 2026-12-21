import { describe, expect, it } from "vitest";
import {
  clearRecentTvCode,
  isValidRoomCode,
  loadRecentTvCode,
  normalizeRoomCode,
  saveRecentTvCode,
  type ClientToServerMsg,
  type TvScreenState,
} from "./protocol";

describe("TV pairing codes", () => {
  it("strips non-digits and enforces 4-digit codes", () => {
    expect(normalizeRoomCode("48-29")).toBe("4829");
    expect(normalizeRoomCode(" 123456 ")).toBe("1234");
    expect(normalizeRoomCode("ab12")).toBe("12");
    expect(isValidRoomCode("4829")).toBe(true);
    expect(isValidRoomCode("482")).toBe(false);
    expect(isValidRoomCode("48a9")).toBe(false);
  });

  it("persists, expires, and clears recent TV room codes per role", () => {
    const store = new Map<string, string>();
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window: unknown }).window = {
      sessionStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
      },
    };
    try {
      const t0 = 1_000_000;
      saveRecentTvCode("tv", "48-29", t0);
      saveRecentTvCode("phone", "1357", t0);
      expect(loadRecentTvCode("tv", t0 + 5_000)).toBe("4829");
      expect(loadRecentTvCode("phone", t0 + 5_000)).toBe("1357");

      // Expired after 25 minutes
      expect(loadRecentTvCode("tv", t0 + 26 * 60 * 1000)).toBe("");
      expect(loadRecentTvCode("phone", t0 + 5_000)).toBe("1357");

      clearRecentTvCode("phone");
      expect(loadRecentTvCode("phone", t0 + 5_000)).toBe("");
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window: unknown }).window = prevWindow;
      }
    }
  });
});

describe("TV screen protocol shapes", () => {
  it("round-trips Words Practice (live letters) and Words Test (blank only, no typed leak)", () => {
    const practice: TvScreenState = {
      kind: "words_practice",
      year: 3,
      wordId: "answer",
      wordNumber: 1,
      totalWords: 10,
      typed: "ans",
      revealedIndices: [0],
      feedback: { state: "typing" },
    };
    const msg: ClientToServerMsg = { type: "state", state: practice };
    const decoded = JSON.parse(JSON.stringify(msg)) as ClientToServerMsg;
    expect(decoded).toEqual(msg);

    const testState: TvScreenState = {
      kind: "words_test",
      year: 4,
      wordId: "bicycle",
      wordNumber: 2,
      totalWords: 20,
    };
    const decodedTest = JSON.parse(JSON.stringify(testState)) as Record<string, unknown>;
    expect(decodedTest.kind).toBe("words_test");
    expect("typed" in decodedTest).toBe(false);
    expect("revealedIndices" in decodedTest).toBe(false);
  });

  it("round-trips Maths question, pause, warmup_done, and results states", () => {
    const states: TvScreenState[] = [
      {
        kind: "maths_question",
        mode: "test",
        isWarmup: false,
        untimed: false,
        left: 7,
        right: 8,
        questionNumber: 3,
        totalQuestions: 25,
        secondsLeft: 5,
        progressPct: 83,
        input: "5",
      },
      {
        kind: "maths_pause",
        mode: "practice",
        isWarmup: false,
        nextQuestionNumber: 4,
        totalQuestions: 25,
        secondsLeft: 2,
      },
      {
        kind: "maths_warmup_done",
        mode: "practice",
        questionCount: 25,
        untimed: false,
      },
      {
        kind: "maths_results",
        mode: "test",
        results: [
          {
            left: 7,
            right: 8,
            answer: 56,
            userAnswer: 56,
            correct: true,
            timedOut: false,
            elapsedMs: 2400,
          },
        ],
      },
    ];

    for (const s of states) {
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
  });

  it("round-trips Phonics and 5-Min Blast TV states", () => {
    const states: TvScreenState[] = [
      {
        kind: "phonics_card",
        title: "Reception Phonics",
        cardNumber: 1,
        totalCards: 10,
        correctSoFar: 0,
        card: {
          cardKind: "word",
          word: "ship",
          graphemes: ["sh", "i", "p"],
          isAlien: false,
          showButtons: true,
        },
      },
      {
        kind: "phonics_results",
        title: "Reception Phonics",
        correctCount: 9,
        totalCards: 10,
        items: [{ label: "ship", ok: true }],
      },
      {
        kind: "blast_question",
        yearLabel: "Year 2",
        mode: "practice",
        questionNumber: 3,
        totalQuestions: 10,
        prompt: "How much money is shown?",
        money: { coins: [50, 20, 10] },
        inputDisplay: "80p",
      },
      {
        kind: "blast_results",
        yearLabel: "Year 2",
        modeLabel: "Today's Challenge",
        correctCount: 8,
        totalQuestions: 10,
        items: [{ label: "5 × 2 =", user: "10", expected: "10", ok: true }],
      },
    ];

    for (const s of states) {
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
  });
});
