export interface ScaleSpec {
  kind: "ruler" | "jug" | "thermometer" | "weighing";
  min: number;
  max: number;
  majorStep: number;
  value: number;
  unit: string;
}

export interface TimetableSpec {
  title: string;
  stops: string[];
  columns: string[][];
}

export type Shape3dId =
  | "cube"
  | "cuboid"
  | "cylinder"
  | "cone"
  | "sphere"
  | "square_pyramid"
  | "triangular_prism"
  | "cube_net";

export interface Shape3dSpec {
  shape: Shape3dId;
  netPattern?: "t_shape" | "cross" | "l_row" | "bad_row";
}

export interface AngleSpec {
  degrees: number;
  kind: "classify" | "straight_line" | "triangle";
  otherDeg?: number;
}

export interface CoordsSpec {
  quadrant: 1 | 4;
  point: [number, number];
  label?: string;
}

export interface ChartSpec {
  kind: "pictogram" | "bar" | "line" | "pie" | "venn";
  title: string;
  labels: string[];
  values: number[];
  keyStep?: number;
  unit?: string;
}

export interface MeasuresGeometryVisualSpec {
  scale?: ScaleSpec;
  timetable?: TimetableSpec;
  shape3d?: Shape3dSpec;
  angle?: AngleSpec;
  coords?: CoordsSpec;
  chart?: ChartSpec;
}

export function hasMeasuresGeometryVisual(spec: MeasuresGeometryVisualSpec): boolean {
  return Boolean(
    spec.scale || spec.timetable || spec.shape3d || spec.angle || spec.coords || spec.chart
  );
}

function ScaleSvg({ spec, compact }: { spec: ScaleSpec; compact: boolean }) {
  const { kind, min, max, majorStep, value, unit } = spec;
  const span = Math.max(1, max - min);
  const ratio = Math.max(0, Math.min(1, (value - min) / span));
  const cls = `qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`;
  const ticks: number[] = [];
  for (let v = min; v <= max; v += majorStep) ticks.push(v);

  if (kind === "ruler") {
    const x0 = 26;
    const x1 = 294;
    const px = x0 + ratio * (x1 - x0);
    return (
      <svg viewBox="0 0 320 116" className={cls} role="img" aria-label={`Ruler showing a pencil measured in ${unit}`}>
        {/* Pencil above ruler */}
        <rect x={x0} y={24} width={Math.max(12, px - x0 - 14)} height={18} rx={2} fill="#FACC15" stroke="#A16207" strokeWidth={2} />
        <polygon points={`${px - 14},24 ${px},33 ${px - 14},42`} fill="#FDE68A" stroke="#A16207" strokeWidth={1.8} />
        <polygon points={`${px - 4},30 ${px},33 ${px - 4},36`} fill="#1E293B" />
        {/* Ruler body */}
        <rect x={x0 - 8} y={54} width={x1 - x0 + 16} height={46} rx={5} fill="#FEF9C3" stroke="#CA8A04" strokeWidth={2.5} />
        {ticks.map((v) => {
          const x = x0 + ((v - min) / span) * (x1 - x0);
          return (
            <g key={v}>
              <line x1={x} y1={54} x2={x} y2={70} stroke="#1E293B" strokeWidth={2} />
              <text x={x} y={87} textAnchor="middle" fontSize={11} fontWeight={700} fill="#1E293B">
                {v}
              </text>
            </g>
          );
        })}
        <text x={x1 + 2} y={48} textAnchor="end" fontSize={10} fontWeight={700} fill="#475569">
          {unit}
        </text>
      </svg>
    );
  }

  if (kind === "jug") {
    const topY = 26;
    const botY = 148;
    const fillY = botY - ratio * (botY - topY);
    return (
      <svg viewBox="0 0 210 168" className={cls} role="img" aria-label={`Measuring jug in ${unit}`}>
        <rect x={60} y={topY} width={90} height={botY - topY} rx={8} fill="#F8FAFC" stroke="#334155" strokeWidth={3} />
        <rect x={62} y={fillY} width={86} height={botY - fillY - 1} rx={4} fill="#38BDF8" opacity={0.78} />
        <line x1={62} y1={fillY} x2={148} y2={fillY} stroke="#0369A1" strokeWidth={2.5} />
        {ticks.map((v) => {
          const y = botY - ((v - min) / span) * (botY - topY);
          return (
            <g key={v}>
              <line x1={60} y1={y} x2={78} y2={y} stroke="#0F172A" strokeWidth={2} />
              <text x={54} y={y} textAnchor="end" dominantBaseline="central" fontSize={10} fontWeight={700} fill="#0F172A">
                {v}
              </text>
            </g>
          );
        })}
        <text x={160} y={32} fontSize={11} fontWeight={700} fill="#475569">{unit}</text>
      </svg>
    );
  }

  if (kind === "thermometer") {
    const topY = 20;
    const botY = 128;
    const levelY = botY - ratio * (botY - topY);
    return (
      <svg viewBox="0 0 180 170" className={cls} role="img" aria-label={`Thermometer in ${unit}`}>
        <rect x={78} y={topY - 6} width={22} height={botY - topY + 22} rx={11} fill="#F8FAFC" stroke="#334155" strokeWidth={2.8} />
        <rect x={83} y={levelY} width={12} height={botY - levelY + 14} fill="#EF4444" rx={4} />
        <circle cx={89} cy={146} r={16} fill="#EF4444" stroke="#991B1B" strokeWidth={2.6} />
        {ticks.map((v) => {
          const y = botY - ((v - min) / span) * (botY - topY);
          return (
            <g key={v}>
              <line x1={100} y1={y} x2={114} y2={y} stroke="#0F172A" strokeWidth={2} />
              <text x={120} y={y} textAnchor="start" dominantBaseline="central" fontSize={11} fontWeight={700} fill="#0F172A">
                {v}{unit}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // Weighing dial
  const cx = 110;
  const cy = 96;
  const r = 64;
  const angleDeg = -130 + ratio * 260;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const nx = cx + (r - 16) * Math.cos(rad);
  const ny = cy + (r - 16) * Math.sin(rad);
  return (
    <svg viewBox="0 0 220 176" className={cls} role="img" aria-label={`Weighing scale in ${unit}`}>
      <circle cx={cx} cy={cy} r={r} fill="#FFFFFF" stroke="#334155" strokeWidth={3.5} />
      {ticks.map((v) => {
        const a = ((-130 + ((v - min) / span) * 260 - 90) * Math.PI) / 180;
        const xA = cx + (r - 8) * Math.cos(a);
        const yA = cy + (r - 8) * Math.sin(a);
        const xB = cx + (r - 2) * Math.cos(a);
        const yB = cy + (r - 2) * Math.sin(a);
        const lx = cx + (r - 22) * Math.cos(a);
        const ly = cy + (r - 22) * Math.sin(a);
        return (
          <g key={v}>
            <line x1={xA} y1={yA} x2={xB} y2={yB} stroke="#0F172A" strokeWidth={2.2} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="central" fontSize={9.5} fontWeight={700} fill="#0F172A">
              {v}
            </text>
          </g>
        );
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#E11D48" strokeWidth={3.2} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill="#0F172A" />
      <text x={cx} y={cy + 36} textAnchor="middle" fontSize={11} fontWeight={700} fill="#475569">
        {unit}
      </text>
    </svg>
  );
}

function TimetableCard({ spec }: { spec: TimetableSpec }) {
  return (
    <div className="qm-timetable-wrap" role="region" aria-label={spec.title}>
      <div className="qm-timetable-title">{spec.title}</div>
      <table className="qm-timetable">
        <tbody>
          {spec.stops.map((stop, ri) => (
            <tr key={stop}>
              <th>{stop}</th>
              {spec.columns.map((col, ci) => (
                <td key={ci}>{col[ri] ?? "—"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Shape3dSvg({ spec, compact }: { spec: Shape3dSpec; compact: boolean }) {
  const cls = `qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`;
  const fill = "#DBEAFE";
  const side = "#93C5FD";
  const top = "#EFF6FF";
  const stroke = "#1E3A8A";

  if (spec.shape === "cube_net") {
    const nets: Record<string, Array<[number, number]>> = {
      t_shape: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],
      cross: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [3, 1]],
      l_row: [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
      bad_row: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [2, 1]],
    };
    const cells = nets[spec.netPattern ?? "t_shape"];
    return (
      <svg viewBox="0 0 210 156" className={cls} role="img" aria-label="2D net of 6 squares">
        {cells.map(([c, r], idx) => (
          <rect key={idx} x={24 + c * 32} y={14 + r * 32} width={30} height={30} fill={fill} stroke={stroke} strokeWidth={2.2} />
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 156" className={cls} role="img" aria-label={`3D shape: ${spec.shape.replace("_", " ")}`}>
      {spec.shape === "cube" && (
        <g stroke={stroke} strokeWidth={2.6} strokeLinejoin="round">
          <rect x={64} y={54} width={72} height={72} fill={fill} />
          <polygon points="64,54 96,26 168,26 136,54" fill={top} />
          <polygon points="136,54 168,26 168,98 136,126" fill={side} />
        </g>
      )}
      {spec.shape === "cuboid" && (
        <g stroke={stroke} strokeWidth={2.6} strokeLinejoin="round">
          <rect x={36} y={62} width={116} height={60} fill={fill} />
          <polygon points="36,62 72,34 188,34 152,62" fill={top} />
          <polygon points="152,62 188,34 188,94 152,122" fill={side} />
        </g>
      )}
      {spec.shape === "cylinder" && (
        <g stroke={stroke} strokeWidth={2.6}>
          <path d="M68,42 L68,116 A42,16 0 0,0 152,116 L152,42 Z" fill={fill} />
          <ellipse cx={110} cy={42} rx={42} ry={16} fill={top} />
        </g>
      )}
      {spec.shape === "cone" && (
        <g stroke={stroke} strokeWidth={2.6} strokeLinejoin="round">
          <path d="M110,20 L60,122 A50,16 0 0,0 160,122 Z" fill={fill} />
          <ellipse cx={110} cy={122} rx={50} ry={16} fill="none" strokeDasharray="5 4" />
        </g>
      )}
      {spec.shape === "sphere" && (
        <g>
          <circle cx={110} cy={78} r={54} fill={fill} stroke={stroke} strokeWidth={2.8} />
          <ellipse cx={110} cy={78} rx={54} ry={18} fill="none" stroke={stroke} strokeWidth={1.6} strokeDasharray="5 4" />
          <circle cx={92} cy={58} r={14} fill="#FFFFFF" opacity={0.45} />
        </g>
      )}
      {spec.shape === "square_pyramid" && (
        <g stroke={stroke} strokeWidth={2.6} strokeLinejoin="round">
          <polygon points="110,18 52,118 122,134" fill={fill} />
          <polygon points="110,18 122,134 174,104" fill={side} />
        </g>
      )}
      {spec.shape === "triangular_prism" && (
        <g stroke={stroke} strokeWidth={2.6} strokeLinejoin="round">
          <polygon points="44,122 86,44 128,122" fill={fill} />
          <polygon points="86,44 152,32 190,104 128,122" fill={side} />
        </g>
      )}
    </svg>
  );
}

function AngleSvg({ spec, compact }: { spec: AngleSpec; compact: boolean }) {
  const cls = `qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`;
  if (spec.kind === "straight_line") {
    const rad = ((180 - spec.degrees) * Math.PI) / 180;
    const x2 = 130 + 82 * Math.cos(rad);
    const y2 = 114 - 82 * Math.sin(rad);
    return (
      <svg viewBox="0 0 260 138" className={cls} role="img" aria-label={`Angle on a straight line, one angle is ${spec.degrees} degrees`}>
        <line x1={30} y1={114} x2={230} y2={114} stroke="#1E293B" strokeWidth={3.2} />
        <line x1={130} y1={114} x2={x2} y2={y2} stroke="#2563EB" strokeWidth={3.2} />
        <text x={82} y={96} fontSize={14} fontWeight={800} fill="#1E3A8A">{spec.degrees}°</text>
        <text x={164} y={96} fontSize={16} fontWeight={800} fill="#E11D48">?</text>
      </svg>
    );
  }
  if (spec.kind === "triangle") {
    return (
      <svg viewBox="0 0 240 148" className={cls} role="img" aria-label="Triangle with two known angles and one missing angle">
        <polygon points="36,122 204,122 126,24" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth={3} strokeLinejoin="round" />
        <text x={66} y={110} fontSize={13} fontWeight={800} fill="#1E3A8A">{spec.degrees}°</text>
        <text x={152} y={110} fontSize={13} fontWeight={800} fill="#1E3A8A">{spec.otherDeg ?? 60}°</text>
        <text x={122} y={56} textAnchor="middle" fontSize={15} fontWeight={800} fill="#E11D48">?</text>
      </svg>
    );
  }
  const rad = (spec.degrees * Math.PI) / 180;
  const cx = 86;
  const cy = 114;
  const ex = cx + 92 * Math.cos(rad);
  const ey = cy - 92 * Math.sin(rad);
  const isRight = spec.degrees === 90;
  return (
    <svg viewBox="0 0 220 138" className={cls} role="img" aria-label={`Angle measuring ${spec.degrees} degrees`}>
      <line x1={cx} y1={cy} x2={cx + 96} y2={cy} stroke="#1E293B" strokeWidth={3.2} />
      <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="#2563EB" strokeWidth={3.2} />
      {isRight ? (
        <rect x={cx} y={cy - 18} width={18} height={18} fill="none" stroke="#E11D48" strokeWidth={2.4} />
      ) : (
        <path
          d={`M ${cx + 28} ${cy} A 28 28 0 ${spec.degrees > 180 ? 1 : 0} 0 ${cx + 28 * Math.cos(rad)} ${cy - 28 * Math.sin(rad)}`}
          fill="none"
          stroke="#E11D48"
          strokeWidth={2.4}
        />
      )}
    </svg>
  );
}

function CoordsSvg({ spec, compact }: { spec: CoordsSpec; compact: boolean }) {
  const cls = `qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`;
  const is4 = spec.quadrant === 4;
  const min = is4 ? -4 : 0;
  const max = is4 ? 4 : 5;
  const steps = max - min;
  const pad = 26;
  const size = 148;
  const cell = size / steps;
  const toX = (x: number) => pad + (x - min) * cell;
  const toY = (y: number) => pad + (max - y) * cell;

  const vals: number[] = [];
  for (let v = min; v <= max; v += 1) vals.push(v);

  return (
    <svg viewBox="0 0 200 200" className={cls} role="img" aria-label="Coordinate grid with a marked point">
      <rect x={pad} y={pad} width={size} height={size} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
      {vals.map((v) => (
        <g key={v}>
          <line x1={toX(v)} y1={pad} x2={toX(v)} y2={pad + size} stroke={v === 0 ? "#0F172A" : "#CBD5E1"} strokeWidth={v === 0 ? 2.4 : 1} />
          <line x1={pad} y1={toY(v)} x2={pad + size} y2={toY(v)} stroke={v === 0 ? "#0F172A" : "#CBD5E1"} strokeWidth={v === 0 ? 2.4 : 1} />
          <text x={toX(v)} y={toY(0) + 14} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#334155">
            {v}
          </text>
          {v !== 0 && (
            <text x={toX(0) - 8} y={toY(v)} textAnchor="end" dominantBaseline="central" fontSize={9.5} fontWeight={700} fill="#334155">
              {v}
            </text>
          )}
        </g>
      ))}
      <circle cx={toX(spec.point[0])} cy={toY(spec.point[1])} r={6.5} fill="#E11D48" stroke="#FFFFFF" strokeWidth={1.8} />
      <text x={toX(spec.point[0]) + 9} y={toY(spec.point[1]) - 7} fontSize={12} fontWeight={800} fill="#E11D48">
        {spec.label ?? "A"}
      </text>
    </svg>
  );
}

function ChartSvg({ spec, compact }: { spec: ChartSpec; compact: boolean }) {
  const cls = `qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`;
  const maxVal = Math.max(1, ...spec.values);
  const colors = ["#3B82F6", "#10B981", "#F59E0B", "#E11D48", "#8B5CF6"];

  if (spec.kind === "pictogram") {
    const keyStep = spec.keyStep ?? 2;
    return (
      <svg viewBox="0 0 300 154" className={cls} role="img" aria-label={spec.title}>
        <text x={150} y={18} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
        {spec.labels.map((lbl, idx) => {
          const y = 42 + idx * 24;
          const count = Math.round(spec.values[idx] / keyStep);
          return (
            <g key={lbl}>
              <text x={14} y={y + 4} fontSize={11} fontWeight={700} fill="#334155">{lbl}</text>
              {Array.from({ length: count }, (_, di) => (
                <circle key={di} cx={92 + di * 22} cy={y} r={8} fill={colors[idx % colors.length]} />
              ))}
            </g>
          );
        })}
        <text x={150} y={142} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#475569">
          Key: ● = {keyStep} {spec.unit ?? "items"}
        </text>
      </svg>
    );
  }

  if (spec.kind === "pie") {
    const total = Math.max(1, spec.values.reduce((a, b) => a + b, 0));
    let start = -Math.PI / 2;
    const cx = 92;
    const cy = 84;
    const r = 56;
    return (
      <svg viewBox="0 0 280 158" className={cls} role="img" aria-label={spec.title}>
        <text x={140} y={16} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
        {spec.values.map((v, idx) => {
          const slice = (v / total) * Math.PI * 2;
          const end = start + slice;
          const x1 = cx + r * Math.cos(start);
          const y1 = cy + r * Math.sin(start);
          const x2 = cx + r * Math.cos(end);
          const y2 = cy + r * Math.sin(end);
          const large = slice > Math.PI ? 1 : 0;
          const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`;
          start = end;
          return <path key={idx} d={d} fill={colors[idx % colors.length]} stroke="#FFFFFF" strokeWidth={2} />;
        })}
        {spec.labels.map((lbl, idx) => (
          <g key={lbl}>
            <rect x={168} y={42 + idx * 24} width={12} height={12} rx={3} fill={colors[idx % colors.length]} />
            <text x={186} y={52 + idx * 24} fontSize={11} fontWeight={700} fill="#334155">{lbl}</text>
          </g>
        ))}
      </svg>
    );
  }

  if (spec.kind === "venn") {
    return (
      <svg viewBox="0 0 260 150" className={cls} role="img" aria-label={spec.title}>
        <text x={130} y={16} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
        <circle cx={100} cy={86} r={52} fill="#3B82F6" fillOpacity={0.22} stroke="#2563EB" strokeWidth={2.5} />
        <circle cx={160} cy={86} r={52} fill="#F59E0B" fillOpacity={0.22} stroke="#D97706" strokeWidth={2.5} />
        <text x={74} y={88} textAnchor="middle" fontSize={18} fontWeight={800} fill="#1E3A8A">{spec.values[0]}</text>
        <text x={130} y={88} textAnchor="middle" fontSize={18} fontWeight={800} fill="#0F172A">{spec.values[1]}</text>
        <text x={186} y={88} textAnchor="middle" fontSize={18} fontWeight={800} fill="#92400E">{spec.values[2]}</text>
        <text x={74} y={144} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#1E3A8A">{spec.labels[0]}</text>
        <text x={186} y={144} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#92400E">{spec.labels[1]}</text>
      </svg>
    );
  }

  const x0 = 42;
  const y0 = 122;
  const plotW = 242;
  const plotH = 84;
  const stepX = plotW / Math.max(1, spec.labels.length);

  if (spec.kind === "line") {
    const pts = spec.values.map((v, idx) => [
      x0 + idx * stepX + stepX / 2,
      y0 - (v / maxVal) * plotH,
    ]);
    return (
      <svg viewBox="0 0 304 152" className={cls} role="img" aria-label={spec.title}>
        <text x={152} y={18} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
        <line x1={x0} y1={y0 - plotH} x2={x0} y2={y0} stroke="#334155" strokeWidth={2.2} />
        <line x1={x0} y1={y0} x2={x0 + plotW} y2={y0} stroke="#334155" strokeWidth={2.2} />
        <polyline
          fill="none"
          stroke="#2563EB"
          strokeWidth={3}
          points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
        />
        {pts.map(([x, y], idx) => (
          <g key={idx}>
            <circle cx={x} cy={y} r={5} fill="#E11D48" />
            <text x={x} y={y - 9} textAnchor="middle" fontSize={9.5} fontWeight={700} fill="#0F172A">{spec.values[idx]}</text>
            <text x={x} y={y0 + 16} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#334155">{spec.labels[idx]}</text>
          </g>
        ))}
      </svg>
    );
  }

  // Bar chart
  const barW = Math.min(36, stepX * 0.62);
  return (
    <svg viewBox="0 0 304 152" className={cls} role="img" aria-label={spec.title}>
      <text x={152} y={18} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
      <line x1={x0} y1={y0 - plotH} x2={x0} y2={y0} stroke="#334155" strokeWidth={2.2} />
      <line x1={x0} y1={y0} x2={x0 + plotW} y2={y0} stroke="#334155" strokeWidth={2.2} />
      {spec.values.map((v, idx) => {
        const bh = (v / maxVal) * plotH;
        const bx = x0 + idx * stepX + (stepX - barW) / 2;
        return (
          <g key={idx}>
            <rect x={bx} y={y0 - bh} width={barW} height={bh} rx={4} fill={colors[idx % colors.length]} />
            <text x={bx + barW / 2} y={y0 - bh - 6} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#0F172A">{v}</text>
            <text x={bx + barW / 2} y={y0 + 16} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="#334155">{spec.labels[idx]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function MeasuresAndGeometryVisual({
  spec,
  compact = false,
}: {
  spec: MeasuresGeometryVisualSpec;
  compact?: boolean;
}) {
  if (spec.scale) return <ScaleSvg spec={spec.scale} compact={compact} />;
  if (spec.timetable) return <TimetableCard spec={spec.timetable} />;
  if (spec.shape3d) return <Shape3dSvg spec={spec.shape3d} compact={compact} />;
  if (spec.angle) return <AngleSvg spec={spec.angle} compact={compact} />;
  if (spec.coords) return <CoordsSvg spec={spec.coords} compact={compact} />;
  if (spec.chart) return <ChartSvg spec={spec.chart} compact={compact} />;
  return null;
}
