import type { WordEntry, YearLevel, YearMeta } from "./types";
import { YEAR_2_WORDS } from "./wordsYear2";
import { YEAR_3_WORDS } from "./wordsYear3";
import { YEAR_4_WORDS } from "./wordsYear4";
import { YEAR_5_WORDS } from "./wordsYear5";
import { YEAR_6_WORDS } from "./wordsYear6";

export type { ArtPalette, WordEntry, YearLevel, YearMeta } from "./types";

export const WORDS_BY_YEAR: Record<YearLevel, WordEntry[]> = {
  2: YEAR_2_WORDS,
  3: YEAR_3_WORDS,
  4: YEAR_4_WORDS,
  5: YEAR_5_WORDS,
  6: YEAR_6_WORDS,
};

export const ALL_WORDS: WordEntry[] = [
  ...YEAR_2_WORDS,
  ...YEAR_3_WORDS,
  ...YEAR_4_WORDS,
  ...YEAR_5_WORDS,
  ...YEAR_6_WORDS,
];

export const YEAR_META: YearMeta[] = [
  {
    year: 2,
    label: "Year 2",
    ages: "Ages 6–7",
    subtitle: "Common exception words",
    accent: "#D97706",
    bg: "#FFFBEB",
    border: "#FDE68A",
  },
  {
    year: 3,
    label: "Year 3",
    ages: "Ages 7–8",
    subtitle: "Core starter set",
    accent: "#2563EB",
    bg: "#EFF6FF",
    border: "#BFDBFE",
  },
  {
    year: 4,
    label: "Year 4",
    ages: "Ages 8–9",
    subtitle: "Lower KS2 pack",
    accent: "#059669",
    bg: "#ECFDF5",
    border: "#A7F3D0",
  },
  {
    year: 5,
    label: "Year 5",
    ages: "Ages 9–10",
    subtitle: "Upper KS2 start",
    accent: "#7C3AED",
    bg: "#F5F3FF",
    border: "#DDD6FE",
  },
  {
    year: 6,
    label: "Year 6",
    ages: "Ages 10–11",
    subtitle: "SATs challenge",
    accent: "#E11D48",
    bg: "#FFF1F2",
    border: "#FECDD3",
  },
];
