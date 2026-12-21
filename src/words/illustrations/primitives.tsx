import { C } from "./palette";

/** Reusable minimal flat geometric primitives for the 240×160 canvas. */

export function Ground({ y = 132, fill = C.soft }: { y?: number; fill?: string }) {
  return <rect x={28} y={y} width={184} height={6} rx={3} fill={fill} />;
}

export function Shadow({ cx = 120, cy = 134, rx = 44, ry = 5, fill = "rgba(30,41,59,0.08)" }: { cx?: number; cy?: number; rx?: number; ry?: number; fill?: string }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />;
}

export function Person({
  cx,
  cy,
  shirt = C.blue,
  skin = C.skin,
  hair = C.slate,
  scale = 1,
  legs = C.navy,
}: {
  cx: number;
  cy: number;
  shirt?: string;
  skin?: string;
  hair?: string;
  scale?: number;
  legs?: string;
}) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${scale})`}>
      <rect x={-9} y={24} width={7} height={20} rx={3.5} fill={legs} />
      <rect x={2} y={24} width={7} height={20} rx={3.5} fill={legs} />
      <rect x={-14} y={0} width={28} height={28} rx={10} fill={shirt} />
      <circle cx={0} cy={-13} r={11} fill={skin} />
      <path d="M-11 -14a11 11 0 0 1 22 0v-2a11 10 0 0 0-22 0z" fill={hair} />
      <circle cx={-3.5} cy={-12} r={1.5} fill={C.ink} />
      <circle cx={3.5} cy={-12} r={1.5} fill={C.ink} />
    </g>
  );
}

export function Cloud({ x, y, s = 1, fill = C.white }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={fill}>
      <circle cx={-16} cy={4} r={11} />
      <circle cx={-2} cy={-6} r={14} />
      <circle cx={15} cy={2} r={12} />
      <rect x={-18} y={3} width={35} height={12} rx={6} />
    </g>
  );
}

export function Star({ cx, cy, r = 12, fill = C.sun }: { cx: number; cy: number; r?: number; fill?: string }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
  }
  return <polygon points={pts.join(" ")} fill={fill} />;
}

export function Sparkle({ cx, cy, r = 7, fill = C.white }: { cx: number; cy: number; r?: number; fill?: string }) {
  const t = r * 0.28;
  const d = `M${cx} ${cy - r} L${cx + t} ${cy - t} L${cx + r} ${cy} L${cx + t} ${cy + t} L${cx} ${cy + r} L${cx - t} ${cy + t} L${cx - r} ${cy} L${cx - t} ${cy - t} Z`;
  return <path d={d} fill={fill} />;
}

export function Heart({ cx, cy, s = 1, fill = C.coral }: { cx: number; cy: number; s?: number; fill?: string }) {
  return (
    <path
      transform={`translate(${cx} ${cy}) scale(${s})`}
      d="M0 18 C-24 2 -28 -18 -13 -22 C-5 -24 0 -17 0 -12 C0 -17 5 -24 13 -22 C28 -18 24 2 0 18 Z"
      fill={fill}
    />
  );
}

export function Check({ cx, cy, r = 16, bg = C.mint, fg = C.white }: { cx: number; cy: number; r?: number; bg?: string; fg?: string }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill={bg} />
      <path
        d={`M${-r * 0.42} ${r * 0.02} L${-r * 0.12} ${r * 0.32} L${r * 0.44} ${-r * 0.28}`}
        stroke={fg}
        strokeWidth={Math.max(3, r * 0.2)}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </g>
  );
}

export function ArrowR({ x, y, len = 48, fill = C.blue, h = 10 }: { x: number; y: number; len?: number; fill?: string; h?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={fill}>
      <rect x={0} y={-h / 2} width={Math.max(0, len - 14)} height={h} rx={h / 2} />
      <polygon points={`${len - 18},${-h * 1.15} ${len},0 ${len - 18},${h * 1.15}`} />
    </g>
  );
}

export function Bubble({
  x,
  y,
  w = 72,
  h = 46,
  fill = C.white,
  tail = "left",
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  fill?: string;
  tail?: "left" | "right" | "none";
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={h} rx={h / 2.2} fill={fill} />
      {tail === "left" && <polygon points={`14,${h - 4} 28,${h - 4} 10,${h + 12}`} fill={fill} />}
      {tail === "right" && <polygon points={`${w - 28},${h - 4} ${w - 14},${h - 4} ${w - 10},${h + 12}`} fill={fill} />}
    </g>
  );
}

export function Book({ x, y, w = 52, h = 64, cover = C.blue, spine = C.navy }: { x: number; y: number; w?: number; h?: number; cover?: string; spine?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={0} y={0} width={w} height={h} rx={6} fill={cover} />
      <rect x={0} y={0} width={10} height={h} rx={4} fill={spine} />
      {w > 24 && <rect x={16} y={14} width={w - 24} height={6} rx={3} fill={C.white} opacity={0.85} />}
      {w > 30 && <rect x={16} y={26} width={w - 30} height={4} rx={2} fill={C.white} opacity={0.55} />}
      {w > 6 && <rect x={3} y={h - 9} width={w - 6} height={6} rx={3} fill={C.cream} />}
    </g>
  );
}

export function OpenBook({ cx = 120, cy = 86, s = 1, cover = C.blue }: { cx?: number; cy?: number; s?: number; cover?: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <rect x={-52} y={-24} width={104} height={54} rx={7} fill={cover} />
      <rect x={-46} y={-28} width={45} height={50} rx={4} fill={C.white} />
      <rect x={1} y={-28} width={45} height={50} rx={4} fill={C.cream} />
      <rect x={-2} y={-28} width={4} height={54} fill={C.navy} />
      <rect x={-37} y={-16} width={28} height={4} rx={2} fill={C.blueLight} />
      <rect x={-37} y={-6} width={24} height={4} rx={2} fill={C.blueLight} />
      <rect x={-37} y={4} width={28} height={4} rx={2} fill={C.blueLight} />
      <rect x={10} y={-16} width={26} height={4} rx={2} fill={C.soft} />
      <rect x={10} y={-6} width={22} height={4} rx={2} fill={C.soft} />
    </g>
  );
}

export function Clock({ cx, cy, r = 34, rim = C.blue, hr = 120, min = 0 }: { cx: number; cy: number; r?: number; rim?: string; hr?: number; min?: number }) {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill={rim} />
      <circle r={r - 6} fill={C.white} />
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx={Math.cos(rad(a)) * (r - 12)} cy={Math.sin(rad(a)) * (r - 12)} r={2.2} fill={C.muted} />
      ))}
      <line x1={0} y1={0} x2={Math.cos(rad(hr)) * r * 0.42} y2={Math.sin(rad(hr)) * r * 0.42} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <line x1={0} y1={0} x2={Math.cos(rad(min)) * r * 0.62} y2={Math.sin(rad(min)) * r * 0.62} stroke={C.coral} strokeWidth={3} strokeLinecap="round" />
      <circle r={3.5} fill={C.ink} />
    </g>
  );
}

export function House({ x, y, wall = C.white, roof = C.coral, door = C.blue, s = 1 }: { x: number; y: number; wall?: string; roof?: string; door?: string; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-30} y={-4} width={60} height={46} rx={4} fill={wall} />
      <polygon points="-38,-2 0,-34 38,-2" fill={roof} />
      <rect x={-8} y={16} width={16} height={26} rx={4} fill={door} />
      <rect x={-22} y={8} width={11} height={11} rx={2.5} fill={C.blueLight} />
      <rect x={11} y={8} width={11} height={11} rx={2.5} fill={C.blueLight} />
    </g>
  );
}

export function Tree({ cx, cy, s = 1, leaf = C.mint }: { cx: number; cy: number; s?: number; leaf?: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <rect x={-5} y={8} width={10} height={28} rx={4} fill={C.wood} />
      <circle cx={0} cy={-6} r={22} fill={leaf} />
      <circle cx={-12} cy={4} r={13} fill={leaf} />
      <circle cx={12} cy={4} r={13} fill={leaf} />
    </g>
  );
}

export function Envelope({ cx, cy, w = 84, h = 54, fill = C.white, flap = C.blueLight }: { cx: number; cy: number; w?: number; h?: number; fill?: string; flap?: string }) {
  return (
    <g transform={`translate(${cx - w / 2} ${cy - h / 2})`}>
      <rect width={w} height={h} rx={7} fill={fill} />
      <polygon points={`0,0 ${w},0 ${w / 2},${h * 0.56}`} fill={flap} />
    </g>
  );
}

export function Calendar({ cx, cy, top = C.coral, children }: { cx: number; cy: number; top?: string; children?: React.ReactNode }) {
  return (
    <g transform={`translate(${cx - 38} ${cy - 38})`}>
      <rect x={0} y={8} width={76} height={70} rx={10} fill={C.white} />
      <path d="M0 18a10 10 0 0 1 10-10h56a10 10 0 0 1 10 10v14H0V18z" fill={top} />
      <rect x={16} y={0} width={8} height={18} rx={4} fill={C.slate} />
      <rect x={52} y={0} width={8} height={18} rx={4} fill={C.slate} />
      {children}
    </g>
  );
}

export function Globe({ cx = 120, cy = 80, r = 42 }: { cx?: number; cy?: number; r?: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill={C.blue} />
      <path d={`M${-r * 0.6} ${-r * 0.35} Q${-r * 0.1} ${-r * 0.55} ${r * 0.15} ${-r * 0.15} Q${-r * 0.05} ${r * 0.25} ${-r * 0.45} ${r * 0.1} Z`} fill={C.leaf} />
      <path d={`M${r * 0.2} ${-r * 0.5} Q${r * 0.72} ${-r * 0.3} ${r * 0.65} ${r * 0.2} Q${r * 0.25} ${r * 0.1} ${r * 0.2} ${-r * 0.2} Z`} fill={C.mint} />
      <path d={`M${-r * 0.35} ${r * 0.35} Q${r * 0.1} ${r * 0.3} ${r * 0.25} ${r * 0.72} Q${-r * 0.2} ${r * 0.85} ${-r * 0.35} ${r * 0.35} Z`} fill={C.leaf} />
    </g>
  );
}

export function Waves({ y = 112, fill = C.blueMid }: { y?: number; fill?: string }) {
  return (
    <path
      d={`M20 ${y} Q50 ${y - 10} 80 ${y} T140 ${y} T200 ${y} T220 ${y} L220 ${y + 28} L20 ${y + 28} Z`}
      fill={fill}
    />
  );
}

export function Bulb({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <circle cx={0} cy={-6} r={16} fill={C.sun} />
      <rect x={-7} y={7} width={14} height={9} rx={3} fill={C.sun} />
      <rect x={-7} y={14} width={14} height={5} rx={2} fill={C.slate} />
      <rect x={-5} y={20} width={10} height={4} rx={2} fill={C.silver} />
    </g>
  );
}

export function Magnifier({ cx, cy, r = 20 }: { cx: number; cy: number; r?: number }) {
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <line x1={r * 0.65} y1={r * 0.65} x2={r * 1.45} y2={r * 1.45} stroke={C.slate} strokeWidth={8} strokeLinecap="round" />
      <circle r={r} fill={C.blueLight} opacity={0.65} stroke={C.slate} strokeWidth={5} />
      <path d={`M${-r * 0.45} ${-r * 0.25} A${r * 0.5} ${r * 0.5} 0 0 1 ${-r * 0.05} ${-r * 0.5}`} stroke={C.white} strokeWidth={3} strokeLinecap="round" fill="none" />
    </g>
  );
}

export function QuestionGlyph({ cx, cy, s = 1, fill = C.white }: { cx: number; cy: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path
        d="M-8 -10 C-8 -19 9 -19 9 -9 C9 -2 0 -1 0 6"
        stroke={fill}
        strokeWidth={6}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx={0} cy={15} r={3.6} fill={fill} />
    </g>
  );
}

export function ExclaimGlyph({ cx, cy, s = 1, fill = C.white }: { cx: number; cy: number; s?: number; fill?: string }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`} fill={fill}>
      <rect x={-3.5} y={-17} width={7} height={22} rx={3.5} />
      <circle cx={0} cy={13} r={4} />
    </g>
  );
}
