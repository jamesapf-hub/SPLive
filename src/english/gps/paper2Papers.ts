import { YEAR_5_WORDS } from "../../words/data/wordsYear5";
import { YEAR_6_WORDS } from "../../words/data/wordsYear6";
import type { WordEntry } from "../../words/data/types";
import type { GpsSpellingItem } from "./types";

const BY_ID_Y5 = new Map(YEAR_5_WORDS.map((w) => [w.id, w]));
const BY_ID_Y6 = new Map(YEAR_6_WORDS.map((w) => [w.id, w]));

function toSpellingItem(w: WordEntry, idx: number): GpsSpellingItem {
  return {
    number: idx + 1,
    word: w.word,
    sentence: w.sentence,
    domainCodes: [w.year === 5 ? "Y5/6" : "Y6"],
    wordAudioUrl: `/audio/words/${w.id}.mp3`,
    sentenceAudioUrl: `/audio/sentences/${w.id}.mp3`,
  };
}

function buildCurated(y5Ids: string[], y6Ids: string[]): GpsSpellingItem[] {
  const entries: WordEntry[] = [];
  for (let i = 0; i < Math.max(y5Ids.length, y6Ids.length); i += 1) {
    const a = y5Ids[i] ? BY_ID_Y5.get(y5Ids[i]) : undefined;
    const b = y6Ids[i] ? BY_ID_Y6.get(y6Ids[i]) : undefined;
    if (a) entries.push(a);
    if (b) entries.push(b);
  }
  return entries.slice(0, 20).map(toSpellingItem);
}

/** Curated 20-word SATs-format spelling mock (Set A): 10 Y5 + 10 Y6 statutory words using Oliver/Maisie audio. */
export const PAPER2_SET_A: GpsSpellingItem[] = buildCurated(
  ["forty", "develop", "ancient", "bargain", "muscle", "neighbour", "persuade", "recognise", "equipment", "frequently"],
  ["awkward", "queue", "apparent", "category", "amateur", "committee", "environment", "guarantee", "necessary", "sincerely"]
);

/** Disjoint curated 20-word SATs-format spelling mock (Set B): 10 Y5 + 10 Y6 statutory words. */
export const PAPER2_SET_B: GpsSpellingItem[] = buildCurated(
  ["bruise", "rhyme", "symbol", "system", "soldier", "stomach", "familiar", "foreign", "government", "lightning"],
  ["rhythm", "yacht", "twelfth", "nuisance", "conscience", "embarrass", "exaggerate", "immediately", "mischievous", "temperature"]
);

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

/** Fresh random 20-word spelling mock (10 Y5 + 10 Y6 statutory words). */
export function generatePaper2Fresh(rng: () => number = cryptoRng): GpsSpellingItem[] {
  const y5 = shuffle(YEAR_5_WORDS, rng).slice(0, 10);
  const y6 = shuffle(YEAR_6_WORDS, rng).slice(0, 10);
  return shuffle([...y5, ...y6], rng).map(toSpellingItem);
}

export type Paper2Kind = "paper2_setA" | "paper2_setB" | "paper2_fresh";

export function getPaper2SpellingItems(kind: Paper2Kind = "paper2_setA"): GpsSpellingItem[] {
  if (kind === "paper2_setB") return PAPER2_SET_B;
  if (kind === "paper2_fresh") return generatePaper2Fresh();
  return PAPER2_SET_A;
}
