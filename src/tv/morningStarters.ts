import type { BlastYear } from "../daily/blastBuilder";
import type { ClassRoundTopic } from "./groupQuiz";

export type MorningStarterId =
  | "phonics_flashcards"
  | "mental_maths"
  | "spag_quickfire"
  | "friday_dictation";

export interface MorningStarterPreset {
  id: MorningStarterId;
  emoji: string;
  label: string;
  description: string;
  topic: ClassRoundTopic;
  questionCount: 5 | 10 | 15;
  timerSec: 0 | 10 | 15 | 30;
  scoringMode: "none" | "class" | "tables";
  autoAudio: boolean;
  defaultYear: BlastYear;
  supportedYears: BlastYear[];
}

export const MORNING_STARTER_PRESETS: readonly MorningStarterPreset[] = [
  {
    id: "phonics_flashcards",
    emoji: "🔤",
    label: "Phonics Flashcards",
    description: "Quick sound-button blend warm-up (Reception–Y2)",
    topic: "phonics",
    questionCount: 10,
    timerSec: 0,
    scoringMode: "none",
    autoAudio: true,
    defaultYear: 1,
    supportedYears: [0, 1, 2],
  },
  {
    id: "mental_maths",
    emoji: "🧮",
    label: "Mental Maths",
    description: "Visual bonds, coins, clocks & scales warm-up",
    topic: "quick_maths",
    questionCount: 10,
    timerSec: 15,
    scoringMode: "tables",
    autoAudio: false,
    defaultYear: 3,
    supportedYears: [0, 1, 2, 3, 4, 5],
  },
  {
    id: "spag_quickfire",
    emoji: "✍",
    label: "SPaG Quick-Fire",
    description: "5-minute grammar & punctuation starter (Y2–Y6)",
    topic: "spag",
    questionCount: 10,
    timerSec: 15,
    scoringMode: "class",
    autoAudio: false,
    defaultYear: 4,
    supportedYears: [2, 3, 4, 5, 6],
  },
  {
    id: "friday_dictation",
    emoji: "🔊",
    label: "Friday Dictation",
    description: "Spelling list read aloud by Oliver/Maisie (Y2–Y6)",
    topic: "friday_dictation",
    questionCount: 10,
    timerSec: 30,
    scoringMode: "none",
    autoAudio: true,
    defaultYear: 4,
    supportedYears: [2, 3, 4, 5, 6],
  },
];

export function resolveStarterYear(
  preset: MorningStarterPreset,
  currentYear: BlastYear
): BlastYear {
  return preset.supportedYears.includes(currentYear) ? currentYear : preset.defaultYear;
}
