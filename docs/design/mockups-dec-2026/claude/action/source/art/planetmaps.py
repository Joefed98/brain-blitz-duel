"""Surface maps for Orbit's worlds: colour, height (as a normal map), glow and cloud, painted by noise on the sphere itself so there is no seam.
   python3 planetmaps.py [names]   -> ../assets/orbit/maps/<name>-{c,n,e,k}.webp (2048x1024)"""
import sys, os
import numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../assets/orbit/maps/"); os.makedirs(OUT, exist_ok=True)
W, H = 2048, 1024
lon = (np.arange(W) + .5) / W * 2 * np.pi - np.pi; lat = np.pi / 2 - (np.arange(H) + .5) / H * np.pi
LON, LAT = np.meshgrid(lon.astype(np.float32), lat.astype(np.float32))
P0 = np.stack([np.cos(LAT) * np.cos(LON), np.cos(LAT) * np.sin(LON), np.sin(LAT)], -1).astype(np.float32)

class N:
    def __init__(s, seed):
        r = np.random.default_rng(seed); p = r.permutation(256); s.p = np.concatenate([p, p, p]).astype(np.int32); g = r.normal(size=(256, 3)); s.g = (g / np.linalg.norm(g, axis=1, keepdims=True)).astype(np.float32); s.o = r.uniform(0, 100, 3).astype(np.float32)
    def __call__(s, P):
        P = P + s.o; I = np.floor(P).astype(np.int32); F = P - I; I &= 255; U = F * F * F * (F * (F * 6 - 15) + 10); out = 0
        for dx in (0, 1):
            a = s.p[I[..., 0] + dx]; wx = U[..., 0] if dx else 1 - U[..., 0]
            for dy in (0, 1):
                b = s.p[a + I[..., 1] + dy]; wy = U[..., 1] if dy else 1 - U[..., 1]
                for dz in (0, 1):
                    g = s.g[s.p[b + I[..., 2] + dz]]; wz = U[..., 2] if dz else 1 - U[..., 2]
                    out = out + (g[..., 0] * (F[..., 0] - dx) + g[..., 1] * (F[..., 1] - dy) + g[..., 2] * (F[..., 2] - dz)) * wx * wy * wz
        return out * 1.5
def fbm(P, seed, oct=7, f=1.0, gain=.5, ridged=False):
    s, a, t = 0, 1.0, 0
    for i in range(oct):
        n = N(seed * 31 + i)(P * f); n = (1 - np.abs(n) * 2) if ridged else n
        if ridged: n = np.clip(n, 0, 1) ** 2
        s = s + n * a; t += a; a *= gain; f *= 2.03
    return s / t
def vec(P, seed, oct, f): return np.stack([fbm(P, seed + k * 7, oct, f) for k in range(3)], -1)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hexc(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255
def ramp(x, stops):
    xs = [s[0] for s in stops]; cs = np.stack([hexc(s[1]) for s in stops]); return np.stack([np.interp(x, xs, cs[:, k]) for k in range(3)], -1).astype(np.float32)
def mix(a, b, t): t = t[..., None] if np.ndim(t) == a.ndim - 1 else t; return a + (b - a) * t
def craters(P, seed, n, rmin, rmax):
    """Bowls with raised rims and rays: returns height and ray brightness."""
    r = np.random.default_rng(seed); h = np.zeros(P.shape[:2], np.float32); ray = np.zeros_like(h)
    for i in range(n):
        c = r.normal(size=3); c /= np.linalg.norm(c); R = rmin * (rmax / rmin) ** (r.random() ** 5)
        la = np.arcsin(c[2]); y0, y1 = [int(np.clip((np.pi / 2 - la + s * R * 3.2) / np.pi * H, 0, H)) for s in (-1, 1)]
        if y1 <= y0: continue
        d = np.arccos(np.clip((P[y0:y1] * c).sum(-1), -1, 1)) / R; a = r.uniform(.6, 1)
        bowl = np.where(d < 1, (d * d - 1) * .9, 0) + np.exp(-((d - 1.02) / .16) ** 2) * .55 + np.exp(-np.maximum(d - 1, 0) * 2.2) * (d > 1) * .22
        h[y0:y1] = h[y0:y1] * sm(.75, 1.15, d) + bowl * a * R ** .8
        if R > rmax * .35 and r.random() < .5: ray[y0:y1] += np.exp(-d * .9) * (d > .95) * a
    return h, ray
def save(name, col, h=None, k=1.0, e=None, cl=None):
    Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8)).save(OUT + name + "-c.webp", quality=93)
    if h is not None:
        dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * W / (4 * np.pi) / np.maximum(np.cos(LAT), .12); dy = -(np.roll(h, -1, 0) - np.roll(h, 1, 0)) * H / (2 * np.pi)
        n = np.stack([-dx * k, -dy * k, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); Image.fromarray(((n * .5 + .5) * 255).astype(np.uint8)).save(OUT + name + "-n.webp", quality=95)
    if e is not None: Image.fromarray((np.clip(e, 0, 1) * 255).astype(np.uint8)).save(OUT + name + "-e.webp", quality=93)
    if cl is not None: Image.fromarray((np.clip(cl, 0, 1) * 255).astype(np.uint8)).save(OUT + name + "-k.webp", quality=93)
    print("wrote", name, flush=True)

def gas(name, seed, stops, storms=9, warm=None):
    P = P0.copy(); r = np.random.default_rng(seed)
    # Storms: the bands are wound round them.
    for i in range(storms):
        la = r.uniform(-.85, .85); lo = r.uniform(-np.pi, np.pi); c = np.array([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], np.float32); R = r.uniform(.05, .13) if i else .26
        d = np.linalg.norm((P - c) * [1, 1, 1.7], axis=-1) / R; ang = 3.4 * np.exp(-d * d) * (1 if la > 0 else -1); ca, sa = np.cos(ang)[..., None], np.sin(ang)[..., None]; P = (P * ca + np.cross(np.broadcast_to(c, P.shape), P) * sa + c * (P @ c)[..., None] * (1 - ca)).astype(np.float32)
    S = P * [1.0, 1.0, 2.6]
    w1 = vec(S, seed, 4, 2.2); Q = P + w1 * [.10, .10, .055]; w2 = vec(Q * [1, 1, 3.4], seed + 50, 5, 5.0); Q = Q + w2 * [.05, .05, .022]
    z = Q[..., 2]; band = fbm(np.stack([z * 0 + 3, z * 0 + 7, z * 5.2], -1), seed + 3, 5, 1.0, .62); fine = fbm(Q * [2.2, 2.2, 26], seed + 5, 5, 1.0, .6)
    x = .5 + band * .95 + fine * .22; col = ramp(x, stops); st = fbm(Q * [3, 3, 14], seed + 9, 6, 1.4, .6); col = col * (1 + st[..., None] * .55)
    col = mix(col, col * hexc("#7a6a94"), sm(.75, 1.0, np.abs(P0[..., 2])) * .75); save(name, col, x * .012 + st * .006, 1.0)
def rose():
    w = vec(P0, 11, 4, 1.6); Q = P0 + w * .28; big = fbm(Q, 12, 8, 1.5); rid = fbm(Q, 13, 7, 2.6, ridged=True); fine = fbm(P0, 14, 6, 9.0); cr, ray = craters(P0, 5, 260, .012, .13)
    m = sm(-.10, .24, big + fine * .08); canyon = sm(.52, .74, rid) * (1 - m * .7); h = big * .055 + rid * .014 + fine * .012 + cr * .20 - canyon * .02
    col = ramp(big * 1.2 + .5 + fine * .25, [(0, "#5b1238"), (.25, "#8f1f55"), (.45, "#c23a74"), (.62, "#e4688f"), (.8, "#f3a0a4"), (1, "#ffd9c4")]); col = mix(col, np.broadcast_to(hexc("#3d0c2e"), col.shape), canyon * .75); col = mix(col, np.broadcast_to(hexc("#ffc6c4"), col.shape), np.clip(ray, 0, 1) * .35)
    cap = sm(.90, .95, np.abs(P0[..., 2]) + fine * .09 + big * .10); col = mix(col, np.broadcast_to(hexc("#fff1f4"), col.shape), cap); save("rose", col * (1 + np.clip(cr[..., None], -.15, .06) * 2.2), h, 1.0)
def ice():
    w = vec(P0, 21, 4, 1.4); Q = P0 + w * .35; big = fbm(Q, 22, 8, 1.4); cracks = np.zeros((H, W), np.float32)
    for k, f, a in ((23, 1.5, 1.0), (24, 3.1, .75), (25, 6.3, .5)): n = np.abs(fbm(P0 + w * .16, k, 5, f, .45)); cracks = np.maximum(cracks, (1 - sm(0, .020 * (1.5 / f) ** .3, n)) * a)
    fine = fbm(P0, 26, 6, 10); cr, ray = craters(P0, 8, 90, .010, .07)
    col = ramp(big * 1.3 + .52 + fine * .22, [(0, "#1f5d9a"), (.25, "#4f9dd2"), (.48, "#9fd6f0"), (.66, "#d9f2fb"), (1, "#ffffff")]); col = mix(col, np.broadcast_to(hexc("#1b5aa0"), col.shape), cracks * .82); col = mix(col, np.broadcast_to(hexc("#ffffff"), col.shape), np.clip(ray, 0, 1) * .5)
    cap = sm(.72, .84, np.abs(P0[..., 2]) + big * .22); col = mix(col, np.broadcast_to(hexc("#ffffff"), col.shape), cap * .8); save("ice", col, big * .03 + fine * .010 - cracks * .010 + cr * .14, 1.0)
def terran():
    w = vec(P0, 31, 5, 1.3); Q = P0 + w * .30; c = fbm(Q, 32, 9, 1.35, .54) + .02; rid = fbm(Q, 33, 7, 3.0, ridged=True); fine = fbm(P0, 34, 6, 12); land = sm(.018, .034, c); e = np.clip(c, 0, 1) * 2.4 + rid * .25 * land
    dry = fbm(P0, 35, 5, 2.0) + .28 - np.abs(np.abs(P0[..., 2]) - .32) * .9
    veg = ramp(e + fine * .2, [(0, "#1f7a3a"), (.2, "#2f9a44"), (.42, "#4b9c40"), (.62, "#8a8a52"), (.82, "#b9ac8c"), (1, "#f4f6f8")]); des = ramp(e + fine * .2, [(0, "#c7a15a"), (.4, "#b9813f"), (.8, "#8d5d34"), (1, "#e8dcc4")]); l = mix(veg, des, sm(.12, .30, dry))
    sea = ramp(c + .5, [(0, "#04204f"), (.34, "#07397a"), (.46, "#0d62a8"), (.505, "#1ea4c4"), (.52, "#6fe0dc"), (1, "#6fe0dc")]); col = mix(sea, l, land); cap = sm(.90, .95, np.abs(P0[..., 2]) + fine * .06 + c * .14); col = mix(col, np.broadcast_to(hexc("#f6fbff"), col.shape), cap)
    q = P0 * [1, 1, 1.5]; q = q + vec(q, 36, 4, 1.8) * .55; q = q + vec(q, 37, 4, 5) * .10; k = fbm(q, 38, 9, 2.0, .58); cl = sm(.0, .30, k + .05 * np.cos(P0[..., 2] * 11)); save("terran", col, land * (e * .035 + fine * .008), 1.0, cl=cl)
def lava():
    w = vec(P0, 41, 4, 1.7); Q = P0 + w * .30; big = fbm(Q, 42, 8, 1.7); rid = np.abs(fbm(P0 + w * .22, 43, 6, 2.3, .5)); rid2 = np.abs(fbm(P0 + w * .2, 44, 5, 5.5, .5)); fine = fbm(P0, 45, 6, 11); hot = np.maximum(1 - sm(0, .045, rid), (1 - sm(0, .030, rid2)) * .8 * sm(-.15, .1, big)); pool = sm(.16, .26, -big); g = np.clip(hot + pool, 0, 1)
    col = ramp(big + .5 + fine * .4, [(0, "#1c0d10"), (.4, "#3a1a18"), (.65, "#63302a"), (1, "#a35c42")]); em = ramp(np.clip(g * (.8 + fine * 1.4), 0, 1), [(0, "#000000"), (.3, "#7a1200"), (.6, "#ff5a10"), (.85, "#ffb03a"), (1, "#fff0b0")]); save("lava", col, big * .05 + fine * .014 - g * .02, 1.0, e=em)
def moon():
    big = fbm(P0 + vec(P0, 51, 3, 1.5) * .25, 52, 7, 1.4); fine = fbm(P0, 53, 6, 10); cr, ray = craters(P0, 77, 900, .010, .22); col = ramp(big * 1.2 + .5 + fine * .3, [(0, "#5c5a6c"), (.4, "#8b8898"), (.6, "#b8b3bd"), (1, "#e9e3e4")]); save("moon", mix(col, np.broadcast_to(hexc("#ffffff"), col.shape), np.clip(ray, 0, 1) * .4) * (1 + np.clip(cr[..., None], -.3, .12) * 1.1), big * .03 + fine * .010 + cr * .26, 1.0)
J = {"violet": lambda: gas("violet", 61, [(0, "#2c1266"), (.22, "#5a26b0"), (.38, "#8a4de0"), (.5, "#b98af2"), (.6, "#e9d3ff"), (.72, "#a45ae0"), (.86, "#5c2aa6"), (1, "#f2c6ff")]),
     "amber": lambda: gas("amber", 71, [(0, "#6a2c12"), (.22, "#b05a24"), (.38, "#e09a4c"), (.5, "#f6cf90"), (.6, "#fff0d2"), (.72, "#dc8a4a"), (.86, "#93421e"), (1, "#ffd9a0")]), "rose": rose, "ice": ice, "terran": terran, "lava": lava, "moon": moon}
for n in sys.argv[1:] or J: J[n]()
