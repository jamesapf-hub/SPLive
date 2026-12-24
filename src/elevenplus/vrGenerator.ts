import { pickSmartQuestions } from "../shared/questionHistory";
import type { ElevenPlusQuestion } from "./types";
import {
  VR_ANALOGIES,
  VR_ANTONYMS,
  VR_CODE_WORDS,
  VR_HIDDEN_WORDS,
  VR_SYNONYMS,
} from "./vrBank";

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithIndex<T>(
  items: T[],
  correctIdx: number,
  rng: () => number
): { items: T[]; answerIndex: number } {
  const tagged = items.map((item, idx) => ({ item, isCorrect: idx === correctIdx }));
  for (let i = tagged.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
  }
  return {
    items: tagged.map((t) => t.item),
    answerIndex: tagged.findIndex((t) => t.isCorrect),
  };
}

function shiftWord(word: string, shift: number): string {
  return word
    .toUpperCase()
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0) - 65;
      if (code < 0 || code > 25) return ch;
      return String.fromCharCode(((code + shift + 26) % 26) + 65);
    })
    .join("");
}

export function generateVrCodeQuestion(
  id: string,
  rng: () => number,
  usedWords?: Set<string>
): ElevenPlusQuestion {
  const shift = randInt(rng, 1, 3);
  const available = usedWords
    ? VR_CODE_WORDS.filter((w) => !usedWords.has(w))
    : VR_CODE_WORDS;
  const word = pick(rng, available.length > 0 ? available : VR_CODE_WORDS);
  usedWords?.add(word);
  const sample = pick(
    rng,
    VR_CODE_WORDS.filter((w) => w !== word)
  );
  const encodedSample = shiftWord(sample, shift);
  const answer = shiftWord(word, shift);
  const distractors = [
    shiftWord(word, shift + 1),
    shiftWord(word, shift - 1),
    shiftWord(word, shift + 2),
  ].filter((d) => d !== answer);

  const sh = shuffleWithIndex([answer, ...distractors.slice(0, 3)], 0, rng);
  return {
    id,
    topic: "vr_codes",
    prompt: `In this code, ${sample} becomes ${encodedSample}. What does ${word} become?`,
    clue: `Count how many letters forward each letter shifts (A→${String.fromCharCode(65 + shift)}).`,
    choices: sh.items,
    answerIndex: sh.answerIndex,
    explanation: `Every letter shifts +${shift} forward in the alphabet: ${word} → ${answer}.`,
  };
}

interface VrWordEntry {
  id: string;
  kind: "syn" | "ant" | "hidden" | "analogy";
  index: number;
}

const ALL_VR_WORD_ENTRIES: VrWordEntry[] = [
  ...VR_SYNONYMS.map(([w], index) => ({ id: `vr-syn-${w}`, kind: "syn" as const, index })),
  ...VR_ANTONYMS.map(([w], index) => ({ id: `vr-ant-${w}`, kind: "ant" as const, index })),
  ...VR_HIDDEN_WORDS.map((h, index) => ({ id: `vr-hid-${h.answer}`, kind: "hidden" as const, index })),
  ...VR_ANALOGIES.map((a, index) => ({ id: `vr-ana-${index}-${a.answer}`, kind: "analogy" as const, index })),
];

function buildVrWordQuestion(entry: VrWordEntry, rng: () => number): ElevenPlusQuestion {
  if (entry.kind === "syn") {
    const [word, ans, dist] = VR_SYNONYMS[entry.index];
    const sh = shuffleWithIndex([ans, ...dist], 0, rng);
    return {
      id: entry.id,
      topic: "vr_words",
      prompt: `Choose the word CLOSEST in meaning (synonym) to ${word}.`,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `'${ans}' means nearly the same as ${word}.`,
    };
  }

  if (entry.kind === "ant") {
    const [word, ans, dist] = VR_ANTONYMS[entry.index];
    const sh = shuffleWithIndex([ans, ...dist], 0, rng);
    return {
      id: entry.id,
      topic: "vr_words",
      prompt: `Choose the word OPPOSITE in meaning (antonym) to ${word}.`,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `'${ans}' is the opposite of ${word}.`,
    };
  }

  if (entry.kind === "hidden") {
    const item = VR_HIDDEN_WORDS[entry.index];
    const clean = item.sentence.replace(/\*\*/g, "");
    const sh = shuffleWithIndex([item.answer, ...item.distractors], 0, rng);
    return {
      id: entry.id,
      topic: "vr_words",
      prompt: "Find the hidden 4-letter word split across two words next to each other.",
      clue: clean,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `Joining the end of one word to the start of the next spells ${item.answer}.`,
    };
  }

  const item = VR_ANALOGIES[entry.index];
  const sh = shuffleWithIndex([item.answer, ...item.distractors], 0, rng);
  return {
    id: entry.id,
    topic: "vr_words",
    prompt: item.clue,
    choices: sh.items,
    answerIndex: sh.answerIndex,
    explanation: item.exp,
  };
}

export function generateVrWordsBatch(
  count: number,
  rng: () => number,
  historyBucket: string | null = null
): ElevenPlusQuestion[] {
  const picked = pickSmartQuestions(
    ALL_VR_WORD_ENTRIES,
    count,
    (e) => e.id,
    historyBucket,
    rng
  );
  return picked.map((entry) => buildVrWordQuestion(entry, rng));
}

export function generateVrWordsQuestion(
  _id: string,
  rng: () => number,
  usedKeys?: Set<string>
): ElevenPlusQuestion {
  const pool = usedKeys
    ? ALL_VR_WORD_ENTRIES.filter((e) => !usedKeys.has(e.id))
    : ALL_VR_WORD_ENTRIES;
  const entry = pick(rng, pool.length > 0 ? pool : ALL_VR_WORD_ENTRIES);
  usedKeys?.add(entry.id);
  return buildVrWordQuestion(entry, rng);
}
