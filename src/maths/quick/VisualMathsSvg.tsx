import { ClockSvg } from "./ClockSvg";
import {
  MeasuresAndGeometryVisual,
  hasMeasuresGeometryVisual,
  type MeasuresGeometryVisualSpec,
} from "./MeasuresAndGeometrySvg";
import {
  NumberSenseVisual,
  hasNumberSenseVisual,
  type NumberSenseVisualSpec,
} from "./NumberSenseSvg";

export type UkCoin = 1 | 2 | 5 | 10 | 20 | 50 | 100 | 200;

export interface PriceTagSpec {
  item: string;
  price: string;
  paid: string;
}

export interface MoneySpec {
  coins?: UkCoin[];
  priceTag?: PriceTagSpec;
}

export interface FractionSpec {
  kind: "pie" | "bar";
  total: number;
  shaded: number;
}

export type ShapeId =
  | "circle"
  | "triangle"
  | "square"
  | "rectangle"
  | "pentagon"
  | "hexagon"
  | "octagon"
  | "rhombus"
  | "trapezium"
  | "right_triangle";

export interface ShapeSpec {
  shape: ShapeId;
  showSymmetry?: boolean;
}

export interface QuickMathsVisualSpec
  extends NumberSenseVisualSpec,
    MeasuresGeometryVisualSpec {
  clock?: { hours: number; minutes: number };
  money?: MoneySpec;
  fraction?: FractionSpec;
  shape?: ShapeSpec;
}

export function hasQuickMathsVisual(q: QuickMathsVisualSpec): boolean {
  return Boolean(
    q.clock ||
      q.money?.coins?.length ||
      q.money?.priceTag ||
      q.fraction ||
      q.shape ||
      hasNumberSenseVisual(q) ||
      hasMeasuresGeometryVisual(q)
  );
}

function regularPolygonPoints(cx: number, cy: number, r: number, sides: number, startDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i += 1) {
    const rad = ((startDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(2)},${(cy + r * Math.sin(rad)).toFixed(2)}`);
  }
  return pts.join(" ");
}

function coinLabel(coin: UkCoin): string {
  if (coin === 100) return "£1";
  if (coin === 200) return "£2";
  return `${coin}p`;
}

function coinRadius(coin: UkCoin): number {
  switch (coin) {
    case 1:
      return 21;
    case 2:
      return 25;
    case 5:
      return 19;
    case 10:
      return 24;
    case 20:
      return 22;
    case 50:
      return 26;
    case 100:
      return 25;
    case 200:
      return 28;
  }
}

function SingleCoin({ coin, cx, cy }: { coin: UkCoin; cx: number; cy: number }) {
  const r = coinRadius(coin);
  const label = coinLabel(coin);
  const fontSize = label.length >= 3 ? 11.5 : 13.5;

  if (coin === 1 || coin === 2) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="#CD7F32" stroke="#8C4E16" strokeWidth={2.5} />
        <circle cx={cx} cy={cy} r={r - 3.5} fill="none" stroke="#E8A96B" strokeWidth={1.2} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={800}
          fill="#FFFBEB"
        >
          {label}
        </text>
      </g>
    );
  }

  if (coin === 5 || coin === 10) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={r} fill="#CBD5E1" stroke="#64748B" strokeWidth={2.4} />
        <circle cx={cx} cy={cy} r={r - 3.5} fill="none" stroke="#F1F5F9" strokeWidth={1.2} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={800}
          fill="#0F172A"
        >
          {label}
        </text>
      </g>
    );
  }

  if (coin === 20 || coin === 50) {
    const outer = regularPolygonPoints(cx, cy, r, 7, -90);
    const inner = regularPolygonPoints(cx, cy, r - 3.5, 7, -90);
    return (
      <g>
        <polygon points={outer} fill="#CBD5E1" stroke="#64748B" strokeWidth={2.4} strokeLinejoin="round" />
        <polygon points={inner} fill="none" stroke="#F8FAFC" strokeWidth={1.1} strokeLinejoin="round" />
        <text
          x={cx}
          y={cy + 1}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={800}
          fill="#0F172A"
        >
          {label}
        </text>
      </g>
    );
  }

  if (coin === 100) {
    // 12-sided bi-metallic £1 coin
    const outer = regularPolygonPoints(cx, cy, r, 12, -90);
    return (
      <g>
        <polygon points={outer} fill="#EAB308" stroke="#A16207" strokeWidth={2.4} strokeLinejoin="round" />
        <circle cx={cx} cy={cy} r={r * 0.68} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.5} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={800}
          fill="#0F172A"
        >
          {label}
        </text>
      </g>
    );
  }

  // Round bi-metallic £2 coin
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#EAB308" stroke="#A16207" strokeWidth={2.4} />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.5} />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight={800}
        fill="#0F172A"
      >
        {label}
      </text>
    </g>
  );
}

export function PriceTagSvg({
  item,
  price,
  paid,
  compact = false,
}: PriceTagSpec & { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 280 124"
      className={`qm-visual-svg qm-money-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`${item} costs ${price}. Paid with ${paid}.`}
    >
      {/* Tag string */}
      <path d="M22 44 C10 28, 22 10, 42 18" fill="none" stroke="#B45309" strokeWidth={2.2} strokeLinecap="round" />
      {/* Shop price tag */}
      <path
        d="M16 40 L118 22 Q128 20 132 30 L146 68 Q150 78 140 82 L38 100 Q28 102 24 92 L10 54 Q6 42 16 40 Z"
        fill="#FFFBEB"
        stroke="#D97706"
        strokeWidth={2.5}
      />
      <circle cx={29} cy={52} r={5} fill="#FFFFFF" stroke="#D97706" strokeWidth={2} />
      <g transform="rotate(-10 80 62)">
        <text
          x={82}
          y={49}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={800}
          fill="#92400E"
          letterSpacing={0.6}
        >
          {item.toUpperCase()}
        </text>
        <text
          x={82}
          y={72}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={24}
          fontWeight={900}
          fill="#1E293B"
        >
          {price}
        </text>
      </g>

      {/* Arrow */}
      <path d="M158 62 H178 M172 55 L179 62 L172 69" fill="none" stroke="#64748B" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />

      {/* Payment badge */}
      <rect x={188} y={28} width={80} height={68} rx={12} fill="#ECFDF5" stroke="#059669" strokeWidth={2.5} />
      <text
        x={228}
        y={48}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={11.5}
        fontWeight={800}
        fill="#065F46"
      >
        You pay
      </text>
      <text
        x={228}
        y={73}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={23}
        fontWeight={900}
        fill="#047857"
      >
        {paid}
      </text>
    </svg>
  );
}

export function MoneySvg({ coins, compact = false }: { coins: UkCoin[]; compact?: boolean }) {
  const rows: UkCoin[][] =
    coins.length <= 4 ? [coins] : [coins.slice(0, Math.ceil(coins.length / 2)), coins.slice(Math.ceil(coins.length / 2))];
  const rowGap = 62;
  const height = rows.length === 1 ? 86 : 148;
  const width = 264;
  const label = `UK coins: ${coins.map(coinLabel).join(", ")}`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`qm-visual-svg qm-money-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={label}
    >
      {rows.map((row, rowIdx) => {
        const spacing = row.length >= 4 ? 62 : 68;
        const totalW = (row.length - 1) * spacing;
        const startX = width / 2 - totalW / 2;
        const cy = rows.length === 1 ? height / 2 : 43 + rowIdx * rowGap;
        return row.map((coin, i) => (
          <SingleCoin key={`${rowIdx}-${i}-${coin}`} coin={coin} cx={startX + i * spacing} cy={cy} />
        ));
      })}
    </svg>
  );
}

export function FractionSvg({
  kind,
  total,
  shaded,
  compact = false,
}: FractionSpec & { compact?: boolean }) {
  const safeTotal = Math.max(1, total);
  const safeShaded = Math.max(0, Math.min(safeTotal, shaded));
  const label = `Shape divided into ${safeTotal} equal parts with ${safeShaded} shaded`;

  if (kind === "bar") {
    const x0 = 16;
    const y0 = 32;
    const barW = 228;
    const barH = 56;
    const partW = barW / safeTotal;
    return (
      <svg
        viewBox="0 0 260 120"
        className={`qm-visual-svg qm-fraction-svg${compact ? " qm-visual-svg--compact" : ""}`}
        role="img"
        aria-label={label}
      >
        {Array.from({ length: safeTotal }, (_, i) => (
          <rect
            key={i}
            x={x0 + i * partW}
            y={y0}
            width={partW}
            height={barH}
            fill={i < safeShaded ? "#38BDF8" : "#F8FAFC"}
            stroke="#1E293B"
            strokeWidth={2.4}
          />
        ))}
        <rect x={x0} y={y0} width={barW} height={barH} fill="none" stroke="#1E293B" strokeWidth={3} rx={3} />
      </svg>
    );
  }

  const cx = 100;
  const cy = 90;
  const r = 72;

  const pt = (angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <svg
      viewBox="0 0 200 180"
      className={`qm-visual-svg qm-fraction-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={label}
    >
      {safeTotal === 1 ? (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={safeShaded >= 1 ? "#38BDF8" : "#F8FAFC"}
          stroke="#1E293B"
          strokeWidth={3}
        />
      ) : (
        Array.from({ length: safeTotal }, (_, i) => {
          const a1 = (i * 360) / safeTotal;
          const a2 = ((i + 1) * 360) / safeTotal;
          const p1 = pt(a1);
          const p2 = pt(a2);
          const largeArc = a2 - a1 > 180 ? 1 : 0;
          const d = `M ${cx} ${cy} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
          return (
            <path
              key={i}
              d={d}
              fill={i < safeShaded ? "#38BDF8" : "#F8FAFC"}
              stroke="#1E293B"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />
          );
        })
      )}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1E293B" strokeWidth={3} />
    </svg>
  );
}

export function ShapeSvg({
  shape,
  showSymmetry = false,
  compact = false,
}: ShapeSpec & { compact?: boolean }) {
  const fill = "#E0F2FE";
  const stroke = "#0284C7";
  const label = `2D shape`;

  const renderShape = () => {
    switch (shape) {
      case "circle":
        return <circle cx={110} cy={80} r={54} fill={fill} stroke={stroke} strokeWidth={3.5} />;
      case "triangle":
        return (
          <polygon
            points={regularPolygonPoints(110, 90, 62, 3, -90)}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "right_triangle":
        return (
          <g>
            <polygon
              points="56,128 166,128 56,30"
              fill={fill}
              stroke={stroke}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <polyline
              points="56,110 74,110 74,128"
              fill="none"
              stroke="#0F172A"
              strokeWidth={2.2}
            />
          </g>
        );
      case "square":
        return (
          <rect
            x={60}
            y={30}
            width={100}
            height={100}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "rectangle":
        return (
          <rect
            x={36}
            y={42}
            width={148}
            height={76}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "pentagon":
        return (
          <polygon
            points={regularPolygonPoints(110, 84, 58, 5, -90)}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "hexagon":
        return (
          <polygon
            points={regularPolygonPoints(110, 80, 56, 6, -90)}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "octagon":
        return (
          <polygon
            points={regularPolygonPoints(110, 80, 56, 8, -22.5)}
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "rhombus":
        return (
          <polygon
            points="110,24 172,80 110,136 48,80"
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
      case "trapezium":
        return (
          <polygon
            points="72,38 148,38 182,122 38,122"
            fill={fill}
            stroke={stroke}
            strokeWidth={3.5}
            strokeLinejoin="round"
          />
        );
    }
  };

  return (
    <svg
      viewBox="0 0 220 160"
      className={`qm-visual-svg qm-shape-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={label}
    >
      {renderShape()}
      {showSymmetry && (
        <line
          x1={110}
          y1={14}
          x2={110}
          y2={146}
          stroke="#E11D48"
          strokeWidth={2.5}
          strokeDasharray="6 5"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function QuickMathsVisual({
  q,
  compact = false,
}: {
  q: QuickMathsVisualSpec;
  compact?: boolean;
}) {
  if (q.clock) {
    return <ClockSvg hours={q.clock.hours} minutes={q.clock.minutes} />;
  }
  if (q.money?.priceTag) {
    return <PriceTagSvg {...q.money.priceTag} compact={compact} />;
  }
  if (q.money?.coins?.length) {
    return <MoneySvg coins={q.money.coins} compact={compact} />;
  }
  if (q.fraction) {
    return <FractionSvg {...q.fraction} compact={compact} />;
  }
  if (q.shape) {
    return <ShapeSvg {...q.shape} compact={compact} />;
  }
  if (hasNumberSenseVisual(q)) {
    return <NumberSenseVisual spec={q} compact={compact} />;
  }
  if (hasMeasuresGeometryVisual(q)) {
    return <MeasuresAndGeometryVisual spec={q} compact={compact} />;
  }
  return null;
}
