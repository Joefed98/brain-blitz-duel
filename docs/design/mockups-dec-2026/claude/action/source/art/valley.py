"""Iron Wall's River Valley, on the map the built game uses (src/lib/arcade/bastionValley.ts, bastionRev 8): its four roads, river, bridge and climb,
   read from valley-state.json, which a run of that game wrote. python3 valley.py writes ../assets/bastion/ground-*.webp and valley.npz.
   The game's units: x from the gun, z out from the wall, h up; here metres at U a unit, x right, y away from the wall, z up. The eye stands 400 units behind the wall and 470 up, which is the game's own projection. """
import numpy as np, json
from pathlib import Path
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
OUT = Path(__file__).resolve().parent.parent / "assets" / "bastion"; OUT.mkdir(parents=True, exist_ok=True)
rs = np.random.RandomState(7); LAT = [gaussian_filter(rs.rand(512, 512), 0.75, mode="wrap") for _ in range(6)]; LAT = [(l - l.mean()) / l.std() for l in LAT]
def n2(x, y, k=0): return map_coordinates(LAT[k % 6], [np.mod(y + 31.7 * k, 512), np.mod(x + 17.3 * k, 512)], order=1, mode="grid-wrap")
def fbm(x, y, s, o=5, k=0, g=0.5):
    v = 0; a = 1; t = 0; f = 1 / s
    for i in range(o): v = v + a * n2(x * f + i * 13.1, y * f + i * 7.7, k + i); t += a * a; a *= g; f *= 2.03
    return v / np.sqrt(t)
sm = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))

HERE = Path(__file__).resolve().parent; ST = json.load(open(HERE / "valley-state.json")); U = .05; EYE = (0.0, -400 * U, 470 * U)
def smooth_line(P, r=30.0, step=4.0, ext0=(), ext1=()):
    """The game's own line, node to node, its corners eased as a tank turns (26 units either side)."""
    P = np.array([*ext0, *P, *ext1], float); o = []
    for a, b in zip(P[:-1], P[1:]): n = max(2, int(np.hypot(*(b - a)[:2]) / step)); o.append(a + (b - a) * np.linspace(0, 1, n, endpoint=False)[:, None])
    o = np.vstack(o + [P[-1:]]); q = gaussian_filter(o, (r / step / 2.2, 0), mode="nearest"); return np.c_[q[:, 0] * U, q[:, 1] * U, q[:, 2] * U]
R = ST["roads"]; TAIL = lambda p: [[p[-1][0], -90, 0]]
R3 = [list(p) for p in R[3]]; R3[1][2] = 10; R3[2][2] = 30; R3.insert(3, [214, 363, 44]); R3.insert(4, [120, 317, 18]); R3.insert(5, [70, 293, 0])   # the crossing road climbs to meet the hillside road where the two cross
ROADS = [smooth_line(R[0], ext0=[[-350, 1330, 0], [-318, 1130, 0], [-290, 1020, 0]], ext1=TAIL(R[0])), smooth_line(R[1], ext0=[[-350, 1330, 0], [-318, 1130, 0], [-290, 1020, 0]], ext1=TAIL(R[1])), smooth_line(R[2], ext0=[[-900, 1130, 0]], ext1=TAIL(R[2])), smooth_line(R3, ext0=[[960, 1390, 0]], ext1=TAIL(R[3]))]
BR = np.array(R[0], float)[ST["bridge"][0]:ST["bridge"][1] + 1] * U; BR0, BR1 = BR[1], BR[0]        # near end, far end
RV = np.array(ST["river"], float) * U; RX = np.r_[-90, RV[:, 0], 90]; near_b = lambda x: np.interp(x, RX, np.r_[RV[0, 1], RV[:, 1], RV[-1, 1]]); far_b = lambda x: np.interp(x, RX, np.r_[RV[0, 2], RV[:, 2], RV[-1, 2]])
def bank(x, y):
    """Metres outside the river (below nought: in it)."""
    x = x + .25 * np.sin(y * 1.1); return np.maximum(near_b(x) - y, y - far_b(x))
def size(y): s = 400 / (400 + np.maximum(0, y / U)); return (116 + 140 * s) / 256 / s      # a tank's size there against true perspective, as the game draws it
def HWF(y): return np.clip(47 * U * size(y), 2.3, 4.9) * (.60 + .40 * sm(4, 17, y))
def near(P, x, y):
    t = cKDTree(P[:, :2]); d, i = t.query(np.stack([x.ravel(), y.ravel()], 1), workers=-1); d = d.reshape(x.shape); i = i.reshape(x.shape)
    T = np.gradient(P[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; q = P[i]; tt = T[i]; side = (x - q[..., 0]) * tt[..., 1] - (y - q[..., 1]) * tt[..., 0]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1))]); return d, side, q[..., 2], s[i]
def spread(a, W, H):
    j = (np.arange(H, dtype=np.float32) + .5) / H * a.shape[0] - .5; i = (np.arange(W, dtype=np.float32) + .5) / W * a.shape[1] - .5; J, I = np.meshgrid(j, i, indexing="ij"); return map_coordinates(a.astype(np.float32), [J, I], order=1, mode="nearest").astype(np.float32)
CO = {}
def near_c(P, W, H, n=1024):
    k = (id(P), W, H)
    if k not in CO: u, v = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); CO[k] = [spread(a, W, H) for a in near(P, gx(u), gy(v))]
    return CO[k]
def onbridge(x, y, pad=0.0):
    d = BR1 - BR0; L = np.hypot(*d[:2]); t = ((x - BR0[0]) * d[0] + (y - BR0[1]) * d[1]) / L; w = np.abs((x - BR0[0]) * d[1] - (y - BR0[1]) * d[0]) / L; return (t > -pad) & (t < L + pad) & (w < 4.8)
ORDER = (3, 2, 0, 1)
def height(x, y):
    e = bank(x, y); edge = np.abs(x) / (.4875 * (y + 20) + 1)
    z = .16 * fbm(x, y, 7, 4, 1) + .55 * fbm(x, y, 19, 3, 2) * sm(2, 9, e) + 2.6 * sm(.80, 1.35, edge) * (1 + .4 * fbm(x, y, 12, 3, 3)) * sm(3, 16, y)
    back = 16 * sm(50, 118, y + .10 * np.abs(x + 6)) * (1 + .20 * fbm(x, y, 26, 5, 2)) + 9 * sm(80, 150, y) * (1 + .5 * fbm(x, y, 30, 4, 5)); knoll = 4.2 * np.exp(-(((x + 20) / 6.0) ** 2 + ((y - 50.5) / 3.6) ** 2)) + 3.2 * np.exp(-(((x + 5) / 5.5) ** 2 + ((y - 53) / 3.6) ** 2))
    z = z + back + knoll
    d1, _, z1, _ = near(ROADS[1], x, y); hill = z1 * (1 - sm(3.0, 10.5, d1 + .7 * fbm(x, y, 4, 4, 4))); z = np.maximum(z, 0) * (1 - np.clip(z1 / 2, 0, 1) * (1 - sm(4, 11, d1))) + hill
    z = z * sm(.1, 3.2, e) - .02; bed = -1.7 * (1 - sm(-.75, .30, e + .22 * fbm(x, y, 2.2, 4, 1))); wet = e < .8; z = z + bed
    br = onbridge(x, y, .1) & (e < .5)
    for i in ORDER:
        d, side, zr, _ = near(ROADS[i], x, y); h = HWF(y); k = 1 - sm(h + .35, h + (1.6 if i != 1 else 3.6) + 2.2 * sm(45, 70, y), d)
        if i in (2, 3): zr = zr - (.52 + zr) * (1 - sm(-.9, 1.2, e))      # a ford
        if i == 0: k = np.where(br, 0, k)
        z = z * (1 - k) + (zr + .05 * (1 - np.clip(d / h, 0, 1) ** 2) - .16 * np.exp(-((d - h - .55) / .35) ** 2)) * k
    return z
NX, NY = 420, 620
def gx(u): t = u * 2 - 1; return 34 * t + 62 * np.sign(t) * np.abs(t) ** 4.0
def gy(v): return -5 + 48 * v + 12 * v ** 2 + 110 * v ** 5
def ground():
    u, v = np.meshgrid(np.linspace(0, 1, NX), np.linspace(0, 1, NY)); x, y = gx(u), gy(v); return u, v, x, y, height(x, y)
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def ramp(v, st):
    v = np.clip(v, 0, 1); p = [s[0] for s in st]; c = np.array([hexc(s[1]) for s in st]); return np.stack([np.interp(v, p, c[:, i]) for i in range(3)], -1).astype(np.float32)
mix = lambda a, b, t: a + (b - a) * t[..., None]

def paint(W=3072, H=3584):
    u, v = np.meshgrid((np.arange(W, dtype=np.float32) + .5) / W, (np.arange(H, dtype=np.float32) + .5) / H); x, y = gx(u).astype(np.float32), gy(v).astype(np.float32); uc, vc = np.meshgrid((np.arange(768) + .5) / 768, (np.arange(768) + .5) / 768); z = spread(height(gx(uc), gy(vc)), W, H)
    hx = np.gradient(z, axis=1) / np.gradient(x, axis=1); hy = np.gradient(z, axis=0) / np.gradient(y, axis=0); slope = np.hypot(hx, hy)
    n1 = fbm(x, y, 7, 6, 0); nf = fbm(x, y, 0.6, 5, 3, .62); nm = fbm(x, y, 2.1, 5, 2, .6); big = fbm(x, y, 21, 4, 4)
    col = ramp(.5 + .20 * n1 + .10 * nm + .06 * nf, [(0, "#3d4a22"), (.35, "#58682f"), (.55, "#71803b"), (.75, "#8b8c48"), (1, "#a5985c")])
    dirt = ramp(.5 + .16 * nm + .14 * nf, [(0, "#4c3a28"), (.45, "#7a6044"), (.75, "#987a54"), (1, "#b2946a")]); bare = sm(.75, 1.5, fbm(x, y, 4.5, 6, 5) + .3 * big + .25 * nf); col = mix(col, dirt, bare * .8); hd = .030 * nf + .04 * nm
    rock = ramp(.5 + .22 * nf + .10 * nm, [(0, "#3f3d3b"), (.5, "#746e64"), (1, "#a89e8c")]); col = mix(col, rock, sm(.55, .95, slope + .10 * nf))
    e = bank(x, y); bk = 1 - sm(.3, 1.9, e + .45 * nm); mud = ramp(.5 + .2 * nf, [(0, "#4a3d2c"), (.6, "#8a7656"), (1, "#b09a74")]); col = mix(col, mud, bk * .92); peb = sm(.8, 1.4, fbm(x, y, .30, 3, 1)); col = mix(col, rock * 1.2, peb * bk * .7); hd += peb * bk * .05
    col = mix(col, ramp(.5 + .3 * n1, [(0, "#475a32"), (.5, "#667444"), (1, "#8a8a58")]), sm(52, 84, y) * .6); rough = np.full(x.shape, .92, np.float32); br = onbridge(x, y, .1) & (e < .5); hh = HWF(y).astype(np.float32)
    ver = np.zeros_like(x); on = np.zeros_like(x); rut = np.zeros_like(x); cle = np.zeros_like(x); mid = np.zeros_like(x)
    for i in ORDER:
        d, side, _, s = near_c(ROADS[i], W, H); q = d + .20 * nm + .07 * nf; o = 1 - sm(hh - .16, hh + .10, q); w = 1 - sm(hh, hh + .75, q + .35 * nm)
        if i == 0: o = np.where(br, 0, o); w = np.where(br, 0, w)
        lane = hh * .54; r = np.exp(-((np.abs(side) - lane) / .52) ** 2); c = (np.sin(s * 2 * np.pi / .19) > .1) * np.exp(-((np.abs(side) - lane) / .33) ** 4) * sm(-.5, .6, fbm(x, y, 3.3, 3, 2)); mid = np.where(o > .5, np.exp(-(side / .55) ** 2), mid)
        w = w * (.55 + .45 * sm(6, 16, y)); ver = np.maximum(ver, w); rut = rut * (1 - o) + r * o; cle = cle * (1 - o) + c * o; on = np.maximum(on, o)
    # Pale packed earth, today's road colour: a dark verge, two worn ruts with cleat marks, grass down the middle.
    col = mix(col, ramp(.5 + .2 * nm + .2 * nf, [(0, "#5e3d22"), (.5, "#8a5c33"), (1, "#a97a48")]), ver * .92); grit = fbm(x, y, .13, 3, 5, .7)
    a = ramp(.52 + .15 * nm + .10 * grit + .10 * n1, [(0, "#635a58"), (.5, "#8d8381"), (1, "#b0a6a2")]); a = a * (1 - .20 * rut[..., None]) * (1 - .20 * cle[..., None]); a = mix(a, col * 1.05, np.clip(mid * sm(-.1, 1.1, nm + .4 * nf), 0, .55)); st = sm(1.3, 1.9, fbm(x, y, .22, 3, 4)); a = mix(a, rock * 1.25, st * .6)
    wetk = (1 - sm(-.2, .9, e))[..., None]; a = a * (1 - .35 * wetk); col = mix(col, a, on); hd = hd * (1 - .6 * on) - .018 * cle * on - .03 * rut * on + .008 * grit * on; rough = rough * (1 - on) + .95 * on
    for cx, cy, Rr in ((-.2, 7.6, .8), (10.4, 9.0, 1.0), (-9.6, 13.5, 1.0), (-1.9, 18.2, 1.0), (13.4, 13, 1.1), (3.6, 33.5, 1.2), (-5.7, 18.9, 1.25), (5.0, 9.6, .7)):
        q = np.hypot(x - cx, y - cy) / Rr + .12 * nm; col = mix(col, np.broadcast_to(hexc("#1f1812"), col.shape), (1 - sm(.45, 1.35, q)) * .84); col = mix(col, dirt * 1.1, np.exp(-((q - 1.2) / .28) ** 2) * .75); hd += -.30 * Rr * (1 - sm(0, 1, q)) + .10 * Rr * np.exp(-((q - 1.05) / .22) ** 2)
    px = np.gradient(x, axis=1); py = np.gradient(y, axis=0); nx, ny = -np.gradient(hd, axis=1) / px, -np.gradient(hd, axis=0) / py; k = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1); N = np.stack([nx * k, ny * k, k], -1) * .5 + .5
    ao = np.clip(1 + (hd - gaussian_filter(hd, 6)) * 6, .6, 1.15)[..., None]; col = np.clip(col * ao, 0, 1)
    Image.fromarray((np.clip(col, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / "ground-c.webp", "WEBP", quality=90, method=3); Image.fromarray((np.clip(N, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).resize((2048, 2048), Image.LANCZOS).save(OUT / "ground-n.webp", "WEBP", quality=88, method=3)
def scr(x, y, z): s = 400 / ((y - EYE[1]) / U); return 195 + x / U * s, 130 + (EYE[2] - z) / U * s, s / U
def lanes():
    """Every stretch of road on the screen with a tank standing on it: what no tree may cover."""
    o = []
    for i, P in enumerate(ROADS):
        q = P[(P[:, 1] > 2) & (P[:, 1] < 47.5)][::6]; k = size(q[:, 1]); X, Y, s = scr(q[:, 0], q[:, 1], q[:, 2]); o.append(np.stack([X - 2.3 * k * s, X + 2.3 * k * s, Y - 3.4 * k * s, Y + 3], 1))
    return np.vstack(o)
def clear(p, w, h, L=None):
    L = lanes() if L is None else L; X, Y, s = scr(p[:, 0], p[:, 1], p[:, 2]); a = np.stack([X - w * s, X + w * s, Y - h * s, Y], 1); hit = (a[:, None, 0] < L[None, :, 1]) & (a[:, None, 1] > L[None, :, 0]) & (a[:, None, 2] < L[None, :, 3]) & (a[:, None, 3] > L[None, :, 3] + 1); return ~hit.any(1)
def scatter():
    r = np.random.RandomState(3); o = {}
    def pts(n, y0, y1, f, wide=.62, tall=None, grow=1):
        m = n * 4; y = y0 + (y1 - y0) * r.rand(m) ** 1.1; x = (r.rand(m) * 2 - 1) * ((y + 20) * wide + 2); d = np.min([near(P, x, y)[0] for P in ROADS], 0) - HWF(y); k = f(x, y, d, bank(x, y)); x, y = x[k], y[k]; p = np.stack([x, y, height(x, y), r.rand(len(x)) * 6.283, r.rand(len(x))], 1)
        if tall: p = p[clear(p, *tall)]
        return p[:n]
    o["grass"] = pts(18500, -4, 52, lambda x, y, d, e: (d > .12) & (e > np.where(y > far_b(x), .5, 1.3)) & (fbm(x, y, 4.5, 4, 5) < .8 + .4 * (d < 3)))
    o["reed"] = pts(1300, 20, 32, lambda x, y, d, e: (d > .8) & (e > -.35) & (e < .6) & (y > far_b(x) - .5) & (fbm(x, y, 2.5, 3, 2) > -.3))
    o["bush"] = pts(260, 3, 70, lambda x, y, d, e: (d > .9) & ((e > 2.2) | (y > far_b(x) + .7)) & (fbm(x, y, 7, 3, 1) > .15), tall=(.8, 1.1))
    o["rock"] = pts(230, 2, 60, lambda x, y, d, e: (d > .5) & (e > -.5) & ((e < 1.1) | (fbm(x, y, 5, 3, 3) > .7)))
    o["pine"] = np.vstack([pts(150, 9, 50, lambda x, y, d, e: (d > 1.6) & (e > 1.0) & (fbm(x, y, 8, 3, 0) + 1.2 * sm(.66, .95, np.abs(x) / (.4875 * (y + 20))) > .55), tall=(1.4, 7.5)), pts(420, 49.5, 150, lambda x, y, d, e: (d > 1.8) & (fbm(x, y, 15, 3, 0) + .5 * (y < 58) > .10), wide=.66, tall=(1.2, 7.5))])
    o["oak"] = np.vstack([pts(26, 8, 49, lambda x, y, d, e: (d > 2.0) & (e > 1.4) & (fbm(x, y, 6, 3, 4) > -.1), tall=(1.9, 5.2)), pts(90, 49, 120, lambda x, y, d, e: (d > 2.2) & (fbm(x, y, 12, 3, 4) > .2), tall=(1.9, 5.2))])
    for k in ("pine", "oak"): p = o[k]; rx = np.interp(p[:, 1], ROADS[1][::-1, 1], ROADS[1][::-1, 0]); o[k] = p[~((p[:, 0] > rx) & (p[:, 0] < rx + 11) & (p[:, 1] < 23))]      # no long shadow over the near lanes
    print({k: len(v) for k, v in o.items()}, "in sight before the entries:", (o["pine"][:, 1] < 49).sum()); return o
if __name__ == "__main__":
    import sys, time; t = time.time(); u, v, x, y, z = ground(); np.savez_compressed(OUT / "valley.npz", u=u, v=v, x=x, y=y, z=z, **scatter()); print("ground", time.time() - t, flush=True)
    if "quick" not in sys.argv: paint(); print("painted", time.time() - t)
