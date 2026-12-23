import { detectSeasonForDate } from "../shared/seasonalTheme";

export type FarmCropId = "corn" | "carrot" | "strawberry" | "pumpkin";

export type FarmTileKind =
  | "grass"
  | "crop"
  | "path"
  | "orchard"
  | "coop"
  | "sheep"
  | "cows"
  | "windmill"
  | "greenhouse"
  | "tractor";

export interface MeadowTile {
  index: number;
  kind: FarmTileKind;
  stage: number; // 0 bare, 1 tilled, 2 planted, 3 sprout, 4 growing, 5 tall, 6 ripe
  crop: FarmCropId | null;
}

export const PLACEABLE_META: Record<
  Exclude<FarmTileKind, "grass" | "crop">,
  { label: string; icon: string; actionLabel?: string }
> = {
  path: { label: "Stone Path", icon: "🪨" },
  orchard: { label: "Apple Tree", icon: "🍎" },
  coop: { label: "Chicken Coop", icon: "🐔", actionLabel: "Feed Animals" },
  sheep: { label: "Sheep Paddock", icon: "🐑", actionLabel: "Feed Animals" },
  cows: { label: "Dairy Pasture", icon: "🐄", actionLabel: "Feed Animals" },
  windmill: { label: "Windmill", icon: "🌬️", actionLabel: "Mill Corn" },
  greenhouse: { label: "Greenhouse", icon: "🌿", actionLabel: "Grow / Harvest" },
  tractor: { label: "Red Tractor", icon: "🚜", actionLabel: "Run Row" },
};

export const HOUSE_LABEL: Record<1 | 2 | 3, string> = {
  1: "Timber Cottage",
  2: "Country Farmhouse",
  3: "Grand Homestead",
};

export function spriteForTile(tile: MeadowTile): string {
  if (tile.kind !== "crop") {
    return `/farm/tiles/${tile.kind}.png`;
  }
  if (tile.stage <= 0) return "/farm/tiles/soil-bare.png";
  if (tile.stage === 1) return "/farm/tiles/soil-tilled.png";
  if (tile.stage === 2) return "/farm/tiles/soil-seeds.png";
  if (tile.stage === 3) return "/farm/tiles/crop-sprout.png";
  if (tile.stage === 4) return "/farm/tiles/crop-growing.png";
  const crop: FarmCropId = tile.crop ?? "corn";
  if (tile.stage === 5) return `/farm/tiles/${crop}-tall.png`;
  return `/farm/tiles/${crop}-ripe.png`;
}

function seasonClassForDate(): string {
  const s = detectSeasonForDate();
  if (s === "stargazing" || s === "winter") return "farm-season--winter";
  if (s === "backtoschool" || s === "halloween" || s === "sparklers") return "farm-season--autumn";
  if (s === "lanterns" || s === "spring" || s === "meadow") return "farm-season--spring";
  return "farm-season--summer";
}

function tileAriaLabel(tile: MeadowTile, isMoveTarget: boolean): string {
  if (tile.kind === "grass") {
    return isMoveTarget
      ? `Plot ${tile.index + 1}, empty grass — tap to move item here`
      : `Plot ${tile.index + 1}, open grass tile`;
  }
  if (tile.kind === "crop") {
    return `Plot ${tile.index + 1}, crop bed stage ${tile.stage} of 6${tile.crop ? ` (${tile.crop})` : ""}`;
  }
  return `Plot ${tile.index + 1}, ${PLACEABLE_META[tile.kind].label}`;
}

interface MeadowPixelGridProps {
  cols: number;
  rows: number;
  houseLevel: 1 | 2 | 3;
  tiles: MeadowTile[];
  unlocks: string[];
  selectedTileIndex: number | null;
  selectedHouse: boolean;
  movingFromIndex: number | null;
  onSelectTile: (index: number) => void;
  onSelectHouse: () => void;
}

export function MeadowPixelGrid({
  cols,
  rows,
  houseLevel,
  tiles,
  unlocks,
  selectedTileIndex,
  selectedHouse,
  movingFromIndex,
  onSelectTile,
  onSelectHouse,
}: MeadowPixelGridProps) {
  const hasFence = unlocks.includes("fence");
  const seasonCls = seasonClassForDate();
  const isMoving = movingFromIndex !== null;

  return (
    <div className={`farm-world ${seasonCls}`} role="group" aria-label="My Farmyard meadow">
      {/* Slim scenic countryside treeline rim */}
      <div className="farm-horizon">
        <img
          src="/farm/horizon.png"
          alt=""
          aria-hidden="true"
          className="farm-horizon-bg"
          draggable={false}
        />
      </div>

      {/* Flush Placeable Tile Grid with Farmhouse integrated in the top-left 2×1 corner */}
      <div className="farm-grid-stage">
        <div
          className={`farm-grid ${hasFence ? "farm-grid--fenced" : ""}`}
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          }}
        >
          <button
            type="button"
            className={`farm-tile-btn farm-house-tile ${selectedHouse ? "farm-tile-btn--selected" : ""}`}
            aria-label={`Farmhouse tier ${houseLevel}: ${HOUSE_LABEL[houseLevel]} — tap to upgrade`}
            aria-pressed={selectedHouse}
            onClick={onSelectHouse}
          >
            <img
              src={`/farm/house-tile-${houseLevel}.png`}
              alt=""
              aria-hidden="true"
              className="farm-tile-img"
              draggable={false}
            />
            <span className="farm-house-level-pip" aria-hidden="true">
              Lv.{houseLevel}
            </span>
          </button>

          {tiles.map((tile) => {
            const isSelected = !selectedHouse && selectedTileIndex === tile.index;
            const isMovingSrc = movingFromIndex === tile.index;
            const isMoveTarget = isMoving && tile.kind === "grass";
            const isRipe = tile.kind === "crop" && tile.stage === 6;

            return (
              <button
                key={tile.index}
                type="button"
                className={[
                  "farm-tile-btn",
                  isSelected ? "farm-tile-btn--selected" : "",
                  isMovingSrc ? "farm-tile-btn--moving-src" : "",
                  isMoveTarget ? "farm-tile-btn--move-target" : "",
                  isRipe ? "farm-tile-btn--ripe" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-label={tileAriaLabel(tile, isMoveTarget)}
                aria-pressed={isSelected}
                onClick={() => onSelectTile(tile.index)}
              >
                <img
                  src={spriteForTile(tile)}
                  alt=""
                  aria-hidden="true"
                  className="farm-tile-img"
                  draggable={false}
                />
                {isRipe && (
                  <span className="farm-ripe-pip" aria-hidden="true">✦</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
