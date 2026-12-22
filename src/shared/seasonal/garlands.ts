import type { SeasonalThemeId } from "./types";

const GARLAND_WIDTH = 1200;

function wrapSvg(content: string): string {
  return `<svg viewBox="0 0 ${GARLAND_WIDTH} 30" preserveAspectRatio="xMidYMin slice" class="seasonal-lights-svg">${content}</svg>`;
}

function buildSwagWire(count: number, stroke: string, strokeWidth = 2.2): string {
  const step = GARLAND_WIDTH / count;
  const path = Array.from({ length: count + 1 }, (_, i) => {
    const x = Math.round(i * step);
    const y = i % 2 === 0 ? 5 : 13;
    return i === 0 ? `M0,${y}` : `Q${Math.round(x - step / 2)},${i % 2 === 0 ? 15 : 4} ${x},${y}`;
  }).join(" ");
  return `<path d="${path}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round"/>`;
}

function buildFourPointStar(cx: number, cy: number, r: number, color: string, delay: string): string {
  const inner = (r * 0.34).toFixed(1);
  return (
    `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
    `<path d="M${cx},${cy - r} Q${cx + Number(inner)},${cy - Number(inner)} ${cx + r},${cy} ` +
    `Q${cx + Number(inner)},${cy + Number(inner)} ${cx},${cy + r} ` +
    `Q${cx - Number(inner)},${cy + Number(inner)} ${cx - r},${cy} ` +
    `Q${cx - Number(inner)},${cy - Number(inner)} ${cx},${cy - r} Z" fill="${color}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${Math.max(1.2, r * 0.22).toFixed(1)}" fill="#ffffff" fill-opacity="0.85"/>` +
    `</g>`
  );
}

function buildBulbGarland(
  colors: readonly string[],
  wireColor: string,
  capColor: string,
  count: number,
  options?: {
    shape?: "ellipse" | "circle";
    wireWidth?: number;
    charmAt?: (index: number, cx: number, cy: number, delay: string) => string | null;
  }
): string {
  const step = GARLAND_WIDTH / count;
  const wire = buildSwagWire(count, wireColor, options?.wireWidth ?? 2.2);
  const nodes = Array.from({ length: count }, (_, i) => {
    const cx = Math.round(i * step + step / 2);
    const cy = i % 2 === 0 ? 13 : 10;
    const delay = ((i * 0.31) % 2.5).toFixed(2);
    const custom = options?.charmAt?.(i, cx, cy, delay);
    if (custom) return custom;
    const color = colors[i % colors.length];
    if (options?.shape === "ellipse") {
      return (
        `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
        `<rect x="${cx - 3}" y="${cy - 4}" width="6" height="5" rx="1.5" fill="${capColor}"/>` +
        `<ellipse cx="${cx}" cy="${cy + 5}" rx="5" ry="7" fill="${color}"/>` +
        `<ellipse cx="${cx - 1.5}" cy="${cy + 3}" rx="1.6" ry="2.2" fill="#ffffff" fill-opacity="0.72"/>` +
        `</g>`
      );
    }
    return (
      `<g class="seasonal-bulb" style="--bulb-color:${color};animation-delay:${delay}s">` +
      `<rect x="${cx - 3}" y="${cy - 4}" width="6" height="5" rx="1.5" fill="${capColor}"/>` +
      `<circle cx="${cx}" cy="${cy + 5}" r="5.5" fill="${color}"/>` +
      `<circle cx="${cx - 1.6}" cy="${cy + 3.4}" r="1.5" fill="#ffffff" fill-opacity="0.65"/>` +
      `</g>`
    );
  }).join("");
  return wrapSvg(wire + nodes);
}

function buildBuntingMarkup(
  flags: readonly string[],
  cordColor: string,
  count = 18,
  accentAt?: (index: number, cx: number, cy: number, delay: string) => string | null
): string {
  const step = GARLAND_WIDTH / count;
  const wire = buildSwagWire(count, cordColor, 2.2);
  const items = Array.from({ length: count }, (_, i) => {
    const cx = Math.round(i * step + step / 2);
    const cy = i % 2 === 0 ? 10 : 8;
    const delay = ((i * 0.33) % 3).toFixed(2);
    const custom = accentAt?.(i, cx, cy, delay);
    if (custom) return custom;
    const color = flags[i % flags.length];
    return (
      `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy}px;animation-delay:${delay}s">` +
      `<path d="M${cx - 14},${cy - 2} L${cx + 14},${cy - 2} L${cx},${cy + 16} Z" fill="${color}" fill-opacity="0.92"/>` +
      `<circle cx="${cx}" cy="${cy + 1}" r="1.2" fill="#ffffff" fill-opacity="0.5"/>` +
      `</g>`
    );
  }).join("");
  return wrapSvg(wire + items);
}

function buildBlossomNode(cx: number, cy: number, color: string, delay: string): string {
  return (
    `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy}px;animation-delay:${delay}s">` +
    `<ellipse cx="${cx - 6}" cy="${cy + 1}" rx="4" ry="2.2" transform="rotate(-22 ${cx - 6} ${cy + 1})" fill="#22c55e" fill-opacity="0.8"/>` +
    `<circle cx="${cx}" cy="${cy + 1}" r="2.6" fill="${color}"/>` +
    `<circle cx="${cx + 4}" cy="${cy + 4}" r="2.6" fill="${color}"/>` +
    `<circle cx="${cx + 2.5}" cy="${cy + 8.5}" r="2.6" fill="${color}"/>` +
    `<circle cx="${cx - 2.5}" cy="${cy + 8.5}" r="2.6" fill="${color}"/>` +
    `<circle cx="${cx - 4}" cy="${cy + 4}" r="2.6" fill="${color}"/>` +
    `<circle cx="${cx}" cy="${cy + 5.2}" r="2.1" fill="#fef08a"/>` +
    `</g>`
  );
}

function buildHeartNode(cx: number, cy: number, color: string, delay: string): string {
  return (
    `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy - 2}px;animation-delay:${delay}s">` +
    `<path d="M${cx},${cy + 12} C${cx - 9},${cy + 5} ${cx - 9},${cy - 2} ${cx - 4},${cy - 2} ` +
    `C${cx - 1.5},${cy - 2} ${cx},${cy} ${cx},${cy + 1.5} C${cx},${cy} ${cx + 1.5},${cy - 2} ${cx + 4},${cy - 2} ` +
    `C${cx + 9},${cy - 2} ${cx + 9},${cy + 5} ${cx},${cy + 12} Z" fill="${color}"/>` +
    `</g>`
  );
}

export function buildLightsMarkup(theme: SeasonalThemeId): string {
  switch (theme) {
    case "none":
      return "";

    case "winter":
      return buildBulbGarland(
        ["#38bdf8", "#facc15", "#34d399", "#f43f5e", "#a78bfa"],
        "#1e3a5f",
        "#1e293b",
        20,
        { shape: "ellipse", wireWidth: 2.4 }
      );

    case "stargazing":
      return buildBulbGarland(["#38bdf8", "#818cf8", "#facc15", "#bae6fd"], "#64748b", "#334155", 18, {
        shape: "circle",
        charmAt: (i, cx, cy, delay) =>
          i % 3 === 1
            ? buildFourPointStar(cx, cy + 5, 7, i % 6 === 1 ? "#facc15" : "#38bdf8", delay)
            : null,
      });

    case "lanterns": {
      const colors = ["#ef4444", "#f59e0b", "#fb7185", "#facc15"];
      const count = 16;
      const step = GARLAND_WIDTH / count;
      const wire = buildSwagWire(count, "#b91c1c", 2.2);
      const nodes = Array.from({ length: count }, (_, i) => {
        const cx = Math.round(i * step + step / 2);
        const cy = i % 2 === 0 ? 11 : 9;
        const delay = ((i * 0.36) % 2.8).toFixed(2);
        if (i % 4 === 2) {
          return buildHeartNode(cx, cy + 1, "#fb7185", delay);
        }
        const color = colors[i % colors.length];
        return (
          `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy - 2}px;animation-delay:${delay}s">` +
          `<rect x="${cx - 4}" y="${cy - 1}" width="8" height="2.4" rx="1" fill="#92400e"/>` +
          `<rect x="${cx - 7.5}" y="${cy + 1}" width="15" height="11" rx="5.5" fill="${color}"/>` +
          `<ellipse cx="${cx}" cy="${cy + 6.5}" rx="3.2" ry="4.5" fill="#fef08a" fill-opacity="0.45"/>` +
          `<rect x="${cx - 3.5}" y="${cy + 11.5}" width="7" height="2" rx="1" fill="#92400e"/>` +
          `<line x1="${cx}" y1="${cy + 13.5}" x2="${cx}" y2="${cy + 17}" stroke="#f59e0b" stroke-width="1.4" stroke-linecap="round"/>` +
          `</g>`
        );
      }).join("");
      return wrapSvg(wire + nodes);
    }

    case "spring": {
      const blossoms = ["#f472b6", "#facc15", "#38bdf8", "#c084fc", "#fb7185"];
      const count = 16;
      const step = GARLAND_WIDTH / count;
      const vine = buildSwagWire(count, "#16a34a", 2.2);
      const flowers = Array.from({ length: count }, (_, i) => {
        const cx = Math.round(i * step + step / 2);
        const cy = i % 2 === 0 ? 12 : 10;
        const delay = ((i * 0.4) % 3).toFixed(2);
        return buildBlossomNode(cx, cy, blossoms[i % blossoms.length], delay);
      }).join("");
      return wrapSvg(vine + flowers);
    }

    case "meadow":
      return buildBuntingMarkup(
        ["#f472b6", "#facc15", "#60a5fa", "#a78bfa", "#4ade80"],
        "#16a34a",
        18,
        (i, cx, cy, delay) => (i % 4 === 1 ? buildBlossomNode(cx, cy - 1, "#ffffff", delay) : null)
      );

    case "sunshine": {
      const count = 16;
      const step = GARLAND_WIDTH / count;
      const cord = buildSwagWire(count, "#d97706", 2.2);
      const charms = Array.from({ length: count }, (_, i) => {
        const cx = Math.round(i * step + step / 2);
        const cy = i % 2 === 0 ? 12 : 10;
        const delay = ((i * 0.38) % 2.9).toFixed(2);
        if (i % 2 === 0) {
          return buildBlossomNode(cx, cy, i % 4 === 0 ? "#ffffff" : "#fef08a", delay);
        }
        return (
          `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy}px;animation-delay:${delay}s">` +
          `<polygon points="${cx},${cy - 1} ${cx + 6.5},${cy + 2.5} ${cx + 6.5},${cy + 9.5} ${cx},${cy + 13} ${cx - 6.5},${cy + 9.5} ${cx - 6.5},${cy + 2.5}" fill="#f59e0b" stroke="#b45309" stroke-width="1"/>` +
          `<circle cx="${cx}" cy="${cy + 6}" r="2.6" fill="#fde047" fill-opacity="0.85"/>` +
          `</g>`
        );
      }).join("");
      return wrapSvg(cord + charms);
    }

    case "sports":
      return buildBuntingMarkup(["#ef4444", "#3b82f6", "#eab308", "#22c55e"], "#334155", 20);

    case "seaside":
      return buildBuntingMarkup(
        ["#38bdf8", "#fb7185", "#fde047", "#2dd4bf", "#ffffff"],
        "#0891b2",
        18,
        (i, cx, cy, delay) =>
          i % 5 === 2 ? buildFourPointStar(cx, cy + 5, 6.5, "#fb923c", delay) : null
      );

    case "explorer":
      return buildBulbGarland(["#f59e0b", "#fde047", "#38bdf8", "#fb923c"], "#0f766e", "#134e4a", 18, {
        shape: "circle",
        charmAt: (i, cx, cy, delay) =>
          i % 4 === 3
            ? `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy - 2}px;animation-delay:${delay}s">` +
              `<path d="M${cx},${cy - 1} L${cx + 7},${cy + 10} L${cx + 3},${cy + 10} L${cx + 8},${cy + 16} L${cx - 8},${cy + 16} L${cx - 3},${cy + 10} L${cx - 7},${cy + 10} Z" fill="#0f766e"/>` +
              `</g>`
            : null,
      });

    case "backtoschool":
      return buildBuntingMarkup(
        ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6"],
        "#1e3a8a",
        18,
        (i, cx, cy, delay) =>
          i % 4 === 2 ? buildFourPointStar(cx, cy + 5, 6.5, "#facc15", delay) : null
      );

    case "halloween":
      return buildBulbGarland(["#f97316", "#a855f7", "#84cc16"], "#3b0764", "#1e1b4b", 16, {
        shape: "circle",
        charmAt: (i, cx, cy, delay) =>
          i % 4 === 2
            ? `<g class="seasonal-sway" style="transform-origin:${cx}px ${cy - 2}px;animation-delay:${delay}s">` +
              `<path d="M${cx - 10},${cy + 4} Q${cx - 6},${cy - 2} ${cx - 3},${cy + 3} L${cx - 2},${cy + 1} L${cx},${cy + 3} L${cx + 2},${cy + 1} L${cx + 3},${cy + 3} Q${cx + 6},${cy - 2} ${cx + 10},${cy + 4} Q${cx + 6},${cy + 8} ${cx + 3},${cy + 6} Q${cx},${cy + 10} ${cx - 3},${cy + 6} Q${cx - 6},${cy + 8} ${cx - 10},${cy + 4} Z" fill="#1e1b4b"/>` +
              `</g>`
            : null,
      });

    case "sparklers":
      return buildBulbGarland(
        ["#facc15", "#fb923c", "#f43f5e", "#c084fc", "#fde047"],
        "#312e81",
        "#1e1b4b",
        20,
        {
          shape: "circle",
          charmAt: (i, cx, cy, delay) =>
            i % 4 === 0 ? buildFourPointStar(cx, cy + 5, 7, "#fde047", delay) : null,
        }
      );
  }
}
