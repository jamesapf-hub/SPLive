import type { SeasonalThemeId } from "./types";

type ParticleKind =
  | "snow"
  | "leaf"
  | "bat"
  | "petal"
  | "star"
  | "orb"
  | "heart"
  | "puff"
  | "butterfly"
  | "mote"
  | "bee"
  | "ribbon"
  | "bubble"
  | "firefly"
  | "spark";

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  color: string;
  alpha: number;
}

let activeRafId = 0;
let activeResizeHandler: (() => void) | null = null;

export function stopParticles(): void {
  if (activeRafId) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = 0;
  }
  if (activeResizeHandler) {
    window.removeEventListener("resize", activeResizeHandler);
    activeResizeHandler = null;
  }
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number): void {
  const inner = r * 0.34;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(inner, -inner, r, 0);
  ctx.quadraticCurveTo(inner, inner, 0, r);
  ctx.quadraticCurveTo(-inner, inner, -r, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -r);
  ctx.fill();
}

function drawHeart(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.6);
  ctx.bezierCurveTo(-s, -s * 0.1, -s, -s * 0.85, 0, -s * 0.25);
  ctx.bezierCurveTo(s, -s * 0.85, s, -s * 0.1, 0, s * 0.6);
  ctx.fill();
}

function seedParticles(theme: SeasonalThemeId, viewW: number, viewH: number): Particle[] {
  const out: Particle[] = [];
  const rand = (min: number, max: number) => min + Math.random() * (max - min);
  const pick = <T,>(arr: readonly T[], i: number): T => arr[i % arr.length];

  switch (theme) {
    case "winter":
      for (let i = 0; i < 68; i += 1) {
        out.push({
          kind: "snow",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(2, 6.2),
          speedY: rand(1.3, 2.9),
          speedX: 0,
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: i % 4 === 0 ? "#bae6fd" : "#ffffff",
          alpha: rand(0.6, 0.98),
        });
      }
      break;

    case "halloween": {
      const leafColors = ["#f97316", "#fb923c", "#d97706", "#dc2626", "#a855f7"];
      for (let i = 0; i < 24; i += 1) {
        out.push({
          kind: "leaf",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(5, 10),
          speedY: rand(0.55, 1.4),
          speedX: rand(0.2, 0.55),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.02, 0.02),
          color: pick(leafColors, i),
          alpha: rand(0.65, 0.93),
        });
      }
      for (let i = 0; i < 4; i += 1) {
        out.push({
          kind: "bat",
          x: rand(0, viewW),
          y: rand(60, Math.max(180, 60 + viewH * 0.32)),
          size: rand(7, 10),
          speedY: 0,
          speedX: (i % 2 === 0 ? 1 : -1) * rand(0.65, 1.1),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: "#312e81",
          alpha: 0.5,
        });
      }
      break;
    }

    case "spring": {
      const petals = ["#fbcfe8", "#f9a8d4", "#f472b6", "#fef08a", "#ffffff"];
      for (let i = 0; i < 32; i += 1) {
        out.push({
          kind: "petal",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(4.5, 9),
          speedY: rand(0.45, 1.15),
          speedX: rand(0.15, 0.43),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.018, 0.018),
          color: pick(petals, i),
          alpha: rand(0.62, 0.92),
        });
      }
      break;
    }

    case "stargazing": {
      const starColors = ["#38bdf8", "#818cf8", "#facc15", "#ffffff"];
      for (let i = 0; i < 34; i += 1) {
        out.push({
          kind: "star",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: i % 3 === 0 ? rand(5.5, 9) : rand(2.5, 4.5),
          speedY: rand(0.2, 0.6),
          speedX: rand(-0.08, 0.08),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: rand(-0.012, 0.012),
          color: pick(starColors, i),
          alpha: rand(0.55, 0.95),
        });
      }
      break;
    }

    case "lanterns": {
      const orbColors = ["#fb7185", "#f59e0b", "#facc15", "#f43f5e"];
      for (let i = 0; i < 26; i += 1) {
        out.push({
          kind: i % 4 === 0 ? "heart" : "orb",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: i % 4 === 0 ? rand(5, 7.5) : rand(4, 7.5),
          speedY: -rand(0.4, 0.9),
          speedX: rand(-0.1, 0.1),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(orbColors, i),
          alpha: rand(0.45, 0.78),
        });
      }
      break;
    }

    case "meadow": {
      const butterColors = ["#f472b6", "#60a5fa", "#a78bfa", "#facc15"];
      for (let i = 0; i < 22; i += 1) {
        out.push({
          kind: "puff",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(2.5, 5),
          speedY: rand(0.25, 0.65),
          speedX: rand(0.18, 0.42),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: i % 3 === 0 ? "#fef9c3" : "#ffffff",
          alpha: rand(0.55, 0.88),
        });
      }
      for (let i = 0; i < 4; i += 1) {
        out.push({
          kind: "butterfly",
          x: rand(0, viewW),
          y: rand(70, Math.max(200, viewH * 0.78)),
          size: rand(6.5, 9),
          speedY: 0,
          speedX: (i % 2 === 0 ? 1 : -1) * rand(0.55, 0.95),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(butterColors, i),
          alpha: 0.78,
        });
      }
      break;
    }

    case "sunshine": {
      const motes = ["#facc15", "#fde047", "#fb923c", "#ffffff"];
      for (let i = 0; i < 24; i += 1) {
        out.push({
          kind: "mote",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(3, 6),
          speedY: -rand(0.18, 0.48),
          speedX: rand(0.08, 0.24),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(motes, i),
          alpha: rand(0.42, 0.78),
        });
      }
      for (let i = 0; i < 4; i += 1) {
        out.push({
          kind: "bee",
          x: rand(0, viewW),
          y: rand(75, Math.max(200, viewH * 0.75)),
          size: rand(6, 7.5),
          speedY: 0,
          speedX: (i % 2 === 0 ? 1 : -1) * rand(0.65, 1.05),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: "#facc15",
          alpha: 0.85,
        });
      }
      break;
    }

    case "sports": {
      const houseColors = ["#ef4444", "#3b82f6", "#facc15", "#22c55e"];
      for (let i = 0; i < 32; i += 1) {
        out.push({
          kind: i % 5 === 0 ? "star" : "ribbon",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: i % 5 === 0 ? rand(5, 7.5) : rand(6, 10),
          speedY: rand(0.55, 1.25),
          speedX: rand(-0.15, 0.25),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.035, 0.035),
          color: i % 5 === 0 ? "#facc15" : pick(houseColors, i),
          alpha: rand(0.55, 0.85),
        });
      }
      break;
    }

    case "seaside": {
      const bubbleColors = ["#bae6fd", "#99f6e4", "#fbcfe8", "#ffffff"];
      for (let i = 0; i < 26; i += 1) {
        out.push({
          kind: "bubble",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(5, 12),
          speedY: -rand(0.45, 0.95),
          speedX: rand(-0.12, 0.12),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(bubbleColors, i),
          alpha: rand(0.45, 0.78),
        });
      }
      break;
    }

    case "explorer": {
      const fireflyColors = ["#facc15", "#fde047", "#34d399"];
      for (let i = 0; i < 28; i += 1) {
        out.push({
          kind: "firefly",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(3, 5.5),
          speedY: rand(-0.18, 0.18),
          speedX: rand(-0.22, 0.22),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(fireflyColors, i),
          alpha: rand(0.4, 0.9),
        });
      }
      break;
    }

    case "backtoschool": {
      const leaves = ["#f59e0b", "#ef4444", "#10b981", "#3b82f6"];
      const stars = ["#facc15", "#60a5fa", "#34d399", "#a78bfa"];
      for (let i = 0; i < 24; i += 1) {
        out.push({
          kind: "leaf",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(5, 9),
          speedY: rand(0.45, 1.05),
          speedX: rand(0.15, 0.4),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.02, 0.02),
          color: pick(leaves, i),
          alpha: rand(0.55, 0.85),
        });
      }
      for (let i = 0; i < 10; i += 1) {
        out.push({
          kind: "star",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(4.5, 7),
          speedY: rand(0.3, 0.7),
          speedX: rand(-0.08, 0.18),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI),
          rotSpeed: rand(-0.015, 0.015),
          color: pick(stars, i),
          alpha: rand(0.55, 0.85),
        });
      }
      break;
    }

    case "sparklers": {
      const sparks = ["#facc15", "#fb923c", "#f43f5e", "#a78bfa", "#fde047"];
      const leaves = ["#f97316", "#d97706", "#dc2626", "#f59e0b"];
      for (let i = 0; i < 28; i += 1) {
        out.push({
          kind: "spark",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(2.4, 5.2),
          speedY: rand(0.5, 1.3),
          speedX: rand(-0.18, 0.18),
          phase: rand(0, Math.PI * 2),
          rot: 0,
          rotSpeed: 0,
          color: pick(sparks, i),
          alpha: rand(0.55, 0.95),
        });
      }
      for (let i = 0; i < 14; i += 1) {
        out.push({
          kind: "leaf",
          x: rand(0, viewW),
          y: rand(0, viewH),
          size: rand(5, 8.5),
          speedY: rand(0.5, 1.1),
          speedX: rand(0.15, 0.4),
          phase: rand(0, Math.PI * 2),
          rot: rand(0, Math.PI * 2),
          rotSpeed: rand(-0.022, 0.022),
          color: pick(leaves, i),
          alpha: rand(0.55, 0.82),
        });
      }
      break;
    }

    case "none":
      break;
  }

  return out;
}

export function startParticles(canvas: HTMLCanvasElement, theme: SeasonalThemeId): void {
  stopParticles();
  if (theme === "none") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Rolling bottom snowbank heightmap (Winter Wonderland only)
  const colWidth = 8;
  let driftCols = 0;
  let driftHeights = new Float32Array(0);
  let maxDrift = Math.min(44, Math.floor(viewH * 0.065));

  const initDrift = () => {
    driftCols = Math.ceil(viewW / colWidth) + 2;
    maxDrift = Math.min(48, Math.floor(viewH * 0.07));
    driftHeights = new Float32Array(driftCols);
    if (theme === "winter") {
      for (let i = 0; i < driftCols; i += 1) {
        driftHeights[i] =
          10 + Math.sin(i * 0.22) * 3.2 + Math.cos(i * 0.09) * 1.8 + Math.random() * 0.8;
      }
    }
  };

  const driftAt = (x: number): number => {
    if (driftCols === 0) return 0;
    const idx = Math.max(0, Math.min(driftCols - 1, Math.round(x / colWidth)));
    return driftHeights[idx];
  };

  const depositSnow = (x: number, size: number) => {
    if (driftCols === 0) return;
    const center = Math.max(0, Math.min(driftCols - 1, Math.round(x / colWidth)));
    const amount = size * 0.24;
    const weights = [0.35, 0.7, 1.0, 0.7, 0.35];
    for (let offset = -2; offset <= 2; offset += 1) {
      const idx = center + offset;
      if (idx >= 0 && idx < driftCols) {
        driftHeights[idx] = Math.min(maxDrift, driftHeights[idx] + amount * weights[offset + 2]);
      }
    }
    for (let i = 1; i < driftCols - 1; i += 1) {
      driftHeights[i] = (driftHeights[i - 1] + driftHeights[i] * 2 + driftHeights[i + 1]) * 0.25;
    }
  };

  const resize = () => {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initDrift();
  };
  resize();
  activeResizeHandler = resize;
  window.addEventListener("resize", resize);

  const particles = seedParticles(theme, viewW, viewH);
  let tick = 0;

  const frame = () => {
    activeRafId = window.requestAnimationFrame(frame);
    if (document.hidden || document.body.classList.contains("exam-body")) {
      ctx.clearRect(0, 0, viewW, viewH);
      return;
    }

    tick += 1;
    ctx.clearRect(0, 0, viewW, viewH);

    for (const p of particles) {
      if (p.kind === "bat" || p.kind === "butterfly" || p.kind === "bee") {
        p.x += p.speedX;
        p.y += Math.sin(tick * 0.06 + p.phase) * (p.kind === "bee" ? 0.5 : 0.4);
        if (p.x > viewW + 40) p.x = -40;
        if (p.x < -40) p.x = viewW + 40;
        if (p.y < 40) p.y = 40;
        if (p.y > viewH - 40) p.y = viewH - 40;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        if (p.speedX < 0) ctx.scale(-1, 1);

        if (p.kind === "bat") {
          const flap = Math.sin(tick * 0.24 + p.phase) * (p.size * 0.48);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(0, -1);
          ctx.quadraticCurveTo(-p.size * 0.9, -flap - 4, -p.size * 1.6, flap * 0.4);
          ctx.quadraticCurveTo(-p.size * 0.6, 4, 0, 2);
          ctx.quadraticCurveTo(p.size * 0.6, 4, p.size * 1.6, flap * 0.4);
          ctx.quadraticCurveTo(p.size * 0.9, -flap - 4, 0, -1);
          ctx.fill();
        } else if (p.kind === "butterfly") {
          const wingScale = 0.45 + Math.abs(Math.sin(tick * 0.16 + p.phase)) * 0.65;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.ellipse(-p.size * 0.45 * wingScale, -p.size * 0.2, p.size * 0.7 * wingScale, p.size * 0.55, -0.35, 0, Math.PI * 2);
          ctx.ellipse(p.size * 0.45 * wingScale, -p.size * 0.2, p.size * 0.7 * wingScale, p.size * 0.55, 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#334155";
          ctx.beginPath();
          ctx.ellipse(0, 0, 1.4, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cute tiny striped bee
          const wingY = -p.size * 0.62 - Math.abs(Math.sin(tick * 0.45 + p.phase)) * 2.5;
          ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
          ctx.beginPath();
          ctx.ellipse(-1.5, wingY, p.size * 0.42, p.size * 0.3, -0.3, 0, Math.PI * 2);
          ctx.ellipse(2, wingY, p.size * 0.38, p.size * 0.26, 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#facc15";
          ctx.strokeStyle = "#1e293b";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.82, p.size * 0.56, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(-p.size * 0.3, -p.size * 0.5, 2, p.size);
          ctx.fillRect(p.size * 0.14, -p.size * 0.46, 1.8, p.size * 0.92);
        }
        ctx.restore();
        continue;
      }

      const swayFreq = p.kind === "snow" ? 0.028 : p.kind === "firefly" ? 0.014 : 0.018;
      const swayAmp = p.kind === "snow" ? 0.6 : 0.42;
      p.y += p.speedY + (p.kind === "firefly" ? Math.sin(tick * 0.02 + p.phase) * 0.18 : 0);
      p.x += p.speedX + Math.sin(tick * swayFreq + p.phase) * swayAmp;
      p.rot += p.rotSpeed;

      if (p.kind === "snow") {
        if (p.y >= viewH - driftAt(p.x)) {
          depositSnow(p.x, p.size);
          p.y = -12;
          p.x = Math.random() * viewW;
        }
      } else if (p.kind === "firefly") {
        if (p.y < -20) p.y = viewH + 20;
        if (p.y > viewH + 20) p.y = -20;
      } else if (p.speedY < 0 && p.y < -24) {
        p.y = viewH + 20;
        p.x = Math.random() * viewW;
      } else if (p.speedY >= 0 && p.y > viewH + 24) {
        p.y = -16;
        p.x = Math.random() * viewW;
      }
      if (p.x > viewW + 24) p.x = -16;
      if (p.x < -24) p.x = viewW + 16;

      ctx.save();
      const twinkle =
        p.kind === "star" || p.kind === "firefly" || p.kind === "spark"
          ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(tick * 0.06 + p.phase))
          : 1;
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = p.color;

      switch (p.kind) {
        case "snow":
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(14, 165, 233, 0.3)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
          if (p.size > 3.6) {
            ctx.globalAlpha = p.alpha * 0.55;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (let k = 0; k < 3; k += 1) {
              const a = (k * Math.PI) / 3;
              const dx = Math.cos(a) * p.size * 1.3;
              const dy = Math.sin(a) * p.size * 1.3;
              ctx.moveTo(p.x - dx, p.y - dy);
              ctx.lineTo(p.x + dx, p.y + dy);
            }
            ctx.stroke();
          }
          break;

        case "star":
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          if (p.size > 5) {
            ctx.save();
            ctx.globalAlpha = p.alpha * twinkle * 0.22;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 1.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          drawFourPointStar(ctx, p.size);
          break;

        case "spark":
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x - p.size * 1.45, p.y);
          ctx.lineTo(p.x + p.size * 1.45, p.y);
          ctx.moveTo(p.x, p.y - p.size * 1.45);
          ctx.lineTo(p.x, p.y + p.size * 1.45);
          ctx.stroke();
          break;

        case "orb":
        case "firefly":
        case "mote":
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.8, 0, Math.PI * 2);
          ctx.globalAlpha = p.alpha * twinkle * 0.25;
          ctx.fill();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.75, 0, Math.PI * 2);
          ctx.fill();
          break;

        case "heart":
          ctx.translate(p.x, p.y);
          drawHeart(ctx, p.size);
          break;

        case "puff":
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha * 0.45;
          ctx.strokeStyle = "rgba(100, 116, 139, 0.35)";
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.55, 0, Math.PI * 2);
          ctx.stroke();
          break;

        case "bubble":
          ctx.globalAlpha = p.alpha * 0.3;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = p.alpha * 0.78;
          ctx.strokeStyle = "rgba(14, 165, 233, 0.42)";
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, p.size * 0.22, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          break;

        case "ribbon":
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.size * 0.6, -p.size * 0.24, p.size * 1.2, p.size * 0.48);
          break;

        case "leaf":
        case "petal":
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * (p.kind === "petal" ? 0.56 : 0.46), 0, 0, Math.PI * 2);
          ctx.fill();
          break;
      }
      ctx.restore();
    }

    // Draw accumulated rolling snowbank along the bottom edge (Winter Wonderland)
    if (theme === "winter" && driftCols > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, viewH);
      ctx.lineTo(0, viewH - driftHeights[0]);
      for (let i = 1; i < driftCols - 1; i += 1) {
        const x = i * colWidth;
        const y = viewH - driftHeights[i];
        const nextX = (i + 1) * colWidth;
        const nextY = viewH - driftHeights[i + 1];
        ctx.quadraticCurveTo(x, y, (x + nextX) * 0.5, (y + nextY) * 0.5);
      }
      ctx.lineTo(viewW, viewH - driftHeights[driftCols - 1]);
      ctx.lineTo(viewW, viewH);
      ctx.closePath();
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, viewH - driftHeights[0]);
      for (let i = 1; i < driftCols - 1; i += 1) {
        const x = i * colWidth;
        const y = viewH - driftHeights[i];
        const nextX = (i + 1) * colWidth;
        const nextY = viewH - driftHeights[i + 1];
        ctx.quadraticCurveTo(x, y, (x + nextX) * 0.5, (y + nextY) * 0.5);
      }
      ctx.lineTo(viewW, viewH - driftHeights[driftCols - 1]);
      ctx.strokeStyle = "rgba(186, 230, 253, 0.85)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  };

  activeRafId = window.requestAnimationFrame(frame);
}
