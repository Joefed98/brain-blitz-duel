"""Paints the cave's four flat surfaces and the lava, each a tile that repeats. python textures.py <out dir>"""
import sys, numpy as np
from PIL import Image
O = sys.argv[1]; N = 768; yy, xx = np.mgrid[0:N, 0:N] / N; R = np.random.default_rng(7)
def value(per, seed):
    g = np.random.default_rng(seed).random((per, per)); x = xx * per; y = yy * per; i = x.astype(int); j = y.astype(int); u = x - i; v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10)
    a = g[j % per, i % per]; b = g[j % per, (i + 1) % per]; c = g[(j + 1) % per, i % per]; d = g[(j + 1) % per, (i + 1) % per]; return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v
def fbm(per, seed, o=5): s = 0; a = .5; t = 0
def fbm(per, seed, o=5):
    s = 0; a = .5; t = 0
    for i in range(o): s = s + a * value(per * 2 ** i, seed + i); t += a; a *= .5
    return s / t
def cells(pts, warp=0.0, seed=1):
    """Distance to the nearest and second nearest point, wrapped, and which is nearest."""
    X = xx + warp * (fbm(4, seed) - .5); Y = yy + warp * (fbm(4, seed + 20) - .5); d1 = np.full((N, N), 9.); d2 = d1.copy(); idx = np.zeros((N, N), int); px = d1.copy(); py = d1.copy()
    for k, (a, b) in enumerate(pts):
        dx = (X - a + .5) % 1 - .5; dy = (Y - b + .5) % 1 - .5; d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); px = np.where(m, dx, px); py = np.where(m, dy, py); idx = np.where(m, k, idx); d1 = np.where(m, d, d1)
    return d1, d2, idx, px, py
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def light(h, k=6): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * N / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * N / 2; n = np.sqrt(1 + (gx * k / 60) ** 2 + (gy * k / 60) ** 2); return np.clip((.62 - .45 * gx * k / 60 * .6 + .6 * gy * k / 60 * .8) / n, 0, 1.5)
def save(name, rgb, a=None): im = np.clip(np.dstack([rgb, a if a is not None else np.ones((N, N))]) * 255, 0, 255).astype(np.uint8); Image.fromarray(im, "RGBA").save(f"{O}/{name}.png")
col = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
mix = lambda a, b, t: a[None, None] * (1 - t[..., None]) + b[None, None] * t[..., None] if a.ndim == 1 else a * (1 - t[..., None]) + b * t[..., None]
# Castle blocks of dark basalt: rows of cut stone (across, by along), worn at their edges, some split by a hot vein. Alpha is the heat in the joints.
rows = 6; h = np.zeros((N, N)); joint = np.ones((N, N)); tone = np.zeros((N, N)); wx = xx + .010 * (fbm(8, 3) - .5); wy = yy + .010 * (fbm(8, 9) - .5)
for r in range(rows):
    y = (wy * rows - r) % rows; m = y < 1; cuts = np.sort((np.arange(3) + R.random(3) * .5) / 3 + (r % 2) * .16) % 1; cuts.sort()
    for c in range(3):
        a = cuts[c]; b = cuts[(c + 1) % 3]; w = (b - a) % 1; x = (wx - a) % 1; q = m & (x < w); dx = np.minimum(x, w - x) * 1.0; dy = np.minimum(y, 1 - y) / rows; d = np.minimum(dx, dy); r2 = .022; d = np.where((dx < r2) & (dy < r2), r2 - np.hypot(r2 - dx, r2 - dy), d); joint = np.where(q, d, joint); tone = np.where(q, R.random(), tone)
h = step(.004, .022, joint) * .05 + fbm(10, 30) * .035 + fbm(40, 31, 3) * .010; L = light(h, 7)
stone = mix(col("#3a2330"), col("#6b4148"), tone * .7 + .3 * fbm(6, 40)); stone = stone * (.42 + .95 * L[..., None]) * (.72 + .28 * step(.004, .03, joint))[..., None]
crack = cells(np.random.default_rng(5).random((9, 2)), .25, 50); vein = (1 - step(.0, .007, crack[1] - crack[0])) * step(.50, .62, fbm(3, 60)); heat = np.clip((1 - step(.002, .010, joint)) * (.35 + .9 * step(.40, .66, fbm(3, 70))) + vein * .9, 0, 1)
save("rock", stone, heat)
# Crystal: long sharp facets, each its own blue, bright along their edges. Alpha is the edge light.
p = np.random.default_rng(11).random((46, 2)); d1, d2, idx, px, py = cells(p, .0); tn = np.random.default_rng(12).random(46); an = np.random.default_rng(13).random(46) * 6.28; facet = np.clip(.5 + (px * np.cos(an[idx]) + py * np.sin(an[idx])) * 6 + (tn[idx] - .5) * .5, 0, 1); edge = 1 - step(0, .010, d2 - d1)
save("crystal", mix(col("#0b3fae"), col("#8fe6ff"), facet ** 1.4), np.clip(edge + step(.9, 1, facet) * .4, 0, 1))
# Rubble: loose grey-brown stones, dull, no light in them at all.
p = np.random.default_rng(21).random((190, 2)); d1, d2, idx, px, py = cells(p, .02); tn = np.random.default_rng(22).random(190); g = d2 - d1; h = step(0, .03, g) * .05 * (.4 + tn[idx]) - (px ** 2 + py ** 2) * 9 * .5 + fbm(24, 23, 3) * .012; L = light(h, 9)
save("rough", mix(col("#5b4a3c"), col("#a08a70"), tn[idx]) * (.22 + .95 * L[..., None]) * step(0, .02, g)[..., None] ** .7, np.zeros((N, N)))
# Lava: folds of melt, in one channel, coloured in the shader so it can move.
f = fbm(4, 80, 6); g = fbm(4, 90, 6); w = np.abs(np.sin((f * 2.2 + g * 1.1) * 6.28)); save("lava", np.dstack([1 - w ** .8, f, g]))
# Masonry for the ribs and the closed lanes: big carved blocks, hot from below.
by = yy * 4; r = by.astype(int); bx = (xx * 3 + (r % 2) * .5) % 1; e = np.minimum(np.minimum(bx, 1 - bx) / 3, np.minimum(by % 1, 1 - by % 1) / 4); h = step(.004, .024, e) * .06 + fbm(12, 100) * .03; L = light(h, 8); tt = np.random.default_rng(3).random((4, 6))[r % 4, ((xx * 3 + (r % 2) * .5).astype(int)) % 3]
save("wall", mix(col("#2a1a26"), col("#54343c"), tt) * (.4 + 1.0 * L[..., None]), (1 - step(.002, .009, e)) * .8)
