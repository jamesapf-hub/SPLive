export type SpellingPatternKey =
  | "ie_ei_swap"
  | "double_letter"
  | "silent_letter"
  | "suffix_ending"
  | "vowel_swap"
  | "omitted_letter"
  | "transposition"
  | "phonetic_confusion"
  | "other";

export const ALL_SPELLING_PATTERN_KEYS: readonly SpellingPatternKey[] = [
  "ie_ei_swap",
  "double_letter",
  "silent_letter",
  "suffix_ending",
  "vowel_swap",
  "omitted_letter",
  "transposition",
  "phonetic_confusion",
  "other",
] as const;

export const SPELLING_PATTERN_META: Record<
  SpellingPatternKey,
  { label: string; tip: string }
> = {
  ie_ei_swap: {
    label: "i/e Order (ie / ei)",
    tip: "Practise 'i before e except after c' exceptions and common word families.",
  },
  double_letter: {
    label: "Double Letters",
    tip: "Highlight consonant doubling after short vowels (e.g. 'accommodate', 'hopping').",
  },
  silent_letter: {
    label: "Silent Letters",
    tip: "Say-it-to-spell-it drills for silent k, w, g, b, h, or t patterns.",
  },
  suffix_ending: {
    label: "Suffix / Ending",
    tip: "Review -tion/-sion/-cian, -able/-ible, -ous, -ment, and -ful/-ly rules.",
  },
  vowel_swap: {
    label: "Unstressed Vowel",
    tip: "Clap syllables and spot schwa vowels using root-word clues.",
  },
  omitted_letter: {
    label: "Missed Letter",
    tip: "Use phoneme-counting Elkonin boxes before checking the final spelling.",
  },
  transposition: {
    label: "Swapped Letters",
    tip: "Slow down letter-by-letter proof-reading with chunked highlighting.",
  },
  phonetic_confusion: {
    label: "Phonetic Spelling",
    tip: "Contrast GPC alternatives (ph/f, c/s, k/c, j/g) using word sorts.",
  },
  other: {
    label: "General Accuracy",
    tip: "Use look-cover-write-check and spaced retrieval of tricky words.",
  },
};

const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const SILENT_PATTERNS = ["kn", "wr", "gn", "mb", "bt", "sc", "wh", "gh", "rh"];
const SUFFIX_ENDINGS = ["tion", "sion", "cian", "cious", "tious", "able", "ible", "ment", "ness", "less", "ous", "ful", "ly", "ing", "ed"];

export function isValidSpellingPatternKey(raw: unknown): raw is SpellingPatternKey {
  return (
    typeof raw === "string" &&
    (ALL_SPELLING_PATTERN_KEYS as readonly string[]).includes(raw)
  );
}

/**
 * Classifies a misspelling into a curriculum error-pattern category.
 * Returns ONLY a pattern key — never store raw pupil input on the server.
 */
export function classifySpellingPattern(expectedRaw: string, typedRaw: string): SpellingPatternKey {
  const expected = expectedRaw.trim().toLowerCase().replace(/[^a-z]/g, "");
  const typed = typedRaw.trim().toLowerCase().replace(/[^a-z]/g, "");

  if (!expected || !typed || expected === typed) return "other";

  // Transposition: same length, exact multiset of letters, 1 adjacent swap
  if (expected.length === typed.length) {
    const diffs: number[] = [];
    for (let i = 0; i < expected.length; i += 1) {
      if (expected[i] !== typed[i]) diffs.push(i);
    }
    if (
      diffs.length === 2 &&
      diffs[1] === diffs[0] + 1 &&
      expected[diffs[0]] === typed[diffs[1]] &&
      expected[diffs[1]] === typed[diffs[0]]
    ) {
      if (
        (expected.slice(diffs[0], diffs[1] + 1) === "ie" && typed.slice(diffs[0], diffs[1] + 1) === "ei") ||
        (expected.slice(diffs[0], diffs[1] + 1) === "ei" && typed.slice(diffs[0], diffs[1] + 1) === "ie")
      ) {
        return "ie_ei_swap";
      }
      return "transposition";
    }
  }

  // ie/ei confusion even with extra edits
  if (
    (expected.includes("ie") && typed.includes("ei") && !typed.includes("ie")) ||
    (expected.includes("ei") && typed.includes("ie") && !typed.includes("ei"))
  ) {
    return "ie_ei_swap";
  }

  // Double-letter omission or over-doubling
  const collapse = (w: string) => w.replace(/(.)\1+/g, "$1");
  if (collapse(expected) === collapse(typed)) {
    return "double_letter";
  }

  // Suffix / ending mismatch where stem prefix matches
  for (const suf of SUFFIX_ENDINGS) {
    if (expected.endsWith(suf) && expected.length > suf.length + 2) {
      const stem = expected.slice(0, expected.length - suf.length);
      if (typed.startsWith(stem) && !typed.endsWith(suf)) {
        return "suffix_ending";
      }
    }
  }

  // Silent letter dropped
  for (const pat of SILENT_PATTERNS) {
    if (expected.includes(pat) && !typed.includes(pat)) {
      return "silent_letter";
    }
  }

  // Phonetic substitutions
  const phoneticPairs: Array<[string, string]> = [
    ["ph", "f"],
    ["ck", "k"],
    ["ck", "c"],
    ["qu", "kw"],
    ["c", "s"],
    ["g", "j"],
    ["wh", "w"],
  ];
  for (const [a, b] of phoneticPairs) {
    if (
      (expected.includes(a) && typed.includes(b) && !typed.includes(a)) ||
      (expected.includes(b) && typed.includes(a) && !typed.includes(b))
    ) {
      return "phonetic_confusion";
    }
  }

  // Single vowel swap
  if (expected.length === typed.length) {
    const diffs: number[] = [];
    for (let i = 0; i < expected.length; i += 1) {
      if (expected[i] !== typed[i]) diffs.push(i);
    }
    if (diffs.length > 0 && diffs.every((i) => VOWELS.has(expected[i]) && VOWELS.has(typed[i]))) {
      return "vowel_swap";
    }
  }

  // Omitted letter(s)
  if (typed.length < expected.length) {
    return "omitted_letter";
  }

  return "other";
}
