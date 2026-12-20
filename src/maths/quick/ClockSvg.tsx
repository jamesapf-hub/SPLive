interface ClockSvgProps {
  hours: number;
  minutes: number;
}

export function ClockSvg({ hours, minutes }: ClockSvgProps) {
  const cx = 100;
  const cy = 100;
  const r = 86;
  const innerR = 82.5;

  // Hand angles (0 deg = 12 o'clock)
  const minAngle = (minutes / 60) * 360;
  const hrAngle = (((hours % 12) + minutes / 60) / 12) * 360;

  const pt = (angleDeg: number, dist: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + dist * Math.cos(rad), y: cy + dist * Math.sin(rad) };
  };

  const minTip = pt(minAngle, 53);
  const hrTip = pt(hrAngle, 38);

  return (
    <svg viewBox="0 0 200 200" className="qm-clock-svg" role="img" aria-label="Analogue clock face">
      {/* Base white clock face */}
      <circle cx={cx} cy={cy} r={innerR} fill="#FFFFFF" />

      {/* 12 alternating two-tone hour zones (12→1, 1→2, ..., 11→12) */}
      {Array.from({ length: 12 }, (_, i) => {
        const p1 = pt(i * 30, innerR);
        const p2 = pt((i + 1) * 30, innerR);
        const d = `M ${cx} ${cy} L ${p1.x} ${p1.y} A ${innerR} ${innerR} 0 0 1 ${p2.x} ${p2.y} Z`;
        return <path key={`wedge-${i}`} d={d} fill={i % 2 === 0 ? "#E6F4FE" : "#FFFFFF"} />;
      })}

      {/* 12 subtle radial hour boundary lines */}
      {Array.from({ length: 12 }, (_, i) => {
        const p = pt(i * 30, 82);
        return (
          <line
            key={`spoke-${i}`}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="#BAE6FD"
            strokeWidth={1.1}
          />
        );
      })}

      {/* 60 minute ticks */}
      {Array.from({ length: 60 }, (_, i) => {
        const isHour = i % 5 === 0;
        const a = i * 6;
        const p1 = pt(a, isHour ? 74 : 78);
        const p2 = pt(a, 82);
        return (
          <line
            key={i}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={isHour ? "#0F172A" : "#64748B"}
            strokeWidth={isHour ? 3 : 1.4}
            strokeLinecap="round"
          />
        );
      })}

      {/* Crisp outer rim */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#0284C7" strokeWidth={7} />

      {/* Hour numerals 1-12 */}
      {Array.from({ length: 12 }, (_, i) => {
        const num = i + 1;
        const pos = pt(num * 30, 63.5);
        return (
          <text
            key={num}
            x={pos.x}
            y={pos.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14.5}
            fontWeight={800}
            fill="#0F172A"
          >
            {num}
          </text>
        );
      })}

      {/* Hour hand (short, dark) */}
      <line
        x1={cx}
        y1={cy}
        x2={hrTip.x}
        y2={hrTip.y}
        stroke="#0F172A"
        strokeWidth={6.5}
        strokeLinecap="round"
      />
      {/* Minute hand (long, sky blue — stops cleanly inside numerals) */}
      <line
        x1={cx}
        y1={cy}
        x2={minTip.x}
        y2={minTip.y}
        stroke="#0284C7"
        strokeWidth={4.5}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={5.5} fill="#0F172A" />
      <circle cx={cx} cy={cy} r={2} fill="#FFFFFF" />
    </svg>
  );
}
