import type { YearLevel } from "../data";
import type { MasteryStore } from "./game";

const SOUND_KEY = "learn_words_sound_v1";
const SHOW_PIC_KEY = "learn_words_show_pic_v1";

export function masteryStorageKey(year: YearLevel): string {
  return `learn_words_y${year}_progress_v1`;
}

export function loadMastery(year: YearLevel): MasteryStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(masteryStorageKey(year));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as MasteryStore;
  } catch {
    return {};
  }
}

export function saveMastery(year: YearLevel, store: MasteryStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(masteryStorageKey(year), JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}

export function loadSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_KEY);
    if (raw === null) return true;
    return raw !== "false";
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // Ignore storage errors cleanly.
  }
}

export function loadShowPicture(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SHOW_PIC_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveShowPicture(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SHOW_PIC_KEY, String(enabled));
  } catch {
    // Ignore storage errors cleanly.
  }
}
