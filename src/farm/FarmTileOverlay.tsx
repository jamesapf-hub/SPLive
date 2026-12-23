import { useEffect } from "react";
import {
  type FarmCropId,
  type FarmTileKind,
  HOUSE_LABEL,
  type MeadowTile,
  PLACEABLE_META,
  spriteForTile,
} from "./MeadowPixelGrid";
import type { FarmGoalDef, FarmWalletState } from "./SavingsJarDrawer";

type PlaceableId = Exclude<FarmTileKind, "grass" | "crop">;

interface CropDef {
  id: FarmCropId;
  label: string;
  seedCost: number;
  harvestCoins: number;
}

export interface BarnZonesSummary {
  barnCrops: { corn: number; carrot: number; strawberry: number; pumpkin: number };
  greenhouseStage: number;
  paddockFedAt: number | null;
  windmillLastAt: number | null;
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

interface FarmTileOverlayProps {
  selectedHouse: boolean;
  selectedTile: MeadowTile | null;
  selectedRow: number;
  houseLevel: 1 | 2 | 3;
  nextHouseGoal: FarmGoalDef | null;
  expandLabel: string | null;
  expandPlotCost: number;
  nextExpandSize: number | null;
  wallet: FarmWalletState;
  crops: CropDef[];
  waterBuyCost: number;
  unplacedItems: PlaceableId[];
  unlocks: string[];
  zones?: BarnZonesSummary;
  busy: boolean;
  onAction: (body: Record<string, unknown>, okMsg?: string, closeAfter?: boolean) => Promise<void>;
  onStartMove: (tileIndex: number) => void;
  onOpenMiniBurst: (tileIndex: number) => void;
  onClose: () => void;
}

export function FarmTileOverlay({
  selectedHouse,
  selectedTile,
  selectedRow,
  houseLevel,
  nextHouseGoal,
  expandLabel,
  expandPlotCost,
  nextExpandSize,
  wallet,
  crops,
  waterBuyCost,
  unplacedItems,
  unlocks,
  zones,
  busy,
  onAction,
  onStartMove,
  onOpenMiniBurst,
  onClose,
}: FarmTileOverlayProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!selectedHouse && !selectedTile) return null;

  const totalBarnCrops = zones
    ? zones.barnCrops.corn +
      (zones.barnCrops.carrot ?? 0) +
      zones.barnCrops.strawberry +
      zones.barnCrops.pumpkin
    : 0;

  let thumbSrc = `/farm/house-tile-${houseLevel}.png`;
  let title = HOUSE_LABEL[houseLevel];
  let subtitle = `Level ${houseLevel} of 3 Homestead`;

  if (!selectedHouse && selectedTile) {
    thumbSrc = spriteForTile(selectedTile);
    if (selectedTile.kind === "grass") {
      title = `Plot ${selectedTile.index + 1}`;
      subtitle = "Open grass meadow";
    } else if (selectedTile.kind === "crop") {
      const cropLabel = selectedTile.crop
        ? crops.find((c) => c.id === selectedTile.crop)?.label ?? selectedTile.crop
        : "Crop Bed";
      title = selectedTile.crop ? `${cropLabel} (Plot ${selectedTile.index + 1})` : `Plot ${selectedTile.index + 1}`;
      subtitle = STAGE_LABEL[selectedTile.stage] ?? "";
    } else {
      const meta = PLACEABLE_META[selectedTile.kind];
      title = `${meta.icon} ${meta.label}`;
      subtitle = `Plot ${selectedTile.index + 1}`;
    }
  }

  return (
    <div
      className="farm-tile-overlay"
      role="dialog"
      aria-modal="false"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="farm-tile-popover">
        <div className="farm-tile-popover-head">
          <div className="farm-tile-popover-id">
            <img src={thumbSrc} alt="" className="farm-tile-thumb" draggable={false} />
            <div style={{ minWidth: 0 }}>
              <h2 className="farm-tile-popover-title">{title}</h2>
              <p className="farm-tile-popover-sub">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            className="farm-tile-close"
            aria-label="Close"
            onClick={onClose}
          >
            ✕
          </button>
        </div>

        <div className="farm-tile-popover-body">
          <div className="farm-tile-popover-content">
          {/* Farmhouse Overlay */}
          {selectedHouse && (
            <>
              {nextHouseGoal ? (
                <button
                  type="button"
                  className="btn-primary farm-overlay-btn"
                  disabled={busy || wallet.pocketCoins + wallet.savingsCoins < nextHouseGoal.cost}
                  onClick={() =>
                    void onAction(
                      { action: "buy_goal", goalId: nextHouseGoal.id },
                      `Upgraded to ${nextHouseGoal.label}!`,
                      false
                    )
                  }
                >
                  ⬆️ Upgrade to {nextHouseGoal.label} ({nextHouseGoal.cost}🪙)
                </button>
              ) : (
                <span className="farm-stat-pill farm-stat-pill--coin" style={{ alignSelf: "center" }}>
                  ✨ Max Level Homestead!
                </span>
              )}

              {expandLabel && expandPlotCost > 0 && (
                <button
                  type="button"
                  className="btn-secondary farm-overlay-btn"
                  disabled={busy || wallet.pocketCoins < expandPlotCost}
                  onClick={() =>
                    void onAction(
                      { action: "expand_plot" },
                      `Expanded to ${nextExpandSize === 22 ? "6×4" : "5×4"}!`,
                      true
                    )
                  }
                >
                  {expandLabel} ({expandPlotCost}🪙)
                </button>
              )}

              {zones && (
                <div className="farm-barn-strip" aria-label="Barn stock">
                  <span className="farm-barn-title">🏠 Barn Stock</span>
                  <div className="farm-barn-chips">
                    <span>🌽 {zones.barnCrops.corn}</span>
                    <span>🥕 {zones.barnCrops.carrot ?? 0}</span>
                    <span>🍓 {zones.barnCrops.strawberry}</span>
                    <span>🎃 {zones.barnCrops.pumpkin}</span>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Open Grass Overlay */}
          {!selectedHouse && selectedTile && selectedTile.kind === "grass" && (
            <>
              <button
                type="button"
                className="btn-primary farm-overlay-btn"
                disabled={busy}
                onClick={() =>
                  void onAction(
                    { action: "dig_plot", tileIndex: selectedTile.index },
                    "Crop bed dug!",
                    false
                  )
                }
              >
                ⛏ Dig Crop Plot (Free)
              </button>

              {unplacedItems.length > 0 && (
                <div className="farm-overlay-grid">
                  {unplacedItems.map((itemId) => (
                    <button
                      key={itemId}
                      type="button"
                      className="btn-secondary farm-overlay-sm-btn"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          { action: "place_item", tileIndex: selectedTile.index, item: itemId },
                          `Placed ${PLACEABLE_META[itemId].label}!`,
                          true
                        )
                      }
                    >
                      {PLACEABLE_META[itemId].icon} Place {PLACEABLE_META[itemId].label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Crop Bed Overlay */}
          {!selectedHouse && selectedTile && selectedTile.kind === "crop" && (
            <>
              {selectedTile.stage === 0 && (
                <>
                  <button
                    type="button"
                    className="btn-primary farm-overlay-btn"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        { action: "till", tileIndex: selectedTile.index },
                        "Soil tilled!",
                        false
                      )
                    }
                  >
                    ⛏ Till Soil
                  </button>
                  <div className="farm-overlay-sec-row">
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() => onStartMove(selectedTile.index)}
                    >
                      ↔️ Move
                    </button>
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          { action: "clear_tile", tileIndex: selectedTile.index },
                          "Cleared back to grass.",
                          true
                        )
                      }
                    >
                      🌿 Clear
                    </button>
                  </div>
                </>
              )}

              {selectedTile.stage === 1 && (
                <>
                  <div className="farm-seed-grid">
                    {crops.map((crop) => (
                      <button
                        key={crop.id}
                        type="button"
                        className="btn-secondary farm-overlay-sm-btn"
                        disabled={busy || wallet.pocketCoins < crop.seedCost}
                        onClick={() =>
                          void onAction(
                            { action: "plant", tileIndex: selectedTile.index, crop: crop.id },
                            `Planted ${crop.label}!`,
                            false
                          )
                        }
                      >
                        {crop.label} ({crop.seedCost === 0 ? "Free" : `${crop.seedCost}🪙`})
                      </button>
                    ))}
                  </div>
                  <div className="farm-overlay-sec-row">
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() => onStartMove(selectedTile.index)}
                    >
                      ↔️ Move
                    </button>
                  </div>
                </>
              )}

              {selectedTile.stage >= 2 && selectedTile.stage < 6 && (
                <>
                  <div className="farm-stage-track-wrap">
                    <div className="farm-stage-label">Stage {selectedTile.stage} / 6</div>
                    <div className="farm-progress-track">
                      <div
                        className="farm-progress-fill"
                        style={{
                          width: `${Math.round((selectedTile.stage / 6) * 100)}%`,
                          background: "#22c55e",
                        }}
                      />
                    </div>
                  </div>

                  {wallet.waterDrops > 0 && (
                    <button
                      type="button"
                      className="btn-primary farm-overlay-btn"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          { action: "water_free", tileIndex: selectedTile.index },
                          "Watered with Free Water Drop!",
                          false
                        )
                      }
                    >
                      💧 Free Water ({wallet.waterDrops})
                    </button>
                  )}

                  <div className="farm-overlay-grid">
                    <button
                      type="button"
                      className="btn-secondary farm-overlay-sm-btn"
                      disabled={busy || wallet.pocketCoins < waterBuyCost}
                      onClick={() =>
                        void onAction(
                          { action: "water_buy", tileIndex: selectedTile.index },
                          "Watered!",
                          false
                        )
                      }
                    >
                      💧 Buy Water ({waterBuyCost}🪙)
                    </button>
                    <button
                      type="button"
                      className="btn-secondary farm-overlay-sm-btn"
                      disabled={busy}
                      onClick={() => onOpenMiniBurst(selectedTile.index)}
                    >
                      ⚡ 3-Q Mini-Burst
                    </button>
                  </div>

                  <div className="farm-overlay-sec-row">
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() => onStartMove(selectedTile.index)}
                    >
                      ↔️ Move
                    </button>
                  </div>
                </>
              )}

              {selectedTile.stage === 6 && (
                <>
                  <button
                    type="button"
                    className="btn-primary farm-overlay-btn"
                    disabled={busy}
                    onClick={() =>
                      void onAction(
                        { action: "harvest", tileIndex: selectedTile.index },
                        undefined,
                        true
                      )
                    }
                  >
                    🌾 Harvest Crop!
                  </button>
                  <div className="farm-overlay-sec-row">
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() => onStartMove(selectedTile.index)}
                    >
                      ↔️ Move
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {/* Placed Building / Path / Orchard Overlay */}
          {!selectedHouse &&
            selectedTile &&
            selectedTile.kind !== "grass" &&
            selectedTile.kind !== "crop" &&
            (() => {
              const placedKind = selectedTile.kind;
              const meta = PLACEABLE_META[placedKind];
              const isPaddock = placedKind === "coop" || placedKind === "sheep" || placedKind === "cows";
              const paddockPayout = unlocks.includes("cows") ? 30 : unlocks.includes("sheep") ? 22 : 12;

              return (
                <>
                  {isPaddock && (
                    <>
                      <p className="farm-overlay-hint">
                        Feed 1 crop from your barn → +{paddockPayout}🪙 ({totalBarnCrops} in barn)
                      </p>
                      <button
                        type="button"
                        className="btn-primary farm-overlay-btn"
                        disabled={busy || totalBarnCrops < 1}
                        onClick={() =>
                          void onAction(
                            { action: "feed_paddock" },
                            "Animals fed! Bonus coins earned!",
                            true
                          )
                        }
                      >
                        {meta.icon} Feed Animals (+{paddockPayout}🪙)
                      </button>
                    </>
                  )}

                  {placedKind === "windmill" && (
                    <>
                      <p className="farm-overlay-hint">
                        Mill 1 corn → +25🪙 flour ({zones?.barnCrops.corn ?? 0} corn in barn)
                      </p>
                      <button
                        type="button"
                        className="btn-primary farm-overlay-btn"
                        disabled={busy || (zones?.barnCrops.corn ?? 0) < 1}
                        onClick={() =>
                          void onAction(
                            { action: "mill_grain" },
                            "Milled golden corn into flour! +25🪙",
                            true
                          )
                        }
                      >
                        🌬️ Mill Corn (+25🪙)
                      </button>
                    </>
                  )}

                  {placedKind === "greenhouse" && (
                    <>
                      <p className="farm-overlay-hint">
                        Stage {zones?.greenhouseStage ?? 0}/6 · Double growth speed!
                      </p>
                      <button
                        type="button"
                        className="btn-primary farm-overlay-btn"
                        disabled={busy}
                        onClick={() =>
                          void onAction(
                            { action: "greenhouse_grow" },
                            (zones?.greenhouseStage ?? 0) >= 6
                              ? "Greenhouse harvested! +45🪙"
                              : "Greenhouse boosted +2 stages!",
                            true
                          )
                        }
                      >
                        {(zones?.greenhouseStage ?? 0) >= 6
                          ? "🌿 Harvest (+45🪙)"
                          : "🌿 Greenhouse Grow (+2 stages)"}
                      </button>
                    </>
                  )}

                  {placedKind === "tractor" && (
                    <>
                      <p className="farm-overlay-hint">
                        1-tap till, water &amp; harvest Row {selectedRow + 1}!
                      </p>
                      <button
                        type="button"
                        className="btn-primary farm-overlay-btn"
                        disabled={busy}
                        onClick={() =>
                          void onAction(
                            { action: "tractor_row", rowIndex: selectedRow },
                            `Tractor ran across Row ${selectedRow + 1}!`,
                            true
                          )
                        }
                      >
                        🚜 Run Row {selectedRow + 1}
                      </button>
                    </>
                  )}

                  <div className="farm-overlay-sec-row">
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() => onStartMove(selectedTile.index)}
                    >
                      ↔️ Move
                    </button>
                    <button
                      type="button"
                      className="sub-chip"
                      disabled={busy}
                      onClick={() =>
                        void onAction(
                          { action: "clear_tile", tileIndex: selectedTile.index },
                          `${meta.label} packed away safely.`,
                          true
                        )
                      }
                    >
                      📦 Pack Away
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
