"""Compose the Cue Ball before / after pictures: today's screenshot with the arena replaced by the Blender render, the
app's own HUD chip and a clean aim guide on top. Mock-up tooling only.
  python compose_pool.py <workdir>   (workdir holds state.json, hud.png, after-phone.png, after-desktop.png, today/*.png)
"""
import sys, json, math
from PIL import Image, ImageDraw, ImageFilter
wd = sys.argv[1]
st = json.load(open(f"{wd}/state_today.json")); K = 3; R = 9.5

def vignette(im, strength=0.28):
    w, h = im.size
    m = Image.new("L", (w, h), 0); d = ImageDraw.Draw(m)
    d.ellipse((-w * 0.25, -h * 0.12, w * 1.25, h * 1.12), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * 0.18))
    dark = Image.new("RGB", (w, h), (4, 5, 9))
    inv = Image.eval(m, lambda v: int((255 - v) * strength))
    return Image.composite(dark, im, inv)

def aim_overlay(size, mx):
    ov = Image.new("RGBA", size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    a = st["aim"]; cx, cy = st["cue"]["x"], st["cue"]["y"]
    obj = min((b for b in st["balls"] if b["id"] != 0), key=lambda b: math.hypot(b["x"] - cx, b["y"] - cy))
    ux, uy = a["dx"], a["dy"]
    # aim a little off the ball's centre so the contact is a real cut
    ox, oy = obj["x"] + (-uy) * 3.2, obj["y"] + ux * 3.2
    t = (ox - cx) * ux + (oy - cy) * uy; gx, gy = cx + ux * t - ux * 2 * R, cy + uy * t - uy * 2 * R
    if "ghost" in st: gx, gy = st["ghost"]["x"], st["ghost"]["y"]
    P = lambda x, y: ((x + mx) * K, y * K)
    n = int(math.hypot(gx - cx, gy - cy) / 9)
    for i in range(1, n):
        x0, y0 = cx + (gx - cx) * i / n, cy + (gy - cy) * i / n
        px_, py_ = P(x0, y0); d.ellipse((px_ - 2.6, py_ - 2.6, px_ + 2.6, py_ + 2.6), fill=(255, 255, 255, 215))
    gp = P(gx, gy); d.ellipse((gp[0] - R * K, gp[1] - R * K, gp[0] + R * K, gp[1] + R * K), outline=(255, 255, 255, 230), width=3)
    ddx, ddy = obj["x"] - gx, obj["y"] - gy; dl = math.hypot(ddx, ddy)
    blk = [b for b in st["balls"] if b["shown"] == 8]
    if blk:  # the black is locked until the seven are down: a gold lock on it, as today
        lx, ly = P(blk[0]["x"] + 11, blk[0]["y"] - 11); r_ = 8.5 * K
        d.ellipse((lx - r_, ly - r_, lx + r_, ly + r_), fill=(10, 14, 24, 235), outline=(226, 192, 122, 255), width=3)
        d.rectangle((lx - r_ * .38, ly - r_ * .05, lx + r_ * .38, ly + r_ * .45), fill=(226, 192, 122, 255))
        d.arc((lx - r_ * .3, ly - r_ * .55, lx + r_ * .3, ly + r_ * .1), 180, 360, fill=(226, 192, 122, 255), width=3)
    p0 = P(obj["x"], obj["y"]); p1 = P(obj["x"] + ddx / dl * 46, obj["y"] + ddy / dl * 46)
    d.line((p0, p1), fill=(255, 255, 255, 230), width=4)
    return ov

def prepare(name, mx):
    im = Image.open(f"{wd}/after-{name}.png").convert("RGB")
    im = vignette(im)
    im = Image.alpha_composite(im.convert("RGBA"), aim_overlay(im.size, mx))
    return im

def phone():
    im = prepare("phone", 79)
    hud = Image.open(f"{wd}/hud.png").convert("RGBA")
    hl = Image.new("RGBA", im.size, (0, 0, 0, 0)); hl.paste(hud, (int(79 * K), 0), hud)
    im = Image.alpha_composite(im, hl).convert("RGB")
    t = Image.open(f"{wd}/today2/pool-375x667-play-today.png").convert("RGB")
    x0, y0, w, h = 0, 120, 750, 1014
    t2 = t.copy(); t2.paste(im.resize((w, h), Image.LANCZOS), (x0, y0))
    t2.save(f"{wd}/pool-phone-after.png"); t.save(f"{wd}/pool-phone-before.png")

def desktop():
    im = prepare("desktop", 37).convert("RGB").rotate(-90, expand=True)
    t = Image.open(f"{wd}/today2/pool-1366x768-play-today.png").convert("RGB")
    x0, y0, w, h = 152, 0, 1940, 1218
    t2 = t.copy(); t2.paste(im.resize((w, h), Image.LANCZOS), (x0, y0))
    # the parquet strip below the table is today's; darken it to meet the new floor without a seam
    strip = t2.crop((152, 1218, 2092, 1504)); dim = Image.new("RGB", strip.size, (6, 4, 3))
    grad = Image.linear_gradient("L").resize(strip.size).rotate(180)  # 255 at the top -> 0 at the bottom
    mix = grad.point(lambda v: int(60 + v * 0.33)); t2.paste(Image.composite(dim, strip, mix), (152, 1218))
    m = Image.new("L", t.size, 0); ImageDraw.Draw(m).rounded_rectangle((653, -40, 1180, 66), 30, fill=255)
    t2.paste(t, (0, 0), m)
    t2.save(f"{wd}/pool-desktop-after.png"); t.save(f"{wd}/pool-desktop-before.png")

phone()
import os
if os.path.exists(f"{wd}/after-desktop.png"): desktop()
