import type { ExploreSubject, ExploreTopicId, LanguageChoice } from "./types";

export interface ExploreTopicMeta {
  id: ExploreTopicId;
  subject: ExploreSubject;
  label: string;
  shortLabel: string;
  description: string;
  stageBand: "ks1" | "ks2" | "all";
  defaultYears: readonly number[];
}

export const EXPLORE_TOPICS: readonly ExploreTopicMeta[] = [
  {
    id: "sci_plants_animals",
    subject: "science",
    label: "Plants, Animals & Habitats",
    shortLabel: "Plants & Animals",
    description: "Plant parts, animal groups, food needs & evergreen trees.",
    stageBand: "all",
    defaultYears: [0, 1, 2, 3, 4],
  },
  {
    id: "sci_materials",
    subject: "science",
    label: "Everyday Materials",
    shortLabel: "Materials",
    description: "Transparent, waterproof, absorbent, stretchy & rigid properties.",
    stageBand: "all",
    defaultYears: [0, 1, 2, 5],
  },
  {
    id: "sci_magnets",
    subject: "science",
    label: "Magnets & Forces",
    shortLabel: "Magnets & Forces",
    description: "Attract vs repel poles, magnetic metals & friction.",
    stageBand: "ks2",
    defaultYears: [3, 5],
  },
  {
    id: "sci_circuits",
    subject: "science",
    label: "Electrical Circuits",
    shortLabel: "Circuits",
    description: "Bulbs, cells, open/closed switches, buzzers & motors.",
    stageBand: "ks2",
    defaultYears: [4, 6],
  },
  {
    id: "sci_states",
    subject: "science",
    label: "States of Matter",
    shortLabel: "States of Matter",
    description: "Solid, liquid & gas particles plus melting/evaporation.",
    stageBand: "ks2",
    defaultYears: [4, 5],
  },
  {
    id: "sci_body_space",
    subject: "science",
    label: "Human Body, Food Chains & Space",
    shortLabel: "Body & Space",
    description: "Heart, organs, producers, planets & solar system.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "geo_uk_world",
    subject: "geography",
    label: "UK Capitals, Continents & Oceans",
    shortLabel: "UK & World",
    description: "UK countries & capitals, 7 continents, oceans & Equator.",
    stageBand: "all",
    defaultYears: [0, 1, 2, 3],
  },
  {
    id: "geo_weather_water",
    subject: "geography",
    label: "Seasons, Weather & Water Cycle",
    shortLabel: "Weather & Water",
    description: "UK seasons, hot/cold climates, evaporation & precipitation.",
    stageBand: "all",
    defaultYears: [0, 1, 2, 4, 5],
  },
  {
    id: "geo_compass_maps",
    subject: "geography",
    label: "Compass Points & OS Maps",
    shortLabel: "Maps & Compass",
    description: "8-point compass directions & Ordnance Survey map symbols.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "his_ks1_events",
    subject: "history",
    label: "Great Fire, Significant People & Past",
    shortLabel: "Significant Events",
    description: "Great Fire of London, Florence Nightingale, Moon landing & more.",
    stageBand: "ks1",
    defaultYears: [0, 1, 2],
  },
  {
    id: "his_romans_vikings",
    subject: "history",
    label: "Romans, Anglo-Saxons & Vikings",
    shortLabel: "Romans & Vikings",
    description: "Boudica, Hadrian's Wall, Lindisfarne & Battle of Hastings.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5],
  },
  {
    id: "his_tudors_victorians",
    subject: "history",
    label: "British Timeline, Tudors & Victorians",
    shortLabel: "Tudors & Victorians",
    description: "Chronology gaps from Stone Age through Tudors, Victorians & WWII.",
    stageBand: "ks2",
    defaultYears: [4, 5, 6],
  },
  {
    id: "lang_french",
    subject: "languages",
    label: "French (KS2)",
    shortLabel: "French",
    description: "Greetings, numbers, colours, days & food with spoken audio.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "lang_spanish",
    subject: "languages",
    label: "Spanish (KS2)",
    shortLabel: "Spanish",
    description: "Greetings, numbers, colours, days & food with spoken audio.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
];

export const VALID_TOPIC_IDS = new Set<ExploreTopicId>(EXPLORE_TOPICS.map((t) => t.id));

export const ALL_YEAR_KEYS = ["0", "1", "2", "3", "4", "5", "6"] as const;

export interface YearCurriculumConfig {
  exploreEnabled: boolean;
  elevenPlusEnabled: boolean;
  ks1MocksEnabled: boolean;
  exploreTopics: ExploreTopicId[];
  defaultLanguage: LanguageChoice;
}

export type SchoolCurriculumMap = Record<string, YearCurriculumConfig>;

export function getDefaultYearCurriculum(year: number): YearCurriculumConfig {
  const safeYear = Math.min(6, Math.max(0, Math.round(year)));
  return {
    exploreEnabled: true,
    elevenPlusEnabled: safeYear >= 5,
    ks1MocksEnabled: safeYear === 2,
    exploreTopics: EXPLORE_TOPICS.filter((t) => t.defaultYears.includes(safeYear)).map((t) => t.id),
    defaultLanguage: "french",
  };
}

export function cloneDefaultCurriculum(): SchoolCurriculumMap {
  const out: SchoolCurriculumMap = {};
  for (const key of ALL_YEAR_KEYS) {
    out[key] = getDefaultYearCurriculum(Number(key));
  }
  return out;
}

export function normalizeCurriculum(raw: unknown): SchoolCurriculumMap {
  const base = cloneDefaultCurriculum();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const obj = raw as Record<string, unknown>;

  for (const key of ALL_YEAR_KEYS) {
    const entry = obj[key];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const item = entry as Record<string, unknown>;
    const defaults = base[key];

    const exploreTopics: ExploreTopicId[] = Array.isArray(item.exploreTopics)
      ? Array.from(
          new Set(
            item.exploreTopics.filter(
              (id): id is ExploreTopicId =>
                typeof id === "string" && VALID_TOPIC_IDS.has(id as ExploreTopicId)
            )
          )
        )
      : [...defaults.exploreTopics];

    base[key] = {
      exploreEnabled: typeof item.exploreEnabled === "boolean" ? item.exploreEnabled : defaults.exploreEnabled,
      elevenPlusEnabled:
        typeof item.elevenPlusEnabled === "boolean" ? item.elevenPlusEnabled : defaults.elevenPlusEnabled,
      ks1MocksEnabled:
        typeof item.ks1MocksEnabled === "boolean" ? item.ks1MocksEnabled : defaults.ks1MocksEnabled,
      exploreTopics,
      defaultLanguage:
        item.defaultLanguage === "french" || item.defaultLanguage === "spanish"
          ? item.defaultLanguage
          : defaults.defaultLanguage,
    };
  }

  return base;
}

export function getYearCurriculum(
  map: SchoolCurriculumMap | null | undefined,
  year: number
): YearCurriculumConfig {
  const key = String(Math.min(6, Math.max(0, Math.round(year))));
  const found = map?.[key];
  if (!found) return getDefaultYearCurriculum(Number(key));
  return found;
}
