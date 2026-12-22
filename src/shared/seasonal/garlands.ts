import type { SeasonalThemeId } from "./types";

const GARLAND_WIDTH = 2400;
const GARLAND_HEIGHT = 52;
const SWAG_COUNT = 10;
const SWAG_WIDTH = GARLAND_WIDTH / SWAG_COUNT; // 240
const Y_PIN = 3;
const Y_CTRL = 33; // Quadratic Bezier midpoint y = (3 + 33) / 2 = 18

interface SwagPoint {
  x: number;
  y: number;
  angleDeg: number;
}

function r1(n: number): string {
  return n.toFixed(1).replace(/\.0$/, "");
}

function sampleSwag(swagIndex: number, t: number): SwagPoint {
  const x0 = swagIndex * SWAG_WIDTH;
  const x = x0 + t * SWAG_WIDTH;
  const y = Y_PIN + 2 * t * (1 - t) * (Y_CTRL - Y_PIN);
  const dy = 2 * (1 - 2 * t) * (Y_CTRL - Y_PIN);
  const angleDeg = (Math.atan2(dy, SWAG_WIDTH) * 180) / Math.PI;
  return { x, y, angleDeg };
}

function wrapSvg(content: string): string {
  return `<svg viewBox="0 0 ${GARLAND_WIDTH} ${GARLAND_HEIGHT}" preserveAspectRatio="xMidYMin slice" class="seasonal-lights-svg">${content}</svg>`;
}

function buildCatenaryCord(
  stroke: string,
  strokeWidth = 2.6,
  options?: { pinColor?: string; highlightColor?: string }
): string {
  const parts = [`M0,${Y_PIN}`];
  for (let s = 0; s < SWAG_COUNT; s += 1) {
    const cx = s * SWAG_WIDTH + SWAG_WIDTH / 2;
    const ex = (s + 1) * SWAG_WIDTH;
    parts.push(`Q${cx},${Y_CTRL} ${ex},${Y_PIN}`);
  }
  const d = parts.join(" ");
  let out = `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round"/>`;
  if (options?.highlightColor) {
    out += `<path d="${d}" fill="none" stroke="${options.highlightColor}" stroke-width="1" stroke-linecap="round" transform="translate(0,-0.6)" opacity="0.55"/>`;
  }
  if (options?.pinColor) {
    for (let s = 1; s < SWAG_COUNT; s += 1) {
      out += `<circle cx="${s * SWAG_WIDTH}" cy="${Y_PIN}" r="2.6" fill="${options.pinColor}"/>`;
    }
  }
  return out;
}

function buildClippedBulb(
  x: number,
  y: number,
  color: string,
  capColor: string,
  delay: string,
  shape: "teardrop" | "globe" = "teardrop"
): string {
  const sx = r1(x);
  const glass =
    shape === "teardrop"
      ? `<circle cx="${sx}" cy="${r1(y + 13.5)}" r="11" fill="${color}" fill-opacity="0.22"/>` +
        `<ellipse cx="${sx}" cy="${r1(y + 13.2)}" rx="5.4" ry="8" fill="${color}"/>` +
        `<ellipse cx="${r1(x - 1.6)}" cy="${r1(y + 10.6)}" rx="1.6" ry="2.8" fill="#ffffff" fill-opacity="0.72"/>`
      : `<circle cx="${sx}" cy="${r1(y + 11.8)}" r="10.5" fill="${color}" fill-opacity="0.22"/>` +
        `<circle cx="${sx}" cy="${r1(y + 11.8)}" r="6.2" fill="${color}"/>` +
        `<circle cx="${r1(x - 1.8)}" cy="${r1(y + 9.6)}" r="1.8" fill="#ffffff" fill-opacity="0.7"/>`;

  return (
    `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
    glass +
    `<rect x="${r1(x - 3.2)}" y="${r1(y - 2)}" width="6.4" height="5.5" rx="1.6" fill="${capColor}"/>` +
    `<rect x="${r1(x - 3.7)}" y="${r1(y + 2.5)}" width="7.4" height="3.8" rx="1.4" fill="${capColor}"/>` +
    `</g>`
  );
}

function buildHangingCharm(
  x: number,
  y: number,
  dropLen: number,
  threadColor: string,
  delay: string,
  renderAt: (cx: number, cy: number) => string
): string {
  const sx = r1(x);
  const sy = r1(y);
  const ey = y + dropLen;
  return (
    `<g class="seasonal-sway" style="transform-origin:${sx}px ${sy}px;animation-delay:${delay}s">` +
    `<circle cx="${sx}" cy="${sy}" r="1.8" fill="${threadColor}"/>` +
    `<line x1="${sx}" y1="${sy}" x2="${sx}" y2="${r1(ey)}" stroke="${threadColor}" stroke-width="1.4" stroke-linecap="round"/>` +
    renderAt(x, ey) +
    `</g>`
  );
}

function buildFourPointStar(cx: number, cy: number, r: number, color: string): string {
  const i = r * 0.32;
  return (
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 1.25)}" fill="${color}" fill-opacity="0.22"/>` +
    `<path d="M${r1(cx)},${r1(cy - r)} Q${r1(cx + i)},${r1(cy - i)} ${r1(cx + r)},${r1(cy)} ` +
    `Q${r1(cx + i)},${r1(cy + i)} ${r1(cx)},${r1(cy + r)} ` +
    `Q${r1(cx - i)},${r1(cy + i)} ${r1(cx - r)},${r1(cy)} ` +
    `Q${r1(cx - i)},${r1(cy - i)} ${r1(cx)},${r1(cy - r)} Z" fill="${color}"/>` +
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(Math.max(1.2, r * 0.2))}" fill="#ffffff" fill-opacity="0.88"/>`
  );
}

function buildSnowflakeCharm(cx: number, cy: number, r: number, stroke: string): string {
  const arms: string[] = [];
  for (let k = 0; k < 3; k += 1) {
    const a = (k * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    arms.push(`<line x1="${r1(cx - dx)}" y1="${r1(cy - dy)}" x2="${r1(cx + dx)}" y2="${r1(cy + dy)}" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>`);
  }
  return (
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 1.15)}" fill="#bae6fd" fill-opacity="0.25"/>` +
    arms.join("") +
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="1.8" fill="#ffffff"/>`
  );
}

function buildSparkburstCharm(cx: number, cy: number, r: number, color: string): string {
  const rays: string[] = [];
  for (let k = 0; k < 4; k += 1) {
    const a = (k * Math.PI) / 4;
    const len = k % 2 === 0 ? r : r * 0.72;
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len;
    rays.push(`<line x1="${r1(cx - dx)}" y1="${r1(cy - dy)}" x2="${r1(cx + dx)}" y2="${r1(cy + dy)}" stroke="${color}" stroke-width="${k % 2 === 0 ? "1.6" : "1.2"}" stroke-linecap="round"/>`);
  }
  return (
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 1.1)}" fill="${color}" fill-opacity="0.22"/>` +
    rays.join("") +
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="1.9" fill="#ffffff"/>`
  );
}

function buildBlossom(cx: number, cy: number, color: string, r = 3.1): string {
  const d = r * 1.15;
  const nodes: string[] = [];
  for (let k = 0; k < 5; k += 1) {
    const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
    nodes.push(`<circle cx="${r1(cx + Math.cos(a) * d)}" cy="${r1(cy + Math.sin(a) * d)}" r="${r1(r)}" fill="${color}"/>`);
  }
  return nodes.join("") + `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r * 0.78)}" fill="#fde047"/>`;
}

function buildHeart(cx: number, cy: number, s: number, color: string): string {
  return (
    `<path d="M${r1(cx)},${r1(cy + s * 1.25)} C${r1(cx - s * 1.6)},${r1(cy + s * 0.35)} ${r1(cx - s * 1.55)},${r1(cy - s * 0.9)} ${r1(cx - s * 0.65)},${r1(cy - s * 0.9)} ` +
    `C${r1(cx - s * 0.2)},${r1(cy - s * 0.9)} ${cx.toFixed(1)},${r1(cy - s * 0.45)} ${r1(cx)},${r1(cy - s * 0.25)} ` +
    `C${r1(cx)},${r1(cy - s * 0.45)} ${r1(cx + s * 0.2)},${r1(cy - s * 0.9)} ${r1(cx + s * 0.65)},${r1(cy - s * 0.9)} ` +
    `C${r1(cx + s * 1.55)},${r1(cy - s * 0.9)} ${r1(cx + s * 1.6)},${r1(cy + s * 0.35)} ${r1(cx)},${r1(cy + s * 1.25)} Z" fill="${color}"/>`
  );
}

function buildCurveBunting(
  flags: readonly string[],
  cordColor: string,
  options?: {
    trimColor?: string;
    pinCharm?: (x: number, y: number, idx: number, delay: string) => string;
  }
): string {
  const spans: ReadonlyArray<readonly [number, number]> = [
    [0.06, 0.26],
    [0.28, 0.48],
    [0.52, 0.72],
    [0.74, 0.94],
  ];
  let idx = 0;
  const pieces: string[] = [];

  for (let s = 0; s < SWAG_COUNT; s += 1) {
    for (const [t1, t2] of spans) {
      const p1 = sampleSwag(s, t1);
      const pm = sampleSwag(s, (t1 + t2) / 2);
      const p2 = sampleSwag(s, t2);
      const ctrlY = 2 * pm.y - 0.5 * (p1.y + p2.y);
      const tipY = pm.y + 20;
      const color = flags[idx % flags.length];
      pieces.push(
        `<path d="M${r1(p1.x)},${r1(p1.y)} Q${r1(pm.x)},${r1(ctrlY)} ${r1(p2.x)},${r1(p2.y)} L${r1(pm.x)},${r1(tipY)} Z" fill="${color}" fill-opacity="0.94"/>`
      );
      if (options?.trimColor) {
        pieces.push(
          `<path d="M${r1(p1.x)},${r1(p1.y)} Q${r1(pm.x)},${r1(ctrlY)} ${r1(p2.x)},${r1(p2.y)}" fill="none" stroke="${options.trimColor}" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-opacity="0.8"/>`
        );
      }
      idx += 1;
    }
  }

  const pins: string[] = [];
  if (options?.pinCharm) {
    for (let s = 1; s < SWAG_COUNT; s += 1) {
      const delay = ((s * 0.37) % 2.8).toFixed(2);
      pins.push(options.pinCharm(s * SWAG_WIDTH, Y_PIN, s - 1, delay));
    }
  }

  return wrapSvg(
    buildCatenaryCord(cordColor, 2.8, { pinColor: cordColor }) + pieces.join("") + pins.join("")
  );
}

export function buildLightsMarkup(theme: SeasonalThemeId): string {
  switch (theme) {
    case "none":
      return "";

    case "winter": {
      const colors = ["#38bdf8", "#facc15", "#34d399", "#f43f5e", "#a78bfa"];
      const ts = [0.16, 0.38, 0.62, 0.84];
      let out = buildCatenaryCord("#1e3a5f", 2.8, { pinColor: "#334155", highlightColor: "#93c5fd" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        for (const t of ts) {
          const p = sampleSwag(s, t);
          out += buildClippedBulb(p.x, p.y, colors[idx % colors.length], "#1e293b", ((idx * 0.27) % 2.6).toFixed(2), "teardrop");
          idx += 1;
        }
        if (s > 0) {
          const delay = ((s * 0.42) % 3).toFixed(2);
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 14, "#64748b", delay, (cx, cy) =>
            buildSnowflakeCharm(cx, cy + 7, 7, "#38bdf8")
          );
        }
      }
      return wrapSvg(out);
    }

    case "stargazing": {
      const colors = ["#38bdf8", "#818cf8", "#facc15", "#bae6fd"];
      let out = buildCatenaryCord("#475569", 2.4, { pinColor: "#64748b", highlightColor: "#cbd5e1" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        const pL = sampleSwag(s, 0.2);
        const pM = sampleSwag(s, 0.5);
        const pR = sampleSwag(s, 0.8);
        out += buildClippedBulb(pL.x, pL.y, colors[idx % colors.length], "#334155", ((idx * 0.31) % 2.4).toFixed(2), "globe");
        idx += 1;
        out += buildHangingCharm(pM.x, pM.y, 11, "#64748b", ((s * 0.35) % 2.8).toFixed(2), (cx, cy) =>
          buildFourPointStar(cx, cy + 6, 7.5, s % 2 === 0 ? "#facc15" : "#38bdf8")
        );
        out += buildClippedBulb(pR.x, pR.y, colors[idx % colors.length], "#334155", ((idx * 0.31) % 2.4).toFixed(2), "globe");
        idx += 1;
        if (s > 0) {
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 14, "#64748b", ((s * 0.41) % 3).toFixed(2), (cx, cy) =>
            `<circle cx="${r1(cx)}" cy="${r1(cy + 7)}" r="7" fill="#facc15"/>` +
            `<circle cx="${r1(cx + 3.2)}" cy="${r1(cy + 5.6)}" r="5.8" fill="#eff6ff"/>`
          );
        }
      }
      return wrapSvg(out);
    }

    case "lanterns": {
      const colors = ["#ef4444", "#f59e0b", "#fb7185", "#facc15"];
      const ts = [0.2, 0.5, 0.8];
      let out = buildCatenaryCord("#b91c1c", 2.6, { pinColor: "#92400e", highlightColor: "#fca5a5" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        for (const t of ts) {
          const p = sampleSwag(s, t);
          const color = colors[idx % colors.length];
          const delay = ((idx * 0.36) % 2.9).toFixed(2);
          out += buildHangingCharm(p.x, p.y, 7, "#92400e", delay, (cx, cy) =>
            `<rect x="${r1(cx - 4.5)}" y="${r1(cy)}" width="9" height="2.6" rx="1" fill="#92400e"/>` +
            `<rect x="${r1(cx - 8.5)}" y="${r1(cy + 2)}" width="17" height="12.5" rx="6" fill="${color}"/>` +
            `<ellipse cx="${r1(cx)}" cy="${r1(cy + 8.2)}" rx="3.4" ry="5" fill="#fef08a" fill-opacity="0.48"/>` +
            `<rect x="${r1(cx - 4)}" y="${r1(cy + 14)}" width="8" height="2.2" rx="1" fill="#92400e"/>` +
            `<line x1="${r1(cx)}" y1="${r1(cy + 16.2)}" x2="${r1(cx)}" y2="${r1(cy + 21)}" stroke="#f59e0b" stroke-width="1.6" stroke-linecap="round"/>`
          );
          idx += 1;
        }
        if (s > 0) {
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 13, "#b91c1c", ((s * 0.4) % 3).toFixed(2), (cx, cy) =>
            buildHeart(cx, cy + 7, 5.2, "#fb7185")
          );
        }
      }
      return wrapSvg(out);
    }

    case "spring": {
      const blossoms = ["#f472b6", "#facc15", "#38bdf8", "#c084fc", "#fb7185"];
      const ts = [0.18, 0.5, 0.82];
      let out = buildCatenaryCord("#16a34a", 3, { pinColor: "#15803d", highlightColor: "#86efac" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        for (const t of ts) {
          const p = sampleSwag(s, t);
          const delay = ((idx * 0.34) % 2.8).toFixed(2);
          out +=
            `<g class="seasonal-sway" style="transform-origin:${r1(p.x)}px ${r1(p.y)}px;animation-delay:${delay}s">` +
            `<ellipse cx="${r1(p.x - 8)}" cy="${r1(p.y + 3)}" rx="5.5" ry="2.6" transform="rotate(${r1(p.angleDeg - 28)} ${r1(p.x - 8)} ${r1(p.y + 3)})" fill="#22c55e" fill-opacity="0.88"/>` +
            `<ellipse cx="${r1(p.x + 8)}" cy="${r1(p.y + 3)}" rx="5.5" ry="2.6" transform="rotate(${r1(p.angleDeg + 28)} ${r1(p.x + 8)} ${r1(p.y + 3)})" fill="#16a34a" fill-opacity="0.82"/>` +
            buildBlossom(p.x, p.y + 5.5, blossoms[idx % blossoms.length], 3.3) +
            `</g>`;
          idx += 1;
        }
      }
      return wrapSvg(out);
    }

    case "meadow":
      return buildCurveBunting(["#f472b6", "#facc15", "#60a5fa", "#a78bfa", "#4ade80"], "#16a34a", {
        pinCharm: (x, y, idx, delay) =>
          buildHangingCharm(x, y, 10, "#16a34a", delay, (cx, cy) =>
            buildBlossom(cx, cy + 5, idx % 2 === 0 ? "#ffffff" : "#f9a8d4", 3)
          ),
      });

    case "sunshine": {
      let out = buildCatenaryCord("#d97706", 2.8, { pinColor: "#b45309", highlightColor: "#fde047" });
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        const p1 = sampleSwag(s, 0.22);
        const p2 = sampleSwag(s, 0.5);
        const p3 = sampleSwag(s, 0.78);
        out += buildBlossom(p1.x, p1.y + 3, "#ffffff", 3.3);
        out += buildHangingCharm(p2.x, p2.y, 7, "#b45309", ((s * 0.36) % 2.9).toFixed(2), (cx, cy) =>
          `<polygon points="${r1(cx)},${r1(cy)} ${r1(cx + 8)},${r1(cy + 4.5)} ${r1(cx + 8)},${r1(cy + 13.5)} ${r1(cx)},${r1(cy + 18)} ${r1(cx - 8)},${r1(cy + 13.5)} ${r1(cx - 8)},${r1(cy + 4.5)}" fill="#f59e0b" stroke="#b45309" stroke-width="1.2"/>` +
          `<circle cx="${r1(cx)}" cy="${r1(cy + 9)}" r="3.4" fill="#fde047" fill-opacity="0.88"/>`
        );
        out += buildBlossom(p3.x, p3.y + 3, "#fef08a", 3.3);
        if (s > 0 && s % 2 === 1) {
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 13, "#b45309", ((s * 0.44) % 3).toFixed(2), (cx, cy) =>
            `<ellipse cx="${r1(cx - 3.2)}" cy="${r1(cy + 2.5)}" rx="3.4" ry="2.2" fill="#ffffff" fill-opacity="0.85" stroke="#94a3b8" stroke-width="0.7"/>` +
            `<ellipse cx="${r1(cx + 3.2)}" cy="${r1(cy + 2.5)}" rx="3.4" ry="2.2" fill="#ffffff" fill-opacity="0.85" stroke="#94a3b8" stroke-width="0.7"/>` +
            `<ellipse cx="${r1(cx)}" cy="${r1(cy + 7.5)}" rx="6.2" ry="4.4" fill="#facc15" stroke="#1e293b" stroke-width="1"/>` +
            `<line x1="${r1(cx - 2)}" y1="${r1(cy + 3.5)}" x2="${r1(cx - 2)}" y2="${r1(cy + 11.5)}" stroke="#1e293b" stroke-width="1.8"/>` +
            `<line x1="${r1(cx + 2)}" y1="${r1(cy + 3.5)}" x2="${r1(cx + 2)}" y2="${r1(cy + 11.5)}" stroke="#1e293b" stroke-width="1.8"/>`
          );
        }
      }
      return wrapSvg(out);
    }

    case "sports":
      return buildCurveBunting(["#ef4444", "#3b82f6", "#eab308", "#22c55e"], "#334155", {
        trimColor: "#ffffff",
        pinCharm: (x, y, _idx, delay) =>
          buildHangingCharm(x, y, 12, "#334155", delay, (cx, cy) =>
            buildFourPointStar(cx, cy + 6.5, 6.8, "#eab308")
          ),
      });

    case "seaside":
      return buildCurveBunting(["#38bdf8", "#fb7185", "#fde047", "#2dd4bf", "#ffffff"], "#0891b2", {
        trimColor: "#e0f2fe",
        pinCharm: (x, y, idx, delay) =>
          buildHangingCharm(x, y, 12, "#0891b2", delay, (cx, cy) =>
            buildFourPointStar(cx, cy + 6.5, 7, idx % 2 === 0 ? "#fb7185" : "#fb923c")
          ),
      });

    case "explorer": {
      const colors = ["#f59e0b", "#fde047", "#fb923c", "#38bdf8"];
      const ts = [0.16, 0.38, 0.62, 0.84];
      let out = buildCatenaryCord("#0f766e", 2.8, { pinColor: "#134e4a", highlightColor: "#5eead4" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        for (const t of ts) {
          const p = sampleSwag(s, t);
          out += buildClippedBulb(p.x, p.y, colors[idx % colors.length], "#134e4a", ((idx * 0.29) % 2.6).toFixed(2), "globe");
          idx += 1;
        }
        if (s > 0) {
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 9, "#0f766e", ((s * 0.39) % 2.9).toFixed(2), (cx, cy) =>
            `<path d="M${r1(cx)},${r1(cy)} L${r1(cx + 6.5)},${r1(cy + 10)} L${r1(cx + 2.8)},${r1(cy + 10)} L${r1(cx + 8)},${r1(cy + 18)} L${r1(cx - 8)},${r1(cy + 18)} L${r1(cx - 2.8)},${r1(cy + 10)} L${r1(cx - 6.5)},${r1(cy + 10)} Z" fill="#0f766e"/>`
          );
        }
      }
      return wrapSvg(out);
    }

    case "backtoschool":
      return buildCurveBunting(["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6"], "#1e3a8a", {
        trimColor: "#ffffff",
        pinCharm: (x, y, idx, delay) =>
          buildHangingCharm(x, y, 12, "#1e3a8a", delay, (cx, cy) =>
            idx % 2 === 0
              ? buildFourPointStar(cx, cy + 6.5, 6.8, "#facc15")
              : `<path d="M${r1(cx - 5.5)},${r1(cy + 4)} L${r1(cx + 5.5)},${r1(cy + 4)} Q${r1(cx + 5)},${r1(cy + 13)} ${r1(cx)},${r1(cy + 14.5)} Q${r1(cx - 5)},${r1(cy + 13)} ${r1(cx - 5.5)},${r1(cy + 4)} Z" fill="#d97706"/>` +
                `<rect x="${r1(cx - 6.5)}" y="${r1(cy + 1)}" width="13" height="4.2" rx="2" fill="#78350f"/>`
          ),
      });

    case "halloween": {
      const colors = ["#f97316", "#a855f7", "#84cc16"];
      let out = buildCatenaryCord("#3b0764", 2.8, { pinColor: "#1e1b4b", highlightColor: "#c084fc" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        const pL = sampleSwag(s, 0.2);
        const pM = sampleSwag(s, 0.5);
        const pR = sampleSwag(s, 0.8);
        out += buildClippedBulb(pL.x, pL.y, colors[idx % colors.length], "#1e1b4b", ((idx * 0.33) % 2.6).toFixed(2), "globe");
        idx += 1;
        out += buildHangingCharm(pM.x, pM.y, 10, "#3b0764", ((s * 0.41) % 2.8).toFixed(2), (cx, cy) =>
          `<path d="M${r1(cx - 12)},${r1(cy + 6)} Q${r1(cx - 7)},${r1(cy - 1)} ${r1(cx - 3.5)},${r1(cy + 5)} L${r1(cx - 2)},${r1(cy + 2)} L${r1(cx)},${r1(cy + 5)} L${r1(cx + 2)},${r1(cy + 2)} L${r1(cx + 3.5)},${r1(cy + 5)} Q${r1(cx + 7)},${r1(cy - 1)} ${r1(cx + 12)},${r1(cy + 6)} Q${r1(cx + 7)},${r1(cy + 10)} ${r1(cx + 3.5)},${r1(cy + 8)} Q${r1(cx)},${r1(cy + 13)} ${r1(cx - 3.5)},${r1(cy + 8)} Q${r1(cx - 7)},${r1(cy + 10)} ${r1(cx - 12)},${r1(cy + 6)} Z" fill="#1e1b4b"/>`
        );
        out += buildClippedBulb(pR.x, pR.y, colors[idx % colors.length], "#1e1b4b", ((idx * 0.33) % 2.6).toFixed(2), "globe");
        idx += 1;
      }
      return wrapSvg(out);
    }

    case "sparklers": {
      const colors = ["#facc15", "#fb923c", "#f43f5e", "#c084fc", "#fde047"];
      let out = buildCatenaryCord("#312e81", 2.6, { pinColor: "#1e1b4b", highlightColor: "#a5b4fc" });
      let idx = 0;
      for (let s = 0; s < SWAG_COUNT; s += 1) {
        const pL = sampleSwag(s, 0.2);
        const pM = sampleSwag(s, 0.5);
        const pR = sampleSwag(s, 0.8);
        out += buildClippedBulb(pL.x, pL.y, colors[idx % colors.length], "#1e1b4b", ((idx * 0.29) % 2.4).toFixed(2), "globe");
        idx += 1;
        out += buildHangingCharm(pM.x, pM.y, 10, "#4f46e5", ((s * 0.35) % 2.8).toFixed(2), (cx, cy) =>
          buildSparkburstCharm(cx, cy + 7.5, 8, s % 2 === 0 ? "#facc15" : "#fb923c")
        );
        out += buildClippedBulb(pR.x, pR.y, colors[idx % colors.length], "#1e1b4b", ((idx * 0.29) % 2.4).toFixed(2), "globe");
        idx += 1;
        if (s > 0) {
          out += buildHangingCharm(s * SWAG_WIDTH, Y_PIN, 13, "#4f46e5", ((s * 0.43) % 3).toFixed(2), (cx, cy) =>
            buildFourPointStar(cx, cy + 6.5, 6.8, "#f43f5e")
          );
        }
      }
      return wrapSvg(out);
    }
  }
}
