export interface PriceTagSpec {
  item: string;
  price: string;
  paid: string;
  variant?: "counter" | "receipt";
}

export function parsePaidPence(raw: string): number | null {
  const clean = raw.trim().replace(/\s+/g, "");
  const poundMatch = /^£(\d+)(?:\.(\d{1,2}))?$/.exec(clean);
  if (poundMatch) {
    const pounds = Number(poundMatch[1]);
    const penceStr = (poundMatch[2] ?? "").padEnd(2, "0");
    return pounds * 100 + (penceStr ? Number(penceStr) : 0);
  }
  const penceMatch = /^(\d+)p$/i.exec(clean);
  if (penceMatch) return Number(penceMatch[1]);
  return null;
}

function regularPolygonPoints(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  startDeg = -90
): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i += 1) {
    const rad = ((startDeg + (i * 360) / sides) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(rad)).toFixed(2)},${(cy + r * Math.sin(rad)).toFixed(2)}`);
  }
  return pts.join(" ");
}

function ShopItemIllustration({ item, cx, cy }: { item: string; cx: number; cy: number }) {
  const key = item.toLowerCase();

  if (key.includes("sweet")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        {/* Tied sweet bag top */}
        <path d="M-8 -12 L-13 -24 Q0 -20 13 -24 L8 -12 Z" fill="#FDE68A" stroke="#D97706" strokeWidth={1.8} strokeLinejoin="round" />
        {/* Bag body */}
        <rect x={-19} y={-11} width={38} height={32} rx={9} fill="#FEF3C7" stroke="#D97706" strokeWidth={2} />
        {/* Red ribbon tie */}
        <path d="M-9 -11 H9" stroke="#E11D48" strokeWidth={3.2} strokeLinecap="round" />
        {/* Colourful sweets inside */}
        <circle cx={-8} cy={1} r={5} fill="#EC4899" />
        <circle cx={4} cy={-1} r={5} fill="#38BDF8" />
        <circle cx={-1} cy={11} r={5} fill="#10B981" />
        <circle cx={10} cy={10} r={4.5} fill="#F97316" />
        <circle cx={-10} cy={12} r={4.2} fill="#A855F7" />
      </g>
    );
  }

  if (key.includes("choc")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        {/* Chocolate bar peeking out */}
        <rect x={-18} y={-21} width={36} height={24} rx={3} fill="#78350F" stroke="#451A03" strokeWidth={2} />
        <line x1={-6} y1={-21} x2={-6} y2={3} stroke="#92400E" strokeWidth={1.8} />
        <line x1={6} y1={-21} x2={6} y2={3} stroke="#92400E" strokeWidth={1.8} />
        <line x1={-18} y1={-10} x2={18} y2={-10} stroke="#92400E" strokeWidth={1.8} />
        {/* Gold foil trim */}
        <path d="M-19 0 L-13 -3 L-6 1 L0 -3 L6 1 L13 -3 L19 0 V5 H-19 Z" fill="#FDE047" stroke="#CA8A04" strokeWidth={1.3} strokeLinejoin="round" />
        {/* Purple wrapper */}
        <rect x={-19} y={3} width={38} height={19} rx={3} fill="#7C3AED" stroke="#5B21B6" strokeWidth={2} />
        <rect x={-11} y={9} width={22} height={7} rx={2} fill="#DDD6FE" />
      </g>
    );
  }

  if (key.includes("flower")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        {/* Stems */}
        <path d="M-10 -2 L-2 19 M0 -6 L0 20 M10 -2 L2 19" stroke="#16A34A" strokeWidth={2.8} strokeLinecap="round" />
        <ellipse cx={-7} cy={10} rx={5} ry={3} transform="rotate(-30 -7 10)" fill="#22C55E" />
        <ellipse cx={7} cy={10} rx={5} ry={3} transform="rotate(30 7 10)" fill="#22C55E" />
        {/* Left flower (pink) */}
        <circle cx={-12} cy={-6} r={5.5} fill="#F472B6" />
        <circle cx={-12} cy={-6} r={2.5} fill="#FEF08A" />
        {/* Right flower (sky) */}
        <circle cx={12} cy={-6} r={5.5} fill="#FB7185" />
        <circle cx={12} cy={-6} r={2.5} fill="#FEF08A" />
        {/* Centre flower (yellow) */}
        <circle cx={0} cy={-12} r={6.5} fill="#FACC15" stroke="#CA8A04" strokeWidth={1.2} />
        <circle cx={0} cy={-12} r={2.8} fill="#F97316" />
        {/* Ribbon bow */}
        <rect x={-6} y={13} width={12} height={5} rx={2} fill="#EC4899" />
      </g>
    );
  }

  if (key.includes("toy")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        {/* Car roof */}
        <path d="M-14 -1 L-9 -14 H9 L14 -1 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth={2} strokeLinejoin="round" />
        {/* Windows */}
        <path d="M-10 -2 L-7 -10 H-1 V-2 Z" fill="#BAE6FD" />
        <path d="M1 -2 V-10 H7 L10 -2 Z" fill="#BAE6FD" />
        {/* Car body */}
        <rect x={-23} y={-2} width={46} height={15} rx={5} fill="#EF4444" stroke="#B91C1C" strokeWidth={2} />
        {/* Headlight */}
        <circle cx={19} cy={4} r={2.5} fill="#FEF08A" />
        {/* Wheels */}
        <circle cx={-12} cy={14} r={6.5} fill="#1E293B" />
        <circle cx={-12} cy={14} r={2.6} fill="#CBD5E1" />
        <circle cx={12} cy={14} r={6.5} fill="#1E293B" />
        <circle cx={12} cy={14} r={2.6} fill="#CBD5E1" />
      </g>
    );
  }

  if (key.includes("apple") || key.includes("snack")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <path d="M0 -13 C1 -18, 4 -21, 6 -22" stroke="#78350F" strokeWidth={2.5} strokeLinecap="round" fill="none" />
        <ellipse cx={7} cy={-16} rx={6.5} ry={3.5} transform="rotate(-25 7 -16)" fill="#22C55E" stroke="#15803D" strokeWidth={1.3} />
        <path
          d="M0 -11 C-9 -17, -20 -9, -18 4 C-16 16, -6 21, 0 17 C6 21, 16 16, 18 4 C20 -9, 9 -17, 0 -11 Z"
          fill="#EF4444"
          stroke="#B91C1C"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <ellipse cx={-8} cy={-2} rx={3} ry={5.5} transform="rotate(16 -8 -2)" fill="#FCA5A5" opacity={0.75} />
      </g>
    );
  }

  if (key.includes("football") || key.includes("ball")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <circle cx={0} cy={0} r={19} fill="#FFFFFF" stroke="#1E293B" strokeWidth={2.4} />
        <polygon points={regularPolygonPoints(0, 0, 7, 5, -90)} fill="#1E293B" />
        <path d="M0 -7 V-18 M6.6 -2 L17 -6 M4.1 6 L11 15 M-4.1 6 L-11 15 M-6.6 -2 L-17 -6" stroke="#1E293B" strokeWidth={2} />
      </g>
    );
  }

  if (key.includes("sticker")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-18} y={-20} width={36} height={40} rx={5} fill="#FFFFFF" stroke="#64748B" strokeWidth={2} />
        {/* Star sticker */}
        <polygon
          points="0,-13 2.5,-7 9,-7 4,-3 6,3 0,-1 -6,3 -4,-3 -9,-7 -2.5,-7"
          fill="#FACC15"
          stroke="#CA8A04"
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
        {/* Heart / circle stickers */}
        <circle cx={-8} cy={11} r={5} fill="#FB7185" />
        <circle cx={8} cy={11} r={5} fill="#38BDF8" />
      </g>
    );
  }

  if (key.includes("bottle")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-6} y={-22} width={12} height={7} rx={2} fill="#0369A1" />
        <rect x={-11} y={-15} width={22} height={35} rx={6} fill="#38BDF8" stroke="#0284C7" strokeWidth={2} />
        <rect x={-11} y={-2} width={22} height={10} fill="#E0F2FE" />
        <line x1={-6} y1={-10} x2={-6} y2={14} stroke="#BAE6FD" strokeWidth={2} strokeLinecap="round" />
      </g>
    );
  }

  if (key.includes("pencil case")) {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-23} y={-9} width={46} height={24} rx={8} fill="#14B8A6" stroke="#0F766E" strokeWidth={2} />
        <line x1={-19} y1={-1} x2={19} y2={-1} stroke="#CCFBF1" strokeWidth={2.2} strokeDasharray="4 2" />
        <circle cx={17} cy={-1} r={3} fill="#FACC15" />
        <rect x={-12} y={5} width={24} height={4} rx={2} fill="#0D9488" />
      </g>
    );
  }

  if (key.includes("pencil")) {
    return (
      <g transform={`translate(${cx}, ${cy}) rotate(-32)`}>
        <rect x={-22} y={-6} width={34} height={12} rx={1.5} fill="#FACC15" stroke="#A16207" strokeWidth={1.8} />
        <rect x={-27} y={-6} width={7} height={12} rx={2} fill="#F472B6" stroke="#BE185D" strokeWidth={1.6} />
        <polygon points="12,-6 24,0 12,6" fill="#FDE68A" stroke="#A16207" strokeWidth={1.8} strokeLinejoin="round" />
        <polygon points="20,-2 24,0 20,2" fill="#1E293B" />
      </g>
    );
  }

  if (key.includes("book") || key.includes("comic")) {
    const cover = key.includes("comic") ? "#F97316" : "#2563EB";
    const spine = key.includes("comic") ? "#C2410C" : "#1D4ED8";
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <rect x={-17} y={-19} width={34} height={38} rx={4} fill={cover} stroke={spine} strokeWidth={2.2} />
        <rect x={-17} y={-19} width={8} height={38} rx={2} fill={spine} />
        <rect x={-4} y={-10} width={16} height={10} rx={2} fill="#FEF08A" />
        <line x1={-3} y1={7} x2={11} y2={7} stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
      </g>
    );
  }

  // Fallback shopping basket
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <path d="M-12 -4 L-6 -16 M12 -4 L6 -16" stroke="#475569" strokeWidth={2.8} strokeLinecap="round" />
      <path d="M-20 -4 H20 L15 17 H-15 Z" fill="#F59E0B" stroke="#B45309" strokeWidth={2} strokeLinejoin="round" />
      <line x1={-10} y1={1} x2={-8} y2={13} stroke="#FEF3C7" strokeWidth={2} />
      <line x1={0} y1={1} x2={0} y2={13} stroke="#FEF3C7" strokeWidth={2} />
      <line x1={10} y1={1} x2={8} y2={13} stroke="#FEF3C7" strokeWidth={2} />
    </g>
  );
}

function PaidMoneyGraphic({ paid, cx, cy }: { paid: string; cx: number; cy: number }) {
  const pence = parsePaidPence(paid);

  if (pence === 20 || pence === 50) {
    const outer = regularPolygonPoints(cx, cy, 29, 7, -90);
    const inner = regularPolygonPoints(cx, cy, 25, 7, -90);
    return (
      <g>
        <polygon points={outer} fill="#CBD5E1" stroke="#64748B" strokeWidth={2.5} strokeLinejoin="round" />
        <polygon points={inner} fill="none" stroke="#F8FAFC" strokeWidth={1.2} strokeLinejoin="round" />
        <text
          x={cx}
          y={cy + 1}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={15}
          fontWeight={900}
          fill="#0F172A"
        >
          {paid}
        </text>
      </g>
    );
  }

  if (pence === 100) {
    const outer = regularPolygonPoints(cx, cy, 31, 12, -90);
    return (
      <g>
        <polygon points={outer} fill="#EAB308" stroke="#A16207" strokeWidth={2.6} strokeLinejoin="round" />
        <circle cx={cx} cy={cy} r={21} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.5} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={18}
          fontWeight={900}
          fill="#0F172A"
        >
          £1
        </text>
      </g>
    );
  }

  if (pence === 200) {
    return (
      <g>
        <circle cx={cx} cy={cy} r={31} fill="#EAB308" stroke="#A16207" strokeWidth={2.6} />
        <circle cx={cx} cy={cy} r={21} fill="#E2E8F0" stroke="#94A3B8" strokeWidth={1.5} />
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={18}
          fontWeight={900}
          fill="#0F172A"
        >
          £2
        </text>
      </g>
    );
  }

  if (pence === 500 || pence === 1000) {
    const isTen = pence === 1000;
    const fill = isTen ? "#FEF3C7" : "#CCFBF1";
    const stroke = isTen ? "#B45309" : "#0F766E";
    const innerStroke = isTen ? "#F59E0B" : "#14B8A6";
    const winFill = isTen ? "#FDE68A" : "#99F6E4";
    const textFill = isTen ? "#92400E" : "#115E59";
    const x = cx - 40;
    const y = cy - 23;
    return (
      <g>
        <rect x={x} y={y} width={80} height={46} rx={6} fill={fill} stroke={stroke} strokeWidth={2.4} />
        <rect
          x={x + 4}
          y={y + 4}
          width={72}
          height={38}
          rx={3.5}
          fill="none"
          stroke={innerStroke}
          strokeWidth={1.1}
          strokeDasharray="3 2"
        />
        <rect x={x + 56} y={y + 9} width={15} height={28} rx={2.5} fill={winFill} stroke={innerStroke} strokeWidth={1} />
        <text
          x={x + 30}
          y={cy + 1}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={19}
          fontWeight={900}
          fill={textFill}
        >
          {paid}
        </text>
      </g>
    );
  }

  return (
    <g>
      <rect x={cx - 36} y={cy - 24} width={72} height={48} rx={12} fill="#ECFDF5" stroke="#059669" strokeWidth={2.5} />
      <text
        x={cx}
        y={cy + 1}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={20}
        fontWeight={900}
        fill="#047857"
      >
        {paid}
      </text>
    </g>
  );
}

export function PriceTagSvg({
  item,
  price,
  paid,
  variant,
  compact = false,
}: PriceTagSpec & { compact?: boolean }) {
  const mode = variant ?? ((parsePaidPence(paid) ?? 100) >= 200 ? "receipt" : "counter");

  if (mode === "receipt") {
    return (
      <svg
        viewBox="0 0 240 162"
        className={`qm-visual-svg qm-money-svg${compact ? " qm-visual-svg--compact" : ""}`}
        role="img"
        aria-label={`Shop receipt: ${item} costs ${price}. You paid ${paid}. How much change?`}
      >
        <path
          d="M20 10 L30 16 L40 10 L50 16 L60 10 L70 16 L80 10 L90 16 L100 10 L110 16 L120 10 L130 16 L140 10 L150 16 L160 10 L170 16 L180 10 L190 16 L200 10 L210 16 L220 10 L220 150 L210 144 L200 150 L190 144 L180 150 L170 144 L160 150 L150 144 L140 150 L130 144 L120 150 L110 144 L100 150 L90 144 L80 150 L70 144 L60 150 L50 144 L40 150 L30 144 L20 150 Z"
          fill="#FFFFFF"
          stroke="#CBD5E1"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <text
          x={120}
          y={34}
          textAnchor="middle"
          fontSize={11.5}
          fontWeight={800}
          fill="#64748B"
          letterSpacing={1.2}
        >
          SHOP RECEIPT
        </text>
        <line x1={34} y1={46} x2={206} y2={46} stroke="#E2E8F0" strokeWidth={1.6} strokeDasharray="4 3" />

        <text x={36} y={71} fontSize={14} fontWeight={700} fill="#334155">
          {item}
        </text>
        <text x={204} y={71} textAnchor="end" fontSize={16} fontWeight={900} fill="#0F172A">
          {price}
        </text>

        <text x={36} y={97} fontSize={14} fontWeight={700} fill="#334155">
          You paid
        </text>
        <text x={204} y={97} textAnchor="end" fontSize={16} fontWeight={900} fill="#047857">
          {paid}
        </text>

        <line x1={34} y1={112} x2={206} y2={112} stroke="#CBD5E1" strokeWidth={1.8} />

        <text x={36} y={134} fontSize={14.5} fontWeight={900} fill="#1D4ED8">
          Change
        </text>
        <rect
          x={152}
          y={119}
          width={52}
          height={24}
          rx={7}
          fill="#EFF6FF"
          stroke="#3B82F6"
          strokeWidth={2}
          strokeDasharray="4 2.5"
        />
        <text
          x={178}
          y={131.5}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={15}
          fontWeight={900}
          fill="#1D4ED8"
        >
          ?
        </text>
      </svg>
    );
  }

  const displayLabel = item.length > 14 ? `${item.slice(0, 13)}…` : item;

  return (
    <svg
      viewBox="0 0 310 144"
      className={`qm-visual-svg qm-money-svg${compact ? " qm-visual-svg--compact" : ""}`}
      role="img"
      aria-label={`You pay ${paid} for ${item} costing ${price}. How much change?`}
    >
      <text x={56} y={18} textAnchor="middle" fontSize={11} fontWeight={800} fill="#047857" letterSpacing={0.5}>
        YOU PAY
      </text>
      <text x={268} y={18} textAnchor="middle" fontSize={11} fontWeight={800} fill="#1D4ED8" letterSpacing={0.5}>
        CHANGE
      </text>

      <PaidMoneyGraphic paid={paid} cx={56} cy={72} />

      <text x={108} y={72} textAnchor="middle" dominantBaseline="central" fontSize={23} fontWeight={900} fill="#64748B">
        −
      </text>

      <ShopItemIllustration item={item} cx={168} cy={52} />
      <rect x={130} y={82} width={76} height={30} rx={9} fill="#FFFBEB" stroke="#D97706" strokeWidth={2.2} />
      <text x={168} y={97.5} textAnchor="middle" dominantBaseline="central" fontSize={16.5} fontWeight={900} fill="#1E293B">
        {price}
      </text>
      <text x={168} y={125} textAnchor="middle" fontSize={10.5} fontWeight={800} fill="#64748B">
        {displayLabel}
      </text>

      <text x={222} y={72} textAnchor="middle" dominantBaseline="central" fontSize={23} fontWeight={900} fill="#64748B">
        =
      </text>

      <rect
        x={240}
        y={46}
        width={56}
        height={52}
        rx={12}
        fill="#EFF6FF"
        stroke="#3B82F6"
        strokeWidth={2.4}
        strokeDasharray="5 3"
      />
      <text x={268} y={72.5} textAnchor="middle" dominantBaseline="central" fontSize={24} fontWeight={900} fill="#1D4ED8">
        ?
      </text>

      <line x1={12} y1={136} x2={298} y2={136} stroke="#CBD5E1" strokeWidth={2.5} strokeLinecap="round" />
    </svg>
  );
}
