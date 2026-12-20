import type { ReactElement } from "react";
import { C } from "./palette";
import {
  ArrowR,
  Book,
  Bubble,
  Bulb,
  Calendar,
  Check,
  Clock,
  Cloud,
  Envelope,
  ExclaimGlyph,
  Globe,
  Ground,
  Heart,
  House,
  Magnifier,
  OpenBook,
  Person,
  QuestionGlyph,
  Shadow,
  Sparkle,
  Star,
  Waves,
} from "./primitives";

export const YEAR_3_ART: Record<string, () => ReactElement> = {
  accident: () => (
    <>
      <Ground y={124} fill="#FCD9BD" />
      <g transform="rotate(68 112 96)">
        <rect x={86} y={76} width={44} height={48} rx={8} fill={C.white} />
        <rect x={86} y={76} width={44} height={12} rx={5} fill={C.coral} />
        <path d="M130 88a11 11 0 0 1 0 22" stroke={C.coral} strokeWidth={7} fill="none" />
      </g>
      <path d="M134 114c16-2 28 2 44 4 8 1 12 6 8 10-8 6-46 5-56 0-5-3-4-12 4-14z" fill={C.blueMid} />
      <circle cx={186} cy={110} r={5} fill={C.blueMid} />
      <circle cx={172} cy={98} r={4} fill={C.blueMid} />
    </>
  ),
  actual: () => (
    <>
      <rect x={68} y={40} width={96} height={80} rx={12} fill={C.white} />
      <rect x={84} y={56} width={40} height={8} rx={4} fill={C.soft} />
      <rect x={84} y={74} width={64} height={8} rx={4} fill={C.soft} />
      <rect x={84} y={92} width={36} height={8} rx={4} fill={C.mintLight} />
      <Check cx={142} cy={88} r={22} bg={C.mint} />
      <Magnifier cx={138} cy={84} r={26} />
    </>
  ),
  address: () => (
    <>
      <Shadow cx={120} cy={126} rx={54} ry={6} />
      <Envelope cx={120} cy={80} w={116} h={74} fill={C.white} flap={C.blueLight} />
      <rect x={76} y={92} width={48} height={6} rx={3} fill={C.blueMid} />
      <rect x={76} y={103} width={36} height={5} rx={2.5} fill={C.line} />
      <rect x={144} y={56} width={22} height={24} rx={4} fill={C.coral} />
      <polygon points="148,70 155,63 162,70" fill={C.white} />
      <rect x={150} y={70} width={10} height={7} fill={C.white} />
    </>
  ),
  although: () => (
    <>
      <Ground y={128} fill={C.mintLight} />
      <circle cx={142} cy={64} r={28} fill={C.sun} />
      <Cloud x={100} y={78} s={1.4} fill={C.silver} />
      <rect x={86} y={98} width={5} height={14} rx={2.5} fill={C.blue} transform="rotate(14 86 98)" />
      <rect x={104} y={102} width={5} height={14} rx={2.5} fill={C.blue} transform="rotate(14 104 102)" />
      <Sparkle cx={170} cy={46} r={7} fill={C.amber} />
    </>
  ),
  answer: () => (
    <>
      <Bubble x={40} y={36} w={74} h={52} fill={C.blue} tail="left" />
      <QuestionGlyph cx={77} cy={62} s={0.95} fill={C.white} />
      <Bubble x={122} y={72} w={78} h={52} fill={C.mint} tail="right" />
      <Check cx={161} cy={98} r={17} bg={C.white} fg={C.mint} />
    </>
  ),
  appear: () => (
    <>
      <Cloud x={108} y={96} s={1.55} fill={C.white} />
      <Star cx={144} cy={56} r={26} fill={C.sun} />
      <Sparkle cx={176} cy={38} r={7} fill={C.violet} />
      <Sparkle cx={108} cy={44} r={5} fill={C.amber} />
      <Sparkle cx={178} cy={78} r={6} fill={C.mint} />
    </>
  ),
  arrive: () => (
    <>
      <Ground y={124} fill={C.silver} />
      <rect x={46} y={62} width={96} height={54} rx={14} fill={C.blue} />
      <rect x={60} y={74} width={22} height={20} rx={5} fill={C.blueLight} />
      <rect x={90} y={74} width={22} height={20} rx={5} fill={C.blueLight} />
      <rect x={120} y={74} width={16} height={20} rx={5} fill={C.sun} />
      <circle cx={68} cy={120} r={10} fill={C.ink} />
      <circle cx={120} cy={120} r={10} fill={C.ink} />
      <rect x={176} y={42} width={6} height={82} rx={3} fill={C.slate} />
      <polygon points="182,44 210,55 182,66" fill={C.coral} />
    </>
  ),
  believe: () => (
    <>
      <Shadow cx={120} cy={136} rx={38} ry={5} />
      <rect x={96} y={102} width={48} height={32} rx={14} fill={C.violet} />
      <circle cx={120} cy={80} r={24} fill={C.skin} />
      <path d="M96 78a24 24 0 0 1 48 0v-6a24 24 0 0 0-48 0z" fill={C.slate} />
      <path d="M111 86q9 8 18 0" stroke={C.ink} strokeWidth={3} strokeLinecap="round" fill="none" />
      <Heart cx={154} cy={44} s={0.75} fill={C.coral} />
      <Star cx={88} cy={42} r={11} fill={C.sun} />
    </>
  ),
  bicycle: () => (
    <>
      <Ground y={128} fill={C.blueLight} />
      <circle cx={78} cy={100} r={25} fill="none" stroke={C.ink} strokeWidth={7} />
      <circle cx={164} cy={100} r={25} fill="none" stroke={C.ink} strokeWidth={7} />
      <path d="M78 100 L108 66 L146 66 L164 100 M108 66 L116 100 L78 100 M116 100 L146 66" stroke={C.blue} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x={98} y={56} width={22} height={7} rx={3.5} fill={C.coral} />
      <path d="M140 54h16l8 46" stroke={C.slate} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx={78} cy={100} r={5} fill={C.blue} />
      <circle cx={164} cy={100} r={5} fill={C.blue} />
    </>
  ),
  breath: () => (
    <>
      <circle cx={88} cy={82} r={34} fill={C.skin} />
      <path d="M54 80a34 34 0 0 1 68 0v-8a34 34 0 0 0-68 0z" fill={C.slate} />
      <circle cx={102} cy={76} r={3} fill={C.ink} />
      <circle cx={116} cy={90} r={4} fill={C.coral} />
      <path d="M128 84h42c10 0 12-14 2-14" stroke={C.blueMid} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M128 96h52c10 0 12 14 2 14" stroke={C.mint} strokeWidth={6} strokeLinecap="round" fill="none" />
      <circle cx={194} cy={82} r={6} fill={C.white} />
    </>
  ),
  build: () => (
    <>
      <Ground y={130} fill={C.amberLight} />
      <rect x={68} y={96} width={52} height={34} rx={6} fill={C.blue} />
      <rect x={122} y={96} width={52} height={34} rx={6} fill={C.coral} />
      <rect x={95} y={62} width={52} height={34} rx={6} fill={C.sun} />
      <rect x={108} y={32} width={26} height={30} rx={5} fill={C.mint} />
      <circle cx={84} cy={113} r={4} fill={C.white} opacity={0.5} />
      <circle cx={138} cy={113} r={4} fill={C.white} opacity={0.5} />
      <circle cx={121} cy={79} r={4} fill={C.white} opacity={0.6} />
    </>
  ),
  caught: () => (
    <>
      <path d="M58 64l34 10" stroke={C.coralLight} strokeWidth={5} strokeLinecap="round" strokeDasharray="6 7" />
      <circle cx={126} cy={78} r={22} fill={C.coral} />
      <path d="M110 66c8 8 8 16 0 24" stroke={C.white} strokeWidth={3} fill="none" />
      <path d="M142 66c-8 8-8 16 0 24" stroke={C.white} strokeWidth={3} fill="none" />
      <rect x={132} y={60} width={34} height={58} rx={17} fill={C.amber} />
      <rect x={122} y={84} width={22} height={34} rx={11} fill={C.brown} transform="rotate(-18 122 84)" />
    </>
  ),
  centre: () => (
    <>
      <Shadow cx={120} cy={136} rx={42} ry={5} />
      <circle cx={120} cy={78} r={54} fill={C.coral} />
      <circle cx={120} cy={78} r={38} fill={C.white} />
      <circle cx={120} cy={78} r={22} fill={C.coral} />
      <circle cx={120} cy={78} r={9} fill={C.sun} />
    </>
  ),
  century: () => (
    <>
      <rect x={54} y={36} width={132} height={88} rx={22} fill={C.amber} />
      <rect x={64} y={46} width={112} height={68} rx={15} fill={C.white} />
      <text x={120} y={96} textAnchor="middle" fontFamily="Fredoka, Nunito, sans-serif" fontSize="46" fontWeight="700" fill={C.brown}>100</text>
      <Sparkle cx={42} cy={46} r={7} fill={C.coral} />
      <Sparkle cx={198} cy={112} r={8} fill={C.blue} />
    </>
  ),
  circle: () => (
    <>
      <circle cx={120} cy={80} r={52} fill={C.blue} />
      <circle cx={120} cy={80} r={34} fill={C.white} />
      <line x1={120} y1={80} x2={154} y2={80} stroke={C.coral} strokeWidth={5} strokeLinecap="round" />
      <circle cx={120} cy={80} r={7} fill={C.coral} />
    </>
  ),
  decide: () => (
    <>
      <Ground y={130} fill={C.amberLight} />
      <rect x={115} y={34} width={10} height={96} rx={5} fill={C.wood} />
      <path d="M56 50h58v22H56l-14-11z" fill={C.line} />
      <path d="M126 76h58l14 11-14 11h-58z" fill={C.mint} />
      <Check cx={154} cy={87} r={9} bg={C.white} fg={C.mint} />
    </>
  ),
  describe: () => (
    <>
      <rect x={60} y={32} width={88} height={100} rx={12} fill={C.white} />
      <rect x={76} y={48} width={56} height={7} rx={3.5} fill={C.blueLight} />
      <rect x={76} y={64} width={44} height={7} rx={3.5} fill={C.soft} />
      <circle cx={84} cy={92} r={9} fill={C.coral} />
      <rect x={101} y={83} width={18} height={18} rx={4} fill={C.sun} />
      <polygon points="134,83 144,101 124,101" fill={C.mint} />
      <g transform="rotate(-35 168 88)">
        <rect x={156} y={50} width={18} height={64} rx={4} fill={C.amber} />
        <polygon points="156,114 174,114 165,130" fill={C.skin} />
        <rect x={156} y={44} width={18} height={12} rx={4} fill={C.coral} />
      </g>
    </>
  ),
  different: () => (
    <>
      <Ground y={128} fill={C.violetLight} />
      <rect x={44} y={62} width={48} height={48} rx={10} fill={C.blue} />
      <polygon points="122,52 150,110 94,110" fill={C.sun} />
      <circle cx={178} cy={84} r={26} fill={C.coral} />
    </>
  ),
  early: () => (
    <>
      <path d="M28 118 Q120 72 212 118 Z" fill={C.mint} />
      <circle cx={120} cy={98} r={34} fill={C.orange} />
      <path d="M28 114 Q120 90 212 114 L212 136 L28 136 Z" fill={C.forest} />
      <Clock cx={182} cy={56} r={24} rim={C.coral} hr={210} min={0} />
      <rect x={117} y={42} width={6} height={14} rx={3} fill={C.sun} />
      <rect x={80} y={56} width={6} height={14} rx={3} fill={C.sun} transform="rotate(-40 80 56)" />
    </>
  ),
  earth: () => (
    <>
      <Sparkle cx={52} cy={44} r={6} fill={C.sun} />
      <Sparkle cx={190} cy={52} r={8} fill={C.violet} />
      <circle cx={188} cy={112} r={4} fill={C.blueMid} />
      <Globe cx={120} cy={80} r={52} />
    </>
  ),
  eighth: () => (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <circle key={i} cx={44 + i * 22} cy={88} r={8} fill={C.mintLight} />
      ))}
      <circle cx={196} cy={84} r={22} fill={C.mint} />
      <text x={196} y={91} textAnchor="middle" fontFamily="Fredoka, sans-serif" fontSize="22" fontWeight="700" fill={C.white}>8</text>
      <Star cx={196} cy={44} r={10} fill={C.sun} />
    </>
  ),
  enough: () => (
    <>
      <rect x={80} y={36} width={78} height={92} rx={12} fill={C.white} />
      <path d="M88 68h62v48a8 8 0 0 1-8 8H96a8 8 0 0 1-8-8z" fill={C.amber} />
      <path d="M158 54h16a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12h-16" stroke={C.silver} strokeWidth={8} fill="none" />
      <line x1={74} y1={68} x2={164} y2={68} stroke={C.mint} strokeWidth={6} strokeLinecap="round" />
      <Check cx={176} cy={48} r={14} bg={C.mint} />
    </>
  ),
  famous: () => (
    <>
      <Sparkle cx={56} cy={48} r={8} fill={C.amber} />
      <Sparkle cx={184} cy={44} r={9} fill={C.coral} />
      <Star cx={120} cy={72} r={42} fill={C.sun} />
      <path d="M44 122 Q120 144 196 122" stroke={C.coral} strokeWidth={8} strokeLinecap="round" fill="none" />
      <rect x={40} y={108} width={10} height={26} rx={4} fill={C.amber} />
      <rect x={190} y={108} width={10} height={26} rx={4} fill={C.amber} />
    </>
  ),
  February: () => (
    <>
      <Calendar cx={120} cy={80} top={C.coral}>
        <Heart cx={120} cy={100} s={0.78} fill={C.coral} />
      </Calendar>
      <Sparkle cx={52} cy={52} r={7} fill={C.blueMid} />
      <Sparkle cx={188} cy={62} r={6} fill={C.blueMid} />
      <circle cx={60} cy={104} r={5} fill={C.white} />
      <circle cx={182} cy={108} r={6} fill={C.white} />
    </>
  ),
  forward: () => (
    <>
      <ArrowR x={44} y={80} len={44} fill={C.blueLight} h={14} />
      <ArrowR x={94} y={80} len={48} fill={C.blueMid} h={16} />
      <ArrowR x={148} y={80} len={52} fill={C.blue} h={18} />
    </>
  ),
  fruit: () => (
    <>
      <Ground y={128} fill={C.mintLight} />
      <circle cx={88} cy={92} r={28} fill={C.coral} />
      <rect x={85} y={54} width={6} height={14} rx={3} fill={C.brown} />
      <ellipse cx={100} cy={60} rx={10} ry={5} fill={C.leaf} transform="rotate(-25 100 60)" />
      <ellipse cx={142} cy={96} rx={22} ry={26} fill={C.sun} />
      <ellipse cx={142} cy={70} rx={13} ry={15} fill={C.sun} />
      <rect x={139} y={48} width={6} height={12} rx={3} fill={C.brown} />
      <circle cx={176} cy={106} r={9} fill={C.violet} />
      <circle cx={190} cy={106} r={9} fill={C.violet} />
      <circle cx={183} cy={93} r={9} fill={C.violetMid} />
    </>
  ),
  group: () => (
    <>
      <circle cx={120} cy={82} r={56} fill={C.violetLight} />
      <Person cx={78} cy={78} shirt={C.blue} scale={0.78} />
      <Person cx={106} cy={74} shirt={C.coral} scale={0.85} />
      <Person cx={136} cy={74} shirt={C.mint} scale={0.85} />
      <Person cx={164} cy={78} shirt={C.amber} scale={0.78} />
    </>
  ),
  heard: () => (
    <>
      <path d="M98 42c-28 0-34 32-20 52 8 11 4 28 22 28 14 0 18-12 10-20-6-6-2-14 4-20 14-14 8-40-16-40z" fill={C.skinWarm} />
      <circle cx={96} cy={80} r={11} fill={C.skin} />
      <path d="M132 58a24 24 0 0 1 0 44" stroke={C.blue} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M150 44a40 40 0 0 1 0 72" stroke={C.blueMid} strokeWidth={6} strokeLinecap="round" fill="none" />
      <path d="M168 32a54 54 0 0 1 0 96" stroke={C.mint} strokeWidth={6} strokeLinecap="round" fill="none" />
    </>
  ),
  heart: () => (
    <>
      <Heart cx={120} cy={80} s={2.35} fill={C.coral} />
      <path d="M72 80h26l9-18 12 34 10-24 8 8h31" stroke={C.white} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </>
  ),
  height: () => (
    <>
      <Ground y={132} fill={C.mintLight} />
      <rect x={68} y={24} width={22} height={108} rx={6} fill={C.sun} />
      {[36, 52, 68, 84, 100, 116].map((y) => (
        <rect key={y} x={68} y={y} width={y % 32 === 4 ? 14 : 9} height={4} rx={2} fill={C.brown} />
      ))}
      <rect x={142} y={98} width={12} height={34} rx={4} fill={C.wood} />
      <circle cx={148} cy={70} r={30} fill={C.mint} />
      <line x1={96} y1={40} x2={152} y2={40} stroke={C.coral} strokeWidth={4} strokeDasharray="6 5" />
    </>
  ),
  history: () => (
    <>
      <Ground y={132} fill="#F3D5B5" />
      <rect x={54} y={48} width={24} height={84} rx={4} fill={C.cream} />
      <rect x={46} y={42} width={40} height={12} rx={4} fill={C.soft} />
      <rect x={46} y={122} width={40} height={10} rx={3} fill={C.soft} />
      <rect x={108} y={36} width={78} height={86} rx={10} fill="#FDE68A" />
      <rect x={98} y={30} width={98} height={16} rx={8} fill={C.amber} />
      <rect x={98} y={114} width={98} height={16} rx={8} fill={C.amber} />
      <rect x={122} y={60} width={48} height={6} rx={3} fill={C.brown} />
      <rect x={122} y={76} width={40} height={6} rx={3} fill={C.brown} />
      <rect x={122} y={92} width={46} height={6} rx={3} fill={C.brown} />
    </>
  ),
  island: () => (
    <>
      <circle cx={176} cy={42} r={18} fill={C.sun} />
      <ellipse cx={116} cy={112} rx={58} ry={22} fill={C.sand} />
      <path d="M108 98 Q106 68 122 54" stroke={C.wood} strokeWidth={10} strokeLinecap="round" fill="none" />
      <ellipse cx={102} cy={52} rx={24} ry={8} fill={C.leaf} transform="rotate(-18 102 52)" />
      <ellipse cx={142} cy={52} rx={24} ry={8} fill={C.mint} transform="rotate(20 142 52)" />
      <ellipse cx={124} cy={44} rx={18} ry={7} fill={C.leaf} transform="rotate(-65 124 44)" />
      <Waves y={116} fill={C.blue} />
    </>
  ),
  learn: () => (
    <>
      <Bulb cx={120} cy={44} s={0.95} />
      <Sparkle cx={86} cy={38} r={6} fill={C.amber} />
      <Sparkle cx={154} cy={38} r={6} fill={C.amber} />
      <OpenBook cx={120} cy={104} s={1.05} cover={C.mint} />
    </>
  ),
  length: () => (
    <>
      <line x1={38} y1={52} x2={38} y2={106} stroke={C.coral} strokeWidth={5} strokeLinecap="round" />
      <line x1={202} y1={52} x2={202} y2={106} stroke={C.coral} strokeWidth={5} strokeLinecap="round" />
      <rect x={38} y={66} width={164} height={36} rx={8} fill={C.sun} />
      {[56, 72, 88, 104, 120, 136, 152, 168, 184].map((x) => (
        <rect key={x} x={x} y={66} width={4} height={x % 32 === 8 ? 18 : 11} rx={2} fill={C.brown} />
      ))}
    </>
  ),
  library: () => (
    <>
      <rect x={44} y={70} width={152} height={10} rx={5} fill={C.wood} />
      <rect x={44} y={122} width={152} height={10} rx={5} fill={C.wood} />
      <Book x={56} y={24} w={22} h={46} cover={C.coral} spine={C.coral} />
      <Book x={82} y={30} w={20} h={40} cover={C.blue} spine={C.navy} />
      <Book x={106} y={20} w={24} h={50} cover={C.mint} spine={C.forest} />
      <Book x={136} y={28} w={20} h={42} cover={C.amber} spine={C.brown} />
      <Book x={160} y={24} w={22} h={46} cover={C.violet} spine={C.purple} />
      <Book x={60} y={78} w={22} h={44} cover={C.sun} spine={C.amber} />
      <Book x={86} y={84} w={26} h={38} cover={C.violet} spine={C.purple} />
      <Book x={118} y={74} w={22} h={48} cover={C.coral} spine={C.rose} />
      <Book x={144} y={80} w={24} h={42} cover={C.blue} spine={C.navy} />
    </>
  ),
  minute: () => (
    <>
      <rect x={106} y={24} width={28} height={10} rx={5} fill={C.slate} />
      <circle cx={120} cy={84} r={48} fill={C.slate} />
      <circle cx={120} cy={84} r={39} fill={C.white} />
      <path d="M120 84 L120 48 A36 36 0 0 1 151 66 Z" fill={C.mint} />
      <line x1={120} y1={84} x2={120} y2={52} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
      <circle cx={120} cy={84} r={5} fill={C.coral} />
    </>
  ),
  notice: () => (
    <>
      <rect x={68} y={32} width={104} height={96} rx={12} fill={C.white} />
      <circle cx={120} cy={38} r={9} fill={C.coral} />
      <rect x={86} y={58} width={68} height={8} rx={4} fill={C.blueLight} />
      <rect x={86} y={74} width={52} height={8} rx={4} fill={C.soft} />
      <ellipse cx={120} cy={104} rx={24} ry={12} fill={C.amberLight} />
      <circle cx={120} cy={104} r={7} fill={C.ink} />
    </>
  ),
  often: () => (
    <>
      <Calendar cx={120} cy={80} top={C.mint}>
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const on = (r + c) % 2 === 0 || (r === 1 && c === 0);
            return (
              <circle
                key={`${r}-${c}`}
                cx={18 + c * 20}
                cy={42 + r * 14}
                r={5.5}
                fill={on ? C.mint : C.soft}
              />
            );
          })
        )}
      </Calendar>
      <Sparkle cx={182} cy={46} r={7} fill={C.sun} />
    </>
  ),
  perhaps: () => (
    <>
      <circle cx={72} cy={118} r={8} fill={C.white} />
      <circle cx={88} cy={104} r={12} fill={C.white} />
      <Cloud x={128} y={68} s={1.9} fill={C.white} />
      <QuestionGlyph cx={128} cy={66} s={1.1} fill={C.violet} />
    </>
  ),
  popular: () => (
    <>
      <polygon points="98,98 86,140 112,128 120,140 128,128 154,140 142,98" fill={C.blue} />
      <circle cx={120} cy={72} r={38} fill={C.coral} />
      <Star cx={120} cy={72} r={22} fill={C.sun} />
      <Heart cx={60} cy={60} s={0.7} fill={C.rose} />
      <Heart cx={180} cy={60} s={0.7} fill={C.rose} />
    </>
  ),
  promise: () => (
    <>
      <rect x={44} y={68} width={66} height={24} rx={12} fill={C.blue} />
      <rect x={130} y={68} width={66} height={24} rx={12} fill={C.mint} />
      <circle cx={120} cy={80} r={22} fill={C.skin} />
      <Check cx={120} cy={80} r={18} bg={C.sun} fg={C.brown} />
      <Sparkle cx={120} cy={38} r={8} fill={C.coral} />
    </>
  ),
  quarter: () => (
    <>
      <circle cx={112} cy={86} r={46} fill={C.amber} />
      <path d="M112 86 L112 40 A46 46 0 0 1 158 86 Z" fill={PALETTE_BG_PEACH} />
      <g transform="translate(14 -14)">
        <path d="M112 86 L112 40 A46 46 0 0 1 158 86 Z" fill={C.coral} />
      </g>
    </>
  ),
  question: () => (
    <>
      <Bubble x={60} y={32} w={120} h={82} fill={C.blue} tail="left" />
      <QuestionGlyph cx={120} cy={72} s={1.5} fill={C.white} />
      <Sparkle cx={194} cy={40} r={7} fill={C.sun} />
    </>
  ),
  straight: () => (
    <>
      <rect x={34} y={84} width={172} height={24} rx={6} fill={C.amberLight} />
      {[50, 74, 98, 122, 146, 170, 194].map((x) => (
        <rect key={x} x={x} y={84} width={3.5} height={10} rx={1.5} fill={C.brown} />
      ))}
      <ArrowR x={34} y={62} len={172} fill={C.mint} h={10} />
    </>
  ),
  strange: () => (
    <>
      <Sparkle cx={56} cy={42} r={7} fill={C.violet} />
      <Sparkle cx={188} cy={112} r={6} fill={C.amber} />
      <ellipse cx={120} cy={86} rx={68} ry={16} fill="none" stroke={C.mint} strokeWidth={8} transform="rotate(-14 120 86)" />
      <circle cx={120} cy={82} r={34} fill={C.violet} />
      <circle cx={108} cy={74} r={7} fill={C.sun} />
      <circle cx={136} cy={90} r={5} fill={C.coral} />
    </>
  ),
  surprise: () => (
    <>
      <rect x={76} y={76} width={88} height={54} rx={10} fill={C.coral} />
      <rect x={112} y={76} width={16} height={54} fill={C.sun} />
      <rect x={70} y={54} width={100} height={18} rx={6} fill={C.rose} transform="rotate(-14 70 54)" />
      <Star cx={120} cy={38} r={14} fill={C.sun} />
      <Sparkle cx={72} cy={34} r={7} fill={C.blue} />
      <Sparkle cx={170} cy={42} r={8} fill={C.mint} />
    </>
  ),
  thought: () => (
    <>
      <circle cx={68} cy={126} r={7} fill={C.white} />
      <circle cx={84} cy={110} r={11} fill={C.white} />
      <Cloud x={128} y={68} s={1.95} fill={C.white} />
      <Bulb cx={128} cy={68} s={0.9} />
    </>
  ),
  through: () => (
    <>
      <path d="M88 128 V70 a32 32 0 0 1 64 0 v58 h-18 V72 a14 14 0 0 0-28 0 v56 z" fill={C.navy} />
      <ArrowR x={30} y={92} len={182} fill={C.coral} h={14} />
    </>
  ),
  weight: () => (
    <>
      <Ground y={132} fill={C.silver} />
      <rect x={114} y={54} width={12} height={78} rx={5} fill={C.slate} />
      <rect x={54} y={58} width={132} height={8} rx={4} fill={C.slate} transform="rotate(-7 120 62)" />
      <path d="M60 72 L46 106 H82 Z" fill={C.line} />
      <rect x={48} y={84} width={32} height={24} rx={6} fill={C.ink} />
      <path d="M174 56 L160 88 H196 Z" fill={C.line} />
      <ellipse cx={178} cy={80} rx={16} ry={6} fill={C.mint} transform="rotate(-18 178 80)" />
    </>
  ),
  women: () => (
    <>
      <Ground y={130} fill={C.coralLight} />
      <Person cx={72} cy={78} shirt={C.coral} hair={C.brown} legs={C.coral} scale={0.92} />
      <Person cx={120} cy={72} shirt={C.violet} hair={C.ink} legs={C.violet} scale={0.98} />
      <Person cx={168} cy={78} shirt={C.mint} hair={C.amber} legs={C.mint} scale={0.92} />
    </>
  ),
};

const PALETTE_BG_PEACH = "#FFEDE0";

// unused imports guard kept clean
void House;
void ExclaimGlyph;
