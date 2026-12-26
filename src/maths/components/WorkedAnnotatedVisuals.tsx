import { QuickMathsVisual, type QuickMathsVisualSpec, type ShapeId } from "../quick/VisualMathsSvg";

export type AnnotatedBadgeTone = "blue" | "mint" | "amber" | "slate";

export type AnnotatedVisualSpec =
  | {
      kind: "fraction";
      shape: "bar" | "pie";
      total: number;
      shaded: number;
      simplified?: { num: number; den: number; factor: number };
    }
  | {
      kind: "clock";
      hours: number;
      minutes: number;
      timeLabel: string;
    }
  | {
      kind: "shape";
      shape: ShapeId;
      focus: "sides" | "corners" | "right_angles" | "symmetry" | "identify";
      countLabel: string;
    }
  | {
      kind: "ten_frame";
      filled: number;
      secondColor?: number;
      frames: 1 | 2;
      askRemaining: boolean;
      totalTarget: number;
    }
  | {
      kind: "subitise";
      count: number;
      layout: "dice" | "pair" | "scatter";
    }
  | {
      kind: "callout_visual";
      visual: QuickMathsVisualSpec;
      badges: Array<{ label: string; tone?: AnnotatedBadgeTone }>;
      caption?: string;
    };

function polarPt(cx: number, cy: number, r: number, angleDeg: number): [number, number] {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function regularPolyVerts(cx: number, cy: number, r: number, sides: number, startDeg = -90): Array<[number, number]> {
  return Array.from({ length: sides }, (_, i) => polarPt(cx, cy, r, startDeg + (i * 360) / sides));
}

function FractionAnnotatedSvg({
  shape,
  total,
  shaded,
  simplified,
}: Extract<AnnotatedVisualSpec, { kind: "fraction" }>) {
  const safeTotal = Math.max(1, total);
  const safeShaded = Math.max(0, Math.min(safeTotal, shaded));

  return (
    <div className="worked-visual-box worked-stack">
      <svg
        viewBox="0 0 460 156"
        className="worked-annotate-svg"
        role="img"
        aria-label={`${safeShaded} out of ${safeTotal} equal parts shaded`}
      >
        {shape === "bar" ? (
          <g>
            {Array.from({ length: safeTotal }, (_, i) => {
              const barW = 248;
              const x0 = 16;
              const y0 = 36;
              const barH = 66;
              const pw = barW / safeTotal;
              const isShaded = i < safeShaded;
              return (
                <g key={i}>
                  <rect
                    x={x0 + i * pw}
                    y={y0}
                    width={pw}
                    height={barH}
                    fill={isShaded ? "#38BDF8" : "#FFFFFF"}
                    stroke="#1E293B"
                    strokeWidth={2.2}
                  />
                  <text
                    x={x0 + i * pw + pw / 2}
                    y={y0 + barH / 2 + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={safeTotal > 8 ? 12.5 : 16}
                    fontWeight={900}
                    fill={isShaded ? "#FFFFFF" : "#64748B"}
                  >
                    {i + 1}
                  </text>
                </g>
              );
            })}
            <rect x={16} y={36} width={248} height={66} fill="none" stroke="#0F172A" strokeWidth={2.8} rx={3} />
            {/* Bottom bracket for total equal parts */}
            <path d="M18 114 V120 H262 V114" fill="none" stroke="#475569" strokeWidth={2} strokeLinecap="round" />
            <text x={140} y={138} textAnchor="middle" fontSize={12.5} fontWeight={800} fill="#334155">
              {safeTotal} equal parts
            </text>
          </g>
        ) : (
          <g>
            {safeTotal === 1 ? (
              <g>
                <circle cx={136} cy={70} r={56} fill={safeShaded >= 1 ? "#38BDF8" : "#FFFFFF"} stroke="#0F172A" strokeWidth={2.8} />
                <text x={136} y={71} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={900} fill={safeShaded >= 1 ? "#FFFFFF" : "#64748B"}>
                  1
                </text>
              </g>
            ) : (
              Array.from({ length: safeTotal }, (_, i) => {
                const a1 = (i * 360) / safeTotal;
                const a2 = ((i + 1) * 360) / safeTotal;
                const [x1, y1] = polarPt(136, 70, 56, a1);
                const [x2, y2] = polarPt(136, 70, 56, a2);
                const [lx, ly] = polarPt(136, 70, 35, (a1 + a2) / 2);
                const largeArc = a2 - a1 > 180 ? 1 : 0;
                const isShaded = i < safeShaded;
                const d = `M 136 70 L ${x1.toFixed(2)} ${y1.toFixed(2)} A 56 56 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
                return (
                  <g key={i}>
                    <path d={d} fill={isShaded ? "#38BDF8" : "#FFFFFF"} stroke="#0F172A" strokeWidth={2.2} strokeLinejoin="round" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={safeTotal > 8 ? 11 : 13.5}
                      fontWeight={900}
                      fill={isShaded ? "#FFFFFF" : "#64748B"}
                    >
                      {i + 1}
                    </text>
                  </g>
                );
              })
            )}
            <circle cx={136} cy={70} r={56} fill="none" stroke="#0F172A" strokeWidth={2.8} />
            <text x={136} y={142} textAnchor="middle" fontSize={12.5} fontWeight={800} fill="#334155">
              {safeTotal} equal parts
            </text>
          </g>
        )}

        {/* Right half: Numerator / Denominator teaching callout */}
        <g transform="translate(290, 20)">
          <rect x={0} y={0} width={44} height={38} rx={10} fill="#38BDF8" stroke="#0284C7" strokeWidth={2} />
          <text x={22} y={19.5} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={900} fill="#FFFFFF">
            {safeShaded}
          </text>
          <text x={54} y={19.5} dominantBaseline="central" fontSize={12} fontWeight={800} fill="#0369A1">
            ← shaded (top)
          </text>

          <line x1={-4} y1={48} x2={48} y2={48} stroke="#0F172A" strokeWidth={3.5} strokeLinecap="round" />

          <rect x={0} y={58} width={44} height={38} rx={10} fill="#F1F5F9" stroke="#64748B" strokeWidth={2} />
          <text x={22} y={77.5} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={900} fill="#0F172A">
            {safeTotal}
          </text>
          <text x={54} y={77.5} dominantBaseline="central" fontSize={12} fontWeight={800} fill="#475569">
            ← equal parts
          </text>

          {simplified && (
            <g transform="translate(0, 106)">
              <rect x={-4} y={0} width={160} height={24} rx={12} fill="#ECFDF5" stroke="#10B981" strokeWidth={1.6} />
              <text x={76} y={12.5} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={800} fill="#047857">
                ÷ {simplified.factor}  →  {simplified.num}/{simplified.den}
              </text>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}

function ClockAnnotatedSvg({
  hours,
  minutes,
}: Extract<AnnotatedVisualSpec, { kind: "clock" }>) {
  const cx = 130;
  const cy = 115;
  const faceR = 72;
  const minRingR = 96;
  const normHour = ((hours - 1 + 12) % 12) + 1;
  const nextHour = normHour === 12 ? 1 : normHour + 1;
  const minAngle = (minutes / 60) * 360;
  const hrAngle = (((normHour % 12) + minutes / 60) / 12) * 360;
  const [minX, minY] = polarPt(cx, cy, 48, minAngle);
  const [hrX, hrY] = polarPt(cx, cy, 34, hrAngle);
  const [rayX, rayY] = polarPt(cx, cy, minRingR - 14, minAngle);
  const activeSlot = Math.round(minutes / 5) % 12;

  // Soft amber hour-zone wedge between normHour and nextHour
  const hStartDeg = (normHour % 12) * 30;
  const hEndDeg = hStartDeg + 30;
  const [wsX, wsY] = polarPt(cx, cy, faceR - 2, hStartDeg);
  const [weX, weY] = polarPt(cx, cy, faceR - 2, hEndDeg);
  const wedgePath = `M ${cx} ${cy} L ${wsX.toFixed(1)} ${wsY.toFixed(1)} A ${faceR - 2} ${faceR - 2} 0 0 1 ${weX.toFixed(1)} ${weY.toFixed(1)} Z`;

  // Zoomed hour-hand arc coordinates (pivot at bottom centre)
  const zcx = 90;
  const zcy = 114;
  const zR = 80;
  const zStart = -36;
  const zEnd = 36;
  const zHandAngle = zStart + (minutes / 60) * (zEnd - zStart);
  const [zArc1X, zArc1Y] = polarPt(zcx, zcy, zR, zStart - 8);
  const [zArc2X, zArc2Y] = polarPt(zcx, zcy, zR, zEnd + 8);
  const [zH1X, zH1Y] = polarPt(zcx, zcy, zR - 10, zStart);
  const [zH2X, zH2Y] = polarPt(zcx, zcy, zR - 10, zEnd);
  const [zL1X, zL1Y] = polarPt(zcx, zcy, zR + 15, zStart);
  const [zL2X, zL2Y] = polarPt(zcx, zcy, zR + 15, zEnd);
  const [zTipX, zTipY] = polarPt(zcx, zcy, zR - 16, zHandAngle);
  const [zSweepStartX, zSweepStartY] = polarPt(zcx, zcy, zR - 26, zStart);
  const [zSweepEndX, zSweepEndY] = polarPt(zcx, zcy, zR - 26, zHandAngle);

  const slot = minutes === 0 ? 12 : Math.floor(minutes / 5);
  const tableNumbers = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-clock-grid">
        {/* Left: Full analogue clock with highlighted hour zone */}
        <div className="worked-clock-panel">
          <svg
            viewBox="0 0 260 230"
            className="worked-annotate-svg worked-annotate-svg--square"
            role="img"
            aria-label={`Analogue clock showing ${hours}:${String(minutes).padStart(2, "0")} with count-in-5s minute labels`}
          >
            <circle cx={cx} cy={cy} r={minRingR} fill="none" stroke="#E2E8F0" strokeWidth={1.5} strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r={faceR} fill="#FFFFFF" stroke="#0284C7" strokeWidth={5.5} />

            {minutes > 0 && <path d={wedgePath} fill="rgba(245, 158, 11, 0.16)" />}

            {Array.from({ length: 60 }, (_, i) => {
              const isHour = i % 5 === 0;
              const [x1, y1] = polarPt(cx, cy, isHour ? 62 : 66, i * 6);
              const [x2, y2] = polarPt(cx, cy, 69, i * 6);
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isHour ? "#0F172A" : "#94A3B8"}
                  strokeWidth={isHour ? 2.4 : 1.2}
                  strokeLinecap="round"
                />
              );
            })}

            {Array.from({ length: 12 }, (_, i) => {
              const num = i + 1;
              const [nx, ny] = polarPt(cx, cy, 52, num * 30);
              return (
                <text
                  key={num}
                  x={nx}
                  y={ny}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={12.5}
                  fontWeight={800}
                  fill={num === normHour ? "#B45309" : "#0F172A"}
                >
                  {num}
                </text>
              );
            })}

            <line
              x1={minX}
              y1={minY}
              x2={rayX}
              y2={rayY}
              stroke="#2563EB"
              strokeWidth={2}
              strokeDasharray="3 3"
              opacity={0.75}
            />

            {Array.from({ length: 12 }, (_, i) => {
              const mins = i * 5;
              const label = `:${String(mins).padStart(2, "0")}`;
              const [mx, my] = polarPt(cx, cy, minRingR, i * 30);
              const isActive = i === activeSlot && minutes % 5 === 0;
              return (
                <g key={`m-${i}`}>
                  {isActive && (
                    <rect x={mx - 17} y={my - 10} width={34} height={20} rx={10} fill="#2563EB" />
                  )}
                  <text
                    x={mx}
                    y={my + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={10.5}
                    fontWeight={isActive ? 900 : 700}
                    fill={isActive ? "#FFFFFF" : "#64748B"}
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            <line x1={cx} y1={cy} x2={hrX} y2={hrY} stroke="#0F172A" strokeWidth={5.5} strokeLinecap="round" />
            <line x1={cx} y1={cy} x2={minX} y2={minY} stroke="#0284C7" strokeWidth={3.8} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={4.5} fill="#0F172A" />
            <circle cx={cx} cy={cy} r={1.8} fill="#FFFFFF" />
          </svg>
        </div>

        {/* Middle: Zoomed-in Hour Hand Close-Up */}
        <div className="worked-clock-zoom-card">
          <span className="worked-clock-kicker">Hour Hand Close-Up</span>
          <svg
            viewBox="0 0 180 132"
            className="worked-clock-zoom-svg"
            role="img"
            aria-label={
              minutes === 0
                ? `Short hand points straight at ${normHour}`
                : `Short hand sits between ${normHour} and ${nextHour}, so the hour is still ${normHour}`
            }
          >
            {/* Magnified outer clock rim arc */}
            <path
              d={`M ${zArc1X.toFixed(1)} ${zArc1Y.toFixed(1)} A ${zR} ${zR} 0 0 1 ${zArc2X.toFixed(1)} ${zArc2Y.toFixed(1)}`}
              fill="none"
              stroke="#D97706"
              strokeWidth={4}
              strokeLinecap="round"
            />
            {/* Highlighted tick for current hour and muted tick for next hour */}
            <line x1={zH1X} y1={zH1Y} x2={polarPt(zcx, zcy, zR, zStart)[0]} y2={polarPt(zcx, zcy, zR, zStart)[1]} stroke="#B45309" strokeWidth={3.2} strokeLinecap="round" />
            <line x1={zH2X} y1={zH2Y} x2={polarPt(zcx, zcy, zR, zEnd)[0]} y2={polarPt(zcx, zcy, zR, zEnd)[1]} stroke="#94A3B8" strokeWidth={2.4} strokeLinecap="round" />

            {/* Subtle 15/30/45 min subdivisions along the hour arc */}
            {[0.25, 0.5, 0.75].map((f) => {
              const a = zStart + f * (zEnd - zStart);
              const [t1x, t1y] = polarPt(zcx, zcy, zR - 6, a);
              const [t2x, t2y] = polarPt(zcx, zcy, zR - 1, a);
              return <line key={f} x1={t1x} y1={t1y} x2={t2x} y2={t2y} stroke="#F59E0B" strokeWidth={1.6} />;
            })}

            {/* Current hour badge & next hour badge */}
            <circle cx={zL1X} cy={zL1Y} r={13} fill="#FEF3C7" stroke="#D97706" strokeWidth={2} />
            <text x={zL1X} y={zL1Y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={900} fill="#92400E">
              {normHour}
            </text>

            <circle cx={zL2X} cy={zL2Y} r={12} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={1.6} />
            <text x={zL2X} y={zL2Y + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={12.5} fontWeight={800} fill="#64748B">
              {nextHour}
            </text>

            {/* Dashed amber sweep showing how far past current hour */}
            {minutes > 0 && (
              <path
                d={`M ${zSweepStartX.toFixed(1)} ${zSweepStartY.toFixed(1)} A ${zR - 26} ${zR - 26} 0 0 1 ${zSweepEndX.toFixed(1)} ${zSweepEndY.toFixed(1)}`}
                fill="none"
                stroke="#F59E0B"
                strokeWidth={2.5}
                strokeDasharray="4 3"
              />
            )}

            {/* Thick dark short hour hand */}
            <line x1={zcx} y1={zcy} x2={zTipX} y2={zTipY} stroke="#0F172A" strokeWidth={7} strokeLinecap="round" />
            <circle cx={zcx} cy={zcy} r={6} fill="#0F172A" />
            <circle cx={zcx} cy={zcy} r={2.2} fill="#FFFFFF" />
          </svg>
          <span className="worked-clock-zoom-caption">
            {minutes === 0
              ? `Right at ${normHour} → ${normHour} o'clock`
              : `Between ${normHour} & ${nextHour} → still ${normHour}!`}
          </span>
        </div>

        {/* Right: 1–12 × 5 Minutes Table */}
        <div className="worked-clock-table-card">
          <span className="worked-clock-kicker">Minute Hand (× 5)</span>
          <div className="worked-clock-table" role="list" aria-label="Minutes table counting in fives">
            {tableNumbers.map((n) => {
              const isTarget = n === slot;
              const isActive = minutes > 0 && n < slot;
              const cls = isTarget
                ? "worked-clock-row worked-clock-row--target"
                : isActive
                  ? "worked-clock-row worked-clock-row--active"
                  : "worked-clock-row worked-clock-row--muted";
              const minsLabel = n === 12 ? ":00" : `:${String(n * 5).padStart(2, "0")}`;
              return (
                <div key={n} className={cls} role="listitem">
                  <span>{n === 12 ? "12" : `${n} × 5`}</span>
                  <span>{minsLabel}</span>
                </div>
              );
            })}
          </div>
          {minutes % 5 !== 0 && (
            <span className="worked-annotate-chip worked-annotate-chip--blue">
              + {minutes % 5} min → :{String(minutes).padStart(2, "0")}
            </span>
          )}
        </div>
      </div>

      <div className="worked-annotate-chips">
        <span className="worked-annotate-chip worked-annotate-chip--amber">
          Short hand → hour {normHour}
        </span>
        <span className="worked-annotate-chip worked-annotate-chip--blue">
          Long hand →{" "}
          {minutes === 0
            ? "12 = o'clock (:00)"
            : minutes % 5 === 0
              ? `${minutes / 5} × 5 = :${String(minutes).padStart(2, "0")}`
              : `:${String(minutes).padStart(2, "0")}`}
        </span>
      </div>
    </div>
  );
}

function getShapeVerts(shape: ShapeId): Array<[number, number]> {
  switch (shape) {
    case "triangle":
      return regularPolyVerts(140, 96, 62, 3, -90);
    case "right_triangle":
      return [
        [82, 138],
        [198, 138],
        [82, 38],
      ];
    case "square":
      return [
        [88, 38],
        [192, 38],
        [192, 142],
        [88, 142],
      ];
    case "rectangle":
      return [
        [62, 50],
        [218, 50],
        [218, 130],
        [62, 130],
      ];
    case "pentagon":
      return regularPolyVerts(140, 92, 60, 5, -90);
    case "hexagon":
      return regularPolyVerts(140, 90, 60, 6, -90);
    case "octagon":
      return regularPolyVerts(140, 90, 58, 8, -22.5);
    case "rhombus":
      return [
        [140, 30],
        [204, 90],
        [140, 150],
        [76, 90],
      ];
    case "trapezium":
      return [
        [102, 46],
        [178, 46],
        [214, 134],
        [66, 134],
      ];
    case "circle":
      return [];
  }
}

function getSymmetryLines(shape: ShapeId): Array<[number, number, number, number]> {
  switch (shape) {
    case "square":
      return [
        [140, 22, 140, 158],
        [72, 90, 208, 90],
        [78, 28, 202, 152],
        [202, 28, 78, 152],
      ];
    case "rectangle":
      return [
        [140, 34, 140, 146],
        [46, 90, 234, 90],
      ];
    case "rhombus":
      return [
        [140, 18, 140, 162],
        [60, 90, 220, 90],
      ];
    case "trapezium":
      return [[140, 28, 140, 152]];
    case "triangle":
      return [0, 1, 2].map((i) => {
        const [x1, y1] = polarPt(140, 96, 74, -90 + i * 120);
        const [x2, y2] = polarPt(140, 96, 48, 90 + i * 120);
        return [x1, y1, x2, y2];
      });
    case "pentagon":
      return [0, 1, 2, 3, 4].map((i) => {
        const [x1, y1] = polarPt(140, 92, 72, -90 + i * 72);
        const [x2, y2] = polarPt(140, 92, 62, 90 + i * 72);
        return [x1, y1, x2, y2];
      });
    case "hexagon":
      return [0, 1, 2, 3, 4, 5].map((i) => {
        const angle = -90 + i * 30;
        const [x1, y1] = polarPt(140, 90, 72, angle);
        const [x2, y2] = polarPt(140, 90, 72, angle + 180);
        return [x1, y1, x2, y2];
      });
    case "octagon":
      return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const angle = -22.5 + i * 22.5;
        const [x1, y1] = polarPt(140, 90, 72, angle);
        const [x2, y2] = polarPt(140, 90, 72, angle + 180);
        return [x1, y1, x2, y2];
      });
    case "circle":
      return [
        [140, 22, 140, 158],
        [72, 90, 208, 90],
        [92, 42, 188, 138],
        [188, 42, 92, 138],
      ];
    case "right_triangle":
      return [];
  }
}

function ShapeAnnotatedSvg({
  shape,
  focus,
  countLabel,
}: Extract<AnnotatedVisualSpec, { kind: "shape" }>) {
  const verts = getShapeVerts(shape);
  const polyPts = verts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const symLines = getSymmetryLines(shape);

  return (
    <div className="worked-visual-box worked-stack">
      <svg viewBox="0 0 280 180" className="worked-annotate-svg worked-annotate-svg--compact" role="img" aria-label={countLabel}>
        {shape === "circle" ? (
          <circle cx={140} cy={90} r={54} fill="#E0F2FE" stroke="#0284C7" strokeWidth={3.5} />
        ) : (
          <polygon points={polyPts} fill="#E0F2FE" stroke="#0284C7" strokeWidth={3.5} strokeLinejoin="round" />
        )}

        {/* Sides / Identify annotations */}
        {(focus === "sides" || focus === "identify") &&
          (shape === "circle" ? (
            <g>
              <rect x={82} y={76} width={116} height={28} rx={14} fill="#FFFFFF" stroke="#0284C7" strokeWidth={2} />
              <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={12.5} fontWeight={800} fill="#0369A1">
                1 curved side
              </text>
            </g>
          ) : (
            verts.map(([x1, y1], i) => {
              const [x2, y2] = verts[(i + 1) % verts.length];
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              const dx = mx - 140;
              const dy = my - 90;
              const len = Math.hypot(dx, dy) || 1;
              const bx = mx + (dx / len) * 14;
              const by = my + (dy / len) * 14;
              return (
                <g key={`side-${i}`}>
                  <circle cx={bx} cy={by} r={11} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
                  <text x={bx} y={by + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={11.5} fontWeight={900} fill="#FFFFFF">
                    {i + 1}
                  </text>
                </g>
              );
            })
          ))}

        {/* Corners annotations */}
        {focus === "corners" &&
          (shape === "circle" ? (
            <g>
              <rect x={92} y={76} width={96} height={28} rx={14} fill="#FFFFFF" stroke="#0284C7" strokeWidth={2} />
              <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={12.5} fontWeight={800} fill="#0369A1">
                0 corners
              </text>
            </g>
          ) : (
            verts.map(([x, y], i) => {
              const dx = x - 140;
              const dy = y - 90;
              const len = Math.hypot(dx, dy) || 1;
              const bx = x + (dx / len) * 14;
              const by = y + (dy / len) * 14;
              return (
                <g key={`corner-${i}`}>
                  <circle cx={x} cy={y} r={6} fill="#E11D48" stroke="#FFFFFF" strokeWidth={2} />
                  <circle cx={bx} cy={by} r={10.5} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
                  <text x={bx} y={by + 0.5} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={900} fill="#FFFFFF">
                    {i + 1}
                  </text>
                </g>
              );
            })
          ))}

        {/* Right angles annotations */}
        {focus === "right_angles" && (
          <>
            {shape === "right_triangle" && (
              <g>
                <polyline points="82,120 100,120 100,138" fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth={2.8} />
                <text x={115} y={120} fontSize={12} fontWeight={900} fill="#BE123C">90°</text>
              </g>
            )}
            {(shape === "square" || shape === "rectangle") &&
              (() => {
                const [x0, y0] = verts[0];
                const [x1] = verts[1];
                const [, y2] = verts[2];
                const s = 16;
                return (
                  <g>
                    <polyline points={`${x0 + s},${y0} ${x0 + s},${y0 + s} ${x0},${y0 + s}`} fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth={2.6} />
                    <polyline points={`${x1 - s},${y0} ${x1 - s},${y0 + s} ${x1},${y0 + s}`} fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth={2.6} />
                    <polyline points={`${x1 - s},${y2} ${x1 - s},${y2 - s} ${x1},${y2 - s}`} fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth={2.6} />
                    <polyline points={`${x0 + s},${y2} ${x0 + s},${y2 - s} ${x0},${y2 - s}`} fill="rgba(225,29,72,0.16)" stroke="#E11D48" strokeWidth={2.6} />
                    <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={900} fill="#BE123C">
                      4 × 90°
                    </text>
                  </g>
                );
              })()}
            {shape !== "right_triangle" && shape !== "square" && shape !== "rectangle" && (
              <rect x={82} y={76} width={116} height={28} rx={14} fill="#FFFFFF" stroke="#64748B" strokeWidth={2} />
            )}
            {shape !== "right_triangle" && shape !== "square" && shape !== "rectangle" && (
              <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={800} fill="#334155">
                0 right angles
              </text>
            )}
          </>
        )}

        {/* Lines of symmetry annotations */}
        {focus === "symmetry" && (
          <>
            {symLines.map(([x1, y1, x2, y2], i) => (
              <line
                key={`sym-${i}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#E11D48"
                strokeWidth={2.3}
                strokeDasharray="6 4"
                strokeLinecap="round"
              />
            ))}
            {shape === "circle" && (
              <g>
                <rect x={92} y={76} width={96} height={28} rx={14} fill="#FFFFFF" stroke="#E11D48" strokeWidth={2} />
                <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={12.5} fontWeight={800} fill="#BE123C">
                  Infinite lines
                </text>
              </g>
            )}
            {symLines.length === 0 && (
              <g>
                <rect x={86} y={76} width={108} height={28} rx={14} fill="#FFFFFF" stroke="#64748B" strokeWidth={2} />
                <text x={140} y={90.5} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={800} fill="#334155">
                  No symmetry
                </text>
              </g>
            )}
          </>
        )}
      </svg>
      <div className="worked-visual-caption">{countLabel}</div>
    </div>
  );
}

function TenFrameAnnotatedSvg({
  filled,
  secondColor = 0,
  frames,
  askRemaining,
  totalTarget,
}: Extract<AnnotatedVisualSpec, { kind: "ten_frame" }>) {
  const frameList = frames === 2 ? [0, 1] : [0];
  const remaining = Math.max(0, totalTarget - filled);

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-tenframes">
        {frameList.map((fIdx) => {
          const offset = fIdx * 10;
          return (
            <svg key={fIdx} viewBox="0 0 210 88" className="worked-tenframe-svg" role="img" aria-label={`Ten-frame showing ${filled} filled`}>
              {Array.from({ length: 10 }, (_, idx) => {
                const gIdx = offset + idx;
                const col = idx % 5;
                const row = Math.floor(idx / 5);
                const x = 4 + col * 41;
                const y = 4 + row * 41;
                const isFilled = gIdx < filled;
                const isSecond = isFilled && secondColor > 0 && gIdx >= filled - secondColor;
                const isGap = askRemaining && !isFilled && gIdx < totalTarget;
                const gapNum = gIdx - filled + 1;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={37}
                      height={37}
                      rx={6}
                      fill={isGap ? "#ECFDF5" : "#FFFFFF"}
                      stroke={isGap ? "#10B981" : "#CBD5E1"}
                      strokeWidth={2}
                      strokeDasharray={isGap ? "4 2.5" : undefined}
                    />
                    {isFilled && (
                      <>
                        <circle cx={x + 18.5} cy={y + 18.5} r={13} fill={isSecond ? "#F59E0B" : "#2563EB"} />
                        <text
                          x={x + 18.5}
                          y={y + 19}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize={12}
                          fontWeight={900}
                          fill="#FFFFFF"
                        >
                          {gIdx + 1}
                        </text>
                      </>
                    )}
                    {isGap && (
                      <text
                        x={x + 18.5}
                        y={y + 19}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={12.5}
                        fontWeight={900}
                        fill="#059669"
                      >
                        +{gapNum}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          );
        })}
      </div>
      <div className="worked-visual-caption">
        {askRemaining ? (
          <>
            <strong>{filled}</strong> filled + <strong>{remaining}</strong> more = <strong>{totalTarget}</strong>
          </>
        ) : secondColor > 0 ? (
          <>
            <strong>{filled - secondColor}</strong> + <strong>{secondColor}</strong> = <strong>{filled}</strong>
          </>
        ) : filled > 5 && frames === 1 ? (
          <>
            Top row <strong>5</strong> + bottom row <strong>{filled - 5}</strong> = <strong>{filled}</strong>
          </>
        ) : (
          <>
            Count the filled counters: <strong>{filled}</strong>
          </>
        )}
      </div>
    </div>
  );
}

function SubitiseAnnotatedSvg({
  count,
}: Extract<AnnotatedVisualSpec, { kind: "subitise" }>) {
  const safe = Math.max(1, Math.min(10, count));
  const split = safe > 5;
  const cols = split ? Math.max(5, safe - 5) : safe;
  const cell = 38;
  const svgW = Math.max(cols * cell + 36, 180);
  const svgH = split ? 104 : 62;

  return (
    <div className="worked-visual-box worked-stack">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="worked-annotate-svg worked-annotate-svg--compact" role="img" aria-label={`${safe} dots grouped to subitise`}>
        {split ? (
          <>
            {Array.from({ length: 5 }, (_, i) => {
              const cx = (svgW - 5 * cell) / 2 + i * cell + cell / 2;
              return (
                <g key={`top-${i}`}>
                  <circle cx={cx} cy={28} r={14} fill="#2563EB" />
                  <text x={cx} y={28.5} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={900} fill="#FFFFFF">
                    {i + 1}
                  </text>
                </g>
              );
            })}
            {Array.from({ length: safe - 5 }, (_, i) => {
              const rem = safe - 5;
              const cx = (svgW - rem * cell) / 2 + i * cell + cell / 2;
              return (
                <g key={`bot-${i}`}>
                  <circle cx={cx} cy={72} r={14} fill="#10B981" />
                  <text x={cx} y={72.5} textAnchor="middle" dominantBaseline="central" fontSize={12} fontWeight={900} fill="#FFFFFF">
                    {6 + i}
                  </text>
                </g>
              );
            })}
          </>
        ) : (
          Array.from({ length: safe }, (_, i) => {
            const cx = (svgW - safe * cell) / 2 + i * cell + cell / 2;
            return (
              <g key={`d-${i}`}>
                <circle cx={cx} cy={31} r={15} fill="#2563EB" />
                <text x={cx} y={31.5} textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={900} fill="#FFFFFF">
                  {i + 1}
                </text>
              </g>
            );
          })
        )}
      </svg>
      <div className="worked-visual-caption">
        {split ? (
          <>
            Spot <strong>5</strong> on top + <strong>{safe - 5}</strong> underneath = <strong>{safe}</strong>
          </>
        ) : (
          <>
            Quick pattern of <strong>{safe}</strong> dots
          </>
        )}
      </div>
    </div>
  );
}

export function WorkedAnnotatedVisual({ spec }: { spec: AnnotatedVisualSpec }) {
  switch (spec.kind) {
    case "fraction":
      return <FractionAnnotatedSvg {...spec} />;
    case "clock":
      return <ClockAnnotatedSvg {...spec} />;
    case "shape":
      return <ShapeAnnotatedSvg {...spec} />;
    case "ten_frame":
      return <TenFrameAnnotatedSvg {...spec} />;
    case "subitise":
      return <SubitiseAnnotatedSvg {...spec} />;
    case "callout_visual":
      return (
        <div className="worked-visual-box worked-stack">
          <div className="worked-embedded-visual">
            <QuickMathsVisual q={spec.visual} />
          </div>
          {spec.badges.length > 0 && (
            <div className="worked-annotate-chips">
              {spec.badges.map((b, idx) => (
                <span
                  key={idx}
                  className={`worked-annotate-chip worked-annotate-chip--${b.tone ?? "slate"}`}
                >
                  {b.label}
                </span>
              ))}
            </div>
          )}
          {spec.caption && <div className="worked-visual-caption">{spec.caption}</div>}
        </div>
      );
  }
}
