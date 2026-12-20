export type YearLevel = 2 | 3 | 4 | 5 | 6;

export type ArtPalette =
  | "sky"
  | "mint"
  | "butter"
  | "lavender"
  | "peach"
  | "rose"
  | "sage"
  | "mist";

export interface WordEntry {
  id: string;
  word: string;
  year: YearLevel;
  sentence: string;
  clue: string;
  palette: ArtPalette;
  alt: string;
}

export interface YearMeta {
  year: YearLevel;
  label: string;
  ages: string;
  subtitle: string;
  accent: string;
  bg: string;
  border: string;
}
