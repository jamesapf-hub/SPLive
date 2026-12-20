import type { Y6DiagramSpec } from "../types";

interface DiagramSvgProps {
  spec: Y6DiagramSpec;
  className?: string;
}

export function DiagramSvg({ spec, className = "" }: DiagramSvgProps) {
  if (spec.kind === "table") {
    return (
      <div className={`y6-table-wrap ${className}`}>
        <table className="y6-table">
          <thead>
            <tr>
              {spec.headers.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {spec.rows.map((row, ri) => (
              <tr key={ri}>
                {row.map((cell, ci) => (
                  <td key={ci} className={cell === "?" ? "y6-table-blank" : ""}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className={`y6-diagram-box ${className}`}>
      {spec.kind === "angle_axes" && (
        <svg viewBox="0 0 280 200" className="y6-svg" role="img" aria-label={`Line crossing axes at ${spec.knownAngleDeg} degrees to y-axis`}>
          <line x1={30} y1={100} x2={250} y2={100} stroke="#334155" strokeWidth={2} />
          <line x1={140} y1={185} x2={140} y2={18} stroke="#334155" strokeWidth={2} />
          <polygon points="250,100 242,96 242,104" fill="#334155" />
          <polygon points="140,18 136,26 144,26" fill="#334155" />
          <text x={256} y={104} fontSize={13} fontWeight={700} fill="#0F172A">x</text>
          <text x={148} y={24} fontSize={13} fontWeight={700} fill="#0F172A">y</text>
          <line x1={92} y1={184} x2={188} y2={18} stroke="#2563EB" strokeWidth={2.5} />
          <path d="M 140 62 A 38 38 0 0 1 159 67" fill="none" stroke="#1E293B" strokeWidth={1.8} />
          <text x={147} y={55} fontSize={13} fontWeight={800} fill="#1E293B">{spec.knownAngleDeg}°</text>
          <path d="M 102 100 A 38 38 0 0 0 121 133" fill="none" stroke="#E11D48" strokeWidth={2} />
          <text x={106} y={128} fontSize={15} fontWeight={800} fill="#E11D48">{spec.targetLabel}</text>
          <text x={200} y={150} fontSize={11} fontWeight={700} fill="#64748B">Not to scale</text>
        </svg>
      )}

      {spec.kind === "angle_line" && (
        <svg viewBox="0 0 280 150" className="y6-svg" role="img" aria-label={`Angles on a straight line, ${spec.knownAngleDeg} degrees and ${spec.targetLabel}`}>
          <line x1={25} y1={120} x2={255} y2={120} stroke="#0F172A" strokeWidth={2.5} />
          <line
            x1={140}
            y1={120}
            x2={140 + Math.cos((spec.knownAngleDeg * Math.PI) / 180) * 95}
            y2={120 - Math.sin((spec.knownAngleDeg * Math.PI) / 180) * 95}
            stroke="#2563EB"
            strokeWidth={2.5}
          />
          <text x={172} y={106} fontSize={14} fontWeight={800} fill="#1E293B">{spec.knownAngleDeg}°</text>
          <text x={96} y={106} fontSize={15} fontWeight={800} fill="#E11D48">{spec.targetLabel}</text>
          <text x={204} y={142} fontSize={11} fontWeight={700} fill="#64748B">Not to scale</text>
        </svg>
      )}

      {spec.kind === "angle_triangle" && (
        <svg viewBox="0 0 300 175" className="y6-svg" role="img" aria-label="Right-angled isosceles triangle on a straight line">
          <line x1={22} y1={138} x2={278} y2={138} stroke="#0F172A" strokeWidth={2.2} />
          <polygon points="48,138 128,48 208,138" fill="#EFF6FF" stroke="#1E293B" strokeWidth={2.2} />
          <rect x={128} y={48} width={14} height={14} transform="rotate(45 128 48)" fill="none" stroke="#1E293B" strokeWidth={1.6} />
          <text x={72} y={131} fontSize={15} fontWeight={800} fill="#2563EB">{spec.targetLabel}</text>
          {spec.extLabel && (
            <text x={216} y={131} fontSize={15} fontWeight={800} fill="#E11D48">{spec.extLabel}</text>
          )}
          <text x={224} y={64} fontSize={11} fontWeight={700} fill="#64748B">Not to scale</text>
        </svg>
      )}

      {spec.kind === "rect_area" && (
        <svg viewBox="0 0 280 160" className="y6-svg" role="img" aria-label={`Rectangle ${spec.widthLabel} by ${spec.heightLabel}`}>
          <rect x={54} y={42} width={172} height={84} fill="#EFF6FF" stroke="#2563EB" strokeWidth={2.5} rx={3} />
          <text x={140} y={32} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0F172A">{spec.widthLabel}</text>
          <text x={242} y={89} textAnchor="middle" fontSize={14} fontWeight={800} fill="#E11D48">{spec.heightLabel}</text>
          <text x={140} y={148} textAnchor="middle" fontSize={11} fontWeight={700} fill="#64748B">Not actual size</text>
        </svg>
      )}

      {spec.kind === "cutout_rect_tri" && (
        <svg viewBox="0 0 300 185" className="y6-svg" role="img" aria-label={`Shaded rectangle ${spec.rectW} by ${spec.rectH} with white triangle ${spec.triBase} by ${spec.triH} cut out`}>
          <rect x={60} y={30} width={196} height={130} fill="#CBD5E1" stroke="#0F172A" strokeWidth={2.2} />
          <polygon points="104,58 178,58 104,106" fill="#FFFFFF" stroke="#0F172A" strokeWidth={2} />
          <text x={158} y={20} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0F172A">{spec.rectW} {spec.unit}</text>
          <text x={34} y={100} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0F172A">{spec.rectH} {spec.unit}</text>
          <text x={141} y={52} textAnchor="middle" fontSize={12} fontWeight={800} fill="#1E293B">{spec.triBase} {spec.unit}</text>
          <text x={84} y={86} textAnchor="middle" fontSize={12} fontWeight={800} fill="#1E293B">{spec.triH} {spec.unit}</text>
          <text x={158} y={178} textAnchor="middle" fontSize={11} fontWeight={700} fill="#64748B">Not actual size</text>
        </svg>
      )}

      {spec.kind === "cuboid_volume" && (
        <svg viewBox="0 0 280 175" className="y6-svg" role="img" aria-label={`Cuboid ${spec.l} by ${spec.w} by ${spec.h} ${spec.unit}`}>
          <polygon points="56,64 186,64 186,138 56,138" fill="#DBEAFE" stroke="#1E3A8A" strokeWidth={2} />
          <polygon points="56,64 98,32 228,32 186,64" fill="#EFF6FF" stroke="#1E3A8A" strokeWidth={2} />
          <polygon points="186,64 228,32 228,106 186,138" fill="#BFDBFE" stroke="#1E3A8A" strokeWidth={2} />
          <text x={121} y={156} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0F172A">{spec.l} {spec.unit}</text>
          <text x={218} y={132} fontSize={13} fontWeight={800} fill="#0F172A">{spec.w} {spec.unit}</text>
          <text x={252} y={76} textAnchor="middle" fontSize={13} fontWeight={800} fill="#0F172A">{spec.h} {spec.unit}</text>
        </svg>
      )}

      {spec.kind === "coords_grid" && (() => {
        const size = spec.max;
        const pad = 28;
        const inner = 160;
        const step = inner / size;
        const toX = (x: number) => pad + x * step;
        const toY = (y: number) => pad + inner - y * step;
        return (
          <svg viewBox="0 0 218 212" className="y6-svg" role="img" aria-label="Coordinate grid">
            {Array.from({ length: size + 1 }, (_, i) => (
              <g key={i}>
                <line x1={toX(i)} y1={pad} x2={toX(i)} y2={pad + inner} stroke="#E2E8F0" strokeWidth={1} />
                <line x1={pad} y1={toY(i)} x2={pad + inner} y2={toY(i)} stroke="#E2E8F0" strokeWidth={1} />
                {i % 2 === 0 && (
                  <>
                    <text x={toX(i)} y={pad + inner + 14} textAnchor="middle" fontSize={10} fontWeight={700} fill="#475569">{i}</text>
                    <text x={pad - 8} y={toY(i) + 3} textAnchor="end" fontSize={10} fontWeight={700} fill="#475569">{i}</text>
                  </>
                )}
              </g>
            ))}
            <line x1={pad} y1={pad + inner} x2={pad + inner + 8} y2={pad + inner} stroke="#0F172A" strokeWidth={2} />
            <line x1={pad} y1={pad + inner} x2={pad} y2={pad - 8} stroke="#0F172A" strokeWidth={2} />
            {spec.connect && spec.points.length >= 2 && (
              <line
                x1={toX(spec.points[0].x)}
                y1={toY(spec.points[0].y)}
                x2={toX(spec.points[1].x)}
                y2={toY(spec.points[1].y)}
                stroke="#0F172A"
                strokeWidth={2}
              />
            )}
            {spec.points.map((pt) => (
              <g key={pt.label}>
                <circle cx={toX(pt.x)} cy={toY(pt.y)} r={4.5} fill="#4F46E5" />
                <text x={toX(pt.x) - 10} y={toY(pt.y) - 6} fontSize={12} fontWeight={900} fill="#0F172A">{pt.label}</text>
              </g>
            ))}
          </svg>
        );
      })()}

      {spec.kind === "bar_chart" && (() => {
        const padL = 36;
        const padT = 26;
        const w = 232;
        const h = 132;
        const barW = Math.min(46, (w / spec.bars.length) * 0.56);
        const stepX = w / spec.bars.length;
        const ticks = [0, Math.round(spec.yMax / 4), Math.round(spec.yMax / 2), Math.round((spec.yMax * 3) / 4), spec.yMax];
        return (
          <svg viewBox="0 0 288 196" className="y6-svg" role="img" aria-label={spec.title}>
            <text x={144} y={16} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
            {ticks.map((t) => {
              const y = padT + h - (t / spec.yMax) * h;
              return (
                <g key={t}>
                  <line x1={padL} y1={y} x2={padL + w} y2={y} stroke="#E2E8F0" strokeWidth={1} />
                  <text x={padL - 6} y={y + 3} textAnchor="end" fontSize={10} fontWeight={700} fill="#475569">{t}</text>
                </g>
              );
            })}
            <line x1={padL} y1={padT} x2={padL} y2={padT + h} stroke="#0F172A" strokeWidth={2} />
            <line x1={padL} y1={padT + h} x2={padL + w} y2={padT + h} stroke="#0F172A" strokeWidth={2} />
            {spec.bars.map((b, i) => {
              const cx = padL + stepX * i + stepX / 2;
              if (b.value === null) {
                return (
                  <g key={b.label}>
                    <text x={cx} y={padT + h - 18} textAnchor="middle" fontSize={18} fontWeight={900} fill="#E11D48">?</text>
                    <text x={cx} y={padT + h + 16} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0F172A">{b.label}</text>
                  </g>
                );
              }
              const bh = (b.value / spec.yMax) * h;
              return (
                <g key={b.label}>
                  <rect x={cx - barW / 2} y={padT + h - bh} width={barW} height={bh} fill="#93C5FD" stroke="#1D4ED8" strokeWidth={1.6} />
                  <text x={cx} y={padT + h - bh - 4} textAnchor="middle" fontSize={10} fontWeight={800} fill="#1E3A8A">{b.value}</text>
                  <text x={cx} y={padT + h + 16} textAnchor="middle" fontSize={11} fontWeight={800} fill="#0F172A">{b.label}</text>
                </g>
              );
            })}
          </svg>
        );
      })()}

      {spec.kind === "line_graph" && (() => {
        const padL = 34;
        const padT = 26;
        const w = 248;
        const h = 132;
        const toX = (i: number) => padL + (i / Math.max(1, spec.points.length - 1)) * w;
        const toY = (v: number) => padT + h - (v / spec.yMax) * h;
        const poly = spec.points.map((p, i) => `${toX(i)},${toY(p.value)}`).join(" ");
        return (
          <svg viewBox="0 0 300 192" className="y6-svg" role="img" aria-label={spec.title}>
            <text x={150} y={16} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
            {[0, 4, 8, 12, 16, 20].filter((v) => v <= spec.yMax).map((v) => (
              <g key={v}>
                <line x1={padL} y1={toY(v)} x2={padL + w} y2={toY(v)} stroke="#E2E8F0" strokeWidth={1} />
                <text x={padL - 5} y={toY(v) + 3} textAnchor="end" fontSize={9.5} fontWeight={700} fill="#475569">{v}</text>
              </g>
            ))}
            <line x1={padL} y1={padT} x2={padL} y2={padT + h} stroke="#0F172A" strokeWidth={2} />
            <line x1={padL} y1={padT + h} x2={padL + w} y2={padT + h} stroke="#0F172A" strokeWidth={2} />
            <polyline points={poly} fill="none" stroke="#2563EB" strokeWidth={2.5} />
            {spec.points.map((p, i) => (
              <g key={p.label}>
                <circle cx={toX(i)} cy={toY(p.value)} r={3.2} fill="#1D4ED8" />
                <text x={toX(i)} y={padT + h + 14} textAnchor="middle" fontSize={9} fontWeight={700} fill="#0F172A">{p.label}</text>
              </g>
            ))}
          </svg>
        );
      })()}

      {spec.kind === "pie_chart" && (() => {
        const cx = 92;
        const cy = 96;
        const r = 70;
        let angle = -Math.PI / 2;
        return (
          <svg viewBox="0 0 310 190" className="y6-svg" role="img" aria-label={spec.title}>
            <text x={cx} y={16} textAnchor="middle" fontSize={12} fontWeight={800} fill="#0F172A">{spec.title}</text>
            {spec.slices.map((s) => {
              const span = (s.pct / 100) * Math.PI * 2;
              const x1 = cx + r * Math.cos(angle);
              const y1 = cy + r * Math.sin(angle);
              angle += span;
              const x2 = cx + r * Math.cos(angle);
              const y2 = cy + r * Math.sin(angle);
              const large = span > Math.PI ? 1 : 0;
              return (
                <path
                  key={s.label}
                  d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`}
                  fill={s.color}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                />
              );
            })}
            {spec.slices.map((s, i) => (
              <g key={`leg-${s.label}`} transform={`translate(180, ${38 + i * 26})`}>
                <rect x={0} y={-9} width={14} height={14} rx={3} fill={s.color} />
                <text x={20} y={3} fontSize={12} fontWeight={700} fill="#0F172A">{s.label}</text>
              </g>
            ))}
          </svg>
        );
      })()}

      {spec.kind === "number_line" && (
        <svg viewBox="0 0 300 84" className="y6-svg" role="img" aria-label={`Number line showing ${spec.leftLabel}, ${spec.midLabel}, ${spec.rightLabel}`}>
          <line x1={26} y1={42} x2={274} y2={42} stroke="#0F172A" strokeWidth={2.5} />
          {[50, 150, 250].map((x, idx) => (
            <g key={x}>
              <line x1={x} y1={32} x2={x} y2={52} stroke="#0F172A" strokeWidth={2.5} />
              <text
                x={x}
                y={72}
                textAnchor="middle"
                fontSize={14}
                fontWeight={800}
                fill={(idx === 0 && spec.leftLabel === "?") || (idx === 1 && spec.midLabel === "?") || (idx === 2 && spec.rightLabel === "?") ? "#E11D48" : "#0F172A"}
              >
                {idx === 0 ? spec.leftLabel : idx === 1 ? spec.midLabel : spec.rightLabel}
              </text>
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
