"""
Roofbound's lava cave (round 2), modelled in Blender to the course in mid-play.json: basalt that glows through its
cracks, a causeway over the lava, boulders in the corners, and each dealt surface and row of spikes at its own length.

    python -I lava.py <out dir> [start mid choice last]
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import cave as K
from cave import HEX, H, Geo, cells, inset, lift, mix, resample, rings, slab

TICK = 9 / 60 * 0.5 * H / 1.6  # the built game's metres a tick (CAVE_VIEW 0.5, speed 9, half width 1.6), at this tunnel's size
LANE = H - 0.78  # the floor's half width between the two rivers


def rock(g, P, rng, h, gap, pal, depth=0.34, chip=0.02, step=0.34, lean=0.22):
    """One block of basalt: broken facets up to an off-centre crown, worn edges a tone lighter."""
    dark, body, worn = pal
    k = resample(P, step, rng, chip, 0.08)
    n = len(k)
    if n < 5:
        return
    r = np.linalg.norm(k - k.mean(0), axis=1).mean()
    tc = k.mean(0) + rng.uniform(-0.28, 0.28, 2) * r
    tone = rng.uniform(0.80, 1.18)
    til = rng.uniform(-lean, lean, 2)
    jit = rng.uniform(-1, 1, n)
    p0 = inset(k, gap)
    a, b = tc * 0.13 + p0 * 0.87, tc * 0.50 + p0 * 0.50
    loops = [lift(p0, -depth), lift(p0, h * 0.10 + 0.015 * jit), lift(a, h * 0.62 + (a - tc) @ til + 0.02 * jit), lift(b, h * 0.94 + (b - tc) @ til + 0.03 * np.roll(jit, 1))]
    cols = [dark * 0.7, mix(dark, body, 0.6) * tone, np.clip(np.outer(1 + 0.10 * jit, mix(body, worn, 0.62)) * tone, 0, 1), np.clip(np.outer(1 + 0.12 * np.roll(jit, 2), body) * tone, 0, 1)]
    rings(g, loops, cols, np.append(tc, h * 1.02), body * tone * 1.04)


BASALT = (HEX("#120D14"), HEX("#3E3236"), HEX("#7C6A68"))


def split(P, rng):
    """A block broken once across."""
    c, a = P.mean(0) + rng.uniform(-0.12, 0.12, 2), rng.random() * math.pi
    nr = np.array([math.cos(a), math.sin(a)])
    A, B = [], []
    for i in range(len(P)):
        p, q = P[i], P[(i + 1) % len(P)]
        sp, sq = (p - c) @ nr, (q - c) @ nr
        (A if sp >= 0 else B).append(p)
        if sp * sq < 0:
            x = p + (q - p) * sp / (sp - sq)
            A.append(x)
            B.append(x)
    return [np.array(k) for k in (A, B) if len(k) > 2]


def floor():
    """The causeway: worn flat slabs, the lava showing along one wandering crack and between the edge blocks."""
    rng, g = np.random.default_rng(5), Geo()
    for P in cells(rng, 4, 7, relax=1, jitter=1.0):
        P = P * [LANE / H, 1]
        for Q in split(P, rng) if rng.random() < 0.35 else [P]:
            c = Q.mean(0)
            vein = min(abs(c[0] - 0.95 * math.sin(c[1] * 2 * math.pi / K.LEN + 0.6)), abs(c[0] + 1.3 - 0.5 * math.cos(c[1] * 4 * math.pi / K.LEN)))
            t = rng.uniform(0.82, 1.14)
            slab(g, resample(Q, 0.13, rng, 0.022, 0.07), rng.uniform(-0.035, 0.02), 0.055, 0.012 + 0.050 * math.exp(-((vein / 0.42) ** 2)), HEX("#4C3C3E") * t, HEX("#A08478") * t, HEX("#1C0D10"), tilt=rng.uniform(-0.025, 0.025, 2), depth=0.42)
    return g.object("floor", angle=34)


def wall(name, seed, relief, crack):
    rng, g = np.random.default_rng(seed), Geo()
    for P in cells(rng, 4, 7, stretch=1.15, relax=1, jitter=1.0):
        for Q in split(P, rng) if rng.random() < 0.45 else [P]:
            c = Q.mean(0)
            v = abs(c[0] - 1.4 * math.sin(c[1] * 2 * math.pi / K.LEN + seed))
            rock(g, Q, rng, rng.uniform(0.35, 1.0) * relief, 0.008 + crack * math.exp(-((v / 0.40) ** 2)), BASALT)
    return g.object(name, angle=17)


STONE = (HEX("#4C3C3E"), HEX("#A08478"), HEX("#1C0D10"))  # the floor's own: face, worn edge, joint


def ceiling():
    """The roof: the floor's stones again, thicker and hung at uneven depths, shut tight but for one crack that shows the melt above."""
    rng, g = np.random.default_rng(21), Geo()
    for P in cells(rng, 3, 6, relax=2, jitter=0.85):
        for Q in split(P, rng) if rng.random() < 0.22 else [P]:
            c, t = Q.mean(0), rng.uniform(0.80, 1.12)
            vein = abs(c[0] - 1.1 * math.sin(c[1] * 2 * math.pi / K.LEN + 2.4))
            slab(g, resample(Q, 0.13, rng, 0.022, 0.07), rng.uniform(0.06, 0.30), 0.075, 0.010 + 0.034 * math.exp(-((vein / 0.40) ** 2)), STONE[0] * t, STONE[1] * t, STONE[2], tilt=rng.uniform(-0.05, 0.05, 2), depth=0.75)
    return g.object("roof", angle=34)


def haunch():
    """Great blocks across the corner between a wall and the roof, cut like the floor's. In boulders()' axes: x and z run away from the corner."""
    rng, g = np.random.default_rng(8), Geo()
    y, n, reach = 0.0, 6, 1.02
    cuts = np.linspace(0, K.LEN, n + 1) + np.append(np.insert(rng.uniform(-0.25, 0.25, n - 1), 0, 0), 0)
    for a, b in zip(cuts[:-1], cuts[1:]):
        split_ = rng.uniform(-0.18, 0.18)
        for lo, hi in ((-0.86, split_), (split_, 0.86)):
            Q = np.array([[lo, a], [hi, a + rng.uniform(-0.08, 0.08)], [hi, b + rng.uniform(-0.08, 0.08)], [lo, b]])
            t, k = rng.uniform(0.80, 1.12), len(g.v)
            slab(g, resample(Q, 0.13, rng, 0.022, 0.10), rng.uniform(-0.05, 0.13), 0.085, 0.016, STONE[0] * t, STONE[1] * t, STONE[2], tilt=rng.uniform(-0.07, 0.07, 2), depth=0.70)
            for i in range(k, len(g.v)):
                u, w = g.v[i][:, 0].copy(), g.v[i][:, 2].copy()
                g.v[i] = np.stack([reach / 2 + (u + w) / math.sqrt(2), g.v[i][:, 1], reach / 2 + (w - u) / math.sqrt(2)], 1)
    return g.object("crown", angle=34)


def boulders(name, seed, size):
    """Rocks heaped into a corner: x and z run away from the corner, y along the run."""
    rng, g = np.random.default_rng(seed), Geo()
    y = 0.0
    while y < K.LEN:
        s = size * rng.uniform(0.7, 1.25)
        c = np.array([size * rng.uniform(0.10, 0.45), y + s * 0.5, size * rng.uniform(0.10, 0.45)])
        # a stone: a coarse ball, each corner pushed in or out, its faces flat
        lat, lon = 4, 7
        v, col = [], []
        for i in range(lat + 1):
            for j in range(lon):
                a, b = math.pi * i / lat, 2 * math.pi * (j + 0.5 * (i % 2)) / lon
                d = np.array([math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)])
                k = s * rng.uniform(0.60, 0.92) * (0.82 if i in (0, lat) else 1)
                v.append(c + d * k * [1, 0.95, 1])
                col.append(mix(BASALT[0], BASALT[1], np.clip(0.75 + 0.5 * rng.random(), 0, 1)) * 0.95)
        f = [(i * lon + j, i * lon + (j + 1) % lon, (i + 1) * lon + (j + 1) % lon, (i + 1) * lon + j) for i in range(lat) for j in range(lon)]
        # each face its own corners: a crisp facet
        V, C, F = [], [], []
        for q in f:
            t = rng.uniform(0.75, 1.30)
            F.append(tuple(range(len(V), len(V) + 4)))
            V += [v[i] for i in q]
            C += [col[i] * t for i in q]
        g.add(V, F, np.array(C))
        y += s * rng.uniform(0.85, 1.05)
    return g.object(name)


def spikes(rows, name):
    """`rows` staggered rows of spikes: hot red faces inside dark edges, on a dark sill. No orange: that is the lava's."""
    rng, s = np.random.default_rng(2 + rows), Geo()
    pitch, W = 0.56, H - 0.55
    base, body, hot, tip = HEX("#22040C"), HEX("#6E0514"), HEX("#FF1030"), HEX("#FF5A66")
    for r in range(rows):
        y, n = pitch * (r + 0.5), 6 if r % 2 == 0 else 5
        for i in range(n):
            x = (-(n - 1) / 2 + i) * (2 * W / 6.0)
            h, w = 1.22 * (1 + 0.10 * rng.uniform(-1, 1)), 0.33
            bend = rng.uniform(-0.05, 0.05, 2)
            cs = np.array([(-1, -0.8), (1, -0.8), (1, 0.8), (-1, 0.8)])
            hs = [(0.0, 1.0, base), (0.34, 0.70, body), (0.66, 0.37, hot * 0.80), (0.86, 0.17, hot), (0.95, 0.07, mix(hot, tip, 0.6)), (1.0, 0.015, tip)]
            for f in range(4):
                a, b = cs[f], cs[(f + 1) % 4]
                k_ = (0.95, 0.62, 1.0, 0.70)[f]
                v, c = [], []
                for t, k, col in hs:
                    o = np.array([x, y]) + bend * t
                    v += [[*(o + a * w * k), 0.02 + t * h], [*(o + b * w * k), 0.02 + t * h]]
                    c += [np.clip(col * k_, 0, 1)] * 2
                s.add(v, [(2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2) for q in range(len(hs) - 1)], np.array(c))
                e = np.array([[*(np.array([x, y]) + bend * t + a * w * k * 1.01), 0.02 + t * h] for t, k, _ in hs])
                nx = np.array([-a[1], a[0], 0]) * 0.021
                m = len(hs)
                s.add(np.vstack([e - nx, e + nx]), [(q, q + 1, m + q + 1, m + q) for q in range(m - 1)] + [(m + q, m + q + 1, q + 1, q) for q in range(m - 1)],
                      np.vstack([np.stack([HEX("#0A0206")] * 5 + [tip])] * 2))
    L = pitch * rows
    sill = Geo()
    P = np.array([[-H + 0.30, -0.10], [H - 0.30, -0.10], [H - 0.30, L + 0.10], [-H + 0.30, L + 0.10]])
    slab(sill, resample(P, 0.5, None, 0, 0.14), 0.06, 0.04, 0.0, HEX("#1A0A12"), HEX("#B00A24"), HEX("#0A0408"), depth=0.4)
    return [s.object(name), sill.object("sill_" + name, angle=40)]


def kerb(name, L, a, b):
    """The rim a dealt stretch is set in."""
    g = Geo()
    W, t = H - 0.16, 0.13
    for x0, x1, y0, y1 in ((-W, -W + t, 0, L), (W - t, W, 0, L), (-W, W, 0, t), (-W, W, L - t, L)):
        slab(g, np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), 0.30, 0.035, 0.0, a, b, a * 0.4, depth=0.6)
    return g.object(name, angle=40)


def stretch(kind, L, tag, gold=False):
    """A dealt surface at its own length: the round 1 surfaces, toned for the cave."""
    keep = K.LEN, K.cells, K.corner_shade
    K.LEN = L
    K.cells = lambda rng, nx, ny, **k: keep[1](rng, nx, max(2, round(ny * L / 11.0)), **k)
    K.corner_shade = lambda v: 1.0 + 0 * v[:, 0]
    if kind == 2:  # coarse: bigger lumps than any other surface has
        K.cells = lambda rng, nx, ny, **k: keep[1](rng, 4, max(2, round(6 * L / 11.0)), **k)
    if kind == 3:  # split small, wide cracks between
        K.cells = lambda rng, nx, ny, **k: keep[1](rng, 5, max(2, round(10 * L / 11.0)), **k)
    ob = {1: K.crystal, 2: K.rough, 3: K.crumble}[kind]()
    K.LEN, K.cells, K.corner_shade = keep
    ob.name = ob.data.name = tag
    me = ob.data
    V = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get("co", V)
    V = V.reshape(-1, 3)
    V[:, 0] *= (H - 0.26) / H
    V[:, 1] = 0.10 + V[:, 1] * (L - 0.20) / L
    if kind == 2:
        V[:, 2] = np.where(V[:, 2] > 0, V[:, 2] * 2.0, V[:, 2])
    V[:, 2] += 0.20
    me.vertices.foreach_set("co", V.ravel())
    c = np.empty(len(me.vertices) * 4, np.float32)
    at = me.color_attributes["Color"].data
    at.foreach_get("color", c)
    c = c.reshape(-1, 4)
    if gold:  # the harder way's landing: the same cut plates in gold, as the built game paints it
        t = c[:, :3].mean(1, keepdims=True)
        t = np.clip(t / t.max(), 0, 1) ** 0.6
        c[:, :3] = K.lin(mix(HEX("#A85E00"), HEX("#FFE27A"), t))
    if kind == 2:  # hewn, dark slate: the darkest thing he can stand on
        t = c[:, :3].mean(1, keepdims=True)
        c[:, :3] = K.lin(mix(HEX("#1B1E24"), HEX("#7C858E"), np.clip(t / t.max(), 0, 1) ** 1.6))
    if kind == 3:  # sandstone, so it is never taken for lava or gold
        t = c[:, :3].mean(1, keepdims=True)
        c[:, :3] = K.lin(mix(HEX("#2A1C14"), HEX("#E9CFA2"), np.clip(t / t.max(), 0, 1) ** 0.62))
    at.foreach_set("color", c.ravel())
    return ob


def dealt(course, lo, hi):
    """The deal's gates and surfaces between two ticks, as mid-play's spans had them."""
    haz = [dict(w=h["w"], a=h["a"], b=h["b"], k=1 if h["k"] else 0) for g in course["gates"] for h in g["haz"] if h["b"] > lo and h["a"] < hi]
    gold = {(g["gold"]["w"], g["gold"]["a"]): g["gold"] for g in course["gates"] if g["gold"]}
    pat = [dict(w=p["w"], a=p["a"], b=p["b"], k=p["k"], gold=(p["w"], p["a"]) in gold) for p in course["patches"] if p["b"] > lo and p["a"] < hi]
    have = {(p["w"], p["a"]) for p in pat}
    pat += [dict(w=w, a=a, b=q["b"], k=1, gold=True) for (w, a), q in gold.items() if (w, a) not in have and q["b"] > lo and a < hi]
    return dict(haz=haz, patches=pat)


if __name__ == "__main__":
    out, only = sys.argv[1], sys.argv[2:]
    SPANS = {"mid": ("course", 900, 1400), "start": ("course-start", -60, 460), "last": ("course", 3130, 3400), "choice": ("course-mid", 760, 1240)}
    keep_len = K.LEN
    if only == ["roof"]:  # the roof by itself (roof.glb), for both scenes
        bpy.ops.wm.read_factory_settings(use_empty=True)
        K.export(os.path.join(out, "roof.glb"), [ceiling(), haunch()])
        sys.exit()
    for name, (deal, lo, hi) in SPANS.items():
        if only and name not in only:
            continue
        c = dealt(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), deal + ".json"))), lo, hi)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        K.LEN = keep_len
        obs = [floor(), wall("wallA", 13, 0.42, 0.075), wall("wallB", 14, 0.42, 0.075), wall("roof", 17, 0.50, 0.050), boulders("bank", 3, 0.42), boulders("crown", 9, 0.95), K.cluster(5, 7, 0.75), K.cluster(6, 5, 0.95), K.cluster(7, 8, 0.6)]
        done = set()
        for h in c["haz"]:
            n = max(2, round((h["b"] - h["a"]) * TICK / 0.56))
            if not h["k"] and n not in done:
                done.add(n)
                obs += spikes(n, f"spikes{n}")
        for i, p in enumerate(c["patches"]):
            L, g_ = (p["b"] - p["a"]) * TICK, p["gold"]
            obs.append(stretch(p["k"], L, f"patch{i}", g_))
            obs.append(kerb(f"kerb{i}", L, HEX("#D98A08") if g_ else HEX("#3A2428"), HEX("#FFF0A8") if g_ else {1: HEX("#8FE6FF"), 2: HEX("#7C858E"), 3: HEX("#D8B078")}[p["k"]]))
        K.export(os.path.join(out, f"cave-{name}.glb"), obs)
        json.dump(c, open(os.path.join(out, f"cave-{name}.json"), "w"))
