import { useState } from "react";

export interface FarmGoalDef {
  id: string;
  tier: 1 | 2 | 3 | 4;
  label: string;
  cost: number;
  icon: string;
}

export interface FarmWalletState {
  pocketCoins: number;
  savingsCoins: number;
  waterDrops: number;
  pinnedGoalId: string | null;
}

interface SavingsJarDrawerProps {
  wallet: FarmWalletState;
  goals: FarmGoalDef[];
  unlocks: string[];
  coopEligible: boolean;
  coopAlreadyClaimed: boolean;
  roundsThisWeek: number;
  onAction: (op: "deposit" | "withdraw" | "pin_goal" | "claim_coop_bonus", payload?: { amount?: number; goalId?: string }) => Promise<void>;
  onBuyGoal: (goalId: string) => Promise<void>;
  onClose: () => void;
}

export function SavingsJarDrawer({
  wallet,
  goals,
  unlocks,
  coopEligible,
  coopAlreadyClaimed,
  roundsThisWeek,
  onAction,
  onBuyGoal,
  onClose,
}: SavingsJarDrawerProps) {
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="farm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Savings Jar and Goals">
      <div className="farm-modal-card">
        <div className="farm-modal-head">
          <h2 style={{ margin: 0, fontSize: "1.25rem" }}>🏺 Savings Jar &amp; Farm Goals</h2>
          <button type="button" className="sub-chip" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="farm-modal-body">
          <div className="farm-hud-pills">
            <span className="farm-stat-pill farm-stat-pill--coin">🪙 Pocket: {wallet.pocketCoins}</span>
            <span className="farm-stat-pill farm-stat-pill--jar">🏺 Jar: {wallet.savingsCoins}</span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy || wallet.pocketCoins < 5}
              onClick={() => void run(() => onAction("deposit", { amount: 5 }))}
            >
              Save +5 🪙
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy || wallet.pocketCoins < 20}
              onClick={() => void run(() => onAction("deposit", { amount: 20 }))}
            >
              Save +20 🪙
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy || wallet.pocketCoins < 1}
              onClick={() => void run(() => onAction("deposit", { amount: wallet.pocketCoins }))}
            >
              Save All
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={busy || wallet.savingsCoins < 5}
              onClick={() => void run(() => onAction("withdraw", { amount: 5 }))}
            >
              Take Out 5
            </button>
          </div>

          <div
            style={{
              padding: "10px 12px",
              borderRadius: 14,
              background: coopEligible ? "#ecfdf5" : "#f8fafc",
              border: `2px solid ${coopEligible ? "#6ee7b7" : "#e2e8f0"}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: "0.88rem", fontWeight: 700 }}>
              {coopAlreadyClaimed
                ? "✓ Weekly +10% Co-op Saving Bonus claimed!"
                : `Weekly Co-op Bonus (+10%): ${Math.min(3, roundsThisWeek)}/3 rounds done this week`}
            </span>
            {coopEligible && (
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() => void run(() => onAction("claim_coop_bonus"))}
              >
                Claim +10%
              </button>
            )}
          </div>

          <div className="farm-goals-grid">
            {goals.map((g) => {
              const unlocked = unlocks.includes(g.id);
              const pinned = wallet.pinnedGoalId === g.id;
              const totalSaved = wallet.pocketCoins + wallet.savingsCoins;
              const canBuy = !unlocked && totalSaved >= g.cost;

              return (
                <div
                  key={g.id}
                  className={`farm-goal-card${unlocked ? " farm-goal-card--unlocked" : pinned ? " farm-goal-card--pinned" : ""}`}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
                    <span>{g.icon} {g.label}</span>
                    <span>{g.cost}🪙</span>
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#64748b", fontWeight: 700 }}>
                    Level {g.tier} Goal
                  </div>
                  {unlocked ? (
                    <span style={{ fontWeight: 800, color: "#047857", fontSize: "0.85rem" }}>
                      ✓ Unlocked!
                    </span>
                  ) : (
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="sub-chip"
                        disabled={busy}
                        onClick={() => void run(() => onAction("pin_goal", { goalId: pinned ? "" : g.id }))}
                      >
                        {pinned ? "📌 Pinned" : "Pin Goal"}
                      </button>
                      {canBuy && (
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: "5px 10px", fontSize: "0.8rem" }}
                          disabled={busy}
                          onClick={() => void run(() => onBuyGoal(g.id))}
                        >
                          Buy
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
