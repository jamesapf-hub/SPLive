import { C } from "../words/illustrations/palette";

export interface MeadowTile {
  index: number;
  stage: number; // 0 bare, 1 tilled, 2 planted, 3 sprout, 4 growing, 5 tall, 6 ripe
  crop: "corn" | "strawberry" | "pumpkin" | null;
}

interface MeadowGridSvgProps {
  plotSize: number; // 4 (2x2) or 9 (3x3)
  tiles: MeadowTile[];
  unlocks: string[];
  selectedTileIndex: number | null;
  onSelectTile: (index: number) => void;
}

function renderCropGraphic(cx: number, cy: number, stage: number, crop: MeadowTile["crop"]) {
  if (stage <= 1) return null;
  if (stage === 2) {
    // Planted seeds
    return (
      <g>
        <circle cx={cx - 14} cy={cy + 4} r="3.5" fill={C.sand} />
        <circle cx={cx} cy={cy + 8} r="3.5" fill={C.sand} />
        <circle cx={cx + 14} cy={cy + 4} r="3.5" fill={C.sand} />
      </g>
    );
  }
  if (stage === 3) {
    // Sprout
    return (
      <g>
        <rect x={cx - 2} y={cy - 10} width="4" height="18" rx="2" fill={C.forest} />
        <ellipse cx={cx - 9} cy={cy - 10} rx="9" ry="5" transform={`rotate(-24 ${cx - 9} ${cy - 10})`} fill={C.leaf} />
        <ellipse cx={cx + 9} cy={cy - 10} rx="9" ry="5" transform={`rotate(24 ${cx + 9} ${cy - 10})`} fill={C.leaf} />
      </g>
    );
  }
  if (stage === 4) {
    // Growing stems
    return (
      <g>
        <rect x={cx - 16} y={cy - 18} width="4" height="26" rx="2" fill={C.forest} />
        <rect x={cx - 2} y={cy - 22} width="4" height="30" rx="2" fill={C.forest} />
        <rect x={cx + 12} y={cy - 16} width="4" height="24" rx="2" fill={C.forest} />
        <ellipse cx={cx - 14} cy={cy - 20} rx="10" ry="5" fill={C.leaf} />
        <ellipse cx={cx} cy={cy - 24} rx="12" ry="6" fill={C.mint} />
        <ellipse cx={cx + 14} cy={cy - 18} rx="9" ry="5" fill={C.leaf} />
      </g>
    );
  }
  if (stage === 5) {
    // Tall leafy crop
    return (
      <g>
        <rect x={cx - 20} y={cy - 28} width="5" height="36" rx="2" fill={C.forest} />
        <rect x={cx - 2.5} y={cy - 34} width="5" height="42" rx="2" fill={C.forest} />
        <rect x={cx + 15} y={cy - 26} width="5" height="34" rx="2" fill={C.forest} />
        <ellipse cx={cx - 18} cy={cy - 20} rx="12" ry="6" transform={`rotate(-20 ${cx - 18} ${cy - 20})`} fill={C.leaf} />
        <ellipse cx={cx + 18} cy={cy - 20} rx="12" ry="6" transform={`rotate(20 ${cx + 18} ${cy - 20})`} fill={C.leaf} />
        <circle cx={cx} cy={cy - 30} r="10" fill={C.mint} />
        <circle cx={cx - 16} cy={cy - 26} r="7" fill={C.leaf} />
        <circle cx={cx + 16} cy={cy - 24} r="7" fill={C.leaf} />
      </g>
    );
  }

  // Stage 6: Ripe Harvest
  if (crop === "strawberry") {
    return (
      <g>
        <circle cx={cx - 16} cy={cy - 12} r="13" fill={C.leaf} />
        <circle cx={cx + 16} cy={cy - 12} r="13" fill={C.leaf} />
        <circle cx={cx} cy={cy - 16} r="15" fill={C.mint} />
        <circle cx={cx - 12} cy={cy - 10} r="9" fill={C.coral} />
        <circle cx={cx + 12} cy={cy - 8} r="9" fill={C.coral} />
        <circle cx={cx} cy={cy - 22} r="10" fill={C.rose} />
        <circle cx={cx} cy={cy - 24} r="2" fill={C.sun} />
      </g>
    );
  }
  if (crop === "pumpkin") {
    return (
      <g>
        <rect x={cx - 3} y={cy - 36} width="6" height="12" rx="2" fill={C.brown} />
        <ellipse cx={cx - 12} cy={cy - 10} rx="14" ry="18" fill={C.terracotta} />
        <ellipse cx={cx + 12} cy={cy - 10} rx="14" ry="18" fill={C.terracotta} />
        <ellipse cx={cx} cy={cy - 10} rx="13" ry="19" fill={C.orange} />
        <ellipse cx={cx + 14} cy={cy - 24} rx="8" ry="4" fill={C.leaf} />
      </g>
    );
  }
  // Corn default
  return (
    <g>
      <rect x={cx - 22} y={cy - 30} width="5" height="38" rx="2" fill={C.forest} />
      <rect x={cx + 17} y={cy - 28} width="5" height="36" rx="2" fill={C.forest} />
      <rect x={cx - 11} y={cy - 38} width="22" height="44" rx="11" fill={C.sun} />
      <path d={`M ${cx - 11} ${cy - 4} Q ${cx - 24} ${cy - 22} ${cx - 8} ${cy - 32}`} stroke={C.leaf} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d={`M ${cx + 11} ${cy - 4} Q ${cx + 24} ${cy - 22} ${cx + 8} ${cy - 32}`} stroke={C.leaf} strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>
  );
}

/**
 * Clean flat vector 3/4 straight-on expandable meadow (zero cartoon faces, solid fills).
 */
export function MeadowGridSvg({
  plotSize,
  tiles,
  unlocks,
  selectedTileIndex,
  onSelectTile,
}: MeadowGridSvgProps) {
  const cols = plotSize >= 9 ? 3 : 2;
  const tileW = cols === 3 ? 112 : 148;
  const tileH = cols === 3 ? 64 : 78;
  const gap = 14;
  const gridW = cols * tileW + (cols - 1) * gap;
  const startX = (640 - gridW) / 2;
  const startY = cols === 3 ? 132 : 142;

  const hasFence = unlocks.includes("fence");
  const hasPath = unlocks.includes("path");
  const hasCoop = unlocks.includes("coop");
  const hasWindmill = unlocks.includes("windmill");
  const hasBarn = unlocks.includes("barn");
  const hasTractor = unlocks.includes("tractor");

  return (
    <div className="farm-meadow-wrap">
      <svg
        className="farm-meadow-svg"
        viewBox="0 0 640 360"
        role="group"
        aria-label="My Farmyard meadow"
      >
        {/* Sky backdrop */}
        <rect x="0" y="0" width="640" height="118" fill="#E8F2FF" />
        {/* Soft hills */}
        <ellipse cx="140" cy="126" rx="220" ry="44" fill={C.sage} />
        <ellipse cx="520" cy="130" rx="210" ry="42" fill={C.mintLight} />
        {/* Sun */}
        <circle cx="570" cy="48" r="24" fill={C.sun} />
        {/* Main meadow grass */}
        <rect x="0" y="108" width="640" height="252" fill="#EAF5E8" />

        {/* Optional unlocked horizon props */}
        {hasBarn && (
          <g>
            <rect x="38" y="64" width="68" height="48" rx="4" fill={C.coral} />
            <polygon points="32,66 72,38 112,66" fill={C.brown} />
            <rect x="60" y="84" width="24" height="28" fill={C.cream} />
          </g>
        )}
        {hasWindmill && (
          <g>
            <polygon points="502,112 512,48 526,48 536,112" fill={C.cream} stroke={C.line} strokeWidth="2" />
            <circle cx="519" cy="52" r="5" fill={C.brown} />
            <rect x="490" y="49" width="58" height="6" rx="3" fill={C.wood} transform="rotate(35 519 52)" />
            <rect x="490" y="49" width="58" height="6" rx="3" fill={C.wood} transform="rotate(-55 519 52)" />
          </g>
        )}
        {hasCoop && (
          <g>
            <rect x="48" y="196" width="52" height="36" rx="4" fill={C.amberLight} stroke={C.tan} strokeWidth="2" />
            <polygon points="42,198 74,174 106,198" fill={C.terracotta} />
            <rect x="66" y="212" width="16" height="20" fill={C.brown} />
          </g>
        )}
        {hasTractor && (
          <g>
            <rect x="530" y="220" width="46" height="26" rx="5" fill={C.coral} />
            <rect x="538" y="200" width="24" height="22" rx="4" fill={C.coral} />
            <rect x="542" y="204" width="16" height="12" rx="2" fill={C.blueLight} />
            <circle cx="542" cy="248" r="14" fill={C.ink} />
            <circle cx="542" cy="248" r="6" fill={C.sun} />
            <circle cx="572" cy="252" r="9" fill={C.ink} />
            <circle cx="572" cy="252" r="4" fill={C.sun} />
          </g>
        )}
        {hasFence && (
          <g>
            {Array.from({ length: 14 }, (_, i) => (
              <rect key={i} x={112 + i * 32} y="102" width="7" height="24" rx="2" fill={C.wood} />
            ))}
            <rect x="110" y="109" width="424" height="5" rx="2" fill={C.tan} />
          </g>
        )}
        {hasPath && (
          <g>
            {[0, 1, 2, 3].map((i) => (
              <ellipse key={i} cx={320} cy={306 + i * 14} rx={22 + i * 3} ry="6" fill={C.soft} stroke={C.line} strokeWidth="2" />
            ))}
          </g>
        )}

        {/* Garden Plot Tiles (3/4 straight-on rounded beds) */}
        {tiles.map((tile) => {
          const r = Math.floor(tile.index / cols);
          const c = tile.index % cols;
          const x = startX + c * (tileW + gap);
          const y = startY + r * (tileH + gap);
          const isSelected = selectedTileIndex === tile.index;
          const soilFill = tile.stage === 0 ? "#D6B588" : tile.stage === 6 ? "#854D0E" : "#92400E";
          const borderStroke = isSelected ? C.blue : tile.stage === 6 ? C.sun : "#78350F";

          return (
            <g
              key={tile.index}
              className="farm-tile-hit"
              role="button"
              tabIndex={0}
              aria-label={`Plot ${tile.index + 1}, stage ${tile.stage} of 6${tile.crop ? ` (${tile.crop})` : ""}`}
              onClick={() => onSelectTile(tile.index)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectTile(tile.index);
                }
              }}
            >
              {/* 3/4 bed lip shadow */}
              <rect x={x} y={y + 8} width={tileW} height={tileH} rx="14" fill="#6B3410" opacity="0.35" />
              <rect
                x={x}
                y={y}
                width={tileW}
                height={tileH}
                rx="14"
                fill={soilFill}
                stroke={borderStroke}
                strokeWidth={isSelected ? 4 : 2.5}
              />
              {/* Tilled soil furrows */}
              {tile.stage >= 1 && (
                <g opacity="0.35">
                  <line x1={x + 14} y1={y + tileH * 0.35} x2={x + tileW - 14} y2={y + tileH * 0.35} stroke="#451A03" strokeWidth="4" strokeLinecap="round" />
                  <line x1={x + 14} y1={y + tileH * 0.65} x2={x + tileW - 14} y2={y + tileH * 0.65} stroke="#451A03" strokeWidth="4" strokeLinecap="round" />
                </g>
              )}
              {renderCropGraphic(x + tileW / 2, y + tileH / 2 + 8, tile.stage, tile.crop)}
              {tile.stage === 6 && (
                <circle cx={x + tileW - 16} cy={y + 16} r="9" fill={C.sun} stroke={C.brown} strokeWidth="2" />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
