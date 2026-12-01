#!/usr/bin/env python3
"""Generate favicon, apple-touch-icon, vCard photo and social preview from public/assets/logo.png.
Usage: python3 tools/make-images.py   (needs Pillow)"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

A = Path(__file__).resolve().parent.parent / "public" / "assets"
logo = Image.open(A / "logo.png").convert("RGBA")


def on_square(size, bg, scale):
    c = Image.new("RGBA", (size, size), bg)
    lw = int(size * scale)
    lh = int(lw * logo.height / logo.width)
    l = logo.resize((lw, lh), Image.LANCZOS)
    c.alpha_composite(l, ((size - lw) // 2, (size - lh) // 2))
    return c


on_square(400, (255, 255, 255, 255), 0.56).convert("RGB").save(A / "contact-photo.jpg", quality=86, optimize=True)
on_square(180, (255, 255, 255, 255), 0.58).convert("RGB").save(A / "apple-touch-icon.png", optimize=True)
on_square(64, (255, 255, 255, 0), 0.74).save(A / "favicon.png", optimize=True)

# Social preview 1200x630: cream background, red glow, logo
W, H = 1200, 630
og = Image.new("RGBA", (W, H), (250, 246, 243, 255))
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(glow).ellipse((W // 2 - 520, H - 220, W // 2 + 520, H + 380), fill=(255, 70, 80, 150))
og.alpha_composite(glow.filter(ImageFilter.GaussianBlur(90)))
disc = Image.new("RGBA", (W, H), (0, 0, 0, 0))
ImageDraw.Draw(disc).ellipse((W // 2 - 190, H // 2 - 205, W // 2 + 190, H // 2 + 175), fill=(255, 255, 255, 255))
og.alpha_composite(disc)
lw = 210
lh = int(lw * logo.height / logo.width)
og.alpha_composite(logo.resize((lw, lh), Image.LANCZOS), (W // 2 - lw // 2, H // 2 - 15 - lh // 2))
og.convert("RGB").save(A / "og.jpg", quality=85, optimize=True)
print("images ok")
