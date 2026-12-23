import { useCallback, useEffect, useState } from "react";
import { A11yBar } from "../shared/A11yBar";
import { FarmZonesPanel, type FarmZonesData } from "./FarmZonesPanel";
import { GrownUpGateModal } from "./GrownUpGateModal";
import {
  type FarmCropId,
  type FarmTileKind,
  HOUSE_LABEL,
  MeadowPixelGrid,
  type MeadowTile,
  PLACEABLE_META,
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
  zones?: FarmZonesData;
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

const STAGE_LABEL = [
  "Bare soil",
  "Tilled soil",
  "Planted seeds",
  "Sprout",
  "Growing",
  "Tall plant",
  "Ripe — ready to harvest!",
];

export function FarmApp() {
  const [data, setData] = useState<FarmPayload | null>(null);
  const [yearGroup, setYearGroup] = useState(4);
  const [selectedIdx, setSelectedIdx] = useState<number | "house" | null>(0);
  const [movingFromIdx, setMovingFromIdx] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);

  const [showJar, setShowJar] = useState(false);
  const [showMiniBurst, setShowMiniBurst] = useState(false);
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

  async function postAction(body: Record<string, unknown>, okMsg?: string) {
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
        setSelectedIdx(idx);
        void postAction({ action: "move_tile", fromIndex: src, toIndex: idx }, "Moved!");
      } else {
        setError("Tap any green grass tile to move your item there.");
      }
      return;
    }
    setSelectedIdx(idx);
  }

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
      <section className="card card--rainbow card--wide start-screen" aria-label="My Farmyard">
        <div className="hub-nav-row hub-nav-row--split">
          <a className="back-link" href="/">← Home</a>
          <A11yBar allowReadAloud={false} />
        </div>

        <div className="farm-stage">
          <div className="farm-hud">
            <h1 className="title" style={{ margin: 0, fontSize: "1.6rem" }}>🌱 My Farm</h1>
            {data && (
              <div className="farm-hud-pills">
                <span className="farm-stat-pill farm-stat-pill--coin">🪙 {data.wallet.pocketCoins}</span>
                <span className="farm-stat-pill farm-stat-pill--jar">🏺 {data.wallet.savingsCoins}</span>
                <span className="farm-stat-pill farm-stat-pill--water">💧 {data.wallet.waterDrops}</span>
                {data.policy.remainingMins !== null && (
                  <span className="farm-stat-pill farm-stat-pill--time">
                    ⏱ {data.policy.remainingMins}m left
                  </span>
                )}
                <button type="button" className="sub-chip" onClick={() => setShowJar(true)}>
                  🏺 Savings Jar &amp; Goals
                </button>
              </div>
            )}
          </div>

          {error && <div className="banner banner--error" role="alert">{error}</div>}
          {toast && <div className="banner banner--success" role="status">{toast}</div>}

          {!data ? (
            <p className="subtitle">Loading your meadow…</p>
          ) : data.policy.quietModeActive ? (
            <div className="farm-rest-card">
              <h2 style={{ margin: 0 }}>Classroom Quiet Mode</h2>
              <p style={{ margin: 0, fontWeight: 700, color: "#334155" }}>
                Complete {data.policy.quietModeUnlockAfterRounds} practice round
                {data.policy.quietModeUnlockAfterRounds === 1 ? "" : "s"} first to open your farm during school hours. You are still earning Coins &amp; Free Water!
              </p>
              <a className="btn-primary" href="/blast/">Go to 5-Min Blast →</a>
            </div>
          ) : data.capReached ? (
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
          ) : (
            <>
              {pinnedGoal && (
                <div className="farm-goal-strip">
                  <div className="farm-goal-head">
                    <span>📌 Goal: {pinnedGoal.icon} {pinnedGoal.label}</span>
                    <span>
                      {Math.min(data.wallet.savingsCoins + data.wallet.pocketCoins, pinnedGoal.cost)} / {pinnedGoal.cost} 🪙
                    </span>
                  </div>
                  <div className="farm-progress-track">
                    <div
                      className="farm-progress-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(((data.wallet.savingsCoins + data.wallet.pocketCoins) / pinnedGoal.cost) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {movingFromIdx !== null && (
                <div className="banner banner--info" role="status" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span>Tap any green grass tile to move Plot {movingFromIdx + 1} there.</span>
                  <button type="button" className="sub-chip" onClick={() => setMovingFromIdx(null)}>
                    Cancel
                  </button>
                </div>
              )}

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
                  setSelectedIdx("house");
                }}
              />

              {selectedHouse && (
                <div className="farm-action-bar">
                  <div>
                    <strong>🏠 {HOUSE_LABEL[data.farm.houseLevel]}</strong> (Level {data.farm.houseLevel} of 3)
                  </div>
                  <div className="farm-action-btns">
                    {nextHouseGoal ? (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={busy || data.wallet.pocketCoins + data.wallet.savingsCoins < nextHouseGoal.cost}
                        onClick={() =>
                          void postAction(
                            { action: "buy_goal", goalId: nextHouseGoal.id },
                            `Upgraded to ${nextHouseGoal.label}!`
                          )
                        }
                      >
                        ⬆️ Upgrade to {nextHouseGoal.label} ({nextHouseGoal.cost}🪙)
                      </button>
                    ) : (
                      <span className="farm-stat-pill farm-stat-pill--coin">✨ Max Level Homestead!</span>
                    )}
                    {expandLabel && data.catalog.expandPlotCost > 0 && (
                      <button
                        type="button"
                        className="sub-chip"
                        disabled={busy || data.wallet.pocketCoins < data.catalog.expandPlotCost}
                        onClick={() =>
                          void postAction(
                            { action: "expand_plot" },
                            `Expanded to ${data.catalog.nextExpandSize === 22 ? "6×4" : "5×4"}!`
                          )
                        }
                      >
                        {expandLabel} ({data.catalog.expandPlotCost}🪙)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {selectedTile && (
                <div className="farm-action-bar">
                  <div>
                    <strong>Tile {selectedTile.index + 1}:</strong>{" "}
                    {selectedTile.kind === "grass"
                      ? "Open grass meadow"
                      : selectedTile.kind === "crop"
                        ? `${STAGE_LABEL[selectedTile.stage] ?? ""}${selectedTile.crop ? ` (${selectedTile.crop})` : ""}`
                        : `${PLACEABLE_META[selectedTile.kind].icon} ${PLACEABLE_META[selectedTile.kind].label}`}
                  </div>

                  <div className="farm-action-btns">
                    {/* Open Grass Tile Actions */}
                    {selectedTile.kind === "grass" && (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={busy}
                          onClick={() => void postAction({ action: "dig_plot", tileIndex: selectedTile.index }, "Crop bed dug!")}
                        >
                          ⛏ Dig Crop Plot (Free)
                        </button>
                        {data.farm.unplacedItems.map((itemId) => (
                          <button
                            key={itemId}
                            type="button"
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() =>
                              void postAction(
                                { action: "place_item", tileIndex: selectedTile.index, item: itemId },
                                `Placed ${PLACEABLE_META[itemId].label}!`
                              )
                            }
                          >
                            {PLACEABLE_META[itemId].icon} Place {PLACEABLE_META[itemId].label}
                          </button>
                        ))}
                      </>
                    )}

                    {/* Crop Bed Actions */}
                    {selectedTile.kind === "crop" && (
                      <>
                        {selectedTile.stage === 0 && (
                          <button
                            type="button"
                            className="btn-primary"
                            disabled={busy}
                            onClick={() => void postAction({ action: "till", tileIndex: selectedTile.index }, "Soil tilled!")}
                          >
                            ⛏ Till Soil
                          </button>
                        )}
                        {selectedTile.stage === 1 &&
                          data.catalog.crops.map((crop) => (
                            <button
                              key={crop.id}
                              type="button"
                              className="btn-secondary"
                              disabled={busy || data.wallet.pocketCoins < crop.seedCost}
                              onClick={() =>
                                void postAction(
                                  { action: "plant", tileIndex: selectedTile.index, crop: crop.id },
                                  `Planted ${crop.label}!`
                                )
                              }
                            >
                              Plant {crop.label} ({crop.seedCost === 0 ? "Free" : `${crop.seedCost}🪙`})
                            </button>
                          ))}
                        {selectedTile.stage >= 2 && selectedTile.stage < 6 && (
                          <>
                            {data.wallet.waterDrops > 0 && (
                              <button
                                type="button"
                                className="btn-primary"
                                disabled={busy}
                                onClick={() =>
                                  void postAction(
                                    { action: "water_free", tileIndex: selectedTile.index },
                                    "Watered with Free Water Drop!"
                                  )
                                }
                              >
                                💧 Free Water ({data.wallet.waterDrops})
                              </button>
                            )}
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={busy || data.wallet.pocketCoins < data.catalog.waterBuyCost}
                              onClick={() =>
                                void postAction(
                                  { action: "water_buy", tileIndex: selectedTile.index },
                                  "Watered!"
                                )
                              }
                            >
                              Buy Water ({data.catalog.waterBuyCost}🪙)
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={busy}
                              onClick={() => setShowMiniBurst(true)}
                            >
                              ⚡ 3-Q Mini-Burst
                            </button>
                          </>
                        )}
                        {selectedTile.stage === 6 && (
                          <button
                            type="button"
                            className="btn-primary"
                            disabled={busy}
                            onClick={() => void postAction({ action: "harvest", tileIndex: selectedTile.index })}
                          >
                            🌾 Harvest Crop!
                          </button>
                        )}
                        <button
                          type="button"
                          className="sub-chip"
                          disabled={busy}
                          onClick={() => setMovingFromIdx(selectedTile.index)}
                        >
                          ↔️ Move
                        </button>
                        {selectedTile.stage === 0 && (
                          <button
                            type="button"
                            className="sub-chip"
                            disabled={busy}
                            onClick={() => void postAction({ action: "clear_tile", tileIndex: selectedTile.index }, "Cleared back to grass.")}
                          >
                            🌿 Clear
                          </button>
                        )}
                      </>
                    )}

                    {/* Placed Building / Path / Orchard Actions */}
                    {selectedTile.kind !== "grass" && selectedTile.kind !== "crop" && (() => {
                      const placedKind = selectedTile.kind;
                      const meta = PLACEABLE_META[placedKind];
                      return (
                        <>
                          {(placedKind === "coop" ||
                            placedKind === "sheep" ||
                            placedKind === "cows") && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busy}
                              onClick={() => void postAction({ action: "feed_paddock" }, "Animals fed! Bonus coins earned!")}
                            >
                              {meta.icon} Feed Animals
                            </button>
                          )}
                          {placedKind === "windmill" && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busy}
                              onClick={() => void postAction({ action: "mill_grain" }, "Milled golden corn into flour! +25🪙")}
                            >
                              🌬️ Mill Corn
                            </button>
                          )}
                          {placedKind === "greenhouse" && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busy}
                              onClick={() => void postAction({ action: "greenhouse_grow" })}
                            >
                              🌿 Greenhouse Grow
                            </button>
                          )}
                          {placedKind === "tractor" && (
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busy}
                              onClick={() =>
                                void postAction(
                                  { action: "tractor_row", rowIndex: selectedRow },
                                  `Tractor ran across Row ${selectedRow + 1}!`
                                )
                              }
                            >
                              🚜 Run Row {selectedRow + 1}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-secondary"
                            disabled={busy}
                            onClick={() => setMovingFromIdx(selectedTile.index)}
                          >
                            ↔️ Move
                          </button>
                          <button
                            type="button"
                            className="sub-chip"
                            disabled={busy}
                            onClick={() =>
                              void postAction(
                                { action: "clear_tile", tileIndex: selectedTile.index },
                                `${meta.label} packed away safely.`
                              )
                            }
                          >
                            📦 Pack Away
                          </button>
                        </>
                      );
                    })()}

                    {expandLabel && data.catalog.expandPlotCost > 0 && (
                      <button
                        type="button"
                        className="sub-chip"
                        disabled={busy || data.wallet.pocketCoins < data.catalog.expandPlotCost}
                        onClick={() =>
                          void postAction({ action: "expand_plot" }, `Expanded to ${data.catalog.nextExpandSize === 22 ? "6×4" : "5×4"}!`)
                        }
                      >
                        {expandLabel} ({data.catalog.expandPlotCost}🪙)
                      </button>
                    )}
                  </div>
                </div>
              )}

              {data.zones && (
                <FarmZonesPanel
                  rowsCount={data.farm.rows}
                  unlocks={data.farm.unlocks}
                  zones={data.zones}
                  busy={busy}
                  onZoneAction={postAction}
                />
              )}
            </>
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

      {showMiniBurst && selectedTile && (
        <MiniBurstModal
          yearGroup={yearGroup}
          onComplete={(correct, total) => {
            if (correct >= 2) {
              void postAction({
                action: "mini_burst_advance",
                tileIndex: selectedTile.index,
                correct,
                total,
              });
            }
          }}
          onClose={() => setShowMiniBurst(false)}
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
