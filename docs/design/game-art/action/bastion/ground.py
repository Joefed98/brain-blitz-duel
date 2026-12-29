"""Iron Wall's ground (bastionRev 8, River Valley) in the signed war look: the mockup's own field.py brought onto the sim's
map and the sim's camera. Nothing about the map is decided here: the roads, their heights, the junction, the stone bridge
and the river are VALLEY_ROUTES and VALLEY_RIVER of src/lib/arcade/bastionValley.ts, handed over as map.json.
   python ground.py <mock source>/art <out dir> [half]     writes ground.bin, ground.json and ground-c.webp
Scene metres: 20 map units to a metre, x right, y out from the wall, z up. The eye is 23.5 m up and 20 m behind the wall."""
import json, sys
import numpy as np
from pathlib import Path
from PIL import Image
from scipy.spatial import cKDTree
MOCK, OUT = Path(sys.argv[1]), Path(sys.argv[2]); HALF = float(sys.argv[3]) if len(sys.argv) > 3 else .70
sys.path.insert(0, str(MOCK))
from valley import fbm, sm, hexc
M = json.load(open(OUT / "map.json")); U = 1 / 20; BACK = 20.0; EYE = 23.5; F = 400.0
mix = lambda a, b, t: a + (b - a) * t[..., None]
NEAR, FAR, FARR = 19.0, 640.0, 1.7
rows = lambda v: 1 / (1 / NEAR + (1 / FAR - 1 / NEAR) * (1 - (1 - v) ** FARR))
def grid(nx, ny): u, v = np.meshgrid(np.linspace(-1, 1, nx), np.linspace(0, 1, ny)); d = rows(v); return u, v, u * HALF * d, d - BACK, d
# The signed picture's lens is longer: a place on its screen is .387 as far off here. Its rises and textures are read through this.
far_ = lambda y: (y + BACK) / .387 - 45

def road(P, n=700):
    """The sim's own straight stretches, their corners eased by no more than the tank's own turn; run on past the first node."""
    P = np.array(P, float); a, b = P[0], P[1]; k = (a - b) / np.linalg.norm((a - b)[:2]); P = np.vstack([a + k * 330, P]); P[0, 2] = 0
    for _ in range(3):
        Q = [P[0]]
        for i in range(1, len(P) - 1): Q += [P[i] + (P[i - 1] - P[i]) * min(.25, 22 / max(1, np.linalg.norm(P[i - 1] - P[i]))), P[i] + (P[i + 1] - P[i]) * min(.25, 22 / max(1, np.linalg.norm(P[i + 1] - P[i])))]
        P = np.array(Q + [P[-1]])
    P = np.vstack([P, P[-1] + (P[-1] - P[-2]) / np.linalg.norm(P[-1] - P[-2]) * 60]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1))]; t = np.linspace(0, s[-1], n)
    return np.stack([np.interp(t, s, P[:, i]) for i in range(3)], -1) * U, t * U
ROADS = [road(r) for r in M["routes"]]; KT = [cKDTree(r[0][:, :2]) for r in ROADS]
def half(y): s = 20 / (20 + np.maximum(0, y)); return 44 * U * (.453 / s + .547) * (1 - .45 * sm(47, 62, y))      # as wide as the sim draws its tanks there
RV = np.array(M["river"], float) * U; mid = lambda x: np.interp(x, RV[:, 0], (RV[:, 1] + RV[:, 2]) / 2); wide_ = lambda x: np.interp(x, RV[:, 0], (RV[:, 2] - RV[:, 1]) / 2)
def river(x, y): return np.abs(y - mid(x)) - wide_(x)      # below 0: in the water
def near_all(x, y):
    """For every road: how far off it is, which side, how far along, its own height there and its half width."""
    q = np.stack([x, y], -1); D = []
    for (P, t), k in zip(ROADS, KT):
        d, i = k.query(q, workers=-1); T = np.gradient(P[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; e = q - P[i, :2]; D.append((d, T[i, 0] * e[..., 1] - T[i, 1] * e[..., 0], t[i], P[i, 2], half(P[i, 1])))
    return D
R = np.random.default_rng(12)
def craters():
    L = []
    for _ in range(12000):
        if len(L) >= 175: break
        d = 21 + 84 * R.random() ** .9; y = d - BACK; x = (R.random() * 2 - 1) * 1.45 * d; q = (.62 + 2.5 * R.random() ** 1.5) * (.85 + .5 * min(1, y / 60)); p = [np.atleast_1d(x), np.atleast_1d(y)]
        gap = min(float(a[0][0] - a[4][0]) for a in near_all(*p))
        if gap < q * 1.12 + .15: q = (gap - .15) / 1.12
        if q < .42 or river(x, y) < q + .8: continue
        if any(np.hypot(x - a, y - b) < (q + c) * .98 for a, b, c, _ in L): continue
        L.append((x, y, q, bool(R.random() < .42 and q > .8)))
    return L
CR = craters(); BR = M["bridge"]
def on_bridge(x, y, D): P = ROADS[0][0]; a, b = np.array(M["routes"][0][BR[0]][:2]) * U, np.array(M["routes"][0][BR[1]][:2]) * U; t = ((x - a[0]) * (b - a)[0] + (y - a[1]) * (b - a)[1]) / ((b - a) ** 2).sum(); return (t > .02) & (t < .98)
def height(x, y):
    D = near_all(x, y); Y = far_(y); rel = np.stack([d[0] - d[4] for d in D]); gap = rel.min(0); out = sm(0, 2.4, gap - .15)
    z = out * (.42 * fbm(x, y, 11, 3, 2) + .26 * np.abs(fbm(x, y, 3.2, 3, 4)) - .06) * (1 - .4 * sm(60, 140, Y)) + .16 * np.exp(-((gap - .30) / .28) ** 2) * (Y < 215)
    z = z + (10.0 * sm(140, 226, Y) + 11.0 * sm(215, 430, Y) + sm(180, 300, Y) * 1.9 * fbm(x, y, 36, 3, 9)) * sm(0, 5, gap + 1.5 * (Y > 215))
    z = np.where(y < 45, np.where(river(x, y) < 1.6, np.minimum(z, .10 + .18 * np.maximum(0, river(x, y))), z), z)
    for a, b, q, _ in CR: k = np.hypot(x - a, y - b) / q; z = np.where(k < 2.2, z - .46 * q * np.exp(-(np.minimum(k, 9) / .60) ** 2) + .17 * q * np.exp(-((k - 1.0) / .22) ** 2), z)
    # The river's bed: cut under everything but the hillside's bank.
    r = river(x, y); bed = -1.5 * (1 - sm(-1.0, .5, r)); z = np.where(r < .7, bed + z * sm(-.2, .7, r), z)
    # The hillside road rides on its own bank, at the sim's own height, right across the river.
    for i in (1, 3):
        d, _, _, h, w = D[i]; up = h * (1 - sm(0, 1, (d - w - .15) / np.maximum(1.0, h * 2.1))); z = np.where((h > .02) & (d < w + .15 + np.maximum(1.0, h * 2.1)), np.maximum(z * (1 - (h > .05) * (1 - sm(0, 1.4, d - w))), up - .02), z)
    return z
C = {k: hexc(v) for k, v in dict(mud="#564531", mud2="#46392b", clay="#6f553b", slate="#5b5a53", ash="#777062", scrub="#504c38", wet="#3a3229", rim="#83694b", sand="#b9ab8e", sandd="#918368", red="#aa8763", redd="#826648", grey="#a2a298", greyd="#7b7c73", dun="#9c8a70", dund="#786851").items()}
TONE = [("sand", "sandd"), ("grey", "greyd"), ("red", "redd"), ("dun", "dund")]
def paint(N=3072):
    u, v, x, y, d = grid(N, N); px = d / F; Y = far_(y); e = lambda a, b=0.0, w=1.2: sm(-w, w, (a - b) / np.maximum(px, .008)); D = near_all(x, y)
    n1 = fbm(x, y, 15, 3, 3); n2 = fbm(x, y, 4.6, 3, 5); n3 = fbm(x, y, 1.5, 3, 7); far = sm(110, 190, Y); nr = 1 - sm(70, 125, Y)
    c = mix(np.broadcast_to(C["mud"], x.shape + (3,)), C["mud2"], e(n2, .35, 2)); c = mix(c, C["clay"], e(-n2 - .35 * n3, .62, 2)); c = mix(c, C["slate"], e(n1 + .35 * n2, .85, 2)); c = mix(c, C["scrub"], e(-n1 + .30 * n3, 1.15, 2) * .75); c = mix(c, C["ash"], far * .55)
    c = mix(c, C["rim"], e(n3, .95, 1.5) * nr * .55); c = mix(c, C["wet"], e(-n3, 1.05, 1.5) * nr * .8)
    for a, b, q, w in CR:
        m = (np.abs(x - a) < 2.1 * q) & (np.abs(y - b) < 2.1 * q)
        if not m.any(): continue
        X, Z = x[m] - a, y[m] - b; k = np.hypot(X, Z) / q; t = np.arctan2(Z, X); wob = 1 + .06 * np.sin(3 * t + a) + .04 * np.sin(7 * t + b); P = px[m] / q; E = lambda s: 1 - sm(-1.2, 1.2, (k / wob - s) / np.maximum(P, .01)); z = c[m]
        z = mix(z, C["rim"], E(1.26) * .85); z = mix(z, C["clay"], E(.98)); z = mix(z, C["mud2"], E(.80)); z = mix(z, C["wet"], E(.52)); c[m] = z
    r = np.where(y < 45, river(x, y), 99.); rag = .10 * fbm(x, y, 1.1, 3, 6)
    c = mix(c, C["clay"] * .9, 1 - e(r, .75 + .25 * fbm(x, y, 1.6, 2, 9))); c = mix(c, C["wet"] * .8, 1 - e(r, -.1))
    # The bank under the hillside road: packed spoil, darker low down.
    d1, _, _, h1, w1 = D[1]; bank = (h1 > .05) * (1 - e(d1 - w1, .2 + h1 * 2.0)); c = mix(c, C["mud2"] * .92, bank * .8); c = mix(c, C["rim"] * .9, (h1 > .05) * (1 - e(d1 - w1, .45 + .2 * h1)) * .8)
    # The roads, the crossing road first and the bridge road last: each the lightest ground about it, two ruts with the tracks' own bars in them.
    for i in (3, 2, 1, 0):
        dd, side, t, _, w = D[i]; L, K = (C[q] for q in TONE[i]); on = 1 - e(Y, 236)
        if i == 1: s_ = sm(17.0, 22.0, t - 0)[..., None]; J = np.linalg.norm(np.array(M["routes"][0][1][:2]) - np.array(M["routes"][0][0][:2])) * U + 330 * U; s_ = sm(J + .8, J + 6.0, t)[..., None]; L = C["sand"] * (1 - s_) + C["grey"] * s_; K = C["sandd"] * (1 - s_) + C["greyd"] * s_
        else: L = np.broadcast_to(L, c.shape); K = np.broadcast_to(K, c.shape)
        c = mix(c, C["wet"], (1 - e(dd, w + .34 + rag)) * on * .85); c = mix(c, L, (1 - e(dd, w - .05 + rag)) * on)
        c = mix(c, K, (1 - e(dd, w - .05 + rag)) * on * e(np.abs(fbm(x, y, 1.9, 3, 11)), 1.1, 1.5) * .40 * (1 - far))
        wan = np.abs(side) + .08 * w * np.sin(t * .45 + i * 2) * np.sign(side); rut = np.abs(wan - w * .52); rw = w * .17; bar = (np.sin(t * 2 * np.pi / .42) > 0) * (1 - sm(9, 20, y)); inr = (1 - e(rut, rw)) * on * (1 - sm(196, 232, Y)); c = mix(c, K, inr); c = c * (1 - .20 * inr * bar)[..., None]
        lip = (1 - e(np.abs(rut - rw - .05), np.maximum(.045, .7 * px))) * on * (1 - sm(120, 190, Y)); c = mix(c, np.minimum(1, L * 1.13), lip * .8)
    c = c * (1 - .35 * (1 - sm(-.9, .7, y)))[..., None]
    Image.fromarray((np.clip(c, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / "ground-c.png")
if __name__ == "__main__":
    u, v, x, y, d = grid(480, 640); z = height(x, y); np.stack([x, z, -y, (u + 1) / 2, v], -1).astype(np.float32).tofile(OUT / "ground.bin")
    json.dump(dict(map=M, half=HALF, near=NEAR, far=FAR, farr=FARR, craters=[[round(float(a), 2), round(float(b), 2), round(float(q), 2), int(w)] for a, b, q, w in CR], roads=[[[round(float(p[0]), 2), round(float(p[1]), 2), round(float(p[2]), 2), round(float(half(p[1])), 2)] for p in r[0][::6]] for r in ROADS]), open(OUT / "ground.json", "w")); paint(); print("ground", len(CR), z.min(), z.max())
