import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  staffApi,
  yearGroupLabel,
  type AssignmentsResponse,
  type ClassRecord,
  type StaffRole,
} from "./api";

interface AssignmentsTabProps {
  role: StaffRole;
  classes: ClassRecord[];
  decryptedNames: Record<string, string> | null;
}

const SUBJECT_OPTIONS = [
  { value: "blast", label: "5-Min Blast" },
  { value: "maths", label: "Year Maths" },
  { value: "mtc", label: "Times Tables / MTC" },
  { value: "words", label: "Spellings" },
  { value: "phonics", label: "Phonics" },
  { value: "gps", label: "GPS / SPaG" },
  { value: "reading", label: "Reading" },
];

export function AssignmentsTab({ role, classes, decryptedNames }: AssignmentsTabProps) {
  const activeClasses = classes.filter((c) => !c.archived);
  const [classId, setClassId] = useState(activeClasses[0]?.id ?? "");
  const [data, setData] = useState<AssignmentsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [safeMode, setSafeMode] = useState(false);

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("mtc");
  const [targetRounds, setTargetRounds] = useState(2);
  const [dueIso, setDueIso] = useState("");
  const [creating, setCreating] = useState(false);

  const canEdit = role === "admin" || role === "teacher";

  useEffect(() => {
    if (!classId && activeClasses.length > 0) {
      setClassId(activeClasses[0].id);
    }
  }, [activeClasses, classId]);

  const load = useCallback(async (cid: string) => {
    if (!cid) return;
    setLoading(true);
    setError("");
    try {
      const res = await staffApi.listAssignments(cid);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load assignments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (classId) void load(classId);
  }, [classId, load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!classId || title.trim().length < 2) return;
    setCreating(true);
    setError("");
    try {
      await staffApi.createAssignment({
        classId,
        title: title.trim(),
        subject,
        skillId: "*",
        targetRounds,
        dueIso: dueIso || undefined,
      });
      setTitle("");
      setDueIso("");
      await load(classId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create task.");
    } finally {
      setCreating(false);
    }
  }

  async function handleArchive(id: string) {
    if (!window.confirm("Remove this weekly task from the class grid?")) return;
    try {
      await staffApi.deleteAssignment(id);
      await load(classId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove task.");
    }
  }

  if (activeClasses.length === 0) {
    return (
      <section className="panel">
        <p className="muted">Create a class in Classes &amp; Pupils first to set weekly tasks.</p>
      </section>
    );
  }

  return (
    <section className="panel" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div className="panel-header">
        <h2 className="panel-title">Weekly Assigned Tasks</h2>
        <div className="w3-row-wrap">
          <select
            className="w3-select"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
          >
            {activeClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label} ({yearGroupLabel(c.yearGroup)})
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={() => setSafeMode((prev) => !prev)}
          >
            {safeMode ? "Show Names" : "Whiteboard Safe Mode"}
          </button>
        </div>
      </div>

      {error && <div className="banner banner--error">{error}</div>}

      {canEdit && (
        <form className="w3-assign-form" onSubmit={(e) => void handleCreate(e)}>
          <input
            type="text"
            className="w3-input"
            placeholder="Task title (e.g. 2× Times Tables)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            minLength={2}
            maxLength={80}
            required
          />
          <select
            className="w3-select"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            {SUBJECT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            className="w3-input"
            style={{ width: 90 }}
            min={1}
            max={20}
            value={targetRounds}
            onChange={(e) => setTargetRounds(Number(e.target.value))}
            title="Target rounds"
          />
          <input
            type="date"
            className="w3-input"
            value={dueIso}
            onChange={(e) => setDueIso(e.target.value)}
            title="Optional due date"
          />
          <button type="submit" className="btn btn--primary btn--sm" disabled={creating}>
            {creating ? "Assigning…" : "Assign Task"}
          </button>
        </form>
      )}

      {loading && !data ? (
        <p className="muted">Loading completion grid…</p>
      ) : !data || data.assignments.length === 0 ? (
        <p className="muted">No tasks assigned for this class yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Pupil</th>
                {data.assignments.map((a) => (
                  <th key={a.id}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{a.title}</span>
                      {canEdit && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          style={{ padding: "1px 5px", fontSize: "0.7rem" }}
                          title="Remove task"
                          onClick={() => void handleArchive(a.id)}
                        >
                          ×
                        </button>
                      )}
                    </div>
                    <div className="muted" style={{ fontSize: "0.72rem", fontWeight: 500 }}>
                      {a.targetRounds} round(s){a.dueIso ? ` · due ${a.dueIso}` : ""}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.pupils.map((p, idx) => {
                const label = safeMode
                  ? `Pupil ${idx + 1}`
                  : decryptedNames?.[p.id] || p.handle;
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{label}</strong>
                      {!safeMode && decryptedNames?.[p.id] && (
                        <div className="muted" style={{ fontSize: "0.75rem" }}>
                          {p.handle}
                        </div>
                      )}
                    </td>
                    {data.assignments.map((a) => {
                      const prog = p.progress[a.id];
                      const done = Boolean(prog?.done);
                      return (
                        <td key={a.id}>
                          <span className={`badge ${done ? "badge--ok" : ""}`}>
                            {done ? "✓ " : ""}
                            {prog?.completed ?? 0}/{prog?.target ?? a.targetRounds}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
