"""Meteor's deep space and Moon Climb's valley, painted (Direction A): python paint.py <snake|ricochet> <out.png>"""
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1920, 1200
name, out = sys.argv[1:3]
rng = np.random.default_rng(11); R = random.Random(5)
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)

def noise(w, h, base, octs=6, seed=0, gain=0.55):
    g = np.random.default_rng(seed); acc = np.zeros((h, w)); amp = 1; tot = 0
    for o in range(octs):
        n = base * 2 ** o; a = g.random((max(2, int(n * h / w) + 2), n + 2)).astype(np.float32)
        acc += amp * np.asarray(Image.fromarray(a).resize((w, h), Image.BICUBIC)); tot += amp; amp *= gain
    return acc / tot
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
yy, xx = np.mgrid[0:H, 0:W].astype(float); u = xx / W; v = yy / H

def warped(seed, base):
    n1 = noise(W, H, 3, 5, seed + 1); n2 = noise(W, H, 3, 5, seed + 2); f = noise(W, H, base, 7, seed)
    ref = lambda q, m: (m - 1) - np.abs((m - 1) - np.mod(q, 2 * (m - 1)))
    ix = ref(xx + (n1 - 0.5) * 520, W).astype(int); iy = ref(yy + (n2 - 0.5) * 520, H).astype(int); return f[iy, ix]

def glow_dot(img, x, y, r, col, a):
    x0, x1, y0, y1 = max(0, int(x - r * 4)), min(W, int(x + r * 4)), max(0, int(y - r * 4)), min(H, int(y + r * 4))
    if x1 <= x0 or y1 <= y0: return
    d = np.hypot(xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y); g = np.exp(-(d / r) ** 2)[..., None] * a
    img[y0:y1, x0:x1] = img[y0:y1, x0:x1] * (1 - g) + col * g

def planet(img, cx, cy, r, bands, light, seed, ring=None, tilt=-0.38, atmos="#7fb4ff"):
    lx, ly, lz = light; n = noise(W, H, 5, 6, seed)
    if ring:
        ct, st = math.cos(tilt), math.sin(tilt); dx, dy = xx - cx, yy - cy; a = dx * ct + dy * st; b = (-dx * st + dy * ct) / 0.26; rr = np.hypot(a, b) / r
        rn = np.interp(rr, np.linspace(1.3, 2.3, 60), np.convolve(np.random.default_rng(seed).random(60), np.ones(3) / 3, "same")); m = smooth(rr, 1.3, 1.36) * (1 - smooth(rr, 2.16, 2.26)) * (0.35 + 0.65 * rn) * 0.8
        rc = hexa(ring) * (0.72 + 0.28 * smooth(a * lx, -2 * r, 2 * r))[..., None]
        back = m * (b < 0); img[:] = img * (1 - back[..., None]) + rc * back[..., None]
    dx, dy = (xx - cx) / r, (yy - cy) / r; d2 = dx * dx + dy * dy; mask = 1 - smooth(np.sqrt(d2), 1 - 1.6 / r, 1 + 1.6 / r); dz = np.sqrt(np.clip(1 - d2, 0, 1))
    ct, st = math.cos(tilt), math.sin(tilt); lat = -dx * st + dy * ct + (n - 0.5) * 0.32
    cols = np.stack([np.interp(lat, np.linspace(-1, 1, len(bands)), [hexa(c)[k] for c in bands]) for k in range(3)], -1) * (0.82 + 0.36 * n)[..., None]
    lam = np.clip(dx * lx + dy * ly + dz * lz, 0, 1) ** 0.85; rim = np.clip(1 - dz, 0, 1) ** 3 * np.clip(lam * 1.4, 0, 1)
    c = cols * (0.05 + 1.05 * lam)[..., None] + hexa(atmos) * rim[..., None] * 0.7
    img[:] = img * (1 - mask[..., None]) + np.clip(c, 0, 255) * mask[..., None]
    halo = np.exp(-np.clip(np.sqrt(d2) - 1, 0, None) * 9) * (d2 > 1) * np.clip(dx * lx + dy * ly + 0.35, 0, 1); img[:] += hexa(atmos) * (halo * 0.28)[..., None]
    if ring:
        fr = m * (b >= 0); img[:] = img * (1 - fr[..., None]) + rc * fr[..., None]

def snake():
    a, b, c = warped(3, 3), warped(23, 4), warped(41, 3)
    img = np.ones((H, W, 3)) * hexa("#08061c")
    img += hexa("#3a22c8")[None, None] * (smooth(a, 0.40, 0.72) * (0.45 + 0.75 * (1 - v)))[..., None] * 0.95
    img += hexa("#a41fc4")[None, None] * (smooth(b, 0.47, 0.75) * smooth(u, 0.25, 0.95))[..., None] * 0.95
    img += hexa("#0d8f92")[None, None] * (smooth(c, 0.40, 0.72) * smooth(v, 0.35, 1.0))[..., None] * 0.62
    dust = smooth(warped(77, 5), 0.5, 0.72); img *= (1 - 0.6 * dust)[..., None]
    for _ in range(1500): glow_dot(img, R.uniform(0, W), R.uniform(0, H), R.choice([0.7, 0.8, 1.0]), hexa(R.choice(["#ffffff", "#c9d2ff", "#ffd9f4"])), R.uniform(0.15, 0.6))
    planet(img, 215, 845, 205, ["#2b1560", "#6b2fa8", "#c257c9", "#ffb1a1", "#b3479f", "#51218c", "#7f3bb4", "#241052"], (0.62, -0.5, 0.6), 5, ring="#e3b6ff", atmos="#ff9bea")
    planet(img, 1690, 250, 118, ["#0b3b52", "#12798a", "#49c7bf", "#d3fff0", "#2b98a6", "#0c4a68"], (-0.7, 0.35, 0.6), 9, atmos="#7ffbe6", tilt=0.3)
    planet(img, 1840, 520, 26, ["#4b3a7a", "#8d78c2"], (-0.8, -0.2, 0.5), 12)
    # A belt of far rubble, small, dark and out of focus: nothing like the rocks in play.
    lay = Image.new("L", (W, H), 0); d = ImageDraw.Draw(lay)
    for _ in range(230):
        t = R.gauss(0, 1); x = 1560 + t * 270; y = 960 - t * 95 + R.gauss(0, 34); r = abs(R.gauss(0, 3.4)) + 1; d.polygon([(x + r * R.uniform(.7, 1.2) * math.cos(k), y + r * R.uniform(.7, 1.2) * math.sin(k)) for k in np.linspace(0, 6.28, 8)[:-1]], fill=R.randrange(90, 190))
    m = np.asarray(lay.filter(ImageFilter.GaussianBlur(1.2)), float)[..., None] / 255; img = img * (1 - m * 0.8) + hexa("#4a3d86") * m * 0.8
    return img

def ricochet():
    S = 2; w, h = W * S, H * S
    sky = np.zeros((H, W, 3)); stops = [(0, "#05081c"), (0.35, "#0d1a4a"), (0.62, "#2246a0"), (0.8, "#3f6fc4"), (1, "#5a86d2")]
    for k in range(3): sky[..., k] = np.interp(v, [s[0] for s in stops], [hexa(s[1])[k] for s in stops])
    sky += hexa("#8fb6ff") * (np.exp(-(((u - 0.5) / 0.27) ** 2 + ((v - 0.46) / 0.36) ** 2)) * 0.34)[..., None]
    for _ in range(260):
        y = R.uniform(0, 620); glow_dot(sky, R.uniform(0, W), y, R.choice([0.8, 0.9, 1.2, 1.7]), hexa("#ffffff"), R.uniform(0.3, 0.95) * (1 - y / 760))
    im = Image.fromarray(np.clip(sky, 0, 255).astype("uint8")).resize((w, h)).convert("RGBA")
    def layer(fn, blur=0):
        global_l = Image.new("RGBA", (w, h), (0, 0, 0, 0)); fn(ImageDraw.Draw(global_l), global_l)
        if blur: global_l = global_l.filter(ImageFilter.GaussianBlur(blur))
        im.alpha_composite(global_l)
    def ridge(y, amp, col, seed, edge=None, top=None):
        g = np.random.default_rng(seed); n = 5; x = np.linspace(0, w, 420); yy_ = np.zeros_like(x)
        for o in range(6): p = np.interp(x, np.linspace(0, w, n * 2 ** o + 2), g.random(n * 2 ** o + 2)); yy_ += (p - .5) * 0.5 ** o
        pts = list(zip(x, y * S + yy_ * amp * S))
        def f(d, l):
            d.polygon(pts + [(w, h), (0, h)], fill=col)
            if edge: d.line(pts, fill=edge, width=3)
        layer(f); return lambda X: float(np.interp(X * S, x, y * S + yy_ * amp * S)) / S
    def mist(y, hgt, col, a):
        g = Image.new("L", (1, H)); g.putdata([int(255 * a * math.exp(-((yy1 - y) / hgt) ** 2)) for yy1 in range(H)]); l = Image.new("RGBA", (w, h), tuple(int(c) for c in hexa(col)) + (0,)); l.putalpha(g.resize((w, h))); im.alpha_composite(l)
    def cloud(x, y, s, col, line):
        def f(d, l):
            pts = [(-3.2, 0), (-2.6, -.35), (-1.9, -.4), (-1.3, -.95), (-.4, -1.15), (.4, -.8), (1.0, -.95), (1.7, -.5), (2.5, -.4), (3.4, 0)]
            for i, (px, py) in enumerate(pts[1:-1]): r = [.42, .5, .72, .8, .62, .66, .5, .42][i] * s * S; d.ellipse([(x + px * s) * S - r, (y + py * s * .6) * S - r * .7, (x + px * s) * S + r, (y + py * s * .6) * S + r * .7], fill=col)
            d.rounded_rectangle([(x - 3.4 * s) * S, (y - .18 * s) * S, (x + 3.6 * s) * S, (y + .22 * s) * S], .2 * s * S, fill=col)
            for px, wd in ((-3.0, 2.2), (.2, 2.9)): d.line([((x + px * s) * S, (y + .34 * s) * S), ((x + (px + wd) * s) * S, (y + .34 * s) * S)], fill=line, width=int(max(2, .06 * s * S)))
        layer(f)
    def pagoda(x, base, s, tiers, body, roof, hi, win):
        def f(d, l):
            y = base; bw = 1.5 * s
            d.polygon([((x - bw * 1.15) * S, base * S), ((x + bw * 1.15) * S, base * S), ((x + bw * 1.0) * S, (base - .35 * s) * S), ((x - bw * 1.0) * S, (base - .35 * s) * S)], fill=roof); y -= .35 * s
            for t in range(tiers):
                bh = (1.05 - t * .05) * s; w2 = bw * (.78 ** t) * .72; r2 = bw * (.8 ** t) * 1.28
                d.rectangle([(x - w2) * S, (y - bh) * S, (x + w2) * S, y * S], fill=body)
                for k in (-1, 0, 1): d.rounded_rectangle([(x + k * w2 * .58 - w2 * .13) * S, (y - bh * .62) * S, (x + k * w2 * .58 + w2 * .13) * S, (y - bh * .22) * S], .04 * s * S, fill=win)
                y -= bh; rh = .5 * s
                L = [(x - r2, y + .10 * s), (x - r2 * 1.1, y - .12 * s), (x - r2 * .8, y - .06 * s), (x - w2 * 1.0, y - rh * .75), (x - w2 * .8, y - rh), (x + w2 * .8, y - rh), (x + w2 * 1.0, y - rh * .75), (x + r2 * .8, y - .06 * s), (x + r2 * 1.1, y - .12 * s), (x + r2, y + .10 * s)]
                d.polygon([(a * S, b * S) for a, b in L], fill=roof); d.line([(a * S, b * S) for a, b in L[2:8]], fill=hi, width=int(max(2, .05 * s * S))); y -= rh
            d.line([(x * S, y * S), (x * S, (y - 1.5 * s) * S)], fill=roof, width=int(.13 * s * S))
            for k in range(4): r = (.2 - k * .03) * s; yy2 = y - (.25 + k * .3) * s; d.ellipse([(x - r) * S, (yy2 - .05 * s) * S, (x + r) * S, (yy2 + .05 * s) * S], fill=hi)
        layer(f)
    cloud(250, 300, 46, "#2a4a9a", "#6f94dc"); cloud(1640, 215, 40, "#26448f", "#6f94dc"); cloud(1500, 420, 58, "#2f55a8", "#7ea3e6"); cloud(420, 505, 60, "#3057ab", "#7ea3e6"); cloud(60, 150, 32, "#1b3176", "#4c70bd")
    ridge(700, 330, "#2c54ae", 3, "#4a78d0"); mist(800, 90, "#7fa6ea", .45); f = ridge(800, 210, "#24479b", 8, "#4470c6")
    for x, s, t in ((120, 26, 5), (1420, 24, 4), (1790, 30, 5), (560, 20, 4)): pagoda(x, f(x) + 12, s, t, "#2a4e9f", "#203f8a", "#4b78cc", "#3f66b8")
    mist(900, 80, "#6f98e2", .5); f = ridge(905, 190, "#193579", 14, "#3a62b4")
    for x, s, t in ((330, 44, 5), (1610, 50, 6)): pagoda(x, f(x) + 18, s, t, "#1b3778", "#132a62", "#4a78ca", "#5f86d0")
    mist(1010, 85, "#5a84d4", .5); ridge(1040, 130, "#10245a", 21, "#2b4e9a")
    # Pines and a curved temple roof close by, in shade.
    def pine(x, base, s, col, hi):
        def g(d, l):
            d.line([(x * S, base * S), ((x + .12 * s) * S, (base - 3.0 * s) * S)], fill=col, width=int(.16 * s * S))
            for k, (dx, dy, r) in enumerate([(-.9, -1.3, 1.05), (.95, -1.75, .95), (-.55, -2.35, .9), (.3, -3.0, .95)]):
                for q in range(7): a = q / 6 - .5; d.ellipse([(x + (dx + a * 1.7 - .42) * s * r) * S, (base + (dy - .28 + abs(a) * .3) * s) * S, (x + (dx + a * 1.7 + .42) * s * r) * S, (base + (dy + .18) * s) * S], fill=col)
                d.arc([(x + (dx - .9) * s * r) * S, (base + (dy - .36) * s) * S, (x + (dx + .9) * s * r) * S, (base + (dy + .5) * s) * S], 200, 340, fill=hi, width=int(max(2, .045 * s * S)))
        layer(g)
    for x, b, s in ((60, 1190, 92), (230, 1215, 66), (1880, 1200, 98), (1700, 1218, 70), (455, 1215, 46), (1475, 1216, 48)): pine(x, b, s, "#0a1740", "#2d55a6")
    ridge(1150, 70, "#081233", 30, "#20407f"); mist(1130, 60, "#2f57ab", .28)
    return np.asarray(im.convert("RGB").resize((W, H), Image.LANCZOS), float)

a = globals()[name](); a += rng.normal(0, 1.1, a.shape); Image.fromarray(np.clip(a, 0, 255).astype("uint8")).save(out)
