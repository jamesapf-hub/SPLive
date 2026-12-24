import type { CSSProperties } from "react";
import { TileIcon, type TileIconName } from "./TileIcon";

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
              <span className="hub-card-title" style={{ color: item.accent }}>
                {item.title}
              </span>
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
