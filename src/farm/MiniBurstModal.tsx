import { useMemo, useState } from "react";
import { buildDailyBlast, type BlastItem, type BlastYear } from "../daily/blastBuilder";

interface MiniBurstModalProps {
  yearGroup: number;
  onComplete: (correct: number, total: number) => void;
  onClose: () => void;
}

interface BurstQuestion {
  prompt: string;
  answer: string;
  choices: string[];
}

function itemToBurstQ(item: BlastItem): BurstQuestion | null {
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
    };
  }
  if (item.kind === "quick_maths") {
    const ans = item.q.answer;
    const base = item.q.choices && item.q.choices.length >= 2 ? item.q.choices : null;
    if (base) {
      return { prompt: item.q.prompt, answer: ans, choices: base.slice(0, 4) };
    }
    const n = Number(ans);
    if (Number.isFinite(n)) {
      const set = new Set<string>([ans, String(n + 1), String(Math.max(0, n - 1)), String(n + 2)]);
      return { prompt: item.q.prompt, answer: ans, choices: [...set].sort(() => Math.random() - 0.5) };
    }
    return null;
  }
  return null;
}

function generateThreeQuestions(yearGroup: number): BurstQuestion[] {
  const safeYear = Math.min(6, Math.max(0, yearGroup)) as BlastYear;
  const out: BurstQuestion[] = [];
  for (let attempt = 0; attempt < 5 && out.length < 3; attempt += 1) {
    const items = buildDailyBlast(safeYear);
    for (const it of items) {
      const q = itemToBurstQ(it);
      if (q && !out.some((x) => x.prompt === q.prompt)) {
        out.push(q);
      }
      if (out.length >= 3) break;
    }
  }
  // Safe fallback if a year's blast contained non-choice items only.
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
    });
  }
  return out;
}

export function MiniBurstModal({ yearGroup, onComplete, onClose }: MiniBurstModalProps) {
  const questions = useMemo(() => generateThreeQuestions(yearGroup), [yearGroup]);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [done, setDone] = useState(false);

  const cur = questions[index];

  function handlePick(choice: string) {
    const isRight = choice === cur.answer;
    const nextCorrect = correctCount + (isRight ? 1 : 0);
    setCorrectCount(nextCorrect);
    if (index + 1 >= questions.length) {
      setDone(true);
      onComplete(nextCorrect, questions.length);
    } else {
      setIndex((i) => i + 1);
    }
  }

  return (
    <div className="farm-modal-backdrop" role="dialog" aria-modal="true" aria-label="3-Question Growth Mini-Burst">
      <div className="farm-modal-card" style={{ maxWidth: 460, textAlign: "center" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>⚡ Grow with 3 Questions</h2>
          <button type="button" className="sub-chip" onClick={onClose}>
            Close
          </button>
        </div>

        {done ? (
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
            </p>
            <div style={{ fontSize: "1.5rem", fontWeight: 900, padding: "12px 0" }}>
              {cur.prompt}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {cur.choices.map((c) => (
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
  );
}
