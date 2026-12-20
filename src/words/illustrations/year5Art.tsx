import type { ReactElement } from "react";
import { C } from "./palette";
import {
  ArrowR,
  Book,
  Bubble,
  Bulb,
  Check,
  Clock,
  Cloud,
  Globe,
  Ground,
  Heart,
  House,
  Magnifier,
  Person,
  Sparkle,
  Star,
  Tree,
  Waves,
} from "./primitives";

export const YEAR_5_ART: Record<string, () => ReactElement> = {
  accompany: () => (
    <>
      <Ground y={130} fill={C.blueLight} />
      <Person cx={96} cy={78} shirt={C.blue} scale={0.98} />
      <Person cx={144} cy={82} shirt={C.mint} scale={0.86} />
    </>
  ),
  according: () => (
    <>
      <rect x={68} y={32} width={86} height={100} rx={12} fill={C.white} />
      <rect x={92} y={24} width={38} height={18} rx={6} fill={C.slate} />
      <rect x={84} y={58} width={52} height={8} rx={4} fill={C.mintLight} />
      <rect x={84} y={76} width={44} height={8} rx={4} fill={C.soft} />
      <rect x={84} y={94} width={50} height={8} rx={4} fill={C.soft} />
      <Check cx={162} cy={88} r={20} bg={C.mint} />
    </>
  ),
  achieve: () => (
    <>
      <polygon points="48,134 118,46 188,134" fill={C.blue} />
      <polygon points="94,76 118,46 142,76 128,70 118,80 106,70" fill={C.white} />
      <rect x={115} y={20} width={5} height={30} rx={2.5} fill={C.slate} />
      <polygon points="120,20 150,30 120,40" fill={C.sun} />
      <Sparkle cx={66} cy={46} r={7} fill={C.amber} />
    </>
  ),
  ancient: () => (
    <>
      <Ground y={132} fill={C.sand} />
      <polygon points="48,132 108,42 168,132" fill={C.amber} />
      <polygon points="108,42 168,132 128,132" fill={C.tan} />
      <ellipse cx={182} cy={112} rx={18} ry={20} fill={C.terracotta} />
      <rect x={174} y={84} width={16} height={14} rx={4} fill={C.terracotta} />
    </>
  ),
  attached: () => (
    <>
      <rect x={54} y={40} width={88} height={80} rx={12} fill={C.white} />
      <rect x={98} y={52} width={88} height={74} rx={12} fill={C.blueLight} />
      <path d="M126 36 v42 a16 16 0 0 1-32 0 v-34 a10 10 0 0 1 20 0 v28" stroke={C.coral} strokeWidth={8} strokeLinecap="round" fill="none" />
    </>
  ),
  available: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={78} y={56} width={84} height={54} rx={12} fill={C.mint} />
      <rect x={64} y={76} width={22} height={44} rx={9} fill={C.forest} />
      <rect x={154} y={76} width={22} height={44} rx={9} fill={C.forest} />
      <rect x={80} y={102} width={80} height={22} rx={8} fill={C.forest} />
      <Check cx={162} cy={42} r={16} bg={C.blue} />
    </>
  ),
  average: () => (
    <>
      <Ground y={132} fill={C.line} />
      <rect x={56} y={92} width={32} height={40} rx={6} fill={C.blueLight} />
      <rect x={104} y={42} width={32} height={90} rx={6} fill={C.blue} />
      <rect x={152} y={78} width={32} height={54} rx={6} fill={C.blueMid} />
      <line x1={40} y1={72} x2={200} y2={72} stroke={C.coral} strokeWidth={5} strokeDasharray="8 6" strokeLinecap="round" />
    </>
  ),
  bargain: () => (
    <>
      <g transform="rotate(-18 120 82)">
        <path d="M62 56 H148 L184 82 L148 108 H62 Z" fill={C.coral} />
        <circle cx={86} cy={82} r={8} fill={C.white} />
        <text x={126} y={92} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontSize="30" fontWeight="700" fill={C.white}>%</text>
      </g>
      <Sparkle cx={182} cy={42} r={8} fill={C.sun} />
    </>
  ),
  bruise: () => (
    <>
      <rect x={52} y={56} width={136} height={48} rx={24} fill={C.skin} />
      <ellipse cx={120} cy={80} rx={26} ry={16} fill={C.violet} opacity={0.7} />
      <ellipse cx={116} cy={78} rx={13} ry={8} fill={C.purple} opacity={0.5} />
      <g transform="rotate(-22 146 84)">
        <rect x={122} y={72} width={44} height={22} rx={7} fill={C.amberLight} />
        <circle cx={144} cy={83} r={2} fill={C.brown} />
      </g>
    </>
  ),
  community: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <House x={66} y={90} wall={C.white} roof={C.coral} door={C.blue} s={0.78} />
      <Tree cx={120} cy={96} s={1.05} leaf={C.mint} />
      <House x={174} y={90} wall={C.cream} roof={C.amber} door={C.mint} s={0.78} />
    </>
  ),
  curiosity: () => (
    <>
      <ellipse cx={72} cy={96} rx={12} ry={16} fill={C.amberLight} transform="rotate(-20 72 96)" />
      <ellipse cx={112} cy={82} rx={12} ry={16} fill={C.amberLight} transform="rotate(-20 112 82)" />
      <ellipse cx={152} cy={68} rx={12} ry={16} fill={C.amberLight} transform="rotate(-20 152 68)" />
      <Magnifier cx={146} cy={68} r={28} />
    </>
  ),
  definite: () => (
    <>
      <rect x={68} y={32} width={104} height={96} rx={16} fill={C.navy} />
      <Check cx={120} cy={80} r={28} bg={C.mint} />
    </>
  ),
  desperate: () => (
    <>
      <Waves y={108} fill={C.blue} />
      <polygon points="84,96 156,96 142,116 98,116" fill={C.wood} />
      <rect x={118} y={40} width={5} height={56} rx={2.5} fill={C.slate} />
      <polygon points="123,40 166,54 123,68" fill={C.coral} />
    </>
  ),
  determined: () => (
    <>
      <Ground y={132} fill={C.blueLight} />
      <rect x={176} y={42} width={8} height={90} rx={4} fill={C.slate} />
      <rect x={170} y={56} width={20} height={14} rx={3} fill={C.coral} />
      <ArrowR x={44} y={84} len={114} fill={C.blue} h={16} />
      <Star cx={180} cy={30} r={11} fill={C.sun} />
    </>
  ),
  develop: () => (
    <>
      <Ground y={130} fill={C.amberLight} />
      <ellipse cx={64} cy={120} rx={12} ry={8} fill={C.brown} />
      <rect x={116} y={96} width={8} height={34} rx={4} fill={C.mint} />
      <ellipse cx={108} cy={96} rx={12} ry={6} fill={C.leaf} transform="rotate(-25 108 96)" />
      <ellipse cx={132} cy={96} rx={12} ry={6} fill={C.leaf} transform="rotate(25 132 96)" />
      <Tree cx={176} cy={94} s={1} leaf={C.forest} />
    </>
  ),
  dictionary: () => (
    <>
      <Book x={68} y={30} w={84} h={102} cover={C.blue} spine={C.navy} />
      <Magnifier cx={152} cy={90} r={24} />
    </>
  ),
  equipment: () => (
    <>
      <Ground y={132} fill="#FCD9BD" />
      <rect x={54} y={76} width={88} height={54} rx={10} fill={C.coral} />
      <rect x={78} y={62} width={40} height={16} rx={6} fill="none" stroke={C.slate} strokeWidth={7} />
      <rect x={54} y={96} width={88} height={8} fill={C.white} opacity={0.4} />
      <path d="M138 110 a32 32 0 0 1 64 0 z" fill={C.sun} />
      <rect x={132} y={110} width={76} height={12} rx={6} fill={C.amber} />
    </>
  ),
  especially: () => (
    <>
      <Star cx={62} cy={86} r={14} fill={C.coralLight} />
      <Star cx={178} cy={86} r={14} fill={C.coralLight} />
      <Star cx={120} cy={74} r={38} fill={C.coral} />
      <Sparkle cx={120} cy={74} r={12} fill={C.white} />
    </>
  ),
  excellent: () => (
    <>
      <polygon points="96,94 84,142 114,128 120,142 126,128 156,142 144,94" fill={C.blue} />
      <circle cx={120} cy={68} r={38} fill={C.sun} />
      <Star cx={120} cy={68} r={20} fill={C.amber} />
      <Sparkle cx={56} cy={44} r={8} fill={C.coral} />
      <Sparkle cx={184} cy={46} r={8} fill={C.mint} />
    </>
  ),
  explanation: () => (
    <>
      <Bulb cx={76} cy={74} s={0.95} />
      <ArrowR x={100} y={74} len={30} fill={C.violet} h={8} />
      <rect x={138} y={40} width={58} height={22} rx={7} fill={C.blue} />
      <rect x={138} y={70} width={58} height={22} rx={7} fill={C.mint} />
      <rect x={138} y={100} width={58} height={22} rx={7} fill={C.amber} />
    </>
  ),
  familiar: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={78} y={34} width={84} height={98} rx={10} fill={C.sun} />
      <rect x={92} y={48} width={56} height={84} rx={6} fill={C.amber} />
      <circle cx={136} cy={92} r={6} fill={C.white} />
      <Heart cx={176} cy={46} s={0.75} fill={C.coral} />
    </>
  ),
  foreign: () => (
    <>
      <Globe cx={138} cy={82} r={44} />
      <Book x={46} y={48} w={58} h={76} cover={C.navy} spine={C.ink} />
      <circle cx={80} cy={84} r={12} fill={C.sun} />
    </>
  ),
  forty: () => (
    <>
      <rect x={54} y={36} width={132} height={88} rx={22} fill={C.sun} />
      <text x={120} y={98} textAnchor="middle" fontFamily="Fredoka, Nunito, sans-serif" fontSize="54" fontWeight="700" fill={C.brown}>40</text>
    </>
  ),
  frequently: () => (
    <>
      <Clock cx={120} cy={80} r={34} rim={C.blue} hr={0} min={120} />
      <path d="M120 26 A54 54 0 1 1 68 94" stroke={C.mint} strokeWidth={8} strokeLinecap="round" fill="none" />
      <polygon points="58,92 78,86 72,108" fill={C.mint} />
    </>
  ),
  government: () => (
    <>
      <Ground y={132} fill={C.line} />
      <path d="M76 74 a44 40 0 0 1 88 0 z" fill={C.slate} />
      <rect x={116} y={22} width={8} height={18} rx={4} fill={C.amber} />
      <rect x={52} y={74} width={136} height={14} rx={4} fill={C.navy} />
      {[64, 92, 120, 148, 170].map((x) => (
        <rect key={x} x={x} y={88} width={12} height={38} rx={3} fill={C.white} />
      ))}
      <rect x={44} y={124} width={152} height={10} rx={4} fill={C.slate} />
    </>
  ),
  identity: () => (
    <>
      <rect x={52} y={38} width={136} height={86} rx={14} fill={C.white} />
      <circle cx={92} cy={72} r={16} fill={C.violet} />
      <path d="M68 112 a24 20 0 0 1 48 0 z" fill={C.violetMid} />
      <rect x={126} y={62} width={44} height={9} rx={4.5} fill={C.blueLight} />
      <rect x={126} y={80} width={34} height={8} rx={4} fill={C.soft} />
      <rect x={126} y={96} width={40} height={8} rx={4} fill={C.mintLight} />
    </>
  ),
  individual: () => (
    <>
      <Person cx={66} cy={82} shirt={C.line} hair={C.silver} legs={C.silver} scale={0.78} />
      <Person cx={174} cy={82} shirt={C.line} hair={C.silver} legs={C.silver} scale={0.78} />
      <Person cx={120} cy={74} shirt={C.blue} scale={1.08} />
      <Star cx={120} cy={28} r={9} fill={C.sun} />
    </>
  ),
  language: () => (
    <>
      <Bubble x={42} y={36} w={92} h={58} fill={C.blue} tail="left" />
      <Bubble x={106} y={66} w={92} h={58} fill={C.coral} tail="right" />
      <rect x={60} y={58} width={54} height={7} rx={3.5} fill={C.white} />
      <rect x={60} y={71} width={34} height={7} rx={3.5} fill={C.white} opacity={0.75} />
      <rect x={124} y={88} width={54} height={7} rx={3.5} fill={C.white} />
      <rect x={124} y={101} width={38} height={7} rx={3.5} fill={C.white} opacity={0.75} />
    </>
  ),
  leisure: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={48} y={48} width={10} height={84} rx={5} fill={C.wood} />
      <rect x={182} y={48} width={10} height={84} rx={5} fill={C.wood} />
      <path d="M54 68 Q120 124 186 68 Q120 96 54 68 Z" fill={C.coral} />
      <circle cx={120} cy={36} r={16} fill={C.sun} />
    </>
  ),
  lightning: () => (
    <>
      <Cloud x={120} y={56} s={1.9} fill={C.slate} />
      <polygon points="128,74 102,110 122,110 108,144 148,96 126,96" fill={C.sun} />
    </>
  ),
  muscle: () => (
    <>
      <path d="M58 118 L58 76 a18 18 0 0 1 36 0 v18 h24 c18-24 54-16 58 14 c4 22-14 34-40 34 H78 a20 20 0 0 1-20-24z" fill={C.coral} />
      <circle cx={76} cy={58} r={16} fill={C.amber} />
      <path d="M126 94 c12-10 28-8 34 4" stroke={C.white} strokeWidth={5} strokeLinecap="round" fill="none" />
    </>
  ),
  neighbour: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <House x={72} y={88} wall={C.white} roof={C.blue} door={C.amber} s={0.92} />
      <House x={168} y={88} wall={C.white} roof={C.coral} door={C.mint} s={0.92} />
      <rect x={115} y={106} width={10} height={26} rx={3} fill={C.wood} />
    </>
  ),
  occupy: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={44} y={80} width={38} height={46} rx={8} fill={C.blueLight} />
      <rect x={158} y={80} width={38} height={46} rx={8} fill={C.blueLight} />
      <rect x={96} y={76} width={48} height={50} rx={10} fill={C.mint} />
      <Person cx={120} cy={62} shirt={C.coral} scale={0.85} />
    </>
  ),
  occur: () => (
    <>
      <line x1={38} y1={84} x2={202} y2={84} stroke={C.line} strokeWidth={10} strokeLinecap="round" />
      <circle cx={62} cy={84} r={10} fill={C.silver} />
      <circle cx={178} cy={84} r={10} fill={C.silver} />
      <circle cx={120} cy={84} r={24} fill={C.orange} />
      <Sparkle cx={120} cy={40} r={9} fill={C.sun} />
    </>
  ),
  persuade: () => (
    <>
      <Person cx={78} cy={82} shirt={C.violet} scale={0.98} />
      <ArrowR x={108} y={78} len={56} fill={C.violetMid} h={10} />
      <Check cx={180} cy={78} r={22} bg={C.mint} />
    </>
  ),
  physical: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={108} y={96} width={46} height={10} rx={5} fill={C.coral} />
      <rect x={112} y={106} width={8} height={26} rx={4} fill={C.slate} />
      <rect x={142} y={106} width={8} height={26} rx={4} fill={C.slate} />
      <circle cx={102} cy={46} r={12} fill={C.blue} />
      <path d="M84 82 L106 60 L128 74 L144 62 M106 60 L100 84 L126 90" stroke={C.blue} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  programme: () => (
    <>
      <rect x={58} y={30} width={124} height={100} rx={14} fill={C.white} />
      <rect x={76} y={48} width={88} height={14} rx={5} fill={C.coral} />
      <rect x={76} y={72} width={22} height={12} rx={4} fill={C.blue} />
      <rect x={106} y={72} width={58} height={12} rx={4} fill={C.soft} />
      <rect x={76} y={94} width={22} height={12} rx={4} fill={C.mint} />
      <rect x={106} y={94} width={50} height={12} rx={4} fill={C.soft} />
    </>
  ),
  recognise: () => (
    <>
      <path d="M68 58 V38 H88 M152 38 H172 V58 M172 102 V122 H152 M88 122 H68 V102" stroke={C.blue} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={120} cy={80} r={30} fill={C.skin} />
      <circle cx={110} cy={76} r={4} fill={C.ink} />
      <circle cx={130} cy={76} r={4} fill={C.ink} />
      <path d="M108 90 q12 10 24 0" stroke={C.ink} strokeWidth={4} strokeLinecap="round" fill="none" />
    </>
  ),
  restaurant: () => (
    <>
      <Ground y={120} fill={C.slate} />
      <path d="M68 114 a52 50 0 0 1 104 0 z" fill={C.silver} />
      <circle cx={120} cy={58} r={9} fill={C.amber} />
      <rect x={42} y={56} width={7} height={58} rx={3.5} fill={C.coral} />
      <rect x={191} y={56} width={7} height={58} rx={3.5} fill={C.coral} />
    </>
  ),
  rhyme: () => (
    <>
      <rect x={68} y={42} width={10} height={64} rx={5} fill={C.violet} />
      <circle cx={60} cy={106} r={16} fill={C.violet} />
      <rect x={122} y={42} width={10} height={64} rx={5} fill={C.coral} />
      <circle cx={114} cy={106} r={16} fill={C.coral} />
      <rect x={68} y={42} width={64} height={14} rx={6} fill={C.violet} />
      <Sparkle cx={166} cy={52} r={8} fill={C.sun} />
      <Sparkle cx={178} cy={88} r={6} fill={C.mint} />
    </>
  ),
  shoulder: () => (
    <>
      <rect x={106} y={32} width={28} height={30} rx={12} fill={C.skin} />
      <path d="M62 128 V90 c0-22 18-32 42-32 h32 c24 0 42 10 42 32 v38 z" fill={C.blue} />
      <circle cx={72} cy={78} r={18} fill="none" stroke={C.sun} strokeWidth={7} />
    </>
  ),
  signature: () => (
    <>
      <rect x={42} y={108} width={156} height={6} rx={3} fill={C.line} />
      <path d="M48 96 c12-26 24 12 38-8 c10-16 20 12 36-4" stroke={C.blue} strokeWidth={6} strokeLinecap="round" fill="none" />
      <g transform="rotate(-38 156 64)">
        <rect x={148} y={24} width={16} height={66} rx={5} fill={C.ink} />
        <polygon points="148,90 164,90 156,112" fill={C.amber} />
      </g>
    </>
  ),
  soldier: () => (
    <>
      <Ground y={134} fill={C.mintLight} />
      <rect x={96} y={78} width={48} height={54} rx={12} fill={C.forest} />
      <circle cx={120} cy={62} r={18} fill={C.skin} />
      <path d="M96 58 a24 24 0 0 1 48 0 z" fill={C.forest} />
      <rect x={92} y={56} width={56} height={8} rx={4} fill={C.slate} />
      <rect x={96} y={102} width={48} height={8} rx={4} fill={C.amber} />
    </>
  ),
  stomach: () => (
    <>
      <rect x={76} y={26} width={88} height={110} rx={38} fill={C.skin} />
      <path d="M108 58 c26-4 38 18 28 38 c-8 16-36 16-38 0 c-2-14 14-12 10-38 z" fill={C.coral} />
    </>
  ),
  suggest: () => (
    <>
      <Bubble x={56} y={28} w={128} h={86} fill={C.white} tail="left" />
      <Bulb cx={120} cy={70} s={1.05} />
    </>
  ),
  symbol: () => (
    <>
      <polygon points="62,48 92,108 32,108" fill={C.coral} />
      <circle cx={120} cy={78} r={30} fill={C.blue} />
      <Star cx={178} cy={78} r={30} fill={C.sun} />
    </>
  ),
  system: () => (
    <>
      <circle cx={96} cy={74} r={28} fill={C.blue} />
      <circle cx={96} cy={74} r={11} fill={C.white} />
      <circle cx={148} cy={96} r={24} fill={C.mint} />
      <circle cx={148} cy={96} r={9} fill={C.white} />
      <circle cx={142} cy={46} r={16} fill={C.amber} />
      <circle cx={142} cy={46} r={6} fill={C.white} />
    </>
  ),
  variety: () => (
    <>
      <rect x={54} y={38} width={40} height={38} rx={10} fill={C.coral} />
      <circle cx={120} cy={57} r={19} fill={C.sun} />
      <polygon points="166,38 188,76 144,76" fill={C.blue} />
      <rect x={54} y={90} width={40} height={34} rx={17} fill={C.mint} />
      <polygon points="120,86 142,107 120,128 98,107" fill={C.violet} />
      <rect x={146} y={90} width={40} height={34} rx={8} fill={C.orange} />
    </>
  ),
  vegetable: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <polygon points="72,62 94,128 50,128" fill={C.orange} transform="rotate(155 72 95)" />
      <rect x={68} y={40} width={8} height={24} rx={4} fill={C.leaf} />
      <rect x={128} y={88} width={16} height={44} rx={6} fill={C.mint} />
      <circle cx={120} cy={74} r={20} fill={C.forest} />
      <circle cx={150} cy={74} r={20} fill={C.forest} />
      <circle cx={136} cy={58} r={22} fill={C.leaf} />
      <ellipse cx={182} cy={104} rx={18} ry={28} fill={C.sage} transform="rotate(24 182 104)" />
    </>
  ),
  vehicle: () => (
    <>
      <Ground y={128} fill={C.slate} />
      <path d="M58 92 L78 58 H156 L180 92 Z" fill={C.coral} />
      <rect x={44} y={88} width={152} height={30} rx={12} fill={C.coral} />
      <rect x={84} y={66} width={30} height={20} rx={5} fill={C.blueLight} />
      <rect x={122} y={66} width={30} height={20} rx={5} fill={C.blueLight} />
      <circle cx={82} cy={118} r={16} fill={C.ink} />
      <circle cx={82} cy={118} r={7} fill={C.soft} />
      <circle cx={158} cy={118} r={16} fill={C.ink} />
      <circle cx={158} cy={118} r={7} fill={C.soft} />
    </>
  ),
};
