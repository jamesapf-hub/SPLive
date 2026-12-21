export type GpsDomain = "G1" | "G2" | "G3" | "G4" | "G5" | "G6" | "G7";

export type GpsPracticeGroup =
  | "mixed"
  | "word_classes"
  | "clauses_tenses"
  | "punctuation"
  | "vocabulary"
  | "standard_english";

export type GpsPaperKind =
  | "paper1_setA"
  | "paper1_mock"
  | "mini_mock"
  | "paper2_setA"
  | "paper2_setB"
  | "paper2_fresh";

export type GpsSource = "Original SATs Mock" | "Practice Generator";

export interface GpsDomainMeta {
  id: GpsDomain;
  label: string;
  shortLabel: string;
  color: string;
}

export const GPS_DOMAIN_META: Record<GpsDomain, GpsDomainMeta> = {
  G1: { id: "G1", label: "G1: Word Classes", shortLabel: "Word Classes", color: "#0D9488" },
  G2: { id: "G2", label: "G2: Sentence Functions", shortLabel: "Functions", color: "#0284C7" },
  G3: { id: "G3", label: "G3: Phrases & Clauses", shortLabel: "Clauses", color: "#7C3AED" },
  G4: { id: "G4", label: "G4: Verbs & Tenses", shortLabel: "Verbs/Tenses", color: "#DB2777" },
  G5: { id: "G5", label: "G5: Punctuation", shortLabel: "Punctuation", color: "#D97706" },
  G6: { id: "G6", label: "G6: Vocabulary & Affixes", shortLabel: "Vocabulary", color: "#059669" },
  G7: { id: "G7", label: "G7: Standard English & Formality", shortLabel: "Formality", color: "#4F46E5" },
};

export const ALL_GPS_DOMAINS: GpsDomain[] = ["G1", "G2", "G3", "G4", "G5", "G6", "G7"];

export const GPS_PRACTICE_GROUPS: Array<{
  id: GpsPracticeGroup;
  label: string;
  domains: GpsDomain[];
}> = [
  { id: "mixed", label: "Mixed (10 Qs)", domains: ALL_GPS_DOMAINS },
  { id: "word_classes", label: "Word Classes", domains: ["G1"] },
  { id: "clauses_tenses", label: "Clauses & Tenses", domains: ["G2", "G3", "G4"] },
  { id: "punctuation", label: "Punctuation", domains: ["G5"] },
  { id: "vocabulary", label: "Vocab & Affixes", domains: ["G6"] },
  { id: "standard_english", label: "Standard English", domains: ["G7"] },
];

export interface GpsChoiceQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "choice";
  prompt: string;
  context?: string;
  /** Optional substring inside `context` to underline visually */
  underline?: string;
  options: string[];
  correctIndex: number;
  /** Optional per-option misconception hint (indexed matching `options`) */
  optionHints?: Record<number, string>;
  explanation: string;
  source: GpsSource;
}

export interface GpsTapWordsQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "tap_words";
  prompt: string;
  tokens: string[];
  /** Indices of `tokens` that must be selected */
  correctIndices: number[];
  /** Maximum / exact selections expected */
  selectCount: number;
  /** Optional per-word hint shown if the child taps that specific wrong token */
  wrongTokenHints?: Record<number, string>;
  explanation: string;
  source: GpsSource;
}

export interface GpsTapGapsQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "tap_gaps";
  prompt: string;
  /** Sentence tokens; tappable gaps sit between tokens (gap i is after tokens[i], or before tokens[0] if allowLeading) */
  tokens: string[];
  /** Punctuation symbol(s) dropped into selected gaps */
  symbol: string;
  /** Alternative accepted symbol label shown in button preview */
  symbolHint?: string;
  /** Gap indices (0 = before token 0, k = after token k-1) */
  correctGaps: number[];
  /** Allowed gap indices the child can tap (defaults to 1..tokens.length-1) */
  gapIndices?: number[];
  /** Optional multi-label gaps (e.g. Q40 capitals + full stops) where each gap maps to its required label */
  exactGapLabels?: Record<number, string>;
  /** Mode for Q33/Q40 style multi-symbol insertion */
  selectableSymbols?: string[];
  /** Optional per-gap wrong hint */
  wrongGapHints?: Record<number, string>;
  explanation: string;
  source: GpsSource;
}

export interface GpsMatchPairsQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "match_pairs";
  prompt: string;
  leftHeader: string;
  rightHeader: string;
  left: string[];
  right: string[];
  /** For each left index i, right[correctMap[i]] is the matching item */
  correctMap: number[];
  explanation: string;
  source: GpsSource;
}

export interface GpsClassifyRowsQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "classify_rows";
  prompt: string;
  categories: string[];
  rows: Array<{ text: string; correctCategory: number }>;
  explanation: string;
  source: GpsSource;
}

export interface GpsShortTextQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "short_text";
  prompt: string;
  context?: string;
  blanks: Array<{
    label: string;
    accepted: string[];
    placeholder?: string;
    /** Case-sensitive check for punctuation/capitalisation rewrite questions */
    caseSensitive?: boolean;
    /** Require exact punctuation match (default true for sentence rewrites) */
    requirePunctuation?: boolean;
    /** Optional hint if answer is missing apostrophe / capital / full stop */
    hintOnCaseOrPunct?: string;
  }>;
  explanation: string;
  source: GpsSource;
}

export interface GpsSelfMarkQuestion {
  id: string;
  number: number;
  marks: 1;
  domain: GpsDomain;
  kind: "self_mark";
  prompt: string;
  context?: string;
  markSchemeExamples: string[];
  explanation: string;
  source: GpsSource;
}

export type GpsQuestion =
  | GpsChoiceQuestion
  | GpsTapWordsQuestion
  | GpsTapGapsQuestion
  | GpsMatchPairsQuestion
  | GpsClassifyRowsQuestion
  | GpsShortTextQuestion
  | GpsSelfMarkQuestion;

export interface GpsDraft {
  choiceIndex?: number;
  selectedIndices?: number[];
  /** Gap index -> symbol placed there (or just selected gap indices with default symbol) */
  gapMap?: Record<number, string>;
  /** Match pairs: left index -> right index */
  pairMap?: Record<number, number>;
  /** Classify rows: row index -> category index */
  rowMap?: Record<number, number>;
  /** Short text / self-mark text values */
  texts?: string[];
}

export interface GpsAttempt {
  question: GpsQuestion;
  draft: GpsDraft;
  correct: boolean;
  marksAwarded: number;
  selfMarked?: boolean;
  mistakeHint?: string;
}

export interface GpsSpellingItem {
  number: number;
  word: string;
  sentence: string;
  domainCodes: string[];
  wordAudioUrl: string;
  sentenceAudioUrl: string;
}
