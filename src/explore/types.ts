export type ExploreSubject = "science" | "geography" | "history" | "languages";
export type ExploreStage = "ks1" | "ks2";
export type LanguageChoice = "french" | "spanish";

export type ExploreTopicId =
  | "sci_eyfs_world"
  | "sci_plants_animals"
  | "sci_materials"
  | "sci_rocks_light"
  | "sci_magnets"
  | "sci_circuits"
  | "sci_states"
  | "sci_body_space"
  | "sci_evolution"
  | "geo_eyfs_places"
  | "geo_uk_world"
  | "geo_weather_water"
  | "geo_volcanoes_earth"
  | "geo_compass_maps"
  | "geo_biomes_world"
  | "his_eyfs_past"
  | "his_ks1_events"
  | "his_ancient_worlds"
  | "his_romans_vikings"
  | "his_tudors_victorians"
  | "lang_french"
  | "lang_spanish";

export interface ExploreVisualSpec {
  circuit?: "bulb" | "cell" | "switch_open" | "switch_closed" | "buzzer" | "motor";
  particles?: "solid" | "liquid" | "gas";
  magnets?: "attract" | "repel";
  compass?: "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";
  osSymbol?: "church_tower" | "campsite" | "footpath" | "picnic" | "station" | "forest";
  timelineEra?: string;
}

export interface ExploreQuestion {
  id: string;
  subject: ExploreSubject;
  stage: ExploreStage;
  topic: ExploreTopicId;
  years?: readonly number[];
  language?: LanguageChoice;
  prompt: string;
  choices: string[];
  answer: string;
  explanation: string;
  visual?: ExploreVisualSpec;
  speakText?: string;
  speakLang?: "fr-FR" | "es-ES" | "en-GB";
}
