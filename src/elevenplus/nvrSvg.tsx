import type { NvrDiagramSpec, NvrShape, NvrTileSpec } from "./types";

function polyPoints(cx: number, cy: number, r: number, sides: number, startDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i += 1) {
    const a = ((startDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = ((-90 + i * 36) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function fillValue(fill: NvrTileSpec["fill"], patId: string): string {
  if (fill === "solid") return "#1E293B";
  if (fill === "hollow") return "#FFFFFF";
  return `url(#${patId})`;
}

function ShapeGlyph({
  shape,
  fill,
  cx,
  cy,
  r,
  rotation,
  innerDot,
  flipped,
  patKey,
}: {
  shape: NvrShape;
  fill: NvrTileSpec["fill"];
  cx: number;
  cy: number;
  r: number;
  rotation: number;
  innerDot?: boolean;
  flipped?: boolean;
  patKey: string;
}) {
  const f = fillValue(fill, patKey);
  const stroke = "#0F172A";
  const sw = 2.4;
  const sx = flipped ? -1 : 1;
  const tf = `translate(${cx} ${cy}) rotate(${rotation}) scale(${sx} 1)`;

  return (
    <g transform={tf}>
      {shape === "circle" && <circle cx={0} cy={0} r={r} fill={f} stroke={stroke} strokeWidth={sw} />}
      {shape === "square" && <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={2} fill={f} stroke={stroke} strokeWidth={sw} />}
      {shape === "triangle" && <polygon points={`0,${-r} ${r},${r * 0.86} ${-r},${r * 0.86}`} fill={f} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
      {shape === "diamond" && <polygon points={`0,${-r} ${r * 0.78},0 0,${r} ${-r * 0.78},0`} fill={f} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
      {shape === "pentagon" && <polygon points={polyPoints(0, 0, r, 5)} fill={f} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
      {shape === "hexagon" && <polygon points={polyPoints(0, 0, r, 6)} fill={f} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
      {shape === "star" && <polygon points={starPoints(0, 0, r, r * 0.46)} fill={f} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />}
      {shape === "arrow" && (
        <polygon
          points={`0,${-r} ${r * 0.85},${-r * 0.1} ${r * 0.35},${-r * 0.1} ${r * 0.35},${r} ${-r * 0.35},${r} ${-r * 0.35},${-r * 0.1} ${-r * 0.85},${-r * 0.1}`}
          fill={f}
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      )}
      {innerDot && (
        <circle cx={0} cy={0} r={Math.max(3, r * 0.24)} fill={fill === "solid" ? "#FFFFFF" : "#E11D48"} />
      )}
    </g>
  );
}

export function NvrTileSvg({ tile, size = 76, uid = "t" }: { tile: NvrTileSpec; size?: number; uid?: string }) {
  const count = tile.count ?? 1;
  const rBase = tile.size === "sm" ? 11 : tile.size === "lg" ? 24 : 18;
  const r = count > 1 ? Math.min(rBase, count >= 3 ? 11 : 13) : rBase;
  const positions: Array<[number, number]> =
    count === 1
      ? [[40, 40]]
      : count === 2
        ? [[24, 40], [56, 40]]
        : count === 3
          ? [[40, 23], [23, 55], [57, 55]]
          : [[24, 24], [56, 24], [24, 56], [56, 56]];
  const patId = `nvr-${uid}-${tile.fill}`;

  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className="nvr-tile-svg" aria-hidden="true">
      <defs>
        {tile.fill === "striped" && (
          <pattern id={patId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#FFFFFF" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#334155" strokeWidth="2.4" />
          </pattern>
        )}
        {tile.fill === "dotted" && (
          <pattern id={patId} width="7" height="7" patternUnits="userSpaceOnUse">
            <rect width="7" height="7" fill="#FFFFFF" />
            <circle cx="3.5" cy="3.5" r="1.6" fill="#334155" />
          </pattern>
        )}
      </defs>
      <rect x={2} y={2} width={76} height={76} rx={10} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={2.5} />
      {positions.map(([cx, cy], idx) => (
        <ShapeGlyph
          key={idx}
          shape={tile.shape}
          fill={tile.fill}
          cx={cx}
          cy={cy}
          r={r}
          rotation={tile.rotation ?? 0}
          innerDot={tile.innerDot}
          flipped={tile.flipped}
          patKey={patId}
        />
      ))}
    </svg>
  );
}

export function NvrDiagram({ spec, uid }: { spec: NvrDiagramSpec; uid: string }) {
  if (spec.layout === "matrix_2x2") {
    return (
      <div className="nvr-matrix" role="img" aria-label="2 by 2 shape pattern matrix with one missing tile">
        {spec.tiles.slice(0, 3).map((t, i) => (
          <NvrTileSvg key={i} tile={t} size={86} uid={`${uid}-m${i}`} />
        ))}
        <div className="nvr-missing-tile" aria-label="Missing tile">?</div>
      </div>
    );
  }

  if (spec.layout === "spatial_reflect") {
    return (
      <div className="nvr-reflect-wrap" role="img" aria-label="Shape next to a vertical mirror line">
        <NvrTileSvg tile={spec.tiles[0]} size={92} uid={`${uid}-ref`} />
        <div className="nvr-mirror-line" aria-hidden="true" />
        <div className="nvr-missing-tile" aria-label="Mirror image">?</div>
      </div>
    );
  }

  if (spec.layout === "spatial_rotate") {
    return (
      <div className="nvr-seq-row" role="img" aria-label={spec.label ?? "Rotate the shape"}>
        <NvrTileSvg tile={spec.tiles[0]} size={92} uid={`${uid}-rot`} />
        <span className="nvr-seq-arrow" aria-hidden="true">→</span>
        <div className="nvr-missing-tile" aria-label="Rotated shape">?</div>
      </div>
    );
  }

  return (
    <div className="nvr-seq-row" role="img" aria-label="Sequence of shapes with one missing">
      {spec.tiles.map((t, i) => (
        <NvrTileSvg key={i} tile={t} size={72} uid={`${uid}-s${i}`} />
      ))}
      <div className="nvr-missing-tile" aria-label="Next shape in sequence">?</div>
    </div>
  );
}
