import { loadVoice } from "./voice";

export const A11Y_STORAGE_KEY = "learn_a11y_v1";

export type ReadSpeed = "slow" | "normal" | "fast";
export type KeyboardLayoutPref = "auto" | "qwerty" | "abc";

export const READ_SPEED_ORDER: ReadSpeed[] = ["slow", "normal", "fast"];
export const KEYBOARD_LAYOUT_ORDER: KeyboardLayoutPref[] = ["auto", "qwerty", "abc"];

export interface A11yPrefs {
  creamTint: boolean;
  wideText: boolean;
  readAloud: boolean;
  readSpeed: ReadSpeed;
  keyboardLayout: KeyboardLayoutPref;
  highlightVowels: boolean;
}

const DEFAULT_PREFS: A11yPrefs = {
  creamTint: false,
  wideText: false,
  readAloud: false,
  readSpeed: "normal",
  keyboardLayout: "auto",
  highlightVowels: false,
};

const READ_SPEED_RATE: Record<ReadSpeed, number> = {
  slow: 0.72,
  normal: 0.92,
  fast: 1.15,
};

const AUDIO_PLAYBACK_RATE: Record<ReadSpeed, number> = {
  slow: 0.78,
  normal: 1.0,
  fast: 1.2,
};

const READ_SPEED_LABEL: Record<ReadSpeed, string> = {
  slow: "🐢 Slow",
  normal: "Normal",
  fast: "⚡ Fast",
};

export function nextReadSpeed(cur: ReadSpeed): ReadSpeed {
  const idx = READ_SPEED_ORDER.indexOf(cur);
  return READ_SPEED_ORDER[(idx + 1) % READ_SPEED_ORDER.length];
}

export function nextKeyboardLayout(cur: KeyboardLayoutPref): KeyboardLayoutPref {
  const idx = KEYBOARD_LAYOUT_ORDER.indexOf(cur);
  return KEYBOARD_LAYOUT_ORDER[(idx + 1) % KEYBOARD_LAYOUT_ORDER.length];
}

export function getKeyboardLayoutLabel(layout: KeyboardLayoutPref): string {
  if (layout === "abc") return "A–Z";
  if (layout === "qwerty") return "QWERTY";
  return "Auto";
}

export function getReadSpeedRate(speed: ReadSpeed): number {
  return READ_SPEED_RATE[speed] ?? READ_SPEED_RATE.normal;
}

export function getAudioPlaybackRate(speed: ReadSpeed): number {
  return AUDIO_PLAYBACK_RATE[speed] ?? AUDIO_PLAYBACK_RATE.normal;
}

export function getReadSpeedLabel(speed: ReadSpeed): string {
  return READ_SPEED_LABEL[speed] ?? READ_SPEED_LABEL.normal;
}

export function loadA11yPrefs(): A11yPrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    const readSpeed: ReadSpeed =
      parsed.readSpeed && READ_SPEED_ORDER.includes(parsed.readSpeed)
        ? parsed.readSpeed
        : "normal";
    const keyboardLayout: KeyboardLayoutPref =
      parsed.keyboardLayout && KEYBOARD_LAYOUT_ORDER.includes(parsed.keyboardLayout)
        ? parsed.keyboardLayout
        : "auto";
    return {
      creamTint: Boolean(parsed.creamTint),
      wideText: Boolean(parsed.wideText),
      readAloud: Boolean(parsed.readAloud),
      readSpeed,
      keyboardLayout,
      highlightVowels: Boolean(parsed.highlightVowels),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function saveA11yPrefs(prefs: A11yPrefs): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new Event("splive-a11y-change"));
  } catch {
    // Ignore storage errors.
  }
}

export function applyA11yClasses(prefs: A11yPrefs): void {
  if (typeof document === "undefined") return;
  document.body.classList.toggle("a11y-cream", prefs.creamTint);
  document.body.classList.toggle("a11y-wide", prefs.wideText);
}

/** Cleans symbols for natural en-GB speech and optionally announces the question number. */
export function formatSpokenQuestion(text: string, questionNumber?: number): string {
  const cleaned = text
    .replace(/□/g, "blank")
    .replace(/(^|\s)\?(?=\s|[=+\-×÷]|$)/g, "$1what number")
    .replace(/£(\d+)\.(\d{2})/g, "$1 pounds $2")
    .replace(/£(\d+)/g, "$1 pounds")
    .replace(/(\d+)p\b/g, "$1 pence")
    .replace(/°C\b/g, " degrees Celsius")
    .replace(/°/g, " degrees")
    .replace(/\b(\d+)\s*cm\b/gi, "$1 centimetres")
    .replace(/\b(\d+)\s*mm\b/gi, "$1 millimetres")
    .replace(/\b(\d+)\s*ml\b/gi, "$1 millilitres")
    .replace(/\b(\d+)\s*kg\b/gi, "$1 kilograms")
    .replace(/\b(\d+)\s*g\b/gi, "$1 grams")
    .replace(/½/g, "one half")
    .replace(/¼/g, "one quarter")
    .replace(/¾/g, "three quarters")
    .replace(/(\d{1,2}):00\b/g, "$1 o'clock")
    .replace(/(\d{1,2}):30\b/g, "half past $1")
    .replace(/\+/g, " plus ")
    .replace(/−/g, " minus ")
    .replace(/×/g, " times ")
    .replace(/÷/g, " divided by ")
    .replace(/=/g, " equals ")
    .replace(/(\d+)\/(\d+)/g, "$1 over $2")
    .replace(/_____+/g, "blank")
    .replace(/\s+/g, " ")
    .trim();

  if (questionNumber !== undefined && questionNumber > 0) {
    return `Question ${questionNumber}. ${cleaned}`;
  }
  return cleaned;
}

export function speakQuestionText(
  text: string,
  questionNumber?: number,
  speed?: ReadSpeed
): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const spoken = formatSpokenQuestion(text, questionNumber);
    const activeSpeed = speed ?? loadA11yPrefs().readSpeed;
    const utt = new SpeechSynthesisUtterance(spoken);
    utt.lang = "en-GB";
    utt.rate = getReadSpeedRate(activeSpeed);
    const voices = window.speechSynthesis.getVoices();
    const voiceId = loadVoice();
    const preferredPattern =
      voiceId === "oliver"
        ? /oliver|ryan|george|daniel|arthur|thomas|male/i
        : /maisie|libby|sonia|serena|hazel|martha|female/i;
    const gb =
      voices.find((v) => /en[-_]GB/i.test(v.lang) && preferredPattern.test(v.name)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang));
    if (gb) utt.voice = gb;
    window.speechSynthesis.speak(utt);
  } catch {
    // Ignore speech synthesis errors.
  }
}

export function stopQuestionSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore.
  }
}
