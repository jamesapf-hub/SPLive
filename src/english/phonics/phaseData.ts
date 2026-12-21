export type PhonicsYear = 0 | 1 | 2;
export type PhonicsPhase = 2 | 3 | 4 | 5 | 6;
export type SuffixGroup = "ed_ing" | "er_est" | "ful_less_ly" | "s_es_ment_ness";

export interface PhaseWord {
  word: string;
  phase: PhonicsPhase;
  graphemes: string[];
  audioUrl: string;
  pattern?: string;
}

export interface TrickyWord {
  word: string;
  phase: PhonicsPhase;
  audioUrl: string;
}

export interface GpcFlashcard {
  grapheme: string;
  phase: PhonicsPhase;
  category:
    | "Letter"
    | "Double Letter"
    | "Digraph"
    | "Trigraph"
    | "Adjacent Consonant"
    | "Split Digraph"
    | "Suffix Rule";
  tip: string;
  exampleWord: string;
  exampleAudioUrl: string;
}

export interface SuffixWord {
  word: string;
  root: string;
  suffix: string;
  suffixGroup: SuffixGroup;
  ruleTip: string;
  audioUrl: string;
}

export interface AudioSpec {
  slug: string;
  word: string;
  ttsText: string;
}

export function audioSlug(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function phaseAudioUrl(word: string): string {
  return `/audio/phonics-phases/${audioSlug(word)}.mp3`;
}

export const PHONICS_YEAR_META: Record<
  PhonicsYear,
  { label: string; phasesLabel: string; summary: string }
> = {
  0: {
    label: "Reception",
    phasesLabel: "Phases 2–4",
    summary: "Single letters, digraphs, trigraphs, blends & tricky words.",
  },
  1: {
    label: "Year 1",
    phasesLabel: "Phase 5 & Screening",
    summary: "New graphemes, split digraphs & 2024–2025 screening checks.",
  },
  2: {
    label: "Year 2",
    phasesLabel: "Phase 6",
    summary: "Fluency, longer words & suffix spelling rules.",
  },
};

export const PHASE_META: Record<
  PhonicsPhase,
  { title: string; shortLabel: string; summary: string; tip: string }
> = {
  2: {
    title: "Phase 2 Phonics",
    shortLabel: "Phase 2",
    summary: "19 single letters, ff/ll/ss/ck endings & simple VC/CVC words.",
    tip: "Use pure sounds — say 'ffff' rather than 'fuh'.",
  },
  3: {
    title: "Phase 3 Phonics",
    shortLabel: "Phase 3",
    summary: "Remaining letters, digraphs, trigraphs & sight tricky words.",
    tip: "Spot digraphs and trigraphs as one sound (e.g. r–ai–n, not r–a–i–n).",
  },
  4: {
    title: "Phase 4 Phonics",
    shortLabel: "Phase 4",
    summary: "Adjacent consonants (CVCC, CCVC, CCVCC) & multisyllabic words.",
    tip: "Move from blending aloud to blending in your head for fluency.",
  },
  5: {
    title: "Phase 5 Phonics",
    shortLabel: "Phase 5",
    summary: "Alternative graphemes, digraphs & split digraphs (a-e to u-e).",
    tip: "Choose the right grapheme for each sound when reading and spelling.",
  },
  6: {
    title: "Phase 6 Phonics",
    shortLabel: "Phase 6",
    summary: "Fluent reading, longer words & suffix rules (-ed, -ing, -er, -ful…).",
    tip: "Watch for doubling a consonant, dropping e, or changing y to i.",
  },
};

function mkPhaseWords(
  phase: PhonicsPhase,
  rows: ReadonlyArray<[string, string[], string?]>
): PhaseWord[] {
  return rows.map(([word, graphemes, pattern]) => ({
    word,
    phase,
    graphemes,
    pattern,
    audioUrl: phaseAudioUrl(word),
  }));
}

function mkTricky(phase: PhonicsPhase, words: readonly string[]): TrickyWord[] {
  return words.map((word) => ({
    word,
    phase,
    audioUrl: phaseAudioUrl(word),
  }));
}

function mkCards(
  phase: PhonicsPhase,
  rows: ReadonlyArray<[string, GpcFlashcard["category"], string, string]>
): GpcFlashcard[] {
  return rows.map(([grapheme, category, tip, exampleWord]) => ({
    grapheme,
    phase,
    category,
    tip,
    exampleWord,
    exampleAudioUrl: phaseAudioUrl(exampleWord),
  }));
}

export const PHASE_2_WORDS: PhaseWord[] = mkPhaseWords(2, [
  ["fin", ["f", "i", "n"], "CVC"],
  ["huff", ["h", "u", "ff"], "CVC"],
  ["bell", ["b", "e", "ll"], "CVC"],
  ["cat", ["c", "a", "t"], "CVC"],
  ["dog", ["d", "o", "g"], "CVC"],
  ["pen", ["p", "e", "n"], "CVC"],
  ["sat", ["s", "a", "t"], "CVC"],
  ["pin", ["p", "i", "n"], "CVC"],
  ["tap", ["t", "a", "p"], "CVC"],
  ["map", ["m", "a", "p"], "CVC"],
  ["duck", ["d", "u", "ck"], "CVC"],
  ["sock", ["s", "o", "ck"], "CVC"],
  ["hiss", ["h", "i", "ss"], "CVC"],
  ["sun", ["s", "u", "n"], "CVC"],
  ["mug", ["m", "u", "g"], "CVC"],
  ["bed", ["b", "e", "d"], "CVC"],
  ["red", ["r", "e", "d"], "CVC"],
  ["leg", ["l", "e", "g"], "CVC"],
  ["puff", ["p", "u", "ff"], "CVC"],
  ["kick", ["k", "i", "ck"], "CVC"],
]);

export const PHASE_2_TRICKY: TrickyWord[] = mkTricky(2, [
  "the",
  "to",
  "I",
  "go",
  "no",
  "into",
]);

export const PHASE_2_FLASHCARDS: GpcFlashcard[] = mkCards(2, [
  ["s", "Letter", "Pure sound: hiss 'ssss', not 'suh'.", "sun"],
  ["a", "Letter", "Short vowel sound as in 'apple' and 'cat'.", "cat"],
  ["t", "Letter", "Pure sound: crisp tap 't', not 'tuh'.", "tap"],
  ["p", "Letter", "Pure sound: quiet puff 'p', not 'puh'.", "pin"],
  ["i", "Letter", "Short vowel sound as in 'ink' and 'fin'.", "fin"],
  ["n", "Letter", "Pure sound: hum 'nnnn', not 'nuh'.", "nap"],
  ["m", "Letter", "Pure sound: hum 'mmmm', not 'muh'.", "map"],
  ["d", "Letter", "Pure sound: gentle 'd', not 'duh'.", "dog"],
  ["g", "Letter", "Pure sound: soft 'g', not 'guh'.", "gap"],
  ["o", "Letter", "Short vowel sound as in 'on' and 'dog'.", "cot"],
  ["c", "Letter", "Short crisp 'c' sound as in 'cat'.", "cup"],
  ["k", "Letter", "Short crisp 'k' sound as in 'kick'.", "kid"],
  ["ck", "Double Letter", "Two letters, one 'k' sound — usually after a short vowel.", "duck"],
  ["e", "Letter", "Short vowel sound as in 'egg' and 'bed'.", "bed"],
  ["u", "Letter", "Short vowel sound as in 'up' and 'mug'.", "mug"],
  ["r", "Letter", "Pure sound: smooth 'rrrr', not 'ruh'.", "red"],
  ["h", "Letter", "Pure sound: quiet breath 'hhh', not 'huh'.", "hat"],
  ["b", "Letter", "Pure sound: quick 'b', not 'buh'.", "bag"],
  ["f", "Letter", "Pure sound: say 'ffff', not 'fuh'.", "fin"],
  ["ff", "Double Letter", "Double 'f' makes one 'f' sound at the end of a short word.", "huff"],
  ["l", "Letter", "Pure sound: gentle 'llll', not 'luh'.", "leg"],
  ["ll", "Double Letter", "Double 'l' makes one 'l' sound — bell has 3 sounds: b–e–ll.", "bell"],
  ["ss", "Double Letter", "Double 's' makes one 'ssss' sound at the end of a word.", "hiss"],
]);

export const PHASE_3_WORDS: PhaseWord[] = mkPhaseWords(3, [
  ["ship", ["sh", "i", "p"], "Digraph"],
  ["cook", ["c", "oo", "k"], "Digraph"],
  ["fork", ["f", "or", "k"], "Digraph"],
  ["high", ["h", "igh"], "Trigraph"],
  ["beard", ["b", "ear", "d"], "Trigraph"],
  ["chair", ["ch", "air"], "Trigraph"],
  ["rain", ["r", "ai", "n"], "Digraph"],
  ["bee", ["b", "ee"], "Digraph"],
  ["night", ["n", "igh", "t"], "Trigraph"],
  ["jam", ["j", "a", "m"], "CVC"],
  ["van", ["v", "a", "n"], "CVC"],
  ["web", ["w", "e", "b"], "CVC"],
  ["box", ["b", "o", "x"], "CVC"],
  ["zip", ["z", "i", "p"], "CVC"],
  ["buzz", ["b", "u", "zz"], "Digraph"],
  ["quiz", ["qu", "i", "z"], "Digraph"],
  ["chip", ["ch", "i", "p"], "Digraph"],
  ["moth", ["m", "o", "th"], "Digraph"],
  ["that", ["th", "a", "t"], "Digraph"],
  ["ring", ["r", "i", "ng"], "Digraph"],
  ["boat", ["b", "oa", "t"], "Digraph"],
  ["moon", ["m", "oo", "n"], "Digraph"],
  ["car", ["c", "ar"], "Digraph"],
  ["fur", ["f", "ur"], "Digraph"],
  ["cow", ["c", "ow"], "Digraph"],
  ["coin", ["c", "oi", "n"], "Digraph"],
  ["fern", ["f", "er", "n"], "Digraph"],
  ["pure", ["p", "ure"], "Trigraph"],
]);

export const PHASE_3_TRICKY: TrickyWord[] = mkTricky(3, [
  "he",
  "she",
  "we",
  "me",
  "be",
  "was",
  "my",
  "you",
  "her",
  "they",
  "all",
  "are",
]);

export const PHASE_3_FLASHCARDS: GpcFlashcard[] = mkCards(3, [
  ["j", "Letter", "Pure sound: crisp 'j', not 'juh'.", "jam"],
  ["v", "Letter", "Pure sound: buzzy 'vvvv', not 'vuh'.", "van"],
  ["w", "Letter", "Pure sound: soft rounded 'w', not 'wuh'.", "web"],
  ["x", "Letter", "Sounds like 'ks' at the end of a word.", "box"],
  ["y", "Letter", "Pure sound: quick 'y' as in 'yes'.", "yes"],
  ["z", "Letter", "Pure sound: buzzy 'zzzz', not 'zuh'.", "zip"],
  ["zz", "Double Letter", "Double 'z' makes one buzzy 'z' sound.", "buzz"],
  ["qu", "Digraph", "'q' and 'u' always stay together making 'kw'.", "quiz"],
  ["ch", "Digraph", "Two letters, one sound — as in 'chip' and 'chair'.", "chip"],
  ["sh", "Digraph", "Two letters, one quiet 'shhh' sound.", "ship"],
  ["th", "Digraph", "Soft 'th' as in 'moth', or buzzy voiced 'th' as in 'that'.", "moth"],
  ["ng", "Digraph", "One nasal sound at the end of words like 'ring'.", "ring"],
  ["ai", "Digraph", "Long 'a' sound — read 'rain' as r–ai–n.", "rain"],
  ["ee", "Digraph", "Long 'e' sound — as in 'bee' and 'tree'.", "bee"],
  ["oa", "Digraph", "Long 'o' sound — as in 'boat' and 'coat'.", "boat"],
  ["oo", "Digraph", "Short 'oo' as in 'cook', or long 'oo' as in 'moon'.", "cook"],
  ["ar", "Digraph", "Open 'ar' sound — as in 'car' and 'park'.", "car"],
  ["or", "Digraph", "Round 'or' sound — as in 'fork' and 'corn'.", "fork"],
  ["ur", "Digraph", "Vowel sound 'ur' — as in 'fur' and 'turn'.", "fur"],
  ["ow", "Digraph", "Say 'ow' as in 'cow' and 'owl'.", "cow"],
  ["oi", "Digraph", "Say 'oi' as in 'coin' and 'boil'.", "coin"],
  ["er", "Digraph", "Soft 'er' sound — as in 'fern' and 'letter'.", "fern"],
  ["igh", "Trigraph", "Three letters, one long 'i' sound.", "high"],
  ["ear", "Trigraph", "Three letters, one 'ear' sound.", "beard"],
  ["air", "Trigraph", "Three letters, one 'air' sound.", "chair"],
  ["ure", "Trigraph", "Three letters, one 'ure' sound.", "pure"],
]);

export const PHASE_4_WORDS: PhaseWord[] = mkPhaseWords(4, [
  ["tent", ["t", "e", "n", "t"], "CVCC"],
  ["toast", ["t", "oa", "s", "t"], "CVCC"],
  ["plum", ["p", "l", "u", "m"], "CCVC"],
  ["spoon", ["s", "p", "oo", "n"], "CCVC"],
  ["milk", ["m", "i", "l", "k"], "CVCC"],
  ["lamp", ["l", "a", "m", "p"], "CVCC"],
  ["hand", ["h", "a", "n", "d"], "CVCC"],
  ["jump", ["j", "u", "m", "p"], "CVCC"],
  ["frog", ["f", "r", "o", "g"], "CCVC"],
  ["swim", ["s", "w", "i", "m"], "CCVC"],
  ["crisp", ["c", "r", "i", "s", "p"], "CCVCC"],
  ["stand", ["s", "t", "a", "n", "d"], "CCVCC"],
  ["trust", ["t", "r", "u", "s", "t"], "CCVCC"],
  ["scrap", ["s", "c", "r", "a", "p"], "CCCVC"],
  ["strap", ["s", "t", "r", "a", "p"], "CCCVC"],
  ["spring", ["s", "p", "r", "i", "ng"], "CCCVC"],
  ["string", ["s", "t", "r", "i", "ng"], "CCCVC"],
  ["splint", ["s", "p", "l", "i", "n", "t"], "CCCVCC"],
  ["lunchbox", ["l", "u", "n", "ch", "b", "o", "x"], "Polysyllabic"],
  ["windmill", ["w", "i", "n", "d", "m", "i", "ll"], "Polysyllabic"],
  ["sandpit", ["s", "a", "n", "d", "p", "i", "t"], "Polysyllabic"],
  ["treetop", ["t", "r", "ee", "t", "o", "p"], "Polysyllabic"],
]);

export const PHASE_4_TRICKY: TrickyWord[] = mkTricky(4, [
  "said",
  "so",
  "do",
  "have",
  "like",
  "some",
  "come",
  "were",
  "there",
  "little",
  "one",
  "when",
  "out",
  "what",
]);

export const PHASE_4_FLASHCARDS: GpcFlashcard[] = mkCards(4, [
  ["nt", "Adjacent Consonant", "Two separate consonant sounds blended together.", "tent"],
  ["st", "Adjacent Consonant", "Hear both 's' and 't' — end of toast or start of stand.", "toast"],
  ["pl", "Adjacent Consonant", "Blend 'p' and 'l' smoothly without adding 'uh'.", "plum"],
  ["sp", "Adjacent Consonant", "Blend 's' and 'p' together quickly.", "spoon"],
  ["nd", "Adjacent Consonant", "Hear both 'n' and 'd' at the end.", "hand"],
  ["mp", "Adjacent Consonant", "Two quick consonant sounds at the end.", "lamp"],
  ["lk", "Adjacent Consonant", "Hear 'l' then 'k' smoothly together.", "milk"],
  ["fr", "Adjacent Consonant", "Keep both 'f' and 'r' short and pure.", "frog"],
  ["sw", "Adjacent Consonant", "Blend 's' right into 'w'.", "swim"],
  ["cr", "Adjacent Consonant", "Blend 'c' and 'r' smoothly at the start.", "crisp"],
  ["tr", "Adjacent Consonant", "Say 't' then 'r' cleanly — not 'ch'.", "trust"],
  ["scr", "Adjacent Consonant", "Three adjacent consonants: s–c–r.", "scrap"],
  ["str", "Adjacent Consonant", "Three adjacent consonants: s–t–r.", "strap"],
  ["spr", "Adjacent Consonant", "Three adjacent consonants: s–p–r.", "spring"],
]);

export const PHASE_5_WORDS: PhaseWord[] = mkPhaseWords(5, [
  ["play", ["p", "l", "ay"], "Digraph"],
  ["day", ["d", "ay"], "Digraph"],
  ["cloud", ["c", "l", "ou", "d"], "Digraph"],
  ["shout", ["sh", "ou", "t"], "Digraph"],
  ["pie", ["p", "ie"], "Digraph"],
  ["tie", ["t", "ie"], "Digraph"],
  ["bead", ["b", "ea", "d"], "Digraph"],
  ["treat", ["t", "r", "ea", "t"], "Digraph"],
  ["boy", ["b", "oy"], "Digraph"],
  ["enjoy", ["e", "n", "j", "oy"], "Digraph"],
  ["bird", ["b", "ir", "d"], "Digraph"],
  ["girl", ["g", "ir", "l"], "Digraph"],
  ["blue", ["b", "l", "ue"], "Digraph"],
  ["glue", ["g", "l", "ue"], "Digraph"],
  ["claw", ["c", "l", "aw"], "Digraph"],
  ["wheel", ["wh", "ee", "l"], "Digraph"],
  ["dolphin", ["d", "o", "l", "ph", "i", "n"], "Digraph"],
  ["phone", ["ph", "o_e", "n"], "Split Digraph"],
  ["chew", ["ch", "ew"], "Digraph"],
  ["toe", ["t", "oe"], "Digraph"],
  ["launch", ["l", "au", "n", "ch"], "Digraph"],
  ["same", ["s", "a_e", "m"], "Split Digraph"],
  ["cake", ["c", "a_e", "k"], "Split Digraph"],
  ["these", ["th", "e_e", "s"], "Split Digraph"],
  ["theme", ["th", "e_e", "m"], "Split Digraph"],
  ["kite", ["k", "i_e", "t"], "Split Digraph"],
  ["shine", ["sh", "i_e", "n"], "Split Digraph"],
  ["home", ["h", "o_e", "m"], "Split Digraph"],
  ["stone", ["s", "t", "o_e", "n"], "Split Digraph"],
  ["flute", ["f", "l", "u_e", "t"], "Split Digraph"],
]);

export const PHASE_5_TRICKY: TrickyWord[] = mkTricky(5, [
  "oh",
  "their",
  "people",
  "Mr",
  "Mrs",
  "looked",
  "called",
  "asked",
  "could",
]);

export const PHASE_5_FLASHCARDS: GpcFlashcard[] = mkCards(5, [
  ["ay", "Digraph", "Alternative 'ai' sound — usually at the end of a word.", "play"],
  ["ou", "Digraph", "Alternative 'ow' sound — usually in the middle of a word.", "cloud"],
  ["ie", "Digraph", "Alternative 'igh' sound as in 'pie' and 'tie'.", "pie"],
  ["ea", "Digraph", "Alternative 'ee' sound as in 'bead' and 'treat'.", "bead"],
  ["oy", "Digraph", "Alternative 'oi' sound — usually at the end of a word.", "boy"],
  ["ir", "Digraph", "Alternative 'ur'/'er' sound as in 'bird' and 'girl'.", "bird"],
  ["ue", "Digraph", "Makes a long 'oo' or 'yoo' sound at the end of words.", "blue"],
  ["aw", "Digraph", "Alternative 'or' sound as in 'claw' and 'draw'.", "claw"],
  ["wh", "Digraph", "Makes a 'w' sound at the start of words like 'wheel'.", "wheel"],
  ["ph", "Digraph", "Makes an 'f' sound as in 'dolphin' and 'phone'.", "dolphin"],
  ["ew", "Digraph", "Makes a long 'oo' or 'yoo' sound as in 'chew'.", "chew"],
  ["oe", "Digraph", "Alternative 'oa' sound as in 'toe'.", "toe"],
  ["au", "Digraph", "Alternative 'or' sound as in 'launch'.", "launch"],
  ["a-e", "Split Digraph", "Long 'a' split by a consonant — in 'same', a_e is split by m.", "same"],
  ["e-e", "Split Digraph", "Long 'e' split by a consonant — in 'these', e_e is split by s.", "these"],
  ["i-e", "Split Digraph", "Long 'i' split by a consonant — in 'kite', i_e is split by t.", "kite"],
  ["o-e", "Split Digraph", "Long 'o' split by a consonant — in 'home', o_e is split by m.", "home"],
  ["u-e", "Split Digraph", "Long 'oo'/'yoo' split by a consonant — in 'flute', u_e is split by t.", "flute"],
]);

function mkSuffix(
  rows: ReadonlyArray<[string, string, string, SuffixGroup, string]>
): SuffixWord[] {
  return rows.map(([word, root, suffix, suffixGroup, ruleTip]) => ({
    word,
    root,
    suffix,
    suffixGroup,
    ruleTip,
    audioUrl: phaseAudioUrl(word),
  }));
}

export const PHASE_6_SUFFIX_WORDS: SuffixWord[] = mkSuffix([
  ["hopping", "hop", "ing", "ed_ing", "Short vowel + 1 consonant: double the final 'p' before adding -ing."],
  ["dropped", "drop", "ed", "ed_ing", "Short vowel + 1 consonant: double the final 'p' before adding -ed."],
  ["smiling", "smile", "ing", "ed_ing", "Ends in 'e': drop the 'e' before adding -ing."],
  ["smiled", "smile", "ed", "ed_ing", "Ends in 'e': drop the 'e' before adding -ed."],
  ["carried", "carry", "ed", "ed_ing", "Consonant + 'y': change 'y' to 'i' before adding -ed."],
  ["cried", "cry", "ed", "ed_ing", "Consonant + 'y': change 'y' to 'i' before adding -ed."],
  ["bigger", "big", "er", "er_est", "Short vowel + 1 consonant: double the final 'g' before adding -er."],
  ["hottest", "hot", "est", "er_est", "Short vowel + 1 consonant: double the final 't' before adding -est."],
  ["nicer", "nice", "er", "er_est", "Ends in 'e': drop the 'e' before adding -er."],
  ["bravest", "brave", "est", "er_est", "Ends in 'e': drop the 'e' before adding -est."],
  ["happier", "happy", "er", "er_est", "Consonant + 'y': change 'y' to 'i' before adding -er."],
  ["happiest", "happy", "est", "er_est", "Consonant + 'y': change 'y' to 'i' before adding -est."],
  ["careful", "care", "ful", "ful_less_ly", "Keep the root word whole when adding -ful."],
  ["helpful", "help", "ful", "ful_less_ly", "Just add -ful to the end of the root word."],
  ["hopeless", "hope", "less", "ful_less_ly", "Keep the 'e' and add -less ('without hope')."],
  ["fearless", "fear", "less", "ful_less_ly", "Just add -less to the root word ('without fear')."],
  ["quickly", "quick", "ly", "ful_less_ly", "Just add -ly to turn an adjective into an adverb."],
  ["slowly", "slow", "ly", "ful_less_ly", "Just add -ly to describe how something happens."],
  ["boxes", "box", "es", "s_es_ment_ness", "Ends in -x: add -es instead of just -s."],
  ["wishes", "wish", "es", "s_es_ment_ness", "Ends in -sh: add -es to make the plural."],
  ["babies", "baby", "es", "s_es_ment_ness", "Consonant + 'y': change 'y' to 'i' and add -es."],
  ["enjoyment", "enjoy", "ment", "s_es_ment_ness", "Keep the root word whole and add -ment."],
  ["kindness", "kind", "ness", "s_es_ment_ness", "Just add -ness to name the quality."],
  ["happiness", "happy", "ness", "s_es_ment_ness", "Consonant + 'y': change 'y' to 'i' before adding -ness."],
]);

export const PHASE_6_FLUENCY_WORDS: PhaseWord[] = mkPhaseWords(6, [
  ["adventure", ["a", "d", "v", "e", "n", "t", "ure"], "Fluency"],
  ["butterfly", ["b", "u", "tt", "er", "f", "l", "y"], "Fluency"],
  ["carefully", ["c", "are", "f", "u", "ll", "y"], "Fluency"],
  ["dinosaur", ["d", "i", "n", "o", "s", "aur"], "Fluency"],
  ["elephant", ["e", "l", "e", "ph", "a", "n", "t"], "Fluency"],
  ["fantastic", ["f", "a", "n", "t", "a", "s", "t", "i", "c"], "Fluency"],
  ["gingerbread", ["g", "i", "n", "g", "er", "b", "r", "ea", "d"], "Fluency"],
  ["important", ["i", "m", "p", "or", "t", "a", "n", "t"], "Fluency"],
  ["keyboard", ["k", "ey", "b", "oar", "d"], "Fluency"],
  ["lighthouse", ["l", "igh", "t", "h", "ou", "se"], "Fluency"],
  ["playground", ["p", "l", "ay", "g", "r", "ou", "n", "d"], "Fluency"],
  ["remember", ["r", "e", "m", "e", "m", "b", "er"], "Fluency"],
  ["sunflower", ["s", "u", "n", "f", "l", "ow", "er"], "Fluency"],
  ["thunderstorm", ["th", "u", "n", "d", "er", "s", "t", "or", "m"], "Fluency"],
  ["wonderful", ["w", "o", "n", "d", "er", "f", "u", "l"], "Fluency"],
  ["umbrella", ["u", "m", "b", "r", "e", "ll", "a"], "Fluency"],
]);

export const PHASE_6_FLASHCARDS: GpcFlashcard[] = mkCards(6, [
  ["-s / -es", "Suffix Rule", "Add -s to most nouns; add -es after s, x, z, ch, or sh.", "boxes"],
  ["-ed", "Suffix Rule", "Shows past tense — sounds like /d/, /t/, or /id/.", "dropped"],
  ["-ing", "Suffix Rule", "Shows an action happening right now.", "smiling"],
  ["Double letter", "Suffix Rule", "Short vowel + 1 consonant? Double the last letter before -ed/-ing/-er/-est.", "hopping"],
  ["Drop the e", "Suffix Rule", "Root ends in 'e'? Drop it before adding -ed, -ing, -er, or -est.", "smiled"],
  ["y → i", "Suffix Rule", "Consonant + 'y'? Change 'y' to 'i' before -ed, -es, -er, -est, or -ness.", "happiest"],
  ["-er / -est", "Suffix Rule", "Compare two things with -er, or three or more with -est.", "bigger"],
  ["-ful / -less", "Suffix Rule", "-ful means 'full of'; -less means 'without'.", "careful"],
  ["-ly", "Suffix Rule", "Often turns an adjective into an adverb showing how.", "quickly"],
  ["-ment / -ness", "Suffix Rule", "Turns verbs or adjectives into nouns.", "kindness"],
]);

export function getWordsForReceptionPhase(phase: 2 | 3 | 4 | "all"): PhaseWord[] {
  if (phase === 2) return PHASE_2_WORDS;
  if (phase === 3) return PHASE_3_WORDS;
  if (phase === 4) return PHASE_4_WORDS;
  return [...PHASE_2_WORDS, ...PHASE_3_WORDS, ...PHASE_4_WORDS];
}

export function getTrickyForReceptionPhase(phase: 2 | 3 | 4 | "all"): TrickyWord[] {
  if (phase === 2) return PHASE_2_TRICKY;
  if (phase === 3) return PHASE_3_TRICKY;
  if (phase === 4) return PHASE_4_TRICKY;
  return [...PHASE_2_TRICKY, ...PHASE_3_TRICKY, ...PHASE_4_TRICKY];
}

export function getCardsForReceptionPhase(phase: 2 | 3 | 4 | "all"): GpcFlashcard[] {
  if (phase === 2) return PHASE_2_FLASHCARDS;
  if (phase === 3) return PHASE_3_FLASHCARDS;
  if (phase === 4) return PHASE_4_FLASHCARDS;
  return [...PHASE_2_FLASHCARDS, ...PHASE_3_FLASHCARDS, ...PHASE_4_FLASHCARDS];
}

const TTS_OVERRIDES: Record<string, string> = {
  Mr: "Mister",
  Mrs: "Missus",
};

export function getAllPhonicsPhaseAudioSpecs(): AudioSpec[] {
  const seen = new Map<string, AudioSpec>();
  const add = (word: string) => {
    const slug = audioSlug(word);
    if (!slug || seen.has(slug)) return;
    seen.set(slug, {
      slug,
      word,
      ttsText: TTS_OVERRIDES[word] ?? word,
    });
  };

  for (const w of [
    ...PHASE_2_WORDS,
    ...PHASE_3_WORDS,
    ...PHASE_4_WORDS,
    ...PHASE_5_WORDS,
    ...PHASE_6_FLUENCY_WORDS,
  ]) {
    add(w.word);
  }
  for (const t of [
    ...PHASE_2_TRICKY,
    ...PHASE_3_TRICKY,
    ...PHASE_4_TRICKY,
    ...PHASE_5_TRICKY,
  ]) {
    add(t.word);
  }
  for (const s of PHASE_6_SUFFIX_WORDS) {
    add(s.word);
  }
  for (const c of [
    ...PHASE_2_FLASHCARDS,
    ...PHASE_3_FLASHCARDS,
    ...PHASE_4_FLASHCARDS,
    ...PHASE_5_FLASHCARDS,
    ...PHASE_6_FLASHCARDS,
  ]) {
    add(c.exampleWord);
  }

  return Array.from(seen.values()).sort((a, b) => a.slug.localeCompare(b.slug));
}
