import type { ExploreVisualSpec } from "./types";

const ERAS = ["Stone Age", "Romans", "Anglo-Saxons", "Vikings", "Tudors", "Victorians", "WWII"];

export function ExploreVisualSvg({ spec }: { spec: ExploreVisualSpec }) {
  if (spec.circuit) {
    const c = spec.circuit;
    return (
      <svg viewBox="0 0 220 110" className="qm-visual-svg" role="img" aria-label="Electrical circuit symbol">
        <line x1={20} y1={55} x2={75} y2={55} stroke="#0F172A" strokeWidth={3.5} />
        <line x1={145} y1={55} x2={200} y2={55} stroke="#0F172A" strokeWidth={3.5} />
        {c === "bulb" && (
          <g>
            <circle cx={110} cy={55} r={34} fill="#FEF9C3" stroke="#0F172A" strokeWidth={3.5} />
            <line x1={86} y1={31} x2={134} y2={79} stroke="#0F172A" strokeWidth={3.5} />
            <line x1={134} y1={31} x2={86} y2={79} stroke="#0F172A" strokeWidth={3.5} />
          </g>
        )}
        {c === "cell" && (
          <g>
            <line x1={75} y1={55} x2={100} y2={55} stroke="#0F172A" strokeWidth={3.5} />
            <line x1={100} y1={24} x2={100} y2={86} stroke="#0F172A" strokeWidth={4} />
            <line x1={118} y1={40} x2={118} y2={70} stroke="#0F172A" strokeWidth={7} />
            <line x1={118} y1={55} x2={145} y2={55} stroke="#0F172A" strokeWidth={3.5} />
          </g>
        )}
        {c === "switch_open" && (
          <g>
            <circle cx={75} cy={55} r={5} fill="#0F172A" />
            <circle cx={145} cy={55} r={5} fill="#0F172A" />
            <line x1={78} y1={53} x2={136} y2={24} stroke="#E11D48" strokeWidth={3.8} />
          </g>
        )}
        {c === "switch_closed" && (
          <g>
            <circle cx={75} cy={55} r={5} fill="#0F172A" />
            <circle cx={145} cy={55} r={5} fill="#0F172A" />
            <line x1={75} y1={55} x2={145} y2={55} stroke="#16A34A" strokeWidth={4} />
          </g>
        )}
        {c === "motor" && (
          <g>
            <circle cx={110} cy={55} r={34} fill="#E0F2FE" stroke="#0F172A" strokeWidth={3.5} />
            <text x={110} y={55} textAnchor="middle" dominantBaseline="central" fontSize={32} fontWeight={800} fill="#0F172A">M</text>
          </g>
        )}
        {c === "buzzer" && (
          <g>
            <path d="M84,42 A26,26 0 0,0 136,42 Z" fill="#FDE68A" stroke="#0F172A" strokeWidth={3.5} />
            <line x1={84} y1={42} x2={136} y2={42} stroke="#0F172A" strokeWidth={3.5} />
          </g>
        )}
      </svg>
    );
  }

  if (spec.particles) {
    const p = spec.particles;
    const dots: Array<[number, number]> =
      p === "solid"
        ? [
            [70, 38], [94, 38], [118, 38], [142, 38],
            [70, 62], [94, 62], [118, 62], [142, 62],
            [70, 86], [94, 86], [118, 86], [142, 86],
          ]
        : p === "liquid"
          ? [
              [66, 62], [92, 66], [116, 60], [140, 66],
              [74, 84], [100, 86], [126, 82], [148, 86],
              [84, 46], [124, 48],
            ]
          : [
              [62, 26], [136, 22], [102, 46], [156, 56], [68, 72], [128, 86],
            ];
    return (
      <svg viewBox="0 0 212 110" className="qm-visual-svg" role="img" aria-label="Particle diagram for a state of matter">
        <rect x={44} y={10} width={124} height={92} rx={10} fill="#F0F9FF" stroke="#0284C7" strokeWidth={3} />
        {dots.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={9} fill="#0284C7" />
        ))}
      </svg>
    );
  }

  if (spec.magnets) {
    const repel = spec.magnets === "repel";
    return (
      <svg viewBox="0 0 280 96" className="qm-visual-svg" role="img" aria-label="Two bar magnets facing each other">
        <rect x={20} y={28} width={52} height={40} fill="#3B82F6" stroke="#0F172A" strokeWidth={2.5} />
        <rect x={72} y={28} width={52} height={40} fill="#EF4444" stroke="#0F172A" strokeWidth={2.5} />
        <text x={46} y={48} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={800} fill="#fff">S</text>
        <text x={98} y={48} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={800} fill="#fff">N</text>

        <rect x={156} y={28} width={52} height={40} fill={repel ? "#EF4444" : "#3B82F6"} stroke="#0F172A" strokeWidth={2.5} />
        <rect x={208} y={28} width={52} height={40} fill={repel ? "#3B82F6" : "#EF4444"} stroke="#0F172A" strokeWidth={2.5} />
        <text x={182} y={48} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={800} fill="#fff">{repel ? "N" : "S"}</text>
        <text x={234} y={48} textAnchor="middle" dominantBaseline="central" fontSize={18} fontWeight={800} fill="#fff">{repel ? "S" : "N"}</text>
      </svg>
    );
  }

  if (spec.compass) {
    const angles: Record<string, number> = {
      N: -90, NE: -45, E: 0, SE: 45, S: 90, SW: 135, W: 180, NW: -135,
    };
    const rad = ((angles[spec.compass] ?? -90) * Math.PI) / 180;
    const tx = 90 + 48 * Math.cos(rad);
    const ty = 90 + 48 * Math.sin(rad);
    return (
      <svg viewBox="0 0 180 180" className="qm-visual-svg" role="img" aria-label="8-point compass rose">
        <circle cx={90} cy={90} r={62} fill="#F8FAFC" stroke="#334155" strokeWidth={3} />
        <text x={90} y={18} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0F172A">N</text>
        <text x={164} y={94} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0F172A">E</text>
        <text x={90} y={171} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0F172A">S</text>
        <text x={16} y={94} textAnchor="middle" fontSize={14} fontWeight={800} fill="#0F172A">W</text>
        <line x1={90} y1={90} x2={tx} y2={ty} stroke="#E11D48" strokeWidth={5} strokeLinecap="round" />
        <circle cx={tx} cy={ty} r={6} fill="#E11D48" />
        <circle cx={90} cy={90} r={5} fill="#0F172A" />
      </svg>
    );
  }

  if (spec.osSymbol) {
    const s = spec.osSymbol;
    return (
      <svg viewBox="0 0 140 110" className="qm-visual-svg" role="img" aria-label="Ordnance Survey map symbol">
        <rect x={16} y={10} width={108} height={90} rx={12} fill="#ECFDF5" stroke="#10B981" strokeWidth={2.5} />
        {s === "church_tower" && (
          <g fill="#0F172A">
            <rect x={54} y={38} width={32} height={32} />
            <line x1={70} y1={20} x2={70} y2={42} stroke="#0F172A" strokeWidth={4} />
            <line x1={58} y1={30} x2={82} y2={30} stroke="#0F172A" strokeWidth={4} />
          </g>
        )}
        {s === "campsite" && (
          <polygon points="70,24 40,80 100,80" fill="#0284C7" stroke="#0F172A" strokeWidth={2.5} />
        )}
        {s === "footpath" && (
          <line x1={28} y1={56} x2={112} y2={56} stroke="#16A34A" strokeWidth={5} strokeDasharray="10 7" />
        )}
        {s === "picnic" && (
          <g stroke="#0284C7" strokeWidth={4.5} strokeLinecap="round">
            <line x1={42} y1={44} x2={98} y2={44} />
            <line x1={38} y1={60} x2={102} y2={60} />
            <line x1={52} y1={44} x2={46} y2={76} />
            <line x1={88} y1={44} x2={94} y2={76} />
          </g>
        )}
        {s === "station" && (
          <circle cx={70} cy={55} r={18} fill="#EF4444" stroke="#7F1D1D" strokeWidth={3} />
        )}
        {s === "forest" && (
          <g fill="#15803D">
            <polygon points="52,32 34,70 70,70" />
            <polygon points="86,28 66,72 106,72" />
            <rect x={49} y={70} width={6} height={14} fill="#78350F" />
            <rect x={83} y={72} width={6} height={12} fill="#78350F" />
          </g>
        )}
      </svg>
    );
  }

  if (spec.timelineEra) {
    return (
      <div className="explore-timeline" role="img" aria-label="British history timeline">
        {ERAS.map((era) => {
          const isTarget = era === spec.timelineEra;
          return (
            <span
              key={era}
              className={`explore-era-pill${isTarget ? " explore-era-pill--active" : ""}`}
            >
              {isTarget ? "?" : era}
            </span>
          );
        })}
      </div>
    );
  }

  return null;
}
