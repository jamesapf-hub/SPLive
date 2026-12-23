export type ElevenPlusTopic =
  | "mixed"
  | "nvr_sequences"
  | "nvr_odd_one_out"
  | "nvr_matrices"
  | "nvr_spatial"
  | "vr_codes"
  | "vr_words";

export interface ElevenPlusTopicMeta {
  id: ElevenPlusTopic;
  label: string;
}

export const ELEVEN_PLUS_TOPICS: ElevenPlusTopicMeta[] = [
  { id: "mixed", label: "Mixed (10)" },
  { id: "nvr_sequences", label: "Sequences" },
  { id: "nvr_odd_one_out", label: "Odd One Out" },
  { id: "nvr_matrices", label: "2×2 Matrices" },
  { id: "nvr_spatial", label: "Spatial & Nets" },
  { id: "vr_codes", label: "Word Codes" },
  { id: "vr_words", label: "Verbal Logic" },
];

export type NvrShape =
  | "circle"
  | "square"
  | "triangle"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "star"
  | "arrow";

export type NvrFill = "solid" | "hollow" | "striped" | "dotted";

export interface NvrTileSpec {
  shape: NvrShape;
  fill: NvrFill;
  rotation?: number;
  count?: 1 | 2 | 3 | 4;
  size?: "sm" | "md" | "lg";
  innerDot?: boolean;
  flipped?: boolean;
}

export interface NvrDiagramSpec {
  layout: "sequence" | "matrix_2x2" | "spatial_reflect" | "spatial_rotate" | "single";
  tiles: NvrTileSpec[];
  label?: string;
}

export interface ElevenPlusQuestion {
  id: string;
  topic: Exclude<ElevenPlusTopic, "mixed">;
  prompt: string;
  clue?: string;
  diagram?: NvrDiagramSpec;
  choiceTiles?: NvrTileSpec[];
  choices?: string[];
  answerIndex: number;
  explanation: string;
}
