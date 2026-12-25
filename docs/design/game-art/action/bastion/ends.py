"""Packs the finishes' own pieces into ends.webp: the thrown turrets (turret0-2.png, turret.ts), torn sandbags and flames.
python ends.py <folder with turret0-2.png> <out/ends.webp>; prints each piece's place for BASTION_ENDS.
python ends.py grade <pack.py's breach.webp> <out/breach.webp>: the breach's concrete and gun grey, its tank a cooler green
(the signed finish's light). Once only: it works on pack.py's own output."""
import sys, json, math
import numpy as np
from PIL import Image, ImageFilter
if sys.argv[1] == "grade":
    im = Image.open(sys.argv[2]).convert("RGBA"); A = np.asarray(im).astype(float); c = A[..., :3]; top = 517                # the tank above this row, the heap below
    lum = c @ np.array([.3, .59, .11]); sat = (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1); grey = np.clip((.34 - sat) / .12, 0, 1)[..., None] * .8
    heap = (c * (1 - grey) + lum[..., None] * np.array([1., 1., .985]) * grey) * .93; tank = c * np.array([.88, .92, 1.08]) + np.array([2, 2, 2])
    out = np.where((np.arange(A.shape[0]) < top)[:, None, None], np.where((np.arange(A.shape[1]) < 550)[None, :, None], tank, heap), heap)
    Image.fromarray(np.dstack([np.clip(out, 0, 255), A[..., 3]]).astype(np.uint8), "RGBA").save(sys.argv[3], quality=84, method=6, alpha_quality=85); sys.exit()
D, OUT = sys.argv[1], sys.argv[2]; L = Image.LANCZOS; rng = np.random.default_rng(7)
def noise(h, w, cell, r):
    g = r.random((h // cell + 3, w // cell + 3)); im = Image.fromarray((g * 255).astype(np.uint8)).resize(((w // cell + 3) * cell, (h // cell + 3) * cell), Image.BICUBIC); return np.asarray(im)[:h, :w] / 255
def ink(im, r=2):                                       # one thin dark line round a piece, as round every tank
    a = im.getchannel("A"); q = Image.new("RGBA", im.size, (22, 24, 26, 255)); q.putalpha(a.filter(ImageFilter.MaxFilter(2 * r + 1))); q.alpha_composite(im); return q
def crop(im): return im.crop(im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox())
def turret(i):
    im = crop(Image.open(f"{D}/turret{i}.png").convert("RGBA")); q = Image.new("RGBA", (im.width + 8, im.height + 8)); q.paste(im, (4, 4)); A = np.asarray(q).astype(float); u = np.arange(q.width)[None, :, None] / q.width; e = np.clip((u - (.57, .50, .53)[i]) / .02, 0, 1)
    A[..., :3] = np.clip((A[..., :3] / 255) ** 1.7 * (np.array([92, 100, 66]) * (1 - e) + np.array([176, 168, 122]) * e), 0, 255); q = ink(Image.fromarray(A.astype(np.uint8), "RGBA"), 2); k = 330 / q.width
    return q.resize((330, round(q.height * k)), L)
def bag(i):
    # A long bag on its side: a point at the left, its other end torn open, canvas threads showing.
    S, w, h = 4, 160, 68; W, H = w * S, h * S; y, x = np.mgrid[0:H, 0:W] / S; cy = h / 2; R = 27 + i
    x0, x1 = 22, 122
    t = np.clip((x - x0) / 1, None, None); half = np.where(x < x0 + 22, 11 + (R - 11) * np.sqrt(np.clip((x - 4) / (x0 + 18), 0, 1)), R) * np.where(x > x1 - 10, np.sqrt(np.clip(1 - ((x - (x1 - 10)) / 26) ** 2, 0, 1)), 1)
    v = (y - cy) / np.maximum(half, 1e-3); a = (np.abs(v) < 1) & (x > 6) & (x < x1 + 15)
    n = noise(H, W, 40, rng) * .6 + noise(H, W, 14, rng) * .4; lit = np.clip(.62 - v * .42 - np.clip(np.abs(v) - .72, 0, 1) * 1.1, .15, 1) * (.92 + .16 * n) * np.where(x > x1 - 6, np.clip(1 - (x - x1 + 6) / 34, .55, 1), 1)
    c = np.stack([178 * lit + 24, 157 * lit + 20, 110 * lit + 14], -1)
    im = Image.fromarray(np.dstack([np.clip(c, 0, 255), a * 255.]).astype(np.uint8), "RGBA")
    # The torn end: a pale flap with a stitched, ragged edge.
    from PIL import ImageDraw
    d = ImageDraw.Draw(im); s = lambda *p: [(px * S, py * S) for px, py in p]; f = [(120, cy - 23 + i), (138, cy - 30), (154, cy - 13 + 2 * i), (148, cy + 9), (134, cy + 20 - i), (124, cy + 12), (128, cy - 4)]
    d.polygon(s((116, cy + 4), (130, cy + 4), (128, cy + 25), (112, cy + 26)), (72, 62, 54, 255)); d.polygon(s(*f), (188, 168, 118, 255)); d.polygon(s((124, cy - 16), (140, cy - 22), (146, cy - 8), (132, cy + 2)), (203, 184, 134, 255))
    def dots(p, q, n):
        for k in range(n + 1): u = k / n; X, Y = p[0] + (q[0] - p[0]) * u + rng.normal(0, .5), p[1] + (q[1] - p[1]) * u + rng.normal(0, .5); r = 1.9 + rng.random() * .7; d.ellipse([(X - r) * S, (Y - r) * S, (X + r) * S, (Y + r) * S], (210, 190, 138, 255))
    for p, q in zip(f[:5], f[1:6]): dots(p, q, max(3, round(math.dist(p, q) / 4.6)))
    dots((7, cy - 10), (7, cy + 10), 5); dots((8, cy - 11), (18, cy - 19), 3); dots((8, cy + 11), (18, cy + 19), 3)
    return ink(im.resize((w, h), L), 1)
def flame(i):
    # A drop of orange fire, red round its edge and at the tip, pale patches low down.
    r = np.random.default_rng(30 + i); W, H, S = 110, 160, 2; h, w = H * S, W * S; y, x = np.mgrid[0:h, 0:w]; n, m = noise(h, w, 56, r), noise(h, w, 30, r); wx = x + (m - .5) * 26 + (n - .5) * 22; wy = y + (n - .5) * 16
    e = np.full((h, w), -9.); lean = (-.5, .6, .1)[i]
    for k in range(26):
        u = k / 25; R = w * (.335 * (1 - u) ** .85 + .02); X = w * (.5 + .09 * math.sin(u * 4.4 + i * 1.7) * u ** .5 + .07 * lean * u); Y = h * (.965 - .85 * u ** .92) - (R if u < .25 else R * (.5 - u) / .25 if u < .5 else 0)
        e = np.maximum(e, 1 - np.hypot(wx - X, (wy - Y) * .92) / max(R, 1))
    a = np.clip(e * 7, 0, 1); v = 1 - y / h
    hot = np.clip(np.clip(e, 0, 1) * .75 + (.40 - v) * .5 + (m - .5) * .95 + (n - .5) * .7 + .06, 0, 1); K = [(0, (250, 112, 34)), (.18, (255, 142, 44)), (.45, (255, 172, 66)), (.72, (255, 208, 128)), (1, (255, 236, 200))]
    c = np.stack([np.interp(hot, [k for k, _ in K], [q[j] for _, q in K]) for j in range(3)], -1); q = np.clip((v - .5) / .3, 0, 1)[..., None] * .5; c = c * (1 - q) + np.array([250, 108, 32]) * q
    return Image.fromarray(np.dstack([c, a * 255]).astype(np.uint8), "RGBA").resize((W, H), L)
items = [(f"turret{i}", turret(i)) for i in range(3)] + [(f"torn{i}", bag(i)) for i in range(2)] + [(f"fire{i}", flame(i)) for i in range(3)]
W0 = 664; x = y = rh = 0; pos = {}
for n, im in items:
    if x + im.width > W0: x = 0; y += rh + 2; rh = 0
    pos[n] = [x, y, im.width, im.height]; x += im.width + 2; rh = max(rh, im.height)
A = Image.new("RGBA", (W0, y + rh)); [A.paste(im, tuple(pos[n][:2])) for n, im in items]; A.save(OUT, quality=84, method=6, alpha_quality=88); print(A.size); print(json.dumps(pos))
