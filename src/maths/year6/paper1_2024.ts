import type { Y6Question } from "./types";

/**
 * Official 2024 Key Stage 2 Mathematics Paper 1: Arithmetic
 * Source: GOV.UK / Standards and Testing Agency (STA/24/8817/e),
 * re-used under the Open Government Licence v3.0.
 * All 36 questions = 40 marks (Q20, Q25, Q30, Q36 are 2-mark formal method items).
 */
export const PAPER1_2024: Y6Question[] = [
  { id: "p1-24-1", number: 1, marks: 1, domain: "operations", prompt: "689 + 38 =", inputType: "number", acceptedAnswers: ["727"], explanation: "689 + 40 = 729, subtract 2 = 727.", source: "2026 Official" },
  { id: "p1-24-2", number: 2, marks: 1, domain: "operations", prompt: "72 ÷ 3 =", inputType: "number", acceptedAnswers: ["24"], explanation: "60 ÷ 3 = 20 and 12 ÷ 3 = 4. Total = 24.", source: "2026 Official" },
  { id: "p1-24-3", number: 3, marks: 1, domain: "operations", prompt: "23 × 6 =", inputType: "number", acceptedAnswers: ["138"], explanation: "(20 × 6) + (3 × 6) = 120 + 18 = 138.", source: "2026 Official" },
  { id: "p1-24-4", number: 4, marks: 1, domain: "operations", prompt: "4,532 − 19 =", inputType: "number", acceptedAnswers: ["4513"], explanation: "Subtract 20 to get 4,512, then add 1 = 4,513.", source: "2026 Official" },
  { id: "p1-24-5", number: 5, marks: 1, domain: "operations", prompt: "3 × 391 =", inputType: "number", acceptedAnswers: ["1173"], explanation: "3 × 400 = 1,200, subtract 3 × 9 (27) = 1,173.", source: "2026 Official" },
  { id: "p1-24-6", number: 6, marks: 1, domain: "operations", prompt: "? = 9,171 − 530", inputType: "number", acceptedAnswers: ["8641"], explanation: "9,171 − 530 = 8,641.", source: "2026 Official" },
  { id: "p1-24-7", number: 7, marks: 1, domain: "operations", prompt: "6,600 ÷ 6 =", inputType: "number", acceptedAnswers: ["1100"], explanation: "66 ÷ 6 = 11, so 6,600 ÷ 6 = 1,100.", source: "2026 Official" },
  { id: "p1-24-8", number: 8, marks: 1, domain: "operations", prompt: "99 × 10 × 1 =", inputType: "number", acceptedAnswers: ["990"], explanation: "99 × 10 = 990.", source: "2026 Official" },
  { id: "p1-24-9", number: 9, marks: 1, domain: "decimals", prompt: "7.68 + 13.493 =", inputType: "number", acceptedAnswers: ["21.173"], explanation: "7.680 + 13.493 = 21.173.", source: "2026 Official" },
  { id: "p1-24-10", number: 10, marks: 1, domain: "operations", prompt: "9 × 752 =", inputType: "number", acceptedAnswers: ["6768"], explanation: "10 × 752 = 7,520, minus 752 = 6,768.", source: "2026 Official" },
  { id: "p1-24-11", number: 11, marks: 1, domain: "operations", prompt: "640 ÷ 8 =", inputType: "number", acceptedAnswers: ["80"], explanation: "64 ÷ 8 = 8, so 640 ÷ 8 = 80.", source: "2026 Official" },
  { id: "p1-24-12", number: 12, marks: 1, domain: "operations", prompt: "? = 357 − 89", inputType: "number", acceptedAnswers: ["268"], explanation: "357 − 90 = 267, add 1 = 268.", source: "2026 Official" },
  { id: "p1-24-13", number: 13, marks: 1, domain: "operations", prompt: "561 ÷ 3 =", inputType: "number", acceptedAnswers: ["187"], explanation: "300 ÷ 3 = 100, 240 ÷ 3 = 80, 21 ÷ 3 = 7. Total = 187.", source: "2026 Official" },
  { id: "p1-24-14", number: 14, marks: 1, domain: "fractions", prompt: "4/6 × 1/8 =", inputType: "fraction", acceptedAnswers: ["1/12", "4/48"], explanation: "Multiply tops (4 × 1 = 4) and bottoms (6 × 8 = 48): 4/48 = 1/12.", source: "2026 Official" },
  { id: "p1-24-15", number: 15, marks: 1, domain: "operations", prompt: "? = 630 ÷ 7", inputType: "number", acceptedAnswers: ["90"], explanation: "63 ÷ 7 = 9, so 630 ÷ 7 = 90.", source: "2026 Official" },
  { id: "p1-24-16", number: 16, marks: 1, domain: "place_value", prompt: "6,020,070 = 6,000,000 + ? + 70", inputType: "number", acceptedAnswers: ["20000"], explanation: "The digit 2 is in the ten-thousands place: 20,000.", source: "2026 Official" },
  { id: "p1-24-17", number: 17, marks: 1, domain: "place_value", prompt: "2,671 × 1,000 =", inputType: "number", acceptedAnswers: ["2671000"], explanation: "Shift digits 3 places left: 2,671,000.", source: "2026 Official" },
  { id: "p1-24-18", number: 18, marks: 1, domain: "fractions", prompt: "5/12 + 1/3 =", inputType: "fraction", acceptedAnswers: ["3/4", "9/12", "0.75"], explanation: "1/3 = 4/12. So 5/12 + 4/12 = 9/12 = 3/4.", source: "2026 Official" },
  { id: "p1-24-19", number: 19, marks: 1, domain: "fractions", prompt: "2/3 + 4/5 =", inputType: "fraction", acceptedAnswers: ["1 7/15", "22/15"], explanation: "Use fifteenths: 10/15 + 12/15 = 22/15 = 1 7/15.", source: "2026 Official" },
  { id: "p1-24-20", number: 20, marks: 2, domain: "operations", prompt: "6,312 × 14 =", inputType: "number", acceptedAnswers: ["88368"], explanation: "6,312 × 4 = 25,248 and 6,312 × 10 = 63,120. Add: 88,368.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-24-21", number: 21, marks: 1, domain: "bodmas_powers", prompt: "2 + 3³ =", inputType: "number", acceptedAnswers: ["29"], explanation: "3³ = 27. Then 2 + 27 = 29.", source: "2026 Official" },
  { id: "p1-24-22", number: 22, marks: 1, domain: "place_value", prompt: "15.5 ÷ 100 =", inputType: "number", acceptedAnswers: ["0.155"], explanation: "Shift digits 2 places right: 0.155.", source: "2026 Official" },
  { id: "p1-24-23", number: 23, marks: 1, domain: "bodmas_powers", prompt: "90 − 56 ÷ 8 =", inputType: "number", acceptedAnswers: ["83"], explanation: "Divide first (BODMAS): 56 ÷ 8 = 7. Then 90 − 7 = 83.", source: "2026 Official" },
  { id: "p1-24-24", number: 24, marks: 1, domain: "decimals", prompt: "63 − 5.8 =", inputType: "number", acceptedAnswers: ["57.2"], explanation: "63.0 − 5.8 = 57.2.", source: "2026 Official" },
  { id: "p1-24-25", number: 25, marks: 2, domain: "operations", prompt: "418 × 47 =", inputType: "number", acceptedAnswers: ["19646"], explanation: "418 × 7 = 2,926 and 418 × 40 = 16,720. Add: 19,646.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-24-26", number: 26, marks: 1, domain: "fractions", prompt: "6/7 − 11/21 =", inputType: "fraction", acceptedAnswers: ["1/3", "7/21"], explanation: "6/7 = 18/21. Then 18/21 − 11/21 = 7/21 = 1/3.", source: "2026 Official" },
  { id: "p1-24-27", number: 27, marks: 1, domain: "fractions", prompt: "7/10 ÷ 2 =", inputType: "fraction", acceptedAnswers: ["7/20", "0.35"], explanation: "Multiply denominator by 2: 7/(10 × 2) = 7/20.", source: "2026 Official" },
  { id: "p1-24-28", number: 28, marks: 1, domain: "fractions", prompt: "2 3/8 − 5/8 =", inputType: "fraction", acceptedAnswers: ["1 3/4", "7/4", "1.75"], explanation: "2 3/8 − 5/8 = 1 11/8 − 5/8 = 1 6/8 = 1 3/4.", source: "2026 Official" },
  { id: "p1-24-29", number: 29, marks: 1, domain: "decimals", prompt: "0.7 × 26 =", inputType: "number", acceptedAnswers: ["18.2"], explanation: "7 × 26 = 182, place 1 decimal place: 18.2.", source: "2026 Official" },
  { id: "p1-24-30", number: 30, marks: 2, domain: "operations", prompt: "986 ÷ 34 =", inputType: "number", acceptedAnswers: ["29"], explanation: "20 × 34 = 680 (leaves 306). 9 × 34 = 306. Total = 29.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-24-31", number: 31, marks: 1, domain: "percentages", prompt: "99% of 600 =", inputType: "number", acceptedAnswers: ["594"], explanation: "1% of 600 = 6. Subtract: 600 − 6 = 594.", source: "2026 Official" },
  { id: "p1-24-32", number: 32, marks: 1, domain: "fractions", prompt: "1/2 ÷ 3 =", inputType: "fraction", acceptedAnswers: ["1/6"], explanation: "Multiply denominator by 3: 1/(2 × 3) = 1/6.", source: "2026 Official" },
  { id: "p1-24-33", number: 33, marks: 1, domain: "percentages", prompt: "43% of 900 =", inputType: "number", acceptedAnswers: ["387"], explanation: "1% = 9, so 43% = 43 × 9 = 387.", source: "2026 Official" },
  { id: "p1-24-34", number: 34, marks: 1, domain: "fractions", prompt: "2 1/6 − 2/3 =", inputType: "fraction", acceptedAnswers: ["1 1/2", "3/2", "1.5"], explanation: "2/3 = 4/6. 2 1/6 − 4/6 = 1 7/6 − 4/6 = 1 3/6 = 1 1/2.", source: "2026 Official" },
  { id: "p1-24-35", number: 35, marks: 1, domain: "fractions", prompt: "1 1/4 × 39 =", inputType: "fraction", acceptedAnswers: ["48 3/4", "195/4", "48.75"], explanation: "1 × 39 = 39 and 1/4 × 39 = 9 3/4. Total = 48 3/4.", source: "2026 Official" },
  { id: "p1-24-36", number: 36, marks: 2, domain: "operations", prompt: "4,234 ÷ 73 =", inputType: "number", acceptedAnswers: ["58"], explanation: "50 × 73 = 3,650 (leaves 584). 8 × 73 = 584. Total = 58.", source: "2026 Official", showMethodBadge: true },
];
