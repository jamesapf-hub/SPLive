import { describe, expect, it } from "vitest";
import { diagnoseY6Mistake } from "./diagnostics";
import { checkY6Answer, parseRational, rationalsEqual } from "./marking";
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
  getDomainStatus,
  getTrackerTotalAttempts,
  getWeakDomains,
  recordY6DomainResult,
  type Y6TrackerStore,
} from "./tracker";
import { ARITHMETIC_DOMAINS, REASONING_DOMAINS, Y6_DOMAIN_META, type Y6Question } from "./types";

function assertAcceptedAnswerPasses(q: Y6Question) {
  if (q.inputType === "self_mark") return;
  if (q.inputType === "choice") {
    const res = checkY6Answer(q, "", [q.acceptedAnswers[0]]);
    expect(res, `${q.id} choice ${q.acceptedAnswers[0]}`).toEqual({
      correct: true,
      marksAwarded: q.marks,
    });
    return;
  }
  if (q.inputType === "multi_select") {
    const res = checkY6Answer(q, "", [...q.acceptedAnswers]);
    expect(res, `${q.id} multi_select`).toEqual({
      correct: true,
      marksAwarded: q.marks,
    });
    return;
  }
  for (const ans of q.acceptedAnswers) {
    const res = checkY6Answer(q, ans);
    expect(res, `${q.id} numeric/fraction '${ans}'`).toEqual({
      correct: true,
      marksAwarded: q.marks,
    });
  }
}

describe("parseRational & checkY6Answer", () => {
  it("treats equivalent fractions, mixed numbers, and decimals as equal", () => {
    expect(rationalsEqual(parseRational("3/6")!, parseRational("1/2")!)).toBe(true);
    expect(rationalsEqual(parseRational("1/2")!, parseRational("0.5")!)).toBe(true);
    expect(rationalsEqual(parseRational("0.50")!, parseRational("0.5")!)).toBe(true);
    expect(rationalsEqual(parseRational("7/4")!, parseRational("1 3/4")!)).toBe(true);
    expect(rationalsEqual(parseRational("-2 1/2")!, parseRational("-2.5")!)).toBe(true);
  });

  it("strips commas, £ signs, unicode minus, and trailing units", () => {
    expect(rationalsEqual(parseRational("12,450")!, parseRational("12450")!)).toBe(true);
    expect(rationalsEqual(parseRational("£3.50")!, parseRational("3.5")!)).toBe(true);
    expect(rationalsEqual(parseRational("−7")!, parseRational("-7")!)).toBe(true);
    expect(rationalsEqual(parseRational("45°")!, parseRational("45")!)).toBe(true);
    expect(rationalsEqual(parseRational("12cm")!, parseRational("12")!)).toBe(true);
  });

  it("rejects trailing % on non-% percentage answers", () => {
    const q: Y6Question = {
      id: "pct-test",
      number: 1,
      marks: 1,
      domain: "percentages",
      prompt: "30% of 2,320 =",
      inputType: "number",
      acceptedAnswers: ["696"],
      explanation: "696",
      source: "Practice Generator",
    };
    expect(checkY6Answer(q, "696")).toEqual({ correct: true, marksAwarded: 1 });
    expect(checkY6Answer(q, "696%")).toEqual({ correct: false, marksAwarded: 0 });
  });

  it("marks multi_select regardless of order", () => {
    const q: Y6Question = {
      id: "ms-test",
      number: 1,
      marks: 1,
      domain: "reasoning_word",
      prompt: "Pick two",
      inputType: "multi_select",
      choices: ["A", "B", "C"],
      acceptedAnswers: ["A", "C"],
      explanation: "A and C",
      source: "Practice Generator",
    };
    expect(checkY6Answer(q, "", ["C", "A"])).toEqual({ correct: true, marksAwarded: 1 });
    expect(checkY6Answer(q, "", ["A"])).toEqual({ correct: false, marksAwarded: 0 });
    expect(checkY6Answer(q, "", ["A", "B", "C"])).toEqual({ correct: false, marksAwarded: 0 });
  });
});

describe("Original SATs-format KS2 Maths mock banks", () => {
  it("PAPER1_SET_A and PAPER1_SET_B each have 36 Qs (40 marks), distinct prompts, all valid", () => {
    for (const [label, bank] of [
      ["PAPER1_SET_A", PAPER1_SET_A],
      ["PAPER1_SET_B", PAPER1_SET_B],
    ] as const) {
      expect(bank.length, label).toBe(36);
      expect(bank.reduce((s, q) => s + q.marks, 0), label).toBe(40);
      for (const q of bank) {
        expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
        expect(q.source, q.id).toBe("Original SATs Mock");
        assertAcceptedAnswerPasses(q);
      }
    }
    expect(PAPER1_SET_A[0].prompt).not.toBe(PAPER1_SET_B[0].prompt);
  });

  it("PAPER2_SET_A has valid prompts and interactive answers (24 Qs, 35 marks)", () => {
    expect(PAPER2_SET_A.length).toBe(24);
    expect(PAPER2_SET_A.reduce((s, q) => s + q.marks, 0)).toBe(35);
    for (const q of PAPER2_SET_A) {
      expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
      expect(q.source, q.id).toBe("Original SATs Mock");
      assertAcceptedAnswerPasses(q);
    }
  });

  it("PAPER3_SET_A has valid prompts and interactive answers (24 Qs, 35 marks)", () => {
    expect(PAPER3_SET_A.length).toBe(24);
    expect(PAPER3_SET_A.reduce((s, q) => s + q.marks, 0)).toBe(35);
    for (const q of PAPER3_SET_A) {
      expect(q.prompt.trim().length, q.id).toBeGreaterThan(0);
      expect(q.source, q.id).toBe("Original SATs Mock");
      assertAcceptedAnswerPasses(q);
    }
  });
});

describe("Year 6 generators", () => {
  it("generatePaper1Mock yields 36 Qs / 40 marks with valid acceptedAnswers across 50 runs", () => {
    for (let i = 0; i < 50; i++) {
      const paper = generatePaper1Mock();
      expect(paper.length).toBe(36);
      expect(paper.reduce((s, q) => s + q.marks, 0)).toBe(40);
      for (const q of paper) {
        assertAcceptedAnswerPasses(q);
      }
    }
  });

  it("generateReasoningMock yields 25 Qs / 35 marks with valid acceptedAnswers across 30 runs", () => {
    for (let i = 0; i < 30; i++) {
      const paper = generateReasoningMock();
      expect(paper.length).toBe(25);
      expect(paper.reduce((s, q) => s + q.marks, 0)).toBe(35);
      for (const q of paper) {
        assertAcceptedAnswerPasses(q);
      }
    }
  });

  it("generateArithmeticByDomain covers every arithmetic domain cleanly", () => {
    for (const d of ARITHMETIC_DOMAINS) {
      const qs = generateArithmeticByDomain([d], 10);
      expect(qs.length).toBe(10);
      for (const q of qs) {
        expect(q.domain).toBe(d);
        assertAcceptedAnswerPasses(q);
      }
    }
  });

  it("generateReasoningDrill covers every reasoning domain cleanly", () => {
    for (const d of REASONING_DOMAINS) {
      const qs = generateReasoningDrill([d], 10);
      expect(qs.length).toBe(10);
      for (const q of qs) {
        expect(q.domain).toBe(d);
        assertAcceptedAnswerPasses(q);
      }
    }
  });
});

describe("Year 6 weak-topic tracker", () => {
  it("records results, computes statuses, and orders weak domains lowest first", () => {
    let store: Y6TrackerStore = {};
    store = recordY6DomainResult(store, "fractions", false, 1);
    store = recordY6DomainResult(store, "fractions", false, 2);
    store = recordY6DomainResult(store, "percentages", true, 3);
    store = recordY6DomainResult(store, "percentages", false, 4);
    store = recordY6DomainResult(store, "operations", true, 5);
    store = recordY6DomainResult(store, "operations", true, 6);

    expect(getDomainStatus(store["fractions"])).toBe("weak");
    expect(getDomainStatus(store["percentages"])).toBe("weak");
    expect(getDomainStatus(store["operations"])).toBe("strong");
    expect(getDomainStatus(store["decimals"])).toBe("unseen");
    expect(getWeakDomains(store)).toEqual(["fractions", "percentages"]);
    expect(getTrackerTotalAttempts(store)).toBe(6);
  });
});

describe("diagnoseY6Mistake & BODMAS label", () => {
  const mk = (overrides: Partial<Y6Question>): Y6Question => ({
    id: "diag",
    number: 1,
    marks: 1,
    domain: "fractions",
    prompt: "",
    inputType: "fraction",
    acceptedAnswers: ["1"],
    explanation: "",
    source: "Practice Generator",
    ...overrides,
  });

  it("uses BODMAS everywhere in domain metadata", () => {
    expect(Y6_DOMAIN_META.bodmas_powers.shortLabel).toBe("BODMAS");
    const serialized = JSON.stringify(Y6_DOMAIN_META);
    expect(serialized).not.toMatch(/bidmas/i);
  });

  it("detects adding fractions instead of multiplying them", () => {
    const q = mk({ prompt: "4/5 × 1/9 =", acceptedAnswers: ["4/45"] });
    const hint = diagnoseY6Mistake(q, "41/45");
    expect(hint).toMatch(/added the fractions instead of multiplying/i);
  });

  it("detects adding tops and bottoms when multiplying fractions", () => {
    const q = mk({ prompt: "4/5 × 1/9 =", acceptedAnswers: ["4/45"] });
    const hint = diagnoseY6Mistake(q, "5/14");
    expect(hint).toMatch(/tops and bottoms/i);
  });

  it("detects adding denominators on 3-fraction same-denominator sum", () => {
    const q = mk({ prompt: "4/5 + 3/5 + 2/5 =", acceptedAnswers: ["9/5"] });
    const hint = diagnoseY6Mistake(q, "9/15");
    expect(hint).toMatch(/bottom numbers/i);
  });

  it("detects subtracting instead of adding on whole numbers", () => {
    const q = mk({ domain: "operations", inputType: "number", prompt: "3,429 + 595 =", acceptedAnswers: ["4024"] });
    const hint = diagnoseY6Mistake(q, "2834");
    expect(hint).toMatch(/subtracted instead of adding/i);
  });

  it("detects left-to-right BODMAS error and mentions BODMAS (not BIDMAS)", () => {
    const q = mk({ domain: "bodmas_powers", inputType: "number", prompt: "12 + 5 × 4 =", acceptedAnswers: ["32"] });
    const hint = diagnoseY6Mistake(q, "68");
    expect(hint).toMatch(/BODMAS/);
    expect(hint).not.toMatch(/BIDMAS/i);
  });

  it("detects 4³ computed as 4 × 3", () => {
    const q = mk({ domain: "bodmas_powers", inputType: "number", prompt: "80 − 4³ =", acceptedAnswers: ["16"] });
    const hint = diagnoseY6Mistake(q, "68");
    expect(hint).toMatch(/4 × 4 × 4/);
  });

  it("detects percentage complement and trailing % sign", () => {
    const q = mk({ domain: "percentages", inputType: "number", prompt: "97% of 400 =", acceptedAnswers: ["388"] });
    expect(diagnoseY6Mistake(q, "12")).toMatch(/3%/);
    expect(diagnoseY6Mistake(q, "388%")).toMatch(/%/);
  });

  it("detects 10× decimal point shift", () => {
    const q = mk({ domain: "decimals", inputType: "number", prompt: "0.09 × 24 =", acceptedAnswers: ["2.16"] });
    expect(diagnoseY6Mistake(q, "21.6")).toMatch(/10× too big/);
  });

  it("detects swapped x and y coordinates", () => {
    const q = mk({
      domain: "geometry_measure",
      inputType: "choice",
      prompt: "What are the coordinates of point P on this grid?",
      diagram: { kind: "coords_grid", max: 10, points: [{ label: "P", x: 3, y: 7 }] },
      choices: ["(3, 7)", "(7, 3)"],
      acceptedAnswers: ["(3, 7)"],
    });
    expect(diagnoseY6Mistake(q, "", ["(7, 3)"])).toMatch(/swapped x and y/i);
  });

  it("returns null for unrelated wrong answers and correct answers", () => {
    const q = mk({ domain: "operations", inputType: "number", prompt: "87 + 327 =", acceptedAnswers: ["414"] });
    expect(diagnoseY6Mistake(q, "999")).toBeNull();
    expect(diagnoseY6Mistake(q, "414")).toBeNull();
  });
});
