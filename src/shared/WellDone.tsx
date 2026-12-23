import { useEffect, useRef, useState, type CSSProperties } from "react";

const CONFETTI_COLORS = ["#3B82F6", "#FACC15", "#10B981", "#F43F5E", "#8B5CF6", "#FB923C"];
const FIREWORK_COLORS = [
  "#FACC15",
  "#F43F5E",
  "#38BDF8",
  "#34D399",
  "#A78BFA",
  "#FB923C",
  "#F472B6",
  "#60A5FA",
];

const CONFETTI_PIECES = Array.from({ length: 32 }, (_, idx) => {
  const left = (idx * 29) % 100;
  const delay = ((idx * 17) % 18) / 10;
  const drift = (idx % 2 === 0 ? 1 : -1) * (20 + ((idx * 13) % 60));
  const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
  return { id: idx, left, delay, drift, color };
});

export function getWellDoneMessage(score: number, total: number): string {
  if (total > 0 && score === total) return "Well done! Perfect score! 🎆";
  if (total > 0 && score / total >= 0.7) return "Well done! Great job! 👍";
  return "Nice try! 💪";
}

export function ConfettiBurst({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="confetti-layer" aria-hidden="true">
      {CONFETTI_PIECES.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={
            {
              left: `${piece.left}%`,
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              "--drift": `${piece.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

interface Spark {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  radius: number;
  color: string;
}

const BURST_SCHEDULE: Array<{ delayMs: number; xFrac: number; yFrac: number }> = [
  { delayMs: 80, xFrac: 0.24, yFrac: 0.3 },
  { delayMs: 420, xFrac: 0.76, yFrac: 0.26 },
  { delayMs: 860, xFrac: 0.5, yFrac: 0.22 },
  { delayMs: 1320, xFrac: 0.18, yFrac: 0.44 },
  { delayMs: 1720, xFrac: 0.82, yFrac: 0.42 },
  { delayMs: 2150, xFrac: 0.36, yFrac: 0.28 },
  { delayMs: 2560, xFrac: 0.64, yFrac: 0.32 },
  { delayMs: 2980, xFrac: 0.5, yFrac: 0.2 },
];

export function FireworksBurst({ show }: { show: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!show) return undefined;
    if (typeof window === "undefined") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return undefined;
    }

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    setDone(false);
    let rafId = 0;
    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const sparks: Spark[] = [];
    const launched = new Array<boolean>(BURST_SCHEDULE.length).fill(false);

    const spawnBurst = (cx: number, cy: number, colorIndex: number) => {
      const count = 42;
      const baseColor = FIREWORK_COLORS[colorIndex % FIREWORK_COLORS.length];
      const altColor = FIREWORK_COLORS[(colorIndex + 3) % FIREWORK_COLORS.length];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 2.4 + Math.random() * 4.4;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.6,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.011,
          radius: 2 + Math.random() * 2.2,
          color: i % 3 === 0 ? altColor : baseColor,
        });
      }
    };

    const startTime = performance.now();
    let lastTime = startTime;

    const frame = (now: number) => {
      const elapsed = now - startTime;
      const dt = Math.min(2, (now - lastTime) / 16.67);
      lastTime = now;

      ctx.clearRect(0, 0, viewW, viewH);

      for (let i = 0; i < BURST_SCHEDULE.length; i += 1) {
        const b = BURST_SCHEDULE[i];
        if (!launched[i] && elapsed >= b.delayMs) {
          launched[i] = true;
          spawnBurst(viewW * b.xFrac, viewH * b.yFrac, i);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= Math.pow(0.965, dt);
        s.vy = s.vy * Math.pow(0.965, dt) + 0.07 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.alpha -= s.decay * dt;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        // Coloured glow trail
        ctx.save();
        ctx.globalAlpha = s.alpha * 0.65;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.radius * 1.4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();

        // Coloured halo spark
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();

        // White-hot core
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const allLaunched = launched.every(Boolean);
      if (elapsed < 4200 && (!allLaunched || sparks.length > 0)) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, viewW, viewH);
        setDone(true);
      }
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [show]);

  if (!show || done) return null;
  return <canvas ref={canvasRef} className="fireworks-layer" aria-hidden="true" />;
}

const EQUIPPED_CELEBRATION_META: Record<string, { label: string; glyphs: string[]; colors: string[] }> = {
  shooting_stars: {
    label: "Shooting Stars",
    glyphs: ["✦", "★", "✧"],
    colors: ["#FACC15", "#38BDF8", "#A78BFA"],
  },
  rockets: {
    label: "Rockets",
    glyphs: ["🚀", "✦", "🔥"],
    colors: ["#F97316", "#3B82F6", "#FACC15"],
  },
  rainbows: {
    label: "Rainbows",
    glyphs: ["🌈", "✦", "☁"],
    colors: ["#F43F5E", "#10B981", "#8B5CF6"],
  },
  dinosaurs: {
    label: "Dinosaurs",
    glyphs: ["🦕", "🦖", "🌿"],
    colors: ["#22C55E", "#0D9488", "#FACC15"],
  },
};

function readEquippedCelebration(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.sessionStorage.getItem("splive_pupil_celebration");
    return val && val in EQUIPPED_CELEBRATION_META ? val : null;
  } catch {
    return null;
  }
}

export function CelebrationEffect({ score, total }: { score: number; total: number }) {
  if (total <= 0) return null;
  const equipped = readEquippedCelebration();
  const isGood = score / total >= 0.7;

  if (equipped && isGood) {
    const meta = EQUIPPED_CELEBRATION_META[equipped];
    return (
      <>
        {score === total && <FireworksBurst show />}
        <div className="confetti-layer" aria-hidden="true">
          {CONFETTI_PIECES.slice(0, 20).map((piece, i) => (
            <span
              key={piece.id}
              className="confetti-piece"
              style={
                {
                  left: `${piece.left}%`,
                  backgroundColor: "transparent",
                  color: meta.colors[i % meta.colors.length],
                  fontSize: "1.45rem",
                  width: "auto",
                  height: "auto",
                  animationDelay: `${piece.delay}s`,
                  "--drift": `${piece.drift}px`,
                } as CSSProperties
              }
            >
              {meta.glyphs[i % meta.glyphs.length]}
            </span>
          ))}
        </div>
      </>
    );
  }

  if (score === total) {
    return (
      <>
        <FireworksBurst show />
        <ConfettiBurst show />
      </>
    );
  }
  if (isGood) {
    return <ConfettiBurst show />;
  }
  return null;
}
