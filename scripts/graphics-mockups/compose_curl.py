"""Compose Curl Champ's before / after: today's screenshot with the arena slot replaced by the Blender render, the app's own
HUD overlay (stone chip, house inset, power bar) on top, and the screen's own controls and side cards put back.
  python compose_curl.py <workdir>    (workdir: overlay.png, after-phone.png, after-desktop.png, today2/curling-*-play-today.png)
"""
import sys
from PIL import Image, ImageDraw, ImageFilter
wd = sys.argv[1]

def rounded(img, box, r):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle(box, r, fill=255); return m

def vignette(im, strength=0.35):
    w, h = im.size
    m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).ellipse((-w * .2, -h * .1, w * 1.2, h * 1.1), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * .15))
    inv = Image.eval(m, lambda v: int((255 - v) * strength))
    return Image.composite(Image.new("RGB", (w, h), (3, 5, 10)), im, inv)

def hud(world_px):  # the world's 390 x 640 overlay scaled to a box
    ov = Image.open(f"{wd}/overlay.png").convert("RGBA"); return ov.resize(world_px, Image.LANCZOS)

def phone():
    t = Image.open(f"{wd}/today2/curling-375x667-play-today.png").convert("RGB")
    x0, y0, w, h = 15, 120, 720, 1182
    a = Image.open(f"{wd}/after-phone.png").convert("RGB").resize((w, h), Image.LANCZOS); a = vignette(a, .25)
    a = Image.alpha_composite(a.convert("RGBA"), hud((w, h))).convert("RGB")
    o = t.copy(); o.paste(a, (x0, y0))
    bar = (22, 1184, 728, 1282); o.paste(t, (0, 0), rounded(t, bar, 44))  # the In / Out / Throw bar, as today
    o.save(f"{wd}/curling-phone-after.png"); t.save(f"{wd}/curling-phone-before.png")

def desktop(left=337.0, right=98.7):
    t = Image.open(f"{wd}/today2/curling-1366x768-play-today.png").convert("RGB")
    sx0, sy0, sw, sh = 152, 0, 1940, 1504
    a = Image.open(f"{wd}/after-desktop.png").convert("RGB").resize((sw, sh), Image.LANCZOS); a = vignette(a, .3)
    k = sh / 640.0
    ov = Image.open(f"{wd}/overlay.png").convert("RGBA").resize((int(390 * k), sh), Image.LANCZOS)
    layer = Image.new("RGBA", (sw, sh), (0, 0, 0, 0)); layer.paste(ov, (int(left * k), 0), ov)
    a = Image.alpha_composite(a.convert("RGBA"), layer).convert("RGB")
    o = t.copy(); o.paste(a, (sx0, sy0))
    for box, r in (((193, 515, 671, 672), 34), ((193, 706, 671, 1022), 34), ((952, 1369, 1851, 1463), 40)):  # side cards and the controls bar
        o.paste(t, (0, 0), rounded(t, box, r))
    o.save(f"{wd}/curling-desktop-after.png"); t.save(f"{wd}/curling-desktop-before.png")

phone()
import os
if os.path.exists(f"{wd}/after-desktop.png"): desktop()
