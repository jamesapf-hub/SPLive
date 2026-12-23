import { SCIENCE_KS1_QUESTIONS } from "./scienceKs1Data";
import { SCIENCE_KS2_QUESTIONS } from "./scienceKs2Data";
import type { ExploreQuestion } from "./types";

export const SCIENCE_QUESTIONS: ExploreQuestion[] = [
  ...SCIENCE_KS1_QUESTIONS,
  ...SCIENCE_KS2_QUESTIONS,
];
