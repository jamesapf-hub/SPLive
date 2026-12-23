export type SpagYear = 2 | 3 | 4 | 5;

export type SpagTopic =
  | "mixed"
  | "word_classes"
  | "punctuation"
  | "tenses_clauses"
  | "homophones"
  | "cew_affixes";

export interface SpagTopicMeta {
  id: SpagTopic;
  label: string;
}

export const SPAG_TOPICS: SpagTopicMeta[] = [
  { id: "mixed", label: "Mixed (10)" },
  { id: "word_classes", label: "Word Classes" },
  { id: "punctuation", label: "Punctuation" },
  { id: "tenses_clauses", label: "Tenses & Clauses" },
  { id: "homophones", label: "Homophones" },
  { id: "cew_affixes", label: "Prefixes & Suffixes" },
];

export interface SpagQuestion {
  id: string;
  year: SpagYear | 1;
  topic: Exclude<SpagTopic, "mixed">;
  prompt: string;
  sentence?: string;
  choices: string[];
  answer: string;
  explanation: string;
  audioText?: string;
}
