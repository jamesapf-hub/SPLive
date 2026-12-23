export type SkillSubject =
  | "maths"
  | "words"
  | "phonics"
  | "gps"
  | "reading"
  | "mtc"
  | "blast"
  | "elevenplus"
  | "explore";

export type SkillMode = "practice" | "check" | "blast" | "test" | "gaps";

export type AttemptContext = "school" | "home";

export interface MtcFactAttempt {
  a: number;
  b: number;
  correct: number;
  total: number;
  totalMs: number;
}

export interface ReviewOutcomeInput {
  itemKey: string;
  subject: SkillSubject;
  yearGroup: number;
  correct: boolean;
  elapsedMs?: number;
}

export interface SkillAttemptInput {
  subject: SkillSubject;
  yearGroup: number;
  skillId: string;
  mode: SkillMode;
  correct: number;
  total: number;
  avgMs?: number;
  context?: AttemptContext;
  mtcFacts?: MtcFactAttempt[];
  reviewOutcomes?: ReviewOutcomeInput[];
}

export interface QueuedSkillBatch extends SkillAttemptInput {
  idempotencyKey: string;
  createdAt: number;
}

export function sanitizeSkillId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 64);
  return cleaned.length >= 2 ? cleaned : "general";
}

/**
 * Simple UK school-hours heuristic (Mon–Fri 08:15–15:45 local time) so teachers
 * can separate in-school checks from home practice on heatmaps.
 */
export function inferAttemptContext(date = new Date()): AttemptContext {
  const day = date.getDay();
  if (day === 0 || day === 6) return "home";
  const mins = date.getHours() * 60 + date.getMinutes();
  const start = 8 * 60 + 15;
  const end = 15 * 60 + 45;
  return mins >= start && mins <= end ? "school" : "home";
}

function titleCaseToken(token: string): string {
  return token
    .replace(/[_-]+/g, " ")
    .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());
}

/**
 * Converts a canonical curriculum skill ID into a concise label for teacher heatmaps.
 */
export function formatSkillLabel(skillId: string): string {
  const mtcMatch = /^mtc\.table\.(\d{1,2})$/.exec(skillId);
  if (mtcMatch) {
    return `${mtcMatch[1]}× Table`;
  }

  const parts = skillId.split(".");
  if (parts.length === 3 && parts[0] === "maths" && /^y[0-6]$/.test(parts[1])) {
    const yr = parts[1] === "y0" ? "Rec" : parts[1].toUpperCase();
    return `${yr} ${titleCaseToken(parts[2])}`;
  }
  if (parts.length === 3 && parts[0] === "words" && /^y[0-6]$/.test(parts[1])) {
    const yr = parts[1] === "y0" ? "Rec" : parts[1].toUpperCase();
    return `${yr} Spelling ${titleCaseToken(parts[2])}`;
  }
  if (parts.length === 3 && parts[0] === "blast" && /^y[0-6]$/.test(parts[1])) {
    const yr = parts[1] === "y0" ? "Rec" : parts[1].toUpperCase();
    return `${yr} Blast ${titleCaseToken(parts[2])}`;
  }
  if (parts.length === 3 && parts[0] === "gps" && parts[1] === "y6") {
    return `Y6 GPS ${titleCaseToken(parts[2])}`;
  }
  if (parts.length === 2 && parts[0] === "phonics") {
    return `Phonics ${titleCaseToken(parts[1])}`;
  }
  if (parts.length === 2 && parts[0] === "reading") {
    return `Reading ${titleCaseToken(parts[1])}`;
  }
  if (parts.length >= 2 && parts[0] === "elevenplus") {
    return `11+ ${titleCaseToken(parts.slice(1).join(" "))}`;
  }
  if (parts.length >= 2 && parts[0] === "explore") {
    return `Explore ${titleCaseToken(parts.slice(1).join(" "))}`;
  }
  return titleCaseToken(parts.join(" "));
}

/**
 * Resolves a canonical skill ID to its exact SPLive practice route for Weekly Focus
 * banners and teacher intervention links.
 */
export function resolveSkillPracticeHref(skillId: string): string {
  const mtcMatch = /^mtc\.table\.(\d{1,2})$/.exec(skillId);
  if (mtcMatch) {
    return `/maths/times-tables/?tables=${encodeURIComponent(mtcMatch[1])}`;
  }

  const parts = skillId.split(".");
  if (parts.length === 3 && /^y[0-6]$/.test(parts[1])) {
    const yrSlug = parts[1] === "y0" ? "reception" : `year-${parts[1].slice(1)}`;
    if (parts[0] === "maths") {
      return `/maths/${yrSlug}/?topic=${encodeURIComponent(parts[2])}`;
    }
    if (parts[0] === "words") {
      if (parts[2].startsWith("friday")) return `/words/${yrSlug}/?mode=friday`;
      return `/words/${yrSlug}/`;
    }
    if (parts[0] === "blast") {
      return `/blast/${yrSlug}/`;
    }
    if (parts[0] === "gps" && parts[1] === "y6") {
      return `/english/year-6-gps/`;
    }
  }

  if (parts[0] === "phonics") return "/english/phonics/";
  if (parts[0] === "reading") return "/english/reading/";
  if (parts[0] === "gps") return "/english/year-6-gps/";
  if (parts[0] === "mtc") return "/maths/times-tables/";
  if (parts[0] === "elevenplus") return "/eleven-plus/";
  if (parts[0] === "explore") return "/explore/";
  return "/blast/";
}

const KNOWN_MATHS_BLAST_TOPICS = new Set([
  "bonds",
  "doubles",
  "halves",
  "number_sense",
  "time",
  "money",
  "measures_data",
  "geometry_roman",
  "operations",
  "fractions",
  "decimals",
  "percentages",
  "bodmas_powers",
  "place_value",
  "algebra_ratio",
  "geometry_measure",
  "reasoning_word",
  "statistics",
]);

const GPS_DOMAIN_TO_GROUP: Readonly<Record<string, string>> = {
  g1: "gps_word_classes",
  word_classes: "gps_word_classes",
  g2: "gps_clauses_tenses",
  g3: "gps_clauses_tenses",
  g4: "gps_clauses_tenses",
  clauses_tenses: "gps_clauses_tenses",
  g5: "gps_punctuation",
  punctuation: "gps_punctuation",
  g6: "gps_vocabulary",
  vocabulary: "gps_vocabulary",
  g7: "gps_standard_english",
  standard_english: "gps_standard_english",
};

/**
 * Maps a school heatmap skill ID (e.g. `mtc.table.7`, `maths.y5.fractions`, `gps.y6.g5`)
 * to a canonical blast generator key used by `buildAdaptiveBlast` and `buildSmartBlast`.
 */
export function skillIdToBlastKey(skillId: string): string | null {
  const lower = skillId.trim().toLowerCase();
  const mtcMatch = /^mtc\.table\.(\d{1,2})$/.exec(lower);
  if (mtcMatch) return `table_${mtcMatch[1]}`;
  if (lower.startsWith("phonics.")) return "phonics";
  if (lower.startsWith("words.")) return "spelling";
  const parts = lower.split(".");
  if (parts.length === 3 && parts[0] === "maths") {
    const topic = parts[2];
    if (KNOWN_MATHS_BLAST_TOPICS.has(topic)) return topic;
  }
  if (parts.length >= 2 && parts[0] === "gps") {
    const domain = parts[parts.length - 1];
    return GPS_DOMAIN_TO_GROUP[domain] ?? "gps_mixed";
  }
  return null;
}
