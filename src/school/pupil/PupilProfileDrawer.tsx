import { useCallback, useEffect, useState } from "react";
import { formatSkillLabel } from "../../shared/curriculumSkills";
import { useSchoolAssignedTasks, useSchoolFeatureFlags } from "../../shared/schoolFlags";

interface StickerItem {
  id: string;
  month: number;
  label: string;
  color: string;
  unlocked: boolean;
  progress: number;
  isCurrentMonth: boolean;
}

interface MilestoneItem {
  id: string;
  requiredCoins: number;
  celebration: string;
  celebrationLabel: string;
  frame: string;
  frameLabel: string;
  unlocksSeasonReplay?: boolean;
  unlocked: boolean;
}

interface RewardsPayload {
  weeklyBar: { filled: number; target: number; mondayIso: string };
  stickers: StickerItem[];
  milestones: MilestoneItem[];
  prefs: {
    equippedSticker: string | null;
    equippedCelebration: string | null;
    equippedFrame: string | null;
    equippedSeason: string | null;
  };
  lifetimeCoins: number;
  lifetimeHarvests: number;
}

interface ProgressPayload {
  skills: Array<{
    skillId: string;
    subject: string;
    attempts: number;
    pct: number;
    status: "secure" | "developing" | "next_step" | "building";
  }>;
  secureCount: number;
  developingCount: number;
  nextStepCount: number;
}

interface PupilProfileDrawerProps {
  onPrefsSynced: (prefs: {
    equippedSticker: { label: string; color: string } | null;
    equippedCelebration: string | null;
    equippedFrame: string | null;
  }) => void;
  onClose: () => void;
}

const STATUS_META = {
  secure: { label: "Strong", bg: "#dcfce7", fg: "#166534" },
  developing: { label: "Growing", bg: "#fef3c7", fg: "#92400e" },
  next_step: { label: "Next Step", bg: "#dbeafe", fg: "#1e40af" },
  building: { label: "Getting started", bg: "#f1f5f9", fg: "#475569" },
} as const;

export function PupilProfileDrawer({ onPrefsSynced, onClose }: PupilProfileDrawerProps) {
  const [tab, setTab] = useState<"progress" | "stickers" | "milestones">("progress");
  const [rewards, setRewards] = useState<RewardsPayload | null>(null);
  const [progress, setProgress] = useState<ProgressPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const featureFlags = useSchoolFeatureFlags();
  const assignedTasks = useSchoolAssignedTasks();

  const loadAll = useCallback(async () => {
    const [rRes, pRes] = await Promise.all([
      fetch("/api/school/pupil/rewards", { credentials: "same-origin", cache: "no-store" }),
      fetch("/api/school/pupil/progress", { credentials: "same-origin", cache: "no-store" }),
    ]);
    if (rRes.ok) setRewards((await rRes.json()) as RewardsPayload);
    if (pRes.ok) setProgress((await pRes.json()) as ProgressPayload);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function equip(patch: Record<string, string | null>) {
    setBusy(true);
    try {
      const res = await fetch("/api/school/pupil/prefs", {
        method: "PUT",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) return;
      const next = (await res.json()) as { prefs: RewardsPayload["prefs"] };
      setRewards((prev) => {
        if (!prev) return prev;
        const badge = next.prefs.equippedSticker
          ? prev.stickers.find((s) => s.id === next.prefs.equippedSticker)
          : null;
        onPrefsSynced({
          equippedSticker: badge ? { label: badge.label, color: badge.color } : null,
          equippedCelebration: next.prefs.equippedCelebration,
          equippedFrame: next.prefs.equippedFrame,
        });
        return { ...prev, prefs: next.prefs };
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="pupil-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="My Progress and Rewards"
    >
      <div className="pupil-modal-card">
        <div className="pupil-modal-head">
          <h2 style={{ margin: 0, fontSize: "1.25rem", fontFamily: '"Fredoka", sans-serif' }}>
            🏅 My Stuff
          </h2>
          <button type="button" className="pupil-pill-switch" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="pupil-modal-tabs" role="tablist" aria-label="My Stuff sections">
          {(
            [
              ["progress", "🗺 My Progress"],
              ["stickers", "🌟 Stickers & Week"],
              ["milestones", "🎉 Unlocks"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className="pupil-pill-switch"
              style={
                tab === id
                  ? { background: "#2563eb", color: "#ffffff" }
                  : { background: "#f1f5f9", color: "#334155" }
              }
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="pupil-modal-body">
          {tab === "progress" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {featureFlags.assignedTasks && assignedTasks.length > 0 && (
                <div style={{ padding: 12, borderRadius: 14, background: "#eff6ff", border: "2px solid #bfdbfe" }}>
                  <div style={{ fontWeight: 800, marginBottom: 6, color: "#1e3a8a" }}>
                    This Week&apos;s Class Tasks
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {assignedTasks.map((t) => (
                      <div
                        key={t.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "0.86rem",
                          fontWeight: 700,
                          color: t.done ? "#166534" : "#1e293b",
                        }}
                      >
                        <span>
                          {t.done ? "✓ " : "○ "}
                          {t.title}
                        </span>
                        <span style={{ fontSize: "0.78rem", opacity: 0.85 }}>
                          {Math.min(t.completedRounds, t.targetRounds)}/{t.targetRounds}
                          {t.dueIso ? ` · due ${t.dueIso}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p style={{ margin: 0, fontWeight: 700, color: "#475569", fontSize: "0.9rem" }}>
                Look how much greener your map is! This map is just for you — no scores compared with anyone else.
              </p>
              {!progress ? (
                <p style={{ margin: 0 }}>Loading…</p>
              ) : progress.skills.length === 0 ? (
                <p style={{ margin: 0, fontWeight: 700 }}>
                  Finish a practice round to start lighting up your map!
                </p>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8 }}>
                  {progress.skills.map((s) => {
                    const meta = STATUS_META[s.status];
                    return (
                      <div
                        key={s.skillId}
                        style={{
                          borderRadius: 12,
                          padding: "10px 12px",
                          background: meta.bg,
                          color: meta.fg,
                          fontWeight: 800,
                          fontSize: "0.82rem",
                        }}
                      >
                        <div>{formatSkillLabel(s.skillId)}</div>
                        <div style={{ fontSize: "0.75rem", opacity: 0.9 }}>
                          {meta.label} · {s.attempts} Qs
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "stickers" && (
            !rewards ? (
              <p style={{ margin: 0 }}>Loading…</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 14, background: "#eff6ff", border: "2px solid #bfdbfe" }}>
                  <div style={{ fontWeight: 800, marginBottom: 6 }}>
                    Weekly Practice Bar ({rewards.weeklyBar.filled} / {rewards.weeklyBar.target})
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {Array.from({ length: rewards.weeklyBar.target }, (_, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: 16,
                          borderRadius: 999,
                          background: i < rewards.weeklyBar.filled ? "#22c55e" : "#dbeafe",
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#475569", marginTop: 6, fontWeight: 700 }}>
                    Missing a day never wipes your progress!
                  </div>
                </div>

                <div className="pupil-sticker-grid">
                  {rewards.stickers.map((s) => {
                    const equipped = rewards.prefs.equippedSticker === s.id;
                    return (
                      <div
                        key={s.id}
                        className="pupil-sticker-tile"
                        style={{
                          border: `2px solid ${equipped ? s.color : s.unlocked ? "#a7f3d0" : "#e2e8f0"}`,
                          background: s.unlocked ? "#f0fdf4" : "#f8fafc",
                          opacity: s.unlocked ? 1 : 0.72,
                        }}
                      >
                        <svg width="26" height="26" viewBox="0 0 24 24" fill={s.unlocked ? s.color : "#cbd5e1"} aria-hidden="true">
                          <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
                        </svg>
                        <div style={{ fontSize: "0.76rem", fontWeight: 800 }}>{s.label}</div>
                        {s.unlocked ? (
                          <button
                            type="button"
                            className="pupil-pill-switch"
                            style={{ fontSize: "0.7rem" }}
                            disabled={busy}
                            onClick={() => void equip({ equippedSticker: equipped ? null : s.id })}
                          >
                            {equipped ? "Equipped ✓" : "Equip"}
                          </button>
                        ) : (
                          <div style={{ fontSize: "0.68rem", color: "#64748b", fontWeight: 700 }}>
                            {s.isCurrentMonth ? `${s.progress}/5 this month` : `Month ${s.month}`}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          )}

          {tab === "milestones" && (
            !rewards ? (
              <p style={{ margin: 0 }}>Loading…</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontWeight: 800, fontSize: "0.9rem" }}>
                  Lifetime Coins Earned: 🪙 {rewards.lifetimeCoins} (never spent away for unlocks!)
                </div>
                {rewards.milestones.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      borderRadius: 14,
                      padding: 12,
                      border: `2px solid ${m.unlocked ? "#86efac" : "#e2e8f0"}`,
                      background: m.unlocked ? "#ecfdf5" : "#f8fafc",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800 }}>
                        {m.requiredCoins}🪙 · {m.celebrationLabel} + {m.frameLabel}
                      </div>
                      {m.unlocksSeasonReplay && (
                        <div style={{ fontSize: "0.76rem", fontWeight: 700, color: "#047857" }}>
                          Includes favourite seasonal theme replay!
                        </div>
                      )}
                    </div>
                    {m.unlocked ? (
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          className="pupil-pill-switch"
                          disabled={busy}
                          onClick={() =>
                            void equip({
                              equippedCelebration:
                                rewards.prefs.equippedCelebration === m.celebration ? null : m.celebration,
                            })
                          }
                        >
                          {rewards.prefs.equippedCelebration === m.celebration ? "Effect ✓" : "Use Effect"}
                        </button>
                        <button
                          type="button"
                          className="pupil-pill-switch"
                          disabled={busy}
                          onClick={() =>
                            void equip({
                              equippedFrame: rewards.prefs.equippedFrame === m.frame ? null : m.frame,
                            })
                          }
                        >
                          {rewards.prefs.equippedFrame === m.frame ? "Frame ✓" : "Use Frame"}
                        </button>
                      </div>
                    ) : (
                      <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#64748b" }}>
                        {Math.max(0, m.requiredCoins - rewards.lifetimeCoins)} more to go
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
