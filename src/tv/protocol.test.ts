import { describe, expect, it } from "vitest";
import {
  isValidRoomCode,
  normalizeRoomCode,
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
});
