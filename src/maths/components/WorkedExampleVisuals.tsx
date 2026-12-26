import { QuickMathsVisual } from "../quick/VisualMathsSvg";
import type { WorkedExampleSpec } from "./workedExampleEngine";

interface VisualProps {
  spec: WorkedExampleSpec;
  revealAnswer: boolean;
}

function TenFrameSvg({
  blueCount,
  greenCount = 0,
  crossedFrom = -1,
  frames = 1,
  exactTotal,
}: {
  blueCount: number;
  greenCount?: number;
  crossedFrom?: number;
  frames?: 1 | 2;
  exactTotal?: number;
}) {
  // Render exact count of counters inside crisp 5-wide frames/rows — ZERO empty boxes!
  if (exactTotal !== undefined && exactTotal > 0) {
    const frameCounts: number[] = [];
    let rem = exactTotal;
    while (rem > 0) {
      const take = Math.min(10, rem);
      frameCounts.push(take);
      rem -= take;
    }

    let runningOffset = 0;
    return (
      <div className="worked-tenframes" aria-hidden="true">
        {frameCounts.map((count, fIdx) => {
          const offset = runningOffset;
          runningOffset += count;
          const rows = count > 5 ? 2 : 1;
          const cols = Math.min(count, 5);
          const svgW = cols * 41 + 4;
          const svgH = rows * 41 + 6;
          return (
            <svg
              key={fIdx}
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="worked-tenframe-svg"
              style={{ width: `min(100%, ${svgW}px)`, height: "auto" }}
            >
              {Array.from({ length: count }, (_, idx) => {
                const globalIdx = offset + idx;
                const col = idx % 5;
                const row = Math.floor(idx / 5);
                const x = 4 + col * 41;
                const y = 4 + row * 41;
                const isBlue = globalIdx < blueCount;
                const isGreen = !isBlue && globalIdx < blueCount + greenCount;
                const isCrossed =
                  crossedFrom >= 0 && globalIdx >= crossedFrom && globalIdx < blueCount;
                return (
                  <g key={idx}>
                    <rect
                      x={x}
                      y={y}
                      width={37}
                      height={37}
                      rx={6}
                      fill="#ffffff"
                      stroke="#cbd5e1"
                      strokeWidth={2}
                    />
                    {(isBlue || isGreen) && (
                      <circle
                        cx={x + 18.5}
                        cy={y + 18.5}
                        r={12}
                        fill={isGreen ? "#10b981" : isCrossed ? "#94a3b8" : "#2563eb"}
                        opacity={isCrossed ? 0.45 : 1}
                      />
                    )}
                    {isCrossed && (
                      <path
                        d={`M${x + 10} ${y + 10} L${x + 27} ${y + 27} M${x + 27} ${y + 10} L${x + 10} ${y + 27}`}
                        stroke="#dc2626"
                        strokeWidth={3}
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          );
        })}
      </div>
    );
  }

  const frameList = frames === 2 ? [0, 1] : [0];
  return (
    <div className="worked-tenframes" aria-hidden="true">
      {frameList.map((fIdx) => {
        const offset = fIdx * 10;
        return (
          <svg key={fIdx} viewBox="0 0 210 88" className="worked-tenframe-svg">
            {Array.from({ length: 10 }, (_, idx) => {
              const globalIdx = offset + idx;
              const col = idx % 5;
              const row = Math.floor(idx / 5);
              const x = 4 + col * 41;
              const y = 4 + row * 41;
              const isBlue = globalIdx < blueCount;
              const isGreen = !isBlue && globalIdx < blueCount + greenCount;
              const isCrossed = crossedFrom >= 0 && globalIdx >= crossedFrom && globalIdx < blueCount;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width={37}
                    height={37}
                    rx={6}
                    fill="#ffffff"
                    stroke="#cbd5e1"
                    strokeWidth={2}
                  />
                  {(isBlue || isGreen) && (
                    <circle
                      cx={x + 18.5}
                      cy={y + 18.5}
                      r={12}
                      fill={isGreen ? "#10b981" : isCrossed ? "#94a3b8" : "#2563eb"}
                      opacity={isCrossed ? 0.45 : 1}
                    />
                  )}
                  {isCrossed && (
                    <path
                      d={`M${x + 10} ${y + 10} L${x + 27} ${y + 27} M${x + 27} ${y + 10} L${x + 10} ${y + 27}`}
                      stroke="#dc2626"
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        );
      })}
    </div>
  );
}

export function BarBondVisual({ spec, revealAnswer }: VisualProps) {
  const b = spec.barBond;
  if (!b) return null;
  const knownPct = Math.max(14, Math.min(86, Math.round((b.known / b.whole) * 100)));
  const missingPct = 100 - knownPct;
  const showGreenDots = b.showTenFrames && revealAnswer;

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-bar-model" aria-label={`Bar model showing whole ${b.whole}`}>
        <div className="worked-bar-whole">{b.whole}</div>
        <div className="worked-bar-parts">
          <div className="worked-bar-part worked-bar-part--known" style={{ width: `${knownPct}%` }}>
            {b.known}
          </div>
          <div className="worked-bar-part worked-bar-part--miss" style={{ width: `${missingPct}%` }}>
            {revealAnswer ? b.missing : "?"}
          </div>
        </div>
      </div>

      {b.tensBlocks && (() => {
        const tb = b.tensBlocks;
        const unit = tb.unitValue ?? 10;
        const unitSing = unit === 5 ? "five" : "ten";
        const unitPl = unit === 5 ? "fives" : "tens";
        const groups: number[][] = [];
        for (let i = 0; i < tb.totalTens; i += 5) {
          const end = Math.min(tb.totalTens, i + 5);
          groups.push(Array.from({ length: end - i }, (_, k) => i + k));
        }
        return (
          <div className="worked-tens-wrap" aria-hidden="true">
            <div className="worked-tens-grid">
              {groups.map((grp, gIdx) => (
                <div key={gIdx} className="worked-tens-group">
                  {grp.map((idx) => {
                    const isKnown = idx < tb.knownTens;
                    const isMissing = !isKnown && revealAnswer;
                    return (
                      <div
                        key={idx}
                        className={`worked-tens-block${
                          isKnown
                            ? " worked-tens-block--known"
                            : isMissing
                              ? " worked-tens-block--miss"
                              : ""
                        }`}
                      >
                        {unit}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="worked-visual-caption">
              <strong>
                {tb.knownTens} {tb.knownTens === 1 ? unitSing : unitPl}
              </strong>{" "}
              ({b.known}) +{" "}
              <strong>
                {revealAnswer
                  ? `${tb.missingTens} ${tb.missingTens === 1 ? unitSing : unitPl}`
                  : `? ${unitPl}`}
              </strong>
              {revealAnswer ? ` (${b.missing})` : ""} ={" "}
              <strong>
                {tb.totalTens} {tb.totalTens === 1 ? unitSing : unitPl} ({b.whole})
              </strong>
            </div>
          </div>
        );
      })()}

      {b.bridgeLine && (() => {
        const bl = b.bridgeLine;
        const pts = bl.mid !== undefined ? [bl.start, bl.mid, bl.end] : [bl.start, bl.end];
        const xFor = (v: number) => {
          if (pts.length === 2) return v === bl.start ? 70 : 430;
          if (v === bl.start) return 60;
          if (v === bl.mid) return 210;
          return 440;
        };
        const jumps =
          bl.mid !== undefined && bl.hop2 !== undefined
            ? [
                { from: bl.start, to: bl.mid, label: `+${bl.hop1}` },
                { from: bl.mid, to: bl.end, label: `+${bl.hop2}` },
              ]
            : [{ from: bl.start, to: bl.end, label: `+${bl.hop1}` }];

        return (
          <svg viewBox="0 0 500 108" className="worked-nl-svg" aria-hidden="true">
            <line x1="30" y1="72" x2="470" y2="72" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
            {revealAnswer &&
              jumps.map((j, idx) => {
                const x1 = xFor(j.from);
                const x2 = xFor(j.to);
                const mid = (x1 + x2) / 2;
                return (
                  <g key={idx}>
                    <path
                      d={`M ${x1} 68 Q ${mid} 18 ${x2} 68`}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <text
                      x={mid}
                      y="24"
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="800"
                      fill="#059669"
                    >
                      {j.label}
                    </text>
                  </g>
                );
              })}
            {pts.map((v, idx) => {
              const x = xFor(v);
              const isStart = idx === 0;
              const isEnd = idx === pts.length - 1;
              return (
                <g key={v}>
                  <line x1={x} y1="64" x2={x} y2="80" stroke="#334155" strokeWidth="2.5" />
                  <circle
                    cx={x}
                    cy="72"
                    r="6.5"
                    fill={isStart ? "#2563eb" : isEnd ? "#10b981" : "#f59e0b"}
                    stroke="#ffffff"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y="100"
                    textAnchor="middle"
                    fontSize="15"
                    fontWeight="800"
                    fill={isStart ? "#1d4ed8" : isEnd ? "#059669" : "#b45309"}
                  >
                    {v}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      })()}

      {b.showTenFrames && (
        <TenFrameSvg
          blueCount={b.known}
          greenCount={showGreenDots ? b.missing : 0}
          frames={b.whole > 10 ? 2 : 1}
          exactTotal={b.whole}
        />
      )}
    </div>
  );
}

export function NumberLineVisual({ spec, revealAnswer }: VisualProps) {
  const nl = spec.numberLine;
  if (!nl) return null;
  const minVal = Math.min(nl.start, nl.end);
  const maxVal = Math.max(nl.start, nl.end);
  const pad = Math.max(1, maxVal - minVal <= 12 ? 1 : 0);
  const lo = nl.tickMin !== undefined ? nl.tickMin : Math.max(0, minVal - pad);
  const hi = nl.tickMax !== undefined ? nl.tickMax : maxVal + pad;
  const span = Math.max(1, hi - lo);
  const toX = (v: number) => 36 + ((v - lo) / span) * 428;

  const ticks: number[] = [];
  if (nl.tickMin !== undefined && nl.tickMax !== undefined && nl.tickStep) {
    for (let v = nl.tickMin; v <= nl.tickMax && ticks.length < 15; v += nl.tickStep) {
      ticks.push(v);
    }
  } else if (span <= 14) {
    for (let v = lo; v <= hi; v += 1) ticks.push(v);
  } else {
    const set = new Set<number>([lo, hi, nl.start, nl.end, ...nl.jumps.map((j) => j.to)]);
    ticks.push(...Array.from(set).sort((a, b) => a - b));
  }

  return (
    <div className="worked-visual-box worked-stack">
      {nl.showTenFrame && (
        <TenFrameSvg
          blueCount={nl.showTenFrame.total}
          crossedFrom={revealAnswer ? nl.showTenFrame.total - nl.showTenFrame.removed : -1}
          frames={nl.showTenFrame.total > 10 ? 2 : 1}
          exactTotal={nl.showTenFrame.total}
        />
      )}

      <svg viewBox="0 0 500 112" className="worked-nl-svg" aria-hidden="true">
        <line x1="24" y1="74" x2="476" y2="74" stroke="#334155" strokeWidth="3" strokeLinecap="round" />

        {revealAnswer &&
          nl.jumps.map((j, idx) => {
            const x1 = toX(j.from);
            const x2 = toX(j.to);
            const mid = (x1 + x2) / 2;
            const arcY = Math.max(16, 56 - Math.min(34, Math.abs(x2 - x1) * 0.22));
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} 70 Q ${mid} ${arcY} ${x2} 70`}
                  fill="none"
                  stroke={nl.op === "+" ? "#10b981" : "#2563eb"}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <text
                  x={mid}
                  y={Math.max(18, arcY - 2)}
                  textAnchor="middle"
                  fontSize="14"
                  fontWeight="800"
                  fill={nl.op === "+" ? "#059669" : "#1d4ed8"}
                >
                  {j.label}
                </text>
              </g>
            );
          })}

        {ticks.map((v) => {
          const x = toX(v);
          const isStart = v === nl.start;
          const isEnd = revealAnswer && v === nl.end;
          return (
            <g key={v}>
              <line x1={x} y1="66" x2={x} y2="82" stroke="#334155" strokeWidth="2.2" />
              {(isStart || isEnd) && (
                <circle
                  cx={x}
                  cy="74"
                  r="6.5"
                  fill={isEnd ? "#10b981" : "#2563eb"}
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              )}
              <text
                x={x}
                y="101"
                textAnchor="middle"
                fontSize={isStart || isEnd ? "15" : "12"}
                fontWeight={isStart || isEnd ? "800" : "700"}
                fill={isEnd ? "#059669" : isStart ? "#1d4ed8" : "#475569"}
              >
                {v}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function ArrayVisual({ spec }: VisualProps) {
  const arr = spec.arrayVisual;
  if (!arr) return null;
  const maxDot = 12;
  const cell = Math.min(26, Math.floor(320 / Math.max(arr.cols, maxDot * 0.6)));
  const r = Math.max(5, Math.floor(cell * 0.34));
  const w = arr.cols * cell + 16;
  const h = arr.rows * cell + 16;

  return (
    <div className="worked-visual-box worked-stack">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="worked-array-svg"
        style={{ maxWidth: Math.min(420, w * 1.15) }}
        aria-hidden="true"
      >
        {Array.from({ length: arr.rows }, (_, row) => (
          <g key={row}>
            <rect
              x={4}
              y={6 + row * cell}
              width={arr.cols * cell + 8}
              height={cell - 2}
              rx={8}
              fill={row % 2 === 0 ? "#eff6ff" : "#ecfdf5"}
            />
            {Array.from({ length: arr.cols }, (_, col) => (
              <circle
                key={col}
                cx={8 + col * cell + cell / 2}
                cy={5 + row * cell + cell / 2}
                r={r}
                fill={row % 2 === 0 ? "#2563eb" : "#10b981"}
              />
            ))}
          </g>
        ))}
      </svg>
      <div className="worked-visual-caption">
        {arr.rows} equal rows of {arr.cols} = <strong>{arr.total}</strong>
      </div>
    </div>
  );
}

export function DoubleHalfVisual({ spec, revealAnswer }: VisualProps) {
  const dh = spec.doubleHalf;
  if (!dh) return null;

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-bar-model">
        <div className="worked-bar-whole">
          {dh.mode === "double" ? `Double ${dh.input}` : `Half of ${dh.input}`}
        </div>
        {dh.parts ? (
          <div className="worked-bar-parts">
            {dh.parts.map((p, idx) => (
              <div
                key={idx}
                className={`worked-bar-part ${idx === 0 ? "worked-bar-part--known" : "worked-bar-part--miss"}`}
                style={{ width: `${idx === 0 ? 60 : 40}%` }}
              >
                {revealAnswer ? `${p.label} = ${p.value}` : p.label}
              </div>
            ))}
          </div>
        ) : (
          <div className="worked-bar-parts">
            <div className="worked-bar-part worked-bar-part--known" style={{ width: "50%" }}>
              {dh.mode === "double" ? dh.input : revealAnswer ? dh.result : "?"}
            </div>
            <div className="worked-bar-part worked-bar-part--miss" style={{ width: "50%" }}>
              {dh.mode === "double" ? dh.input : revealAnswer ? dh.result : "?"}
            </div>
          </div>
        )}
      </div>
      {revealAnswer && (
        <div className="worked-visual-caption">
          Total = <strong>{dh.result}</strong>
        </div>
      )}
    </div>
  );
}

export function PercentBarVisual({ spec, revealAnswer }: VisualProps) {
  const pb = spec.percentBar;
  if (!pb) return null;

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-pct-caption">
        <span>0%</span>
        <span>100% = {pb.total} (each block is 10% = {pb.tenVal})</span>
      </div>
      <div className="worked-pct-grid" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => {
          const startPct = i * 10;
          const endPct = (i + 1) * 10;
          const fillRatio =
            !revealAnswer
              ? 0
              : pb.pct >= endPct
                ? 1
                : pb.pct > startPct
                  ? (pb.pct - startPct) / 10
                  : 0;
          return (
            <div key={i} className="worked-pct-cell">
              <div className="worked-pct-fill" style={{ width: `${fillRatio * 100}%` }} />
              <span className="worked-pct-val">{pb.tenVal}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TensStickVisual({ spec, revealAnswer }: VisualProps) {
  const ts = spec.tensSticks;
  if (!ts) return null;

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-dienes-row" aria-label={`${ts.count} tens sticks making ${ts.total}`}>
        {Array.from({ length: ts.count }, (_, idx) => (
          <div key={idx} className="worked-dienes-item">
            <div className="worked-dienes-rod">
              <span>10</span>
            </div>
            <span className="worked-dienes-count">{revealAnswer ? (idx + 1) * 10 : ""}</span>
          </div>
        ))}
      </div>

      <div className="worked-pv-shift" aria-label="Place value chart shifting one column left">
        <div className="worked-pv-grid">
          <span />
          <span className="worked-pv-hdr">H</span>
          <span className="worked-pv-hdr">T</span>
          <span className="worked-pv-hdr">O</span>

          <span className="worked-pv-label">Start</span>
          {ts.pvFrom.map((d, i) => (
            <span key={`f-${i}`} className="worked-pv-cell">
              {d}
            </span>
          ))}

          <span className="worked-pv-label worked-pv-label--hi">× 10</span>
          {ts.pvTo.map((d, i) => (
            <span
              key={`t-${i}`}
              className={`worked-pv-cell${revealAnswer ? " worked-pv-cell--ans" : ""}`}
            >
              {revealAnswer ? d : ""}
            </span>
          ))}
        </div>
        <div className="worked-visual-caption">
          Each digit moves <strong>1 column left</strong> — put <strong>0</strong> in the Ones place.
        </div>
      </div>
    </div>
  );
}

export function SplitFactVisual({ spec, revealAnswer }: VisualProps) {
  const sf = spec.splitFact;
  if (!sf) return null;

  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-bar-model">
        <div className="worked-bar-whole">{sf.wholeLabel}</div>
        <div className="worked-split-row">
          {sf.parts.map((p, idx) => (
            <div
              key={idx}
              className={`worked-split-card${p.kind === "sub" ? " worked-split-card--sub" : ""}`}
            >
              <span className="worked-split-label">{p.label}</span>
              <strong className="worked-split-val">{revealAnswer ? p.value : "?"}</strong>
            </div>
          ))}
          <div className="worked-split-eq">=</div>
          <div className="worked-split-card worked-split-card--ans">
            <span className="worked-split-label">Answer</span>
            <strong className="worked-split-val">{revealAnswer ? sf.total : "?"}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

function fmtPenceLabel(p: number): string {
  if (p < 100) return `${p}p`;
  const pounds = Math.floor(p / 100);
  const rem = p % 100;
  return rem === 0 ? `£${pounds}` : `£${pounds}.${String(rem).padStart(2, "0")}`;
}

export function MoneyBridgeVisual({ spec, revealAnswer }: VisualProps) {
  const mb = spec.moneyBridge;
  if (!mb) return null;
  const pts = [mb.start, ...mb.jumps.map((j) => j.to)];
  const uniquePts = Array.from(new Set(pts)).sort((a, b) => a - b);
  const xFor = (val: number) => {
    const idx = uniquePts.indexOf(val);
    if (uniquePts.length <= 1) return 250;
    return 56 + (idx / (uniquePts.length - 1)) * 388;
  };

  return (
    <div className="worked-visual-box worked-stack">
      <svg viewBox="0 0 500 112" className="worked-nl-svg" aria-hidden="true">
        <line x1="28" y1="74" x2="472" y2="74" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        {revealAnswer &&
          mb.jumps.map((j, idx) => {
            const x1 = xFor(j.from);
            const x2 = xFor(j.to);
            const mid = (x1 + x2) / 2;
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} 70 Q ${mid} 18 ${x2} 70`}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <text
                  x={mid}
                  y="24"
                  textAnchor="middle"
                  fontSize="15"
                  fontWeight="800"
                  fill="#059669"
                >
                  {j.label}
                </text>
              </g>
            );
          })}
        {uniquePts.map((v, idx) => {
          const x = xFor(v);
          const isStart = idx === 0;
          const isEnd = idx === uniquePts.length - 1;
          return (
            <g key={v}>
              <line x1={x} y1="66" x2={x} y2="82" stroke="#334155" strokeWidth="2.5" />
              <circle
                cx={x}
                cy="74"
                r="6.5"
                fill={isStart ? "#2563eb" : isEnd ? "#10b981" : "#f59e0b"}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={x}
                y="102"
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                fill={isStart ? "#1d4ed8" : isEnd ? "#059669" : "#b45309"}
              >
                {fmtPenceLabel(v)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="worked-visual-caption">
        Count up from <strong>{fmtPenceLabel(mb.start)}</strong> to{" "}
        <strong>{fmtPenceLabel(mb.end)}</strong> → Change ={" "}
        <strong>{revealAnswer ? fmtPenceLabel(mb.change) : "?"}</strong>
      </div>
    </div>
  );
}

export function EmbeddedQuickVisual({ spec }: VisualProps) {
  if (!spec.embeddedVisual && !spec.runningTotals) return null;
  return (
    <div className="worked-visual-box worked-stack">
      {spec.embeddedVisual && (
        <div className="worked-embedded-visual">
          <QuickMathsVisual q={spec.embeddedVisual} />
        </div>
      )}
      {spec.runningTotals && spec.runningTotals.length > 0 && (
        <div className="worked-running-totals">
          {spec.runningTotals.map((r, idx) => (
            <div key={idx} className="worked-running-chip">
              <span className="worked-running-coin">{r.label}</span>
              <span className="worked-running-arrow">→</span>
              <strong>{r.total}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StrategyCardVisual({ spec }: VisualProps) {
  const sc = spec.strategyCard;
  if (!sc) return null;
  return (
    <div className="worked-visual-box worked-stack">
      <div className="worked-strategy-card">
        <div className="worked-strategy-q">{sc.question}</div>
        <div className="worked-strategy-ans">Answer: {sc.answer}</div>
      </div>
    </div>
  );
}
