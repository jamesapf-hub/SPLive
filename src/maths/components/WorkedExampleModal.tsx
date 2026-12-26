import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { WorkedAnnotatedVisual } from "./WorkedAnnotatedVisuals";
import {
  ArrayVisual,
  BarBondVisual,
  DoubleHalfVisual,
  EmbeddedQuickVisual,
  MoneyBridgeVisual,
  NumberLineVisual,
  PercentBarVisual,
  SplitFactVisual,
  StrategyCardVisual,
  TensStickVisual,
} from "./WorkedExampleVisuals";
import type { WorkedExampleSpec } from "./workedExampleEngine";

interface WorkedExampleModalProps {
  spec: WorkedExampleSpec;
  onClose: () => void;
}

export function WorkedExampleModal({ spec, onClose }: WorkedExampleModalProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [showAll, setShowAll] = useState(true);

  const canStep = Boolean(spec.allowStepByStep && spec.steps.length > 2);
  const visibleSteps = !canStep || showAll ? spec.steps : spec.steps.slice(0, stepIdx + 1);
  const isLast = stepIdx >= spec.steps.length - 1;
  const revealAnswer = !canStep || showAll || stepIdx >= 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const modal = (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Worked example: ${spec.methodTitle}`}
      onClick={onClose}
    >
      <div className="modal-card worked-modal" onClick={(e) => e.stopPropagation()}>
        <div className="worked-modal-head">
          <div>
            <span className="worked-kicker">Show Me How • {spec.methodTitle}</span>
            <h2 className="worked-title">{spec.displayEquation}</h2>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <div className="worked-modal-body">
          {spec.barBond && <BarBondVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.moneyBridge && <MoneyBridgeVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.annotatedVisual && <WorkedAnnotatedVisual spec={spec.annotatedVisual} />}
          {!spec.annotatedVisual && (spec.embeddedVisual || spec.runningTotals) && (
            <EmbeddedQuickVisual spec={spec} revealAnswer={revealAnswer} />
          )}
          {spec.strategyCard && <StrategyCardVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.tensSticks && <TensStickVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.splitFact && <SplitFactVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.numberLine && <NumberLineVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.arrayVisual && <ArrayVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.doubleHalf && <DoubleHalfVisual spec={spec} revealAnswer={revealAnswer} />}
          {spec.percentBar && <PercentBarVisual spec={spec} revealAnswer={revealAnswer} />}

          {spec.columnGrid && (
            <div className="worked-visual-box">
              <div
                className="worked-col-grid"
                style={{
                  gridTemplateColumns: `28px repeat(${spec.columnGrid.headers.length}, minmax(34px, 48px))`,
                }}
              >
                <span />
                {spec.columnGrid.headers.map((h, i) => (
                  <span key={`h-${i}`} className="worked-col-hdr">{h}</span>
                ))}

                {spec.columnGrid.carries && spec.columnGrid.carries.some(Boolean) && (
                  <>
                    <span />
                    {spec.columnGrid.carries.map((c, i) => (
                      <span key={`c-${i}`} className="worked-col-carry">{c}</span>
                    ))}
                  </>
                )}

                <span />
                {spec.columnGrid.rowA.map((d, i) => (
                  <span key={`a-${i}`} className="worked-col-digit">{d}</span>
                ))}

                <span className="worked-col-op">{spec.columnGrid.operator}</span>
                {spec.columnGrid.rowB.map((d, i) => (
                  <span key={`b-${i}`} className="worked-col-digit worked-col-digit--line">{d}</span>
                ))}

                <span className="worked-col-eq">=</span>
                {spec.columnGrid.result.map((d, i) => (
                  <span key={`r-${i}`} className="worked-col-result">{d}</span>
                ))}
              </div>
            </div>
          )}

          {spec.busStop && (
            <div className="worked-visual-box">
              <div className="worked-bus-stop">
                <div className="worked-bus-quotient">
                  <span className="worked-bus-spacer" />
                  {spec.busStop.quotientDigits.map((d, i) => (
                    <span key={`q-${i}`} className="worked-col-result">{d}</span>
                  ))}
                </div>
                <div className="worked-bus-row">
                  <span className="worked-bus-divisor">{spec.busStop.divisor}</span>
                  <div className="worked-bus-bracket">
                    {spec.busStop.digits.map((d, i) => (
                      <span key={`d-${i}`} className="worked-bus-cell">
                        {spec.busStop!.remainders[i] > 0 && (
                          <sup className="worked-bus-rem">{spec.busStop!.remainders[i]}</sup>
                        )}
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {spec.fractionBars && (() => {
            const { commonDen, leftNum, rightNum, op, resultNum, leftLabel, rightLabel } = spec.fractionBars;
            const totalUnits = Math.max(commonDen, leftNum, rightNum, Math.abs(resultNum));
            const cellW = 300 / totalUnits;
            return (
              <div className="worked-visual-box worked-frac-wrap">
                <div className="worked-frac-row">
                  <span className="worked-frac-label">{leftLabel}</span>
                  <svg viewBox="0 0 300 26" className="worked-frac-bar" aria-hidden="true">
                    {Array.from({ length: totalUnits }, (_, i) => (
                      <rect
                        key={i}
                        x={i * cellW + 1}
                        y={2}
                        width={Math.max(2, cellW - 2)}
                        height={22}
                        rx={3}
                        fill={i < leftNum ? "#3B82F6" : "#E2E8F0"}
                      />
                    ))}
                  </svg>
                </div>
                <div className="worked-frac-row">
                  <span className="worked-frac-label">{op === "+" ? "+" : "−"} {rightLabel}</span>
                  <svg viewBox="0 0 300 26" className="worked-frac-bar" aria-hidden="true">
                    {Array.from({ length: totalUnits }, (_, i) => (
                      <rect
                        key={i}
                        x={i * cellW + 1}
                        y={2}
                        width={Math.max(2, cellW - 2)}
                        height={22}
                        rx={3}
                        fill={i < rightNum ? "#F59E0B" : "#E2E8F0"}
                      />
                    ))}
                  </svg>
                </div>
                <div className="worked-frac-row">
                  <span className="worked-frac-label worked-frac-label--ans">{resultNum}/{commonDen}</span>
                  <svg viewBox="0 0 300 26" className="worked-frac-bar" aria-hidden="true">
                    {Array.from({ length: totalUnits }, (_, i) => (
                      <rect
                        key={i}
                        x={i * cellW + 1}
                        y={2}
                        width={Math.max(2, cellW - 2)}
                        height={22}
                        rx={3}
                        fill={i < Math.max(0, resultNum) ? "#10B981" : "#E2E8F0"}
                      />
                    ))}
                  </svg>
                </div>
              </div>
            );
          })()}

          <div className="worked-steps">
            {visibleSteps.map((s, idx) => (
              <div
                key={idx}
                className={`worked-step-card${!showAll && idx === stepIdx ? " worked-step-card--active" : ""}`}
              >
                <span className="worked-step-num">{idx + 1}</span>
                <div className="worked-step-copy">
                  <strong>{s.title}</strong>
                  <span>{s.detail}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`worked-modal-footer${canStep ? "" : " worked-modal-footer--simple"}`}>
          {canStep && (
            <div className="worked-modal-footer-left">
              {!showAll && (
                <button
                  type="button"
                  className="sub-chip"
                  disabled={stepIdx === 0}
                  onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                >
                  ← Prev step
                </button>
              )}
              <button
                type="button"
                className="sub-chip"
                onClick={() => {
                  setShowAll((v) => {
                    if (v) setStepIdx(0);
                    return !v;
                  });
                }}
              >
                {showAll ? "Step-by-step" : "Show all steps"}
              </button>
            </div>
          )}
          {canStep && !showAll && !isLast ? (
            <button
              type="button"
              className="btn-primary btn-primary--compact"
              onClick={() => setStepIdx((i) => Math.min(spec.steps.length - 1, i + 1))}
            >
              Next step →
            </button>
          ) : (
            <button type="button" className="btn-primary btn-primary--compact" onClick={onClose}>
              Got it!
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modal, document.body) : modal;
}
