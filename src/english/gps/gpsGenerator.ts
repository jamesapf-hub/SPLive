import { pickSmartQuestions } from "../../shared/questionHistory";
import { GPS_PRACTICE_EXTRA } from "./gpsPracticeExtra";
import { PAPER1_GPS_SET_A } from "./paper1SetA";
import { GPS_PRACTICE_GROUPS, type GpsDomain, type GpsPracticeGroup, type GpsQuestion } from "./types";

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

/**
 * Fresh quick-fire KS2 GPS practice bank (100% auto-markable across all 7 domains G1–G7).
 * Distinct from the official 2026 paper so children can drill repeatedly without memorising it.
 */
const BASE_GPS_PRACTICE_BANK: GpsQuestion[] = [
  // G1: Word Classes
  {
    id: "pg-g1-1", number: 1, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 nouns in the sentence below.",
    tokens: ["The", "tiny", "robin", "sang", "sweetly", "on", "the", "branch."],
    correctIndices: [2, 7], selectCount: 2,
    wrongTokenHints: { 1: "'tiny' is an adjective describing the robin.", 4: "'sweetly' is an adverb telling us how it sang." },
    explanation: "Nouns are naming words: 'robin' and 'branch'.",
  },
  {
    id: "pg-g1-2", number: 2, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 verbs in the sentence below.",
    tokens: ["After", "lunch,", "Mia", "packed", "her", "bag", "and", "sprinted", "outside."],
    correctIndices: [3, 7], selectCount: 2,
    wrongTokenHints: { 8: "'outside' is an adverb here telling us where she sprinted." },
    explanation: "Action verbs: 'packed' and 'sprinted'.",
  },
  {
    id: "pg-g1-3", number: 3, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 adjectives in the sentence below.",
    tokens: ["We", "crossed", "the", "narrow", "stone", "bridge", "carefully."],
    correctIndices: [3, 4], selectCount: 2,
    wrongTokenHints: { 6: "'carefully' is an adverb describing how we crossed." },
    explanation: "'narrow' and 'stone' both describe the noun 'bridge'.",
  },
  {
    id: "pg-g1-4", number: 4, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 determiners in the sentence below.",
    tokens: ["Several", "pupils", "forgot", "their", "warm", "coats", "yesterday."],
    correctIndices: [0, 3], selectCount: 2,
    wrongTokenHints: { 4: "'warm' is an adjective — 'their' is the determiner." },
    explanation: "'Several' (quantifier) and 'their' (possessive) introduce the nouns 'pupils' and 'coats'.",
  },
  {
    id: "pg-g1-5", number: 5, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the possessive pronoun in the sentence below.",
    tokens: ["Leo", "left", "his", "bottle", "at", "home,", "so", "I", "shared", "mine."],
    correctIndices: [9], selectCount: 1,
    wrongTokenHints: { 2: "'his' sits before the noun 'bottle', making it a possessive determiner here." },
    explanation: "'mine' replaces the whole noun phrase 'my bottle', so it is a possessive pronoun.",
  },
  {
    id: "pg-g1-6", number: 6, marks: 1, domain: "G1", kind: "choice", source: "Practice Generator",
    prompt: "Which word is a preposition in the sentence below?",
    context: "The cat crept silently beneath the wooden bench.",
    options: ["crept", "silently", "beneath", "wooden"],
    correctIndex: 2,
    optionHints: { 1: "'silently' is an adverb describing how the cat crept." },
    explanation: "'beneath' shows the position of the cat relative to 'the wooden bench'.",
  },
  {
    id: "pg-g1-7", number: 7, marks: 1, domain: "G1", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 adverbs in the sentence below.",
    tokens: ["Yesterday", "the", "team", "trained", "hard", "for", "the", "final."],
    correctIndices: [0, 4], selectCount: 2,
    explanation: "'Yesterday' (when) and 'hard' (how they trained) are both adverbs.",
  },
  {
    id: "pg-g1-8", number: 8, marks: 1, domain: "G1", kind: "choice", source: "Practice Generator",
    prompt: "In which sentence is 'light' used as a verb?",
    options: [
      "Turn on the light in the hallway.",
      "This suitcase feels really light.",
      "Please light the candles carefully.",
      "A bright light shone through the window.",
    ],
    correctIndex: 2,
    optionHints: { 1: "Here 'light' describes the suitcase — it's an adjective." },
    explanation: "In 'Please light the candles', 'light' is an action (verb).",
  },

  // G2: Sentence Functions
  {
    id: "pg-g2-1", number: 9, marks: 1, domain: "G2", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence is a command?",
    options: [
      "You should tidy your desk soon.",
      "Could you pass me the ruler?",
      "Put your books away neatly.",
      "What a neat desk that is!",
    ],
    correctIndex: 2,
    optionHints: { 1: "That starts with 'Could' and ends with '?' — it's a polite question." },
    explanation: "Commands start with an imperative verb like 'Put'.",
  },
  {
    id: "pg-g2-2", number: 10, marks: 1, domain: "G2", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence is a true grammatical exclamation?",
    options: [
      "Stop running!",
      "How quickly the puppy grew!",
      "That goal was incredible!",
      "Watch out for the puddle!",
    ],
    correctIndex: 1,
    optionHints: { 2: "Even with an exclamation mark, 'That goal was incredible!' is a statement." },
    explanation: "An exclamation starts with 'What' or 'How' and includes a verb ('grew').",
  },
  {
    id: "pg-g2-3", number: 11, marks: 1, domain: "G2", kind: "classify_rows", source: "Practice Generator",
    prompt: "Classify each sentence as a Statement, Question or Command.",
    categories: ["Statement", "Question", "Command"],
    rows: [
      { text: "Close the gate behind you", correctCategory: 2 },
      { text: "When does the museum open", correctCategory: 1 },
      { text: "The museum opens at nine", correctCategory: 0 },
    ],
    explanation: "'Close...' = Command; 'When does...?' = Question; 'The museum opens...' = Statement.",
  },
  {
    id: "pg-g2-4", number: 12, marks: 1, domain: "G2", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence must end with a question mark?",
    options: [
      "Tell me where the spare pencils are",
      "I wonder if it will snow tonight",
      "Have you finished your maths sheet",
      "Noah asked when the bell rings",
    ],
    correctIndex: 2,
    optionHints: { 1: "'I wonder...' is a statement reporting curiosity, not a direct question." },
    explanation: "'Have you finished your maths sheet?' directly asks a question.",
  },

  // G3: Phrases & Clauses
  {
    id: "pg-g3-1", number: 13, marks: 1, domain: "G3", kind: "choice", source: "Practice Generator",
    prompt: "What is the grammatical term for the underlined part?",
    context: "The cyclist, who won the race last year, is training in Spain.",
    underline: "who won the race last year",
    options: ["a relative clause", "a main clause", "a noun phrase", "a preposition phrase"],
    correctIndex: 0,
    explanation: "It begins with the relative pronoun 'who' and adds extra info about 'The cyclist'.",
  },
  {
    id: "pg-g3-2", number: 14, marks: 1, domain: "G3", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the subordinating conjunction in the sentence below.",
    tokens: ["We", "stayed", "indoors", "although", "the", "sun", "briefly", "came", "out."],
    correctIndices: [3], selectCount: 1,
    explanation: "'although' introduces the subordinate clause 'although the sun briefly came out'.",
  },
  {
    id: "pg-g3-3", number: 15, marks: 1, domain: "G3", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 co-ordinating conjunctions in the sentence below.",
    tokens: ["It", "was", "cold,", "but", "we", "wore", "scarves", "and", "enjoyed", "the", "walk."],
    correctIndices: [3, 7], selectCount: 2,
    explanation: "'but' and 'and' are both co-ordinating conjunctions (FANBOYS).",
  },
  {
    id: "pg-g3-4", number: 16, marks: 1, domain: "G3", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap all 4 words of the expanded noun phrase in the sentence below.",
    tokens: ["She", "spotted", "a", "bright", "red", "fox", "near", "the", "hedge."],
    correctIndices: [2, 3, 4, 5], selectCount: 4,
    explanation: "'a bright red fox' is the longest noun phrase (determiner + 2 adjectives + noun).",
  },
  {
    id: "pg-g3-5", number: 17, marks: 1, domain: "G3", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence contains a relative clause?",
    options: [
      "Because it rained, the pitch was muddy.",
      "The book that I borrowed from the library was brilliant.",
      "Running down the corridor, Sam tripped.",
      "I baked a cake and decorated it with strawberries.",
    ],
    correctIndex: 1,
    explanation: "'that I borrowed from the library' is a relative clause describing 'The book'.",
  },

  // G4: Verbs & Tenses
  {
    id: "pg-g4-1", number: 18, marks: 1, domain: "G4", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence is written in the passive voice?",
    options: [
      "The chef chopped the vegetables quickly.",
      "The vegetables were chopped by the chef.",
      "The chef was chopping the vegetables.",
      "The chef has chopped the vegetables.",
    ],
    correctIndex: 1,
    optionHints: { 2: "'was chopping' is past progressive (active — the chef is doing the action)." },
    explanation: "In passive voice, the object ('The vegetables') becomes the subject receiving the action.",
  },
  {
    id: "pg-g4-2", number: 19, marks: 1, domain: "G4", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence uses the present perfect tense?",
    options: [
      "Oliver finished his homework.",
      "Oliver was finishing his homework.",
      "Oliver has finished his homework.",
      "Oliver had finished his homework.",
    ],
    correctIndex: 2,
    optionHints: { 3: "'had finished' is past perfect — present perfect uses 'has/have'." },
    explanation: "Present perfect = has/have + past participle ('has finished').",
  },
  {
    id: "pg-g4-3", number: 20, marks: 1, domain: "G4", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence uses the subjunctive form?",
    options: [
      "If I were the headteacher, I would add a reading den.",
      "If I was tired, I went to bed early.",
      "When you arrive, sign in at the office.",
      "She thinks that it will rain later.",
    ],
    correctIndex: 0,
    explanation: "Subjunctive uses 'If I were...' for hypothetical or wished-for situations.",
  },
  {
    id: "pg-g4-4", number: 21, marks: 1, domain: "G4", kind: "choice", source: "Practice Generator",
    prompt: "Which word is a modal verb in the sentence below?",
    context: "We might visit the castle tomorrow if the weather improves.",
    options: ["might", "visit", "tomorrow", "improves"],
    correctIndex: 0,
    explanation: "'might' is a modal verb showing possibility (others include could, should, must, will).",
  },
  {
    id: "pg-g4-5", number: 22, marks: 1, domain: "G4", kind: "short_text", source: "Practice Generator",
    prompt: "Rewrite the sentence in the active voice. Remember to punctuate correctly.",
    context: "The window was smashed by the football.",
    blanks: [
      {
        label: "Active sentence",
        accepted: ["The football smashed the window."],
        placeholder: "Start with The football…",
        caseSensitive: true,
        hintOnCaseOrPunct: "Right words! Remember the capital 'T' and the full stop at the end.",
      },
    ],
    explanation: "Active voice puts the doer first: 'The football smashed the window.'",
  },

  // G5: Punctuation
  {
    id: "pg-g5-1", number: 23, marks: 1, domain: "G5", kind: "tap_gaps", source: "Practice Generator",
    prompt: "Tap the gap to insert a semi-colon between the two main clauses.",
    tokens: ["The", "train", "was", "delayed", "we", "arrived", "ten", "minutes", "late."],
    symbol: ";",
    correctGaps: [4],
    explanation: "'The train was delayed; we arrived ten minutes late.' — both halves are complete main clauses.",
  },
  {
    id: "pg-g5-2", number: 24, marks: 1, domain: "G5", kind: "tap_gaps", source: "Practice Generator",
    prompt: "Tap the 2 gaps to insert a pair of brackets around the parenthesis.",
    tokens: ["Mr", "Patel", "our", "head", "teacher", "hosted", "the", "assembly."],
    symbol: "( )",
    correctGaps: [2, 5],
    explanation: "Mr Patel (our head teacher) hosted the assembly.",
  },
  {
    id: "pg-g5-3", number: 25, marks: 1, domain: "G5", kind: "tap_gaps", source: "Practice Generator",
    prompt: "Tap the gap to insert a hyphen in the compound adjective.",
    tokens: ["We", "baked", "some", "mouth", "watering", "cupcakes", "for", "the", "fair."],
    symbol: "-",
    correctGaps: [4],
    explanation: "Compound adjectives before a noun need a hyphen: 'mouth-watering cupcakes'.",
  },
  {
    id: "pg-g5-4", number: 26, marks: 1, domain: "G5", kind: "tap_gaps", source: "Practice Generator",
    prompt: "Tap the 2 gaps to insert inverted commas (speech marks).",
    tokens: ["Maya", "whispered,", "Stay", "really", "still", "near", "the", "pond."],
    symbol: '"',
    correctGaps: [2, 8],
    explanation: "Maya whispered, “Stay really still near the pond.”",
  },
  {
    id: "pg-g5-5", number: 27, marks: 1, domain: "G5", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence uses a colon correctly?",
    options: [
      "Remember to pack: a torch, spare batteries and a map.",
      "Pack these items: a torch, spare batteries and a map.",
      "You will need: to pack a torch, spare batteries and a map.",
      "For camp pack: a torch, spare batteries and a map.",
    ],
    correctIndex: 1,
    explanation: "Before a colon introducing a list, you need a complete clause: 'Pack these items:'",
  },
  {
    id: "pg-g5-6", number: 28, marks: 1, domain: "G5", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence uses the possessive apostrophe correctly for plural nouns?",
    options: [
      "The dog's bowls were all empty.",
      "The dogs' bowls were all empty.",
      "The dogs bowl's were all empty.",
      "The dogs's bowls were all empty.",
    ],
    correctIndex: 1,
    explanation: "Multiple dogs own the bowls, so the apostrophe goes after the plural 's': 'dogs''.",
  },
  {
    id: "pg-g5-7", number: 29, marks: 1, domain: "G5", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence punctuates the fronted adverbial correctly?",
    options: [
      "Later that evening, a thick fog rolled in.",
      "Later, that evening a thick fog rolled in.",
      "Later that evening a thick, fog rolled in.",
      "Later that, evening a thick fog rolled in.",
    ],
    correctIndex: 0,
    explanation: "The whole adverbial phrase is 'Later that evening', followed by a comma.",
  },

  // G6: Vocabulary & Affixes
  {
    id: "pg-g6-1", number: 30, marks: 1, domain: "G6", kind: "match_pairs", source: "Practice Generator",
    prompt: "Match each word to its antonym (opposite).",
    leftHeader: "Word", rightHeader: "Antonym",
    left: ["ancient", "generous", "fragile", "expand"],
    right: ["selfish", "shrink", "modern", "sturdy"],
    correctMap: [2, 0, 3, 1],
    explanation: "ancient ↔ modern, generous ↔ selfish, fragile ↔ sturdy, expand ↔ shrink.",
  },
  {
    id: "pg-g6-2", number: 31, marks: 1, domain: "G6", kind: "match_pairs", source: "Practice Generator",
    prompt: "Match each prefix to the word it turns into an opposite.",
    leftHeader: "Prefix", rightHeader: "Word",
    left: ["un", "ir", "il", "mis"],
    right: ["legal", "behave", "regular", "certain"],
    correctMap: [3, 2, 0, 1],
    explanation: "uncertain, irregular, illegal, misbehave.",
  },
  {
    id: "pg-g6-3", number: 32, marks: 1, domain: "G6", kind: "choice", source: "Practice Generator",
    prompt: "Which word is a synonym of 'reluctant' in the sentence below?",
    context: "Ben was reluctant to jump into the freezing pool.",
    underline: "reluctant",
    options: ["eager", "unwilling", "excited", "proud"],
    correctIndex: 1,
    explanation: "'Reluctant' means hesitating or not wanting to do something — 'unwilling'.",
  },
  {
    id: "pg-g6-4", number: 33, marks: 1, domain: "G6", kind: "short_text", source: "Practice Generator",
    prompt: "Complete the sentence with a word from the same word family as 'decide'.",
    context: "It took a long time to decide which route to take.\nEveryone agreed with the final _____.",
    blanks: [{ label: "final _____", accepted: ["decision"], placeholder: "noun form" }],
    explanation: "'decision' is the noun from the same word family as 'decide'.",
  },

  // G7: Standard English & Formality
  {
    id: "pg-g7-1", number: 34, marks: 1, domain: "G7", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence uses Standard English correctly?",
    options: [
      "I done my painting before break.",
      "We seen a badger near the fence.",
      "They were excited about the trip.",
      "She don't like spicy curry.",
    ],
    correctIndex: 2,
    optionHints: { 0: "Standard English uses 'I did', not 'I done'.", 1: "Standard English uses 'We saw', not 'We seen'.", 3: "Standard English uses 'She doesn't'." },
    explanation: "'They were excited about the trip.' uses Standard English verb agreement.",
  },
  {
    id: "pg-g7-2", number: 35, marks: 1, domain: "G7", kind: "choice", source: "Practice Generator",
    prompt: "Which sentence is the most formal?",
    options: [
      "Sorry I'm late — missed the bus!",
      "I apologise for my delayed arrival.",
      "My bad, the bus was dead slow.",
      "Won't happen again, promise!",
    ],
    correctIndex: 1,
    explanation: "'I apologise for my delayed arrival.' uses formal vocabulary and no contractions.",
  },
  {
    id: "pg-g7-3", number: 36, marks: 1, domain: "G7", kind: "tap_words", source: "Practice Generator",
    prompt: "Tap the 2 more formal words from the underlined pairs.",
    tokens: ["The", "event", "was", "cancelled", "/", "called off", "so", "please", "inform", "/", "tell", "your", "parents."],
    correctIndices: [3, 8], selectCount: 2,
    wrongTokenHints: { 5: "'called off' is informal — 'cancelled' is formal.", 10: "'tell' is informal — 'inform' is formal." },
    explanation: "Formal choices: 'cancelled' and 'inform'.",
  },
  {
    id: "pg-g7-4", number: 37, marks: 1, domain: "G7", kind: "choice", source: "Practice Generator",
    prompt: "Which option completes the sentence in Standard English?",
    context: "Neither of the bags _____ heavy.",
    options: ["were", "was", "are", "be"],
    correctIndex: 1,
    explanation: "'Neither' is singular in Standard English, so it takes 'was'.",
  },
];

export const GPS_PRACTICE_BANK: GpsQuestion[] = [
  ...BASE_GPS_PRACTICE_BANK,
  ...GPS_PRACTICE_EXTRA,
];

function shuffleChoiceOptions(q: GpsQuestion, rng: () => number): GpsQuestion {
  if (q.kind !== "choice") return q;
  const order = shuffle(
    q.options.map((_, i) => i),
    rng
  );
  const options = order.map((oldIdx) => q.options[oldIdx]);
  const correctIndex = order.indexOf(q.correctIndex);
  let optionHints: Record<number, string> | undefined;
  if (q.optionHints) {
    optionHints = {};
    order.forEach((oldIdx, newIdx) => {
      const hint = q.optionHints?.[oldIdx];
      if (hint) optionHints![newIdx] = hint;
    });
  }
  return { ...q, options, correctIndex, ...(optionHints ? { optionHints } : {}) };
}

export function generateGpsPractice(
  group: GpsPracticeGroup,
  count = 10,
  rng: () => number = cryptoRng,
  historyBucket: string | null = null
): GpsQuestion[] {
  const cfg = GPS_PRACTICE_GROUPS.find((g) => g.id === group) ?? GPS_PRACTICE_GROUPS[0];
  const pool = GPS_PRACTICE_BANK.filter((q) => cfg.domains.includes(q.domain));
  const picked = pickSmartQuestions(pool, count, (q) => q.id, historyBucket, rng);
  return picked.map((q, i) => ({ ...shuffleChoiceOptions(q, rng), number: i + 1 }));
}

export function generateGpsByDomains(
  domains: GpsDomain[],
  count = 10,
  rng: () => number = cryptoRng,
  historyBucket: string | null = null
): GpsQuestion[] {
  const pool = GPS_PRACTICE_BANK.filter((q) => domains.includes(q.domain));
  const source = pool.length > 0 ? pool : GPS_PRACTICE_BANK;
  return pickSmartQuestions(source, count, (q) => q.id, historyBucket, rng).map((q, i) => ({
    ...shuffleChoiceOptions(q, rng),
    number: i + 1,
  }));
}

export function generateGpsMiniMock(rng: () => number = cryptoRng): GpsQuestion[] {
  // Balanced 20-question mini-mock across G1–G7 (~15 minutes).
  const quotas: Record<GpsDomain, number> = {
    G1: 4,
    G2: 2,
    G3: 3,
    G4: 3,
    G5: 4,
    G6: 2,
    G7: 2,
  };
  const chosen: GpsQuestion[] = [];
  for (const [dom, qty] of Object.entries(quotas) as Array<[GpsDomain, number]>) {
    const bucket = shuffle(
      GPS_PRACTICE_BANK.filter((q) => q.domain === dom),
      rng
    );
    chosen.push(...bucket.slice(0, qty));
  }
  return shuffle(chosen, rng).map((q, i) => ({ ...q, number: i + 1 }));
}

export function generateGpsFullMock(rng: () => number = cryptoRng): GpsQuestion[] {
  // Balanced 50-question Paper 1 mock across G1–G7 (~45 minutes), combining original Set A & practice bank.
  const combined = [...PAPER1_GPS_SET_A, ...GPS_PRACTICE_BANK];
  const quotas: Record<GpsDomain, number> = {
    G1: 11,
    G2: 4,
    G3: 7,
    G4: 7,
    G5: 13,
    G6: 4,
    G7: 4,
  };
  const usedIds = new Set<string>();
  const chosen: GpsQuestion[] = [];
  for (const [dom, qty] of Object.entries(quotas) as Array<[GpsDomain, number]>) {
    const bucket = shuffle(
      combined.filter((q) => q.domain === dom),
      rng
    );
    const take = bucket.slice(0, qty);
    for (const q of take) {
      usedIds.add(q.id);
      chosen.push(q);
    }
  }
  if (chosen.length < 50) {
    const extra = shuffle(
      combined.filter((q) => !usedIds.has(q.id)),
      rng
    );
    chosen.push(...extra.slice(0, 50 - chosen.length));
  }
  return shuffle(chosen, rng)
    .slice(0, 50)
    .map((q, i) => ({ ...q, number: i + 1 }));
}
