const PALETTES = [
  { body: "#22C55E", belly: "#BBF7D0", horn: "#F59E0B" },
  { body: "#A855F7", belly: "#E9D5FF", horn: "#FACC15" },
  { body: "#F97316", belly: "#FED7AA", horn: "#38BDF8" },
  { body: "#06B6D4", belly: "#CFFAFE", horn: "#F43F5E" },
  { body: "#EC4899", belly: "#FBCFE8", horn: "#A3E635" },
  { body: "#3B82F6", belly: "#BFDBFE", horn: "#FBBF24" },
];

export function AlienSvg({ variant = 0 }: { variant?: number }) {
  const pal = PALETTES[variant % PALETTES.length];
  const eyes = variant % 3 === 0 ? 1 : variant % 3 === 1 ? 2 : 3;

  return (
    <svg viewBox="0 0 120 120" className="phonics-alien-svg" aria-hidden="true">
      {/* Antennae / horns */}
      <line x1={44} y1={30} x2={34} y2={12} stroke={pal.horn} strokeWidth={5} strokeLinecap="round" />
      <circle cx={34} cy={12} r={6} fill={pal.horn} />
      <line x1={76} y1={30} x2={86} y2={12} stroke={pal.horn} strokeWidth={5} strokeLinecap="round" />
      <circle cx={86} cy={12} r={6} fill={pal.horn} />

      {/* Feet */}
      <ellipse cx={42} cy={104} rx={12} ry={8} fill={pal.horn} />
      <ellipse cx={78} cy={104} rx={12} ry={8} fill={pal.horn} />

      {/* Body */}
      <rect x={22} y={24} width={76} height={78} rx={36} fill={pal.body} />
      <ellipse cx={60} cy={78} rx={22} ry={16} fill={pal.belly} opacity={0.85} />

      {/* Eyes */}
      {eyes === 1 && (
        <>
          <circle cx={60} cy={50} r={14} fill="#FFFFFF" />
          <circle cx={60} cy={50} r={7} fill="#0F172A" />
          <circle cx={63} cy={47} r={2.4} fill="#FFFFFF" />
        </>
      )}
      {eyes === 2 && (
        <>
          <circle cx={46} cy={50} r={11} fill="#FFFFFF" />
          <circle cx={46} cy={50} r={5.5} fill="#0F172A" />
          <circle cx={48.5} cy={47.5} r={2} fill="#FFFFFF" />
          <circle cx={74} cy={50} r={11} fill="#FFFFFF" />
          <circle cx={74} cy={50} r={5.5} fill="#0F172A" />
          <circle cx={76.5} cy={47.5} r={2} fill="#FFFFFF" />
        </>
      )}
      {eyes === 3 && (
        <>
          <circle cx={40} cy={50} r={8.5} fill="#FFFFFF" />
          <circle cx={40} cy={50} r={4.2} fill="#0F172A" />
          <circle cx={60} cy={44} r={9.5} fill="#FFFFFF" />
          <circle cx={60} cy={44} r={4.8} fill="#0F172A" />
          <circle cx={80} cy={50} r={8.5} fill="#FFFFFF" />
          <circle cx={80} cy={50} r={4.2} fill="#0F172A" />
        </>
      )}

      {/* Friendly smile */}
      <path d="M44 70 Q60 82 76 70" fill="none" stroke="#0F172A" strokeWidth={4} strokeLinecap="round" />
    </svg>
  );
}
