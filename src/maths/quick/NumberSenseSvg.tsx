import { useId } from "react";

export interface SubitiseSpec {
  count: number;
  layout?: "dice" | "pair" | "scatter";
}

export interface TenFrameSpec {
  filled: number;
  secondColor?: number;
  frames?: 1 | 2;
}

export interface PartWholeSpec {
  whole: number | "?";
  left: number | "?";
  right: number | "?";
}

export interface NumberLineSpec {
  min: number;
  max: number;
  step: number;
  marker: number;
  hideMarkerLabel?: boolean;
}

export interface BarModelSpec {
  whole: number | "?";
  parts: Array<number | "?">;
}

export interface NumberSenseVisualSpec {
  subitise?: SubitiseSpec;
  tenFrame?: TenFrameSpec;
  partWhole?: PartWholeSpec;
  numberLine?: NumberLineSpec;
  barModel?: BarModelSpec;
}

export function hasNumberSenseVisual(spec: NumberSenseVisualSpec): boolean {
  return Boolean(
    spec.subitise ||
      spec.tenFrame ||
      spec.partWhole ||
      spec.numberLine ||
      spec.barModel
  );
}

const DICE_DOTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function renderDiceDots(n: number, ox: number, oy: number, color: string) {
  const pts = DICE_DOTS[n] ?? DICE_DOTS[1];
  return (
    <g>
      <rect
        x={ox}
        y={oy}
        width={100}
        height={100}
        rx={16}
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth={3}
      />
      {pts.map(([x, y], idx) => (
        <circle key={idx} cx={ox + x} cy={oy + y} r={10} fill={color} />
      ))}
    </g>
  );
}

export function SubitiseSvg({
  count,
  layout = "dice",
  compact = false,
}: SubitiseSpec & { compact?: boolean }) {
  const safe = Math.max(1, Math.min(10, Math.round(count)));

  if (layout === "pair" || safe > 6) {
    const cols = Math.ceil(safe / 2);
    const cell = 38;
    const width = Math.max(180, cols * cell + 44);
    const startX = (width - cols * cell) / 2 + cell / 2;
    const dots: Array<[number, number]> = [];
    for (let i = 0; i < safe; i += 1) {
      const col = Math.floor(i / 2);
      const row = i % 2;
      dots.push([startX + col * cell, 46 + row * 40]);
    }
    return (
      <svg
        viewBox={`0 0 ${width} 132`}
        className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
        role="img"
        aria-label={`Dot pattern showing ${safe} dots`}
      >
        <rect
          x={8}
          y={12}
          width={width - 16}
          height={108}
          rx={16}
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth={2.5}
        />
        {dots.map(([x, y], idx) => (
          <circle key={idx} cx={x} cy={y} r={12} fill="#0891B2" stroke="#164E63" strokeWidth={1.8} />
        ))}
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 180 124"
      className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`Dot pattern showing ${safe} dots`}
    >
      {renderDiceDots(safe, 40, 12, "#0891B2")}
    </svg>
  );
}

export function TenFrameSvg({
  filled,
  secondColor = 0,
  frames = 1,
  compact = false,
}: TenFrameSpec & { compact?: boolean }) {
  const numFrames = frames === 2 || filled + secondColor > 10 ? 2 : 1;
  const totalSlots = numFrames * 10;
  const first = Math.max(0, Math.min(totalSlots, filled));
  const second = Math.max(0, Math.min(totalSlots - first, secondColor));
  const cell = 42;
  const frameW = cell * 5;
  const frameH = cell * 2;
  const height = numFrames === 2 ? frameH * 2 + 44 : frameH + 28;
  const width = frameW + 28;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`Ten-frame showing ${first}${second > 0 ? ` and ${second}` : ""} counters`}
    >
      {Array.from({ length: numFrames }, (_, fi) => {
        const ox = 14;
        const oy = 14 + fi * (frameH + 16);
        return (
          <g key={fi}>
            <rect
              x={ox}
              y={oy}
              width={frameW}
              height={frameH}
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth={3}
              rx={6}
            />
            {[1, 2, 3, 4].map((c) => (
              <line
                key={`v${c}`}
                x1={ox + c * cell}
                y1={oy}
                x2={ox + c * cell}
                y2={oy + frameH}
                stroke="#64748B"
                strokeWidth={1.8}
              />
            ))}
            <line
              x1={ox}
              y1={oy + cell}
              x2={ox + frameW}
              y2={oy + cell}
              stroke="#64748B"
              strokeWidth={1.8}
            />
            {Array.from({ length: 10 }, (_, idx) => {
              const abs = fi * 10 + idx;
              if (abs >= first + second) return null;
              const col = idx % 5;
              const row = Math.floor(idx / 5);
              const isSecond = abs >= first;
              return (
                <circle
                  key={abs}
                  cx={ox + col * cell + cell / 2}
                  cy={oy + row * cell + cell / 2}
                  r={13}
                  fill={isSecond ? "#F59E0B" : "#0EA5E9"}
                  stroke={isSecond ? "#92400E" : "#0369A1"}
                  strokeWidth={2}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

export function PartWholeSvg({
  whole,
  left,
  right,
  compact = false,
}: PartWholeSpec & { compact?: boolean }) {
  const nodeColor = (val: number | "?") => (val === "?" ? "#FEF3C7" : "#EFF6FF");
  const nodeStroke = (val: number | "?") => (val === "?" ? "#D97706" : "#2563EB");
  const textColor = (val: number | "?") => (val === "?" ? "#92400E" : "#0F172A");

  return (
    <svg
      viewBox="0 0 240 164"
      className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`Part-whole model with whole ${whole}, parts ${left} and ${right}`}
    >
      <line x1={120} y1={42} x2={64} y2={120} stroke="#475569" strokeWidth={3.5} strokeLinecap="round" />
      <line x1={120} y1={42} x2={176} y2={120} stroke="#475569" strokeWidth={3.5} strokeLinecap="round" />

      <circle cx={120} cy={42} r={28} fill={nodeColor(whole)} stroke={nodeStroke(whole)} strokeWidth={3.5} />
      <text x={120} y={42} textAnchor="middle" dominantBaseline="central" fontSize={22} fontWeight={800} fill={textColor(whole)}>
        {String(whole)}
      </text>

      <circle cx={64} cy={120} r={26} fill={nodeColor(left)} stroke={nodeStroke(left)} strokeWidth={3.2} />
      <text x={64} y={120} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={800} fill={textColor(left)}>
        {String(left)}
      </text>

      <circle cx={176} cy={120} r={26} fill={nodeColor(right)} stroke={nodeStroke(right)} strokeWidth={3.2} />
      <text x={176} y={120} textAnchor="middle" dominantBaseline="central" fontSize={20} fontWeight={800} fill={textColor(right)}>
        {String(right)}
      </text>

      <text x={160} y={24} fontSize={10} fontWeight={700} fill="#64748B">WHOLE</text>
      <text x={18} y={152} fontSize={10} fontWeight={700} fill="#64748B">PART</text>
      <text x={194} y={152} fontSize={10} fontWeight={700} fill="#64748B">PART</text>
    </svg>
  );
}

export function NumberLineSvg({
  min,
  max,
  step,
  marker,
  hideMarkerLabel = true,
  compact = false,
}: NumberLineSpec & { compact?: boolean }) {
  const x0 = 26;
  const x1 = 294;
  const span = Math.max(1, max - min);
  const ratio = (v: number) => (v - min) / span;
  const toX = (v: number) => x0 + ratio(v) * (x1 - x0);

  const ticks: number[] = [];
  for (let v = min; v <= max; v += step) ticks.push(v);
  const labelEvery = ticks.length > 12 ? 2 : 1;
  const mx = toX(marker);

  return (
    <svg
      viewBox="0 0 320 100"
      className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`Number line from ${min} to ${max}`}
    >
      <line x1={x0} y1={58} x2={x1} y2={58} stroke="#1E293B" strokeWidth={3.2} strokeLinecap="round" />
      <polygon points={`${x0 - 8},58 ${x0 + 2},52 ${x0 + 2},64`} fill="#1E293B" />
      <polygon points={`${x1 + 8},58 ${x1 - 2},52 ${x1 - 2},64`} fill="#1E293B" />

      {ticks.map((v, idx) => {
        const x = toX(v);
        const isMajor = idx % labelEvery === 0 || v === min || v === max;
        const hideThis = hideMarkerLabel && v === marker;
        return (
          <g key={v}>
            <line
              x1={x}
              y1={isMajor ? 48 : 52}
              x2={x}
              y2={isMajor ? 68 : 64}
              stroke="#334155"
              strokeWidth={isMajor ? 2.4 : 1.5}
            />
            {isMajor && !hideThis && (
              <text x={x} y={84} textAnchor="middle" fontSize={12} fontWeight={700} fill="#334155">
                {v}
              </text>
            )}
          </g>
        );
      })}

      <polygon points={`${mx},43 ${mx - 7},29 ${mx + 7},29`} fill="#E11D48" />
      <circle cx={mx} cy={58} r={5} fill="#E11D48" />
      {hideMarkerLabel && (
        <text x={mx} y={20} textAnchor="middle" fontSize={15} fontWeight={800} fill="#E11D48">
          ?
        </text>
      )}
    </svg>
  );
}

export function BarModelSvg({
  whole,
  parts,
  compact = false,
}: BarModelSpec & { compact?: boolean }) {
  const clipId = `bar-clip-${useId().replace(/:/g, "")}`;
  const x0 = 20;
  const y0 = 18;
  const totalW = 280;
  const halfH = 42;
  const totalH = halfH * 2;
  const numericSum = parts.reduce<number>((acc, p) => acc + (typeof p === "number" ? p : 0), 0);
  const wholeNum = typeof whole === "number" ? whole : numericSum;
  const unknownCount = parts.filter((p) => p === "?").length;
  const inferredUnknown =
    unknownCount > 0 ? Math.max(1, (wholeNum - numericSum) / unknownCount) : 1;

  const weights = parts.map((p) => (typeof p === "number" ? Math.max(1, p) : inferredUnknown));
  const weightTotal = weights.reduce((a, b) => a + b, 0);

  let cursor = x0;
  const partBoxes = parts.map((p, idx) => {
    const w = (weights[idx] / weightTotal) * totalW;
    const px = cursor;
    cursor += w;
    return { p, idx, px, w };
  });

  const palette = ["#DCFCE7", "#EDE9FE", "#FFE4E6", "#E0F2FE"];

  return (
    <svg
      viewBox="0 0 320 120"
      className={`qm-visual-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`Bar model with total ${whole}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={x0} y={y0} width={totalW} height={totalH} rx={8} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect
          x={x0}
          y={y0}
          width={totalW}
          height={halfH}
          fill={whole === "?" ? "#FEF3C7" : "#DBEAFE"}
        />
        {partBoxes.map(({ p, idx, px, w }) => (
          <rect
            key={idx}
            x={px}
            y={y0 + halfH}
            width={w}
            height={halfH}
            fill={p === "?" ? "#FEF3C7" : palette[idx % palette.length]}
          />
        ))}
      </g>

      <line
        x1={x0}
        y1={y0 + halfH}
        x2={x0 + totalW}
        y2={y0 + halfH}
        stroke="#334155"
        strokeWidth={2.2}
      />
      {partBoxes.slice(1).map(({ idx, px }) => (
        <line
          key={`div-${idx}`}
          x1={px}
          y1={y0 + halfH}
          x2={px}
          y2={y0 + totalH}
          stroke="#334155"
          strokeWidth={2.2}
        />
      ))}

      <rect
        x={x0}
        y={y0}
        width={totalW}
        height={totalH}
        rx={8}
        fill="none"
        stroke="#334155"
        strokeWidth={2.5}
      />

      <text
        x={x0 + totalW / 2}
        y={y0 + halfH / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={19}
        fontWeight={800}
        fill={whole === "?" ? "#92400E" : "#1E3A8A"}
      >
        {String(whole)}
      </text>

      {partBoxes.map(({ p, idx, px, w }) => (
        <text
          key={`txt-${idx}`}
          x={px + w / 2}
          y={y0 + halfH + halfH / 2}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={18}
          fontWeight={800}
          fill={p === "?" ? "#92400E" : "#0F172A"}
        >
          {String(p)}
        </text>
      ))}
    </svg>
  );
}

export function NumberSenseVisual({
  spec,
  compact = false,
}: {
  spec: NumberSenseVisualSpec;
  compact?: boolean;
}) {
  if (spec.subitise) return <SubitiseSvg {...spec.subitise} compact={compact} />;
  if (spec.tenFrame) return <TenFrameSvg {...spec.tenFrame} compact={compact} />;
  if (spec.partWhole) return <PartWholeSvg {...spec.partWhole} compact={compact} />;
  if (spec.numberLine) return <NumberLineSvg {...spec.numberLine} compact={compact} />;
  if (spec.barModel) return <BarModelSvg {...spec.barModel} compact={compact} />;
  return null;
}
