"""Iron Wall's landscape in the hand-built style (see hand.py): River Valley's own map, from valley.py and valley-state.json, with every form modelled and every colour flat.
   python3 bastion_land.py ground paint plants hills  ->  ../assets/bastion-hand/*.bin, ground-c.webp, places.json"""
import sys, json, math, numpy as np
import valley as V
from valley import *
from scipy.spatial import cKDTree as KD
SRC = V.OUT; OUT = V.OUT = V.OUT.parent / "bastion-hand"; OUT.mkdir(exist_ok=True)
_f = V.fbm; V.fbm = lambda x, y, s, o=5, k=0, g=.5: _f(x, y, s, min(o, 2), k, .42)      # broad, modelled swells only
lin = lambda c: np.where(c <= .04045, c / 12.92, ((np.maximum(c, 0) + .055) / 1.055) ** 2.4)
H = lambda h: lin(hexc(h))
def roads(x, y):
    """For every road: metres from its centre line, less its half width."""
    return [near(P, x, y) for P in ROADS]
def off(x, y): return np.min([d[0] for d in roads(x, y)], 0) - HWF(y)
def height2(x, y):
    """The game's ground, with a clean step of turf beside each road."""
    z = V.height(x, y); e = bank(x, y); return z + .17 * sm(.10, .55, off(x, y)) * sm(1.0, 2.6, e)
def dump(name, P, N, C, tri=None):
    """Triangle corners: place, normal, colour (three.js axes)."""
    if tri is not None: P, N, C = P[tri].reshape(-1, 3), N[tri].reshape(-1, 3), C[tri].reshape(-1, 3)
    y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); np.concatenate([y(P), y(N), C], 1).astype(np.float32).tofile(OUT / f"{name}.bin"); print(name, len(P) // 3, "tris", flush=True)
def smooth_n(P, tri):
    n = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); N = np.zeros_like(P); [np.add.at(N, tri[:, i], n) for i in range(3)]; return N / np.maximum(1e-9, np.linalg.norm(N, axis=1))[:, None]
def grid(nu, nv, wrap=True):
    t = []
    for j in range(nv - 1):
        for i in range(nu if wrap else nu - 1): a, b = j * nu + i, j * nu + (i + 1) % nu; t += [(a, b, b + nu), (a, b + nu, a + nu)]
    return np.array(t)
def join(L):
    P, N, C, T_, k = [], [], [], [], 0
    for p, n, c, t in L: P.append(p); N.append(n); C.append(c); T_.append(t + k); k += len(p)
    return np.vstack(P), np.vstack(N), np.vstack(C), np.vstack(T_)
def ico(sub):
    t = (1 + 5 ** .5) / 2; v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; v = [np.array(p) / np.linalg.norm(p) for p in v]
    for _ in range(sub):
        m = {}; g = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in m: q = v[a] + v[b]; v.append(q / np.linalg.norm(q)); m[k] = len(v) - 1
            return m[k]
        for a, b, c in f: x, y, z = mid(a, b), mid(b, c), mid(c, a); g += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        f = g
    return np.array(v), np.array(f)
ICO = {k: ico(k) for k in (2, 3, 4)}
def clump(r, c, R, n=13, dark="#2f6b2c", light="#8cc63f", lump=.20, sub=3, squash=.86):
    """A rounded crown, worked into a few big leafy knuckles with clean creases between them."""
    v, t = ICO[sub]; D = r.randn(n * 6, 3); D /= np.linalg.norm(D, axis=1)[:, None]; K = [D[0]]
    for d in D[1:]:
        if len(K) < n and min(np.linalg.norm(d - k) for k in K) > 1.45 / math.sqrt(n / 4): K.append(d)
    d = KD(np.array(K)).query(v)[0]; b = np.sqrt(np.clip(1 - (d / (2.35 / math.sqrt(len(K)))) ** 2, 0, 1)); p = v * (1 - lump + lump * 1.35 * b)[:, None] * R; p[:, 2] *= squash; n_ = smooth_n(p, t)
    k = np.clip(.10 + .52 * b + .42 * v[:, 2], 0, 1)[:, None]; return p + np.array(c), n_, H(dark) * (1 - k) + H(light) * k, t
def lathe(pts, seg, col, wob=None, flip=False):
    P = np.array([[rr * math.cos(a) * (1 if wob is None else wob(a, j)), rr * math.sin(a) * (1 if wob is None else wob(a, j)), z] for j, (rr, z) in enumerate(pts) for a in np.arange(seg) / seg * 2 * math.pi]); t = grid(seg, len(pts)); C = np.array([H(c) for c in (col if isinstance(col, list) else [col] * len(pts)) for _ in range(seg)]); return P, smooth_n(P, t), C, t
def pine(r, h=8.6, n=5, dark="#2c7a4b", light="#7cc75c"):
    """A fir in five carved skirts: each droops to a scalloped hem, dark beneath, so its shape reads at any distance."""
    L = [lathe([(.26, -.4), (.20, h * .3), (.12, h * .6)], 9, "#6d452c")]
    for i in range(n):
        t = i / (n - 1); R = 2.15 * (1 - t) ** .9 + .55; z0 = h * (.13 + .62 * t); dz = h * (.32 - .07 * t); m = 9 - i; ph = r.rand() * 6; S = m * 6; a = np.arange(S) / S * 2 * math.pi; w = np.abs(np.cos((a + ph) * m / 2)) ** .7; j = 1 + .05 * np.sin(a * 2 + ph)
        ring = lambda f, z, dr, rag: np.stack([np.cos(a) * R * f * j * (1 - rag + rag * w), np.sin(a) * R * f * j * (1 - rag + rag * w), z - dr * w], 1)
        P = np.vstack([ring(.04, z0 + dz, 0, 0), ring(.30, z0 + dz * .66, 0, .05), ring(.62, z0 + dz * .30, .05, .12), ring(.90, z0 + dz * .06, .14, .22), ring(1.0, z0 - dz * .06, .26, .26)]); T_ = grid(S, 5)[:, ::-1]; N = smooth_n(P, T_); k = np.repeat([.42, .30, .42, .78, 1.0], S)[:, None] * (.62 + .38 * np.tile(w, 5)[:, None]); L.append((P, N, H(dark) * (1 - k) + H(light) * k, T_))
        U = np.vstack([ring(1.0, z0 - dz * .06, .26, .26), ring(.25, z0 + dz * .16, 0, .05)]); T_ = grid(S, 2); L.append((U, smooth_n(U, T_), np.tile(H("#1c5a44"), (2 * S, 1)), T_))
    return join(L)
def oak(r, dark="#3c7d2e", light="#a4d148"):
    L = [lathe([(.46, -.4), (.30, .5), (.24, 2.0), (.30, 3.1), (.10, 4.2)], 12, "#7a4f31")]; B = [((0, 0, 4.9), 1.75)]; q = r.rand() * 6
    for i in range(5): a = q + i / 5 * 6.283; B.append(((math.cos(a) * 1.45, math.sin(a) * 1.45, 3.9 + .55 * r.rand()), 1.15 + .3 * r.rand()))
    return join(L + [clump(r, c, R, 17, dark, light, .27) for c, R in B])
def bush(r): return join([clump(r, (math.cos(a) * .42, math.sin(a) * .42, .28 + .16 * r.rand()), .52 + .2 * r.rand(), 15, "#2f7a35", "#86c940", .30, 3) for a in r.rand() * 6 + np.arange(3) * 2.1])
def tuft(r, n=9, h=.85, c=("#3f8a2e", "#93cc48")):
    L = []
    for i in range(n):
        a = r.rand() * 6.283; b = a + r.randn() * .5; hh = h * (.65 + .5 * r.rand()); ln = .20 + .28 * r.rand(); w = .080 + .03 * r.rand(); sx = np.array([-math.sin(b), math.cos(b), 0]); fw = np.array([math.cos(b), math.sin(b), 0]); o = np.array([math.cos(a), math.sin(a), 0]) * .13 * r.rand(); P = []; C = []
        for t in np.linspace(0, 1, 5):
            c0 = o + fw * ln * hh * t ** 1.8 * 1.7 + np.array([0, 0, hh * t * (1 - .12 * t)]); ww = w * (1 - t) ** .55
            for u, k in ((-1, 0), (0, .45), (1, 0)): P.append(c0 + sx * u * ww + fw * -k * ww); C.append(H(c[0]) * (1 - t) + H(c[1]) * t)
        t = np.array([q for j in range(4) for i_ in range(2) for q in ((j * 3 + i_, j * 3 + i_ + 1, j * 3 + i_ + 4), (j * 3 + i_, j * 3 + i_ + 4, j * 3 + i_ + 3))]); P = np.array(P); N = smooth_n(P, t) * .35 + np.array([0, 0, .8]); L.append((P, N / np.linalg.norm(N, axis=1)[:, None], np.array(C), t))
    return join(L)
def puff(r): p, n, _, t = clump(r, (0, 0, 0), 1, 11, lump=.26, sub=3, squash=.92); return p, n, np.ones_like(p), t
def flame(r):
    q = r.rand() * 6; pr = [(.02, -.35), (.55, -.22), (.80, .10), (.72, .50), (.48, .95), (.24, 1.45), (.02, 1.95)]; return lathe(pr, 20, "#ffffff", lambda a, j: 1 + .16 * math.sin(a * 3 + q + j * .8))
def ground():
    u, v = np.meshgrid(np.linspace(0, 1, NX), np.linspace(0, 1, NY)); x, y = gx(u), gy(v); z = height2(x, y); np.savez_compressed(OUT / "ground.npz", x=x, y=y, z=z)
    np.stack([x, z, -y, u, v], -1).astype(np.float32).tofile(OUT / "ground.bin"); print("ground", flush=True)
def paint2(W=3072, HH=3584):
    """Flat colour with drawn edges: turf in two or three greens, sand banks, cut rock in bands, and the roads the lightest thing on the land."""
    u, v = np.meshgrid((np.arange(W, dtype=np.float32) + .5) / W, (np.arange(HH, dtype=np.float32) + .5) / HH); x, y = gx(u).astype(np.float32), gy(v).astype(np.float32); uc, vc = np.meshgrid((np.arange(900) + .5) / 900, (np.arange(900) + .5) / 900); zc = height2(gx(uc), gy(vc)); hx = np.gradient(zc, axis=1) / np.gradient(gx(uc), axis=1); hy = np.gradient(zc, axis=0) / np.gradient(gy(vc), axis=0); slope = spread(gaussian_filter(np.hypot(hx, hy), 1.2), W, HH); z = spread(zc, W, HH)
    F = lambda a: np.broadcast_to(hexc(a), x.shape + (3,)); w = .05 + .004 * np.maximum(0, y); edge = lambda q, s=1.0: sm(-w * s, w * s, q)
    e = bank(x, y); ds = [near_c(P, W, HH) for P in ROADS]; hh = HWF(y).astype(np.float32); D = np.min([d[0] for d in ds], 0) - hh; sc = 1 + sm(45, 90, y) * 1.2
    a = V.fbm(x / sc, y / sc, 9, 2, 0); b = V.fbm(x / sc, y / sc, 6.5, 2, 3); col = mix(F("#69ad38"), F("#8ac544"), sm(.42, .50, a)); col = mix(col, F("#4e9334"), sm(.62, .70, b)); col = mix(col, F("#458a33"), 1 - edge(D - .85))
    band = np.floor((z + .35 * V.fbm(x, y, 5, 2, 1)) / .85) % 3; rock = np.where((band == 0)[..., None], F("#a68c78"), np.where((band == 1)[..., None], F("#c0a68c"), F("#8d7568"))); col = mix(col, rock, sm(.80, .88, slope) * (y < 60) * (y > 30))
    col = mix(col, F("#d9bd7e"), 1 - edge(e - 1.25 - .25 * a)); col = mix(col, F("#b99863"), 1 - edge(e - .42)); col = mix(col, F("#f3ead0"), (1 - edge(e - .20)) * edge(e - .02)); col = mix(col, F("#2a6f86"), 1 - edge(e - .0))
    br = onbridge(x, y, .1) & (e < .5); on = np.zeros_like(x); ru = np.zeros_like(x); md = np.zeros_like(x); lip = np.zeros_like(x)
    for i in ORDER:
        d, side, _, s = ds[i]; o = 1 - edge(d - hh); o = np.where(br, 0, o) if i == 0 else o; q = np.abs(side) - hh * .54; r = 1 - edge(np.abs(q) - .15 * hh); m = 1 - edge(np.abs(side) - .10 * hh); on = np.maximum(on, o); ru = ru * (1 - o) + r * o; md = md * (1 - o) + m * o; lip = lip * (1 - o) + o * edge(d - hh * .90)
    road = mix(F("#f0cd94"), F("#e6c188"), ru); road = mix(road, F("#5fa336"), md); wet = 1 - edge(e - .35); road = mix(road, F("#a9824f"), wet); road = mix(road, F("#2a6f86"), 1 - edge(e + .05)); col = mix(col, road, on)
    for cx, cy, R in ((5.0, 12.6, .95), (-9.6, 13.5, 1.0), (-1.9, 18.2, 1.0), (3.6, 33.5, 1.2), (-5.7, 18.9, 1.1)):
        an = np.arctan2(y - cy, x - cx); q = np.hypot(x - cx, y - cy) / R * (1 + .07 * np.sin(an * 4 + cx)); col = mix(col, F("#d6b385"), (1 - sm(1.18, 1.24, q)) * on); col = mix(col, F("#75635f"), 1 - sm(.92, .97, q)); col = mix(col, F("#4a4148"), 1 - sm(.60, .66, q))
    Image.fromarray((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / "ground-c.webp", "WEBP", quality=94, method=3); print("painted", flush=True)
def plants():
    r = np.random.RandomState(11); Z = np.load(SRC / "valley.npz"); G = np.load(OUT / "ground.npz"); hz = lambda p: height2(p[:, 0], p[:, 1])
    for i in range(3):
        for n, f in (("pine", pine), ("oak", oak), ("bush", bush), ("tuft", tuft), ("reed", lambda q: tuft(q, 9, 1.25, ("#5a8a3a", "#d9d27a"))), ("puff", puff), ("flame", flame)): p, n_, c, t = f(r); dump(f"{n}{i}", p, n_, c, t)
    O = {}
    def keep(n, p): p = p.copy(); p[:, 2] = hz(p); O[n] = np.round(p, 3).tolist(); print(n, len(p), flush=True)
    keep("pine", Z["pine"]); keep("oak", Z["oak"]); keep("bush", Z["bush"][::2]); keep("rock", Z["rock"][::3]); keep("reed", Z["reed"][::9])
    g = Z["grass"]; d = off(g[:, 0], g[:, 1]); q = V.fbm(g[:, 0], g[:, 1], 5, 2, 2); keep("tuft", g[(d > .55) & ((q > 1.15) | (d < .95) & (q > .5))][::4][:420])
    # Edging stones along both sides of every road: laid only where that edge is really the edge.
    K = []
    for i, P in enumerate(ROADS):
        T_ = np.gradient(P[:, :2], axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1))]; t = 0.0
        while t < s[-1]:
            px, py, tx, ty = [np.interp(t, s, a) for a in (P[:, 0], P[:, 1], T_[:, 0], T_[:, 1])]; L = float(np.clip(.62 + .016 * max(0, py), .6, 1.5)) * r.uniform(.86, 1.16); t += L * 1.04
            if not -4 < py < 66: continue
            hw = float(HWF(np.array([py]))[0]) + .13 * (1 + .012 * max(0, py))
            for sd in (-1, 1): K.append((px + ty * sd * hw, py - tx * sd * hw, math.atan2(ty, tx), L, i))
    K = np.array(K); d = np.stack([q[0] for q in roads(K[:, 0], K[:, 1])]) - HWF(K[:, 1]); d[K[:, 4].astype(int), np.arange(len(K))] = 9; e = bank(K[:, 0], K[:, 1]); ok = (d.min(0) > .22) & (e > .55); K = K[ok]; O["kerb"] = np.round(np.c_[K[:, 0], K[:, 1], V.height(K[:, 0], K[:, 1]), K[:, 2], K[:, 3]], 3).tolist(); print("kerb", len(K)); json.dump(O, open(OUT / "places.json", "w"))
def hills():
    """The far range: big planes cut to clean ridges, snow with a drawn edge."""
    r = np.random.RandomState(6); y0, y1, x1, st = 380, 640, 420, 2.0; nx, ny = int(2 * x1 / st), int((y1 - y0) / st); x, y = np.meshgrid(np.linspace(-x1, x1, nx), np.linspace(y0, y1, ny)); z = np.full(x.shape, -20.0)
    def peak(cx, cy, h, sl, n=7):
        q = np.full(x.shape, -1e9); a0 = r.rand() * 6
        for i in range(n): a = a0 + (i + r.rand() * .5) / n * 6.283; q = np.maximum(q, (np.cos(a) * (x - cx) + np.sin(a) * (y - cy)) * sl * r.uniform(.72, 1.30))
        return h - q
    for cx, cy, h, sl in ((0, 520, 150, 1.55), (-34, 500, 104, 1.5), (40, 500, 112, 1.5), (74, 520, 92, 1.3), (-86, 530, 84, 1.2), (118, 540, 66, 1.1), (-140, 540, 70, 1.1), (185, 520, 98, 1.25), (222, 530, 112, 1.4), (262, 525, 90, 1.2), (-200, 530, 84, 1.1), (-260, 540, 96, 1.2), (320, 540, 80, 1.1), (-330, 540, 80, 1.1), (18, 470, 66, 1.2), (-52, 468, 58, 1.1), (92, 470, 50, 1.0), (-120, 470, 46, .9), (205, 470, 58, 1.0), (150, 468, 44, .9), (-190, 470, 50, .9)): z = np.maximum(z, peak(cx, cy, h, sl))
    raw = z; z = gaussian_filter(z, .8); P = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange(nx * ny).reshape(ny, nx); T_ = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], -1).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 3)]); N = smooth_n(P, T_); snow = sm(-1.2, 1.2, (z + 9 * V.fbm(x, y, 16, 2, 2) + 26 * (N[:, 2].reshape(x.shape) - .55) - 74)).reshape(-1)[:, None]; C = H("#8a7f9c") * (1 - snow) + H("#fff4ea") * snow; dump("mountains", P, N, C, T_)
if __name__ == "__main__":
    for k in sys.argv[1:]: {"ground": ground, "paint": paint2, "plants": plants, "hills": hills}[k]()
