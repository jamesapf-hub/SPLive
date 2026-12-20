import type { ReactElement } from "react";
import { C } from "./palette";
import {
  ArrowR,
  Bubble,
  Check,
  Clock,
  Envelope,
  Globe,
  Ground,
  Heart,
  Magnifier,
  Person,
  Sparkle,
  Star,
  Waves,
} from "./primitives";

export const YEAR_6_ART: Record<string, () => ReactElement> = {
  accommodate: () => (
    <>
      <Ground y={132} fill={C.blueLight} />
      <polygon points="44,74 120,28 196,74" fill={C.navy} />
      <rect x={58} y={72} width={124} height={60} rx={6} fill={C.white} />
      {[72, 102, 132, 160].map((x) => (
        <rect key={x} x={x} y={88} width={18} height={22} rx={4} fill={C.sun} />
      ))}
    </>
  ),
  aggressive: () => (
    <>
      <circle cx={120} cy={80} r={48} fill={C.coral} />
      <line x1={88} y1={62} x2={114} y2={74} stroke={C.white} strokeWidth={8} strokeLinecap="round" />
      <line x1={152} y1={62} x2={126} y2={74} stroke={C.white} strokeWidth={8} strokeLinecap="round" />
      <circle cx={102} cy={84} r={6} fill={C.ink} />
      <circle cx={138} cy={84} r={6} fill={C.ink} />
      <path d="M98 106 L112 96 L128 106 L142 96" stroke={C.white} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  amateur: () => (
    <>
      <Ground y={132} fill={C.amberLight} />
      <ellipse cx={120} cy={112} rx={48} ry={14} fill={C.slate} />
      <path d="M84 110 C82 70 96 58 108 62 C116 66 130 50 144 64 C156 76 154 96 156 110 Z" fill={C.blue} />
      <ellipse cx={120} cy={62} rx={26} ry={8} fill={C.blueMid} />
      <Sparkle cx={66} cy={52} r={8} fill={C.coral} />
    </>
  ),
  apparent: () => (
    <>
      <polygon points="48,132 104,32 136,32 192,132" fill={C.mintLight} />
      <circle cx={96} cy={88} r={22} fill={C.white} stroke={C.ink} strokeWidth={6} />
      <circle cx={144} cy={88} r={22} fill={C.white} stroke={C.ink} strokeWidth={6} />
      <line x1={118} y1={88} x2={122} y2={88} stroke={C.ink} strokeWidth={6} />
    </>
  ),
  appreciate: () => (
    <>
      <Heart cx={120} cy={68} s={1.65} fill={C.coral} />
      <path d="M58 102 c18 28 106 28 124 0 l-20-10 c-16 18-68 18-84 0z" fill={C.skin} />
      <Sparkle cx={68} cy={46} r={7} fill={C.sun} />
      <Sparkle cx={174} cy={48} r={7} fill={C.amber} />
    </>
  ),
  awkward: () => (
    <>
      <Ground y={132} fill="#FCD9BD" />
      <rect x={86} y={102} width={68} height={30} rx={6} fill={C.blue} />
      <rect x={92} y={70} width={58} height={30} rx={6} fill={C.amber} transform="rotate(-14 121 85)" />
      <rect x={84} y={36} width={48} height={30} rx={6} fill={C.coral} transform="rotate(18 108 51)" />
    </>
  ),
  category: () => (
    <>
      <rect x={44} y={40} width={42} height={24} rx={8} fill={C.blue} />
      <rect x={44} y={56} width={152} height={74} rx={12} fill={C.blue} />
      <rect x={90} y={40} width={42} height={24} rx={8} fill={C.mint} />
      <rect x={136} y={40} width={42} height={24} rx={8} fill={C.sun} />
      <rect x={60} y={74} width={120} height={42} rx={8} fill={C.white} />
      <circle cx={88} cy={95} r={9} fill={C.coral} />
      <rect x={110} y={86} width={18} height={18} rx={4} fill={C.blue} />
      <polygon points="150,86 160,104 140,104" fill={C.mint} />
    </>
  ),
  cemetery: () => (
    <>
      <circle cx={176} cy={44} r={18} fill={C.sun} />
      <circle cx={184} cy={38} r={16} fill="#EDF1F7" />
      <path d="M24 134 Q120 96 216 134 Z" fill={C.slate} />
      <path d="M72 118 V80 a16 16 0 0 1 32 0 v38 z" fill={C.silver} />
      <path d="M126 116 V74 a18 18 0 0 1 36 0 v42 z" fill={C.line} />
    </>
  ),
  committee: () => (
    <>
      <circle cx={120} cy={80} r={34} fill={C.violet} />
      <circle cx={120} cy={32} r={12} fill={C.blue} />
      <circle cx={166} cy={62} r={12} fill={C.coral} />
      <circle cx={150} cy={120} r={12} fill={C.mint} />
      <circle cx={90} cy={120} r={12} fill={C.amber} />
      <circle cx={74} cy={62} r={12} fill={C.rose} />
    </>
  ),
  communicate: () => (
    <>
      <Bubble x={36} y={56} w={62} h={46} fill={C.blue} tail="left" />
      <Bubble x={142} y={56} w={62} h={46} fill={C.mint} tail="right" />
      <path d="M110 68 a14 14 0 0 1 20 0" stroke={C.amber} strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d="M104 54 a24 24 0 0 1 32 0" stroke={C.amber} strokeWidth={5} strokeLinecap="round" fill="none" />
      <circle cx={120} cy={84} r={6} fill={C.coral} />
    </>
  ),
  competition: () => (
    <>
      <Ground y={134} fill={C.amberLight} />
      <rect x={48} y={96} width={44} height={38} rx={6} fill={C.silver} />
      <rect x={98} y={76} width={44} height={58} rx={6} fill={C.blue} />
      <rect x={148} y={108} width={44} height={26} rx={6} fill={C.terracotta} />
      <path d="M102 34 h36 v16 a18 18 0 0 1-36 0 z" fill={C.sun} />
      <rect x={115} y={62} width={10} height={14} fill={C.amber} />
    </>
  ),
  conscience: () => (
    <>
      <circle cx={120} cy={92} r={34} fill={C.skin} />
      <Heart cx={88} cy={46} s={0.85} fill={C.coral} />
      <Check cx={152} cy={46} r={18} bg={C.mint} />
    </>
  ),
  conscious: () => (
    <>
      <path d="M40 80 Q120 20 200 80 Q120 140 40 80 Z" fill={C.white} />
      <circle cx={120} cy={80} r={26} fill={C.blue} />
      <circle cx={120} cy={80} r={12} fill={C.ink} />
      <circle cx={128} cy={72} r={5} fill={C.white} />
    </>
  ),
  controversy: () => (
    <>
      <Bubble x={38} y={48} w={72} h={54} fill={C.blue} tail="left" />
      <Bubble x={130} y={58} w={72} h={54} fill={C.coral} tail="right" />
      <polygon points="122,42 110,74 126,74 114,108 138,68 122,68" fill={C.sun} />
    </>
  ),
  convenience: () => (
    <>
      <rect x={60} y={68} width={120} height={54} rx={14} fill={C.mint} />
      <path d="M82 68 L102 36 H138 L158 68" stroke={C.forest} strokeWidth={8} fill="none" strokeLinecap="round" />
      <rect x={80} y={84} width={12} height={22} rx={6} fill={C.white} opacity={0.7} />
      <rect x={114} y={84} width={12} height={22} rx={6} fill={C.white} opacity={0.7} />
      <rect x={148} y={84} width={12} height={22} rx={6} fill={C.white} opacity={0.7} />
      <Check cx={178} cy={52} r={16} bg={C.blue} />
    </>
  ),
  correspond: () => (
    <>
      <Envelope cx={82} cy={62} w={74} h={46} fill={C.white} flap={C.blueLight} />
      <Envelope cx={158} cy={98} w={74} h={46} fill={C.white} flap={C.coralLight} />
      <path d="M126 54 Q158 50 162 70" stroke={C.blue} strokeWidth={4} strokeDasharray="5 5" fill="none" />
      <path d="M114 106 Q82 110 78 90" stroke={C.coral} strokeWidth={4} strokeDasharray="5 5" fill="none" />
    </>
  ),
  criticise: () => (
    <>
      <rect x={64} y={36} width={104} height={88} rx={12} fill={C.white} />
      <circle cx={116} cy={80} r={26} fill="none" stroke={C.coral} strokeWidth={6} />
      <line x1={134} y1={98} x2={176} y2={132} stroke={C.amber} strokeWidth={12} strokeLinecap="round" />
      <rect x={92} y={76} width={48} height={8} rx={4} fill={C.line} />
    </>
  ),
  disastrous: () => (
    <>
      <Waves y={108} fill={C.coral} />
      <g transform="rotate(24 120 96)">
        <polygon points="78,96 162,96 146,120 94,120" fill={C.white} />
        <polygon points="120,42 152,92 120,92" fill={C.coralLight} />
      </g>
    </>
  ),
  embarrass: () => (
    <>
      <circle cx={120} cy={80} r={50} fill={C.skin} />
      <circle cx={102} cy={72} r={5} fill={C.ink} />
      <circle cx={138} cy={72} r={5} fill={C.ink} />
      <ellipse cx={86} cy={88} rx={14} ry={9} fill={C.coral} opacity={0.75} />
      <ellipse cx={154} cy={88} rx={14} ry={9} fill={C.coral} opacity={0.75} />
      <path d="M108 100 q12 6 24 0" stroke={C.ink} strokeWidth={4} strokeLinecap="round" fill="none" />
    </>
  ),
  environment: () => (
    <>
      <Globe cx={120} cy={96} r={42} />
      <rect x={117} y={40} width={6} height={24} rx={3} fill={C.forest} />
      <path d="M120 46 C94 44 88 22 120 20 Z" fill={C.leaf} />
      <path d="M120 46 C146 44 152 22 120 20 Z" fill={C.mint} />
    </>
  ),
  exaggerate: () => (
    <>
      <circle cx={68} cy={88} r={14} fill={C.blue} />
      <ArrowR x={92} y={88} len={30} fill={C.amber} h={9} />
      <circle cx={166} cy={80} r={44} fill={C.blue} />
      <Sparkle cx={196} cy={40} r={8} fill={C.coral} />
    </>
  ),
  existence: () => (
    <>
      <ellipse cx={120} cy={126} rx={48} ry={10} fill="rgba(30,41,59,0.12)" />
      <polygon points="120,34 166,60 120,86 74,60" fill={C.blueLight} />
      <polygon points="74,60 120,86 120,126 74,100" fill={C.blue} />
      <polygon points="166,60 120,86 120,126 166,100" fill={C.navy} />
    </>
  ),
  guarantee: () => (
    <>
      <circle cx={120} cy={78} r={48} fill={C.sun} />
      <circle cx={120} cy={78} r={36} fill={C.mint} />
      <Check cx={120} cy={78} r={24} bg={C.white} fg={C.mint} />
    </>
  ),
  harass: () => (
    <>
      <circle cx={120} cy={82} r={32} fill={C.skin} />
      <line x1={104} y1={72} x2={116} y2={76} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <line x1={136} y1={72} x2={124} y2={76} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <line x1={108} y1={96} x2={132} y2={96} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <circle cx={66} cy={52} r={8} fill={C.coral} />
      <circle cx={176} cy={56} r={9} fill={C.coral} />
      <circle cx={166} cy={118} r={7} fill={C.orange} />
    </>
  ),
  hindrance: () => (
    <>
      <Ground y={132} fill={C.silver} />
      <rect x={44} y={62} width={152} height={24} rx={6} fill={C.orange} />
      <rect x={70} y={62} width={22} height={24} fill={C.white} />
      <rect x={118} y={62} width={22} height={24} fill={C.white} />
      <rect x={166} y={62} width={22} height={24} fill={C.white} />
      <rect x={64} y={86} width={12} height={46} rx={4} fill={C.slate} />
      <rect x={164} y={86} width={12} height={46} rx={4} fill={C.slate} />
    </>
  ),
  immediately: () => (
    <>
      <Clock cx={112} cy={82} r={44} rim={C.coral} hr={0} min={0} />
      <polygon points="168,38 148,78 166,78 156,116 188,68 170,68" fill={C.sun} />
    </>
  ),
  interfere: () => (
    <>
      <path d="M36 64 Q78 36 120 64 T204 64" stroke={C.blue} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M36 96 Q78 68 120 96 T204 96" stroke={C.blueMid} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M104 30 L136 130" stroke={C.coral} strokeWidth={10} strokeLinecap="round" />
    </>
  ),
  interrupt: () => (
    <>
      <rect x={36} y={66} width={168} height={28} rx={14} fill={C.blueLight} />
      <polygon points="120,24 134,58 170,56 142,80 152,116 120,94 88,116 98,80 70,56 106,58" fill={C.coral} />
    </>
  ),
  marvellous: () => (
    <>
      <circle cx={120} cy={70} r={10} fill={C.sun} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const rad = (a * Math.PI) / 180;
        const x1 = 120 + Math.cos(rad) * 20;
        const y1 = 70 + Math.sin(rad) * 20;
        const x2 = 120 + Math.cos(rad) * 46;
        const y2 = 70 + Math.sin(rad) * 46;
        return <line key={a} x1={x1} y1={y1} x2={x2} y2={y2} stroke={a % 90 === 0 ? C.coral : C.blue} strokeWidth={8} strokeLinecap="round" />;
      })}
      <Star cx={120} cy={126} r={11} fill={C.sun} />
    </>
  ),
  mischievous: () => (
    <>
      <rect x={44} y={98} width={152} height={34} rx={8} fill={C.coralLight} />
      <polygon points="84,78 96,42 114,72" fill={C.orange} />
      <polygon points="156,78 144,42 126,72" fill={C.orange} />
      <ellipse cx={120} cy={84} rx={34} ry={24} fill={C.orange} />
      <circle cx={108} cy={82} r={4.5} fill={C.ink} />
      <circle cx={132} cy={82} r={4.5} fill={C.ink} />
    </>
  ),
  necessary: () => (
    <>
      <rect x={68} y={32} width={104} height={96} rx={14} fill={C.white} />
      <Check cx={96} cy={62} r={11} bg={C.mint} />
      <rect x={116} y={58} width={42} height={8} rx={4} fill={C.slate} />
      <Check cx={96} cy={96} r={11} bg={C.mint} />
      <rect x={116} y={92} width={36} height={8} rx={4} fill={C.line} />
      <Star cx={172} cy={36} r={13} fill={C.sun} />
    </>
  ),
  nuisance: () => (
    <>
      <path d="M52 104 C66 44 134 38 146 86 C154 118 112 128 106 100" stroke={C.coral} strokeWidth={5} strokeDasharray="6 6" fill="none" strokeLinecap="round" />
      <circle cx={162} cy={64} r={10} fill={C.ink} />
      <ellipse cx={154} cy={52} rx={10} ry={6} fill={C.line} transform="rotate(-35 154 52)" />
      <ellipse cx={172} cy={52} rx={10} ry={6} fill={C.line} transform="rotate(35 172 52)" />
    </>
  ),
  opportunity: () => (
    <>
      <Ground y={132} fill={C.blueLight} />
      <polygon points="134,34 196,60 196,132 134,132" fill={C.sun} />
      <rect x={76} y={34} width={58} height={98} rx={8} fill={C.blue} />
      <circle cx={122} cy={84} r={5} fill={C.white} />
    </>
  ),
  parliament: () => (
    <>
      <Ground y={132} fill={C.line} />
      <rect x={44} y={84} width={116} height={48} rx={4} fill={C.amber} />
      <rect x={156} y={38} width={36} height={94} rx={4} fill={C.amber} />
      <polygon points="154,40 174,14 194,40" fill={C.slate} />
      <circle cx={174} cy={60} r={12} fill={C.white} />
      <circle cx={174} cy={60} r={3} fill={C.ink} />
      {[60, 86, 112, 134].map((x) => (
        <rect key={x} x={x} y={96} width={12} height={24} rx={6} fill={C.brown} opacity={0.5} />
      ))}
    </>
  ),
  prejudice: () => (
    <>
      <circle cx={120} cy={80} r={42} fill={C.sun} />
      <path d="M120 38 A42 42 0 0 1 120 122 Z" fill={C.slate} opacity={0.65} />
      <line x1={120} y1={28} x2={120} y2={132} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    </>
  ),
  privilege: () => (
    <>
      <rect x={56} y={92} width={128} height={36} rx={16} fill={C.navy} />
      <circle cx={92} cy={64} r={22} fill="none" stroke={C.sun} strokeWidth={12} />
      <rect x={112} y={58} width={66} height={12} rx={6} fill={C.sun} />
      <rect x={152} y={70} width={10} height={16} rx={4} fill={C.sun} />
      <rect x={166} y={70} width={10} height={12} rx={4} fill={C.sun} />
    </>
  ),
  profession: () => (
    <>
      <rect x={56} y={66} width={128} height={62} rx={12} fill={C.blue} />
      <rect x={96} y={48} width={48} height={20} rx={7} fill="none" stroke={C.navy} strokeWidth={8} />
      <rect x={114} y={84} width={12} height={28} rx={4} fill={C.white} />
      <rect x={106} y={92} width={28} height={12} rx={4} fill={C.white} />
    </>
  ),
  pronunciation: () => (
    <>
      <path d="M56 80 c14-26 42-26 56 0 c-14 26-42 26-56 0 z" fill={C.coral} />
      <rect x={68} y={77} width={32} height={6} rx={3} fill={C.white} />
      <path d="M130 62 a24 24 0 0 1 0 36" stroke={C.blue} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M150 48 a42 42 0 0 1 0 64" stroke={C.blueMid} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M170 36 a58 58 0 0 1 0 88" stroke={C.mint} strokeWidth={6} strokeLinecap="round" fill="none" />
    </>
  ),
  queue: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <Person cx={60} cy={82} shirt={C.blue} scale={0.78} />
      <Person cx={98} cy={82} shirt={C.coral} scale={0.78} />
      <Person cx={136} cy={82} shirt={C.amber} scale={0.78} />
      <Person cx={174} cy={82} shirt={C.mint} scale={0.78} />
    </>
  ),
  recommend: () => (
    <>
      <rect x={66} y={72} width={28} height={54} rx={8} fill={C.blue} />
      <path d="M98 76 L116 40 a10 10 0 0 1 18 6 v24 h26 a14 14 0 0 1 14 16 l-6 30 a12 12 0 0 1-12 10 H98 z" fill={C.mint} />
      <Star cx={176} cy={44} r={11} fill={C.sun} />
    </>
  ),
  relevant: () => (
    <>
      <rect x={44} y={56} width={52} height={48} rx={12} fill={C.blue} />
      <ArrowR x={102} y={80} len={36} fill={C.mint} h={10} />
      <rect x={144} y={56} width={52} height={48} rx={12} fill={C.blue} />
    </>
  ),
  rhythm: () => (
    <>
      <ellipse cx={120} cy={62} rx={52} ry={16} fill={C.cream} />
      <rect x={68} y={62} width={104} height={52} rx={8} fill={C.coral} />
      <path d="M74 68 L96 108 L120 68 L144 108 L166 68" stroke={C.sun} strokeWidth={6} strokeLinejoin="round" fill="none" />
      <circle cx={68} cy={38} r={9} fill={C.violet} />
      <circle cx={176} cy={38} r={9} fill={C.violet} />
    </>
  ),
  sacrifice: () => (
    <>
      <Heart cx={120} cy={64} s={1.55} fill={C.coral} />
      <path d="M62 114 c24 18 92 18 116 0" stroke={C.skin} strokeWidth={18} strokeLinecap="round" fill="none" />
    </>
  ),
  secretary: () => (
    <>
      <rect x={64} y={36} width={96} height={96} rx={12} fill={C.white} />
      <rect x={88} y={24} width={48} height={20} rx={6} fill={C.slate} />
      <rect x={82} y={64} width={60} height={8} rx={4} fill={C.blueLight} />
      <rect x={82} y={82} width={48} height={8} rx={4} fill={C.soft} />
      <rect x={82} y={100} width={54} height={8} rx={4} fill={C.soft} />
    </>
  ),
  sincerely: () => (
    <>
      <Envelope cx={120} cy={80} w={118} h={74} fill={C.white} flap={C.coralLight} />
      <Heart cx={120} cy={88} s={0.95} fill={C.coral} />
    </>
  ),
  sufficient: () => (
    <>
      <rect x={92} y={38} width={56} height={92} rx={14} fill={C.white} />
      <rect x={104} y={22} width={32} height={20} rx={6} fill={C.mint} />
      <rect x={98} y={48} width={44} height={76} rx={10} fill={C.blueMid} />
      <Check cx={158} cy={52} r={16} bg={C.mint} />
    </>
  ),
  temperature: () => (
    <>
      <rect x={104} y={26} width={32} height={88} rx={16} fill={C.white} />
      <circle cx={120} cy={112} r={24} fill={C.coral} />
      <rect x={113} y={46} width={14} height={64} rx={7} fill={C.coral} />
      {[42, 58, 74, 90].map((y) => (
        <rect key={y} x={144} y={y} width={18} height={5} rx={2.5} fill={C.slate} />
      ))}
    </>
  ),
  thorough: () => (
    <>
      <rect x={54} y={36} width={116} height={92} rx={14} fill={C.white} />
      <Check cx={82} cy={62} r={11} bg={C.mint} />
      <Check cx={82} cy={98} r={11} bg={C.mint} />
      <rect x={102} y={58} width={50} height={8} rx={4} fill={C.mintLight} />
      <rect x={102} y={94} width={44} height={8} rx={4} fill={C.mintLight} />
      <Magnifier cx={158} cy={86} r={22} />
    </>
  ),
  twelfth: () => (
    <>
      <circle cx={120} cy={80} r={48} fill="none" stroke={C.sun} strokeWidth={10} />
      <rect x={90} y={52} width={60} height={56} rx={16} fill={C.amber} />
      <text x={120} y={92} textAnchor="middle" fontFamily="Fredoka, Nunito, sans-serif" fontSize="34" fontWeight="700" fill={C.white}>12</text>
    </>
  ),
  yacht: () => (
    <>
      <polygon points="116,24 116,96 66,96" fill={C.white} />
      <polygon points="124,38 124,96 174,96" fill={C.coralLight} />
      <rect x={117} y={24} width={6} height={80} rx={3} fill={C.slate} />
      <polygon points="48,100 192,100 172,122 68,122" fill={C.navy} />
      <Waves y={114} fill={C.blue} />
    </>
  ),
};
