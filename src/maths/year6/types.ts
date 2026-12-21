export type Y6Domain =
  | "operations"
  | "fractions"
  | "decimals"
  | "percentages"
  | "bodmas_powers"
  | "place_value"
  | "reasoning_word"
  | "geometry_measure"
  | "algebra_ratio"
  | "statistics";

export type Y6InputType = "number" | "fraction" | "choice" | "multi_select" | "self_mark";

export type Y6Source = "Original SATs Mock" | "Practice Generator";

export type Y6PaperKind =
  | "paper1_setA"
  | "paper1_setB"
  | "paper1_mock"
  | "paper2_setA"
  | "paper3_setA"
  | "reasoning_mock";

export interface Y6DomainMeta {
  id: Y6Domain;
  label: string;
  shortLabel: string;
  category: "arithmetic" | "reasoning";
  color: string;
}

export const Y6_DOMAIN_META: Record<Y6Domain, Y6DomainMeta> = {
  operations: { id: "operations", label: "Four Operations", shortLabel: "Operations", category: "arithmetic", color: "#3B82F6" },
  fractions: { id: "fractions", label: "Fractions", shortLabel: "Fractions", category: "arithmetic", color: "#8B5CF6" },
  decimals: { id: "decimals", label: "Decimals", shortLabel: "Decimals", category: "arithmetic", color: "#0EA5E9" },
  percentages: { id: "percentages", label: "Percentages", shortLabel: "Percentages", category: "arithmetic", color: "#EC4899" },
  bodmas_powers: { id: "bodmas_powers", label: "Order & Powers", shortLabel: "BODMAS", category: "arithmetic", color: "#F59E0B" },
  place_value: { id: "place_value", label: "Place Value & ×10/100/1000", shortLabel: "Place Value", category: "arithmetic", color: "#14B8A6" },
  reasoning_word: { id: "reasoning_word", label: "Word Problems", shortLabel: "Word Problems", category: "reasoning", color: "#4F46E5" },
  geometry_measure: { id: "geometry_measure", label: "Geometry & Measure", shortLabel: "Geometry", category: "reasoning", color: "#10B981" },
  algebra_ratio: { id: "algebra_ratio", label: "Algebra & Ratio", shortLabel: "Algebra/Ratio", category: "reasoning", color: "#F43F5E" },
  statistics: { id: "statistics", label: "Charts & Tables", shortLabel: "Statistics", category: "reasoning", color: "#6366F1" },
};

export const ARITHMETIC_DOMAINS: Y6Domain[] = [
  "operations",
  "fractions",
  "decimals",
  "percentages",
  "bodmas_powers",
  "place_value",
];

export const REASONING_DOMAINS: Y6Domain[] = [
  "reasoning_word",
  "geometry_measure",
  "algebra_ratio",
  "statistics",
];

export type Y6DiagramSpec =
  | { kind: "angle_axes"; knownAngleDeg: number; targetLabel: string }
  | { kind: "angle_line"; knownAngleDeg: number; targetLabel: string }
  | { kind: "angle_triangle"; kindTri: "right_isosceles" | "isosceles_base" | "scalene"; knownDeg?: number; targetLabel: string; extLabel?: string }
  | { kind: "rect_area"; widthLabel: string; heightLabel: string; showPerimeter?: boolean }
  | { kind: "cutout_rect_tri"; rectW: number; rectH: number; triBase: number; triH: number; unit: string }
  | { kind: "cuboid_volume"; l: number; w: number; h: number; unit: string }
  | { kind: "coords_grid"; max: number; points: Array<{ label: string; x: number; y: number }>; connect?: boolean }
  | { kind: "bar_chart"; title: string; yMax: number; bars: Array<{ label: string; value: number | null }> }
  | { kind: "line_graph"; title: string; yMax: number; yStep: number; points: Array<{ label: string; value: number }> }
  | { kind: "pie_chart"; title: string; slices: Array<{ label: string; pct: number; color: string }> }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "number_line"; leftLabel: string; midLabel: string; rightLabel: string };

export interface Y6Question {
  id: string;
  number: number;
  marks: 1 | 2 | 3;
  domain: Y6Domain;
  prompt: string;
  context?: string;
  diagram?: Y6DiagramSpec;
  inputType: Y6InputType;
  acceptedAnswers: string[];
  choices?: string[];
  unit?: string;
  explanation: string;
  source: Y6Source;
  showMethodBadge?: boolean;
  /** Optional override when comparing order-insensitive multi-value text answers */
  customTextLabel?: string;
}

export interface Y6Attempt {
  question: Y6Question;
  rawInput: string;
  selectedChoices?: string[];
  correct: boolean;
  marksAwarded: number;
  selfMarked?: boolean;
  mistakeHint?: string;
}
