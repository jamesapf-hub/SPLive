export interface PhonicsWord {
  word: string;
  isAlien: boolean;
  section: 1 | 2;
  /** Simple grapheme breakdown for optional sound-button dots/bars */
  graphemes: string[];
  alienVariant?: number;
  audioUrl?: string;
}

function mk(
  raw: Array<[string, boolean, 1 | 2, string[]]>,
  seedOffset: number
): PhonicsWord[] {
  return raw.map(([word, isAlien, section, graphemes], idx) => ({
    word,
    isAlien,
    section,
    graphemes,
    alienVariant: isAlien ? (idx + seedOffset) % 6 : undefined,
    audioUrl: isAlien ? undefined : `/audio/phonics/${word}.mp3`,
  }));
}

/**
 * Official 2025 Year 1 Phonics Screening Check (GOV.UK / STA, OGL v3.0)
 * 40 words: 20 alien (pseudo-words) + 20 real words across Sections 1 & 2.
 */
export const PHONICS_2025: PhonicsWord[] = mk([
  // Section 1 — 12 alien + 8 real
  ["dup", true, 1, ["d", "u", "p"]],
  ["hib", true, 1, ["h", "i", "b"]],
  ["gox", true, 1, ["g", "o", "x"]],
  ["ags", true, 1, ["a", "g", "s"]],
  ["yech", true, 1, ["y", "e", "ch"]],
  ["quog", true, 1, ["qu", "o", "g"]],
  ["loip", true, 1, ["l", "oi", "p"]],
  ["chuss", true, 1, ["ch", "u", "ss"]],
  ["clen", true, 1, ["c", "l", "e", "n"]],
  ["stizz", true, 1, ["s", "t", "i", "zz"]],
  ["pult", true, 1, ["p", "u", "l", "t"]],
  ["heeft", true, 1, ["h", "ee", "f", "t"]],
  ["quiz", false, 1, ["qu", "i", "z"]],
  ["sell", false, 1, ["s", "e", "ll"]],
  ["form", false, 1, ["f", "or", "m"]],
  ["shark", false, 1, ["sh", "ar", "k"]],
  ["snip", false, 1, ["s", "n", "i", "p"]],
  ["clang", false, 1, ["c", "l", "a", "ng"]],
  ["bunk", false, 1, ["b", "u", "n", "k"]],
  ["boils", false, 1, ["b", "oi", "l", "s"]],
  // Section 2 — 8 alien + 12 real
  ["jigh", true, 2, ["j", "igh"]],
  ["saunt", true, 2, ["s", "au", "n", "t"]],
  ["virp", true, 2, ["v", "ir", "p"]],
  ["phope", true, 2, ["ph", "o_e", "p"]],
  ["sleft", true, 2, ["s", "l", "e", "f", "t"]],
  ["thresk", true, 2, ["th", "r", "e", "s", "k"]],
  ["spleg", true, 2, ["s", "p", "l", "e", "g"]],
  ["strume", true, 2, ["s", "t", "r", "u_e", "m"]],
  ["pie", false, 2, ["p", "ie"]],
  ["found", false, 2, ["f", "ou", "n", "d"]],
  ["boom", false, 2, ["b", "oo", "m"]],
  ["shake", false, 2, ["sh", "a_e", "k"]],
  ["spelt", false, 2, ["s", "p", "e", "l", "t"]],
  ["floats", false, 2, ["f", "l", "oa", "t", "s"]],
  ["scrub", false, 2, ["s", "c", "r", "u", "b"]],
  ["scribe", false, 2, ["s", "c", "r", "i_e", "b"]],
  ["delay", false, 2, ["d", "e", "l", "ay"]],
  ["statue", false, 2, ["s", "t", "a", "t", "ue"]],
  ["counter", false, 2, ["c", "ou", "n", "t", "er"]],
  ["grateful", false, 2, ["g", "r", "a_e", "t", "f", "u", "l"]],
], 0);

/**
 * Official 2024 Year 1 Phonics Screening Check (GOV.UK / STA, OGL v3.0)
 * 40 words: 20 alien (pseudo-words) + 20 real words across Sections 1 & 2.
 */
export const PHONICS_2024: PhonicsWord[] = mk([
  // Section 1 — 12 alien + 8 real
  ["nop", true, 1, ["n", "o", "p"]],
  ["yim", true, 1, ["y", "i", "m"]],
  ["zeg", true, 1, ["z", "e", "g"]],
  ["ild", true, 1, ["i", "l", "d"]],
  ["jick", true, 1, ["j", "i", "ck"]],
  ["sheb", true, 1, ["sh", "e", "b"]],
  ["deeg", true, 1, ["d", "ee", "g"]],
  ["quish", true, 1, ["qu", "i", "sh"]],
  ["brop", true, 1, ["b", "r", "o", "p"]],
  ["sleen", true, 1, ["s", "l", "ee", "n"]],
  ["sint", true, 1, ["s", "i", "n", "t"]],
  ["doilt", true, 1, ["d", "oi", "l", "t"]],
  ["shin", false, 1, ["sh", "i", "n"]],
  ["fang", false, 1, ["f", "a", "ng"]],
  ["sort", false, 1, ["s", "or", "t"]],
  ["chill", false, 1, ["ch", "i", "ll"]],
  ["fled", false, 1, ["f", "l", "e", "d"]],
  ["speck", false, 1, ["s", "p", "e", "ck"]],
  ["ramp", false, 1, ["r", "a", "m", "p"]],
  ["corns", false, 1, ["c", "or", "n", "s"]],
  // Section 2 — 8 alien + 12 real
  ["bew", true, 2, ["b", "ew"]],
  ["clune", true, 2, ["c", "l", "u_e", "n"]],
  ["baup", true, 2, ["b", "au", "p"]],
  ["cheve", true, 2, ["ch", "e_e", "v"]],
  ["blenk", true, 2, ["b", "l", "e", "n", "k"]],
  ["froast", true, 2, ["f", "r", "oa", "s", "t"]],
  ["scrup", true, 2, ["s", "c", "r", "u", "p"]],
  ["sprace", true, 2, ["s", "p", "r", "a_e", "c"]],
  ["bar", false, 2, ["b", "ar"]],
  ["sneak", false, 2, ["s", "n", "ea", "k"]],
  ["curl", false, 2, ["c", "ur", "l"]],
  ["doze", false, 2, ["d", "o_e", "z"]],
  ["plank", false, 2, ["p", "l", "a", "n", "k"]],
  ["shrimp", false, 2, ["sh", "r", "i", "m", "p"]],
  ["split", false, 2, ["s", "p", "l", "i", "t"]],
  ["stripe", false, 2, ["s", "t", "r", "i_e", "p"]],
  ["relay", false, 2, ["r", "e", "l", "ay"]],
  ["ending", false, 2, ["e", "n", "d", "i", "ng"]],
  ["dolphin", false, 2, ["d", "o", "l", "ph", "i", "n"]],
  ["crackers", false, 2, ["c", "r", "a", "ck", "er", "s"]],
], 3);
