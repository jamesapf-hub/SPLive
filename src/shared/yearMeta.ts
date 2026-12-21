export type PrimaryYear = 1 | 2 | 3 | 4 | 5 | 6;
export type SchoolYear = 0 | PrimaryYear;

export const PRIMARY_YEARS: PrimaryYear[] = [1, 2, 3, 4, 5, 6];
export const ALL_SCHOOL_YEARS: SchoolYear[] = [0, 1, 2, 3, 4, 5, 6];

export interface YearThemeMeta {
  label: string;
  accent: string;
  dark: string;
  bg: string;
  border: string;
}

export const YEAR_THEME: Record<SchoolYear, YearThemeMeta> = {
  0: { label: "Reception", accent: "#0891B2", dark: "#0E7490", bg: "#ECFEFF", border: "#A5F3FC" },
  1: { label: "Year 1", accent: "#EA580C", dark: "#C2410C", bg: "#FFF7ED", border: "#FED7AA" },
  2: { label: "Year 2", accent: "#D97706", dark: "#B45309", bg: "#FFFBEB", border: "#FDE68A" },
  3: { label: "Year 3", accent: "#2563EB", dark: "#1D4ED8", bg: "#EFF6FF", border: "#BFDBFE" },
  4: { label: "Year 4", accent: "#059669", dark: "#047857", bg: "#ECFDF5", border: "#A7F3D0" },
  5: { label: "Year 5", accent: "#7C3AED", dark: "#6D28D9", bg: "#F5F3FF", border: "#DDD6FE" },
  6: { label: "Year 6", accent: "#E11D48", dark: "#BE123C", bg: "#FFF1F2", border: "#FECDD3" },
};

export function getYearLabel(year: SchoolYear): string {
  return YEAR_THEME[year].label;
}

export const TONAL_BTN_SHADOW =
  "0 4px 0 rgba(15, 23, 42, 0.24), 0 10px 22px rgba(15, 23, 42, 0.14)";
