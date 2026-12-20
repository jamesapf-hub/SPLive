import type { ArtPalette } from "../data/types";

export const PALETTE_BG: Record<ArtPalette, string> = {
  sky: "#E8F2FF",
  mint: "#E3F9F1",
  butter: "#FFF7DB",
  lavender: "#F1ECFF",
  peach: "#FFEDE0",
  rose: "#FFE9EE",
  sage: "#EAF5E8",
  mist: "#EDF1F7",
};

/** Cohesive minimal flat colours — solid fills only, zero gradients. */
export const C = {
  white: "#FFFFFF",
  cream: "#FFFDF7",
  ink: "#1E293B",
  slate: "#334155",
  muted: "#64748B",
  line: "#CBD5E1",
  soft: "#E2E8F0",

  blue: "#3B82F6",
  blueMid: "#60A5FA",
  blueLight: "#BFDBFE",
  navy: "#1E3A8A",

  mint: "#10B981",
  mintLight: "#A7F3D0",
  forest: "#047857",
  leaf: "#22C55E",
  sage: "#86EFAC",

  sun: "#FACC15",
  amber: "#F59E0B",
  amberLight: "#FDE68A",
  orange: "#F97316",
  terracotta: "#EA580C",
  brown: "#92400E",
  tan: "#D97706",
  sand: "#FCD34D",
  wood: "#B45309",

  coral: "#F43F5E",
  coralLight: "#FECDD3",
  rose: "#FB7185",
  pink: "#F472B6",

  violet: "#8B5CF6",
  violetMid: "#A78BFA",
  violetLight: "#DDD6FE",
  purple: "#6D28D9",

  skin: "#FBD5B5",
  skinWarm: "#E8B088",
  gold: "#EAB308",
  steel: "#475569",
  silver: "#94A3B8",
} as const;
