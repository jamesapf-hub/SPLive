export type CropId = "corn" | "carrot" | "strawberry" | "pumpkin";

export type TileKind =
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

export type PlaceableItemId = Exclude<TileKind, "grass" | "crop">;

export interface CropDef {
  id: CropId;
  label: string;
  seedCost: number;
  harvestCoins: number;
}

export interface GoalDef {
  id: string;
  tier: 1 | 2 | 3 | 4;
  label: string;
  cost: number;
  icon: string;
  placeable?: boolean;
  unlimited?: boolean;
}

export interface FarmTile {
  index: number;
  kind: TileKind;
  /** 0 bare, 1 tilled, 2 planted, 3 sprout, 4 growing, 5 tall, 6 ripe harvest (used when kind === "crop") */
  stage: number;
  crop: CropId | null;
}

export const FARM_CROPS: readonly CropDef[] = [
  { id: "corn", label: "Corn", seedCost: 0, harvestCoins: 15 },
  { id: "carrot", label: "Carrots", seedCost: 0, harvestCoins: 15 },
  { id: "strawberry", label: "Strawberries", seedCost: 10, harvestCoins: 32 },
  { id: "pumpkin", label: "Pumpkins", seedCost: 25, harvestCoins: 65 },
];

export const UNLIMITED_PLACEABLES = new Set<PlaceableItemId>(["path", "orchard"]);

export const SINGLE_PLACEABLES: readonly PlaceableItemId[] = [
  "coop",
  "sheep",
  "cows",
  "windmill",
  "greenhouse",
  "tractor",
];

export const ALL_PLACEABLES: readonly PlaceableItemId[] = [
  "path",
  "orchard",
  ...SINGLE_PLACEABLES,
];

export const FARM_GOALS: readonly GoalDef[] = [
  { id: "fence", tier: 1, label: "Wooden Fence", cost: 15, icon: "🪵" },
  { id: "path", tier: 1, label: "Stone Paths", cost: 20, icon: "🪨", placeable: true, unlimited: true },
  { id: "extra_plot", tier: 2, label: "5×4 Back Field", cost: 40, icon: "🌱" },
  { id: "coop", tier: 2, label: "Chicken Coop", cost: 75, icon: "🐔", placeable: true },
  { id: "house_2", tier: 2, label: "Country Farmhouse", cost: 120, icon: "🏡" },
  { id: "full_meadow", tier: 3, label: "6×4 Full Meadow", cost: 120, icon: "🌾" },
  { id: "sheep", tier: 3, label: "Sheep Paddock", cost: 150, icon: "🐑", placeable: true },
  { id: "cows", tier: 3, label: "Dairy Pasture", cost: 180, icon: "🐄", placeable: true },
  { id: "windmill", tier: 3, label: "Windmill", cost: 220, icon: "🌬️", placeable: true },
  { id: "greenhouse", tier: 3, label: "Greenhouse", cost: 250, icon: "🌿", placeable: true },
  { id: "house_3", tier: 4, label: "Grand Homestead", cost: 350, icon: "🏠" },
  { id: "tractor", tier: 4, label: "Red Tractor", cost: 400, icon: "🚜", placeable: true },
  { id: "orchard", tier: 4, label: "Apple Trees", cost: 500, icon: "🍎", placeable: true, unlimited: true },
];

export const WATER_BUY_COST = 5;
export const EXPAND_5X4_COST = 40;
export const EXPAND_6X4_COST = 120;
export const GROWNUP_EXTENSION_MINS = 20;

export const CROP_MAP = new Map(FARM_CROPS.map((c) => [c.id, c]));
export const GOAL_MAP = new Map(FARM_GOALS.map((g) => [g.id, g]));

const VALID_KINDS = new Set<string>([
  "grass",
  "crop",
  ...ALL_PLACEABLES,
]);

export function gridDims(plotSize: number): { cols: number; rows: number; size: 10 | 18 | 22 } {
  // Top-left 2×1 corner of every grid is reserved for the upgradeable Farmhouse.
  if (plotSize >= 22) return { cols: 6, rows: 4, size: 22 };
  if (plotSize >= 18 || plotSize === 9) return { cols: 5, rows: 4, size: 18 };
  return { cols: 4, rows: 3, size: 10 };
}

export function normalizePlotSize(raw: number): 10 | 18 | 22 {
  if (raw >= 22) return 22;
  if (raw >= 18 || raw === 9) return 18;
  return 10;
}

export function rowRangeForGrid(plotSize: number, rowIndex: number): { start: number; count: number } {
  const { cols } = gridDims(plotSize);
  const topRowCount = cols - 2; // Row 0 sits beside the 2×1 Farmhouse corner
  if (rowIndex <= 0) return { start: 0, count: topRowCount };
  return { start: topRowCount + (rowIndex - 1) * cols, count: cols };
}

export function houseLevelFromUnlocks(unlocks: string[]): 1 | 2 | 3 {
  if (unlocks.includes("house_3")) return 3;
  if (unlocks.includes("house_2")) return 2;
  return 1;
}

export function isPlaceableItem(value: string): value is PlaceableItemId {
  return (ALL_PLACEABLES as readonly string[]).includes(value);
}

export function isSinglePlaceable(value: PlaceableItemId): boolean {
  return (SINGLE_PLACEABLES as readonly string[]).includes(value);
}

export function defaultTiles(size: number): FarmTile[] {
  return Array.from({ length: size }, (_, index) => ({
    index,
    kind: index < 4 ? "crop" : "grass",
    stage: 0,
    crop: null,
  }));
}

export function normalizeTiles(raw: unknown, size: number): FarmTile[] {
  const arr = Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : [];
  const out: FarmTile[] = [];
  for (let i = 0; i < size; i += 1) {
    const item = arr[i];
    if (!item || typeof item !== "object") {
      out.push({
        index: i,
        kind: arr.length === 0 && i < 4 ? "crop" : "grass",
        stage: 0,
        crop: null,
      });
      continue;
    }
    const rawKind = typeof item.kind === "string" ? item.kind : "";
    // Legacy rows without `kind` were always crop beds.
    const kind: TileKind = VALID_KINDS.has(rawKind) ? (rawKind as TileKind) : "crop";
    const stage =
      kind === "crop"
        ? Math.min(6, Math.max(0, Math.round(Number(item.stage ?? 0)) || 0))
        : 0;
    const rawCrop = item.crop;
    const crop: CropId | null =
      kind === "crop" &&
      (rawCrop === "corn" ||
        rawCrop === "carrot" ||
        rawCrop === "strawberry" ||
        rawCrop === "pumpkin")
        ? rawCrop
        : null;
    out.push({ index: i, kind, stage, crop });
  }
  return out;
}

export function computeUnplacedItems(unlocks: string[], tiles: FarmTile[]): PlaceableItemId[] {
  const placedSingle = new Set<string>();
  for (const t of tiles) {
    if (t.kind !== "grass" && t.kind !== "crop") {
      placedSingle.add(t.kind);
    }
  }
  const items: PlaceableItemId[] = [];
  for (const id of ALL_PLACEABLES) {
    if (!unlocks.includes(id)) continue;
    if (UNLIMITED_PLACEABLES.has(id) || !placedSingle.has(id)) {
      items.push(id);
    }
  }
  return items;
}

export function formatFarmState(plotSize: number, tiles: FarmTile[], unlocks: string[]) {
  const dims = gridDims(plotSize);
  return {
    plotSize: dims.size,
    cols: dims.cols,
    rows: dims.rows,
    houseLevel: houseLevelFromUnlocks(unlocks),
    tiles,
    unlocks,
    unplacedItems: computeUnplacedItems(unlocks, tiles),
  };
}
