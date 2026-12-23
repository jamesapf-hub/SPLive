import { useEffect, useRef, useState } from "react";
import { buildDailyBlast, type BlastItem, type BlastYear } from "../daily/blastBuilder";
import {
  buildSmartBlast,
  extractReviewOutcome,
  type SmartBlastItem,
  type SmartSlot,
} from "../daily/smartSessionBuilder";
import type { ReviewOutcomeInput } from "../shared/curriculumSkills";
import { isSchoolPortalHost, recordSkillBatch } from "../shared/schoolSession";

interface MiniBurstModalProps {
  yearGroup: number;
  onComplete: (correct: number, total: number) => void;
  onClose: () => void;
}

interface BurstQuestion {
  prompt: string;
  answer: string;
  choices: string[];
  item: SmartBlastItem | null;
}

function itemToBurstQ(item: SmartBlastItem): BurstQuestion | null {
  if (item.kind === "times_table") {
    const ans = item.answer;
    const set = new Set<string>([String(ans)]);
    for (const delta of [-item.left, item.left, -2, 2, 1, -1, 10]) {
      const candidate = ans + delta;
      if (candidate > 0) set.add(String(candidate));
      if (set.size >= 4) break;
    }
    return {
      prompt: `${item.left} × ${item.right} = ?`,
      answer: String(ans),
      choices: [...set].sort(() => Math.random() - 0.5),
      item,
    };
  }
  if (item.kind === "quick_maths") {
    const ans = item.q.answer;
    const base = item.q.choices && item.q.choices.length >= 2 ? item.q.choices : null;
    if (base) {
      return { prompt: item.q.prompt, answer: ans, choices: base.slice(0, 4), item };
    }
    const n = Number(ans);
    if (Number.isFinite(n)) {
      const set = new Set<string>([ans, String(n + 1), String(Math.max(0, n - 1)), String(n + 2)]);
      return {
        prompt: item.q.prompt,
        answer: ans,
        choices: [...set].sort(() => Math.random() - 0.5),
        item,
      };
    }
    return null;
  }
  return null;
}

function buildFallbackQuestions(yearGroup: number, seedItems: BlastItem[] = []): BurstQuestion[] {
  const safeYear = Math.min(6, Math.max(0, yearGroup)) as BlastYear;
  const out: BurstQuestion[] = [];
  for (const it of seedItems) {
    const q = itemToBurstQ(it as SmartBlastItem);
    if (q && !out.some((x) => x.prompt === q.prompt)) out.push(q);
    if (out.length >= 3) break;
  }
  for (let attempt = 0; attempt < 5 && out.length < 3; attempt += 1) {
    const items = buildDailyBlast(safeYear);
    for (const it of items) {
      const q = itemToBurstQ(it);
      if (q && !out.some((x) => x.prompt === q.prompt)) out.push(q);
      if (out.length >= 3) break;
    }
  }
  while (out.length < 3) {
    const a = 2 + Math.floor(Math.random() * 8);
    const b = 2 + Math.floor(Math.random() * 8);
    const ans = a + b;
    out.push({
      prompt: `${a} + ${b} = ?`,
      answer: String(ans),
      choices: [String(ans), String(ans + 1), String(ans - 1), String(ans + 2)].sort(
        () => Math.random() - 0.5
      ),
      item: null,
    });
  }
  return out;
}

export function MiniBurstModal({ yearGroup, onComplete, onClose }: MiniBurstModalProps) {
  const safeYear = Math.min(6, Math.max(0, yearGroup)) as BlastYear;
  const [questions, setQuestions] = useState<BurstQuestion[] | null>(null);
  const [targetedCount, setTargetedCount] = useState(0);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);
  const outcomesRef = useRef<ReviewOutcomeInput[]>([]);
  const qStartRef = useRef(Date.now());

  useEffect(() => {
    let active = true;
    const load = async () => {
      let slots: SmartSlot[] = [];
      if (isSchoolPortalHost()) {
        try {
          const ctrl = new AbortController();
          const timer = window.setTimeout(() => ctrl.abort(), 1800);
          const res = await fetch("/api/school/pupil/smart-session?count=3", {
            credentials: "same-origin",
            cache: "no-store",
            signal: ctrl.signal,
          });
          window.clearTimeout(timer);
          if (res.ok) {
            const json = (await res.json()) as { slots?: SmartSlot[] };
            if (Array.isArray(json.slots)) slots = json.slots;
          }
        } catch {
          slots = [];
        }
      }
      if (!active) return;
      if (slots.length > 0) {
        const smartItems = buildSmartBlast(safeYear, slots, 3);
        const built = buildFallbackQuestions(safeYear, smartItems);
        setTargetedCount(smartItems.filter((s) => s.slotReason).length);
        setQuestions(built);
      } else {
        setQuestions(buildFallbackQuestions(safeYear));
      }
      qStartRef.current = Date.now();
    };
    void load();
    return () => {
      active = false;
    };
  }, [safeYear]);

  function handlePick(choice: string) {
    if (!questions) return;
    const cur = questions[index];
    const isRight = choice === cur.answer;
    const elapsedMs = Date.now() - qStartRef.current;
    if (cur.item) {
      const outcome = extractReviewOutcome(cur.item, safeYear, isRight, elapsedMs);
      if (outcome) outcomesRef.current.push(outcome);
    }

    const nextCorrect = correctCount + (isRight ? 1 : 0);
    setCorrectCount(nextCorrect);
    if (index + 1 >= questions.length) {
      setDone(true);
      onComplete(nextCorrect, questions.length);
      if (isSchoolPortalHost()) {
        recordSkillBatch({
          subject: "blast",
          yearGroup: safeYear,
          skillId: `blast.y${safeYear}.mini_burst`,
          mode: "gaps",
          correct: nextCorrect,
          total: questions.length,
          reviewOutcomes: outcomesRef.current,
        });
      }
    } else {
      setIndex((i) => i + 1);
      qStartRef.current = Date.now();
    }
  }

  return (
    <div className="farm-modal-backdrop" role="dialog" aria-modal="true" aria-label="3-Question Growth Mini-Burst">
      <div className="farm-modal-card">
        <div className="farm-modal-head">
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>⚡ Grow with 3 Questions</h2>
          <button type="button" className="sub-chip" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="farm-modal-body farm-modal-body--centered">
          <div style={{ width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 14 }}>
            {!questions ? (
              <p style={{ margin: "16px 0", fontWeight: 700, color: "#64748b" }}>
                Picking 3 questions for you…
              </p>
            ) : done ? (
              <>
                <p style={{ fontSize: "1.2rem", fontWeight: 800, margin: "8px 0" }}>
                  You got {correctCount} / {questions.length}!
                </p>
                <p style={{ margin: 0, color: "#475569", fontWeight: 700 }}>
                  {correctCount >= 2
                    ? "🌱 Your crop grew a stage!"
                    : "Nice try! Get 2 out of 3 right to grow the crop."}
                </p>
                <button type="button" className="btn-primary" onClick={onClose}>
                  Back to Farm
                </button>
              </>
            ) : (
              <>
                <p style={{ margin: 0, fontWeight: 800, color: "#64748b" }}>
                  Question {index + 1} of {questions.length} · Get 2/3 right to grow!
                  {targetedCount > 0 ? " · Smart Practice" : ""}
                </p>
                <div style={{ fontSize: "1.5rem", fontWeight: 900, padding: "12px 0" }}>
                  {questions[index].prompt}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {questions[index].choices.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="btn-secondary"
                      style={{ fontSize: "1.15rem", padding: "14px 10px" }}
                      onClick={() => handlePick(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
