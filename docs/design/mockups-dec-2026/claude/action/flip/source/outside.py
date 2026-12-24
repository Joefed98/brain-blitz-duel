"""
Outside Roofbound's cave (mockups, Dec 2026): the cliff with the cave's mouth, the stone road, meadow and pines, the
valley and its mountains, modelled in Blender. python -I outside.py <out dir>

Frame: x across, y away from the mouth, z up; the road leaves the mouth at z = 0.
"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import cave as K
from cave import HEX, H, Geo, cells, fbm, inset, lift, mix, resample, slab
from lava import rock

road = lambda y: np.where(np.asarray(y) < 12, 0.0, 7.5 * np.sin((np.asarray(y, float) - 12) / 17.0) * np.clip((np.asarray(y, float) - 12) / 26, 0, 1.6))
ease = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))


def ground_z(x, y):
    d = np.abs(x - road(y))
    base = -26 * ease(20, 120, y)
    side = ease(3.5, 26, d) * (3.2 + 2.6 * fbm(x, y, 3, 3, 0.022)) * (1 - 0.6 * ease(26, 90, y))
    lump = 0.10 * fbm(x, y, 9, 3, 0.16) * ease(2.6, 5, d)
    return base + side + lump


def ground():
    g = Geo()
    ys = np.concatenate([np.linspace(-0.5, 40, 96), np.linspace(41, 190, 90)])
    xs = np.sign(np.linspace(-1, 1, 151)) * np.abs(np.linspace(-1, 1, 151)) ** 1.7 * 120
    X, Y = np.meshgrid(xs, ys)
    X = X + np.where(np.abs(X) < 60, road(Y) * (1 - np.abs(X) / 60), 0)
    Z = ground_z(X, Y)
    n = fbm(X, Y, 21, 4, 0.06)[..., None]
    fine = fbm(X, Y, 22, 2, 0.45)[..., None]
    d = np.abs(X - road(Y))[..., None]
    c = mix(HEX("#4E8E2C"), HEX("#9CC63F"), np.clip(0.5 + 0.5 * n + 0.16 * fine, 0, 1))
    c = mix(HEX("#C9A567"), c, ease(1.7, 3.0, d + 0.35 * fine))
    ny, nx = X.shape
    v = np.stack([X, Y, Z], -1).reshape(-1, 3)
    f = [(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i) for j in range(ny - 1) for i in range(nx - 1)]
    g.add(v, f, c.reshape(-1, 3))
    return g.object("ground", smooth=True)


def paving():
    """The road's stones, laid loosely, running down into the valley."""
    rng, g = np.random.default_rng(12), Geo()
    keep = K.LEN, K.H
    K.LEN = 66.0
    for P in cells(rng, 5, 62, relax=1, jitter=0.95):
        P = P * [1.75 / keep[1], 1]
        c = P.mean(0)
        if rng.random() < 0.10 + 0.22 * (abs(c[0]) > 1.25):
            continue
        t = rng.uniform(0.86, 1.10)
        far = c[1] > 34
        Q = resample(P, 0.5 if far else 0.16, rng, 0.02, 0.08)
        n0 = g.n
        slab(g, Q, 0.07 + rng.uniform(-0.02, 0.03), 0.05, 0.035, HEX("#C9BFAE") * t, HEX("#F6EBD6") * t, HEX("#6A604F"), tilt=rng.uniform(-0.03, 0.03, 2), depth=0.2)
        v = g.v[-1]
        v[:, 0] += road(v[:, 1])
        v[:, 2] += ground_z(road(c[1]), c[1])
    K.LEN, K.H = keep
    return g.object("paving", angle=34)


def pine(name, seed):
    rng, g = np.random.default_rng(seed), Geo()
    k = 9
    a = np.arange(k) / k * 2 * math.pi
    ring = lambda r, z, j=0: np.column_stack([np.cos(a + j) * r, np.sin(a + j) * r, np.full(k, z) if np.isscalar(z) else z])
    g.add(np.vstack([ring(0.16, -0.4), ring(0.11, 1.1)]), [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], HEX("#5B3A22"))
    n, top = 6, 5.2
    for i in range(n):
        z0, z1 = 0.62 + i * 0.68, 0.62 + i * 0.68 + 1.55 - 0.08 * i
        r = 1.42 * (1 - i / (n + 0.6)) ** 0.92
        jag = np.where(np.arange(k * 2) % 2, 0.70, 1.0) * rng.uniform(0.88, 1.10, k * 2)
        b = np.arange(k * 2) / (k * 2) * 2 * math.pi + rng.random()
        low = np.column_stack([np.cos(b) * r * jag, np.sin(b) * r * jag, z0 - 0.22 * jag + rng.uniform(-0.05, 0.05, k * 2)])
        tip = np.array([rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), z1])
        t = i / (n - 1)
        for j in range(k * 2):
            q = (j + 1) % (k * 2)
            s = rng.uniform(0.86, 1.14)
            lo, hi = mix(HEX("#1B5A34"), HEX("#2F7F3C"), t) * s, mix(HEX("#3C9446"), HEX("#86C44E"), t) * s
            g.add([low[j], low[q], tip], [(0, 1, 2)], np.stack([hi, hi, lo * 0.9]))
            g.add([low[q], low[j], [0, 0, z0 + 0.22]], [(0, 1, 2)], HEX("#123B26"))
    return g.object(name)


def mountains(name, seed, y0, w, hgt, snow, base):
    """A range: ridged peaks, snow on their shoulders, lit and shaded faces kept crisp."""
    g = Geo()
    nx, ny = 150, 34
    xs, ys = np.linspace(-w, w, nx), np.linspace(0, 1, ny)
    X, T = np.meshgrid(xs, ys)
    rng = np.random.default_rng(seed)
    peaks = np.zeros(nx)
    for _ in range(9):
        c, s, h = rng.uniform(-w, w), rng.uniform(0.10, 0.22) * w, rng.uniform(0.55, 1.0)
        peaks = np.maximum(peaks, h * np.clip(1 - np.abs(xs - c) / s, 0, 1) ** 1.05)
    peaks = 0.22 + 0.78 * peaks
    prof = np.sin(np.clip(T, 0, 1) * math.pi * 0.5) ** 1.35
    rg = 1 - np.abs(fbm(X / w * 9, T * 3.2, seed + 1, 4, 0.8))
    Z = hgt * peaks[None] * prof * (0.78 + 0.26 * rg)
    Y = y0 + T * w * 0.35 + 0.05 * w * fbm(X / w * 5, T * 2, seed + 4, 3, 0.7)
    X = X + 0.012 * w * fbm(X / w * 14, T * 5, seed + 5, 2, 0.6)
    k = Z / hgt
    line = snow + 0.10 * fbm(X / w * 16, T * 7, seed + 7, 3, 0.7)
    c = mix(HEX(base[0]), HEX(base[1]), np.clip(k * 1.6, 0, 1)[..., None])
    c = np.where((k > line)[..., None], HEX("#F7FBFF"), c)
    v = np.stack([X, Y, Z - 27], -1)
    for j in range(ny - 1):
        for i in range(nx - 1):
            for tri in ((v[j, i], v[j, i + 1], v[j + 1, i + 1]), (v[j, i], v[j + 1, i + 1], v[j + 1, i])):
                g.add(np.array(tri), [(0, 1, 2)], (c[j, i] + c[j + 1, i + 1]) / 2 if abs(k[j, i] - line[j, i]) > 0.02 else c[j, i])
    return g.object(name)


def cliff():
    """The rock face round the cave's mouth, seen from outside (built facing +z, x across, y up the face)."""
    rng, g = np.random.default_rng(40), Geo()
    pal = (HEX("#4A3A36"), HEX("#B08E74"), HEX("#F2D7B2"))
    keep = K.H, K.LEN
    W, T = 26.0, 12.5
    nx, ny = 17, 5
    gx, gy = np.meshgrid((np.arange(nx) + 0.5) / nx * 2 * W - W, (np.arange(ny) + 0.5) / ny * T - 1)
    p = np.stack([gx.ravel(), gy.ravel()], 1) + (rng.random((nx * ny, 2)) - 0.5) * [2.6, 2.4]
    from scipy.spatial import Voronoi
    q = np.concatenate([p] + [np.where(np.arange(2) == ax, 2 * at - p, p) for ax, at in ((0, -W), (0, W), (1, -1.0), (1, T))])
    vo = Voronoi(q)
    for i in range(len(p)):
        P = vo.vertices[vo.regions[vo.point_region[i]]]
        c = P.mean(0)
        P = P[np.argsort(np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0]))]
        # the mouth stays open: anything reaching into it is pushed back to its rim
        m = H + 0.15
        cy = H
        ins = (np.abs(P[:, 0]) < m) & (np.abs(P[:, 1] - cy) < m)
        if abs(c[0]) < m and abs(c[1] - cy) < m:
            continue
        for k in np.flatnonzero(ins):
            dx, dy = m - abs(P[k, 0]), m - abs(P[k, 1] - cy)
            if dx < dy:
                P[k, 0] = math.copysign(m, P[k, 0] or c[0])
            else:
                P[k, 1] = cy + math.copysign(m, P[k, 1] - cy)
        far = min(1, max(0, math.hypot(c[0], c[1] - cy) - 5) / 20)
        K.H = H
        rock(g, P, rng, rng.uniform(0.35, 1.0) + far * 0.6, 0.02, pal, depth=2.5, chip=0.05, step=1.3, lean=0.16)
    # the lintel and jambs: great cut stones round the opening
    for a in np.arange(0, 360, 24):
        r = H + 0.85
        x, y = r * 1.05 * math.copysign(min(1, abs(math.cos(math.radians(a))) * 1.38), math.cos(math.radians(a))), H + r * 1.05 * math.copysign(min(1, abs(math.sin(math.radians(a))) * 1.38), math.sin(math.radians(a)))
        if y < 0.3:
            continue
        b = np.arange(6) / 6 * 2 * math.pi + rng.random()
        P = np.stack([x + np.cos(b) * 0.95 * rng.uniform(0.85, 1.1, 6), y + np.sin(b) * 0.95 * rng.uniform(0.85, 1.1, 6)], 1)
        rock(g, P, rng, rng.uniform(0.8, 1.25), 0.0, pal, depth=1.5, chip=0.03, step=0.8, lean=0.2)
    K.H, K.LEN = keep
    return g.object("cliff", angle=20)


def stones(name, seed, n, spread, size, pal):
    """Loose rocks."""
    rng, g = np.random.default_rng(seed), Geo()
    for _ in range(n):
        s = size * rng.uniform(0.5, 1.3)
        c = np.array([rng.normal(0, spread), rng.normal(0, spread), s * 0.25])
        lat, lon = 4, 7
        v = []
        for i in range(lat + 1):
            for j in range(lon):
                a, b = math.pi * i / lat, 2 * math.pi * (j + 0.5 * (i % 2)) / lon
                v.append(c + np.array([math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a) * 0.8]) * s * rng.uniform(0.62, 0.95))
        for i in range(lat):
            for j in range(lon):
                q = [i * lon + j, (i + 1) * lon + j, (i + 1) * lon + (j + 1) % lon, i * lon + (j + 1) % lon]
                t = rng.uniform(0.8, 1.2)
                g.add([v[k] for k in q], [(0, 1, 2, 3)], mix(pal[0], pal[1], np.clip(0.9 - i / lat * 0.7 + rng.uniform(-0.1, 0.1), 0, 1)) * t)
    return g.object(name)


def tufts():
    """A patch of long grass with a few small flowers."""
    rng, g = np.random.default_rng(15), Geo()
    for _ in range(26):
        c = rng.normal(0, 0.42, 2)
        for _ in range(4):
            a, h, w = rng.random() * 6.28, rng.uniform(0.22, 0.52), 0.035
            d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
            tip = np.append(c + d * h * 0.45, h)
            mid_ = np.append(c + d * h * 0.14, h * 0.55)
            b0, b1 = np.append(c - n * w, -0.05), np.append(c + n * w, -0.05)
            nn = np.append(n * w * 0.7, 0)
            lo, hi = HEX("#3E7A26"), HEX("#B4DA4E")
            g.add([b0, b1, mid_ + nn, mid_ - nn, tip], [(0, 1, 2, 3), (3, 2, 4)], np.stack([lo, lo, mix(lo, hi, 0.55), mix(lo, hi, 0.55), hi]))
    for _ in range(5):
        c = rng.normal(0, 0.5, 2)
        h, col = rng.uniform(0.25, 0.42), HEX(("#FFFFFF", "#FFD84A", "#FFFFFF")[rng.integers(3)])
        a = np.arange(5) / 5 * 6.283
        g.add(np.vstack([np.column_stack([c[0] + np.cos(a) * 0.055, c[1] + np.sin(a) * 0.055, np.full(5, h)]), [c[0], c[1], h - 0.02]]), [(i, (i + 1) % 5, 5) for i in range(5)], col)
    return g.object("tufts")


def door():
    """The slab that shuts the cave: one great dressed block, its face carved with a plain ring."""
    g = Geo()
    m = H + 0.1
    P = np.array([[-m, -m], [m, -m], [m, m], [-m, m]])
    rng = np.random.default_rng(3)
    a, b, d = HEX("#5A4A48"), HEX("#B08C74"), HEX("#1A1114")
    slab(g, resample(P, 0.4, rng, 0.012, 0.25), 0.55, 0.16, 0.0, a, b, d, depth=0.9)
    r = 1.75
    for i in range(20):
        t0, t1 = (i + 0.06) / 20 * 2 * math.pi, (i + 0.94) / 20 * 2 * math.pi
        Q = np.array([[math.cos(t0) * r, math.sin(t0) * r], [math.cos(t1) * r, math.sin(t1) * r], [math.cos(t1) * (r - 0.36), math.sin(t1) * (r - 0.36)], [math.cos(t0) * (r - 0.36), math.sin(t0) * (r - 0.36)]])
        slab(g, Q[::-1], 0.66, 0.05, 0.0, a * 1.12, b * 1.1, d, depth=0.2)
    for x in (-1, 1):  # straps
        for y in (-1, 1):
            Q = np.array([[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]]) + [x * 2.12, y * 2.12]
            slab(g, Q, 0.70, 0.09, 0.0, a * 1.05, b, d, depth=0.2)
    return g.object("door", angle=34)


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    warm = (HEX("#6B5648"), HEX("#D8BE9C"))
    obs = [ground(), paving(), pine("pine0", 1), pine("pine1", 2), pine("pine2", 3), mountains("rangeA", 5, 150, 150, 46, 0.62, ("#4C7A58", "#7A8AA0")), mountains("rangeB", 8, 260, 300, 120, 0.42, ("#6C8AA8", "#8FA6C6")),
           cliff(), stones("scree", 4, 6, 1.3, 0.5, warm), tufts(), stones("crag", 6, 7, 0.9, 1.15, warm), stones("rubble", 7, 16, 1.3, 0.34, (HEX("#1C1216"), HEX("#5C4642"))), door()]
    K.export(os.path.join(sys.argv[1], "outside.glb"), obs)
