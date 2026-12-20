import type { Y6Question } from "./types";

/**
 * Official 2025 Key Stage 2 Mathematics Paper 1: Arithmetic
 * Source: GOV.UK / Standards and Testing Agency (STA/25/8917/e),
 * re-used under the Open Government Licence v3.0.
 * All 36 questions = 40 marks (Q14, Q28, Q30, Q34 are 2-mark formal method items).
 */
export const PAPER1_2025: Y6Question[] = [
  { id: "p1-25-1", number: 1, marks: 1, domain: "place_value", prompt: "7,549 = 7,000 + ? + 40 + 9", inputType: "number", acceptedAnswers: ["500"], explanation: "The digit 5 is in the hundreds place: 500.", source: "2026 Official" },
  { id: "p1-25-2", number: 2, marks: 1, domain: "operations", prompt: "456 − 385 =", inputType: "number", acceptedAnswers: ["71"], explanation: "456 − 385 = 71.", source: "2026 Official" },
  { id: "p1-25-3", number: 3, marks: 1, domain: "operations", prompt: "? × 233 = 0", inputType: "number", acceptedAnswers: ["0"], explanation: "Any number multiplied by 0 equals 0.", source: "2026 Official" },
  { id: "p1-25-4", number: 4, marks: 1, domain: "decimals", prompt: "47.65 + 51.783 =", inputType: "number", acceptedAnswers: ["99.433"], explanation: "47.650 + 51.783 = 99.433.", source: "2026 Official" },
  { id: "p1-25-5", number: 5, marks: 1, domain: "operations", prompt: "904 − 8 =", inputType: "number", acceptedAnswers: ["896"], explanation: "904 − 4 = 900, then 900 − 4 = 896.", source: "2026 Official" },
  { id: "p1-25-6", number: 6, marks: 1, domain: "operations", prompt: "84 ÷ 12 =", inputType: "number", acceptedAnswers: ["7"], explanation: "7 × 12 = 84.", source: "2026 Official" },
  { id: "p1-25-7", number: 7, marks: 1, domain: "operations", prompt: "6 × 832 =", inputType: "number", acceptedAnswers: ["4992"], explanation: "(6 × 800) + (6 × 30) + (6 × 2) = 4,800 + 180 + 12 = 4,992.", source: "2026 Official" },
  { id: "p1-25-8", number: 8, marks: 1, domain: "operations", prompt: "12 × 3 × 10 =", inputType: "number", acceptedAnswers: ["360"], explanation: "12 × 3 = 36, then 36 × 10 = 360.", source: "2026 Official" },
  { id: "p1-25-9", number: 9, marks: 1, domain: "operations", prompt: "326 + ? = 380", inputType: "number", acceptedAnswers: ["54"], explanation: "380 − 326 = 54.", source: "2026 Official" },
  { id: "p1-25-10", number: 10, marks: 1, domain: "operations", prompt: "72 ÷ ? = 9", inputType: "number", acceptedAnswers: ["8"], explanation: "72 ÷ 9 = 8.", source: "2026 Official" },
  { id: "p1-25-11", number: 11, marks: 1, domain: "fractions", prompt: "2/5 × 5/6 =", inputType: "fraction", acceptedAnswers: ["1/3", "10/30"], explanation: "Multiply tops (2 × 5 = 10) and bottoms (5 × 6 = 30): 10/30 = 1/3.", source: "2026 Official" },
  { id: "p1-25-12", number: 12, marks: 1, domain: "operations", prompt: "540 ÷ 6 =", inputType: "number", acceptedAnswers: ["90"], explanation: "54 ÷ 6 = 9, so 540 ÷ 6 = 90.", source: "2026 Official" },
  { id: "p1-25-13", number: 13, marks: 1, domain: "operations", prompt: "807 × 8 =", inputType: "number", acceptedAnswers: ["6456"], explanation: "(800 × 8) + (7 × 8) = 6,400 + 56 = 6,456.", source: "2026 Official" },
  { id: "p1-25-14", number: 14, marks: 2, domain: "operations", prompt: "614 × 32 =", inputType: "number", acceptedAnswers: ["19648"], explanation: "614 × 2 = 1,228 and 614 × 30 = 18,420. Add: 19,648.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-25-15", number: 15, marks: 1, domain: "operations", prompt: "2,000 ÷ 4 =", inputType: "number", acceptedAnswers: ["500"], explanation: "20 ÷ 4 = 5, so 2,000 ÷ 4 = 500.", source: "2026 Official" },
  { id: "p1-25-16", number: 16, marks: 1, domain: "decimals", prompt: "3 × 8.9 =", inputType: "number", acceptedAnswers: ["26.7"], explanation: "3 × 89 = 267, place 1 decimal place: 26.7.", source: "2026 Official" },
  { id: "p1-25-17", number: 17, marks: 1, domain: "place_value", prompt: "326.8 ÷ 10 =", inputType: "number", acceptedAnswers: ["32.68"], explanation: "Shift digits 1 place right: 32.68.", source: "2026 Official" },
  { id: "p1-25-18", number: 18, marks: 1, domain: "fractions", prompt: "1/3 − 1/9 =", inputType: "fraction", acceptedAnswers: ["2/9", "4/18"], explanation: "Convert 1/3 = 3/9. Then 3/9 − 1/9 = 2/9.", source: "2026 Official" },
  { id: "p1-25-19", number: 19, marks: 1, domain: "operations", prompt: "896 ÷ 7 =", inputType: "number", acceptedAnswers: ["128"], explanation: "700 ÷ 7 = 100, 140 ÷ 7 = 20, 56 ÷ 7 = 8. Total = 128.", source: "2026 Official" },
  { id: "p1-25-20", number: 20, marks: 1, domain: "operations", prompt: "1,004,235 − 52,346 =", inputType: "number", acceptedAnswers: ["951889"], explanation: "1,004,235 − 52,346 = 951,889.", source: "2026 Official" },
  { id: "p1-25-21", number: 21, marks: 1, domain: "operations", prompt: "4,104 ÷ 9 =", inputType: "number", acceptedAnswers: ["456"], explanation: "3,600 ÷ 9 = 400, 450 ÷ 9 = 50, 54 ÷ 9 = 6. Total = 456.", source: "2026 Official" },
  { id: "p1-25-22", number: 22, marks: 1, domain: "fractions", prompt: "1/6 + 2/3 + 3/12 =", inputType: "fraction", acceptedAnswers: ["1 1/12", "13/12"], explanation: "Use twelfths: 2/12 + 8/12 + 3/12 = 13/12 = 1 1/12.", source: "2026 Official" },
  { id: "p1-25-23", number: 23, marks: 1, domain: "decimals", prompt: "17 − 3.6 =", inputType: "number", acceptedAnswers: ["13.4"], explanation: "17.0 − 3.6 = 13.4.", source: "2026 Official" },
  { id: "p1-25-24", number: 24, marks: 1, domain: "fractions", prompt: "2 3/5 + 1 3/5 =", inputType: "fraction", acceptedAnswers: ["4 1/5", "21/5", "4.2"], explanation: "2 + 1 = 3, 3/5 + 3/5 = 6/5 = 1 1/5. Total = 4 1/5.", source: "2026 Official" },
  { id: "p1-25-25", number: 25, marks: 1, domain: "percentages", prompt: "5% of 860 =", inputType: "number", acceptedAnswers: ["43"], explanation: "10% = 86, so 5% = 86 ÷ 2 = 43.", source: "2026 Official" },
  { id: "p1-25-26", number: 26, marks: 1, domain: "fractions", prompt: "5/8 ÷ 3 =", inputType: "fraction", acceptedAnswers: ["5/24", "10/48"], explanation: "Multiply denominator by 3: 5/(8 × 3) = 5/24.", source: "2026 Official" },
  { id: "p1-25-27", number: 27, marks: 1, domain: "percentages", prompt: "19% of 2,300 =", inputType: "number", acceptedAnswers: ["437"], explanation: "20% = 460, 1% = 23. Subtract: 460 − 23 = 437.", source: "2026 Official" },
  { id: "p1-25-28", number: 28, marks: 2, domain: "operations", prompt: "884 ÷ 17 =", inputType: "number", acceptedAnswers: ["52"], explanation: "50 × 17 = 850 (leaves 34). 2 × 17 = 34. Total = 52.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-25-29", number: 29, marks: 1, domain: "fractions", prompt: "2 1/6 + 2/5 =", inputType: "fraction", acceptedAnswers: ["2 17/30", "77/30"], explanation: "Use thirtieths: 2 5/30 + 12/30 = 2 17/30.", source: "2026 Official" },
  { id: "p1-25-30", number: 30, marks: 2, domain: "operations", prompt: "6,419 × 74 =", inputType: "number", acceptedAnswers: ["475006"], explanation: "6,419 × 4 = 25,676 and 6,419 × 70 = 449,330. Add: 475,006.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-25-31", number: 31, marks: 1, domain: "bodmas_powers", prompt: "(5² + 3) − 12 ÷ 4 =", inputType: "number", acceptedAnswers: ["25"], explanation: "Brackets first: 25 + 3 = 28. Divide: 12 ÷ 4 = 3. Then 28 − 3 = 25.", source: "2026 Official" },
  { id: "p1-25-32", number: 32, marks: 1, domain: "percentages", prompt: "65% of 540 =", inputType: "number", acceptedAnswers: ["351"], explanation: "50% = 270, 10% = 54, 5% = 27. Add: 270 + 54 + 27 = 351.", source: "2026 Official" },
  { id: "p1-25-33", number: 33, marks: 1, domain: "fractions", prompt: "3 1/3 × 12 =", inputType: "number", acceptedAnswers: ["40"], explanation: "3 × 12 = 36 and 1/3 × 12 = 4. Total = 40.", source: "2026 Official" },
  { id: "p1-25-34", number: 34, marks: 2, domain: "operations", prompt: "8,190 ÷ 45 =", inputType: "number", acceptedAnswers: ["182"], explanation: "100 × 45 = 4,500 (leaves 3,690). 80 × 45 = 3,600 (leaves 90). 2 × 45 = 90. Total = 182.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-25-35", number: 35, marks: 1, domain: "fractions", prompt: "3/8 × 240 =", inputType: "number", acceptedAnswers: ["90"], explanation: "240 ÷ 8 = 30, then 30 × 3 = 90.", source: "2026 Official" },
  { id: "p1-25-36", number: 36, marks: 1, domain: "fractions", prompt: "4 3/7 − 1 1/6 =", inputType: "fraction", acceptedAnswers: ["3 11/42", "137/42"], explanation: "4 − 1 = 3. Use forty-seconds: 18/42 − 7/42 = 11/42. Total = 3 11/42.", source: "2026 Official" },
];
