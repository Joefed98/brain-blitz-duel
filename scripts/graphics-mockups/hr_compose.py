"""Home Run: apply the game's own view warp (homerun.renderer.ts hvY / hvSX) to the unwarped Blender frame, drop it into
today's screenshot slot, and put the app's own players, HUD and calls on top.
  python hr_compose.py <workdir> [phone|desktop|both]
"""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
wd = sys.argv[1]; which = sys.argv[2] if len(sys.argv) > 2 else "both"
H = 720.0; AX = 195.0; HV_OLD = [168, 300, 380, H]; HV_NEW = [168, 450, 520, H]
NEAR_K = (HV_NEW[3] - HV_NEW[2]) / (HV_OLD[3] - HV_OLD[2])
def hv_un_y(y):
    y = np.asarray(y, float); out = np.empty_like(y)
    out[y <= HV_NEW[0]] = y[y <= HV_NEW[0]]
    for i in (1, 2, 3):
        m = (y > HV_NEW[i - 1]) & (y <= HV_NEW[i]); a = HV_NEW[i - 1]
        out[m] = HV_OLD[i - 1] + (y[m] - a) * (HV_OLD[i] - HV_OLD[i - 1]) / (HV_NEW[i] - a)
    m = y > H; out[m] = H + (y[m] - H) / NEAR_K
    return out
def hv_sx(y):
    y = np.asarray(y, float); return np.where(y <= HV_OLD[1], 1.0, np.where(y >= HV_OLD[2], NEAR_K, 1 + (y - HV_OLD[1]) / (HV_OLD[2] - HV_OLD[1]) * (NEAR_K - 1)))
SRC_X0, SRC_X1, SRC_ROWS = -250.0, 640.0, 893.0
WIDE_X = (-1000.0, 820.0)

def warp(src_path, x0, x1, y0, y1, ppu, sx0=None, sx1=None):
    """The view region [x0, x1] x [y0, y1] (world px of the view) at ppu pixels per unit, sampled from the unwarped frame."""
    src = np.asarray(Image.open(src_path).convert("RGB"), np.float32)
    sx0 = SRC_X0 if sx0 is None else sx0; sx1 = SRC_X1 if sx1 is None else sx1
    kx = src.shape[1] / (sx1 - sx0); ky = src.shape[0] / SRC_ROWS
    W = int(round((x1 - x0) * ppu)); Hh = int(round((y1 - y0) * ppu))
    vy = y0 + (np.arange(Hh) + 0.5) / ppu; vx = x0 + (np.arange(W) + 0.5) / ppu
    wy = hv_un_y(vy)
    out = np.empty((Hh, W, 3), np.float32)
    for r in range(Hh):
        sxw = AX + (vx - AX) / hv_sx(wy[r])
        fx = (sxw - sx0) * kx - 0.5; fy = wy[r] * ky - 0.5
        fx = np.clip(fx, 0, src.shape[1] - 1.001); fy = float(np.clip(fy, 0, src.shape[0] - 1.001))
        i0 = int(fy); t = fy - i0; j0 = fx.astype(int); u = (fx - j0)[:, None]
        a = src[i0, j0] * (1 - u) + src[i0, j0 + 1] * u; b = src[i0 + 1, j0] * (1 - u) + src[i0 + 1, j0 + 1] * u
        out[r] = a * (1 - t) + b * t
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))

def vignette(im, s=0.3):
    w, h = im.size; m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).ellipse((-w * .2, -h * .1, w * 1.2, h * 1.1), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(min(w, h) * .15)); inv = Image.eval(m, lambda v: int((255 - v) * s))
    return Image.composite(Image.new("RGB", (w, h), (3, 5, 10)), im, inv)

def phone():
    t = Image.open(f"{wd}/today3/homerun-375x667-play-today.png").convert("RGB")
    # slot: x 0..750, y 120..1302 (the Contact / Power row is a control, put back after); 1.477 px per world unit, world at x 87, y 120
    ppu = 1.477; x0, y0 = (0 - 87) / ppu, 0.0; x1, y1 = (750 - 87) / ppu, (1302 - 120) / ppu
    base = warp(f"{wd}/hr-after-src.png", x0, x1, y0, y1, ppu)
    ov = Image.open(f"{wd}/overlay.png").convert("RGBA").resize((int(390 * ppu), int(720 * ppu)), Image.LANCZOS)
    lay = Image.new("RGBA", base.size, (0, 0, 0, 0)); lay.paste(ov, (int(round(-x0 * ppu)), 0), ov)
    out = Image.alpha_composite(vignette(base).convert("RGBA"), lay).convert("RGB")
    o = t.copy(); o.paste(out, (0, 120))
    o.paste(t, (0, 0), rounded(t, (8, 1200, 742, 1302), 40))
    o.save(f"{wd}/homerun-phone-after.png"); t.save(f"{wd}/homerun-phone-before.png")
def rounded(img, box, r):
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rounded_rectangle(box, r, fill=255); return m
def desktop():
    t = Image.open(f"{wd}/today3/homerun-1366x768-play-today.png").convert("RGB")
    # slot: css x 76..1046, y 0..692 (world box css 513..888 wide, 0.9615 css per unit) at 2x
    ppu = 0.9615 * 2; wx0 = 513 / 0.9615; sx = 76 / 0.9615
    x0, x1 = -(513 - 76) / 0.9615, 390 + (1046 - 888) / 0.9615; y0, y1 = 0.0, 692 / 0.9615
    base = warp(f"{wd}/hr-after-src-wide.png", x0, x1, y0, y1, ppu, WIDE_X[0], WIDE_X[1])
    ov = Image.open(f"{wd}/overlay.png").convert("RGBA").resize((int(390 * ppu), int(720 * ppu)), Image.LANCZOS)
    lay = Image.new("RGBA", base.size, (0, 0, 0, 0)); lay.paste(ov, (int(round(-x0 * ppu)), 0), ov)
    out = Image.alpha_composite(vignette(base, .35).convert("RGBA"), lay).convert("RGB")
    o = t.copy(); o.paste(out, (152, 0))
    for box, r in (((193, 515, 671, 672), 34), ((193, 706, 671, 1022), 34), ((770, 1405, 2030, 1512), 40), ((2146, 0, 2732, 1536), 0), ((0, 0, 152, 1536), 0)):
        o.paste(t, (0, 0), rounded(t, box, r))
    o.save(f"{wd}/homerun-desktop-after.png"); t.save(f"{wd}/homerun-desktop-before.png")
if which in ("phone", "both"): phone()
if which in ("desktop", "both") and os.path.exists(f"{wd}/hr-after-src-wide.png"): desktop()
