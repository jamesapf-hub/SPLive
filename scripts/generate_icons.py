"""Generate unified year-colour-coded PWA icons for Primary Practice.

Colour = Year (or All-Years neutral/accent).
Layout = Top-left Y# pill + crisp centred white symbol + bottom darker subject strip.
"""

import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "public" / "icons"

# (folder, bg_hex, accent_hex, year_badge, symbol, strip_label, include_maskable)
SPECS: list[tuple[str, str, str, str | None, str, str, bool]] = [
    ("hub", "#1E293B", "#0F172A", None, "HUB", "", False),
    # 5-Min Blast per year
    ("blast-y1", "#EA580C", "#C2410C", "Y1", "BOLT", "BLAST", True),
    ("blast-y2", "#D97706", "#B45309", "Y2", "BOLT", "BLAST", True),
    ("blast-y3", "#2563EB", "#1D4ED8", "Y3", "BOLT", "BLAST", True),
    ("blast-y4", "#059669", "#047857", "Y4", "BOLT", "BLAST", True),
    ("blast-y5", "#7C3AED", "#6D28D9", "Y5", "BOLT", "BLAST", True),
    ("blast-y6", "#E11D48", "#BE123C", "Y6", "BOLT", "BLAST", True),
    # Numbers per year
    ("maths-y1", "#EA580C", "#C2410C", "Y1", "+−", "NUMBERS", True),
    ("maths-y2", "#D97706", "#B45309", "Y2", "+−", "NUMBERS", True),
    ("maths-y3", "#2563EB", "#1D4ED8", "Y3", "+−", "NUMBERS", True),
    ("maths-y4", "#059669", "#047857", "Y4", "×", "NUMBERS", True),
    ("maths-y5", "#7C3AED", "#6D28D9", "Y5", "+−", "NUMBERS", True),
    ("maths-y6", "#E11D48", "#BE123C", "Y6", "+−", "NUMBERS", True),
    ("quick-maths", "#0284C7", "#0369A1", None, "+−", "NUMBERS", True),
    ("times-tables", "#059669", "#047857", "Y4", "×", "TABLES", True),
    ("year-6-maths", "#E11D48", "#BE123C", "Y6", "+−", "NUMBERS", True),
    # Words / Phonics / Reading / SPaG
    ("phonics", "#EA580C", "#C2410C", "Y1", "Ph", "PHONICS", True),
    ("reading", "#0D9488", "#0F766E", None, "Rd", "READ", True),
    ("year-6-gps", "#E11D48", "#BE123C", "Y6", "Aa", "SPAG", True),
    ("year-1", "#EA580C", "#C2410C", "Y1", "Ph", "WORDS", True),
    ("year-2", "#D97706", "#B45309", "Y2", "Abc", "WORDS", True),
    ("year-3", "#2563EB", "#1D4ED8", "Y3", "Abc", "WORDS", True),
    ("year-4", "#059669", "#047857", "Y4", "Abc", "WORDS", True),
    ("year-5", "#7C3AED", "#6D28D9", "Y5", "Abc", "WORDS", True),
    ("year-6", "#E11D48", "#BE123C", "Y6", "Abc", "WORDS", True),
]


def load_bold_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\calibrib.ttf",
        r"C:\Windows\Fonts\verdanab.ttf",
    ]
    for path in candidates:
        if pathlib.Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def hex_rgb(value: str) -> tuple[int, int, int]:
    h = value.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def draw_bolt(draw: ImageDraw.ImageDraw, cx: int, cy: int, h: int, fill: tuple[int, int, int, int]) -> None:
    """Draw a crisp balanced vector lightning bolt centred at (cx, cy)."""
    w = int(h * 0.68)
    pts = [
        (cx + int(w * 0.14), cy - int(h * 0.50)),  # top-right peak
        (cx - int(w * 0.44), cy + int(h * 0.05)),  # mid-left edge
        (cx - int(w * 0.02), cy + int(h * 0.05)),  # inner-left notch
        (cx - int(w * 0.18), cy + int(h * 0.50)),  # bottom-left tip
        (cx + int(w * 0.44), cy - int(h * 0.06)),  # mid-right edge
        (cx + int(w * 0.02), cy - int(h * 0.06)),  # inner-right notch
    ]
    draw.polygon(pts, fill=fill)


def draw_multiply(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    arm: int,
    stroke: int,
    fill: tuple[int, int, int, int],
) -> None:
    """Draw a crisp rounded-cap multiplication cross centred at (cx, cy)."""
    draw.line([(cx - arm, cy - arm), (cx + arm, cy + arm)], fill=fill, width=stroke)
    draw.line([(cx - arm, cy + arm), (cx + arm, cy - arm)], fill=fill, width=stroke)
    r = stroke // 2
    for px, py in [
        (cx - arm, cy - arm),
        (cx + arm, cy + arm),
        (cx - arm, cy + arm),
        (cx + arm, cy - arm),
    ]:
        draw.ellipse([px - r, py - r, px + r, py + r], fill=fill)


def draw_plus_minus(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    span: int,
    stroke: int,
    fill: tuple[int, int, int, int],
) -> None:
    """Draw crisp vector + and − bars side-by-side."""
    r = stroke // 2
    arm = int(span * 0.40)
    gap = int(span * 0.18)
    pcx = cx - arm - gap
    mcx = cx + arm + gap

    # Plus vertical + horizontal
    draw.rounded_rectangle([pcx - r, cy - arm, pcx + r, cy + arm], radius=r, fill=fill)
    draw.rounded_rectangle([pcx - arm, cy - r, pcx + arm, cy + r], radius=r, fill=fill)
    # Minus horizontal
    draw.rounded_rectangle([mcx - arm, cy - r, mcx + arm, cy + r], radius=r, fill=fill)


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    cx: int,
    cy: int,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    fill: tuple[int, int, int, int],
) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw // 2 - bbox[0], cy - th // 2 - bbox[1]), text, font=font, fill=fill)


def draw_hub_icon(s: int, bg_hex: str) -> Image.Image:
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img, "RGBA")
    bg = hex_rgb(bg_hex)
    white = (255, 255, 255, 255)

    radius = int(s * 0.22)
    draw.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=bg)
    ring_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    inner_pad = int(s * 0.055)
    ImageDraw.Draw(ring_layer).rounded_rectangle(
        [inner_pad, inner_pad, s - inner_pad, s - inner_pad],
        radius=int(s * 0.17),
        outline=(255, 255, 255, 48),
        width=max(2, int(s * 0.012)),
    )
    img = Image.alpha_composite(img, ring_layer)
    draw = ImageDraw.Draw(img)

    # Three vertical mini-cards: Blast (amber), Numbers (blue), Words (emerald)
    pad_x = int(s * 0.12)
    gap = int(s * 0.045)
    card_w = (s - pad_x * 2 - gap * 2) // 3
    card_h = int(s * 0.56)
    top = (s - card_h) // 2
    r = int(s * 0.06)

    cards = [
        ("#D97706", "BOLT"),
        ("#2563EB", "×"),
        ("#059669", "A"),
    ]
    for i, (color_hex, glyph) in enumerate(cards):
        x0 = pad_x + i * (card_w + gap)
        x1 = x0 + card_w
        cx = (x0 + x1) // 2
        cy = top + card_h // 2
        draw.rounded_rectangle([x0, top, x1, top + card_h], radius=r, fill=hex_rgb(color_hex))
        if glyph == "BOLT":
            draw_bolt(draw, cx, cy, int(card_h * 0.52), white)
        elif glyph == "×":
            draw_multiply(draw, cx, cy, int(card_w * 0.25), max(4, int(s * 0.036)), white)
        else:
            font = load_bold_font(int(card_h * 0.46))
            draw_centered_text(draw, cx, cy, glyph, font, white)

    return img


def draw_icon(
    size: int,
    bg_hex: str,
    accent_hex: str,
    year_badge: str | None,
    symbol: str,
    strip_label: str,
    maskable: bool,
) -> Image.Image:
    scale = 2
    s = size * scale

    if symbol == "HUB":
        return draw_hub_icon(s, bg_hex).resize((size, size), Image.Resampling.LANCZOS)

    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    bg = hex_rgb(bg_hex)
    accent = hex_rgb(accent_hex)
    white = (255, 255, 255, 255)

    # Outer tile
    if maskable:
        draw.rectangle([0, 0, s, s], fill=bg)
        safe_x0 = int(s * 0.14)
        safe_x1 = int(s * 0.86)
        safe_y0 = int(s * 0.14)
        safe_y1 = int(s * 0.86)
        # Subtle inner safe-zone backing strip for maskable icons
        strip_h = int(s * 0.17)
        strip_y0 = safe_y1 - strip_h
        draw.rounded_rectangle(
            [safe_x0, strip_y0, safe_x1, safe_y1],
            radius=int(s * 0.055),
            fill=accent,
        )
        strip_font_size = int(s * 0.095)
        badge_font_size = int(s * 0.095)
        badge_h = int(s * 0.145)
        badge_w = int(s * 0.24)
        badge_x0 = safe_x0
        badge_y0 = safe_y0
    else:
        radius = int(s * 0.22)
        draw.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=bg)
        # Draw bottom accent band clipped cleanly to the rounded tile shape
        strip_h = int(s * 0.23)
        strip_y0 = s - strip_h
        tile_mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(tile_mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=255)
        band_mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(band_mask).rectangle([0, strip_y0, s, s], fill=255)
        clipped_band = Image.new("RGBA", (s, s), (*accent, 255))
        from PIL import ImageChops
        final_mask = ImageChops.multiply(tile_mask, band_mask)
        img.paste(clipped_band, (0, 0), final_mask)
        draw = ImageDraw.Draw(img, "RGBA")

        # Subtle translucent inner bevel ring (alpha-composited cleanly)
        ring_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        inner_pad = int(s * 0.045)
        ImageDraw.Draw(ring_layer).rounded_rectangle(
            [inner_pad, inner_pad, s - inner_pad, s - inner_pad],
            radius=int(s * 0.18),
            outline=(255, 255, 255, 48),
            width=max(2, int(s * 0.01)),
        )
        img = Image.alpha_composite(img, ring_layer)
        draw = ImageDraw.Draw(img)
        safe_x0 = 0
        safe_x1 = s
        safe_y0 = int(s * 0.08)
        safe_y1 = s - int(s * 0.02)
        strip_font_size = int(s * 0.115)
        badge_font_size = int(s * 0.115)
        badge_h = int(s * 0.17)
        badge_w = int(s * 0.28)
        badge_x0 = int(s * 0.095)
        badge_y0 = int(s * 0.095)

    # Bottom strip label
    if strip_label:
        strip_font = load_bold_font(strip_font_size)
        strip_cy = (strip_y0 + safe_y1) // 2
        draw_centered_text(draw, s // 2, strip_cy, strip_label, strip_font, white)

    # Top-left Year badge pill (only for year-specific apps)
    if year_badge:
        bx1 = badge_x0 + badge_w
        by1 = badge_y0 + badge_h
        draw.rounded_rectangle(
            [badge_x0, badge_y0, bx1, by1],
            radius=badge_h // 2,
            fill=white,
        )
        badge_font = load_bold_font(badge_font_size)
        draw_centered_text(
            draw,
            (badge_x0 + bx1) // 2,
            (badge_y0 + by1) // 2,
            year_badge,
            badge_font,
            (*bg, 255),
        )
        content_top = by1 + int(s * 0.015)
    else:
        content_top = safe_y0 + int(s * 0.03)

    content_bottom = strip_y0 - int(s * 0.015)
    cx = s // 2
    cy = (content_top + content_bottom) // 2
    avail_h = max(10, content_bottom - content_top)

    if symbol == "BOLT":
        draw_bolt(draw, cx, cy, int(avail_h * 0.86), white)
    elif symbol == "×":
        arm = int(avail_h * 0.34)
        stroke = max(6, int(avail_h * 0.19))
        draw_multiply(draw, cx, cy, arm, stroke, white)
    elif symbol == "+−":
        span = int(avail_h * 0.78 if not maskable else avail_h * 0.88)
        stroke = max(6, int(avail_h * 0.155))
        draw_plus_minus(draw, cx, cy, span, stroke, white)
    else:
        font_ratio = 0.68 if len(symbol) <= 2 else 0.56
        font = load_bold_font(int(avail_h * font_ratio))
        draw_centered_text(draw, cx, cy, symbol, font, white)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    for folder, bg, accent, year_badge, symbol, strip_label, include_maskable in SPECS:
        out = ICONS_DIR / folder
        out.mkdir(parents=True, exist_ok=True)
        draw_icon(192, bg, accent, year_badge, symbol, strip_label, False).save(out / "icon-192.png")
        draw_icon(512, bg, accent, year_badge, symbol, strip_label, False).save(out / "icon-512.png")
        draw_icon(180, bg, accent, year_badge, symbol, strip_label, False).save(out / "apple-touch-icon.png")
        if include_maskable:
            draw_icon(512, bg, accent, year_badge, symbol, strip_label, True).save(
                out / "icon-maskable-512.png"
            )
        print(f"Generated icons in {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
