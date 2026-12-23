import {
  BLAST_YEAR_META,
  buildDailyBlast,
  type BlastItem,
  type BlastYear,
} from "../daily/blastBuilder";
import { generateGpsPractice } from "../english/gps/gpsGenerator";
import { generateYearSpag } from "../english/spag/spagGenerator";
import type { SpagYear } from "../english/spag/types";
import { WORDS_BY_YEAR, type YearLevel } from "../words/data";
import { loadFridayList } from "../words/lib/fridaySpellings";
import { checkGpsAnswer, diagnoseGpsMistake } from "../english/gps/marking";
import type { GpsQuestion } from "../english/gps/types";
import { PHONICS_2024, PHONICS_2025 } from "../english/phonics/data";
import { PHASE_2_WORDS, PHASE_3_WORDS, PHASE_4_WORDS, PHASE_5_WORDS, PHASE_6_FLUENCY_WORDS } from "../english/phonics/phaseData";
import { generateYearQuickMaths } from "../maths/year/yearMathsGenerator";
import { generateArithmeticByDomain } from "../maths/year6/paper1Generator";
import { checkY6Answer } from "../maths/year6/marking";
import { diagnoseY6Mistake } from "../maths/year6/diagnostics";
import type { TvGroupQuestionPayload, TvTableScore } from "./protocol";

export interface FamilyAvatar {
  emoji: string;
  name: string;
}

export const FAMILY_AVATARS: readonly FamilyAvatar[] = [
  { emoji: "🦊", name: "Fox" },
  { emoji: "🦁", name: "Lion" },
  { emoji: "🦉", name: "Owl" },
  { emoji: "🐼", name: "Panda" },
  { emoji: "🐸", name: "Frog" },
  { emoji: "🦄", name: "Unicorn" },
  { emoji: "🐙", name: "Octopus" },
  { emoji: "🦖", name: "Dino" },
] as const;

export const MIN_FAMILY_PLAYERS = 2;
export const MAX_FAMILY_PLAYERS = 8;

export interface FamilyPlayerConfig {
  id: string;
  emoji: string;
  name: string;
  year: BlastYear;
}

export const DEFAULT_CLASS_TABLES: readonly TvTableScore[] = [
  { id: "red", label: "Red", color: "#EF4444", score: 0 },
  { id: "blue", label: "Blue", color: "#3B82F6", score: 0 },
  { id: "green", label: "Green", color: "#10B981", score: 0 },
  { id: "yellow", label: "Yellow", color: "#F59E0B", score: 0 },
];

export type ClassRoundTopic =
  | "blast"
  | "times_tables"
  | "quick_maths"
  | "phonics"
  | "gps"
  | "spag"
  | "friday_dictation";

export interface ClassTopicMeta {
  id: ClassRoundTopic;
  label: string;
  minYear: BlastYear;
  maxYear: BlastYear;
}

export const CLASS_TOPICS: readonly ClassTopicMeta[] = [
  { id: "blast", label: "5-Min Blast", minYear: 0, maxYear: 6 },
  { id: "times_tables", label: "Times Tables", minYear: 2, maxYear: 6 },
  { id: "quick_maths", label: "Quick Maths", minYear: 0, maxYear: 5 },
  { id: "phonics", label: "Phonics", minYear: 0, maxYear: 2 },
  { id: "spag", label: "SPaG Quick-Fire", minYear: 2, maxYear: 6 },
  { id: "friday_dictation", label: "Friday Dictation", minYear: 2, maxYear: 6 },
  { id: "gps", label: "Y6 SPaG", minYear: 6, maxYear: 6 },
];

export function getTopicsForYear(year: BlastYear): ClassTopicMeta[] {
  return CLASS_TOPICS.filter((t) => year >= t.minYear && year <= t.maxYear);
}

export type GroupInputMode = "number" | "choice" | "text" | "phonics";

export interface GroupQuestionItem {
  payload: TvGroupQuestionPayload;
  rawBlast: BlastItem;
  inputMode: GroupInputMode;
  audioWordId?: string;
  audioWord?: string;
  audioUrl?: string;
}

export interface FamilyTurn {
  playerIndex: number;
  roundNumber: number;
  item: GroupQuestionItem;
}

function defaultRng(): number {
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

function getGpsExpectedAnswer(q: GpsQuestion): string {
  if (q.kind === "choice") return q.options[q.correctIndex] ?? "";
  if (q.kind === "short_text") return q.blanks[0]?.accepted[0] ?? q.explanation;
  if (q.kind === "tap_words") return q.explanation;
  return q.explanation;
}

export function blastItemToGroupQuestion(item: BlastItem, showButtons = true): GroupQuestionItem {
  if (item.kind === "times_table") {
    return {
      rawBlast: item,
      inputMode: "number",
      payload: {
        kind: "times_table",
        prompt: `${item.left} × ${item.right} =`,
        expectedAnswer: String(item.answer),
      },
    };
  }

  if (item.kind === "quick_maths") {
    return {
      rawBlast: item,
      inputMode: item.q.inputType === "choice" && item.q.choices?.length ? "choice" : "number",
      payload: {
        kind: "quick_maths",
        prompt: item.q.prompt,
        choices: item.q.choices,
        clock: item.q.clock,
        money: item.q.money,
        fraction: item.q.fraction,
        shape: item.q.shape,
        subitise: item.q.subitise,
        tenFrame: item.q.tenFrame,
        partWhole: item.q.partWhole,
        numberLine: item.q.numberLine,
        barModel: item.q.barModel,
        scale: item.q.scale,
        timetable: item.q.timetable,
        shape3d: item.q.shape3d,
        angle: item.q.angle,
        coords: item.q.coords,
        chart: item.q.chart,
        expectedAnswer: item.q.answer,
      },
    };
  }

  if (item.kind === "phonics") {
    return {
      rawBlast: item,
      inputMode: "phonics",
      audioUrl: item.word.audioUrl,
      payload: {
        kind: "phonics",
        prompt: item.word.isAlien ? "Read this alien word" : "Read this real word",
        phonicsWord: {
          word: item.word.word,
          graphemes: item.word.graphemes,
          isAlien: item.word.isAlien,
          alienVariant: item.word.alienVariant,
          showButtons,
        },
        expectedAnswer: item.word.word,
      },
    };
  }

  if (item.kind === "spelling") {
    return {
      rawBlast: item,
      inputMode: "text",
      audioWordId: item.entry.id,
      audioWord: item.entry.word,
      payload: {
        kind: "spelling",
        prompt: "Spell the missing word",
        sentenceWithBlank: item.entry.sentence,
        expectedAnswer: item.entry.word,
      },
    };
  }

  if (item.kind === "y6_maths") {
    const isChoice = item.q.inputType === "choice" && Boolean(item.q.choices?.length);
    return {
      rawBlast: item,
      inputMode: isChoice ? "choice" : "text",
      payload: {
        kind: "y6_maths",
        prompt: item.q.prompt,
        choices: isChoice ? item.q.choices : undefined,
        diagram: item.q.diagram,
        expectedAnswer: item.q.acceptedAnswers[0] ?? "",
        explanation: item.q.explanation,
      },
    };
  }

  // y6_gps
  const gpsQ = item.q;
  const isChoice = gpsQ.kind === "choice";
  return {
    rawBlast: item,
    inputMode: isChoice ? "choice" : "text",
    payload: {
      kind: "y6_gps",
      prompt: gpsQ.prompt,
      context: "context" in gpsQ ? gpsQ.context : undefined,
      choices: gpsQ.kind === "choice" ? gpsQ.options : undefined,
      expectedAnswer: getGpsExpectedAnswer(gpsQ),
      explanation: gpsQ.explanation,
    },
  };
}

export function buildFamilyTurnQueue(
  players: readonly FamilyPlayerConfig[],
  turnsPerPlayer: number,
  rng: () => number = defaultRng
): FamilyTurn[] {
  const safePlayers = players.slice(0, MAX_FAMILY_PLAYERS);
  const pools = new Map<string, BlastItem[]>();

  const nextForPlayer = (player: FamilyPlayerConfig): BlastItem => {
    const existing = pools.get(player.id) ?? [];
    if (existing.length === 0) {
      const fresh = shuffle(buildDailyBlast(player.year, rng), rng);
      pools.set(player.id, fresh);
      return fresh.pop() as BlastItem;
    }
    return existing.pop() as BlastItem;
  };

  const turns: FamilyTurn[] = [];
  for (let round = 1; round <= turnsPerPlayer; round += 1) {
    for (let playerIndex = 0; playerIndex < safePlayers.length; playerIndex += 1) {
      const player = safePlayers[playerIndex];
      turns.push({
        playerIndex,
        roundNumber: round,
        item: blastItemToGroupQuestion(nextForPlayer(player), true),
      });
    }
  }
  return turns;
}

export function buildClassRoundQuestions(
  year: BlastYear,
  topic: ClassRoundTopic,
  count: number,
  rng: () => number = defaultRng
): GroupQuestionItem[] {
  const target = Math.max(1, Math.min(20, count));

  if (topic === "blast") {
    const collected: BlastItem[] = [];
    while (collected.length < target) {
      collected.push(...shuffle(buildDailyBlast(year, rng), rng));
    }
    return collected.slice(0, target).map((item) => blastItemToGroupQuestion(item, true));
  }

  if (topic === "times_tables") {
    const tables =
      year <= 2 ? [2, 5, 10] : year === 3 ? [2, 3, 4, 5, 8, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const seen = new Set<string>();
    const out: GroupQuestionItem[] = [];
    let guard = 0;
    while (out.length < target && guard < 200) {
      guard += 1;
      const left = tables[Math.floor(rng() * tables.length)];
      const right = 2 + Math.floor(rng() * 11);
      const key = `${left}x${right}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(blastItemToGroupQuestion({ kind: "times_table", left, right, answer: left * right }));
    }
    return out;
  }

  if (topic === "quick_maths") {
    if (year >= 5) {
      return generateArithmeticByDomain(["operations", "fractions", "decimals", "place_value"], target, rng).map(
        (q) => blastItemToGroupQuestion({ kind: "y6_maths", q })
      );
    }
    return generateYearQuickMaths(year as 0 | 1 | 2 | 3 | 4, "mixed", target, rng).map((q) =>
      blastItemToGroupQuestion({ kind: "quick_maths", q })
    );
  }

  if (topic === "phonics") {
    const pool =
      year === 0
        ? [...PHASE_2_WORDS, ...PHASE_3_WORDS, ...PHASE_4_WORDS].map((w) => ({
            word: w.word,
            graphemes: w.graphemes,
            isAlien: false,
            phase: w.phase,
            audioUrl: w.audioUrl,
          }))
        : year === 1
          ? [...PHASE_5_WORDS.map((w) => ({ word: w.word, graphemes: w.graphemes, isAlien: false, phase: w.phase, audioUrl: w.audioUrl })), ...PHONICS_2025, ...PHONICS_2024]
          : PHASE_6_FLUENCY_WORDS.map((w) => ({
              word: w.word,
              graphemes: w.graphemes,
              isAlien: false,
              phase: w.phase,
              audioUrl: w.audioUrl,
            }));
    return shuffle(pool, rng)
      .slice(0, target)
      .map((word) => blastItemToGroupQuestion({ kind: "phonics", word }));
  }

  if (topic === "spag" && year >= 2 && year <= 5) {
    return generateYearSpag(year as SpagYear, "mixed", target, rng).map((sq, idx) => ({
      rawBlast: {
        kind: "y6_gps",
        q: {
          id: sq.id,
          number: idx + 1,
          source: "Practice Generator",
          domain: "G1",
          kind: "choice",
          prompt: sq.prompt,
          context: sq.sentence,
          options: sq.choices,
          correctIndex: Math.max(0, sq.choices.indexOf(sq.answer)),
          marks: 1,
          explanation: sq.explanation,
        },
      },
      inputMode: "choice",
      payload: {
        kind: "y6_gps",
        prompt: sq.prompt,
        context: sq.sentence,
        choices: sq.choices,
        expectedAnswer: sq.answer,
        explanation: sq.explanation,
      },
    }));
  }

  if (topic === "friday_dictation" && year >= 2) {
    const saved = typeof window !== "undefined" ? loadFridayList(year) : null;
    const pool =
      saved && saved.items.length > 0
        ? saved.items.map((it) => ({
            id: `fri-${it.word}`,
            word: it.word,
            year: year as YearLevel,
            sentence: it.sentence || `Write the word _____.`,
            clue: "Friday spelling dictation",
            palette: "sky" as const,
            alt: "Friday spelling word",
          }))
        : shuffle(WORDS_BY_YEAR[year as YearLevel], rng);
    return pool.slice(0, target).map((entry) =>
      blastItemToGroupQuestion({ kind: "spelling", entry, year: year as YearLevel })
    );
  }

  // gps (Y6) — prefer choice + short_text so reveal reads crisply on a whiteboard.
  const gpsBank = generateGpsPractice("mixed", Math.max(target * 2, 16), rng);
  const crisp = gpsBank.filter((q) => q.kind === "choice" || q.kind === "short_text");
  const chosen = (crisp.length >= target ? crisp : gpsBank).slice(0, target);
  return chosen.map((q) => blastItemToGroupQuestion({ kind: "y6_gps", q }));
}

export function checkGroupAnswer(
  item: GroupQuestionItem,
  userInput: string,
  choiceIndex?: number
): { correct: boolean; expectedAnswer: string; explanation?: string } {
  const raw = item.rawBlast;
  const trimmed = userInput.trim();

  if (raw.kind === "times_table") {
    const expected = String(raw.answer);
    return { correct: trimmed === expected, expectedAnswer: expected };
  }

  if (raw.kind === "quick_maths") {
    const expected = raw.q.answer;
    return {
      correct: trimmed.toLowerCase() === expected.trim().toLowerCase(),
      expectedAnswer: expected,
    };
  }

  if (raw.kind === "spelling") {
    const expected = raw.entry.word;
    const ok = trimmed.toLowerCase() === expected.toLowerCase();
    return {
      correct: ok,
      expectedAnswer: expected,
      explanation: ok ? undefined : `Correct spelling: ${expected}`,
    };
  }

  if (raw.kind === "phonics") {
    const ok = trimmed === "ok" || trimmed.toLowerCase() === raw.word.word.toLowerCase();
    return { correct: ok, expectedAnswer: raw.word.word };
  }

  if (raw.kind === "y6_maths") {
    const res = checkY6Answer(raw.q, trimmed, raw.q.choices ? [trimmed] : []);
    const hint = res.correct
      ? raw.q.explanation
      : (diagnoseY6Mistake(raw.q, trimmed, raw.q.choices ? [trimmed] : []) ?? raw.q.explanation);
    return {
      correct: res.correct,
      expectedAnswer: raw.q.acceptedAnswers[0] ?? "",
      explanation: hint,
    };
  }

  // y6_gps
  const draft =
    raw.q.kind === "choice"
      ? { choiceIndex: choiceIndex ?? raw.q.options.indexOf(trimmed) }
      : { texts: [trimmed] };
  const res = checkGpsAnswer(raw.q, draft);
  const hint = res.correct ? raw.q.explanation : (diagnoseGpsMistake(raw.q, draft) ?? raw.q.explanation);
  return {
    correct: res.correct,
    expectedAnswer: getGpsExpectedAnswer(raw.q),
    explanation: hint,
  };
}

export function getYearMetaForPlayer(year: BlastYear) {
  return BLAST_YEAR_META[year];
}
