#!/usr/bin/env python3
"""Generates the MSIX logos (Assets/) and the Store listing art (listing-art/)
from the LDAPilot logo (assets/LDAPilot.png). Run from anywhere:
python3 make-assets.py (needs Pillow).

The logo is dark blue on white, so every image gets a white background.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

here = Path(__file__).resolve().parent
src = Image.open(here.parents[2] / "assets" / "LDAPilot.png").convert("RGBA")
flat = Image.new("RGB", src.size, (255, 255, 255))
flat.paste(src, mask=src.getchannel("A"))

# Crop to the drawn content (everything that is not white) and pad it square.
ink = flat.convert("L").point(lambda v: 255 if v < 245 else 0)
mark = flat.crop(ink.getbbox())
side = max(mark.size)
square_mark = Image.new("RGB", (side, side), (255, 255, 255))
square_mark.paste(mark, ((side - mark.width) // 2, (side - mark.height) // 2))


def square(size, margin=0.04):
    """White square, the logo filling it except `margin` (share of the size) on every side."""
    inner = max(1, round(size * (1 - 2 * margin)))
    img = Image.new("RGB", (size, size), (255, 255, 255))
    img.paste(square_mark.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    return img


def centered(w, h, share):
    """White w x h canvas with the logo `share` of the shorter side, centred."""
    img = Image.new("RGB", (w, h), (255, 255, 255))
    s = round(min(w, h) * share)
    img.paste(square_mark.resize((s, s), Image.LANCZOS), ((w - s) // 2, (h - s) // 2))
    return img


assets = here / "Assets"
art = here / "listing-art"
assets.mkdir(exist_ok=True)
art.mkdir(exist_ok=True)
for old in list(assets.glob("*.png")) + list(art.glob("*.png")):
    old.unlink()

# MSIX logos: scale 100 and 200 (Windows picks the right one by name).
for name, base, margin in (("Square44x44Logo", 44, 0.02), ("StoreLogo", 50, 0.04), ("Square150x150Logo", 150, 0.06)):
    for scale in (100, 200):
        size = base * scale // 100
        square(size, margin).save(assets / (f"{name}.png" if scale == 100 else f"{name}.scale-{scale}.png"))
for size in (16, 24, 32, 48, 256):
    square(size, 0.02).save(assets / f"Square44x44Logo.targetsize-{size}.png")
for scale in (100, 200):
    w, h = 310 * scale // 100, 150 * scale // 100
    centered(w, h, 0.90).save(assets / ("Wide310x150Logo.png" if scale == 100 else f"Wide310x150Logo.scale-{scale}.png"))
centered(620, 300, 0.80).save(assets / "SplashScreen.png")
centered(1240, 600, 0.80).save(assets / "SplashScreen.scale-200.png")

# Store listing art (Partner Center > Store listings > Store logos).
centered(1080, 1080, 0.92).save(art / "box-art-1080x1080.png")
centered(720, 1080, 0.96).save(art / "poster-art-720x1080.png")
square(300, 0.04).save(art / "app-tile-icon-300x300.png")
square(150, 0.04).save(art / "app-tile-icon-150x150.png")
square(71, 0.02).save(art / "app-tile-icon-71x71.png")

# --- Hero and Xbox images (Partner Center: "Windows- und Xbox-Bild", "Xbox-Bilder") ---
BLUE = (15, 64, 137)  # the blue of the logo


def font(size):
    for name in ("DejaVuSans-Bold.ttf", "LiberationSans-Bold.ttf", "NotoSans-Bold.ttf", "Arial Bold.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    return ImageFont.load_default()


def text_w(draw, text, f):
    box = draw.textbbox((0, 0), text, font=f)
    return box[2] - box[0], box[3] - box[1]


def logo_only(w, h, share):
    return centered(w, h, share)


def fit_font(draw, text, max_w, start):
    """The largest font size <= start whose text is at most max_w wide."""
    size = start
    while size > 8 and text_w(draw, text, font(size))[0] > max_w:
        size -= 2
    return font(size)


def logo_and_title(w, h, logo_share, title, subtitle=None, side=False):
    """Logo and the product title on white, the whole group centred.
    side: logo left, text right; else the logo above the text."""
    img = Image.new("RGB", (w, h), (255, 255, 255))
    d = ImageDraw.Draw(img)
    s = round(min(w, h) * logo_share)
    mark_img = square_mark.resize((s, s), Image.LANCZOS)
    if side:
        gap = round(w * 0.03)
        text_max = round(w * 0.9) - s - gap
        big = fit_font(d, title, text_max, round(h * 0.20))
        small = fit_font(d, subtitle, text_max, round(h * 0.07)) if subtitle else None
        tw, th = text_w(d, title, big)
        sw, sh = text_w(d, subtitle, small) if subtitle else (0, 0)
        block_h = th + (round(h * 0.04) + sh if subtitle else 0)
        group_w = s + gap + max(tw, sw)
        x0 = (w - group_w) // 2
        img.paste(mark_img, (x0, (h - s) // 2))
        ty = (h - block_h) // 2
        d.text((x0 + s + gap, ty), title, font=big, fill=BLUE)
        if subtitle:
            d.text((x0 + s + gap, ty + th + round(h * 0.04)), subtitle, font=small, fill=(90, 90, 90))
    else:
        big = fit_font(d, title, round(w * 0.8), round(h * 0.09))
        tw, th = text_w(d, title, big)
        gap = round(h * 0.03)
        group_h = s + gap + th
        top = (h - group_h) // 2
        img.paste(mark_img, ((w - s) // 2, top))
        d.text(((w - tw) // 2, top + s + gap), title, font=big, fill=BLUE)
    return img


centered(1920, 1080, 0.86).save(art / "hero-16x9-1920x1080.png")                      # no title allowed
centered(3840, 2160, 0.86).save(art / "hero-16x9-3840x2160.png")
logo_and_title(584, 800, 0.80, "LDAPilot").save(art / "xbox-keyart-584x800.png")        # branding
logo_and_title(1920, 1080, 0.74, "LDAPilot", "LDAP Browser & Directory Admin", side=True).save(art / "xbox-hero-1920x1080.png")
centered(1080, 1080, 0.92).save(art / "xbox-featured-square-1080x1080.png")            # no title allowed
print("done:", len(list(assets.glob("*.png"))), "logos,", len(list(art.glob("*.png"))), "listing images")
