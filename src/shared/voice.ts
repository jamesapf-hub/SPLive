import { useCallback, useEffect, useState } from "react";

export type VoiceId = "oliver" | "maisie";

export interface VoiceOption {
  id: VoiceId;
  label: string;
  shortLabel: string;
  accent: string;
}

export const DEFAULT_VOICE: VoiceId = "oliver";

export const VOICE_OPTIONS: ReadonlyArray<VoiceOption> = [
  { id: "oliver", label: "Oliver (UK)", shortLabel: "Oliver", accent: "UK Male" },
  { id: "maisie", label: "Maisie (UK)", shortLabel: "Maisie", accent: "UK Female" },
];

const VOICE_KEY = "learn_voice_v1";
const VOICE_CHANGE_EVENT = "westview-voice-change";

export function isVoiceId(value: unknown): value is VoiceId {
  return value === "oliver" || value === "maisie";
}

export function getVoiceLabel(voiceId: VoiceId): string {
  return VOICE_OPTIONS.find((opt) => opt.id === voiceId)?.label ?? VOICE_OPTIONS[0].label;
}

export function loadVoice(): VoiceId {
  if (typeof window === "undefined") return DEFAULT_VOICE;
  try {
    const raw = window.localStorage.getItem(VOICE_KEY);
    return isVoiceId(raw) ? raw : DEFAULT_VOICE;
  } catch {
    return DEFAULT_VOICE;
  }
}

export function saveVoice(voice: VoiceId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VOICE_KEY, voice);
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
  window.dispatchEvent(new CustomEvent<VoiceId>(VOICE_CHANGE_EVENT, { detail: voice }));
}

export function useVoice(): [VoiceId, (voice: VoiceId) => void] {
  const [voice, setVoiceState] = useState<VoiceId>(() => loadVoice());

  useEffect(() => {
    const onVoiceChange = (event: Event) => {
      const detail = (event as CustomEvent<VoiceId>).detail;
      if (isVoiceId(detail)) {
        setVoiceState(detail);
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === VOICE_KEY && isVoiceId(event.newValue)) {
        setVoiceState(event.newValue);
      }
    };
    window.addEventListener(VOICE_CHANGE_EVENT, onVoiceChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(VOICE_CHANGE_EVENT, onVoiceChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setVoice = useCallback((next: VoiceId) => {
    setVoiceState(next);
    saveVoice(next);
  }, []);

  return [voice, setVoice];
}

export function resolveVoiceAudioUrl(url: string, voiceId: VoiceId = loadVoice()): string {
  if (!url.startsWith("/audio/")) return url;
  return url.replace(/^\/audio\/(?:(?:oliver-deep|oliver|connor|maisie)\/)?/, `/audio/${voiceId}/`);
}
