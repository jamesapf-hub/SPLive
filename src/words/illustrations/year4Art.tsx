import type { ReactElement } from "react";
import { C } from "./palette";
import {
  ArrowR,
  Bubble,
  Bulb,
  Calendar,
  Check,
  Clock,
  Cloud,
  ExclaimGlyph,
  Ground,
  Heart,
  Magnifier,
  Person,
  Shadow,
  Sparkle,
  Star,
} from "./primitives";

export const YEAR_4_ART: Record<string, () => ReactElement> = {
  breathe: () => (
    <>
      <rect x={115} y={32} width={10} height={36} rx={5} fill={C.blueMid} />
      <ellipse cx={92} cy={88} rx={26} ry={34} fill={C.coral} />
      <ellipse cx={148} cy={88} rx={26} ry={34} fill={C.coral} />
      <ellipse cx={92} cy={86} rx={14} ry={20} fill={C.rose} />
      <ellipse cx={148} cy={86} rx={14} ry={20} fill={C.rose} />
      <ArrowR x={40} y={88} len={26} fill={C.blue} h={7} />
      <ArrowR x={174} y={88} len={26} fill={C.blue} h={7} />
    </>
  ),
  business: () => (
    <>
      <Ground y={130} fill={C.amberLight} />
      <rect x={44} y={66} width={96} height={64} rx={8} fill={C.white} />
      <path d="M38 66 L54 44 H130 L146 66 Z" fill={C.coral} />
      <rect x={60} y={84} width={28} height={26} rx={4} fill={C.blueLight} />
      <rect x={100} y={84} width={26} height={46} rx={4} fill={C.blue} />
      <rect x={152} y={78} width={52} height={42} rx={8} fill={C.slate} />
      <rect x={168} y={68} width={20} height={12} rx={4} fill="none" stroke={C.slate} strokeWidth={5} />
    </>
  ),
  calendar: () => (
    <>
      <Calendar cx={120} cy={80} top={C.blue}>
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3].map((c) => (
            <rect key={`${r}-${c}`} x={12 + c * 15} y={40 + r * 12} width={10} height={8} rx={2} fill={r === 1 && c === 2 ? C.coral : C.soft} />
          ))
        )}
      </Calendar>
      <circle cx={120 + 12} cy={80 + 18} r={10} fill="none" stroke={C.coral} strokeWidth={3} />
    </>
  ),
  certain: () => (
    <>
      <path d="M120 26 L172 46 V86 C172 114 148 130 120 140 C92 130 68 114 68 86 V46 Z" fill={C.mint} />
      <Check cx={120} cy={82} r={26} bg={C.white} fg={C.mint} />
    </>
  ),
  complete: () => (
    <>
      <rect x={68} y={32} width={50} height={48} rx={8} fill={C.blue} />
      <rect x={122} y={32} width={50} height={48} rx={8} fill={C.sun} />
      <rect x={68} y={84} width={50} height={48} rx={8} fill={C.coral} />
      <rect x={122} y={84} width={50} height={48} rx={8} fill={C.mint} />
      <circle cx={120} cy={56} r={9} fill={C.blue} />
      <circle cx={93} cy={82} r={9} fill={C.coral} />
      <circle cx={147} cy={82} r={9} fill={C.sun} />
      <Check cx={120} cy={82} r={17} bg={C.white} fg={C.mint} />
    </>
  ),
  consider: () => (
    <>
      <circle cx={88} cy={88} r={28} fill={C.skin} />
      <path d="M60 86a28 28 0 0 1 56 0v-6a28 28 0 0 0-56 0z" fill={C.slate} />
      <line x1={132} y1={58} x2={198} y2={58} stroke={C.violet} strokeWidth={6} strokeLinecap="round" />
      <line x1={165} y1={38} x2={165} y2={92} stroke={C.violet} strokeWidth={6} strokeLinecap="round" />
      <circle cx={140} cy={72} r={12} fill={C.sun} />
      <circle cx={190} cy={72} r={12} fill={C.mint} />
    </>
  ),
  continue: () => (
    <>
      <circle cx={96} cy={80} r={42} fill={C.blue} />
      <polygon points="84,56 124,80 84,104" fill={C.white} />
      <circle cx={158} cy={80} r={8} fill={C.blueMid} />
      <circle cx={182} cy={80} r={8} fill={C.blueLight} />
      <circle cx={204} cy={80} r={8} fill={C.blueLight} />
    </>
  ),
  difficult: () => (
    <>
      <Ground y={134} fill="#FCD9BD" />
      <polygon points="40,134 118,32 196,134" fill={C.slate} />
      <polygon points="94,64 118,32 142,64 128,58 118,68 106,58" fill={C.white} />
      <rect x={116} y={14} width={4} height={22} fill={C.coral} />
      <polygon points="120,14 140,21 120,28" fill={C.coral} />
    </>
  ),
  disappear: () => (
    <>
      <rect x={78} y={62} width={84} height={58} rx={8} fill={C.ink} />
      <rect x={58} y={114} width={124} height={14} rx={7} fill={C.slate} />
      <rect x={78} y={96} width={84} height={12} fill={C.violet} />
      <circle cx={120} cy={40} r={16} fill="none" stroke={C.violetMid} strokeWidth={4} strokeDasharray="5 5" />
      <Sparkle cx={90} cy={38} r={6} fill={C.sun} />
      <Sparkle cx={152} cy={30} r={7} fill={C.violet} />
    </>
  ),
  exercise: () => (
    <>
      <Ground y={130} fill={C.mintLight} />
      <rect x={58} y={74} width={124} height={14} rx={7} fill={C.slate} />
      <rect x={44} y={48} width={24} height={66} rx={10} fill={C.blue} />
      <rect x={172} y={48} width={24} height={66} rx={10} fill={C.blue} />
      <rect x={70} y={58} width={14} height={46} rx={6} fill={C.blueMid} />
      <rect x={156} y={58} width={14} height={46} rx={6} fill={C.blueMid} />
    </>
  ),
  experience: () => (
    <>
      <Ground y={130} fill={C.sage} />
      <polygon points="56,130 120,44 184,130" fill={C.amber} />
      <polygon points="100,130 120,76 140,130" fill={C.brown} />
      <Star cx={176} cy={42} r={11} fill={C.sun} />
      <circle cx={64} cy={48} r={6} fill={C.white} />
    </>
  ),
  experiment: () => (
    <>
      <Shadow cx={120} cy={134} rx={42} ry={5} />
      <polygon points="102,48 138,48 164,126 76,126" fill={C.white} />
      <polygon points="88,92 152,92 162,126 78,126" fill={C.mint} />
      <rect x={96} y={40} width={48} height={12} rx={6} fill={C.slate} />
      <circle cx={112} cy={30} r={8} fill={C.mintLight} />
      <circle cx={132} cy={18} r={6} fill={C.mint} />
      <circle cx={106} cy={108} r={5} fill={C.white} opacity={0.7} />
    </>
  ),
  extreme: () => (
    <>
      <polygon points="36,132 96,42 154,132" fill={C.navy} />
      <polygon points="74,76 96,42 118,76 104,70 96,80 86,70" fill={C.white} />
      <g transform="translate(174 66)" stroke={C.coral} strokeWidth={6} strokeLinecap="round">
        <line x1={0} y1={-26} x2={0} y2={26} />
        <line x1={-23} y1={-13} x2={23} y2={13} />
        <line x1={-23} y1={13} x2={23} y2={-13} />
      </g>
    </>
  ),
  favourite: () => (
    <>
      <Heart cx={120} cy={78} s={2.2} fill={C.coral} />
      <Star cx={120} cy={74} r={18} fill={C.sun} />
      <Sparkle cx={62} cy={46} r={7} fill={C.amber} />
      <Sparkle cx={180} cy={48} r={8} fill={C.violet} />
    </>
  ),
  grammar: () => (
    <>
      <rect x={40} y={64} width={48} height={36} rx={8} fill={C.blue} />
      <rect x={96} y={64} width={48} height={36} rx={8} fill={C.mint} />
      <rect x={152} y={64} width={48} height={36} rx={8} fill={C.coral} />
      <circle cx={88} cy={82} r={8} fill={C.blue} />
      <circle cx={144} cy={82} r={8} fill={C.mint} />
      <rect x={54} y={78} width={20} height={6} rx={3} fill={C.white} />
      <rect x={110} y={78} width={20} height={6} rx={3} fill={C.white} />
      <rect x={166} y={78} width={20} height={6} rx={3} fill={C.white} />
    </>
  ),
  guard: () => (
    <>
      <Ground y={134} fill={C.coralLight} />
      <rect x={98} y={78} width={44} height={54} rx={12} fill={C.coral} />
      <rect x={106} y={78} width={28} height={54} fill={C.coral} />
      <rect x={94} y={102} width={52} height={8} rx={4} fill={C.white} />
      <circle cx={120} cy={68} r={16} fill={C.skin} />
      <rect x={98} y={24} width={44} height={42} rx={20} fill={C.ink} />
      <rect x={114} y={68} width={12} height={5} rx={2.5} fill={C.gold} />
    </>
  ),
  guide: () => (
    <>
      <polygon points="36,42 88,30 144,44 204,32 204,122 144,134 88,120 36,132" fill={C.white} />
      <path d="M56 106 Q98 60 132 92 T184 58" stroke={C.mint} strokeWidth={5} strokeDasharray="7 7" fill="none" strokeLinecap="round" />
      <circle cx={56} cy={106} r={8} fill={C.blue} />
      <circle cx={184} cy={58} r={10} fill={C.coral} />
      <circle cx={154} cy={106} r={22} fill={C.amber} />
      <polygon points="154,90 160,106 154,122 148,106" fill={C.white} />
    </>
  ),
  imagine: () => (
    <>
      <Cloud x={120} y={84} s={2.35} fill={C.white} />
      <rect x={104} y={56} width={32} height={36} rx={4} fill={C.violet} />
      <polygon points="98,58 120,34 142,58" fill={C.coral} />
      <rect x={114} y={72} width={12} height={20} rx={6} fill={C.sun} />
      <Star cx={84} cy={54} r={9} fill={C.sun} />
      <Star cx={158} cy={58} r={7} fill={C.mint} />
    </>
  ),
  important: () => (
    <>
      <polygon points="120,24 186,128 54,128" fill={C.amber} />
      <ExclaimGlyph cx={120} cy={88} s={1.25} fill={C.white} />
    </>
  ),
  increase: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={48} y={102} width={28} height={30} rx={6} fill={C.blueLight} />
      <rect x={86} y={84} width={28} height={48} rx={6} fill={C.blueMid} />
      <rect x={124} y={62} width={28} height={70} rx={6} fill={C.mint} />
      <rect x={162} y={40} width={28} height={92} rx={6} fill={C.forest} />
      <path d="M54 88 L156 30" stroke={C.coral} strokeWidth={7} strokeLinecap="round" />
      <polygon points="150,24 170,22 162,42" fill={C.coral} />
    </>
  ),
  interest: () => (
    <>
      <g transform="rotate(-28 112 90)">
        <rect x={54} y={78} width={108} height={24} rx={10} fill={C.blue} />
        <rect x={144} y={72} width={24} height={36} rx={6} fill={C.amber} />
      </g>
      <line x1={112} y1={96} x2={92} y2={134} stroke={C.slate} strokeWidth={7} strokeLinecap="round" />
      <line x1={112} y1={96} x2={132} y2={134} stroke={C.slate} strokeWidth={7} strokeLinecap="round" />
      <Star cx={182} cy={42} r={14} fill={C.sun} />
      <Sparkle cx={154} cy={30} r={6} fill={C.violet} />
    </>
  ),
  knowledge: () => (
    <>
      <rect x={68} y={104} width={104} height={22} rx={6} fill={C.blue} />
      <rect x={76} y={84} width={88} height={20} rx={6} fill={C.coral} />
      <rect x={84} y={66} width={72} height={18} rx={6} fill={C.mint} />
      <Bulb cx={120} cy={38} s={0.8} />
    </>
  ),
  material: () => (
    <>
      <rect x={52} y={40} width={74} height={74} rx={12} fill={C.coral} />
      <rect x={84} y={54} width={74} height={74} rx={12} fill={C.blue} />
      <rect x={116} y={36} width={74} height={74} rx={12} fill={C.sun} />
      <rect x={126} y={46} width={54} height={54} rx={8} fill="none" stroke={C.brown} strokeWidth={3} strokeDasharray="6 6" />
    </>
  ),
  medicine: () => (
    <>
      <rect x={66} y={50} width={54} height={78} rx={10} fill={C.white} />
      <rect x={74} y={36} width={38} height={16} rx={5} fill={C.blue} />
      <rect x={89} y={72} width={8} height={32} rx={3} fill={C.coral} />
      <rect x={77} y={84} width={32} height={8} rx={3} fill={C.coral} />
      <g transform="rotate(-35 162 94)">
        <rect x={136} y={78} width={52} height={28} rx={14} fill={C.mint} />
        <path d="M162 78h12a14 14 0 0 1 0 28h-12z" fill={C.white} />
      </g>
    </>
  ),
  mention: () => (
    <>
      <Person cx={82} cy={88} shirt={C.blue} scale={1.05} />
      <Bubble x={116} y={40} w={76} h={46} fill={C.white} tail="left" />
      <circle cx={140} cy={63} r={5} fill={C.blue} />
      <circle cx={158} cy={63} r={5} fill={C.mint} />
      <circle cx={176} cy={63} r={5} fill={C.amber} />
    </>
  ),
  natural: () => (
    <>
      <path d="M74 114 C64 56 122 28 168 38 C164 96 122 128 74 114 Z" fill={C.mint} />
      <path d="M76 112 L152 50" stroke={C.forest} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={162} cy={120} rx={26} ry={14} fill={C.silver} />
      <path d="M62 78c0 0 12 16 12 24a12 12 0 1 1-24 0c0-8 12-24 12-24z" fill={C.blueMid} />
    </>
  ),
  naughty: () => (
    <>
      <rect x={44} y={92} width={152} height={14} rx={5} fill={C.wood} />
      <circle cx={98} cy={68} r={24} fill={C.orange} />
      <polygon points="78,52 84,32 98,48" fill={C.orange} />
      <polygon points="118,52 112,32 98,48" fill={C.orange} />
      <circle cx={91} cy={68} r={3.5} fill={C.ink} />
      <circle cx={106} cy={68} r={3.5} fill={C.ink} />
      <g transform="rotate(28 158 76)">
        <rect x={144} y={54} width={28} height={36} rx={6} fill={C.coral} />
      </g>
      <circle cx={182} cy={122} r={6} fill={C.blueMid} />
    </>
  ),
  occasion: () => (
    <>
      <path d="M36 42 Q120 72 204 42" stroke={C.slate} strokeWidth={4} fill="none" />
      <polygon points="54,48 76,54 62,78" fill={C.coral} />
      <polygon points="90,56 112,58 100,82" fill={C.sun} />
      <polygon points="128,58 150,56 140,82" fill={C.mint} />
      <polygon points="164,54 186,48 178,78" fill={C.blue} />
      <rect x={96} y={102} width={48} height={30} rx={6} fill={C.amber} />
      <path d="M90 102c0-14 60-14 60 0z" fill={C.rose} />
      <rect x={117} y={78} width={6} height={18} rx={3} fill={C.white} />
      <circle cx={120} cy={74} r={6} fill={C.sun} />
    </>
  ),
  opposite: () => (
    <>
      <rect x={36} y={32} width={84} height={96} rx={14} fill={C.blueLight} />
      <rect x={120} y={32} width={84} height={96} rx={14} fill={C.coralLight} />
      <g transform="translate(114 80) rotate(180)">
        <ArrowR x={0} y={0} len={64} fill={C.blue} h={14} />
      </g>
      <ArrowR x={126} y={80} len={64} fill={C.coral} h={14} />
    </>
  ),
  ordinary: () => (
    <>
      <Ground y={120} fill={C.line} />
      {[0, 1, 2, 3].map((i) => (
        <ellipse key={i} cx={60 + i * 40} cy={104} rx={16} ry={18} fill={C.silver} />
      ))}
    </>
  ),
  particular: () => (
    <>
      {[0, 1, 2].map((r) =>
        [0, 1, 2, 3].map((c) => {
          const hit = r === 1 && c === 2;
          return (
            <g key={`${r}-${c}`}>
              <circle cx={66 + c * 36} cy={44 + r * 36} r={hit ? 14 : 11} fill={hit ? C.coral : C.blueLight} />
              {hit && <circle cx={66 + c * 36} cy={44 + r * 36} r={20} fill="none" stroke={C.coral} strokeWidth={4} />}
            </g>
          );
        })
      )}
    </>
  ),
  peculiar: () => (
    <>
      <Ground y={128} fill={C.violetLight} />
      <rect x={108} y={78} width={24} height={50} rx={8} fill={C.cream} />
      <path d="M68 82 C68 28 172 28 172 82 Z" fill={C.violet} />
      <circle cx={96} cy={58} r={9} fill={C.sun} />
      <circle cx={142} cy={62} r={11} fill={C.mint} />
      <circle cx={120} cy={42} r={7} fill={C.coral} />
    </>
  ),
  position: () => (
    <>
      <polygon points="44,124 88,92 152,110 196,86 196,132 44,132" fill={C.mintLight} />
      <path d="M120 118 C96 90 88 74 88 58 A32 32 0 1 1 152 58 C152 74 144 90 120 118 Z" fill={C.coral} />
      <circle cx={120} cy={58} r={13} fill={C.white} />
    </>
  ),
  possession: () => (
    <>
      <rect x={68} y={62} width={104} height={64} rx={12} fill={C.amber} />
      <rect x={68} y={84} width={104} height={10} fill={C.brown} />
      <rect x={106} y={72} width={28} height={34} rx={7} fill={C.slate} />
      <path d="M111 72v-8a9 9 0 0 1 18 0v8" stroke={C.slate} strokeWidth={5} fill="none" />
      <circle cx={120} cy={88} r={4} fill={C.sun} />
    </>
  ),
  possible: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={86} y={32} width={68} height={100} rx={8} fill={C.mint} />
      <polygon points="86,32 134,42 134,122 86,132" fill={C.forest} />
      <circle cx={124} cy={86} r={5} fill={C.sun} />
      <ArrowR x={144} y={84} len={44} fill={C.blue} h={10} />
    </>
  ),
  potatoes: () => (
    <>
      <Shadow cx={120} cy={128} rx={62} ry={7} />
      <ellipse cx={86} cy={92} rx={36} ry={28} fill={C.tan} transform="rotate(-14 86 92)" />
      <ellipse cx={148} cy={98} rx={34} ry={26} fill={C.amber} transform="rotate(12 148 98)" />
      <ellipse cx={116} cy={66} rx={30} ry={22} fill="#E0A458" />
      <circle cx={78} cy={86} r={3} fill={C.brown} />
      <circle cx={100} cy={98} r={2.5} fill={C.brown} />
      <circle cx={144} cy={94} r={3} fill={C.brown} />
      <circle cx={162} cy={104} r={2.5} fill={C.brown} />
      <circle cx={114} cy={62} r={2.5} fill={C.brown} />
    </>
  ),
  pressure: () => (
    <>
      <circle cx={120} cy={84} r={50} fill={C.slate} />
      <circle cx={120} cy={84} r={40} fill={C.white} />
      <path d="M88 84 A32 32 0 0 1 120 52" stroke={C.mint} strokeWidth={10} fill="none" />
      <path d="M120 52 A32 32 0 0 1 152 84" stroke={C.coral} strokeWidth={10} fill="none" />
      <line x1={120} y1={84} x2={146} y2={62} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
      <circle cx={120} cy={84} r={7} fill={C.ink} />
    </>
  ),
  probably: () => (
    <>
      <Cloud x={112} y={66} s={1.55} fill={C.blueMid} />
      <rect x={88} y={96} width={6} height={18} rx={3} fill={C.blue} transform="rotate(12 88 96)" />
      <rect x={112} y={98} width={6} height={18} rx={3} fill={C.blue} transform="rotate(12 112 98)" />
      <rect x={136} y={96} width={6} height={18} rx={3} fill={C.blue} transform="rotate(12 136 96)" />
      <rect x={60} y={126} width={120} height={8} rx={4} fill={C.soft} />
      <rect x={60} y={126} width={92} height={8} rx={4} fill={C.blue} />
    </>
  ),
  purpose: () => (
    <>
      <circle cx={120} cy={80} r={48} fill={C.blue} />
      <circle cx={120} cy={80} r={32} fill={C.white} />
      <circle cx={120} cy={80} r={16} fill={C.coral} />
      <line x1={182} y1={34} x2={122} y2={78} stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
      <polygon points="182,34 166,34 176,48" fill={C.sun} />
    </>
  ),
  recent: () => (
    <>
      <Clock cx={120} cy={80} r={48} rim={C.blue} hr={90} min={-20} />
      <path d="M120 80 L102 42 A42 42 0 0 1 120 38 Z" fill={C.mint} opacity={0.8} />
    </>
  ),
  regular: () => (
    <>
      {[0, 1, 2, 3].map((i) =>
        i % 2 === 0 ? (
          <circle key={i} cx={56 + i * 42} cy={80} r={16} fill={C.blue} />
        ) : (
          <rect key={i} x={40 + i * 42} y={64} width={32} height={32} rx={8} fill={C.mint} />
        )
      )}
    </>
  ),
  reign: () => (
    <>
      <rect x={66} y={102} width={108} height={28} rx={14} fill={C.coral} />
      <polygon points="72,96 76,44 102,72 120,38 138,72 164,44 168,96" fill={C.sun} />
      <circle cx={120} cy={78} r={7} fill={C.blue} />
      <circle cx={92} cy={82} r={5} fill={C.coral} />
      <circle cx={148} cy={82} r={5} fill={C.mint} />
    </>
  ),
  remember: () => (
    <>
      <rect x={68} y={32} width={104} height={96} rx={12} fill={C.sun} />
      <circle cx={120} cy={38} r={9} fill={C.coral} />
      <rect x={86} y={58} width={68} height={8} rx={4} fill={C.brown} opacity={0.5} />
      <rect x={86} y={74} width={48} height={8} rx={4} fill={C.brown} opacity={0.5} />
      <Check cx={146} cy={104} r={15} bg={C.mint} />
    </>
  ),
  sentence: () => (
    <>
      <rect x={40} y={62} width={42} height={30} rx={8} fill={C.blue} />
      <rect x={90} y={62} width={54} height={30} rx={8} fill={C.blueMid} />
      <rect x={152} y={62} width={30} height={30} rx={8} fill={C.mint} />
      <circle cx={200} cy={82} r={10} fill={C.coral} />
    </>
  ),
  separate: () => (
    <>
      <rect x={40} y={56} width={52} height={48} rx={10} fill={C.blue} />
      <rect x={148} y={56} width={52} height={48} rx={10} fill={C.coral} />
      <line x1={120} y1={36} x2={120} y2={124} stroke={C.slate} strokeWidth={5} strokeDasharray="7 7" strokeLinecap="round" />
    </>
  ),
  special: () => (
    <>
      <polygon points="120,24 182,80 120,136 58,80" fill={C.coral} />
      <Star cx={120} cy={80} r={26} fill={C.sun} />
      <Sparkle cx={62} cy={40} r={7} fill={C.blue} />
      <Sparkle cx={182} cy={118} r={8} fill={C.violet} />
    </>
  ),
  strength: () => (
    <>
      <Ground y={132} fill="#FCD9BD" />
      <rect x={54} y={76} width={132} height={14} rx={7} fill={C.slate} />
      <circle cx={60} cy={83} r={28} fill={C.mint} />
      <circle cx={180} cy={83} r={28} fill={C.mint} />
      <circle cx={60} cy={83} r={12} fill={C.forest} />
      <circle cx={180} cy={83} r={12} fill={C.forest} />
    </>
  ),
  suppose: () => (
    <>
      <Cloud x={120} y={70} s={1.9} fill={C.white} />
      <circle cx={102} cy={68} r={8} fill={C.violetLight} />
      <circle cx={122} cy={68} r={8} fill={C.violetMid} />
      <circle cx={142} cy={68} r={8} fill={C.violet} />
      <circle cx={72} cy={118} r={9} fill={C.white} />
    </>
  ),
  therefore: () => (
    <>
      <circle cx={58} cy={64} r={14} fill={C.blue} />
      <circle cx={58} cy={98} r={14} fill={C.blueMid} />
      <ArrowR x={86} y={81} len={56} fill={C.slate} h={12} />
      <rect x={154} y={56} width={50} height={50} rx={12} fill={C.mint} />
      <Check cx={179} cy={81} r={14} bg={C.white} fg={C.mint} />
    </>
  ),
  various: () => (
    <>
      <Ground y={130} fill={C.mintLight} />
      {[
        { x: 64, c: C.coral },
        { x: 102, c: C.sun },
        { x: 140, c: C.violet },
        { x: 178, c: C.blue },
      ].map((f) => (
        <g key={f.x}>
          <rect x={f.x - 3} y={84} width={6} height={46} rx={3} fill={C.mint} />
          <circle cx={f.x} cy={72} r={15} fill={f.c} />
          <circle cx={f.x} cy={72} r={6} fill={C.white} />
        </g>
      ))}
    </>
  ),
};

void Bulb;
void Magnifier;
