export type ExploreSubject = "science" | "geography" | "history" | "languages";
export type ExploreStage = "ks1" | "ks2";
export type LanguageChoice = "french" | "spanish";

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
  language?: LanguageChoice;
  prompt: string;
  choices: string[];
  answer: string;
  explanation: string;
  visual?: ExploreVisualSpec;
  speakText?: string;
  speakLang?: "fr-FR" | "es-ES" | "en-GB";
}
