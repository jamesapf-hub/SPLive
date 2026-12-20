import type { ReactElement } from "react";
import { YEAR_3_ART } from "./year3Art";
import { YEAR_4_ART } from "./year4Art";
import { YEAR_5_ART } from "./year5Art";
import { YEAR_6_ART } from "./year6Art";

export const WORD_ILLUSTRATIONS: Record<string, () => ReactElement> = {
  ...YEAR_3_ART,
  ...YEAR_4_ART,
  ...YEAR_5_ART,
  ...YEAR_6_ART,
};

export function hasWordIllustration(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(WORD_ILLUSTRATIONS, id);
}
