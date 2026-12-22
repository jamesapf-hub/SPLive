export type SeasonalThemeId =
  | "stargazing"
  | "lanterns"
  | "spring"
  | "meadow"
  | "sunshine"
  | "sports"
  | "seaside"
  | "explorer"
  | "backtoschool"
  | "halloween"
  | "sparklers"
  | "winter"
  | "none";

export type SeasonalThemePref = "auto" | SeasonalThemeId;

export type ActiveSeasonalThemeId = Exclude<SeasonalThemeId, "none">;

export interface SeasonalThemeMeta {
  id: ActiveSeasonalThemeId;
  month: number;
  monthShort: string;
  name: string;
  emoji: string;
}

export const SEASONAL_THEMES: readonly SeasonalThemeMeta[] = [
  { id: "stargazing", month: 0, monthShort: "Jan", name: "Stargazing", emoji: "🌟" },
  { id: "lanterns", month: 1, monthShort: "Feb", name: "Cosy Lanterns", emoji: "🏮" },
  { id: "spring", month: 2, monthShort: "Mar", name: "Spring Blossoms", emoji: "🌸" },
  { id: "meadow", month: 3, monthShort: "Apr", name: "Spring Meadow", emoji: "🦋" },
  { id: "sunshine", month: 4, monthShort: "May", name: "Sunshine & Bees", emoji: "🐝" },
  { id: "sports", month: 5, monthShort: "Jun", name: "Sports Day", emoji: "🏅" },
  { id: "seaside", month: 6, monthShort: "Jul", name: "Seaside", emoji: "🏖️" },
  { id: "explorer", month: 7, monthShort: "Aug", name: "Summer Camp", emoji: "⛺" },
  { id: "backtoschool", month: 8, monthShort: "Sep", name: "Back to School", emoji: "✏️" },
  { id: "halloween", month: 9, monthShort: "Oct", name: "Halloween", emoji: "🎃" },
  { id: "sparklers", month: 10, monthShort: "Nov", name: "Sparkler Night", emoji: "🎆" },
  { id: "winter", month: 11, monthShort: "Dec", name: "Winter Wonderland", emoji: "⛄" },
] as const;

export const MONTH_TO_SEASON: readonly ActiveSeasonalThemeId[] = [
  "stargazing",
  "lanterns",
  "spring",
  "meadow",
  "sunshine",
  "sports",
  "seaside",
  "explorer",
  "backtoschool",
  "halloween",
  "sparklers",
  "winter",
] as const;

const THEME_BY_ID = new Map<ActiveSeasonalThemeId, SeasonalThemeMeta>(
  SEASONAL_THEMES.map((meta) => [meta.id, meta])
);

const VALID_THEME_IDS = new Set<string>([...MONTH_TO_SEASON, "none"]);

export const LEGACY_SEASON_ALIASES: Record<string, SeasonalThemeId> = {
  christmas: "winter",
};

export function normalizeSeasonalId(raw: string | null | undefined): SeasonalThemeId | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (!key) return null;
  if (key in LEGACY_SEASON_ALIASES) {
    return LEGACY_SEASON_ALIASES[key];
  }
  return VALID_THEME_IDS.has(key) ? (key as SeasonalThemeId) : null;
}

export function normalizeSeasonalPref(raw: string | null | undefined): SeasonalThemePref | null {
  if (!raw) return null;
  const key = raw.trim().toLowerCase();
  if (key === "auto") return "auto";
  return normalizeSeasonalId(key);
}

export function getSeasonalThemeMeta(id: SeasonalThemeId): SeasonalThemeMeta | null {
  if (id === "none") return null;
  return THEME_BY_ID.get(id) ?? null;
}
