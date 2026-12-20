import type { Y6Question } from "./types";

/**
 * Official 2026 Key Stage 2 Mathematics Paper 1: Arithmetic
 * Source: GOV.UK / Standards and Testing Agency (STA/26/9017/e),
 * re-used under the Open Government Licence v3.0.
 * All 36 questions = 40 marks (Q20, Q25, Q27, Q31 are 2-mark formal method items).
 */
export const PAPER1_2026: Y6Question[] = [
  { id: "p1-26-1", number: 1, marks: 1, domain: "operations", prompt: "87 + 327 =", inputType: "number", acceptedAnswers: ["414"], explanation: "327 + 80 = 407, then 407 + 7 = 414.", source: "2026 Official" },
  { id: "p1-26-2", number: 2, marks: 1, domain: "operations", prompt: "5,555 + 555 + 55 =", inputType: "number", acceptedAnswers: ["6165"], explanation: "5,555 + 555 = 6,110. Then 6,110 + 55 = 6,165.", source: "2026 Official" },
  { id: "p1-26-3", number: 3, marks: 1, domain: "operations", prompt: "67 ÷ 1 =", inputType: "number", acceptedAnswers: ["67"], explanation: "Dividing any number by 1 leaves it unchanged: 67.", source: "2026 Official" },
  { id: "p1-26-4", number: 4, marks: 1, domain: "operations", prompt: "3 × 23 =", inputType: "number", acceptedAnswers: ["69"], explanation: "(3 × 20) + (3 × 3) = 60 + 9 = 69.", source: "2026 Official" },
  { id: "p1-26-5", number: 5, marks: 1, domain: "operations", prompt: "5,200 − 1,600 =", inputType: "number", acceptedAnswers: ["3600"], explanation: "52 − 16 = 36, so 5,200 − 1,600 = 3,600.", source: "2026 Official" },
  { id: "p1-26-6", number: 6, marks: 1, domain: "operations", prompt: "99 ÷ 9 =", inputType: "number", acceptedAnswers: ["11"], explanation: "9 × 11 = 99, so 99 ÷ 9 = 11.", source: "2026 Official" },
  { id: "p1-26-7", number: 7, marks: 1, domain: "operations", prompt: "? = 4,381 − 2,289", inputType: "number", acceptedAnswers: ["2092"], explanation: "Subtract 2,300 to get 2,081, then add back 11: 2,092.", source: "2026 Official" },
  { id: "p1-26-8", number: 8, marks: 1, domain: "operations", prompt: "350 ÷ 5 =", inputType: "number", acceptedAnswers: ["70"], explanation: "35 ÷ 5 = 7, so 350 ÷ 5 = 70.", source: "2026 Official" },
  { id: "p1-26-9", number: 9, marks: 1, domain: "place_value", prompt: "2,004 − 10 =", inputType: "number", acceptedAnswers: ["1994"], explanation: "Count back 10 from 2,004: 2,004 − 4 = 2,000, then − 6 = 1,994.", source: "2026 Official" },
  { id: "p1-26-10", number: 10, marks: 1, domain: "place_value", prompt: "4,030,206 = 4,000,000 + ? + 200 + 6", inputType: "number", acceptedAnswers: ["30000"], explanation: "The digit 3 is in the ten-thousands place: 30,000.", source: "2026 Official" },
  { id: "p1-26-11", number: 11, marks: 1, domain: "fractions", prompt: "4/5 + 3/5 + 2/5 =", inputType: "fraction", acceptedAnswers: ["1 4/5", "9/5", "1.8"], explanation: "Add the numerators: 4 + 3 + 2 = 9, giving 9/5 = 1 4/5.", source: "2026 Official" },
  { id: "p1-26-12", number: 12, marks: 1, domain: "operations", prompt: "9,600 ÷ 6 =", inputType: "number", acceptedAnswers: ["1600"], explanation: "96 ÷ 6 = 16, so 9,600 ÷ 6 = 1,600.", source: "2026 Official" },
  { id: "p1-26-13", number: 13, marks: 1, domain: "decimals", prompt: "48.5 + 7.392 =", inputType: "number", acceptedAnswers: ["55.892"], explanation: "Line up the decimal points: 48.500 + 7.392 = 55.892.", source: "2026 Official" },
  { id: "p1-26-14", number: 14, marks: 1, domain: "operations", prompt: "72 ÷ 4 =", inputType: "number", acceptedAnswers: ["18"], explanation: "Halve twice: 72 ÷ 2 = 36, then 36 ÷ 2 = 18.", source: "2026 Official" },
  { id: "p1-26-15", number: 15, marks: 1, domain: "operations", prompt: "68 × 9 =", inputType: "number", acceptedAnswers: ["612"], explanation: "68 × 10 = 680, minus 68 = 612.", source: "2026 Official" },
  { id: "p1-26-16", number: 16, marks: 1, domain: "fractions", prompt: "4/5 × 1/9 =", inputType: "fraction", acceptedAnswers: ["4/45", "8/90"], explanation: "Multiply numerators (4 × 1 = 4) and denominators (5 × 9 = 45): 4/45.", source: "2026 Official" },
  { id: "p1-26-17", number: 17, marks: 1, domain: "fractions", prompt: "1/2 of 250 =", inputType: "number", acceptedAnswers: ["125"], explanation: "250 ÷ 2 = 125.", source: "2026 Official" },
  { id: "p1-26-18", number: 18, marks: 1, domain: "operations", prompt: "? ÷ 8 = 12", inputType: "number", acceptedAnswers: ["96"], explanation: "Use the inverse operation: 12 × 8 = 96.", source: "2026 Official" },
  { id: "p1-26-19", number: 19, marks: 1, domain: "fractions", prompt: "9/10 − 1/5 =", inputType: "fraction", acceptedAnswers: ["7/10", "14/20", "0.7"], explanation: "Convert 1/5 = 2/10. Then 9/10 − 2/10 = 7/10.", source: "2026 Official" },
  { id: "p1-26-20", number: 20, marks: 2, domain: "operations", prompt: "457 × 46 =", inputType: "number", acceptedAnswers: ["21022"], explanation: "457 × 6 = 2,742 and 457 × 40 = 18,280. Add them: 2,742 + 18,280 = 21,022.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-26-21", number: 21, marks: 1, domain: "place_value", prompt: "9,809 × 1,000 =", inputType: "number", acceptedAnswers: ["9809000"], explanation: "Shift digits 3 places left and add 3 zeros: 9,809,000.", source: "2026 Official" },
  { id: "p1-26-22", number: 22, marks: 1, domain: "decimals", prompt: "34.3 − 26.44 =", inputType: "number", acceptedAnswers: ["7.86"], explanation: "Write as 34.30 − 26.44 = 7.86.", source: "2026 Official" },
  { id: "p1-26-23", number: 23, marks: 1, domain: "place_value", prompt: "202.4 ÷ 100 =", inputType: "number", acceptedAnswers: ["2.024"], explanation: "Shift digits 2 places right: 2.024.", source: "2026 Official" },
  { id: "p1-26-24", number: 24, marks: 1, domain: "decimals", prompt: "4 × 3.78 =", inputType: "number", acceptedAnswers: ["15.12"], explanation: "4 × 378 = 1,512. Put back 2 decimal places: 15.12.", source: "2026 Official" },
  { id: "p1-26-25", number: 25, marks: 2, domain: "operations", prompt: "714 ÷ 51 =", inputType: "number", acceptedAnswers: ["14"], explanation: "10 × 51 = 510 (leaves 204). 4 × 51 = 204 (leaves 0). Total = 14.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-26-26", number: 26, marks: 1, domain: "fractions", prompt: "3/4 ÷ 3 =", inputType: "fraction", acceptedAnswers: ["1/4", "3/12", "0.25"], explanation: "3/4 × 1/3 = 3/12 = 1/4.", source: "2026 Official" },
  { id: "p1-26-27", number: 27, marks: 2, domain: "operations", prompt: "6,715 × 54 =", inputType: "number", acceptedAnswers: ["362610"], explanation: "6,715 × 4 = 26,860 and 6,715 × 50 = 335,750. Add: 362,610.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-26-28", number: 28, marks: 1, domain: "percentages", prompt: "30% of 2,320 =", inputType: "number", acceptedAnswers: ["696"], explanation: "10% = 232. So 30% = 232 × 3 = 696.", source: "2026 Official" },
  { id: "p1-26-29", number: 29, marks: 1, domain: "bodmas_powers", prompt: "80 − 4³ =", inputType: "number", acceptedAnswers: ["16"], explanation: "Calculate the cube first: 4³ = 4 × 4 × 4 = 64. Then 80 − 64 = 16.", source: "2026 Official" },
  { id: "p1-26-30", number: 30, marks: 1, domain: "percentages", prompt: "97% of 400 =", inputType: "number", acceptedAnswers: ["388"], explanation: "1% = 4, so 3% = 12. 400 − 12 = 388.", source: "2026 Official" },
  { id: "p1-26-31", number: 31, marks: 2, domain: "operations", prompt: "2,176 ÷ 16 =", inputType: "number", acceptedAnswers: ["136"], explanation: "100 × 16 = 1,600 (leaves 576). 30 × 16 = 480 (leaves 96). 6 × 16 = 96. Total = 136.", source: "2026 Official", showMethodBadge: true },
  { id: "p1-26-32", number: 32, marks: 1, domain: "fractions", prompt: "1 3/4 + 1 5/8 =", inputType: "fraction", acceptedAnswers: ["3 3/8", "27/8", "3.375"], explanation: "1 + 1 = 2. 3/4 = 6/8. 6/8 + 5/8 = 11/8 = 1 3/8. Total = 3 3/8.", source: "2026 Official" },
  { id: "p1-26-33", number: 33, marks: 1, domain: "decimals", prompt: "0.09 × 24 =", inputType: "number", acceptedAnswers: ["2.16"], explanation: "9 × 24 = 216. Place 2 decimal places: 2.16.", source: "2026 Official" },
  { id: "p1-26-34", number: 34, marks: 1, domain: "percentages", prompt: "65% of 680 =", inputType: "number", acceptedAnswers: ["442"], explanation: "50% = 340, 10% = 68, 5% = 34. Add them: 340 + 68 + 34 = 442.", source: "2026 Official" },
  { id: "p1-26-35", number: 35, marks: 1, domain: "fractions", prompt: "3 1/4 − 2 4/5 =", inputType: "fraction", acceptedAnswers: ["9/20", "18/40", "0.45"], explanation: "Use twentieths: 3 5/20 − 2 16/20 = 2 25/20 − 2 16/20 = 9/20.", source: "2026 Official" },
  { id: "p1-26-36", number: 36, marks: 1, domain: "fractions", prompt: "2 1/2 × 70 =", inputType: "number", acceptedAnswers: ["175"], explanation: "2 × 70 = 140 and 1/2 × 70 = 35. Total = 140 + 35 = 175.", source: "2026 Official" },
];
