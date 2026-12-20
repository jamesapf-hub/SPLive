import { describe, expect, it } from "vitest";
import { GPS_PRACTICE_BANK, generateGpsMiniMock, generateGpsPractice } from "./gpsGenerator";
import { checkGpsAnswer, diagnoseGpsMistake } from "./marking";
import { PAPER1_GPS_2026 } from "./paper1_2026";
import { PAPER2_SPELLING_2024, PAPER2_SPELLING_2025, PAPER2_SPELLING_2026 } from "./paper2_2026";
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

describe("Official 2026 KS2 GPS Paper 1 & Paper 2", () => {
  it("PAPER1_GPS_2026 has 50 questions (50 marks), 47 auto-marked + 3 self-mark, all valid", () => {
    expect(PAPER1_GPS_2026.length).toBe(50);
    expect(PAPER1_GPS_2026.reduce((s, q) => s + q.marks, 0)).toBe(50);
    const selfMark = PAPER1_GPS_2026.filter((q) => q.kind === "self_mark");
    expect(selfMark.map((q) => q.number)).toEqual([15, 36, 38]);
    for (const q of PAPER1_GPS_2026) {
      assertQuestionValid(q);
    }
  });

  it("PAPER2_SPELLING_2026 has 20 words with valid /audio/sats-2026/ URLs", () => {
    expect(PAPER2_SPELLING_2026.length).toBe(20);
    for (const item of PAPER2_SPELLING_2026) {
      expect(item.sentence).toContain("_____");
      expect(item.wordAudioUrl).toMatch(/^\/audio\/sats-2026\/sats26-\d{2}-word\.mp3$/);
      expect(item.sentenceAudioUrl).toMatch(/^\/audio\/sats-2026\/sats26-\d{2}-sentence\.mp3$/);
    }
  });

  it("PAPER2_SPELLING_2025 and 2024 each have 20 valid items", () => {
    for (const [list, re] of [
      [PAPER2_SPELLING_2025, /^\/audio\/sats-2025\/sats25-\d{2}-word\.mp3$/],
      [PAPER2_SPELLING_2024, /^\/audio\/sats-2024\/sats24-\d{2}-word\.mp3$/],
    ] as const) {
      expect(list.length).toBe(20);
      for (const item of list) {
        expect(item.sentence).toContain("_____");
        expect(item.wordAudioUrl).toMatch(re);
      }
    }
  });
});

describe("GPS quick-fire bank & generators", () => {
  it("every question in GPS_PRACTICE_BANK passes its canonical answer", () => {
    expect(GPS_PRACTICE_BANK.length).toBeGreaterThanOrEqual(35);
    for (const q of GPS_PRACTICE_BANK) {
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
    const q39 = PAPER1_GPS_2026.find((q) => q.id === "gps26-39")!;
    expect(diagnoseGpsMistake(q39, { selectedIndices: [3, 7, 14] })).toMatch(/adjective/i);

    const q24 = PAPER1_GPS_2026.find((q) => q.id === "gps26-24")!;
    expect(diagnoseGpsMistake(q24, { gapMap: { 6: '"', 12: '"' } })).toMatch(/exclamation mark/i);

    const q28 = PAPER1_GPS_2026.find((q) => q.id === "gps26-28")!;
    expect(diagnoseGpsMistake(q28, { texts: ["doesnt", "don't", "she'll"] })).toMatch(/apostrophe/i);

    const q41 = PAPER1_GPS_2026.find((q) => q.id === "gps26-41")!;
    expect(diagnoseGpsMistake(q41, { texts: ["pollution is harming the trees"] })).toMatch(/capital/i);

    // Correct answer returns null.
    expect(diagnoseGpsMistake(q39, makeCorrectDraft(q39))).toBeNull();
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
