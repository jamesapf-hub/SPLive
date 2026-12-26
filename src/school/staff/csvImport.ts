export interface ParsedCsvPupil {
  displayName: string;
  classLabel: string;
  yearGroup: number;
}

export interface ParsedCsvResult {
  pupils: ParsedCsvPupil[];
  classes: Array<{ label: string; yearGroup: number; count: number }>;
  skippedRows: number;
  warnings: string[];
}

export function parseCsvRows(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // Skip CR in CRLF.
    } else {
      field += ch;
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export function normalizeYearGroup(raw: string): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  if (s === "r" || s === "rec" || s === "reception" || s === "eyfs" || s === "0") {
    return 0;
  }
  const m = /(?:year\s*|yr\s*|y)?\s*([0-6])\b/.exec(s);
  if (m) return Number(m[1]);
  return null;
}

function findColumn(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const cand of candidates) {
    const norm = cand.toLowerCase().replace(/[^a-z0-9]/g, "");
    const idx = lower.indexOf(norm);
    if (idx !== -1) return idx;
  }
  return -1;
}

/**
 * Parses Arbor, SIMS, and Bromcom CSV exports client-side.
 * Real names stay strictly in browser memory and are encrypted before upload.
 */
export function parseMisCsv(text: string): ParsedCsvResult {
  const rows = parseCsvRows(text);
  if (rows.length < 2) {
    return {
      pupils: [],
      classes: [],
      skippedRows: 0,
      warnings: ["Paste or upload a CSV with a header row and at least one pupil."],
    };
  }

  const headers = rows[0];
  const firstIdx = findColumn(headers, [
    "Legal Forename",
    "Chosen Forename",
    "Preferred First Name",
    "Forename",
    "First Name",
    "FirstName",
  ]);
  const lastIdx = findColumn(headers, [
    "Legal Surname",
    "Surname",
    "Last Name",
    "LastName",
    "Family Name",
  ]);
  const fullIdx = findColumn(headers, [
    "Full Name",
    "Student Name",
    "Pupil Name",
    "Name",
  ]);
  const yearIdx = findColumn(headers, [
    "Year Group",
    "YearGroup",
    "Year",
    "NC Year",
    "Curriculum Year",
  ]);
  const classIdx = findColumn(headers, [
    "Reg Group",
    "Registration Group",
    "Reg",
    "Tutor Group",
    "Class",
    "Class Name",
  ]);

  const warnings: string[] = [];
  if (fullIdx === -1 && firstIdx === -1) {
    warnings.push("Could not find a Name / First Name column.");
    return { pupils: [], classes: [], skippedRows: rows.length - 1, warnings };
  }
  if (yearIdx === -1 && classIdx === -1) {
    warnings.push("No Year Group or Class column detected; defaulting unrecognised rows to skipped.");
  }

  const pupils: ParsedCsvPupil[] = [];
  const classMap = new Map<string, { label: string; yearGroup: number; count: number }>();
  let skippedRows = 0;

  for (let i = 1; i < rows.length; i += 1) {
    const r = rows[i];
    const first = firstIdx !== -1 ? (r[firstIdx] ?? "").trim() : "";
    const last = lastIdx !== -1 ? (r[lastIdx] ?? "").trim() : "";
    const full = fullIdx !== -1 ? (r[fullIdx] ?? "").trim() : "";

    let displayName = "";
    if (first && last) {
      displayName = `${first} ${last}`.slice(0, 80);
    } else if (full) {
      displayName = full.slice(0, 80);
    } else if (first) {
      displayName = first.slice(0, 80);
    }

    const rawYear = yearIdx !== -1 ? (r[yearIdx] ?? "").trim() : "";
    const rawClass = classIdx !== -1 ? (r[classIdx] ?? "").trim() : "";
    const yearGroup = normalizeYearGroup(rawYear) ?? normalizeYearGroup(rawClass);

    if (!displayName || yearGroup === null) {
      skippedRows += 1;
      continue;
    }

    const classLabel = (rawClass || (yearGroup === 0 ? "Reception" : `Year ${yearGroup}`)).slice(0, 40);
    pupils.push({ displayName, classLabel, yearGroup });

    const key = `${yearGroup}|${classLabel.toLowerCase()}`;
    const existing = classMap.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      classMap.set(key, { label: classLabel, yearGroup, count: 1 });
    }
  }

  if (skippedRows > 0) {
    warnings.push(`${skippedRows} row(s) skipped due to missing name or year group.`);
  }

  const classes = [...classMap.values()].sort(
    (a, b) => a.yearGroup - b.yearGroup || a.label.localeCompare(b.label)
  );

  return { pupils, classes, skippedRows, warnings };
}
