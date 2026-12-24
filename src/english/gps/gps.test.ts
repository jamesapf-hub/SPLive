import { describe, expect, it } from "vitest";
import {
  GPS_PRACTICE_BANK,
  generateGpsFullMock,
  generateGpsMiniMock,
  generateGpsPractice,
} from "./gpsGenerator";
import { checkGpsAnswer, diagnoseGpsMistake } from "./marking";
import { PAPER1_GPS_SET_A } from "./paper1SetA";
import { PAPER2_SET_A, PAPER2_SET_B, generatePaper2Fresh } from "./paper2Papers";
import {
  getGpsDomainStatus,
  getGpsTrackerTotalAttempts,
  getWeakGpsDomains,
  recordGpsDomainResult,
  type GpsTrackerStore,
} from "./tracker";
import { ALL_GPS_DOMAINS, type GpsDraft, type GpsQuestion } from "./types";

function makeCorrectDraft(q: GpsQuestion): GpsDraft {
  switch (q.kind) {
    case "choice":
      return { choiceIndex: q.correctIndex };
    case "tap_words":
      return { selectedIndices: [...q.correctIndices] };
    case "tap_gaps": {
      const gapMap: Record<number, string> = {};
      if (q.exactGapLabels) {
        for (const [k, v] of Object.entries(q.exactGapLabels)) {
          gapMap[Number(k)] = v;
        }
      } else {
        for (const g of q.correctGaps) {
          gapMap[g] = q.symbol;
        }
      }
      return { gapMap };
    }
    case "match_pairs": {
      const pairMap: Record<number, number> = {};
      q.correctMap.forEach((r, l) => {
        pairMap[l] = r;
      });
      return { pairMap };
    }
    case "classify_rows": {
      const rowMap: Record<number, number> = {};
      q.rows.forEach((row, i) => {
        rowMap[i] = row.correctCategory;
      });
      return { rowMap };
    }
    case "short_text":
      return { texts: q.blanks.map((b) => b.accepted[0]) };
    case "self_mark":
      return { texts: [q.markSchemeExamples[0]] };
  }
}

function assertQuestionValid(q: GpsQuestion) {
  expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
  if (q.kind === "tap_words") {
    expect(q.correctIndices.length, q.id).toBe(q.selectCount);
    for (const idx of q.correctIndices) {
      expect(idx, `${q.id} idx ${idx}`).toBeGreaterThanOrEqual(0);
      expect(idx, `${q.id} idx ${idx}`).toBeLessThan(q.tokens.length);
      expect(q.tokens[idx], `${q.id} slash`).not.toBe("/");
    }
  }
  if (q.kind === "tap_gaps") {
    for (const g of q.correctGaps) {
      expect(g, `${q.id} gap ${g}`).toBeGreaterThanOrEqual(0);
      expect(g, `${q.id} gap ${g}`).toBeLessThanOrEqual(q.tokens.length);
    }
  }
  if (q.kind === "match_pairs") {
    expect(q.left.length, q.id).toBe(q.right.length);
    expect(new Set(q.correctMap).size, q.id).toBe(q.right.length);
  }
  if (q.kind !== "self_mark") {
    const res = checkGpsAnswer(q, makeCorrectDraft(q));
    expect(res, `${q.id} canonical answer`).toEqual({ correct: true, marksAwarded: 1 });
  }
}

describe("Original SATs-format KS2 GPS Paper 1 & Paper 2", () => {
  it("PAPER1_GPS_SET_A has 50 auto-marked questions (50 marks) covering all G1–G7", () => {
    expect(PAPER1_GPS_SET_A.length).toBe(50);
    expect(PAPER1_GPS_SET_A.reduce((s, q) => s + q.marks, 0)).toBe(50);
    expect(new Set(PAPER1_GPS_SET_A.map((q) => q.id)).size).toBe(50);
    const domains = new Set(PAPER1_GPS_SET_A.map((q) => q.domain));
    for (const d of ALL_GPS_DOMAINS) {
      expect(domains.has(d), `missing domain ${d}`).toBe(true);
    }
    for (const q of PAPER1_GPS_SET_A) {
      expect(q.kind, q.id).not.toBe("self_mark");
      expect(q.source, q.id).toBe("Original SATs Mock");
      assertQuestionValid(q);
    }
  });

  it("PAPER2_SET_A and PAPER2_SET_B each have 20 unique disjoint words with statutory audio URLs", () => {
    for (const list of [PAPER2_SET_A, PAPER2_SET_B]) {
      expect(list.length).toBe(20);
      expect(new Set(list.map((i) => i.word)).size).toBe(20);
      for (const item of list) {
        expect(item.sentence).toContain("_____");
        expect(item.wordAudioUrl).toMatch(/^\/audio\/words\/[a-z]+\.mp3$/);
        expect(item.sentenceAudioUrl).toMatch(/^\/audio\/sentences\/[a-z]+\.mp3$/);
      }
    }
    const setAWords = new Set(PAPER2_SET_A.map((i) => i.word));
    for (const item of PAPER2_SET_B) {
      expect(setAWords.has(item.word), `overlap ${item.word}`).toBe(false);
    }
  });

  it("generatePaper2Fresh yields 20 unique statutory words with valid audio URLs", () => {
    const fresh = generatePaper2Fresh();
    expect(fresh.length).toBe(20);
    expect(new Set(fresh.map((i) => i.word)).size).toBe(20);
    for (const item of fresh) {
      expect(item.wordAudioUrl).toMatch(/^\/audio\/words\/[a-z]+\.mp3$/);
      expect(item.sentenceAudioUrl).toMatch(/^\/audio\/sentences\/[a-z]+\.mp3$/);
    }
  });
});

describe("GPS quick-fire bank & generators", () => {
  it("every question in expanded GPS_PRACTICE_BANK (105+) passes its canonical answer with unique IDs", () => {
    expect(GPS_PRACTICE_BANK.length).toBeGreaterThanOrEqual(105);
    const allIds = [...PAPER1_GPS_SET_A, ...GPS_PRACTICE_BANK].map((q) => q.id);
    expect(new Set(allIds).size).toBe(allIds.length);
    for (const dom of ALL_GPS_DOMAINS) {
      expect(
        GPS_PRACTICE_BANK.filter((q) => q.domain === dom).length,
        `domain ${dom}`
      ).toBeGreaterThanOrEqual(12);
    }
    for (const q of GPS_PRACTICE_BANK) {
      assertQuestionValid(q);
    }
  });

  it("generateGpsFullMock returns 50 unique questions (50 marks) covering all G1–G7", () => {
    const mock = generateGpsFullMock();
    expect(mock.length).toBe(50);
    expect(mock.reduce((s, q) => s + q.marks, 0)).toBe(50);
    expect(new Set(mock.map((q) => q.id)).size).toBe(50);
    const domains = new Set(mock.map((q) => q.domain));
    for (const d of ALL_GPS_DOMAINS) {
      expect(domains.has(d), `missing domain ${d}`).toBe(true);
    }
    for (const q of mock) {
      assertQuestionValid(q);
    }
  });

  it("generateGpsMiniMock returns 20 balanced questions covering all 7 domains G1–G7", () => {
    const mock = generateGpsMiniMock();
    expect(mock.length).toBe(20);
    const domains = new Set(mock.map((q) => q.domain));
    for (const d of ALL_GPS_DOMAINS) {
      expect(domains.has(d), `missing domain ${d}`).toBe(true);
    }
  });

  it("generateGpsPractice filters cleanly by topic group", () => {
    const punct = generateGpsPractice("punctuation", 10);
    expect(punct.length).toBeGreaterThan(0);
    expect(punct.every((q) => q.domain === "G5")).toBe(true);
  });
});

describe("diagnoseGpsMistake", () => {
  it("explains wrong word class tap, wrong gap, missing apostrophe, and missing capital/full stop", () => {
    const q10 = PAPER1_GPS_SET_A.find((q) => q.id === "gpsa-10")!;
    expect(diagnoseGpsMistake(q10, { selectedIndices: [1, 6] })).toMatch(/adjective/i);

    const q9 = PAPER1_GPS_SET_A.find((q) => q.id === "gpsa-9")!;
    expect(diagnoseGpsMistake(q9, { gapMap: { 1: "," } })).toMatch(/fronted adverbial/i);

    const q20 = PAPER1_GPS_SET_A.find((q) => q.id === "gpsa-20")!;
    expect(diagnoseGpsMistake(q20, { texts: ["doesnt"] })).toMatch(/apostrophe/i);

    const q28 = PAPER1_GPS_SET_A.find((q) => q.id === "gpsa-28")!;
    expect(diagnoseGpsMistake(q28, { texts: ["rain tapped gently on the skylight"] })).toMatch(/capital/i);

    const activeVoice = GPS_PRACTICE_BANK.find((q) => q.id === "pg-g4-5")!;
    const missingFullStopHint = diagnoseGpsMistake(activeVoice, { texts: ["The football smashed the window"] });
    expect(missingFullStopHint).toMatch(/full stop/i);
    expect(missingFullStopHint).not.toMatch(/capital/i);
    expect(diagnoseGpsMistake(activeVoice, { texts: ["the football smashed the window"] })).toMatch(/capital/i);

    // Correct answer returns null.
    expect(diagnoseGpsMistake(q10, makeCorrectDraft(q10))).toBeNull();
  });
});

describe("GPS weak-topic tracker", () => {
  it("records G1–G7 results and orders weak domains lowest first", () => {
    let store: GpsTrackerStore = {};
    store = recordGpsDomainResult(store, "G5", false, 1);
    store = recordGpsDomainResult(store, "G1", true, 2);
    store = recordGpsDomainResult(store, "G1", false, 3);
    store = recordGpsDomainResult(store, "G6", true, 4);

    expect(getGpsDomainStatus(store.G5)).toBe("weak");
    expect(getGpsDomainStatus(store.G1)).toBe("weak");
    expect(getGpsDomainStatus(store.G6)).toBe("strong");
    expect(getGpsDomainStatus(store.G2)).toBe("unseen");
    expect(getWeakGpsDomains(store)).toEqual(["G5", "G1"]);
    expect(getGpsTrackerTotalAttempts(store)).toBe(4);
  });
});
