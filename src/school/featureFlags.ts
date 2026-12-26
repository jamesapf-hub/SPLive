export type FeatureFlagKey =
  | "farm"
  | "elevenPlus"
  | "satsMocks"
  | "scratchpad"
  | "workedExamples"
  | "assignedTasks"
  | "parentSlips"
  | "spellingInsights";

export type FeatureFlags = Record<FeatureFlagKey, boolean>;

export const ALL_FEATURE_FLAG_KEYS: readonly FeatureFlagKey[] = [
  "farm",
  "elevenPlus",
  "satsMocks",
  "scratchpad",
  "workedExamples",
  "assignedTasks",
  "parentSlips",
  "spellingInsights",
] as const;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  farm: true,
  elevenPlus: true,
  satsMocks: true,
  scratchpad: true,
  workedExamples: true,
  assignedTasks: true,
  parentSlips: true,
  spellingInsights: true,
};

export const FEATURE_FLAG_META: ReadonlyArray<{
  key: FeatureFlagKey;
  label: string;
  description: string;
}> = [
  {
    key: "farm",
    label: "Farmyard Rewards",
    description: "School-only farmyard plot, coins, and water drops.",
  },
  {
    key: "elevenPlus",
    label: "11+ Prep",
    description: "Year 5–6 verbal and non-verbal reasoning practice.",
  },
  {
    key: "satsMocks",
    label: "SATs-Format Mocks",
    description: "Original KS1/KS2 SATs-format mock papers.",
  },
  {
    key: "scratchpad",
    label: "Working Scratchpad",
    description: "On-screen squared-paper working canvas for maths.",
  },
  {
    key: "workedExamples",
    label: "Worked Examples",
    description: "Step-by-step visual worked examples after checking.",
  },
  {
    key: "assignedTasks",
    label: "Assigned Tasks",
    description: "Weekly class task assignments and completion grid.",
  },
  {
    key: "parentSlips",
    label: "Parents' Evening Slips",
    description: "Printable 2-per-A4 progress slips with home QR links.",
  },
  {
    key: "spellingInsights",
    label: "Spelling Error Insights",
    description: "Class-level spelling error patterns from on-screen typing.",
  },
];

export function normalizeFeatureFlags(raw: unknown): FeatureFlags {
  const result: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return result;
  }
  const obj = raw as Record<string, unknown>;
  for (const key of ALL_FEATURE_FLAG_KEYS) {
    if (typeof obj[key] === "boolean") {
      result[key] = obj[key];
    }
  }
  return result;
}

export function mergeFeatureFlags(base: FeatureFlags, patch: unknown): FeatureFlags {
  const next: FeatureFlags = { ...base };
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    return next;
  }
  const obj = patch as Record<string, unknown>;
  for (const key of ALL_FEATURE_FLAG_KEYS) {
    if (typeof obj[key] === "boolean") {
      next[key] = obj[key];
    }
  }
  return next;
}

export function parseFeatureFlagsJson(raw: string | null | undefined): FeatureFlags {
  if (!raw) return { ...DEFAULT_FEATURE_FLAGS };
  try {
    return normalizeFeatureFlags(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_FEATURE_FLAGS };
  }
}
