import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { WorksheetModal } from "../../shared/WorksheetModal";
import type { SchoolYear } from "../../shared/yearMeta";
import { WORDS_BY_YEAR, type WordEntry, type YearLevel } from "../../words/data";
import {
  FRIDAY_MAX_WORDS,
  countStudioAudioMatches,
  formatFridayWordsInput,
  parseFridayWordsInput,
} from "../../words/lib/fridaySpellings";
import {
  staffApi,
  yearGroupLabel,
  type ClassRecord,
  type HolidayBlock,
  type SchoolSettings,
  type SpellingPatternsResponse,
  type SpellingScheduleItem,
  type SpellingScheduleRecord,
} from "./api";

interface SpellingsTabProps {
  classes: ClassRecord[];
  role: "admin" | "slt" | "teacher";
  spellingInsightsEnabled?: boolean;
  onOpenSettings: () => void;
}

const UK_MONTHS = [
  { label: "September", month: 9 },
  { label: "October", month: 10 },
  { label: "November", month: 11 },
  { label: "December", month: 12 },
  { label: "January", month: 1 },
  { label: "February", month: 2 },
  { label: "March", month: 3 },
  { label: "April", month: 4 },
  { label: "May", month: 5 },
  { label: "June", month: 6 },
  { label: "July", month: 7 },
] as const;

const HALF_TERMS = [
  { id: "aut1", label: "Autumn 1", months: [9, 10] },
  { id: "aut2", label: "Autumn 2", months: [11, 12] },
  { id: "spr1", label: "Spring 1", months: [1, 2] },
  { id: "spr2", label: "Spring 2", months: [3, 4] },
  { id: "sum1", label: "Summer 1", months: [4, 5] },
  { id: "sum2", label: "Summer 2", months: [6, 7] },
] as const;

function addDaysIso(dateIso: string, days: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function mondayOfIso(dateIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  const offset = dow === 0 ? 6 : dow - 1;
  return addDaysIso(dateIso, -offset);
}

function isDateInHolidays(dateIso: string, holidays: readonly HolidayBlock[]): HolidayBlock | null {
  for (const h of holidays) {
    if (dateIso >= h.startIso && dateIso <= h.endIso) return h;
  }
  return null;
}

function isWeekHoliday(mondayIso: string, holidays: readonly HolidayBlock[]): HolidayBlock | null {
  for (let i = 0; i < 5; i += 1) {
    const hit = isDateInHolidays(addDaysIso(mondayIso, i), holidays);
    if (!hit) return null;
  }
  return isDateInHolidays(mondayIso, holidays);
}

/** Generate all Monday start ISOs for a given calendar year + month (strictly Monday-first UK grid). */
function getMondaysForMonth(year: number, month: number): string[] {
  const firstIso = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastIso = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  let cur = mondayOfIso(firstIso);
  const out: string[] = [];
  while (cur <= lastIso) {
    const fri = addDaysIso(cur, 4);
    if (fri >= firstIso && cur <= lastIso) {
      out.push(cur);
    }
    cur = addDaysIso(cur, 7);
  }
  return out;
}

function academicStartYearFromMonday(mondayIso: string): number {
  const [y, m] = mondayIso.split("-").map(Number);
  return m >= 8 ? y : y - 1;
}

function formatWeekRange(mondayIso: string): string {
  const friIso = addDaysIso(mondayIso, 4);
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  };
  return `Mon ${fmt(mondayIso)} – Fri ${fmt(friIso)}`;
}

function itemsToWordEntries(items: readonly SpellingScheduleItem[], year: number): WordEntry[] {
  const safeYear = Math.min(6, Math.max(2, year)) as YearLevel;
  return items.map((item, idx) => ({
    id: `sch-${idx}-${item.word.toLowerCase()}`,
    year: safeYear,
    category: "statutory",
    word: item.word,
    sentence: item.sentence || `Spell the word "${item.word}" carefully.`,
    clue: item.word,
    palette: "mint",
    alt: item.word,
  }));
}

export function SpellingsTab({
  classes,
  role,
  spellingInsightsEnabled = true,
  onOpenSettings,
}: SpellingsTabProps) {
  const canAllYears = role === "admin" || role === "slt";
  const availableYears = useMemo(() => {
    if (canAllYears) return [0, 1, 2, 3, 4, 5, 6];
    const set = new Set(classes.map((c) => c.yearGroup));
    return [...set].sort((a, b) => a - b);
  }, [canAllYears, classes]);

  const [selectedYear, setSelectedYear] = useState<number>(() => availableYears[0] ?? 4);
  const [selectedClassId, setSelectedClassId] = useState<string>(""); // "" = whole year group
  const [viewMode, setViewMode] = useState<"halfterm" | "month">("halfterm");
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const m = new Date().getMonth() + 1;
    return m === 8 ? 9 : m;
  });

  const [schedules, setSchedules] = useState<SpellingScheduleRecord[]>([]);
  const [settings, setSettings] = useState<SchoolSettings | null>(null);
  const [londonMondayIso, setLondonMondayIso] = useState<string>(() =>
    mondayOfIso(new Date().toISOString().slice(0, 10))
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [patternsData, setPatternsData] = useState<SpellingPatternsResponse | null>(null);

  useEffect(() => {
    if (!spellingInsightsEnabled) {
      setPatternsData(null);
      return;
    }
    staffApi
      .getSpellingPatterns({
        classId: selectedClassId || undefined,
        days: 30,
      })
      .then((res) => setPatternsData(res))
      .catch(() => setPatternsData(null));
  }, [selectedClassId, spellingInsightsEnabled]);

  // Week editor modal
  const [editingWeekIso, setEditingWeekIso] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<SpellingScheduleRecord | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftWords, setDraftWords] = useState("");
  const [saving, setSaving] = useState(false);

  // Bulk import modal
  const [showBulk, setShowBulk] = useState(false);
  const [bulkStartIso, setBulkStartIso] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [importing, setImporting] = useState(false);

  // Print worksheet modal
  const [printSchedule, setPrintSchedule] = useState<SpellingScheduleRecord | null>(null);

  const classesForYear = useMemo(
    () => classes.filter((c) => c.yearGroup === selectedYear),
    [classes, selectedYear]
  );

  useEffect(() => {
    if (selectedClassId && !classesForYear.some((c) => c.id === selectedClassId)) {
      setSelectedClassId("");
    }
  }, [classesForYear, selectedClassId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [schedRes, setRes] = await Promise.all([
        staffApi.listSpellings({
          yearGroup: selectedYear,
          ...(selectedClassId ? { classId: selectedClassId } : {}),
        }),
        staffApi.getSettings(),
      ]);
      setSchedules(schedRes.schedules);
      setLondonMondayIso(schedRes.londonMondayIso);
      setSettings(setRes.settings);
      setBulkStartIso((prev) => prev || schedRes.londonMondayIso);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load spelling calendar.");
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedClassId]);

  useEffect(() => {
    if (availableYears.length > 0) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [availableYears.length, loadData]);

  const scheduleByWeek = useMemo(() => {
    const map = new Map<string, SpellingScheduleRecord>();
    for (const s of schedules) {
      const existing = map.get(s.weekStartIso);
      // Class override wins over year schedule when viewing a specific class.
      if (!existing || (selectedClassId && s.scopeType === "class")) {
        map.set(s.weekStartIso, s);
      }
    }
    return map;
  }, [schedules, selectedClassId]);

  const acadStartYear = academicStartYearFromMonday(londonMondayIso);
  const calendarMonths = useMemo(() => {
    const monthNums =
      viewMode === "month"
        ? [selectedMonth]
        : UK_MONTHS.map((m) => m.month);
    const seen = new Set<string>();
    const mondays: string[] = [];
    for (const m of monthNums) {
      const yr = m >= 9 ? acadStartYear : acadStartYear + 1;
      for (const mon of getMondaysForMonth(yr, m)) {
        if (seen.has(mon)) continue;
        seen.add(mon);
        mondays.push(mon);
      }
    }
    return mondays.sort();
  }, [acadStartYear, selectedMonth, viewMode]);

  const holidays = settings?.holidays ?? [];
  const parsedDraft = useMemo(() => parseFridayWordsInput(draftWords), [draftWords]);
  const studioCount = useMemo(() => countStudioAudioMatches(parsedDraft), [parsedDraft]);

  function openWeekEditor(weekIso: string) {
    const rec = scheduleByWeek.get(weekIso) ?? null;
    const matchScope =
      rec && (selectedClassId ? rec.scopeType === "class" : rec.scopeType === "year")
        ? rec
        : null;
    setEditingWeekIso(weekIso);
    setEditingRecord(matchScope);
    setDraftTitle(rec?.title ?? "");
    setDraftWords(rec ? formatFridayWordsInput(rec.items) : "");
    setError("");
  }

  async function handleSaveWeek(e: FormEvent) {
    e.preventDefault();
    if (!editingWeekIso || parsedDraft.length === 0) return;
    setSaving(true);
    setError("");
    try {
      await staffApi.saveSpelling({
        id: editingRecord?.id,
        scopeType: selectedClassId ? "class" : "year",
        yearGroup: selectedYear,
        classId: selectedClassId || null,
        weekStartIso: editingWeekIso,
        title: draftTitle.trim() || `Week of ${editingWeekIso}`,
        items: parsedDraft,
      });
      setEditingWeekIso(null);
      setEditingRecord(null);
      setNotice("Weekly spelling list saved.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save spelling list.");
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveWeek(id: string) {
    setSaving(true);
    try {
      await staffApi.deleteSpelling(id);
      setEditingWeekIso(null);
      setEditingRecord(null);
      setNotice("Spelling list archived.");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive spelling list.");
    } finally {
      setSaving(false);
    }
  }

  async function handleShift(fromWeekIso: string, delta: 1 | -1) {
    setError("");
    setNotice("");
    try {
      const res = await staffApi.shiftSpellings({
        scopeType: selectedClassId ? "class" : "year",
        yearGroup: selectedYear,
        classId: selectedClassId || null,
        fromWeekIso,
        delta,
      });
      setNotice(
        `Shifted ${res.shifted} scheduled week(s) ${delta > 0 ? "forward" : "back"} by 1 school week (holidays skipped).`
      );
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to shift weeks.");
    }
  }

  async function handleBulkImport(e: FormEvent) {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const weeks = lines
      .map((line, idx) => {
        const pipe = line.indexOf("|");
        const title = pipe === -1 ? `Week ${idx + 1}` : line.slice(0, pipe).trim();
        const wordsRaw = pipe === -1 ? line : line.slice(pipe + 1);
        const items = wordsRaw
          .split(",")
          .map((w) => w.trim())
          .filter(Boolean)
          .slice(0, FRIDAY_MAX_WORDS)
          .map((word) => ({ word }));
        return { title, items };
      })
      .filter((w) => w.items.length > 0);

    if (weeks.length === 0) {
      setError("Paste at least one week using: Title | word1, word2, word3");
      return;
    }

    setImporting(true);
    setError("");
    try {
      const res = await staffApi.bulkImportSpellings({
        scopeType: selectedClassId ? "class" : "year",
        yearGroup: selectedYear,
        classId: selectedClassId || null,
        startWeekIso: bulkStartIso || londonMondayIso,
        weeks,
      });
      setShowBulk(false);
      setBulkText("");
      setNotice(`Imported ${res.imported} weekly spelling list(s) (holiday weeks skipped automatically).`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk import failed.");
    } finally {
      setImporting(false);
    }
  }

  async function handlePrefillFromBank() {
    if (selectedYear < 2) {
      setError("Built-in curriculum spelling banks are available for Years 2–6.");
      return;
    }
    const pool = WORDS_BY_YEAR[selectedYear as YearLevel];
    const chunkSize = 10;
    const weeks: Array<{ title: string; items: SpellingScheduleItem[] }> = [];
    for (let i = 0; i < pool.length; i += chunkSize) {
      const slice = pool.slice(i, i + chunkSize);
      if (slice.length === 0) continue;
      weeks.push({
        title: `Y${selectedYear} List ${weeks.length + 1}`,
        items: slice.map((w) => ({ word: w.word, sentence: w.sentence })),
      });
      if (weeks.length >= 12) break;
    }
    setImporting(true);
    setError("");
    try {
      const res = await staffApi.bulkImportSpellings({
        scopeType: selectedClassId ? "class" : "year",
        yearGroup: selectedYear,
        classId: selectedClassId || null,
        startWeekIso: londonMondayIso,
        weeks,
      });
      setNotice(`Pre-filled ${res.imported} week(s) from Year ${selectedYear} curriculum word bank.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Pre-fill failed.");
    } finally {
      setImporting(false);
    }
  }

  if (availableYears.length === 0) {
    return (
      <section className="panel">
        <h2 className="panel-title">Weekly Spellings Calendar</h2>
        <p className="muted">No classes are assigned to your account yet.</p>
      </section>
    );
  }

  return (
    <div className="form-stack">
      <section className="panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Academic Spellings Calendar ({acadStartYear}–{String((acadStartYear + 1) % 100).padStart(2, "0")})</h2>
            <p className="muted">
              Monday-first UK school weeks · Active lists deliver automatically to signed-in pupils with zero URL-hash links.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="btn btn--secondary btn--sm" onClick={onOpenSettings}>
              School Hours &amp; Holidays
            </button>
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => setShowBulk(true)}>
              Bulk Import
            </button>
            {selectedYear >= 2 && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                disabled={importing}
                onClick={() => void handlePrefillFromBank()}
              >
                Pre-Fill Y{selectedYear} Bank
              </button>
            )}
          </div>
        </div>

        <div className="filter-bar">
          <label className="field">
            <span>Year Group</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {yearGroupLabel(y)}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Scope</span>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              <option value="">Whole {yearGroupLabel(selectedYear)} (shared)</option>
              {classesForYear.map((c) => (
                <option key={c.id} value={c.id}>
                  Override: {c.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>View</span>
            <select
              value={viewMode}
              onChange={(e) => setViewMode(e.target.value === "month" ? "month" : "halfterm")}
            >
              <option value="halfterm">Full Year (6 Half-Terms)</option>
              <option value="month">Single Month Grid</option>
            </select>
          </label>

          {viewMode === "month" && (
            <label className="field">
              <span>Month</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
              >
                {UK_MONTHS.map((m) => (
                  <option key={m.month} value={m.month}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>

      {error && <div className="banner banner--error" role="alert">{error}</div>}
      {notice && <div className="banner banner--success">{notice}</div>}

      <section className="panel">
        {loading ? (
          <p className="muted">Loading academic spelling calendar…</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>UK Week (Mon–Fri)</th>
                  <th>List Title</th>
                  <th>Words</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {calendarMonths.map((monIso) => {
                  const rec = scheduleByWeek.get(monIso);
                  const hol = isWeekHoliday(monIso, holidays);
                  const isActive = monIso === londonMondayIso;
                  const isPast = monIso < londonMondayIso;
                  const statusLabel = hol
                    ? `Holiday: ${hol.label}`
                    : rec
                      ? isActive
                        ? "Active"
                        : isPast
                          ? "Past"
                          : "Scheduled"
                      : "Empty";
                  const badgeCls = hol
                    ? "badge--pending"
                    : rec
                      ? isActive
                        ? "badge--active"
                        : isPast
                          ? "badge--disabled"
                          : "badge--role"
                      : "badge--disabled";

                  return (
                    <tr
                      key={monIso}
                      style={
                        hol
                          ? { opacity: 0.65, background: "var(--surface-tint)" }
                          : isActive
                            ? { background: "var(--blue-soft)" }
                            : undefined
                      }
                    >
                      <td>
                        <strong>{formatWeekRange(monIso)}</strong>
                      </td>
                      <td>
                        {rec ? (
                          <>
                            <strong>{rec.title}</strong>
                            {selectedClassId && rec.scopeType === "year" && (
                              <span className="badge badge--role" style={{ marginLeft: 6 }}>
                                inherited
                              </span>
                            )}
                          </>
                        ) : (
                          <span className="muted">{hol ? "Non-school week" : "Not set"}</span>
                        )}
                      </td>
                      <td>{rec ? `${rec.items.length} words` : "—"}</td>
                      <td>
                        <span className={`badge ${badgeCls}`}>{statusLabel}</span>
                      </td>
                      <td>
                        <div className="action-group">
                          <button
                            type="button"
                            className="btn btn--secondary btn--sm"
                            onClick={() => openWeekEditor(monIso)}
                          >
                            {rec ? "Edit" : "+ Assign"}
                          </button>
                          {rec && (
                            <>
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                onClick={() => setPrintSchedule(rec)}
                              >
                                Print
                              </button>
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                title="Shift this week and all following weeks back 1 school week"
                                onClick={() => void handleShift(monIso, -1)}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="btn btn--secondary btn--sm"
                                title="Shift this week and all following weeks forward 1 school week"
                                onClick={() => void handleShift(monIso, 1)}
                              >
                                ↓
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editingWeekIso && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Edit weekly spelling list">
          <div className="modal-card">
            <div className="panel-header">
              <div>
                <h2 className="panel-title">{formatWeekRange(editingWeekIso)}</h2>
                <p className="muted" style={{ margin: "2px 0 0" }}>
                  {selectedClassId ? "Class override list" : `Shared ${yearGroupLabel(selectedYear)} list`} ·{" "}
                  {parsedDraft.length}/{FRIDAY_MAX_WORDS} words · {studioCount} matched to Oliver/Maisie audio
                </p>
              </div>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setEditingWeekIso(null)}
              >
                Close
              </button>
            </div>

            <form className="modal-form" onSubmit={(e) => void handleSaveWeek(e)}>
              <div className="modal-body">
                <label className="field">
                  <span>Rule / List Title</span>
                  <input
                    type="text"
                    placeholder="e.g. Week 4 — -ough words"
                    value={draftTitle}
                    maxLength={64}
                    onChange={(e) => setDraftTitle(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Words (one per line, optional <code>| sentence</code>)</span>
                  <textarea
                    rows={8}
                    value={draftWords}
                    onChange={(e) => setDraftWords(e.target.value)}
                    placeholder={"thought\nbrought\nenough | We have enough apples."}
                    required
                  />
                </label>
              </div>
              <div className="modal-footer modal-footer--between">
                {editingRecord ? (
                  <button
                    type="button"
                    className="btn btn--danger btn--sm"
                    disabled={saving}
                    onClick={() => void handleArchiveWeek(editingRecord.id)}
                  >
                    Archive Week
                  </button>
                ) : (
                  <span />
                )}
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() => setEditingWeekIso(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn--primary"
                    disabled={saving || parsedDraft.length === 0}
                  >
                    {saving ? "Saving…" : `Save (${parsedDraft.length} words)`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {showBulk && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Bulk import spelling weeks">
          <div className="modal-card">
            <div className="panel-header">
              <h2 className="panel-title">Bulk Import Weekly Spellings</h2>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setShowBulk(false)}>
                Close
              </button>
            </div>
            <form className="modal-form" onSubmit={(e) => void handleBulkImport(e)}>
              <div className="modal-body">
                <p className="muted" style={{ margin: 0 }}>
                  One week per line using <code>Title | word1, word2, word3</code>. Configured holiday weeks are skipped automatically.
                </p>
                <label className="field">
                  <span>First week (snaps to Monday)</span>
                  <input
                    type="date"
                    value={bulkStartIso}
                    onChange={(e) => setBulkStartIso(e.target.value)}
                    required
                  />
                </label>
                <label className="field">
                  <span>Weekly lists</span>
                  <textarea
                    rows={8}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={"Week 1 - Prefix un- | unhappy, undo, unfair\nWeek 2 - Prefix dis- | dislike, disappear, disobey"}
                    required
                  />
                </label>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn--secondary" onClick={() => setShowBulk(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={importing}>
                  {importing ? "Importing…" : "Import Weeks"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printSchedule && (
        <WorksheetModal
          kind="spelling"
          year={Math.min(6, Math.max(0, selectedYear)) as SchoolYear}
          customWords={itemsToWordEntries(printSchedule.items, selectedYear)}
          customTitle={`${printSchedule.title} (${formatWeekRange(printSchedule.weekStartIso)})`}
          onClose={() => setPrintSchedule(null)}
        />
      )}

      {spellingInsightsEnabled && patternsData && (
        <section className="panel" style={{ marginTop: "1rem" }}>
          <div className="panel-header">
            <h3 className="panel-title">Class Spelling Error Patterns (30 Days)</h3>
            <span className="muted" style={{ fontSize: "0.82rem" }}>
              {patternsData.totalErrors} anonymized pattern(s) · zero raw pupil text stored
            </span>
          </div>
          {patternsData.patterns.length === 0 ? (
            <p className="muted">
              Patterns appear automatically once pupils complete Spelling rounds using the on-screen keyboard.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pattern</th>
                    <th>Count</th>
                    <th>Share</th>
                    <th>Avg Backspaces</th>
                    <th>Pupils</th>
                    <th>Teaching Focus</th>
                  </tr>
                </thead>
                <tbody>
                  {patternsData.patterns.slice(0, 6).map((p) => (
                    <tr key={p.patternKey}>
                      <td><strong>{p.label}</strong></td>
                      <td>{p.count}</td>
                      <td>{p.sharePct}%</td>
                      <td>{p.avgBackspaces}</td>
                      <td>{p.affectedPupils}</td>
                      <td className="muted" style={{ fontSize: "0.82rem" }}>{p.tip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Keep HALF_TERMS referenced cleanly for half-term metadata display */}
      <div className="muted" style={{ padding: "0 1.25rem 1rem", fontSize: "0.78rem" }}>
        UK Academic Terms: {HALF_TERMS.map((t) => t.label).join(" · ")}
      </div>
    </div>
  );
}
