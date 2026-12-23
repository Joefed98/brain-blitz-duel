"""
Roofbound's tunnel, modelled in Blender (mockups, Dec 2026): the four surfaces, the gate, its spikes, the lava's crust
and crystal clusters, plus the Captain in the poses asked for (the one model, captain-joulz/source). Writes .glb files.

    python -I cave.py <out dir> world | captain:<POSE>[,<POSE>…]

Frame of a surface: x across (−H…H), y along the run, z out of the surface. In three.js: x, −z, y.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../../captain-joulz/source"))

import bpy
import numpy as np
from scipy.spatial import Voronoi

H = 2.8  # half the tunnel's width
LEN = 11.0  # a surface tile's length
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
HEX = lambda h: np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float) / 255
mix = lambda a, b, t: a * (1 - t) + b * t


class Geo:
    def __init__(self):
        self.v, self.f, self.c = [], [], []
        self.n = 0

    def add(self, v, f, c):
        v = np.asarray(v, float)
        c = np.broadcast_to(np.asarray(c, float), (len(v), 3))
        self.v.append(v)
        self.c.append(c)
        self.f += [tuple(int(i) + self.n for i in q) for q in f]
        self.n += len(v)

    def object(self, name, smooth=False, angle=None):
        me = bpy.data.meshes.new(name)
        V_, C = np.concatenate(self.v), np.clip(np.concatenate(self.c), 0, 1)
        me.from_pydata(V_.tolist(), [], self.f)
        at = me.color_attributes.new("Color", "FLOAT_COLOR", "POINT")
        at.data.foreach_set("color", np.hstack([lin(C), np.ones((len(C), 1))]).astype(np.float32).ravel())
        me.color_attributes.active_color = at
        if angle is not None:
            me.shade_smooth()
            me.set_sharp_from_angle(angle=math.radians(angle))
        elif smooth:
            me.shade_smooth()
        ob = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(ob)
        return ob


def rings(geo, loops, cols, cap=None, capcol=None):
    """Loops of the same count, bottom to top, joined by quads; the last closed by a fan to `cap`."""
    n = len(loops[0])
    v = np.concatenate(loops)
    c = np.concatenate([np.broadcast_to(k, (n, 3)) for k in cols])
    f = []
    for i in range(len(loops) - 1):
        a, b = i * n, (i + 1) * n
        f += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    if cap is not None:
        k = len(v)
        v = np.vstack([v, cap])
        c = np.vstack([c, capcol])
        a = (len(loops) - 1) * n
        f += [(a + j, a + (j + 1) % n, k) for j in range(n)]
    geo.add(v, f, c)


def cells(rng, nx, ny, stretch=1.0, relax=2, jitter=0.9):
    """A Voronoi paving of the tile (straight outer edges, by mirrored points)."""
    gx, gy = np.meshgrid((np.arange(nx) + 0.5) / nx, (np.arange(ny) + 0.5) / ny)
    p = np.stack([gx.ravel(), gy.ravel()], 1) + (rng.random((nx * ny, 2)) - 0.5) * jitter / np.array([nx, ny])
    p = p * [2 * H, LEN] + [-H, 0]
    for it in range(relax + 1):
        q = [p]
        for ax, at in ((0, -H), (0, H), (1, 0), (1, LEN)):
            m = p.copy()
            m[:, ax] = 2 * at - m[:, ax]
            q.append(m)
        vo = Voronoi(np.concatenate(q) * [1, 1 / stretch])
        polys = [vo.vertices[vo.regions[vo.point_region[i]]] * [1, stretch] for i in range(len(p))]
        if it < relax:
            p = np.stack([k.mean(0) for k in polys]) * 0.6 + p * 0.4
    out = []
    for k in polys:
        c = k.mean(0)
        a = np.arctan2(k[:, 1] - c[1], k[:, 0] - c[0])
        out.append(k[np.argsort(a)])
    return out


def resample(poly, step, rng=None, rough=0.0, corner=0.0):
    """The outline cut into short edges, its corners eased, its line a little chipped."""
    n = len(poly)
    pts = []
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        L = np.linalg.norm(b - a)
        if L < 0.02:
            continue
        c = min(corner, L * 0.35)
        s, e = a + (b - a) * c / L, b - (b - a) * c / L
        k = max(1, int(np.linalg.norm(e - s) / step))
        for j in range(k + 1):
            pts.append(s + (e - s) * j / k)
    pts = np.array(pts)
    if rough and rng is not None:
        w = rng.normal(0, rough, len(pts))
        c = poly.mean(0)
        d = pts - c
        pts = pts + d / np.linalg.norm(d, axis=1, keepdims=True) * (0.5 * w + 0.25 * np.roll(w, 1) + 0.25 * np.roll(w, -1))[:, None]
    return pts


def inset(p, d):
    c = p.mean(0)
    r = np.linalg.norm(p - c, axis=1, keepdims=True)
    return c + (p - c) * np.clip(1 - d / r, 0.05, 1)


lift = lambda p, z: np.hstack([p, np.broadcast_to(np.asarray(z, float).reshape(-1, 1), (len(p), 1))])


def slab(geo, poly, top, bev, gap, col, edge, dark, tilt=(0, 0), depth=0.30):
    """A cut stone: dark in the joint, a worn bright edge, the face a tone down towards its middle."""
    c = poly.mean(0)
    z = lambda p, k: top + k + (p - c) @ np.asarray(tilt)
    p0, p1, p2, p3 = inset(poly, gap), inset(poly, gap), inset(poly, gap + bev * 0.35), inset(poly, gap + bev)
    p4 = inset(poly, gap + bev + 0.05)
    rings(geo, [lift(p0, top - depth), lift(p1, z(p1, -bev)), lift(p2, z(p2, -bev * 0.3)), lift(p3, z(p3, 0)), lift(p4, z(p4, 0.002))],
          [dark, mix(dark, col, 0.55), edge, mix(col, edge, 0.45), col], np.append(c, top + 0.004), mix(col, dark, 0.05))


def fbm(x, y, seed, octaves=4, scale=1.0):
    rng = np.random.default_rng(seed)
    out = 0
    for o in range(octaves):
        f = scale * 2**o
        for _ in range(3):
            a = rng.random() * 2 * math.pi
            out = out + np.sin((x * math.cos(a) + y * math.sin(a)) * f * 2 * math.pi + rng.random() * 6.28) / 2**o / 3
    return out


def corner_shade(v):
    """The corners of the tunnel sit in soft shade."""
    k = np.clip((np.abs(v[:, 0]) - (H - 0.9)) / 0.9, 0, 1)
    return 1 - 0.42 * k * k


def shade_all(geo):
    geo.c = [c * corner_shade(v)[:, None] for v, c in zip(geo.v, geo.c)]


def stone():
    """Plain stone: broad dressed flags."""
    rng, g = np.random.default_rng(4), Geo()
    rows, y = 8, 0
    for r in range(rows):
        h = LEN / rows
        cuts = [-H] + sorted(((np.arange(1, 3) / 3 + (0.5 if r % 2 else 0) / 3 + rng.uniform(-0.03, 0.03, 2)) * 2 * H - H).tolist()) + [H]
        for a, b in zip(cuts[:-1], cuts[1:]):
            if b - a < 0.25:
                continue
            P = np.array([[a, y], [b, y], [b, y + h], [a, y + h]])
            t = rng.uniform(-1, 1)
            col = HEX("#8E97AE") * (1 + 0.07 * t) + np.array([0.012, 0, -0.012]) * rng.uniform(-1, 1)
            slab(g, resample(P, 0.10, rng, 0.006, 0.07), rng.uniform(-0.02, 0.02), 0.055, 0.020, col, HEX("#DCE2EE"), HEX("#2A3050"))
        y += h
    shade_all(g)
    return g.object("stone", angle=40)


def crystal():
    """Blue crystal: a sheet of cut gems, each a tilted table inside its bevels."""
    rng, g = np.random.default_rng(11), Geo()
    lo, midc, hi = HEX("#0838B4"), HEX("#1A78FF"), HEX("#86E4FF")
    for P in cells(rng, 4, 6, stretch=1.35, relax=1, jitter=1.0):
        P = np.array([p for i, p in enumerate(P) if np.linalg.norm(p - P[(i + 1) % len(P)]) > 0.10])
        if len(P) < 3:
            continue
        P0 = inset(P, 0.012)
        c = P0.mean(0)
        r = np.linalg.norm(P0 - c, axis=1).mean()
        hgt = rng.uniform(0.10, 0.20)
        tc = c + rng.uniform(-0.16, 0.16, 2) * r
        P1 = tc + (P0 - c) * rng.uniform(0.50, 0.62)
        tilt = rng.uniform(-0.10, 0.10, 2)
        z1 = hgt + (P1 - tc) @ tilt
        n = len(P0)
        hue = rng.uniform(0, 1)
        for j in range(n):  # the bevels: each its own flat facet and tone
            k = (j + 1) % n
            q = np.vstack([lift(P0[[j, k]], 0.0), np.append(P1[k], z1[k]), np.append(P1[j], z1[j])])
            nr = np.cross(q[1] - q[0], q[3] - q[0])
            nr = nr / np.linalg.norm(nr)
            t = np.clip(0.42 + 0.9 * (nr @ np.array([-0.55, 0.45, 0.30])) + rng.uniform(-0.12, 0.12), 0, 1)
            base = mix(lo, midc, t * 1.3) if t < 0.75 else mix(midc, hi, (t - 0.75) * 2.4)
            cc = np.stack([base * 0.72, base * 0.72, np.clip(base * 1.10, 0, 1), np.clip(base * 1.10, 0, 1)])
            g.add(q, [(0, 1, 2, 3)], cc)
        # the table: lighter to one corner, as light gathers in a gem
        t = lift(P1, z1)
        d = (P1 - tc) @ np.array([-0.6, 0.8]) / r
        cc = np.clip(mix(midc, hi, np.clip(0.34 + 0.16 * hue + d * 0.62, 0, 0.95)[:, None]), 0, 1)
        g.add(np.vstack([t, np.append(tc, hgt)]), [(j, (j + 1) % n, n) for j in range(n)], np.vstack([cc, mix(midc, hi, 0.30)]))
        # a bright cut line round the table
        P2 = tc + (P1 - tc) * 0.955
        z2 = hgt + (P2 - tc) @ tilt + 0.004
        g.add(np.vstack([lift(P1, z1 + 0.004), lift(P2, z2)]), [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)], HEX("#D6F7FF"))
    shade_all(g)
    return g.object("crystal")


def rough():
    """Pale rough rock: chunky hewn lumps, matt and uneven underfoot."""
    rng, g = np.random.default_rng(23), Geo()
    pale, warm, dark = HEX("#FFF8EA"), HEX("#E6D3B8"), HEX("#6B5A5C")
    for P in cells(rng, 5, 10, relax=2, jitter=1.0):
        k = resample(P, 0.24, rng, 0.012, 0.10)
        n = len(k)
        if n < 5:
            continue
        r = np.linalg.norm(k - k.mean(0), axis=1).mean()
        h = rng.uniform(0.13, 0.27)
        tc = k.mean(0) + rng.uniform(-0.12, 0.12, 2) * r
        tone = rng.uniform(0.94, 1.04)
        loops, cols = [lift(inset(k, 0.018), -0.14)], [dark]
        for q, z, c in ((0.018, 0.0, mix(dark, warm, 0.45)), (0.10, 0.62, warm), (0.42, 0.95, mix(warm, pale, 0.75))):
            p = tc * q + k * (1 - q) if q > 0.05 else inset(k, q)
            jit = rng.uniform(-1, 1, n)
            loops.append(np.column_stack([p, z * h + jit * (0.018 if z else 0.0) + (p - tc) @ rng.uniform(-0.10, 0.10, 2) * (1 if z else 0)]))
            cols.append(np.clip(np.outer(1 + 0.05 * jit, c) * tone, 0, 1))
        rings(g, loops, cols, np.append(tc, h * rng.uniform(0.98, 1.10)), pale * tone)
    shade_all(g)
    return g.object("rough", angle=16)


def crumble():
    """Amber crumbling rock: big plates, split, some dropped or tipped, chips in the cracks."""
    rng, g = np.random.default_rng(31), Geo()
    base, edge, dark = HEX("#F29A1C"), HEX("#FFE3A0"), HEX("#4B2208")
    chips = []
    for P in cells(rng, 4, 8, relax=1, jitter=1.0):
        parts = [P]
        if rng.random() < 0.75:  # a split across the plate
            c, a = P.mean(0) + rng.uniform(-0.1, 0.1, 2), rng.random() * math.pi
            nrm = np.array([math.cos(a), math.sin(a)])
            A, B = [], []
            n = len(P)
            for i in range(n):
                p, q = P[i], P[(i + 1) % n]
                sp, sq = (p - c) @ nrm, (q - c) @ nrm
                (A if sp >= 0 else B).append(p)
                if sp * sq < 0:
                    x = p + (q - p) * sp / (sp - sq)
                    A.append(x)
                    B.append(x)
            parts = [np.array(k) for k in (A, B) if len(k) > 2]
        for k in parts:
            r = np.linalg.norm(k - k.mean(0), axis=1).mean()
            if r < 0.14:
                continue
            drop = rng.uniform(-0.05, 0.03) - (0.07 if rng.random() < 0.18 else 0)
            col = base * rng.uniform(0.90, 1.08) + np.array([0, rng.uniform(-0.04, 0.05), 0])
            slab(g, resample(k, 0.09, rng, 0.016, 0.05), drop, 0.042, 0.034, col, edge, dark, tilt=rng.uniform(-0.05, 0.05, 2))
            chips.append(k[rng.integers(len(k))])
    for c in chips[::2]:
        for _ in range(3):
            a = np.sort(rng.random(5) * 2 * math.pi)
            q = c + rng.normal(0, 0.10, 2) + np.stack([np.cos(a), np.sin(a)], 1) * rng.uniform(0.035, 0.075)
            if abs(q[:, 0]).max() < H - 0.1 and 0.1 < q[:, 1].min() and q[:, 1].max() < LEN - 0.1:
                slab(g, q, rng.uniform(0.0, 0.05), 0.02, 0.0, base * 0.98, edge, dark, depth=0.1)
    shade_all(g)
    return g.object("crumble", angle=38)


def bed():
    g = Geo()
    g.add([[-H, 0, -0.2], [H, 0, -0.2], [H, LEN, -0.2], [-H, LEN, -0.2]], [(0, 1, 2, 3)], [1, 1, 1])
    return g.object("bed")


def sq(r, y, ch):
    """A square ring's outline (chamfered corners) at half-width r, distance y: x, y, z about the tunnel's axis."""
    c = ch
    p = [(-r + c, -r), (r - c, -r), (r, -r + c), (r, r - c), (r - c, r), (-r + c, r), (-r, r - c), (-r, -r + c)]
    return np.array([(a, y, b) for a, b in p])


def gate():
    """The gate's frame: a dressed ring with a stepped moulding, its inner lip bright."""
    g = Geo()
    a, b, e, d = HEX("#2B2E5E"), HEX("#454A88"), HEX("#D9DEFF"), HEX("#191B3E")
    R = H + 0.25
    prof = [(0.0, -0.46, d), (H - 0.02 - R, -0.46, a), (0, 0, None)]
    lo = H - 0.36
    path = [(R, -0.44, d), (H - 0.10, -0.44, b), (H - 0.13, -0.42, e), (H - 0.14, -0.38, b), (H - 0.16, -0.32, a), (lo + 0.10, -0.32, b), (lo + 0.05, -0.30, e), (lo, -0.24, b), (lo, 0.24, a), (lo + 0.06, 0.32, a), (H - 0.13, 0.44, a), (R, 0.44, d)]
    loops, cols = [], []
    for r, y, c in path:
        loops.append(sq(r, y, 0.42 * r / H))
        cols.append(c)
    n = 8
    # hard steps: each band its own vertices
    for i in range(len(loops) - 1):
        v = np.vstack([loops[i], loops[i + 1]])
        c = np.vstack([np.broadcast_to(cols[i], (n, 3)), np.broadcast_to(cols[i + 1], (n, 3))])
        g.add(v, [(j, n + j, n + (j + 1) % n, (j + 1) % n) for j in range(n)], c)
    return g.object("gate")


def spikes():
    """One blocked side (it stands on a surface at z = 0): a dark iron sill and two staggered rows of spikes."""
    g, s = Geo(), Geo()
    W = H - 0.62
    P = np.array([[-W, -0.52], [W, -0.52], [W, 0.52], [-W, 0.52]])
    slab(g, resample(P, 0.5, None, 0, 0.12), 0.20, 0.05, 0.0, HEX("#2A1526"), HEX("#8C3440"), HEX("#12070F"), depth=0.3)
    base, body, tip = HEX("#8E0A12"), HEX("#FF2E08"), HEX("#FF9A3C")
    rng = np.random.default_rng(2)
    for row, (y, n) in enumerate(((-0.24, 6), (0.24, 5))):
        for i in range(n):
            x = (-(n - 1) / 2 + i) * (2 * W / 6.15)
            h = 1.12 if row == 0 else 1.28
            h *= 1 + 0.05 * rng.uniform(-1, 1)
            w = 0.325
            # a four-sided blade, flared at the foot, each face its own
            cs = np.array([(-1, -0.8), (1, -0.8), (1, 0.8), (-1, 0.8)])
            hs = [(0.18, 1.0, base), (0.26, 0.93, body * 0.80), (0.55, 0.60, body), (0.85, 0.30, mix(body, tip, 0.35)), (1.0, 0.03, tip)]
            for f in range(4):
                a, b = cs[f], cs[(f + 1) % 4]
                v, c = [], []
                facing = (0.62, 0.55, 1.0, 0.72)[f]
                for t, k, col in hs:
                    z = 0.10 + t * h
                    v += [[x + a[0] * w * k, y + a[1] * w * k, z], [x, y + 0, z] if False else [x + b[0] * w * k, y + b[1] * w * k, z]]
                    c += [col * facing, col * facing]
                s.add(v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(len(hs) - 1)], np.array(c))
                # the ground edge of the blade catches the light
                e = []
                for t, k, col in hs:
                    z = 0.10 + t * h
                    o = np.array([a[0], a[1]]) * w * k
                    q = 0.022
                    e.append(([x + o[0] * (1 + 0.02) - 0, y + o[1] * 1.02, z]))
                e = np.array(e)
                nx = np.array([-a[1], a[0], 0]) * 0.016
                s.add(np.vstack([e - nx, e + nx]), [(q, q + 1, 5 + q + 1, 5 + q) for q in range(4)] + [(5 + q, 5 + q + 1, q + 1, q) for q in range(4)], HEX("#FFD2A0"))
    return [g.object("sill", angle=40), s.object("spikes")]


def beam():
    """The corner's carved rib, LEN long: runs along y, its corner at the origin, reaching +x and +z."""
    g = Geo()
    w = 0.40
    d, a, b, e = HEX("#1A1C3E"), HEX("#33366A"), HEX("#474C8A"), HEX("#A9B0EA")
    prof = [((w + 0.05, -0.1), d), ((w, 0.10), a), ((w - 0.02, 0.135), e), ((w - 0.06, 0.15), b), ((0.15, w - 0.06), b), ((0.135, w - 0.02), e), ((0.10, w), a), ((-0.1, w + 0.05), d)]
    k = 5
    for s in range(k):
        y0, y1 = LEN * s / k, LEN * (s + 1) / k
        for (p, c), (q, c2) in zip(prof[:-1], prof[1:]):
            g.add([[p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], [q[0], y0, q[1]]], [(0, 1, 2, 3)], np.stack([c, c, c2, c2]))
    return g.object("beam")


def cluster(seed, n, big):
    """Crystals growing out of a corner."""
    rng, g = np.random.default_rng(seed), Geo()
    lo, midc, hi = HEX("#0B45C8"), HEX("#2C8BFF"), HEX("#B8F0FF")
    for i in range(n):
        L, r = big * rng.uniform(0.5, 1.0) * (1.25 if i == 0 else 1), big * rng.uniform(0.13, 0.20)
        ax = np.array([rng.uniform(-0.55, 0.55), rng.uniform(-0.65, 0.65), 1.0])
        ax /= np.linalg.norm(ax)
        u = np.cross(ax, [0, 1, 0.1])
        u /= np.linalg.norm(u)
        w = np.cross(ax, u)
        o = np.array([rng.uniform(-0.3, 0.3), rng.uniform(-0.45, 0.45), -0.1]) * big
        ang = np.arange(6) / 6 * 2 * math.pi + rng.random()
        ring = lambda k, h: o + ax * h + (np.outer(np.cos(ang), u) + np.outer(np.sin(ang), w)) * r * k
        a, b, t = ring(0.85, 0), ring(1.0, L * 0.72), o + ax * L + u * r * 0.25
        for j in range(6):
            k = (j + 1) % 6
            tone = (0.15, 0.55, 0.95, 0.65, 0.30, 0.05)[j] + rng.uniform(-0.05, 0.05)
            c = mix(lo, midc, min(1, tone * 1.5)) if tone < 0.66 else mix(midc, hi, (tone - 0.5))
            g.add([a[j], a[k], b[k], b[j]], [(0, 1, 2, 3)], np.stack([c * 0.55, c * 0.55, c, c]))
            g.add([b[j], b[k], t], [(0, 1, 2)], np.clip(np.stack([c, c, mix(c, hi, 0.55)]) * 1.12, 0, 1))
    return g.object(f"cluster{seed}")


def crust():
    """Dark plates adrift on the lava."""
    rng, g = np.random.default_rng(8), Geo()
    for P in cells(rng, 4, 8, relax=1, jitter=1.0):
        if rng.random() < 0.34:
            continue
        k = inset(P, rng.uniform(0.10, 0.22))
        slab(g, resample(k, 0.10, rng, 0.02, 0.08), rng.uniform(-0.02, 0.02), 0.05, 0.0, HEX("#4A1420"), HEX("#FF6A2A"), HEX("#FF4A14"), tilt=rng.uniform(-0.06, 0.06, 2), depth=0.08)
    return g.object("crust", angle=40)


def export(path, obs):
    for m in list(bpy.data.materials):
        bpy.data.materials.remove(m)
    mat = bpy.data.materials.new("m")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    vc = mat.node_tree.nodes.new("ShaderNodeVertexColor")
    vc.layer_name = "Color"
    mat.node_tree.links.new(vc.outputs["Color"], bsdf.inputs["Base Color"])
    for o in obs:
        o.data.materials.clear()
        if "Color" in o.data.color_attributes:
            o.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True, export_normals=True, export_texcoords=False,
                              export_materials="EXPORT", export_cameras=False, export_lights=False, export_animations=False)
    print("GLB", path, os.path.getsize(path) // 1024, "KB", sum(len(o.data.polygons) for o in obs), "faces")


if __name__ == "__main__":
    out, what = sys.argv[1], sys.argv[2]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if what == "world":
        obs = [stone(), crystal(), rough(), crumble(), bed(), gate(), *spikes(), beam(), crust(), cluster(5, 7, 0.75), cluster(6, 5, 0.95), cluster(7, 8, 0.6)]
        export(os.path.join(out, "cave.glb"), obs)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "cave.blend"))
    else:
        import human
        import poses

        for name in what.split(":")[1].split(","):
            bpy.ops.wm.read_factory_settings(use_empty=True)
            parts, _ = human.build(getattr(poses, name), 1.35)
            parts = {k: v for k, v in parts.items() if not k.startswith(("seam", "slot"))}
            obs = []
            for n, part in parts.items():
                v, f = part
                me = bpy.data.meshes.new(n)
                me.from_pydata(v.tolist(), [], f.tolist())
                me.shade_smooth()
                if getattr(part, "n", None) is not None:
                    me.normals_split_custom_set_from_vertices(part.n.tolist())
                ob = bpy.data.objects.new(n, me)
                bpy.context.collection.objects.link(ob)
                obs.append(ob)
            export(os.path.join(out, f"captain-{name}.glb"), obs)
