"""Generate unified Fredoka Bold Year-colour PWA icons for Primary Practice.

Canonical installable set:
- hub (white card, 6-colour rainbow bar, 123 / ABC + multi-size favicon.ico)
- maths-y1..maths-y6 (Year 1–6 Numbers: equal-size Y# + rounded + − × ÷)
- year-1..year-6 (Year 1–6 Words: equal-size Y# + tracked white WORDS)

All icons are generated at 2× supersampling with Android circle-safe proportions.
"""

import math
import pathlib
import sys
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


def make_vertical_gradient(w: int, h: int, c_top: str, c_bottom: str) -> Image.Image:
    r1, g1, b1 = hex_rgb(c_top)
    r2, g2, b2 = hex_rgb(c_bottom)
    strip = Image.new("RGBA", (1, 256))
    px = strip.load()
    for i in range(256):
        t = i / 255.0
        px[0, i] = (
            int(r1 + (r2 - r1) * t),
            int(g1 + (g2 - g1) * t),
            int(b1 + (b2 - b1) * t),
            255,
        )
    return strip.resize((w, h), Image.Resampling.BILINEAR)


def load_ui_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf",
        r"C:\Windows\Fonts\arialbd.ttf",
        r"C:\Windows\Fonts\calibrib.ttf",
    ]
    for path in candidates:
        if pathlib.Path(path).exists():
            return ImageFont.truetype(path, size)
    return load_fredoka(size)


RAINBOW_BAR = ["#F97316", "#FBBF24", "#3B82F6", "#10B981", "#8B5CF6", "#F43F5E"]


def draw_hub_icon(size: int, opaque: bool = False) -> Image.Image:
    """Option 2 hub icon: bright card, 6-colour rainbow top bar, stacked 123 / ABC."""
    s = size * 2
    img = make_vertical_gradient(s, s, "#FFFFFF", "#F1F5F9")
    draw = ImageDraw.Draw(img, "RGBA")

    seg = s / len(RAINBOW_BAR)
    bar_h = int(s * 0.115)
    for i, col in enumerate(RAINBOW_BAR):
        draw.rectangle((i * seg, 0, (i + 1) * seg + 2, bar_h), fill=(*hex_rgb(col), 255))

    f_big = load_fredoka(int(s * 0.303))
    draw_centered_text(draw, s / 2, s * 0.386, "123", f_big, (*hex_rgb("#2563EB"), 255))
    div_y = s * 0.547
    div_h = max(4, int(s * 0.018))
    draw.rounded_rectangle(
        (s * 0.215, div_y, s * 0.785, div_y + div_h),
        radius=div_h / 2,
        fill=(*hex_rgb("#E2E8F0"), 255),
    )
    draw_centered_text(draw, s / 2, s * 0.728, "ABC", f_big, (*hex_rgb("#10B981"), 255))

    if not opaque:
        radius = int(s * 0.22)
        mask = Image.new("L", (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=radius, fill=255)
        rounded = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        rounded.paste(img, (0, 0), mask)
        stroke_w = max(2, int(s * 0.016))
        ImageDraw.Draw(rounded, "RGBA").rounded_rectangle(
            [stroke_w // 2, stroke_w // 2, s - 1 - stroke_w // 2, s - 1 - stroke_w // 2],
            radius=radius,
            outline=(*hex_rgb("#CBD5E1"), 255),
            width=stroke_w,
        )
        return rounded.resize((size, size), Image.Resampling.LANCZOS)

    return img.resize((size, size), Image.Resampling.LANCZOS).convert("RGB")


def draw_og_share_card() -> Image.Image:
    """Option 2 1200×630 Open Graph / Twitter social link preview card (2× supersampled)."""
    W, H = 2400, 1260
    img = make_vertical_gradient(W, H, "#FFFFFF", "#EFF6FF")

    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((1200 - 760, 260 - 760, 1200 + 760, 260 + 760), fill=(*hex_rgb("#DBEAFE"), 90))
    img = Image.alpha_composite(img, glow.filter(ImageFilter.GaussianBlur(760 * 0.45)))

    card_box = (96, 86, W - 96, H - 86)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle(
        (card_box[0], card_box[1] + 24, card_box[2], card_box[3] + 24),
        radius=72,
        fill=(15, 23, 42, 40),
    )
    img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(40)))

    cw, ch = W - 192, H - 172
    card_mask = Image.new("L", (cw, ch), 0)
    ImageDraw.Draw(card_mask).rounded_rectangle((0, 0, cw, ch), radius=72, fill=255)
    card = Image.new("RGBA", (cw, ch), (255, 255, 255, 255))
    cd = ImageDraw.Draw(card, "RGBA")
    seg_w = cw / len(RAINBOW_BAR)
    for i, col in enumerate(RAINBOW_BAR):
        cd.rectangle((i * seg_w, 0, (i + 1) * seg_w + 2, 42), fill=(*hex_rgb(col), 255))

    img.paste(card, (96, 86), card_mask)
    d = ImageDraw.Draw(img, "RGBA")
    d.rounded_rectangle(card_box, radius=72, outline=(*hex_rgb("#E2E8F0"), 255), width=6)

    f_kicker = load_ui_font(46)
    f_title = load_fredoka(218)
    f_sub = load_ui_font(64)
    f_pill = load_fredoka(58)
    f_url = load_ui_font(44)

    d.rounded_rectangle((870, 210, 1530, 294), radius=42, fill=(*hex_rgb("#F1F5F9"), 255))
    draw_centered_text(d, 1200, 252, "FREE UK PRIMARY PRACTICE", f_kicker, (*hex_rgb("#475569"), 255))
    draw_centered_text(d, 1200, 465, "Primary Practice", f_title, (*hex_rgb("#0F172A"), 255))
    draw_centered_text(d, 1200, 645, "Reception to Year 6  •  No login, no ads", f_sub, (*hex_rgb("#64748B"), 255))

    pills = [
        ("5-Min Blast", "#F97316", "#C2410C", 490),
        ("Maths", "#2563EB", "#1D4ED8", 380),
        ("English", "#10B981", "#047857", 400),
    ]
    gap = 46
    total_w = sum(p[3] for p in pills) + gap * (len(pills) - 1)
    x = 1200 - total_w / 2
    py, ph = 768, 132
    for label, fill_hex, lip_hex, pw in pills:
        d.rounded_rectangle((x, py + 12, x + pw, py + ph + 12), radius=66, fill=(*hex_rgb(lip_hex), 255))
        d.rounded_rectangle((x, py, x + pw, py + ph), radius=66, fill=(*hex_rgb(fill_hex), 255))
        draw_centered_text(d, x + pw / 2, py + ph / 2 - 2, label, f_pill, WHITE)
        x += pw + gap

    draw_centered_text(d, 1200, 1030, "learn.splive.uk", f_url, (*hex_rgb("#94A3B8"), 255))
    return img.resize((1200, 630), Image.Resampling.LANCZOS).convert("RGB")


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

    hub_only = "--hub-only" in sys.argv[1:]

    hub_dir = ICONS_DIR / "hub"
    hub_dir.mkdir(parents=True, exist_ok=True)
    draw_hub_icon(192, opaque=False).save(hub_dir / "icon-192.png")
    draw_hub_icon(512, opaque=False).save(hub_dir / "icon-512.png")
    draw_hub_icon(180, opaque=True).save(hub_dir / "apple-touch-icon.png")
    print(f"Generated icons in {hub_dir.relative_to(ROOT)}")

    favicon_path = ROOT / "public" / "favicon.ico"
    draw_hub_icon(256, opaque=False).save(
        favicon_path,
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )
    print(f"Generated favicon at {favicon_path.relative_to(ROOT)}")

    og_path = ROOT / "public" / "og-share.png"
    draw_og_share_card().save(og_path)
    print(f"Generated share banner at {og_path.relative_to(ROOT)}")

    if hub_only:
        return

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
