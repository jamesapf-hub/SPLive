import { pickSmartQuestions } from "../../shared/questionHistory";
import { YEAR_1_CEW, YEAR_2_CEW } from "./cewData";
import { SPAG_BANK_LOWER } from "./spagBankLower";
import { SPAG_BANK_UPPER } from "./spagBankUpper";
import { SPAG_BANK_Y2_EXTRA } from "./spagBankYear2Extra";
import { SPAG_BANK_Y3_EXTRA } from "./spagBankYear3Extra";
import { SPAG_BANK_Y4_EXTRA } from "./spagBankYear4Extra";
import { SPAG_BANK_Y5_EXTRA } from "./spagBankYear5Extra";
import type { SpagQuestion, SpagTopic, SpagYear } from "./types";

function cryptoRng(): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 0x100000000;
}

function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const ALL_SPAG_QUESTIONS: SpagQuestion[] = [
  ...SPAG_BANK_LOWER,
  ...SPAG_BANK_UPPER,
  ...SPAG_BANK_Y2_EXTRA,
  ...SPAG_BANK_Y3_EXTRA,
  ...SPAG_BANK_Y4_EXTRA,
  ...SPAG_BANK_Y5_EXTRA,
];

export function generateYearSpag(
  year: SpagYear,
  topic: SpagTopic = "mixed",
  count = 10,
  rng: () => number = cryptoRng,
  historyBucket: string | null = null
): SpagQuestion[] {
  const exactYear = ALL_SPAG_QUESTIONS.filter((q) => q.year === year);
  const filtered =
    topic === "mixed" ? exactYear : exactYear.filter((q) => q.topic === topic);
  const basePool = filtered.length > 0 ? filtered : exactYear;
  const picked = pickSmartQuestions(basePool, count, (q) => q.id, historyBucket, rng);

  const out: SpagQuestion[] = picked.map((q) => ({ ...q, choices: shuffle(q.choices, rng) }));
  if (out.length < count) {
    const usedIds = new Set(out.map((o) => o.id));
    const fallback = pickSmartQuestions(
      exactYear.filter((q) => !usedIds.has(q.id)),
      count - out.length,
      (q) => q.id,
      historyBucket,
      rng
    );
    for (const q of fallback) {
      out.push({ ...q, choices: shuffle(q.choices, rng) });
    }
  }
  return out;
}

function makeMisspelling(word: string): string[] {
  const variants = new Set<string>();
  if (word.includes("ea")) variants.add(word.replace("ea", "ee"));
  if (word.includes("ee")) variants.add(word.replace("ee", "ea"));
  if (word.includes("ou")) variants.add(word.replace("ou", "ow"));
  if (word.includes("ai")) variants.add(word.replace("ai", "ay"));
  if (word.includes("er")) variants.add(word.replace("er", "ur"));
  if (word.endsWith("e") && word.length > 2) variants.add(word.slice(0, -1));
  if (word.length > 2) variants.add(word.slice(0, 1) + word.slice(2) + word.slice(1, 2));
  variants.add(word + (word.endsWith("s") ? "e" : "s"));
  variants.add(word.replace(/[aeiou]/, (m) => (m === "a" ? "e" : m === "e" ? "a" : m === "i" ? "y" : "u")));
  variants.delete(word);
  return Array.from(variants).filter((v) => v.length >= 2 && v !== word);
}

export function generateCewDrill(
  year: 1 | 2,
  count = 10,
  rng: () => number = cryptoRng
): SpagQuestion[] {
  const source = year === 1 ? YEAR_1_CEW : YEAR_2_CEW;
  const chosen = shuffle(source, rng).slice(0, Math.min(count, source.length));

  return chosen.map((item, idx) => {
    const fakes = shuffle(makeMisspelling(item.word), rng).slice(0, 3);
    while (fakes.length < 3) {
      const filler = source[Math.floor(rng() * source.length)].word;
      if (filler !== item.word && !fakes.includes(filler)) fakes.push(filler);
    }
    const blanked = item.sentence.replace(
      new RegExp(`\\b${item.word}\\b`, "i"),
      "_____"
    );
    return {
      id: `cew-y${year}-${idx}-${item.word}`,
      year,
      topic: "cew_affixes",
      prompt: `Choose the correct spelling of this Year ${year} common exception word.`,
      sentence: blanked,
      choices: shuffle([item.word, ...fakes], rng),
      answer: item.word,
      explanation: `The correct spelling is "${item.word}": ${item.sentence}`,
      audioText: `${item.word}. ${item.sentence}`,
    };
  });
}
