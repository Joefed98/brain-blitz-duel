"""Compose Top Bins' and Pinball's before / after pictures: today's screenshot with the arena slot replaced by the Blender
render, the app's own overlay (goal, wall, keeper, Captain, ball, HUD / lit inserts, flippers, ball, HUD) on top, and the
screen's own side cards put back.   python compose_two.py <workdir> <freekick|pinball> [phone|desktop|both]"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter
wd, game = sys.argv[1], sys.argv[2]; which = sys.argv[3] if len(sys.argv) > 3 else "both"
T = f"{wd}/today3"
def rounded(size, box, r):
    m = Image.new("L", size, 0); ImageDraw.Draw(m).rounded_rectangle(box, r, fill=255); return m
def vignette(im, s):
    w, h = im.size; m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).ellipse((-w * .2, -h * .1, w * 1.2, h * 1.1), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * .15)); inv = Image.eval(m, lambda v: int((255 - v) * s))
    return Image.composite(Image.new("RGB", (w, h), (3, 5, 10)), im, inv)
GEO = {  # phone: scale px/wu, world left px; desktop: css scale, world-left css offset into the slot, world rows
    "freekick": dict(pw=1.641, pleft=54.9, dw=1.0436, dleft=497, wh=720, name="freekick"),
    "pinball": dict(pw=1.441, pleft=93.9, dw=0.9385, dleft=518, wh=820, name="pinball"),
}[game]
def put_overlay(base, ovp, left_px, scale_px, wh):
    ov = Image.open(ovp).convert("RGBA").resize((int(390 * scale_px), int(wh * scale_px)), Image.LANCZOS)
    lay = Image.new("RGBA", base.size, (0, 0, 0, 0)); lay.paste(ov, (int(round(left_px)), 0), ov); return Image.alpha_composite(base.convert("RGBA"), lay).convert("RGB")
def phone():
    t = Image.open(f"{T}/{game}-375x667-play-today.png").convert("RGB")
    h = int(round(GEO["wh"] * GEO["pw"]))
    a = Image.open(f"{wd}/after-phone.png").convert("RGB").resize((750, h), Image.LANCZOS)
    a = put_overlay(vignette(a, .28), f"{wd}/overlay.png", GEO["pleft"], GEO["pw"], GEO["wh"])
    o = t.copy(); o.paste(a.crop((0, 0, 750, min(h, 1182))), (0, 120)); o.save(f"{wd}/{game}-phone-after.png"); t.save(f"{wd}/{game}-phone-before.png")
def desktop():
    t = Image.open(f"{T}/{game}-1366x768-play-today.png").convert("RGB")
    sc = GEO["dw"] * 2; h = int(round(GEO["wh"] * sc)); w = 1940
    a = Image.open(f"{wd}/after-desktop.png").convert("RGB").resize((w, h), Image.LANCZOS)
    a = put_overlay(vignette(a, .3), f"{wd}/overlay.png", (GEO["dleft"] - 76) * 2, sc, GEO["wh"])
    top = -36 if game == "pinball" else 0
    o = t.copy(); o.paste(a.crop((0, -top, w, min(h, 1504 - top if top < 0 else 1504))), (152, max(0, top)))
    cards = ((193, 515, 671, 672), (193, 706, 671, 1022)) if game == "freekick" else ((193, 425, 671, 583), (193, 618, 671, 790), (193, 826, 671, 1113))
    for box, r in [(b, 34) for b in cards] + [((0, 0, 152, 1536), 0), ((2092, 0, 2732, 1536), 0), ((0, 1504, 2732, 1536), 0)]:
        o.paste(t, (0, 0), rounded(t.size, box, r))
    o.save(f"{wd}/{game}-desktop-after.png"); t.save(f"{wd}/{game}-desktop-before.png")
if which in ("phone", "both") and os.path.exists(f"{wd}/after-phone.png"): phone()
if which in ("desktop", "both") and os.path.exists(f"{wd}/after-desktop.png"): desktop()
