import { useCallback, useEffect, useRef, useState } from "react";

interface StrokePoint {
  x: number;
  y: number;
}

interface Stroke {
  tool: "pen" | "eraser";
  color: string;
  width: number;
  points: StrokePoint[];
}

const PEN_COLORS = [
  { id: "slate", hex: "#1E293B", label: "Slate ink" },
  { id: "blue", hex: "#2563EB", label: "Blue ink" },
  { id: "crimson", hex: "#E11D48", label: "Red ink" },
] as const;

const MAX_STROKES = 40;

export interface ScratchpadProps {
  resetKey: string;
  examLook?: boolean;
}

/**
 * Squared-paper HTML5 canvas working-out pad for column method, bus-stop division,
 * and fraction working using mouse, touch, or stylus. Ephemeral client-side only.
 */
export function Scratchpad({ resetKey, examLook = false }: ScratchpadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Stroke[]>([]);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [color, setColor] = useState<string>("#1E293B");
  const [strokeCount, setStrokeCount] = useState(0);

  const effectiveColor = examLook ? "#1E293B" : color;

  const redrawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    for (const s of strokesRef.current) {
      if (s.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (s.tool === "eraser") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "#000000";
        ctx.lineWidth = s.width;
      } else {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width;
      }
      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.beginPath();
        ctx.arc(p.x, p.y, s.width / 2, 0, Math.PI * 2);
        ctx.fillStyle = s.tool === "eraser" ? "#000000" : s.color;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i += 1) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }, []);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    redrawAll();
  }, [redrawAll]);

  useEffect(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    syncCanvasSize();
  }, [resetKey, syncCanvasSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === "undefined") return undefined;
    let rafId = 0;
    const ro = new ResizeObserver(() => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        syncCanvasSize();
      });
    });
    ro.observe(canvas);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [syncCanvasSize]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke: Stroke = {
      tool,
      color: effectiveColor,
      width: tool === "eraser" ? 22 : 2.6,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    strokesRef.current = [...strokesRef.current.slice(-(MAX_STROKES - 1)), stroke];
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const stroke = activeStrokeRef.current;
    if (!stroke) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    const prev = stroke.points[stroke.points.length - 1];
    stroke.points.push(pt);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (stroke.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = stroke.width;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
    }
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
  };

  const onPointerUp = () => {
    activeStrokeRef.current = null;
  };

  const undoStroke = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawAll();
  };

  const clearCanvas = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    redrawAll();
  };

  return (
    <div
      className={`scratchpad-wrap${examLook ? " scratchpad-wrap--exam" : ""}`}
      aria-label="Working-out scratchpad"
    >
      <div className="scratchpad-bar">
        <span className="scratchpad-title">Working out</span>
        <div className="scratchpad-tools">
          {!examLook ? (
            <div className="scratchpad-swatches" role="group" aria-label="Pen colour">
              {PEN_COLORS.map((p) => {
                const active = tool === "pen" && color === p.hex;
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={`scratchpad-swatch${active ? " scratchpad-swatch--active" : ""}`}
                    style={{ backgroundColor: p.hex }}
                    aria-label={p.label}
                    aria-pressed={active}
                    onClick={() => {
                      setTool("pen");
                      setColor(p.hex);
                    }}
                  />
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              className={`sub-chip${tool === "pen" ? " sub-chip--active" : ""}`}
              onClick={() => setTool("pen")}
            >
              ✎ Pen
            </button>
          )}
          <button
            type="button"
            className={`sub-chip${tool === "eraser" ? " sub-chip--active" : ""}`}
            onClick={() => setTool("eraser")}
          >
            Eraser
          </button>
          <button
            type="button"
            className="sub-chip sub-chip--muted"
            disabled={strokeCount === 0}
            onClick={undoStroke}
          >
            Undo
          </button>
          <button type="button" className="sub-chip sub-chip--muted" onClick={clearCanvas}>
            Clear
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        className="scratchpad-canvas"
        style={{ touchAction: "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
    </div>
  );
}
