export interface FarmZonesData {
  barnCrops: { corn: number; carrot: number; strawberry: number; pumpkin: number };
  greenhouseStage: number;
  paddockFedAt: number | null;
  windmillLastAt: number | null;
}

interface FarmZonesPanelProps {
  rowsCount: number;
  unlocks: string[];
  zones: FarmZonesData;
  busy: boolean;
  onZoneAction: (body: Record<string, unknown>, okMsg?: string) => Promise<void>;
}

export function FarmZonesPanel({
  rowsCount,
  unlocks,
  zones,
  busy,
  onZoneAction,
}: FarmZonesPanelProps) {
  const hasPaddock = unlocks.includes("coop") || unlocks.includes("sheep") || unlocks.includes("cows");
  const hasWindmill = unlocks.includes("windmill");
  const hasGreenhouse = unlocks.includes("greenhouse");
  const hasTractor = unlocks.includes("tractor");
  const totalBarnCrops =
    zones.barnCrops.corn +
    zones.barnCrops.carrot +
    zones.barnCrops.strawberry +
    zones.barnCrops.pumpkin;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="farm-action-bar" style={{ background: "#fffbeb", borderColor: "#fde68a" }}>
        <div style={{ fontWeight: 800, fontSize: "0.9rem", color: "#92400e" }}>
          🏠 Barn Stock: 🌽 {zones.barnCrops.corn} Corn · 🥕 {zones.barnCrops.carrot ?? 0} Carrots · 🍓 {zones.barnCrops.strawberry} Strawberries · 🎃 {zones.barnCrops.pumpkin} Pumpkins
        </div>
        <span style={{ fontSize: "0.78rem", color: "#78350f", fontWeight: 700 }}>
          Harvest crops to feed animals or mill flour for bonus Coins!
        </span>
      </div>

      {(hasPaddock || hasWindmill || hasGreenhouse || hasTractor) && (
        <div className="farm-goals-grid">
          {hasPaddock && (
            <div className="farm-goal-card farm-goal-card--unlocked">
              <strong>🐔 Animal Paddock</strong>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#047857" }}>
                Feed 1 crop → +{unlocks.includes("cows") ? 30 : unlocks.includes("sheep") ? 22 : 12}🪙
              </span>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: "6px 10px", fontSize: "0.82rem" }}
                disabled={busy || totalBarnCrops < 1}
                onClick={() => void onZoneAction({ action: "feed_paddock" }, "Animals fed! Bonus coins earned!")}
              >
                Feed Animals
              </button>
            </div>
          )}

          {hasWindmill && (
            <div className="farm-goal-card farm-goal-card--unlocked">
              <strong>🌬️ Windmill</strong>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#047857" }}>
                Mill 1 corn → +25🪙 flour
              </span>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: "6px 10px", fontSize: "0.82rem" }}
                disabled={busy || zones.barnCrops.corn < 1}
                onClick={() => void onZoneAction({ action: "mill_grain" }, "Milled golden corn into flour! +25🪙")}
              >
                Mill Corn
              </button>
            </div>
          )}

          {hasGreenhouse && (
            <div className="farm-goal-card farm-goal-card--unlocked">
              <strong>🌿 Greenhouse</strong>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#047857" }}>
                Stage {zones.greenhouseStage}/6 · Double growth speed!
              </span>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: "6px 10px", fontSize: "0.82rem" }}
                disabled={busy}
                onClick={() =>
                  void onZoneAction(
                    { action: "greenhouse_grow" },
                    zones.greenhouseStage >= 6 ? "Greenhouse harvested! +45🪙" : "Greenhouse boosted +2 stages!"
                  )
                }
              >
                {zones.greenhouseStage >= 6 ? "Harvest (+45🪙)" : "Grow (+2 stages)"}
              </button>
            </div>
          )}

          {hasTractor && (
            <div className="farm-goal-card farm-goal-card--unlocked">
              <strong>🚜 Red Tractor</strong>
              <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#047857" }}>
                1-tap till, water &amp; harvest a crop row!
              </span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {Array.from({ length: rowsCount }, (_, rowIndex) => (
                  <button
                    key={rowIndex}
                    type="button"
                    className="sub-chip"
                    disabled={busy}
                    onClick={() =>
                      void onZoneAction(
                        { action: "tractor_row", rowIndex },
                        `Tractor ran across Row ${rowIndex + 1}!`
                      )
                    }
                  >
                    Row {rowIndex + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
