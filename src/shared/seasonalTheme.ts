export type SeasonalThemeId = "christmas" | "halloween" | "spring" | "none";
export type SeasonalThemePref = "auto" | SeasonalThemeId;

export const SEASONAL_STORAGE_KEY = "learn_seasonal_theme_v1";

const VALID_PREFS: readonly SeasonalThemePref[] = [
  "auto",
  "christmas",
  "halloween",
  "spring",
  "none",
];

/** Detect the seasonal theme for a given local date: Dec=Christmas, Oct=Halloween, Mar-May=Spring. */
export function detectSeasonForDate(date = new Date()): SeasonalThemeId {
  const month = date.getMonth();
  if (month === 11) return "christmas";
  if (month === 9) return "halloween";
  if (month >= 2 && month <= 4) return "spring";
  return "none";
}

export function loadSeasonalPref(): SeasonalThemePref {
  if (typeof window === "undefined") return "auto";
  try {
    const raw = window.localStorage.getItem(SEASONAL_STORAGE_KEY) as SeasonalThemePref | null;
    if (raw && VALID_PREFS.includes(raw)) return raw;
  } catch {
    // Ignore storage errors.
  }
  return "auto";
}

export function saveSeasonalPref(pref: SeasonalThemePref): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SEASONAL_STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors.
  }
}

export function resolveSeasonalTheme(
  pref: SeasonalThemePref = loadSeasonalPref(),
  date = new Date()
): SeasonalThemeId {
  return pref === "auto" ? detectSeasonForDate(date) : pref;
}

const LIGHTS_ID = "seasonal-lights";
const CANVAS_ID = "seasonal-canvas";

let activeRafId = 0;
let activeResizeHandler: (() => void) | null = null;
let activeTheme: SeasonalThemeId | null = null;

function stopAnimation(): void {
  if (activeRafId) {
    window.cancelAnimationFrame(activeRafId);
    activeRafId = 0;
  }
  if (activeResizeHandler) {
    window.removeEventListener("resize", activeResizeHandler);
    activeResizeHandler = null;
  }
}

function buildLightsMarkup(theme: SeasonalThemeId): string {
  if (theme === "christmas") {
    const bulbs = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6"];
    const count = 20;
    const width = 1200;
    const step = width / count;
    const wire = Array.from({ length: count + 1 }, (_, i) => {
      const x = Math.round(i * step);
      const y = i % 2 === 0 ? 4 : 13;
      return i === 0 ? `M0,${y}` : `Q${Math.round(x - step / 2)},${i % 2 === 0 ? 15 : 3} ${x},${y}`;
    }).join(" ");
    const bulbNodes = Array.from({ length: count }, (_, i) => {
      const cx = Math.round(i * step + step / 2);
      const cy = i % 2 === 0 ? 13 : 10;
      const color = bulbs[i % bulbs.length];
      const delay = ((i * 0.27) % 2.4).toFixed(2);
      return `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
        `<rect x="${cx - 3}" y="${cy - 4}" width="6" height="5" rx="1.5" fill="#1e293b"/>` +
        `<ellipse cx="${cx}" cy="${cy + 5}" rx="5" ry="7" fill="${color}"/>` +
        `<ellipse cx="${cx - 1.5}" cy="${cy + 3}" rx="1.6" ry="2.2" fill="#ffffff" fill-opacity="0.72"/>` +
        `</g>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} 30" preserveAspectRatio="xMidYMin slice" class="seasonal-lights-svg">` +
      `<path d="${wire}" fill="none" stroke="#14532d" stroke-width="2.4" stroke-linecap="round"/>` +
      bulbNodes +
      `</svg>`;
  }

  if (theme === "halloween") {
    const bulbs = ["#f97316", "#a855f7", "#84cc16"];
    const count = 16;
    const width = 1200;
    const step = width / count;
    const wire = Array.from({ length: count + 1 }, (_, i) => {
      const x = Math.round(i * step);
      const y = i % 2 === 0 ? 5 : 13;
      return i === 0 ? `M0,${y}` : `Q${Math.round(x - step / 2)},${i % 2 === 0 ? 15 : 4} ${x},${y}`;
    }).join(" ");
    const nodes = Array.from({ length: count }, (_, i) => {
      const cx = Math.round(i * step + step / 2);
      const cy = i % 2 === 0 ? 14 : 10;
      const delay = ((i * 0.35) % 2.6).toFixed(2);
      if (i % 4 === 2) {
        // Cute tiny silhouette bat hanging from wire
        return `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy - 2}px;animation-delay:${delay}s">` +
          `<path d="M${cx - 10},${cy + 4} Q${cx - 6},${cy - 2} ${cx - 3},${cy + 3} L${cx - 2},${cy + 1} L${cx},${cy + 3} L${cx + 2},${cy + 1} L${cx + 3},${cy + 3} Q${cx + 6},${cy - 2} ${cx + 10},${cy + 4} Q${cx + 6},${cy + 8} ${cx + 3},${cy + 6} Q${cx},${cy + 10} ${cx - 3},${cy + 6} Q${cx - 6},${cy + 8} ${cx - 10},${cy + 4} Z" fill="#1e1b4b"/>` +
          `</g>`;
      }
      const color = bulbs[i % bulbs.length];
      return `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
        `<rect x="${cx - 3}" y="${cy - 4}" width="6" height="5" rx="1.5" fill="#1e1b4b"/>` +
        `<circle cx="${cx}" cy="${cy + 5}" r="5.5" fill="${color}"/>` +
        `<circle cx="${cx - 1.6}" cy="${cy + 3.4}" r="1.5" fill="#ffffff" fill-opacity="0.65"/>` +
        `</g>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} 30" preserveAspectRatio="xMidYMin slice" class="seasonal-lights-svg">` +
      `<path d="${wire}" fill="none" stroke="#3b0764" stroke-width="2.2" stroke-linecap="round"/>` +
      nodes +
      `</svg>`;
  }

  if (theme === "spring") {
    const blossoms = ["#f472b6", "#facc15", "#38bdf8", "#c084fc", "#fb7185"];
    const count = 16;
    const width = 1200;
    const step = width / count;
    const vine = Array.from({ length: count + 1 }, (_, i) => {
      const x = Math.round(i * step);
      const y = i % 2 === 0 ? 6 : 12;
      return i === 0 ? `M0,${y}` : `Q${Math.round(x - step / 2)},${i % 2 === 0 ? 14 : 4} ${x},${y}`;
    }).join(" ");
    const flowers = Array.from({ length: count }, (_, i) => {
      const cx = Math.round(i * step + step / 2);
      const cy = i % 2 === 0 ? 12 : 10;
      const color = blossoms[i % blossoms.length];
      const delay = ((i * 0.4) % 3).toFixed(2);
      return `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy}px;animation-delay:${delay}s">` +
        `<ellipse cx="${cx - 6}" cy="${cy + 1}" rx="4" ry="2.2" transform="rotate(-22 ${cx - 6} ${cy + 1})" fill="#22c55e" fill-opacity="0.8"/>` +
        `<circle cx="${cx}" cy="${cy + 1}" r="2.6" fill="${color}"/>` +
        `<circle cx="${cx + 4}" cy="${cy + 4}" r="2.6" fill="${color}"/>` +
        `<circle cx="${cx + 2.5}" cy="${cy + 8.5}" r="2.6" fill="${color}"/>` +
        `<circle cx="${cx - 2.5}" cy="${cy + 8.5}" r="2.6" fill="${color}"/>` +
        `<circle cx="${cx - 4}" cy="${cy + 4}" r="2.6" fill="${color}"/>` +
        `<circle cx="${cx}" cy="${cy + 5.2}" r="2.1" fill="#fef08a"/>` +
        `</g>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} 30" preserveAspectRatio="xMidYMin slice" class="seasonal-lights-svg">` +
      `<path d="${vine}" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round"/>` +
      flowers +
      `</svg>`;
  }

  return "";
}

interface Particle {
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
  isBat?: boolean;
}

function startParticles(canvas: HTMLCanvasElement, theme: SeasonalThemeId): void {
  stopAnimation();
  if (theme === "none") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  // Rolling bottom snowbank heightmap (Christmas only)
  const colWidth = 8;
  let driftCols = 0;
  let driftHeights = new Float32Array(0);
  let maxDrift = Math.min(44, Math.floor(viewH * 0.065));

  const initDrift = () => {
    driftCols = Math.ceil(viewW / colWidth) + 2;
    maxDrift = Math.min(44, Math.floor(viewH * 0.065));
    driftHeights = new Float32Array(driftCols);
    if (theme === "christmas") {
      for (let i = 0; i < driftCols; i += 1) {
        driftHeights[i] = 2 + Math.sin(i * 0.35) * 1.1 + Math.random() * 0.9;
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
    // Gentle 1-pass relaxation for natural pillowy slopes
    for (let i = 1; i < driftCols - 1; i += 1) {
      const avg = (driftHeights[i - 1] + driftHeights[i] * 2 + driftHeights[i + 1]) * 0.25;
      driftHeights[i] = avg;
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

  const particles: Particle[] = [];
  if (theme === "christmas") {
    for (let i = 0; i < 68; i += 1) {
      particles.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        size: 2 + Math.random() * 4.2,
        speedY: 1.3 + Math.random() * 1.6,
        speedX: 0,
        phase: Math.random() * Math.PI * 2,
        rot: 0,
        rotSpeed: 0,
        color: i % 4 === 0 ? "#bae6fd" : "#ffffff",
        alpha: 0.6 + Math.random() * 0.38,
      });
    }
  } else if (theme === "halloween") {
    const leafColors = ["#f97316", "#fb923c", "#d97706", "#dc2626", "#a855f7"];
    for (let i = 0; i < 24; i += 1) {
      particles.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        size: 5 + Math.random() * 5,
        speedY: 0.55 + Math.random() * 0.85,
        speedX: 0.2 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.04,
        color: leafColors[i % leafColors.length],
        alpha: 0.65 + Math.random() * 0.28,
      });
    }
    for (let i = 0; i < 4; i += 1) {
      particles.push({
        x: Math.random() * viewW,
        y: 60 + Math.random() * Math.max(120, viewH * 0.32),
        size: 7 + Math.random() * 3,
        speedY: 0,
        speedX: (i % 2 === 0 ? 1 : -1) * (0.65 + Math.random() * 0.45),
        phase: Math.random() * Math.PI * 2,
        rot: 0,
        rotSpeed: 0,
        color: "#312e81",
        alpha: 0.5,
        isBat: true,
      });
    }
  } else if (theme === "spring") {
    const petalColors = ["#fbcfe8", "#f9a8d4", "#f472b6", "#fef08a", "#ffffff"];
    for (let i = 0; i < 32; i += 1) {
      particles.push({
        x: Math.random() * viewW,
        y: Math.random() * viewH,
        size: 4.5 + Math.random() * 4.5,
        speedY: 0.45 + Math.random() * 0.7,
        speedX: 0.15 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.035,
        color: petalColors[i % petalColors.length],
        alpha: 0.62 + Math.random() * 0.3,
      });
    }
  }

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
      if (p.isBat) {
        p.x += p.speedX;
        const bob = Math.sin(tick * 0.06 + p.phase) * 0.35;
        p.y += bob;
        if (p.x > viewW + 40) p.x = -40;
        if (p.x < -40) p.x = viewW + 40;
        const flap = Math.sin(tick * 0.24 + p.phase) * (p.size * 0.48);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.quadraticCurveTo(-p.size * 0.9, -flap - 4, -p.size * 1.6, flap * 0.4);
        ctx.quadraticCurveTo(-p.size * 0.6, 4, 0, 2);
        ctx.quadraticCurveTo(p.size * 0.6, 4, p.size * 1.6, flap * 0.4);
        ctx.quadraticCurveTo(p.size * 0.9, -flap - 4, 0, -1);
        ctx.fill();
        ctx.restore();
        continue;
      }

      p.y += p.speedY;
      p.x += p.speedX + Math.sin(tick * (theme === "christmas" ? 0.028 : 0.018) + p.phase) * (theme === "christmas" ? 0.6 : 0.45);
      p.rot += p.rotSpeed;

      if (theme === "christmas") {
        if (p.y >= viewH - driftAt(p.x)) {
          depositSnow(p.x, p.size);
          p.y = -12;
          p.x = Math.random() * viewW;
        }
      } else if (p.y > viewH + 20) {
        p.y = -16;
        p.x = Math.random() * viewW;
      }
      if (p.x > viewW + 20) p.x = -16;
      if (p.x < -20) p.x = viewW + 16;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (theme === "christmas") {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.size > 4.2) {
          ctx.globalAlpha = p.alpha * 0.4;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x - p.size * 1.2, p.y);
          ctx.lineTo(p.x + p.size * 1.2, p.y);
          ctx.moveTo(p.x, p.y - p.size * 1.2);
          ctx.lineTo(p.x, p.y + p.size * 1.2);
          ctx.stroke();
        }
      } else {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * (theme === "spring" ? 0.56 : 0.46), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw accumulated rolling snowbank along the bottom edge
    if (theme === "christmas" && driftCols > 1) {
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

      // Subtle frosty crest highlight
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

export function applySeasonalTheme(pref: SeasonalThemePref = loadSeasonalPref()): SeasonalThemeId {
  const theme = resolveSeasonalTheme(pref);
  if (typeof document === "undefined" || !document.body) return theme;

  document.body.dataset.season = theme;

  if (theme === activeTheme && document.getElementById(LIGHTS_ID)) {
    return theme;
  }
  activeTheme = theme;

  let lightsEl = document.getElementById(LIGHTS_ID);
  let canvasEl = document.getElementById(CANVAS_ID) as HTMLCanvasElement | null;

  if (theme === "none") {
    stopAnimation();
    lightsEl?.remove();
    canvasEl?.remove();
    return theme;
  }

  if (!lightsEl) {
    lightsEl = document.createElement("div");
    lightsEl.id = LIGHTS_ID;
    lightsEl.setAttribute("aria-hidden", "true");
    document.body.prepend(lightsEl);
  }
  lightsEl.innerHTML = buildLightsMarkup(theme);

  if (!canvasEl) {
    canvasEl = document.createElement("canvas");
    canvasEl.id = CANVAS_ID;
    canvasEl.setAttribute("aria-hidden", "true");
    document.body.append(canvasEl);
  }
  startParticles(canvasEl, theme);

  return theme;
}

export function initSeasonalTheme(): void {
  if (typeof document === "undefined") return;
  const run = () => {
    applySeasonalTheme();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    run();
  }
}
