import type { ElevenPlusQuestion } from "./types";

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function shuffleWithIndex<T>(items: T[], correctIdx: number, rng: () => number): { items: T[]; answerIndex: number } {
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

const CODE_WORDS = ["CAT", "DOG", "SUN", "MAP", "STAR", "BIRD", "TREE", "BOOK", "FISH", "LAMP", "RAIN", "JUMP"];

const SYNONYMS: Array<[string, string, string[]]> = [
  ["BRAVE", "courageous", ["timid", "sleepy", "narrow"]],
  ["ANCIENT", "old", ["modern", "rapid", "tiny"]],
  ["ENORMOUS", "huge", ["minute", "fragile", "silent"]],
  ["RAPID", "swift", ["sluggish", "bitter", "hollow"]],
  ["GLAD", "joyful", ["furious", "gloomy", "calm"]],
  ["PERIL", "danger", ["safety", "comfort", "feast"]],
  ["ASSIST", "help", ["ignore", "prevent", "scatter"]],
  ["VANISH", "disappear", ["arrive", "expand", "glisten"]],
];

const ANTONYMS: Array<[string, string, string[]]> = [
  ["EXPAND", "shrink", ["grow", "stretch", "widen"]],
  ["FREQUENT", "rare", ["often", "regular", "steady"]],
  ["SCARCE", "plentiful", ["empty", "missing", "tiny"]],
  ["VICTORY", "defeat", ["triumph", "prize", "effort"]],
  ["SHALLOW", "deep", ["wide", "clear", "flat"]],
  ["TIMID", "bold", ["shy", "nervous", "quiet"]],
];

const REAL_HIDDEN_WORDS: Array<{ sentence: string; answer: string; distractors: string[] }> = [
  { sentence: "The dog ran to the far**m end** of the lane.", answer: "MEND", distractors: ["FARM", "LANE", "SEND"] },
  { sentence: "Her small do**g ate** the biscuit quickly.", answer: "GATE", distractors: ["LATE", "DOGS", "RATE"] },
  { sentence: "The big ow**l** sat **in k**een silence.", answer: "LINK", distractors: ["PINK", "SINK", "LOOK"] },
  { sentence: "A soft bat flew **in ch**illy air.", answer: "INCH", distractors: ["ITCH", "ARCH", "EACH"] },
  { sentence: "That man wore a **car d**ark blue.", answer: "CARD", distractors: ["HARD", "CART", "CARE"] },
  { sentence: "They hid the**m in e**very bag.", answer: "MINE", distractors: ["FINE", "LINE", "NINE"] },
];

const ANALOGIES: Array<{ clue: string; answer: string; distractors: string[]; exp: string }> = [
  { clue: "Kitten is to CAT as puppy is to ___", answer: "DOG", distractors: ["WOLF", "HORSE", "CUB"], exp: "A puppy is a young dog, just as a kitten is a young cat." },
  { clue: "Finger is to HAND as toe is to ___", answer: "FOOT", distractors: ["KNEE", "SHOE", "LEG"], exp: "Toes are part of a foot, just as fingers are part of a hand." },
  { clue: "Hot is to COLD as day is to ___", answer: "NIGHT", distractors: ["SUN", "LIGHT", "NOON"], exp: "Night is the opposite of day, like cold is to hot." },
  { clue: "Author is to BOOK as artist is to ___", answer: "PAINTING", distractors: ["GALLERY", "BRUSH", "FRAME"], exp: "An artist creates a painting, just as an author creates a book." },
];

export function generateVrCodeQuestion(id: string, rng: () => number): ElevenPlusQuestion {
  const shift = randInt(rng, 1, 3);
  const word = pick(rng, CODE_WORDS);
  const sample = pick(rng, CODE_WORDS.filter((w) => w !== word));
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

export function generateVrWordsQuestion(id: string, rng: () => number): ElevenPlusQuestion {
  const kind = pick(rng, ["syn", "ant", "hidden", "analogy"] as const);

  if (kind === "syn") {
    const [word, ans, dist] = pick(rng, SYNONYMS);
    const sh = shuffleWithIndex([ans, ...dist], 0, rng);
    return {
      id,
      topic: "vr_words",
      prompt: `Choose the word CLOSEST in meaning (synonym) to ${word}.`,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `'${ans}' means nearly the same as ${word}.`,
    };
  }

  if (kind === "ant") {
    const [word, ans, dist] = pick(rng, ANTONYMS);
    const sh = shuffleWithIndex([ans, ...dist], 0, rng);
    return {
      id,
      topic: "vr_words",
      prompt: `Choose the word OPPOSITE in meaning (antonym) to ${word}.`,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `'${ans}' is the opposite of ${word}.`,
    };
  }

  if (kind === "hidden") {
    const item = pick(rng, REAL_HIDDEN_WORDS);
    const clean = item.sentence.replace(/\*\*/g, "");
    const sh = shuffleWithIndex([item.answer, ...item.distractors], 0, rng);
    return {
      id,
      topic: "vr_words",
      prompt: "Find the hidden 4-letter word split across two words next to each other.",
      clue: clean,
      choices: sh.items,
      answerIndex: sh.answerIndex,
      explanation: `Joining the end of one word to the start of the next spells ${item.answer}.`,
    };
  }

  const item = pick(rng, ANALOGIES);
  const sh = shuffleWithIndex([item.answer, ...item.distractors], 0, rng);
  return {
    id,
    topic: "vr_words",
    prompt: item.clue,
    choices: sh.items,
    answerIndex: sh.answerIndex,
    explanation: item.exp,
  };
}
