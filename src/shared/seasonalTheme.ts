import { buildLightsMarkup } from "./seasonal/garlands";
import { startParticles, stopParticles } from "./seasonal/particles";
import {
  MONTH_TO_SEASON,
  normalizeSeasonalId,
  normalizeSeasonalPref,
  type ActiveSeasonalThemeId,
  type SeasonalThemeId,
  type SeasonalThemePref,
} from "./seasonal/types";

export {
  LEGACY_SEASON_ALIASES,
  MONTH_TO_SEASON,
  SEASONAL_THEMES,
  getSeasonalThemeMeta,
  normalizeSeasonalId,
  normalizeSeasonalPref,
  type ActiveSeasonalThemeId,
  type SeasonalThemeId,
  type SeasonalThemeMeta,
  type SeasonalThemePref,
} from "./seasonal/types";
export { buildLightsMarkup } from "./seasonal/garlands";

export const SEASONAL_STORAGE_KEY = "learn_seasonal_theme_v1";

/** Detect the seasonal theme for a given local date (full 12-month UK primary calendar). */
export function detectSeasonForDate(date = new Date()): ActiveSeasonalThemeId {
  return MONTH_TO_SEASON[date.getMonth()];
}

export function loadSeasonalPref(): SeasonalThemePref {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(SEASONAL_STORAGE_KEY);
    const normalized = normalizeSeasonalPref(raw);
    if (normalized === "none") return "none";
    // Auto-migrate legacy manual theme pins (e.g. "spring", "halloween", "christmas")
    // from the old 5-button picker so returning users receive the 12-month auto calendar.
    if (raw && raw !== "auto") {
      window.localStorage.setItem(SEASONAL_STORAGE_KEY, "auto");
    }
    return "auto";
  } catch {
    return "auto";
  }
}

export function saveSeasonalPref(pref: SeasonalThemePref): void {
  if (typeof window === "undefined") return;
  try {
    const normalized = normalizeSeasonalPref(pref) ?? "auto";
    window.localStorage.setItem(SEASONAL_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage errors.
  }
}

/** Optional non-persisted URL preview override (e.g. `?theme=sparklers` or `?theme=none`). */
export function getPreviewThemeFromSearch(search?: string): SeasonalThemeId | null {
  const rawSearch = search !== undefined ? search : typeof window !== "undefined" ? window.location.search : "";
  if (!rawSearch) return null;
  const value = new URLSearchParams(rawSearch).get("theme");
  return normalizeSeasonalId(value);
}

export function resolveSeasonalTheme(
  pref: SeasonalThemePref = loadSeasonalPref(),
  date = new Date(),
  search?: string
): SeasonalThemeId {
  const preview = getPreviewThemeFromSearch(search);
  if (preview !== null) return preview;
  const normalized = normalizeSeasonalPref(pref) ?? "auto";
  return normalized === "auto" ? detectSeasonForDate(date) : normalized;
}

const LIGHTS_ID = "seasonal-lights";
const CANVAS_ID = "seasonal-canvas";

let activeTheme: SeasonalThemeId | null = null;

export function applySeasonalTheme(pref: SeasonalThemePref = loadSeasonalPref()): SeasonalThemeId {
  const theme = resolveSeasonalTheme(pref);
  if (typeof document === "undefined" || !document.body) return theme;

  document.body.dataset.season = theme;

  if (theme === activeTheme && (theme === "none" || document.getElementById(LIGHTS_ID))) {
    return theme;
  }
  activeTheme = theme;

  let lightsEl = document.getElementById(LIGHTS_ID);
  let canvasEl = document.getElementById(CANVAS_ID) as HTMLCanvasElement | null;

  if (theme === "none") {
    stopParticles();
    lightsEl?.remove();
    canvasEl?.remove();
    return theme;
  }

  if (!lightsEl) {
    lightsEl = document.createElement("div");
    lightsEl.id = LIGHTS_ID;
    lightsEl.setAttribute("aria-hidden", "true");
    document.body.prepend(lightsEl);
  }
  lightsEl.innerHTML = buildLightsMarkup(theme);

  if (!canvasEl) {
    canvasEl = document.createElement("canvas");
    canvasEl.id = CANVAS_ID;
    canvasEl.setAttribute("aria-hidden", "true");
    document.body.append(canvasEl);
  }
  startParticles(canvasEl, theme);

  return theme;
}

export function initSeasonalTheme(): void {
  if (typeof document === "undefined") return;
  const run = () => {
    applySeasonalTheme();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }
}
