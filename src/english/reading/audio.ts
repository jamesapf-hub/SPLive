import {
  getAudioPlaybackRate,
  loadA11yPrefs,
  speakQuestionText,
  stopQuestionSpeech,
} from "../../shared/a11y";
import { resolveVoiceAudioUrl } from "../../shared/voice";
import type { ReadingPassage, ReadingQuestion } from "./types";

export interface ReadingAudioSpec {
  fileName: string;
  text: string;
}

export function getReadingPassageAudioUrl(
  passage: ReadingPassage,
  q?: ReadingQuestion
): string {
  if (q?.kind === "yes_no" && q.sentence) {
    return `/audio/reading/${q.id}-sentence.mp3`;
  }
  return `/audio/reading/${passage.id}.mp3`;
}

export function getReadingPromptAudioUrl(questionId: string): string {
  return `/audio/reading/${questionId}-prompt.mp3`;
}

export function getAllReadingAudioSpecs(
  passages: readonly ReadingPassage[]
): ReadingAudioSpec[] {
  const specs: ReadingAudioSpec[] = [];
  for (const passage of passages) {
    const needsPassageAudio = passage.questions.some(
      (q) => !(q.kind === "yes_no" && q.sentence)
    );
    if (needsPassageAudio) {
      specs.push({
        fileName: `${passage.id}.mp3`,
        text: passage.text,
      });
    }
    for (const q of passage.questions) {
      if (q.kind === "yes_no" && q.sentence) {
        specs.push({
          fileName: `${q.id}-sentence.mp3`,
          text: q.sentence,
        });
      }
      specs.push({
        fileName: `${q.id}-prompt.mp3`,
        text: q.prompt,
      });
    }
  }
  return specs;
}

let activeReadingAudio: HTMLAudioElement | null = null;

export function stopReadingAudio(): void {
  if (activeReadingAudio) {
    try {
      activeReadingAudio.pause();
      activeReadingAudio.currentTime = 0;
    } catch {
      // Ignore mobile Safari pause edge cases.
    }
    activeReadingAudio = null;
  }
  stopQuestionSpeech();
}

export function playReadingClip(url: string, fallbackText: string): void {
  stopReadingAudio();
  if (typeof window === "undefined" || typeof Audio === "undefined") return;

  const resolvedUrl = resolveVoiceAudioUrl(url);
  const rate = getAudioPlaybackRate(loadA11yPrefs().readSpeed);

  try {
    const audio = new Audio(resolvedUrl);
    audio.preload = "auto";
    audio.playbackRate = rate;
    if ("preservesPitch" in audio) {
      audio.preservesPitch = true;
    }
    activeReadingAudio = audio;

    let fellBack = false;
    const fallback = () => {
      if (fellBack || activeReadingAudio !== audio) return;
      fellBack = true;
      activeReadingAudio = null;
      speakQuestionText(fallbackText);
    };

    audio.addEventListener(
      "ended",
      () => {
        if (activeReadingAudio === audio) {
          activeReadingAudio = null;
        }
      },
      { once: true }
    );
    audio.addEventListener("error", fallback, { once: true });
    void audio.play().catch(fallback);
  } catch {
    speakQuestionText(fallbackText);
  }
}
