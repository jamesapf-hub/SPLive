export type CustomSubject = "blast" | "tables" | "maths" | "words";
export type CustomCount = 5 | 10 | 15 | 20;

export interface CustomPracticeConfig {
  year: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  subject: CustomSubject;
  count: CustomCount;
  tables?: number[];
  topic?: string;
  untimed?: boolean;
}

export interface ParsedCustomPractice {
  isCustom: boolean;
  count?: CustomCount;
  topic?: string;
  tables?: number[];
  untimed?: boolean;
  summary?: string;
}

const VALID_COUNTS: readonly CustomCount[] = [5, 10, 15, 20];
const SAFE_TOPIC_RE = /^[a-z0-9_-]{1,32}$/;

function yearSlug(year: number): string {
  return year === 0 ? "reception" : `year-${year}`;
}

export function sanitizeTables(raw?: readonly number[]): number[] {
  if (!raw || raw.length === 0) return [];
  return Array.from(
    new Set(raw.filter((n) => Number.isInteger(n) && n >= 2 && n <= 12))
  ).sort((a, b) => a - b);
}

export function sanitizeCount(raw?: number | null): CustomCount {
  return VALID_COUNTS.includes(raw as CustomCount) ? (raw as CustomCount) : 10;
}

export function sanitizeTopic(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const clean = raw.trim().toLowerCase();
  return SAFE_TOPIC_RE.test(clean) ? clean : undefined;
}

export function buildCustomPracticeUrl(
  config: CustomPracticeConfig,
  origin?: string
): string {
  const baseOrigin =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "https://learn.splive.uk");
  const count = sanitizeCount(config.count);
  const year = Math.max(0, Math.min(6, Math.round(config.year))) as CustomPracticeConfig["year"];
  const params = new URLSearchParams();
  params.set("custom", "v1");
  params.set("n", String(count));

  let pathname = `/blast/${yearSlug(year)}/`;
  if (config.subject === "tables") {
    pathname = "/maths/times-tables/";
    const tables = sanitizeTables(config.tables);
    if (tables.length > 0) params.set("tables", tables.join(","));
    if (config.untimed) params.set("untimed", "1");
  } else if (config.subject === "maths") {
    pathname = `/maths/${yearSlug(year)}/`;
    const topic = sanitizeTopic(config.topic);
    if (topic) params.set("topic", topic);
  } else if (config.subject === "words") {
    const wordsYear = year < 2 ? 2 : year;
    pathname = `/words/year-${wordsYear}/`;
  }

  return `${baseOrigin}${pathname}?${params.toString()}`;
}

export function parseCustomPracticeFromSearch(search: string): ParsedCustomPractice {
  const params = new URLSearchParams(search);
  if (params.get("custom") !== "v1") {
    return { isCustom: false };
  }

  const rawCount = Number(params.get("n"));
  const count = VALID_COUNTS.includes(rawCount as CustomCount)
    ? (rawCount as CustomCount)
    : undefined;

  const topic = sanitizeTopic(params.get("topic"));
  const rawTables = params.get("tables");
  const tables = rawTables
    ? sanitizeTables(rawTables.split(",").map((s) => Number(s.trim())))
    : undefined;
  const untimed = params.get("untimed") === "1";

  const parts: string[] = [];
  if (tables && tables.length > 0) {
    parts.push(tables.map((t) => `${t}×`).join(", "));
  }
  if (topic) {
    parts.push(topic.replace(/[_-]+/g, " "));
  }
  if (count) {
    parts.push(`${count} Qs`);
  }
  if (untimed) {
    parts.push("Untimed");
  }

  return {
    isCustom: true,
    count,
    topic,
    tables: tables && tables.length > 0 ? tables : undefined,
    untimed,
    summary: parts.length > 0 ? parts.join(" · ") : "Tailored practice ready",
  };
}
