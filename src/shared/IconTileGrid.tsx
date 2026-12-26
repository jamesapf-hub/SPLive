import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { TileIcon, type TileIconName } from "./TileIcon";

function FitTitle({ title, color }: { title: string; color: string }) {
  const ref = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      el.style.fontSize = "";
      el.style.whiteSpace = "nowrap";
      const avail = el.clientWidth;
      const needed = el.scrollWidth;
      if (avail <= 0) return;
      if (needed > avail + 0.5) {
        const basePx = parseFloat(window.getComputedStyle(el).fontSize) || 18;
        const scaled = Math.max(12.5, Math.floor(basePx * (avail / needed) * 10) / 10);
        el.style.fontSize = `${scaled}px`;
        if (el.scrollWidth > el.clientWidth + 1) {
          el.style.whiteSpace = "normal";
        }
      }
    };

    fit();
    if (document.fonts?.ready) {
      void document.fonts.ready.then(fit);
    }

    let rafId = 0;
    const scheduleFit = () => {
      if (cancelled) return;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        fit();
      });
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleFit) : null;
    ro?.observe(el);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [title]);

  return (
    <span ref={ref} className="hub-card-title" style={{ color }}>
      {title}
    </span>
  );
}

export interface IconTileItem {
  id: string;
  title: string;
  sub?: string;
  icon: TileIconName;
  accent: string;
  bg: string;
  border: string;
  href?: string;
  onClick?: () => void;
  autoFocus?: boolean;
}

interface IconTileGridProps {
  items: IconTileItem[];
  ariaLabel?: string;
}

export function IconTileGrid({ items, ariaLabel }: IconTileGridProps) {
  const gridCls =
    items.length >= 6
      ? "hub-grid hub-grid--six"
      : items.length === 5
        ? "hub-grid hub-grid--five"
        : items.length === 4
          ? "hub-grid hub-grid--four"
          : items.length === 3
            ? "hub-grid hub-grid--three"
            : items.length === 2
              ? "hub-grid hub-grid--two"
              : "hub-grid hub-grid--single";

  return (
    <div className={gridCls} aria-label={ariaLabel}>
      {items.map((item) => {
        const style = {
          borderColor: item.border,
          backgroundColor: item.bg,
          "--blast-hover": item.accent,
          "--tile-accent": item.accent,
        } as CSSProperties;

        const content = (
          <>
            <span className="hub-icon-box hub-icon-box--custom" aria-hidden="true">
              <TileIcon name={item.icon} />
            </span>
            <span className="hub-card-text">
              <FitTitle title={item.title} color={item.accent} />
              {item.sub && <span className="hub-card-sub">{item.sub}</span>}
            </span>
          </>
        );

        if (item.href) {
          return (
            <a
              key={item.id}
              className="hub-card hub-card--icon-tile"
              href={item.href}
              style={style}
            >
              {content}
            </a>
          );
        }

        return (
          <button
            key={item.id}
            type="button"
            className="hub-card hub-card--icon-tile hub-card--btn"
            style={style}
            onClick={item.onClick}
            autoFocus={item.autoFocus}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}
