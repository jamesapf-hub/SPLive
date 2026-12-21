import type { SchoolYear } from "../../shared/yearMeta";
import { loadVoice } from "../../shared/voice";
import { ALL_WORDS, type WordEntry, type YearLevel } from "../data";
import { speakSentence, speakWord, stopSpeaking } from "./speech";

export interface FridayWordItem {
  word: string;
  sentence?: string;
}

export interface FridaySpellingList {
  title: string;
  items: FridayWordItem[];
  updatedAt: number;
}

export const FRIDAY_MAX_WORDS = 25;
const HASH_PREFIX = "#friday=";

const BANK_BY_WORD = new Map<string, WordEntry>(
  ALL_WORDS.map((entry) => [entry.word.trim().toLowerCase(), entry])
);

export function fridayStorageKey(year: SchoolYear): string {
  return `learn_friday_y${year}_v1`;
}

export function cleanFridayWord(raw: string): string {
  return raw
    .replace(/^\s*(?:\d+[.)]\s*|[-*•]\s*)/, "")
    .replace(/[^a-zA-Z' -]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 32);
}

export function parseFridayWordsInput(raw: string): FridayWordItem[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const hasNewline = /[\r\n]/.test(trimmed);
  const rawParts =
    !hasNewline && trimmed.includes(",") && !trimmed.includes("|")
      ? trimmed.split(",")
      : trimmed.split(/\r?\n/);

  const seen = new Set<string>();
  const out: FridayWordItem[] = [];

  for (const part of rawParts) {
    if (out.length >= FRIDAY_MAX_WORDS) break;
    const pipeIdx = part.indexOf("|");
    const rawWord = pipeIdx === -1 ? part : part.slice(0, pipeIdx);
    const rawSentence = pipeIdx === -1 ? "" : part.slice(pipeIdx + 1).trim();

    const word = cleanFridayWord(rawWord);
    if (!word) continue;
    const key = word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const sentence = rawSentence ? rawSentence.slice(0, 180) : undefined;
    out.push(sentence ? { word, sentence } : { word });
  }

  return out;
}

export function formatFridayWordsInput(items: readonly FridayWordItem[]): string {
  return items.map((item) => (item.sentence ? `${item.word} | ${item.sentence}` : item.word)).join("\n");
}

export function loadFridayList(year: SchoolYear): FridaySpellingList | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(fridayStorageKey(year));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FridaySpellingList>;
    if (!parsed || !Array.isArray(parsed.items)) return null;
    const items = parsed.items
      .map((item) => {
        if (!item || typeof item.word !== "string") return null;
        const word = cleanFridayWord(item.word);
        if (!word) return null;
        const sentence =
          typeof item.sentence === "string" && item.sentence.trim()
            ? item.sentence.trim().slice(0, 180)
            : undefined;
        return sentence ? { word, sentence } : { word };
      })
      .filter((x): x is FridayWordItem => x !== null)
      .slice(0, FRIDAY_MAX_WORDS);
    if (items.length === 0) return null;
    return {
      title: typeof parsed.title === "string" ? parsed.title.trim().slice(0, 48) : "",
      items,
      updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveFridayList(year: SchoolYear, list: FridaySpellingList): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(fridayStorageKey(year), JSON.stringify(list));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}

export function isSameFridayList(a: FridaySpellingList, b: FridaySpellingList): boolean {
  if (a.title.trim().toLowerCase() !== b.title.trim().toLowerCase()) return false;
  if (a.items.length !== b.items.length) return false;
  return a.items.every((item, idx) => {
    const other = b.items[idx];
    return (
      item.word.trim().toLowerCase() === other.word.trim().toLowerCase() &&
      (item.sentence ?? "").trim().toLowerCase() === (other.sentence ?? "").trim().toLowerCase()
    );
  });
}

export function clearFridayList(year: SchoolYear): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(fridayStorageKey(year));
  } catch {
    // Ignore storage errors cleanly.
  }
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + "=".repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeFridayListHash(list: FridaySpellingList): string {
  const payload = {
    t: list.title.trim().slice(0, 48),
    w: list.items.slice(0, FRIDAY_MAX_WORDS).map((i) => (i.sentence ? [i.word, i.sentence] : i.word)),
  };
  return `${HASH_PREFIX}${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeFridayListHash(hash: string): FridaySpellingList | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  const encoded = hash.slice(HASH_PREFIX.length).trim();
  if (!encoded) return null;
  try {
    const parsed = JSON.parse(fromBase64Url(encoded)) as { t?: unknown; w?: unknown };
    if (!parsed || !Array.isArray(parsed.w)) return null;
    const rawLines: string[] = [];
    for (const row of parsed.w) {
      if (typeof row === "string") {
        rawLines.push(row);
      } else if (Array.isArray(row) && typeof row[0] === "string") {
        const sentence = typeof row[1] === "string" ? row[1].trim() : "";
        rawLines.push(sentence ? `${row[0]} | ${sentence}` : row[0]);
      }
    }
    const items = parseFridayWordsInput(rawLines.join("\n"));
    if (items.length === 0) return null;
    return {
      title: typeof parsed.t === "string" ? parsed.t.trim().slice(0, 48) : "",
      items,
      updatedAt: Date.now(),
    };
  } catch {
    return null;
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function blankWordInSentence(sentence: string, word: string): string {
  if (sentence.includes("_____")) return sentence;
  const re = new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
  if (re.test(sentence)) return sentence.replace(re, "_____");
  return `${sentence} (_____)`;
}

export function buildFridayWordEntries(
  list: FridaySpellingList,
  year: SchoolYear
): { entries: WordEntry[]; bankMatchById: Record<string, WordEntry> } {
  const bankMatchById: Record<string, WordEntry> = {};
  const fallbackYear = (year >= 2 ? year : 2) as YearLevel;

  const entries: WordEntry[] = list.items.map((item, idx) => {
    const match = BANK_BY_WORD.get(item.word.toLowerCase());
    const id = `friday-${idx}-${item.word.toLowerCase().replace(/\s+/g, "-")}`;
    if (match) {
      bankMatchById[id] = match;
      return {
        ...match,
        id,
        sentence: item.sentence ? blankWordInSentence(item.sentence, item.word) : match.sentence,
      };
    }
    return {
      id,
      word: item.word,
      year: fallbackYear,
      sentence: item.sentence
        ? blankWordInSentence(item.sentence, item.word)
        : "Listen carefully and spell _____.",
      clue: "Tap Say word or Say slowly to listen carefully.",
      palette: "lavender",
      alt: "",
    };
  });

  return { entries, bankMatchById };
}

export function countStudioAudioMatches(items: readonly FridayWordItem[]): number {
  let count = 0;
  for (const item of items) {
    if (BANK_BY_WORD.has(item.word.toLowerCase())) count += 1;
  }
  return count;
}

// SpeechSynthesis fallback for custom words outside the pre-recorded MP3 banks.
let ttsTimer: number | null = null;
let ttsRunId = 0;

function pickUkVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  const voiceId = loadVoice();
  const preferredPattern =
    voiceId === "oliver"
      ? /oliver|ryan|george|daniel|arthur|thomas|male/i
      : /maisie|libby|sonia|serena|hazel|martha|female/i;
  return (
    voices.find((v) => /en[-_]GB/i.test(v.lang) && preferredPattern.test(v.name)) ||
    voices.find((v) => /en[-_]GB/i.test(v.lang))
  );
}

function speakTtsOnce(text: string, rate = 0.92): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    try {
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = "en-GB";
      utt.rate = rate;
      const voice = pickUkVoice();
      if (voice) utt.voice = voice;
      utt.onend = () => resolve();
      utt.onerror = () => resolve();
      window.speechSynthesis.speak(utt);
    } catch {
      resolve();
    }
  });
}

function waitTts(ms: number, runId: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (runId !== ttsRunId) {
      resolve(false);
      return;
    }
    ttsTimer = window.setTimeout(() => {
      ttsTimer = null;
      resolve(runId === ttsRunId);
    }, ms);
  });
}

export function stopFridaySpeech(): void {
  ttsRunId += 1;
  if (ttsTimer !== null) {
    window.clearTimeout(ttsTimer);
    ttsTimer = null;
  }
  stopSpeaking();
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancel edge cases.
    }
  }
}

export function speakFridayWord(
  entry: WordEntry,
  bankMatch: WordEntry | undefined,
  slow = false
): void {
  stopFridaySpeech();
  if (bankMatch) {
    speakWord(bankMatch.word, slow);
    return;
  }
  void speakTtsOnce(entry.word, slow ? 0.65 : 0.92);
}

export function speakFridaySentence(
  entry: WordEntry,
  bankMatch: WordEntry | undefined
): void {
  stopFridaySpeech();
  const hasCustomSentence = entry.sentence !== "Listen carefully and spell _____.";
  if (bankMatch && entry.sentence === bankMatch.sentence) {
    speakSentence(bankMatch.id);
    return;
  }
  const spoken = hasCustomSentence
    ? entry.sentence.replace(/_____/g, entry.word)
    : `The word is ${entry.word}.`;
  void speakTtsOnce(spoken, 0.92);
}

export function playFridayDictation(
  entry: WordEntry,
  bankMatch: WordEntry | undefined,
  onStatusChange?: (playing: boolean) => void
): void {
  stopFridaySpeech();
  const runId = ttsRunId;
  onStatusChange?.(true);

  const hasCustomSentence = entry.sentence !== "Listen carefully and spell _____.";
  const spokenSentence = hasCustomSentence
    ? entry.sentence.replace(/_____/g, entry.word)
    : `Spell the word ${entry.word}.`;

  const run = async () => {
    if (bankMatch) {
      speakWord(bankMatch.word, false);
    } else {
      await speakTtsOnce(entry.word, 0.92);
    }
    if (!(await waitTts(900, runId))) return;

    if (bankMatch && entry.sentence === bankMatch.sentence) {
      speakSentence(bankMatch.id);
      if (!(await waitTts(2600, runId))) return;
    } else {
      await speakTtsOnce(spokenSentence, 0.92);
      if (!(await waitTts(900, runId))) return;
    }

    if (bankMatch) {
      speakWord(bankMatch.word, false);
    } else {
      await speakTtsOnce(entry.word, 0.92);
    }
    if (runId === ttsRunId) {
      onStatusChange?.(false);
    }
  };

  void run();
}
