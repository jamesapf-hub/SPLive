import {
  DEFAULT_VOICE,
  VOICE_OPTIONS,
  getVoiceLabel,
  loadVoice,
  useVoice,
  type VoiceId,
} from "../../shared/voice";

export { DEFAULT_VOICE, VOICE_OPTIONS, getVoiceLabel, loadVoice, type VoiceId };

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && typeof Audio !== "undefined";
}

function normalizeAudioSlug(wordOrId: string): string {
  return encodeURIComponent(wordOrId.trim().toLowerCase());
}

export function getWordAudioUrl(wordOrId: string, voiceId: VoiceId = loadVoice()): string {
  return `/audio/${voiceId}/words/${normalizeAudioSlug(wordOrId)}.mp3`;
}

export function getSentenceAudioUrl(wordOrId: string, voiceId: VoiceId = loadVoice()): string {
  return `/audio/${voiceId}/sentences/${normalizeAudioSlug(wordOrId)}.mp3`;
}

export function useBritishSpeech(): {
  britishSpeechAvailable: boolean;
  voiceName: string;
  voiceId: VoiceId;
} {
  const [voiceId] = useVoice();
  return {
    britishSpeechAvailable: true,
    voiceName: getVoiceLabel(voiceId),
    voiceId,
  };
}

let activeAudio: HTMLAudioElement | null = null;
let sequenceTimer: number | null = null;
let sequenceRunId = 0;

export function stopSpeaking(): void {
  sequenceRunId += 1;
  if (sequenceTimer !== null) {
    window.clearTimeout(sequenceTimer);
    sequenceTimer = null;
  }
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  } catch {
    // Ignore pause edge cases on mobile Safari.
  }
  activeAudio = null;
}

function playSingleClip(url: string, rate: number): Promise<void> {
  return new Promise((resolve) => {
    if (!isSpeechSupported()) {
      resolve();
      return;
    }
    try {
      const audio = new Audio(url);
      audio.preload = "auto";
      audio.playbackRate = rate;
      if ("preservesPitch" in audio) {
        audio.preservesPitch = true;
      }
      activeAudio = audio;
      const done = () => {
        if (activeAudio === audio) {
          activeAudio = null;
        }
        resolve();
      };
      audio.addEventListener("ended", done, { once: true });
      audio.addEventListener("error", done, { once: true });
      void audio.play().catch(done);
    } catch {
      resolve();
    }
  });
}

function waitMs(ms: number, runId: number): Promise<boolean> {
  return new Promise((resolve) => {
    if (runId !== sequenceRunId) {
      resolve(false);
      return;
    }
    sequenceTimer = window.setTimeout(() => {
      sequenceTimer = null;
      resolve(runId === sequenceRunId);
    }, ms);
  });
}

export function speakWord(wordOrId: string, slow = false, voiceId?: VoiceId): void {
  stopSpeaking();
  void playSingleClip(getWordAudioUrl(wordOrId, voiceId), slow ? 0.75 : 1);
}

export function speakSentence(wordOrId: string, voiceId?: VoiceId): void {
  stopSpeaking();
  void playSingleClip(getSentenceAudioUrl(wordOrId, voiceId), 1);
}

/**
 * Plays the official KS2 Paper 2 dictation sequence:
 * word → 900ms pause → full sentence → 900ms pause → word.
 */
export function playTestDictation(
  wordOrId: string,
  onStatusChange?: (playing: boolean) => void,
  voiceId?: VoiceId
): void {
  stopSpeaking();
  if (!isSpeechSupported()) {
    onStatusChange?.(false);
    return;
  }

  const runId = sequenceRunId;
  onStatusChange?.(true);

  const run = async () => {
    const wordUrl = getWordAudioUrl(wordOrId, voiceId);
    const sentenceUrl = getSentenceAudioUrl(wordOrId, voiceId);

    await playSingleClip(wordUrl, 1);
    if (!(await waitMs(900, runId))) return;

    await playSingleClip(sentenceUrl, 1);
    if (!(await waitMs(900, runId))) return;

    await playSingleClip(wordUrl, 1);
    if (runId === sequenceRunId) {
      onStatusChange?.(false);
    }
  };

  void run();
}
