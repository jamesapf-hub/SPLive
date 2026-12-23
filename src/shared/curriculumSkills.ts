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

export type SkillMode = "practice" | "check" | "blast" | "test";

export type AttemptContext = "school" | "home";

export interface SkillAttemptInput {
  subject: SkillSubject;
  yearGroup: number;
  skillId: string;
  mode: SkillMode;
  correct: number;
  total: number;
  avgMs?: number;
  context?: AttemptContext;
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
