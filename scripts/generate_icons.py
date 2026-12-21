"""Generate unified Fredoka Bold Year-colour PWA icons for Primary Practice.

Canonical installable set:
- hub (slate, 3-tile Primary Practice emblem)
- maths-y1..maths-y6 (Year 1–6 Numbers: equal-size Y# + rounded + − × ÷)
- year-1..year-6 (Year 1–6 Words: equal-size Y# + tracked white WORDS)

All icons are generated at 2× supersampling with Android circle-safe proportions.
"""

import math
import pathlib
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
ICONS_DIR = ROOT / "public" / "icons"
FREDOKA_PATH = pathlib.Path(__file__).resolve().parent / "fonts" / "Fredoka-Bold.ttf"

WHITE = (255, 255, 255, 255)

# (year, light_hex, mid_hex, dark_hex)
YEARS: list[tuple[int, str, str, str]] = [
    (1, "#FB923C", "#EA580C", "#C2410C"),
    (2, "#FBBF24", "#D97706", "#B45309"),
    (3, "#60A5FA", "#2563EB", "#1D4ED8"),
    (4, "#10B981", "#059669", "#047857"),
    (5, "#A78BFA", "#7C3AED", "#6D28D9"),
    (6, "#FB7185", "#E11D48", "#BE123C"),
]


def load_fredoka(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    if FREDOKA_PATH.exists():
        return ImageFont.truetype(str(FREDOKA_PATH), size)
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


def draw_centered_text(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    fill: tuple[int, int, int, int],
) -> None:
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw / 2 - bbox[0], cy - th / 2 - bbox[1]), text, font=font, fill=fill)


def draw_tracked_text(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    text: str,
    font: ImageFont.FreeTypeFont | ImageFont.ImageFont,
    fill: tuple[int, int, int, int],
    tracking: float = 0.0,
) -> None:
    widths: list[int] = []
    bboxes: list[tuple[int, int, int, int]] = []
    for ch in text:
        bb = draw.textbbox((0, 0), ch, font=font)
        bboxes.append(bb)
        widths.append(bb[2] - bb[0])
    total_w = sum(widths) + tracking * (len(text) - 1)
    ref_bb = draw.textbbox((0, 0), text, font=font)
    ref_h = ref_bb[3] - ref_bb[1]
    y_top = cy - ref_h / 2 - ref_bb[1]
    x = cx - total_w / 2
    for ch, bb, w in zip(text, bboxes, widths):
        draw.text((x - bb[0], y_top), ch, font=font, fill=fill)
        x += w + tracking


def make_radial_bg(
    s: int,
    c_inner: tuple[int, int, int],
    c_outer: tuple[int, int, int],
    cy_bias: float = 0.30,
) -> Image.Image:
    g = 128
    small = Image.new("RGBA", (g, g))
    px = small.load()
    cx = g * 0.5
    cy = g * cy_bias
    max_d = g * 0.78
    for y in range(g):
        for x in range(g):
            t = min(1.0, math.hypot(x - cx, y - cy) / max_d)
            t = t * t * (3 - 2 * t)
            r = int(c_inner[0] + (c_outer[0] - c_inner[0]) * t)
            gr = int(c_inner[1] + (c_outer[1] - c_inner[1]) * t)
            b = int(c_inner[2] + (c_outer[2] - c_inner[2]) * t)
            px[x, y] = (r, gr, b, 255)
    return small.resize((s, s), Image.Resampling.BICUBIC)


def draw_bolt(draw: ImageDraw.ImageDraw, cx: int, cy: int, h: int, fill: tuple[int, int, int, int]) -> None:
    w = int(h * 0.68)
    pts = [
        (cx + int(w * 0.14), cy - int(h * 0.50)),
        (cx - int(w * 0.44), cy + int(h * 0.05)),
        (cx - int(w * 0.02), cy + int(h * 0.05)),
        (cx - int(w * 0.18), cy + int(h * 0.50)),
        (cx + int(w * 0.44), cy - int(h * 0.06)),
        (cx + int(w * 0.02), cy - int(h * 0.06)),
    ]
    draw.polygon(pts, fill=fill)


def draw_multiply(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    arm: float,
    stroke: int,
    fill: tuple[int, int, int, int],
) -> None:
    draw.line([(cx - arm, cy - arm), (cx + arm, cy + arm)], fill=fill, width=stroke)
    draw.line([(cx - arm, cy + arm), (cx + arm, cy - arm)], fill=fill, width=stroke)
    r = stroke / 2
    for px, py in [
        (cx - arm, cy - arm),
        (cx + arm, cy + arm),
        (cx - arm, cy + arm),
        (cx + arm, cy - arm),
    ]:
        draw.ellipse([px - r, py - r, px + r, py + r], fill=fill)


def draw_ops_row(
    draw: ImageDraw.ImageDraw,
    cx: float,
    cy: float,
    total_w: float,
    stroke: float,
    fill: tuple[int, int, int, int],
) -> None:
    """Draw rounded-stroke vector +  −  ×  ÷ centred at (cx, cy)."""
    r = stroke / 2
    arm = total_w * 0.088
    step = (total_w - arm * 2) / 3.0
    xs = [cx - total_w / 2 + arm + i * step for i in range(4)]

    # + (plus)
    px = xs[0]
    draw.rounded_rectangle([px - arm, cy - r, px + arm, cy + r], radius=r, fill=fill)
    draw.rounded_rectangle([px - r, cy - arm, px + r, cy + arm], radius=r, fill=fill)

    # − (minus)
    mx = xs[1]
    draw.rounded_rectangle([mx - arm, cy - r, mx + arm, cy + r], radius=r, fill=fill)

    # × (multiply)
    tx = xs[2]
    d_arm = arm * 0.76
    sw = max(2, int(round(stroke)))
    draw.line([(tx - d_arm, cy - d_arm), (tx + d_arm, cy + d_arm)], fill=fill, width=sw)
    draw.line([(tx - d_arm, cy + d_arm), (tx + d_arm, cy - d_arm)], fill=fill, width=sw)
    for ex, ey in [
        (tx - d_arm, cy - d_arm),
        (tx + d_arm, cy + d_arm),
        (tx - d_arm, cy + d_arm),
        (tx + d_arm, cy - d_arm),
    ]:
        draw.ellipse([ex - r, ey - r, ex + r, ey + r], fill=fill)

    # ÷ (divide)
    dx = xs[3]
    draw.rounded_rectangle([dx - arm, cy - r, dx + arm, cy + r], radius=r, fill=fill)
    dot_r = stroke * 0.62
    dot_off = arm * 0.84
    draw.ellipse([dx - dot_r, cy - dot_off - dot_r, dx + dot_r, cy - dot_off + dot_r], fill=fill)
    draw.ellipse([dx - dot_r, cy + dot_off - dot_r, dx + dot_r, cy + dot_off + dot_r], fill=fill)


def draw_hub_icon(size: int, opaque: bool = False) -> Image.Image:
    s = size * 2
    bg = hex_rgb("#1E293B")
    img = Image.new("RGBA", (s, s), (*bg, 255) if opaque else (0, 0, 0, 0))
    draw = ImageDraw.Draw(img, "RGBA")

    if not opaque:
        radius = int(s * 0.22)
        draw.rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=(*bg, 255))
        ring_layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        inner_pad = int(s * 0.055)
        ImageDraw.Draw(ring_layer).rounded_rectangle(
            [inner_pad, inner_pad, s - inner_pad, s - inner_pad],
            radius=int(s * 0.17),
            outline=(255, 255, 255, 48),
            width=max(2, int(s * 0.012)),
        )
        img = Image.alpha_composite(img, ring_layer)
        draw = ImageDraw.Draw(img, "RGBA")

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
        draw.rounded_rectangle([x0, top, x1, top + card_h], radius=r, fill=(*hex_rgb(color_hex), 255))
        if glyph == "BOLT":
            draw_bolt(draw, cx, cy, int(card_h * 0.52), WHITE)
        elif glyph == "×":
            draw_multiply(draw, cx, cy, int(card_w * 0.25), max(4, int(s * 0.036)), WHITE)
        else:
            font = load_fredoka(int(card_h * 0.48))
            draw_centered_text(draw, cx, cy, glyph, font, WHITE)

    out = img.resize((size, size), Image.Resampling.LANCZOS)
    return out.convert("RGB") if opaque else out


def draw_year_icon(
    size: int,
    hero_text: str,
    light_hex: str,
    mid_hex: str,
    dark_hex: str,
    sub_kind: str,
    variant: str,
) -> Image.Image:
    """variant: 'rounded' (any PNG), 'opaque' (apple-touch-icon), or 'maskable' (Android adaptive).
    sub_kind: 'ops' (+ − × ÷), or a literal tracked uppercase label (e.g. 'WORDS', 'MODE').
    """
    s = size * 2
    c_light = hex_rgb(light_hex)
    c_mid = hex_rgb(mid_hex)
    c_dark = hex_rgb(dark_hex)

    # Full-bleed gradient background with soft upper sheen
    img = make_radial_bg(s, c_mid, c_dark, cy_bias=0.30)
    sheen = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(sheen).ellipse(
        [int(s * 0.08), int(-s * 0.25), int(s * 0.92), int(s * 0.55)],
        fill=c_light + (55,),
    )
    sheen = sheen.filter(ImageFilter.GaussianBlur(radius=int(s * 0.09)))
    img = Image.alpha_composite(img, sheen)

    shadow_rgba = (max(0, c_dark[0] // 2), max(0, c_dark[1] // 2), max(0, c_dark[2] // 2), 90)

    if variant == "maskable":
        hero_font = load_fredoka(int(s * 0.36))
        hero_cy = s * 0.43
        sub_cy = s * 0.685
        ops_w = s * 0.47
        ops_stroke = s * 0.021
        word_font = load_fredoka(int(s * 0.106))
        tracking = s * 0.008
    else:
        hero_font = load_fredoka(int(s * 0.43))
        hero_cy = s * 0.415
        sub_cy = s * 0.720
        ops_w = s * 0.56
        ops_stroke = s * 0.025
        word_font = load_fredoka(int(s * 0.125))
        tracking = s * 0.010

    sh = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    fg = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fg, "RGBA")

    draw_centered_text(sd, s / 2, hero_cy + int(s * 0.016), hero_text, hero_font, shadow_rgba)
    draw_centered_text(fd, s / 2, hero_cy, hero_text, hero_font, WHITE)

    if sub_kind == "ops":
        draw_ops_row(sd, s / 2, sub_cy + int(s * 0.012), ops_w, ops_stroke, shadow_rgba)
        draw_ops_row(fd, s / 2, sub_cy, ops_w, ops_stroke, WHITE)
    else:
        draw_tracked_text(sd, s / 2, sub_cy + int(s * 0.012), sub_kind, word_font, shadow_rgba, tracking=tracking)
        draw_tracked_text(fd, s / 2, sub_cy, sub_kind, word_font, WHITE, tracking=tracking)

    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(radius=int(s * 0.012))))
    img = Image.alpha_composite(img, fg)

    if variant == "rounded":
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=255)
        rounded = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        rounded.paste(img, (0, 0), mask)
        return rounded.resize((size, size), Image.Resampling.LANCZOS)

    return img.resize((size, size), Image.Resampling.LANCZOS).convert("RGB")


def main() -> None:
    if not FREDOKA_PATH.exists():
        print(f"Warning: {FREDOKA_PATH} not found; using system fallback font.")

    hub_dir = ICONS_DIR / "hub"
    hub_dir.mkdir(parents=True, exist_ok=True)
    draw_hub_icon(192, opaque=False).save(hub_dir / "icon-192.png")
    draw_hub_icon(512, opaque=False).save(hub_dir / "icon-512.png")
    draw_hub_icon(180, opaque=True).save(hub_dir / "apple-touch-icon.png")
    print(f"Generated icons in {hub_dir.relative_to(ROOT)}")

    for folder, sub_kind in (("maths-reception", "ops"), ("reception", "WORDS")):
        rec_dir = ICONS_DIR / folder
        rec_dir.mkdir(parents=True, exist_ok=True)
        draw_year_icon(192, "R", "#22D3EE", "#0891B2", "#0E7490", sub_kind, "rounded").save(rec_dir / "icon-192.png")
        draw_year_icon(512, "R", "#22D3EE", "#0891B2", "#0E7490", sub_kind, "rounded").save(rec_dir / "icon-512.png")
        draw_year_icon(180, "R", "#22D3EE", "#0891B2", "#0E7490", sub_kind, "opaque").save(rec_dir / "apple-touch-icon.png")
        draw_year_icon(512, "R", "#22D3EE", "#0891B2", "#0E7490", sub_kind, "maskable").save(rec_dir / "icon-maskable-512.png")
        print(f"Generated icons in {rec_dir.relative_to(ROOT)}")

    for year, light_hex, mid_hex, dark_hex in YEARS:
        for folder, sub_kind in ((f"maths-y{year}", "ops"), (f"year-{year}", "WORDS")):
            out = ICONS_DIR / folder
            out.mkdir(parents=True, exist_ok=True)
            draw_year_icon(192, f"Y{year}", light_hex, mid_hex, dark_hex, sub_kind, "rounded").save(out / "icon-192.png")
            draw_year_icon(512, f"Y{year}", light_hex, mid_hex, dark_hex, sub_kind, "rounded").save(out / "icon-512.png")
            draw_year_icon(180, f"Y{year}", light_hex, mid_hex, dark_hex, sub_kind, "opaque").save(out / "apple-touch-icon.png")
            draw_year_icon(512, f"Y{year}", light_hex, mid_hex, dark_hex, sub_kind, "maskable").save(out / "icon-maskable-512.png")
            print(f"Generated icons in {out.relative_to(ROOT)}")

    tv_dir = ICONS_DIR / "tv"
    tv_dir.mkdir(parents=True, exist_ok=True)
    draw_year_icon(192, "TV", "#475569", "#1E293B", "#0F172A", "MODE", "rounded").save(tv_dir / "icon-192.png")
    draw_year_icon(512, "TV", "#475569", "#1E293B", "#0F172A", "MODE", "rounded").save(tv_dir / "icon-512.png")
    draw_year_icon(180, "TV", "#475569", "#1E293B", "#0F172A", "MODE", "opaque").save(tv_dir / "apple-touch-icon.png")
    draw_year_icon(512, "TV", "#475569", "#1E293B", "#0F172A", "MODE", "maskable").save(tv_dir / "icon-maskable-512.png")
    print(f"Generated icons in {tv_dir.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
