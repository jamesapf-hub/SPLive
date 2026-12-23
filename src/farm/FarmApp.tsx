import { useCallback, useEffect, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { FarmTileOverlay, type BarnZonesSummary } from "./FarmTileOverlay";
import { GrownUpGateModal } from "./GrownUpGateModal";
import {
  type FarmCropId,
  type FarmTileKind,
  MeadowPixelGrid,
  type MeadowTile,
  seasonClassForDate,
} from "./MeadowPixelGrid";
import { MiniBurstModal } from "./MiniBurstModal";
import { SavingsJarDrawer, type FarmGoalDef, type FarmWalletState } from "./SavingsJarDrawer";

interface CropDef {
  id: FarmCropId;
  label: string;
  seedCost: number;
  harvestCoins: number;
}

type PlaceableId = Exclude<FarmTileKind, "grass" | "crop">;

interface FarmPayload {
  farm: {
    plotSize: number;
    cols: number;
    rows: number;
    houseLevel: 1 | 2 | 3;
    tiles: MeadowTile[];
    unlocks: string[];
    unplacedItems: PlaceableId[];
  };
  zones?: BarnZonesSummary;
  wallet: FarmWalletState & { lifetimeCoins: number; lifetimeHarvests: number };
  policy: {
    context: "school" | "home";
    quietModeActive: boolean;
    quietModeUnlockAfterRounds: number;
    roundsToday: number;
    dailyCapMins: number;
    effectiveCapMins: number;
    remainingMins: number | null;
    extendedToday: boolean;
    allowGrownupExtension: boolean;
  };
  capReached: boolean;
  canUseGrownupExtend: boolean;
  coopEligible: boolean;
  coopAlreadyClaimed: boolean;
  roundsThisWeek: number;
  catalog: {
    crops: CropDef[];
    goals: FarmGoalDef[];
    waterBuyCost: number;
    expandPlotCost: number;
    nextExpandSize: number | null;
  };
}

export function FarmApp() {
  const [data, setData] = useState<FarmPayload | null>(null);
  const [yearGroup, setYearGroup] = useState(4);
  const [selectedIdx, setSelectedIdx] = useState<number | "house" | null>(null);
  const [movingFromIdx, setMovingFromIdx] = useState<number | null>(null);
  const [miniBurstTileIdx, setMiniBurstTileIdx] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const [showJar, setShowJar] = useState(false);
  const [showGrownUp, setShowGrownUp] = useState(false);

  const loadFarm = useCallback(async () => {
    try {
      const [farmRes, meRes] = await Promise.all([
        fetch("/api/school/pupil/farm", { credentials: "same-origin", cache: "no-store" }),
        fetch("/api/school/pupil/me", { credentials: "same-origin", cache: "no-store" }),
      ]);
      if (meRes.ok) {
        const me = (await meRes.json()) as { pupil?: { yearGroup?: number } };
        if (typeof me.pupil?.yearGroup === "number") setYearGroup(me.pupil.yearGroup);
      }
      if (!farmRes.ok) return;
      const json = (await farmRes.json()) as FarmPayload;
      setData(json);
    } catch {
      setError("Could not load your farm right now. Check Wi-Fi and try again.");
    }
  }, []);

  useEffect(() => {
    void loadFarm();
  }, [loadFarm]);

  // Auto-dismiss transient toast feedback pill.
  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // 1-minute farmyard-only time heartbeat (paused if quiet mode or cap reached).
  useEffect(() => {
    if (!data || data.policy.quietModeActive || data.capReached) return undefined;
    const timer = window.setInterval(() => {
      void fetch("/api/school/pupil/farm/heartbeat", {
        method: "POST",
        credentials: "same-origin",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((hb: { remainingMins?: number | null; capReached?: boolean; canUseGrownupExtend?: boolean } | null) => {
          if (!hb) return;
          setData((prev) =>
            prev
              ? {
                  ...prev,
                  capReached: Boolean(hb.capReached),
                  canUseGrownupExtend: Boolean(hb.canUseGrownupExtend),
                  policy: { ...prev.policy, remainingMins: hb.remainingMins ?? prev.policy.remainingMins },
                }
              : prev
          );
        })
        .catch(() => undefined);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [data?.policy.quietModeActive, data?.capReached]);

  async function postAction(
    body: Record<string, unknown>,
    okMsg?: string,
    closeAfter = false
  ) {
    setBusy(true);
    setError("");
    setToast("");
    try {
      const res = await fetch("/api/school/pupil/farm/action", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: string; coinsEarned?: number; harvestedCrop?: string };
      if (!res.ok) {
        setError(json.error ?? "Action failed.");
        return;
      }
      if (okMsg) setToast(okMsg);
      else if (json.coinsEarned && json.harvestedCrop) {
        setToast(`Harvested ${json.harvestedCrop}! +${json.coinsEarned} 🪙`);
      }
      if (closeAfter) setSelectedIdx(null);
      await loadFarm();
    } catch {
      setError("Network error — try again in a moment.");
    } finally {
      setBusy(false);
    }
  }

  async function postSavings(
    op: "deposit" | "withdraw" | "pin_goal" | "claim_coop_bonus",
    payload?: { amount?: number; goalId?: string }
  ) {
    setError("");
    setToast("");
    const res = await fetch("/api/school/pupil/farm/savings", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op, ...(payload ?? {}) }),
    });
    const json = (await res.json()) as { error?: string; bonusCoins?: number };
    if (!res.ok) {
      setError(json.error ?? "Could not update Savings Jar.");
      return;
    }
    if (json.bonusCoins) setToast(`Co-op Saving Bonus! +${json.bonusCoins} 🪙 in your jar!`);
    await loadFarm();
  }

  async function handleGrownUpUnlock() {
    const res = await fetch("/api/school/pupil/farm/grownup-extend", {
      method: "POST",
      credentials: "same-origin",
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) throw new Error(json.error ?? "Could not extend farm time.");
    setShowGrownUp(false);
    setToast("Grown-up unlocked +20 extra minutes for today!");
    await loadFarm();
  }

  function handleTileClick(idx: number) {
    if (!data) return;
    if (movingFromIdx !== null) {
      const dest = data.farm.tiles[idx];
      if (idx === movingFromIdx) {
        setMovingFromIdx(null);
        return;
      }
      if (dest?.kind === "grass") {
        const src = movingFromIdx;
        setMovingFromIdx(null);
        setSelectedIdx(null);
        void postAction({ action: "move_tile", fromIndex: src, toIndex: idx }, "Moved!", true);
      } else {
        setError("Tap any green grass tile to move your item there.");
      }
      return;
    }
    setError("");
    setSelectedIdx(idx);
  }

  const seasonCls = seasonClassForDate();
  const selectedHouse = selectedIdx === "house";
  const selectedTile =
    data && typeof selectedIdx === "number" ? data.farm.tiles[selectedIdx] ?? null : null;
  const selectedRow =
    data && selectedTile
      ? selectedTile.index < data.farm.cols - 2
        ? 0
        : 1 + Math.floor((selectedTile.index - (data.farm.cols - 2)) / data.farm.cols)
      : 0;
  const nextHouseGoal =
    data?.farm.houseLevel === 1
      ? data.catalog.goals.find((g) => g.id === "house_2") ?? null
      : data?.farm.houseLevel === 2
        ? data.catalog.goals.find((g) => g.id === "house_3") ?? null
        : null;
  const pinnedGoal =
    data?.wallet.pinnedGoalId
      ? data.catalog.goals.find((g) => g.id === data.wallet.pinnedGoalId) ?? null
      : null;

  const expandLabel =
    data?.catalog.nextExpandSize === 18
      ? "+ Expand 5×4"
      : data?.catalog.nextExpandSize === 22
        ? "+ Expand 6×4"
        : null;

  return (
    <main className="app-shell">
      <section className="card card--rainbow card--wide farm-card" aria-label="My Farmyard">
        <div className={`farm-world ${seasonCls}`}>
          {/* Full-bleed countryside horizon with floating single-row HUD */}
          <header className="farm-horizon-band">
            <div className="farm-horizon-art" aria-hidden="true">
              <img
                src="/farm/horizon.png"
                alt=""
                className="farm-horizon-bg"
                draggable={false}
              />
            </div>

            <div className="farm-hud-overlay">
              <a className="farm-hud-chip" href="/">← Home</a>

              {data && (
                <div className="farm-hud-pills">
                  <span className="farm-stat-pill farm-stat-pill--coin" title="Pocket Coins">
                    🪙 {data.wallet.pocketCoins}
                  </span>
                  <span className="farm-stat-pill farm-stat-pill--jar" title="Savings Jar">
                    🏺 {data.wallet.savingsCoins}
                  </span>
                  <span className="farm-stat-pill farm-stat-pill--water" title="Free Water Drops">
                    💧 {data.wallet.waterDrops}
                  </span>
                  {data.policy.remainingMins !== null && (
                    <span className="farm-stat-pill farm-stat-pill--time" title="Time remaining today">
                      ⏱ {data.policy.remainingMins}m
                    </span>
                  )}
                  {pinnedGoal && (
                    <button
                      type="button"
                      className="farm-hud-chip farm-hud-chip--goal"
                      onClick={() => setShowJar(true)}
                      title={`Goal: ${pinnedGoal.label}`}
                    >
                      📌 {pinnedGoal.icon} {Math.min(data.wallet.savingsCoins + data.wallet.pocketCoins, pinnedGoal.cost)}/{pinnedGoal.cost}
                    </button>
                  )}
                  {data.farm.unplacedItems.length > 0 && (
                    <span className="farm-stat-pill farm-stat-pill--coin" title="Tap any grass tile to place">
                      📦 {data.farm.unplacedItems.length} to place
                    </span>
                  )}
                  <button
                    type="button"
                    className="farm-hud-chip"
                    onClick={() => setShowJar(true)}
                  >
                    🏺 Goals
                  </button>
                </div>
              )}

              <A11yBar allowReadAloud={false} />
            </div>
          </header>

          {/* Main full-bleed meadow */}
          {!data ? (
            <div className="farm-state-stage">
              <p className="subtitle" style={{ color: "#ffffff", textShadow: "0 1px 3px rgba(15,23,42,0.45)" }}>
                Loading your meadow…
              </p>
            </div>
          ) : data.policy.quietModeActive ? (
            <div className="farm-state-stage">
              <div className="farm-rest-card">
                <h2 style={{ margin: 0 }}>Classroom Quiet Mode</h2>
                <p style={{ margin: 0, fontWeight: 700, color: "#334155" }}>
                  Complete {data.policy.quietModeUnlockAfterRounds} practice round
                  {data.policy.quietModeUnlockAfterRounds === 1 ? "" : "s"} first to open your farm during school hours. You are still earning Coins &amp; Free Water!
                </p>
                <a className="btn-primary" href="/blast/">Go to 5-Min Blast →</a>
              </div>
            </div>
          ) : data.capReached ? (
            <div className="farm-state-stage">
              <div className="farm-rest-card">
                <h2 style={{ margin: 0 }}>Your farm is resting until tomorrow</h2>
                <p style={{ margin: 0, fontWeight: 700, color: "#334155" }}>
                  You can still practise and save Coins &amp; Water Drops — your crops never wilt!
                </p>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                  <a className="btn-primary" href="/blast/">Keep Practising →</a>
                  {data.canUseGrownupExtend && (
                    <button type="button" className="btn-secondary" onClick={() => setShowGrownUp(true)}>
                      Ask a grown-up for +20 mins
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <MeadowPixelGrid
              cols={data.farm.cols}
              rows={data.farm.rows}
              houseLevel={data.farm.houseLevel}
              tiles={data.farm.tiles}
              unlocks={data.farm.unlocks}
              selectedTileIndex={typeof selectedIdx === "number" ? selectedIdx : null}
              selectedHouse={selectedHouse}
              movingFromIndex={movingFromIdx}
              onSelectTile={handleTileClick}
              onSelectHouse={() => {
                setMovingFromIdx(null);
                setError("");
                setSelectedIdx("house");
              }}
            />
          )}

          {/* Floating bottom status pills (Move mode / Toast / Error) */}
          {(movingFromIdx !== null || error || toast) && (
            <div className="farm-floating-stack">
              {movingFromIdx !== null && (
                <div className="farm-float-pill farm-float-pill--info" role="status">
                  <span>Tap any green grass tile to move Plot {movingFromIdx + 1} there.</span>
                  <button type="button" className="sub-chip" onClick={() => setMovingFromIdx(null)}>
                    Cancel
                  </button>
                </div>
              )}
              {error && (
                <div className="farm-float-pill farm-float-pill--error" role="alert">
                  <span>{error}</span>
                  <button type="button" className="farm-float-dismiss" aria-label="Dismiss" onClick={() => setError("")}>
                    ✕
                  </button>
                </div>
              )}
              {toast && (
                <div className="farm-float-pill farm-float-pill--success" role="status">
                  {toast}
                </div>
              )}
            </div>
          )}

          {/* Contextual click-to-act overlay popup */}
          {data &&
            !data.policy.quietModeActive &&
            !data.capReached &&
            movingFromIdx === null &&
            selectedIdx !== null && (
              <FarmTileOverlay
                selectedHouse={selectedHouse}
                selectedTile={selectedTile}
                selectedRow={selectedRow}
                houseLevel={data.farm.houseLevel}
                nextHouseGoal={nextHouseGoal}
                expandLabel={expandLabel}
                expandPlotCost={data.catalog.expandPlotCost}
                nextExpandSize={data.catalog.nextExpandSize}
                wallet={data.wallet}
                crops={data.catalog.crops}
                waterBuyCost={data.catalog.waterBuyCost}
                unplacedItems={data.farm.unplacedItems}
                unlocks={data.farm.unlocks}
                zones={data.zones}
                busy={busy}
                onAction={postAction}
                onStartMove={(idx) => {
                  setSelectedIdx(null);
                  setMovingFromIdx(idx);
                }}
                onOpenMiniBurst={(idx) => {
                  setSelectedIdx(null);
                  setMiniBurstTileIdx(idx);
                }}
                onClose={() => setSelectedIdx(null)}
              />
            )}
        </div>
      </section>

      {showJar && data && (
        <SavingsJarDrawer
          wallet={data.wallet}
          goals={data.catalog.goals}
          unlocks={data.farm.unlocks}
          coopEligible={data.coopEligible}
          coopAlreadyClaimed={data.coopAlreadyClaimed}
          roundsThisWeek={data.roundsThisWeek}
          onAction={postSavings}
          onBuyGoal={(goalId) => postAction({ action: "buy_goal", goalId }, "New Farmyard item unlocked!")}
          onClose={() => setShowJar(false)}
        />
      )}

      {miniBurstTileIdx !== null && (
        <MiniBurstModal
          yearGroup={yearGroup}
          onComplete={(correct, total) => {
            const tileIdx = miniBurstTileIdx;
            if (correct >= 2 && tileIdx !== null) {
              void postAction({
                action: "mini_burst_advance",
                tileIndex: tileIdx,
                correct,
                total,
              });
            }
          }}
          onClose={() => setMiniBurstTileIdx(null)}
        />
      )}

      {showGrownUp && (
        <GrownUpGateModal
          onSuccess={handleGrownUpUnlock}
          onClose={() => setShowGrownUp(false)}
        />
      )}
    </main>
  );
}
