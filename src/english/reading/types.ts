import type { PrimaryYear } from "../../shared/yearMeta";

export type ReadingDomain = "2a" | "2b" | "2c" | "2d" | "2e";

export type ReadingCategory = "classic" | "fiction" | "non_fiction";

export const READING_DOMAIN_META: Record<ReadingDomain, { label: string; color: string }> = {
  "2a": { label: "2a: Vocabulary", color: "#9333EA" },
  "2b": { label: "2b: Retrieval", color: "#0284C7" },
  "2c": { label: "2c: Summarise", color: "#D97706" },
  "2d": { label: "2d: Inference", color: "#0D9488" },
  "2e": { label: "2e: Prediction", color: "#E11D48" },
};

const KS1_DOMAIN_LABELS: Record<ReadingDomain, string> = {
  "2a": "Word Hunt",
  "2b": "Find It",
  "2c": "Story Order",
  "2d": "Clue Detective",
  "2e": "What Next?",
};

export function getReadingDomainMeta(
  domain: ReadingDomain,
  year: PrimaryYear
): { label: string; color: string } {
  const base = READING_DOMAIN_META[domain];
  if (year <= 2) {
    return { label: KS1_DOMAIN_LABELS[domain], color: base.color };
  }
  return base;
}

export const READING_CATEGORY_META: Record<ReadingCategory, { label: string }> = {
  classic: { label: "Classic Books" },
  non_fiction: { label: "Non-Fiction" },
  fiction: { label: "Short Stories" },
};

export interface ReadingChoiceQ {
  id: string;
  domain: ReadingDomain;
  kind: "choice";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ReadingFindWordQ {
  id: string;
  domain: ReadingDomain;
  kind: "find_word";
  prompt: string;
  /** Exact word index inside `passage.text.split(/\s+/)` */
  correctTokenIndex: number;
  /** Clean lowercase word matched regardless of punctuation */
  targetWord?: string;
  explanation: string;
}

export interface ReadingTrueFalseQ {
  id: string;
  domain: ReadingDomain;
  kind: "true_false";
  prompt: string;
  statements: Array<{ text: string; answer: boolean }>;
  explanation: string;
}

export interface ReadingYesNoQ {
  id: string;
  domain: ReadingDomain;
  kind: "yes_no";
  /** Optional standalone sentence (e.g. Year 1 Silly Sentences) shown in the passage box */
  sentence?: string;
  prompt: string;
  answer: boolean;
  explanation: string;
}

export type ReadingQuestion = ReadingChoiceQ | ReadingFindWordQ | ReadingTrueFalseQ | ReadingYesNoQ;

export interface ReadingPassage {
  id: string;
  year: PrimaryYear;
  title: string;
  icon?: string;
  genre: "Fiction" | "Non-fiction";
  category: ReadingCategory;
  bookTitle?: string;
  author?: string;
  yearPublished?: number;
  text: string;
  questions: ReadingQuestion[];
}

export function cleanReadingToken(token: string): string {
  return token.replace(/^[^a-zA-Z0-9'-]+|[^a-zA-Z0-9'-]+$/g, "").toLowerCase();
}

export function findWordTokenIndex(text: string, word: string): number {
  const target = word.toLowerCase();
  const tokens = text.split(/\s+/);
  const idx = tokens.findIndex((tok) => cleanReadingToken(tok) === target);
  if (idx === -1) {
    throw new Error(`Reading target word "${word}" not found in passage.`);
  }
  return idx;
}
