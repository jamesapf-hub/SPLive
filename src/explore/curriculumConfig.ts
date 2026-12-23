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
    id: "sci_eyfs_world",
    subject: "science",
    label: "Senses, Seasons & Baby Animals",
    shortLabel: "Our World",
    description: "5 senses, baby animals, day & night, floating/sinking & growing.",
    stageBand: "ks1",
    defaultYears: [0],
  },
  {
    id: "sci_plants_animals",
    subject: "science",
    label: "Plants, Animals & Habitats",
    shortLabel: "Plants & Animals",
    description: "Plant parts, animal groups, food needs, habitats & evergreen trees.",
    stageBand: "ks1",
    defaultYears: [1, 2],
  },
  {
    id: "sci_materials",
    subject: "science",
    label: "Materials & Changes",
    shortLabel: "Materials",
    description: "Properties of everyday materials plus dissolving & reversible changes.",
    stageBand: "all",
    defaultYears: [1, 2, 5],
  },
  {
    id: "sci_rocks_light",
    subject: "science",
    label: "Rocks, Fossils & Light",
    shortLabel: "Rocks & Light",
    description: "Sedimentary/igneous rocks, fossils, shadows, mirrors & reflection.",
    stageBand: "ks2",
    defaultYears: [3, 6],
  },
  {
    id: "sci_magnets",
    subject: "science",
    label: "Magnets & Forces",
    shortLabel: "Magnets & Forces",
    description: "Attract vs repel poles, magnetic metals, friction, gravity & air resistance.",
    stageBand: "ks2",
    defaultYears: [3, 5],
  },
  {
    id: "sci_circuits",
    subject: "science",
    label: "Electrical Circuits",
    shortLabel: "Circuits",
    description: "Bulbs, cells, open/closed switches, buzzers, motors & conductors.",
    stageBand: "ks2",
    defaultYears: [4, 6],
  },
  {
    id: "sci_states",
    subject: "science",
    label: "States of Matter & Sound",
    shortLabel: "States & Sound",
    description: "Solid, liquid & gas particles, evaporation, vibrations & pitch.",
    stageBand: "ks2",
    defaultYears: [4, 5],
  },
  {
    id: "sci_body_space",
    subject: "science",
    label: "Body, Digestion & Space",
    shortLabel: "Body & Space",
    description: "Skeletons, teeth, heart, food chains, planets & Earth's orbit.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "sci_evolution",
    subject: "science",
    label: "Evolution & Classification",
    shortLabel: "Evolution",
    description: "Darwin, fossils, adaptation, inheritance & classifying living things.",
    stageBand: "ks2",
    defaultYears: [6],
  },
  {
    id: "geo_eyfs_places",
    subject: "geography",
    label: "Places, Weather & Community",
    shortLabel: "Places Around Us",
    description: "Seasons, weather clothes, farm/city/seaside & local helpers.",
    stageBand: "ks1",
    defaultYears: [0],
  },
  {
    id: "geo_uk_world",
    subject: "geography",
    label: "UK Capitals, Continents & Oceans",
    shortLabel: "UK & World",
    description: "UK countries & capitals, 7 continents, 5 oceans, Equator & counties.",
    stageBand: "all",
    defaultYears: [1, 2, 3],
  },
  {
    id: "geo_weather_water",
    subject: "geography",
    label: "Seasons, Rivers & Water Cycle",
    shortLabel: "Weather & Water",
    description: "UK seasons, hot/cold climates, water cycle, rivers & mountains.",
    stageBand: "all",
    defaultYears: [1, 2, 4, 5],
  },
  {
    id: "geo_volcanoes_earth",
    subject: "geography",
    label: "Volcanoes & Earthquakes",
    shortLabel: "Volcanoes",
    description: "Earth's layers, tectonic plates, magma/lava & Ring of Fire.",
    stageBand: "ks2",
    defaultYears: [3, 4],
  },
  {
    id: "geo_compass_maps",
    subject: "geography",
    label: "Compass Points & OS Maps",
    shortLabel: "Maps & Compass",
    description: "8-point compass directions, OS symbols, contours & grid references.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "geo_biomes_world",
    subject: "geography",
    label: "Biomes, Time Zones & Trade",
    shortLabel: "Biomes & Trade",
    description: "Rainforests, deserts, Tropics, Prime Meridian, Fairtrade & energy.",
    stageBand: "ks2",
    defaultYears: [5, 6],
  },
  {
    id: "his_eyfs_past",
    subject: "history",
    label: "Old & New (Past & Present)",
    shortLabel: "Then & Now",
    description: "Old toys vs tablets, steam trains, castles, photos & dinosaurs.",
    stageBand: "ks1",
    defaultYears: [0],
  },
  {
    id: "his_ks1_events",
    subject: "history",
    label: "Great Fire & Significant People",
    shortLabel: "Significant Events",
    description: "Great Fire of London, Florence Nightingale, Mary Seacole & Moon landing.",
    stageBand: "ks1",
    defaultYears: [1, 2],
  },
  {
    id: "his_ancient_worlds",
    subject: "history",
    label: "Stone Age, Egypt & Ancient Greece",
    shortLabel: "Ancient Worlds",
    description: "Stone Age Britain, pyramids, pharaohs, Olympics & democracy.",
    stageBand: "ks2",
    defaultYears: [3, 5],
  },
  {
    id: "his_romans_vikings",
    subject: "history",
    label: "Romans, Anglo-Saxons & Vikings",
    shortLabel: "Romans & Vikings",
    description: "Boudica, Hadrian's Wall, Sutton Hoo, Lindisfarne & 1066.",
    stageBand: "ks2",
    defaultYears: [3, 4],
  },
  {
    id: "his_tudors_victorians",
    subject: "history",
    label: "Tudors, Victorians & Modern Britain",
    shortLabel: "Tudors to WWII",
    description: "Henry VIII, Queen Victoria, railways, WWII, Windrush & the NHS.",
    stageBand: "ks2",
    defaultYears: [4, 5, 6],
  },
  {
    id: "lang_french",
    subject: "languages",
    label: "French (KS2)",
    shortLabel: "French",
    description: "Greetings, numbers, colours, food, hobbies & phrases with audio.",
    stageBand: "ks2",
    defaultYears: [3, 4, 5, 6],
  },
  {
    id: "lang_spanish",
    subject: "languages",
    label: "Spanish (KS2)",
    shortLabel: "Spanish",
    description: "Greetings, numbers, colours, food, hobbies & phrases with audio.",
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
