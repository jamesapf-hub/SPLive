import { useMemo, useRef, useState, type FormEvent } from "react";

interface GrownUpGateModalProps {
  onSuccess: () => Promise<void>;
  onClose: () => void;
}

const PROBLEMS = [
  { a: 14, b: 7 },
  { a: 16, b: 8 },
  { a: 17, b: 6 },
  { a: 19, b: 4 },
  { a: 15, b: 9 },
  { a: 13, b: 8 },
];

/**
 * Zero-account at-home Grown-Up Gate (adult mental maths + 2-second hold).
 */
export function GrownUpGateModal({ onSuccess, onClose }: GrownUpGateModalProps) {
  const problem = useMemo(() => PROBLEMS[Math.floor(Math.random() * PROBLEMS.length)], []);
  const [answer, setAnswer] = useState("");
  const [holdPct, setHoldPct] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const holdTimerRef = useRef<number | null>(null);

  function startHold() {
    if (unlocked || holdTimerRef.current !== null) return;
    const started = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - started) / 2000) * 100);
      setHoldPct(pct);
      if (pct >= 100) {
        if (holdTimerRef.current !== null) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setUnlocked(true);
      }
    }, 50);
  }

  function stopHold() {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (!unlocked) setHoldPct(0);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!unlocked) {
      setError("Please hold the button for 2 seconds first.");
      return;
    }
    if (Number(answer.trim()) !== problem.a * problem.b) {
      setError("Not quite — please check the multiplication and try again.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unlock extra time.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="farm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Grown-Up Gate">
      <div className="farm-modal-card">
        <div className="farm-modal-head">
          <h2 style={{ margin: 0, fontSize: "1.18rem" }}>Ask a Grown-Up (+20 mins)</h2>
          <button type="button" className="sub-chip" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="farm-modal-body farm-modal-body--centered">
          <div style={{ width: "100%", maxWidth: 380, display: "flex", flexDirection: "column", gap: 14 }}>
            <p style={{ margin: 0, color: "#475569", fontSize: "0.9rem", fontWeight: 700 }}>
              At home only: hold to verify, then answer a quick adult check to unlock 20 extra minutes on the farm today.
            </p>

            {error && (
              <div style={{ background: "#fef2f2", color: "#991b1b", padding: "8px 12px", borderRadius: 10, fontWeight: 700, fontSize: "0.86rem" }}>
                {error}
              </div>
            )}

            <button
              type="button"
              className="btn-secondary farm-hold-btn"
              onPointerDown={startHold}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              disabled={unlocked}
            >
              <span className="farm-hold-progress" style={{ width: `${holdPct}%` }} aria-hidden="true" />
              <span style={{ position: "relative" }}>
                {unlocked ? "✓ Verified" : "Hold for 2 seconds"}
              </span>
            </button>

            <form onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <label style={{ fontWeight: 800, fontSize: "1.1rem" }}>
                What is {problem.a} × {problem.b}?
                <input
                  type="text"
                  inputMode="numeric"
                  className="pupil-gate-input"
                  style={{ marginTop: 8 }}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Answer"
                  required
                />
              </label>
              <button type="submit" className="btn-primary" disabled={busy || !unlocked}>
                {busy ? "Unlocking…" : "Unlock +20 Minutes Today"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
