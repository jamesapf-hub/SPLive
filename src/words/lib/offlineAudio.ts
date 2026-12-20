import { useCallback, useEffect, useState } from "react";
import { WORDS_BY_YEAR, type YearLevel } from "../data";
import { DEFAULT_VOICE, loadVoice, type VoiceId } from "../../shared/voice";
import { getSentenceAudioUrl, getWordAudioUrl } from "./speech";

export const AUDIO_CACHE_NAME = "westview-learn-audio-v2";

const CONCURRENCY = 6;
const START_DELAY_MS = 800;
const PROGRESS_STEP = 4;

export interface OfflineAudioState {
  status: "checking" | "caching" | "ready" | "partial" | "unsupported";
  cachedCount: number;
  totalCount: number;
  retry: () => void;
}

/**
 * Ordered words-first and strictly scoped to a single year (50 words + 50 sentences = 100 MP3s).
 */
export function getYearAudioUrls(year: YearLevel, voiceId: VoiceId = loadVoice()): string[] {
  const entries = WORDS_BY_YEAR[year];
  const words = entries.map((entry) => getWordAudioUrl(entry.id, voiceId));
  const sentences = entries.map((entry) => getSentenceAudioUrl(entry.id, voiceId));
  return [...words, ...sentences];
}

export function useOfflineAudio(
  year: YearLevel,
  isOnline: boolean,
  voiceId: VoiceId = DEFAULT_VOICE
): OfflineAudioState {
  const totalCount = WORDS_BY_YEAR[year].length * 2;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    status: OfflineAudioState["status"];
    cachedCount: number;
  }>(() => ({
    status:
      typeof window === "undefined" || !("caches" in window)
        ? "unsupported"
        : "checking",
    cachedCount: 0,
  }));

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("caches" in window)) {
      return undefined;
    }

    let cancelled = false;
    let startTimer: number | null = null;

    const run = async () => {
      try {
        const yearUrls = getYearAudioUrls(year, voiceId);
        const cache = await caches.open(AUDIO_CACHE_NAME);
        const keys = await cache.keys();
        const cachedSet = new Set(keys.map((req) => new URL(req.url).pathname));
        const missing = yearUrls.filter((url) => !cachedSet.has(url));
        let cachedCount = yearUrls.length - missing.length;

        if (cancelled) return;

        if (missing.length === 0) {
          setState({ status: "ready", cachedCount: yearUrls.length });
          return;
        }

        if (!isOnline) {
          setState({ status: "partial", cachedCount });
          return;
        }

        setState({ status: "caching", cachedCount });

        await new Promise<void>((resolve) => {
          startTimer = window.setTimeout(resolve, START_DELAY_MS);
        });
        if (cancelled) return;

        let cursor = 0;
        let sinceUpdate = 0;

        const worker = async () => {
          while (!cancelled) {
            if (typeof navigator !== "undefined" && !navigator.onLine) {
              return;
            }
            const idx = cursor;
            cursor += 1;
            if (idx >= missing.length) return;

            const url = missing[idx];
            try {
              const res = await fetch(url);
              if (res.status === 200) {
                await cache.put(url, res);
                cachedCount += 1;
                sinceUpdate += 1;
                if (!cancelled && sinceUpdate >= PROGRESS_STEP) {
                  sinceUpdate = 0;
                  setState({ status: "caching", cachedCount });
                }
              }
            } catch {
              // Skip failed clip; user can retry or it will cache when next online.
            }
          }
        };

        await Promise.all(
          Array.from({ length: Math.min(CONCURRENCY, missing.length) }, () => worker())
        );

        if (cancelled) return;

        setState({
          status: cachedCount >= yearUrls.length ? "ready" : "partial",
          cachedCount,
        });
      } catch {
        if (!cancelled) {
          setState((prev) => ({ ...prev, status: "partial" }));
        }
      }
    };

    void run();

    return () => {
      cancelled = true;
      if (startTimer !== null) {
        window.clearTimeout(startTimer);
      }
    };
  }, [year, isOnline, voiceId, attempt]);

  return {
    status: state.status,
    cachedCount: state.cachedCount,
    totalCount,
    retry,
  };
}
