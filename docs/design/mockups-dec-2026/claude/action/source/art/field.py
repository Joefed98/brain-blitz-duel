"""Iron Wall's front line: reach.py's three roads and its ditch, in fought-over ground. Churned mud, shell craters (some holding water), rutted tracks lighter than the mud beside them.
   python3 field.py writes ../assets/bastion/field-c.webp, field.bin and field.json (the roads and the ditch stay reach.json's)."""
import json
import numpy as np
from PIL import Image
from reach import grid, dist, half, line, bump, mix, fbm, sm, hexc, KR, KT, RW, OUT
from scipy.spatial import cKDTree
R = np.random.default_rng(12)
near_ = lambda x, y: np.stack([dist(k, np.atleast_1d(x), np.atleast_1d(y)) for k in KT]).min(0)
def craters():
    L = []
    for i in range(9000):
        if len(L) >= 125: break
        y = 3 + 235 * R.random() ** .8; d = y + 45; x = (R.random() * 2 - 1) * .26 * d; q = (1.0 + 4.4 * R.random() ** 1.5) * (.75 + .5 * min(1, y / 150)); gap = near_(x, y)[0] - half(d)
        if y < 224 and gap < q * 1.12 + .15: q = (gap - .15) / 1.12
        if q < .55 or (y < 132 and dist(KR, np.array([x]), np.array([y]))[0] < RW + q + 1.2): continue
        if any(np.hypot(x - a, y - b) < (q + c) * .98 for a, b, c, _ in L): continue
        L.append((x, y, q, bool(R.random() < .42 and q > .9)))
    return L
CR = craters()
def height(x, y):
    d = y + 45; near = near_(x, y) if x.ndim == 1 else np.stack([dist(k, x, y) for k in KT]).min(0); out = sm(0, 4.5, near - half(d) - .2)
    z = out * (.55 * fbm(x, y, 18, 3, 2) + .34 * np.abs(fbm(x, y, 5, 3, 4)) - .1) * (1 - .4 * sm(60, 140, y)) + .22 * np.exp(-((near - half(d) - .55) / .5) ** 2) * (y < 215)   # the shoulders pushed up by the tracks
    z = z + 11.5 * sm(140, 226, y) + 12.5 * sm(215, 430, y) + sm(180, 300, y) * 2.2 * fbm(x, y, 60, 3, 9)                                   # a bare rise, no hills
    r = dist(KR, x, y); z = np.where((r < RW + 9) & (y < 130), np.minimum(z, np.maximum(.15 + (r - RW) * .30, .15)) + out * .5 * np.exp(-((r - RW - 2.6) / 1.0) ** 2), z)
    z = np.where(r < RW + 1.0, -2.3 * (1 - sm(RW - 1.4, RW + .8, r)) + z * sm(RW - .3, RW + 1.0, r), z)
    for a, b, q, _ in CR: k = np.hypot(x - a, y - b) / q; m = k < 2.2; z = np.where(m, z - .46 * q * np.exp(-(np.minimum(k, 9) / .60) ** 2) + .17 * q * np.exp(-((k - 1.0) / .22) ** 2), z)
    return z
C = {k: hexc(v) for k, v in dict(mud="#564531", mud2="#46392b", clay="#6f553b", slate="#5b5a53", ash="#777062", scrub="#504c38", wet="#3a3229", rim="#83694b", left="#aa8763", leftd="#826648", mid="#b9ab8e", midd="#918368", right="#a2a298", rightd="#7b7c73", board="#6a5a44").items()}
TR = [cKDTree(line(P)) for P in ([(-60, 86), (-40, 74), (-28, 80), (-26, 98), (-38, 128), (-36, 150)], [(58, 62), (40, 66), (30, 82), (36, 104), (33, 132)], [(-80, 170), (-46, 176), (-14, 190), (16, 188), (52, 196), (90, 190)])]
def paint(N=2816):
    u, v, x, y, d = grid(N, N); px = d / 900; e = lambda a, b=0.0, w=1.2: sm(-w, w, (a - b) / np.maximum(px, .012))
    n1 = fbm(x, y, 24, 3, 3); n2 = fbm(x, y, 7, 3, 5); n3 = fbm(x, y, 2.4, 3, 7); far = sm(110, 190, y)
    c = mix(np.broadcast_to(C["mud"], x.shape + (3,)), C["mud2"], e(n2, .35, 2)); c = mix(c, C["clay"], e(n2 + .5 * n3, -.95, -2) if False else e(-n2 - .35 * n3, .62, 2)); c = mix(c, C["slate"], e(n1 + .35 * n2, .85, 2)); c = mix(c, C["scrub"], e(-n1 + .30 * n3, 1.15, 2) * .75); c = mix(c, C["ash"], far * .55)
    clod = e(n3, .95, 1.5) * (1 - sm(70, 120, y)); c = mix(c, C["rim"], clod * .55); c = mix(c, C["wet"], e(-n3, 1.05, 1.5) * (1 - sm(70, 120, y)) * .8)
    for k in TR: r = dist(k, x, y); w = np.maximum(.42, 1.2 * px); c = mix(c, C["wet"], (1 - e(np.abs(r - 1.7), w)) * .75); c = mix(c, C["rim"], (1 - e(np.abs(np.abs(r - 1.7) - w - .16), .13)) * .5)
    for a, b, q, w in CR:
        m = (np.abs(x - a) < 2.1 * q) & (np.abs(y - b) < 2.1 * q); X, Y = x[m] - a, y[m] - b; k = np.hypot(X, Y) / q; t = np.arctan2(Y, X); wob = 1 + .06 * np.sin(3 * t + a) + .04 * np.sin(7 * t + b); P = px[m] / q; E = lambda s: 1 - sm(-1.2, 1.2, (k / wob - s) / np.maximum(P, .01)); z = c[m]
        z = mix(z, C["rim"], E(1.26) * .85); z = mix(z, C["clay"], E(.98)); z = mix(z, C["mud2"], E(.80)); z = mix(z, C["wet"], E(.52)); c[m] = z
    # The roads: clay, ash and slate mud, each the lightest ground about it, two deep ruts with the tracks' own bars in them.
    DD = np.stack([dist(k, x, y) for k in KT]); k = DD.argmin(0); near = DD.min(0); wide = half(d); on = 1 - e(y, 222); rag = .22 * fbm(x, y, 1.9, 3, 6) * (1 - .3 * far); Q = lambda *n: np.stack([C[m] for m in n])[k]
    c = mix(c, C["wet"], (1 - e(near, wide + .62 + rag)) * on * .85); c = mix(c, Q("left", "mid", "right"), (1 - e(near, wide - .08 + rag)) * on)
    c = mix(c, Q("leftd", "midd", "rightd"), (1 - e(near, wide - .08 + rag)) * on * e(np.abs(fbm(x, y, 3.2, 3, 11)), 1.1, 1.5) * .45 * (1 - far))
    wan = near + .10 * wide * np.sin(y * .11 + k * 2) ; rut = np.abs(np.abs(wan - wide * .52)) ; rw = wide * .17; bar = (np.sin(y * 2 * np.pi / .78) > 0) * (1 - sm(34, 62, y)); inr = (1 - e(rut, rw)) * on * (1 - sm(196, 222, y)); c = mix(c, Q("leftd", "midd", "rightd"), inr); c = c * (1 - .20 * inr * bar)[..., None]
    lip = (1 - e(np.abs(rut - rw - .10), np.maximum(.09, .7 * px))) * on * (1 - sm(120, 190, y)); c = mix(c, np.minimum(1, Q("left", "mid", "right") * 1.13), lip * .8)
    r = np.where(y < 135, dist(KR, x, y), 99.); c = mix(c, C["clay"] * .9, 1 - e(r, RW + 1.4 + .5 * fbm(x, y, 3, 2, 9))); c = mix(c, C["wet"] * .8, 1 - e(r, RW - .2))
    c = c * (1 - .35 * (1 - sm(-1.5, 1.4, y)))[..., None]
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / "field-c.webp", "WEBP", quality=94, method=4)
if __name__ == "__main__":
    u, v, x, y, d = grid(420, 640); z = height(x, y); np.stack([x, z, -y, (u + 1) / 2, v], -1).astype(np.float32).tofile(OUT / "field.bin")
    json.dump(dict(craters=[[round(float(a), 2), round(float(b), 2), round(float(q), 2), int(w)] for a, b, q, w in CR]), open(OUT / "field.json", "w")); paint(); print("wrote field", len(CR), z.min(), z.max())
