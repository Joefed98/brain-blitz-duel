"""Iron Wall's River Valley: the ground, its two roads, the river and what grows on it, as numbers both looks share.
   python3 valley.py   writes ../assets/bastion/ground-*.webp and valley.npz (heights, scatter). x right, y away from the wall, z up, metres."""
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
def spline(P, n=60):
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]; a, b, c, d = Q[i - 1], Q[i], Q[i + 1], Q[i + 2]; o.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack(o + [P[-1:]])
# Main road: the wall's gate, a bend that turns tanks side-on, the stone bridge, then up the hill in two turns.
ROAD = spline([(0.6, 4, 0), (-1.4, 10, 0), (-2.9, 16, 0), (-2.6, 20.5, 0), (0.6, 24.6, 0), (5.2, 26.9, 0), (7.0, 30.4, 0.5), (5.2, 34.2, 1.3), (2.6, 37.4, 1.7), (-2.8, 44.2, 1.7), (-5.8, 48.4, 1.5), (-9.6, 55, 1.2), (-9.0, 63, 2.6), (-1.5, 70, 4.6), (6, 77, 6.6), (8, 86, 8.8), (0, 98, 11.5), (-12, 112, 14.5)])
BR0, BR1 = np.array([4.0, 35.75, 1.62]), np.array([-3.9, 45.6, 1.64])      # the bridge's ends
# The hillside road: leaves the junction beyond the bridge, runs right along the far bank and climbs.
ROAD2 = spline([(-5.0, 47.4, 1.5), (-1.0, 50.6, 1.3), (5, 52.6, 1.5), (12, 53.6, 2.6), (19, 57, 4.2), (24, 64, 6.4), (22, 74, 8.8), (30, 88, 11.5)])
RIVER = spline([(-60, 18, 0), (-34, 22.5, 0), (-17, 28.0, 0), (-7.5, 35.4, 0), (0.1, 40.6, 0), (8, 43.2, 0), (18, 43.0, 0), (32, 39, 0), (60, 36, 0)])
def near(P, x, y):
    t = cKDTree(P[:, :2]); d, i = t.query(np.stack([x.ravel(), y.ravel()], 1), workers=-1); d = d.reshape(x.shape); i = i.reshape(x.shape)
    T = np.gradient(P[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; q = P[i]; tt = T[i]; side = (x - q[..., 0]) * tt[..., 1] - (y - q[..., 1]) * tt[..., 0]
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, :2], axis=0), axis=1))]); return d, side, q[..., 2], s[i]
HW = 2.75
def spread(a, W, H):
    j = (np.arange(H, dtype=np.float32) + .5) / H * a.shape[0] - .5; i = (np.arange(W, dtype=np.float32) + .5) / W * a.shape[1] - .5; J, I = np.meshgrid(j, i, indexing="ij"); return map_coordinates(a.astype(np.float32), [J, I], order=1, mode="nearest").astype(np.float32)
CO = {}
def near_c(P, W, H, n=1024):
    k = (id(P), W, H)
    if k not in CO: u, v = np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n); CO[k] = [spread(a, W, H) for a in near(P, gx(u), gy(v))]
    return CO[k]
def onbridge(x, y, pad=0.0):
    d = BR1 - BR0; L = np.hypot(*d[:2]); t = ((x - BR0[0]) * d[0] + (y - BR0[1]) * d[1]) / L; w = np.abs((x - BR0[0]) * d[1] - (y - BR0[1]) * d[0]) / L; return (t > -pad) & (t < L + pad) & (w < 4.6)
def height(x, y, detail=False):
    base = 0.22 * fbm(x, y, 9, 4, 1) + 0.5 * sm(4, 14, np.abs(x)) * fbm(x, y, 16, 4, 2)
    hills = 3.4 * sm(9, 34, -x - 0.10 * y) * (1 + 0.4 * fbm(x, y, 18, 3, 3)) + 3.0 * sm(10, 34, x) * sm(8, 30, y) * (1 + 0.4 * fbm(x, y, 15, 3, 4))
    far = 17 * sm(50, 135, y + 0.22 * np.abs(x)) * (1 + 0.16 * fbm(x, y, 28, 5, 2)) + 5 * sm(56, 90, y) * fbm(x, y, 22, 4, 5) * 0.55
    z = base + hills + far; dr, _, _, _ = near(RIVER, x, y); wob = 0.5 * fbm(x, y, 5, 3, 1)
    z = z * sm(4.6, 14, dr) - 0.05 * (1 - sm(4.6, 14, dr)); z = z - 2.9 * (1 - sm(4.4, 6.6, dr + wob * 0.8))
    br = onbridge(x, y, -0.6)
    for P in (ROAD, ROAD2):
        d, side, zr, _ = near(P, x, y); k = 1 - sm(HW + 0.5, HW + 5.0 + 3 * sm(50, 70, y), d); k = np.where(br | ((dr < 5.4) & onbridge(x, y, 0.4)), 0, k); crown = 0.06 * (1 - (np.clip(d / HW, 0, 1)) ** 2); ditch = -0.28 * np.exp(-((d - HW - 1.1) / 0.55) ** 2)
        z = z * (1 - k) + (zr + crown + ditch * (1 - sm(40, 60, y))) * k
    return z
# The mesh's grid is fine by the wall and coarse on the hills; the painted map uses the same stretch, so detail goes where the eye is.
NX, NY = 420, 620
def gx(u): t = u * 2 - 1; return 12 * t + 66 * np.sign(t) * np.abs(t) ** 3.0
def gy(v): return 5 + 30 * v + 26 * v ** 2 + 100 * v ** 4.5
def ground():
    u, v = np.meshgrid(np.linspace(0, 1, NX), np.linspace(0, 1, NY)); x, y = gx(u), gy(v); return u, v, x, y, height(x, y)
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def ramp(v, st):
    v = np.clip(v, 0, 1); p = [s[0] for s in st]; c = np.array([hexc(s[1]) for s in st]); return np.stack([np.interp(v, p, c[:, i]) for i in range(3)], -1).astype(np.float32)
mix = lambda a, b, t: a + (b - a) * t[..., None]
def paint(W=3072, H=3072):
    u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H); x, y = gx(u).astype(np.float32), gy(v).astype(np.float32); uc, vc = np.meshgrid((np.arange(768) + .5) / 768, (np.arange(768) + .5) / 768); z = spread(height(gx(uc), gy(vc)), W, H)
    hx = np.gradient(z, axis=1) / np.gradient(x, axis=1); hy = np.gradient(z, axis=0) / np.gradient(y, axis=0); slope = np.hypot(hx, hy)
    n1 = fbm(x, y, 6, 6, 0); nf = fbm(x, y, 0.55, 5, 3, .62); nm = fbm(x, y, 1.9, 5, 2, .6); big = fbm(x, y, 21, 4, 4)
    col = ramp(.5 + .20 * n1 + .10 * nm + .06 * nf, [(0, "#39421f"), (.35, "#55602c"), (.55, "#6d7338"), (.75, "#878146"), (1, "#a3935a")])
    dirt = ramp(.5 + .16 * nm + .14 * nf, [(0, "#3f3022"), (.45, "#6b5238"), (.75, "#8a6e4b"), (1, "#a98a60")]); bare = sm(.55, 1.3, fbm(x, y, 4.5, 6, 5) + .35 * big + .25 * nf); col = mix(col, dirt, bare * .9); hd = .035 * nf + .05 * nm
    rock = ramp(.5 + .22 * nf + .10 * nm, [(0, "#3b3a3a"), (.5, "#6f6a62"), (1, "#a59b8a")]); col = mix(col, rock, sm(.62, 1.0, slope + .10 * nf)); 
    dr, _, _, _ = near_c(RIVER, W, H); bank = 1 - sm(5.8, 8.0, dr + .5 * nm); mud = ramp(.5 + .2 * nf, [(0, "#3a3227"), (.6, "#7a6a50"), (1, "#a08d6c")]); col = mix(col, mud, bank * .92); peb = sm(.9, 1.5, fbm(x, y, .35, 3, 1)); col = mix(col, rock * 1.15, peb * bank * .7); hd += peb * bank * .06
    # Mountain country: heather and pasture far off, so the hills are not one green.
    col = mix(col, ramp(.5 + .3 * n1, [(0, "#4a5a34"), (.5, "#6b7244"), (1, "#8c8258")]), sm(55, 90, y) * .6)
    rough = np.full(x.shape, .92, np.float32); br = onbridge(x, y, -.6)
    for P, w, main in ((ROAD2, HW * .82, 0), (ROAD, HW, 1)):
        d, side, _, s = near_c(P, W, H); e = d + .16 * nm + .05 * nf; on = np.where(br, 0, 1 - sm(w - .10, w + .06, e)); ver = np.where(br, 0, (1 - sm(w, w + 1.5, e + .5 * nm))); col = mix(col, dirt * 1.05, ver * .85)
        grit = fbm(x, y, .10, 3, 5, .7); a = ramp(.5 + .10 * nm + .10 * grit + .08 * nf, [(0, "#3b3d41"), (.5, "#61636a"), (1, "#8a8b8f")]) if main else ramp(.5 + .16 * nm + .12 * grit, [(0, "#5a4734"), (.5, "#86704f"), (1, "#ab9470")])
        # Two worn lanes, dust between and at the edges; the tanks' cleats printed across them.
        rut = np.exp(-((np.abs(side) - 1.55) / .46) ** 2); a = a * (1 - .20 * rut[..., None]); a = mix(a, dirt * 1.12, np.clip(sm(.35, 1.0, d / w + .28 * nm) * .8 + .25 * sm(.2, 1.4, nm), 0, .85))
        cle = (np.sin(s * 2 * np.pi / .19) > .15) * np.exp(-((np.abs(side) - 1.55) / .30) ** 4) * sm(-.3, .7, fbm(x, y, 3.3, 3, 2)); a = a * (1 - .30 * cle[..., None]); hd = hd * (1 - on) - .02 * cle * on + .006 * grit * on
        if main:
            crk = np.abs(fbm(x, y, 1.5, 5, 0, .55)); c = (1 - sm(.0, .045, crk)) * sm(-.2, .8, fbm(x, y, 5, 3, 3)); a = a * (1 - .62 * c[..., None]); hd -= .02 * c * on
            ln = (1 - sm(.055, .075, np.abs(np.abs(side) - w + .34))) + (1 - sm(.055, .075, np.abs(side))) * (np.mod(s, 3.4) < 1.7); a = mix(a, np.broadcast_to(hexc("#d9d5c6"), a.shape), np.clip(ln, 0, 1) * sm(-1.0, .5, nm + .5 * grit) * .78)
        col = mix(col, a, on); rough = rough * (1 - on) + (.80 if main else .95) * on
    # Shell craters: a scorched bowl and a thrown rim.
    for cx, cy, R in ((-6.3, 17.5, 1.3), (4.6, 18.6, 1.0), (-7.6, 26.5, 1.5), (9.6, 33, 1.2), (1.9, 14.2, .8), (-13, 45, 2.0), (12, 49, 1.6), (-3.2, 58, 1.8)):
        q = np.hypot(x - cx, y - cy) / R + .12 * nm; col = mix(col, np.broadcast_to(hexc("#1d1712"), col.shape), (1 - sm(.55, 1.25, q)) * .85); col = mix(col, dirt * 1.1, np.exp(-((q - 1.15) / .28) ** 2) * .8); hd += -.35 * R * (1 - sm(0, 1, q)) + .10 * R * np.exp(-((q - 1.05) / .22) ** 2)
    px = np.gradient(x, axis=1); py = np.gradient(y, axis=0); nx, ny = -np.gradient(hd, axis=1) / px, -np.gradient(hd, axis=0) / py; k = 1 / np.sqrt(nx ** 2 + ny ** 2 + 1); N = np.stack([nx * k, ny * k, k], -1) * .5 + .5
    ao = np.clip(1 + (hd - gaussian_filter(hd, 6)) * 6, .6, 1.15)[..., None]; col = np.clip(col * ao, 0, 1)
    f = lambda a, n, q=90: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / n, "WEBP", quality=q, method=4)
    f(col, "ground-c.webp"); Image.fromarray((np.clip(N, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).resize((2048, 2048), Image.LANCZOS).save(OUT / "ground-n.webp", "WEBP", quality=90)
def scatter():
    r = np.random.RandomState(3); o = {}
    def pts(n, y0, y1, f):
        v = r.rand(n * 3); y = y0 + (y1 - y0) * r.rand(n * 3) ** 1.25; x = (r.rand(n * 3) * 2 - 1) * (y * .36 + 5); a, b = [near(P, x, y)[0] for P in (ROAD, ROAD2)]; dr = near(RIVER, x, y)[0]; k = f(x, y, np.minimum(a, b), dr); x, y = x[k][:n], y[k][:n]; return np.stack([x, y, height(x, y), r.rand(len(x)) * 6.283, r.rand(len(x))], 1)
    o["grass"] = pts(15000, 9, 60, lambda x, y, d, dr: (d > HW + .35) & (dr > 6.9) & (fbm(x, y, 4.5, 4, 5) < .75 + .4 * (d < 5)))
    o["reed"] = pts(900, 28, 52, lambda x, y, d, dr: (d > HW + 2) & (dr > 4.9) & (dr < 6.6) & (fbm(x, y, 3, 3, 2) > -.2))
    o["bush"] = pts(110, 14, 80, lambda x, y, d, dr: (d > HW + 2.6) & (dr > 6) & (fbm(x, y, 9, 3, 1) > .1) & ((np.abs(x) > 6) | (y > 46)))
    o["rock"] = pts(150, 11, 62, lambda x, y, d, dr: (d > HW + .8) & (dr > 4.4) & ((dr < 6.8) | (fbm(x, y, 5, 3, 3) > .9)))
    o["pine"] = pts(260, 47, 135, lambda x, y, d, dr: (d > HW + 2.2) & (dr > 7) & (fbm(x, y, 16, 3, 0) + .8 * sm(6, 26, np.abs(x - .05 * y)) > .75) & ((y > 84) | (np.abs(x - .04 * y) > .20 * y + 2)))
    near_p = np.array([(-10.4, 30.5), (-12.8, 34), (-11.4, 27), (12.2, 33.5), (14.6, 37), (12.0, 29.5), (-15.5, 40), (-18, 45), (17.5, 47.5), (-16, 30)]); o["pine"] = np.vstack([np.stack([near_p[:, 0], near_p[:, 1], height(near_p[:, 0], near_p[:, 1]), r.rand(len(near_p)) * 6, .45 + .5 * r.rand(len(near_p))], 1), o["pine"]])
    o["oak"] = pts(46, 48, 110, lambda x, y, d, dr: (d > HW + 2.6) & (dr > 7) & (fbm(x, y, 12, 3, 4) > .5) & (np.abs(x - .04 * y) > .15 * y))
    return o
if __name__ == "__main__":
    import time; t = time.time(); u, v, x, y, z = ground(); np.savez_compressed(OUT / "valley.npz", u=u, v=v, x=x, y=y, z=z, road=ROAD, road2=ROAD2, river=RIVER, **scatter()); print("ground", time.time() - t, flush=True); paint(); print("painted", time.time() - t)
