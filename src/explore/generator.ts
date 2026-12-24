import { pickSmartQuestions } from "../shared/questionHistory";
import { GEOGRAPHY_QUESTIONS } from "./geographyData";
import { HISTORY_QUESTIONS } from "./historyData";
import { LANGUAGES_QUESTIONS } from "./languagesData";
import { SCIENCE_QUESTIONS } from "./scienceData";
import type {
  ExploreQuestion,
  ExploreStage,
  ExploreSubject,
  ExploreTopicId,
  LanguageChoice,
} from "./types";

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

export function generateExploreQuestions(
  subject: ExploreSubject,
  stage: ExploreStage | "all" = "all",
  language: LanguageChoice = "french",
  count = 8,
  rng: () => number = cryptoRng,
  allowedTopics?: readonly ExploreTopicId[],
  year?: number,
  historyBucket: string | null = null
): ExploreQuestion[] {
  let pool: ExploreQuestion[];
  if (subject === "science") pool = SCIENCE_QUESTIONS;
  else if (subject === "geography") pool = GEOGRAPHY_QUESTIONS;
  else if (subject === "history") pool = HISTORY_QUESTIONS;
  else pool = LANGUAGES_QUESTIONS.filter((q) => q.language === language);

  if (allowedTopics !== undefined) {
    if (subject === "languages") {
      const allowFrench = allowedTopics.includes("lang_french");
      const allowSpanish = allowedTopics.includes("lang_spanish");
      if (allowFrench && allowSpanish) {
        pool = LANGUAGES_QUESTIONS.filter((q) => q.language === language);
      } else if (allowFrench) {
        pool = LANGUAGES_QUESTIONS.filter((q) => q.language === "french");
      } else if (allowSpanish) {
        pool = LANGUAGES_QUESTIONS.filter((q) => q.language === "spanish");
      } else {
        pool = [];
      }
    } else {
      pool = pool.filter((q) => allowedTopics.includes(q.topic));
    }
  } else if (subject !== "languages" && stage !== "all") {
    const filtered = pool.filter((q) => q.stage === stage);
    if (filtered.length >= 4) pool = filtered;
  }

  let selected: ExploreQuestion[];
  if (year !== undefined) {
    const yearMatched = pool.filter((q) => !q.years || q.years.includes(year));
    const target = Math.min(count, pool.length);
    if (yearMatched.length >= target) {
      selected = pickSmartQuestions(yearMatched, target, (q) => q.id, historyBucket, rng);
    } else {
      const matchedIds = new Set(yearMatched.map((q) => q.id));
      const extras = pool.filter((q) => !matchedIds.has(q.id));
      selected = [
        ...pickSmartQuestions(yearMatched, yearMatched.length, (q) => q.id, historyBucket, rng),
        ...pickSmartQuestions(
          extras,
          Math.max(0, target - yearMatched.length),
          (q) => q.id,
          historyBucket,
          rng
        ),
      ];
    }
  } else {
    selected = pickSmartQuestions(pool, count, (q) => q.id, historyBucket, rng);
  }

  return selected.map((q) => ({ ...q, choices: shuffle(q.choices, rng) }));
}
