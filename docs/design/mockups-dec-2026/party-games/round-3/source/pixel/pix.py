"""Pixel kit for the two Retro games: small sprites from the 3D cast, a chunky canvas, neon that glows after the pixels are drawn."""
import numpy as np, random, math, os, json, sys
from PIL import Image, ImageDraw, ImageFilter
SPR = os.environ.get("SPRITES", "sprites"); OUT = os.environ.get("OUT", "frames")
COL = dict(sam="#00BF9F", priya="#D45389", jo="#679700", nkechi="#E3945F", ali="#8A65F0", kit="#0087C7", bart="#00C73F", freya="#FF87FF", rowan="#DFD855", hana="#76F4F4", bilal="#8A8EA3", oskar="#F7DFB7", dev="#C7CFFF", tamsin="#ED3920", lu="#97F700", marcus="#E700E7")
def rgb(h):
    if not isinstance(h, str): return tuple(h)
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def mix(a, b, t): a, b = rgb(a) if isinstance(a, str) else a, rgb(b) if isinstance(b, str) else b; return tuple(round(x + (y - x) * t) for x, y in zip(a, b))
_c = {}
def sprite(id, pose, h, line="#0b0a18", flip=False, rot=0, rim=None, colours=22):
    """h: the height of the whole 3.05-unit photo in game pixels; the figure is about 0.7 of it."""
    k = (id, pose, h, line, flip, rot, rim, colours)
    if k in _c: return _c[k]
    im = Image.open(f"{SPR}/{id}-{pose}.png").convert("RGBA"); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im; im = im.rotate(rot, Image.BICUBIC) if rot else im
    a = np.asarray(im).astype(float) / 255; pm = np.dstack([a[..., :3] * a[..., 3:], a[..., 3:]]); f = lambda ch: np.asarray(Image.fromarray(ch.astype(np.float32), "F").resize((h, h), Image.BOX)); q = np.dstack([f(pm[..., i]) for i in range(4)]); al = q[..., 3]; c = q[..., :3] / np.maximum(al, .01)[..., None]
    g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * 1.22, 0, 1); c = np.clip((c - .5) * 1.12 + .52, 0, 1); on = al > .5
    p = Image.fromarray((c * 255).astype(np.uint8)).quantize(colours, Image.MEDIANCUT, dither=Image.NONE).convert("RGB"); o = np.zeros((h + 4, h + 4, 4), np.uint8); o[2:-2, 2:-2, :3] = np.asarray(p); o[2:-2, 2:-2, 3] = on * 255
    m = o[..., 3] > 0
    def grow(m): r = m.copy(); r[1:] |= m[:-1]; r[:-1] |= m[1:]; r[:, 1:] |= m[:, :-1]; r[:, :-1] |= m[:, 1:]; return r
    g1 = grow(m); o[g1 & ~m] = (*rgb(line), 255)
    if rim: g2 = grow(g1); o[g2 & ~g1] = (*rgb(rim), 255)
    r = Image.fromarray(o); _c[k] = r; return r
class Canvas:
    """w x h game pixels, each k screen pixels. art is the picture; neon is light added on top, blurred at full size."""
    def __init__(s, w, h, k, bg="#0a0c1c"): s.w, s.h, s.k = w, h, k; s.art = Image.new("RGB", (w, h), rgb(bg)); s.neon = Image.new("RGB", (w, h)); s.d = ImageDraw.Draw(s.art); s.n = ImageDraw.Draw(s.neon); s.marks = {}
    def rect(s, x, y, w, h, c): s.d.rectangle((x, y, x + w - 1, y + h - 1), fill=rgb(c) if isinstance(c, str) else c)
    def glow(s, x, y, w, h, c, k=1): c = rgb(c) if isinstance(c, str) else c; s.d.rectangle((x, y, x + w - 1, y + h - 1), fill=c); s.n.rectangle((x, y, x + w - 1, y + h - 1), fill=tuple(int(v * k) for v in c))
    def line(s, P, c, w=1, glow=1, core=None):
        c = rgb(c) if isinstance(c, str) else c; P = [(round(x), round(y)) for x, y in P]
        for (x0, y0), (x1, y1) in zip(P[:-1], P[1:]):
            n = max(abs(x1 - x0), abs(y1 - y0), 1)
            for i in range(n + 1): x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n); b = (x - w // 2, y - w // 2, x - w // 2 + w - 1, y - w // 2 + w - 1); s.d.rectangle(b, fill=c); glow and s.n.rectangle(b, fill=tuple(int(v * glow) for v in c))
        if core:
            for (x0, y0), (x1, y1) in zip(P[:-1], P[1:]):
                n = max(abs(x1 - x0), abs(y1 - y0), 1)
                for i in range(n + 1): x, y = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n); s.d.point((x, y), fill=rgb(core))
    def put(s, im, x, y, mark=None):
        """x, y: where the feet stand."""
        w, h = im.size; X, Y = round(x - w / 2), round(y - h * .885); s.art.paste(im, (X, Y), im); s.neon.paste((0, 0, 0), (X, Y), im)
        if mark: b = im.getbbox(); s.marks[mark] = [round((X + (b[0] + b[2]) / 2) * s.k), round((Y + b[1]) * s.k), round((b[3] - b[1]) * s.k)]
    def save(s, name, W=1920, H=944, bloom=1.0, scan=.05, vig=.25, crop=None):
        big = s.art.resize((s.w * s.k, s.h * s.k), Image.NEAREST); n = s.neon.resize(big.size, Image.NEAREST); a = np.asarray(big).astype(float)
        for r, w in ((5, .55), (16, .55), (46, .42)): a += np.asarray(n.resize((n.width // 2, n.height // 2)).filter(ImageFilter.GaussianBlur(r / 2)).resize(n.size, Image.BILINEAR)).astype(float) * w * bloom
        yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; a *= 1 - scan * ((yy % s.k) == s.k - 1)[..., None]; a *= (1 - vig * (((xx / a.shape[1] - .5) * 2) ** 2 * ((yy / a.shape[0] - .5) * 2) ** 2))[..., None]
        im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); im = im.crop(crop or (0, 0, W, H)); f = os.path.join(OUT, name + ".png"); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f); json.dump(s.marks, open(f[:-4] + ".json", "w")); return im
FONT = {k: v.split("/") for k, v in {"0": "111/101/101/101/111", "1": "110/010/010/010/111", "2": "111/001/111/100/111", "3": "111/001/111/001/111", "4": "101/101/111/001/001", "5": "111/100/111/001/111", "6": "111/100/111/101/111", "7": "111/001/001/001/001", "8": "111/101/111/101/111", "9": "111/101/111/001/111", "+": "000/010/111/010/000"}.items()}
def num(cv, t, x, y, c, k=1, glow=0, line="#0b0a18"):
    w = (len(t) * 4 - 1) * k; x = round(x - w / 2)
    for dx, dy, cc in [(a, b, line) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b] + [(0, 0, c)]:
        for i, ch in enumerate(t):
            for r, row in enumerate(FONT[ch]):
                for q, b in enumerate(row):
                    if b == "1": (cv.glow if glow and cc == c else cv.rect)(x + (i * 4 + q) * k + dx, y + r * k + dy, k, k, cc)
