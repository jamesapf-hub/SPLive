import { useEffect, useRef, useState } from "react";

interface ScratchpadProps {
  resetKey: string;
}

/**
 * Squared-paper HTML5 canvas working-out pad for long multiplication, bus-stop division,
 * and column arithmetic using mouse, touch, or stylus.
 */
export function Scratchpad({ resetKey }: ScratchpadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastRef = useRef<{ x: number; y: number } | null>(null);
  const [tool, setTool] = useState<"pen" | "eraser">("pen");

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }, [resetKey]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastRef.current = getPoint(e);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 2.6;
    }

    ctx.beginPath();
    ctx.moveTo(lastRef.current.x, lastRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastRef.current = pt;
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastRef.current = null;
  };

  return (
    <div className="scratchpad-wrap" aria-label="Working-out scratchpad">
      <div className="scratchpad-bar">
        <span className="scratchpad-title">Working out</span>
        <div className="scratchpad-tools">
          <button
            type="button"
            className={`sub-chip${tool === "pen" ? " sub-chip--active" : ""}`}
            onClick={() => setTool("pen")}
          >
            ✎ Pen
          </button>
          <button
            type="button"
            className={`sub-chip${tool === "eraser" ? " sub-chip--active" : ""}`}
            onClick={() => setTool("eraser")}
          >
            Eraser
          </button>
          <button type="button" className="sub-chip sub-chip--muted" onClick={clearCanvas}>
            Clear
          </button>
        </div>
      </div>
      <canvas
        ref={canvasRef}
        className="scratchpad-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
    </div>
  );
}
