"""
The shop art build's card arts, part three (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): the three with a
whole landscape in them: Lava, Neon City and the new Maple dusk. Same rules as shop_arts.py, which lists them.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

import shop_kit as K
import studio
from shop_kit import area, ball, box, bsdf, bump, cam, cyl, grid_mesh, hexc, lamp, lathe, link, lobes, mth, noise, off, point, pos_sep, prism, put, ramp, spot, voronoi, wire
from shop_scenes import attr, paint, pool, sky, swarm


def fbm(x, y, seed=0, octaves=6, base=0.5):
    """Smooth value noise over arrays, summed (the shape of rock)."""
    rng = np.random.default_rng(seed)
    out, amp = np.zeros_like(x), 1.0
    for o in range(octaves):
        g = rng.random((64, 64))
        f = base * 2**o
        u, v = x * f + 17.3 * o, y * f + 5.1 * o
        i, j = np.floor(u).astype(int), np.floor(v).astype(int)
        a, b = u - i, v - j
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        q = lambda di, dj: g[(i + di) % 64, (j + dj) % 64]
        out += amp * ((q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b - 0.5)
        amp *= 0.5
    return out


def near(x, y, pts):
    """How far every (x, y) is from a line through points, and how far along it the nearest place is."""
    best, along = np.full(x.shape, 1e9), np.zeros(x.shape)
    run = 0.0
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        L = math.hypot(bx - ax, by - ay)
        t = np.clip(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L**2, 0, 1)
        d = np.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))
        along = np.where(d < best, run + t * L, along)
        best = np.minimum(best, d)
        run += L
    return best, along


# ================================================================================================= Lava


def lava(layer=None):
    """Lava (shop): the mountain at the height of its eruption. Molten rock breaks from the crater in arcs, runs down
    the flank in split channels and arrives at the viewer's feet as a slow river under a broken black crust; the ash
    cloud above is lit from below. Layers: "crater" (the fountain and its light on the cloud), "a", "b", "c": the
    channels' upper, middle and lower runs, so the heat travels down to the front."""
    lobes("#040101", [((0.2, 1.0, 0.25), 5.0, "#2A0804", 0.6), ((-0.5, -0.4, 0.9), 6.0, "#5A3040", 0.5)])
    cam((-1.6, -15.0, 5.6), (0.3, 0, 2.2), lens=29, at=(236, 56))
    crater = layer == "crater"
    sky(26, [(0.0, "#060102"), (0.5, "#3A0806"), (1.0, "#A8280C")], 0.10, 0.40, 3.4, 0.75 if crater else 0.3, -20, 8, 1.4, 2.0)
    rng = np.random.default_rng(9)
    n = 420
    gx, gy = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    X = 0.6 + np.sign(gx) * np.abs(gx) ** 1.35 * 13
    Y = -1.0 + np.sign(gy) * np.abs(gy) ** 1.35 * 11
    R = np.hypot(X, Y)
    A = np.arctan2(Y, X)
    H = 4.1
    cone = H * np.clip(1 - R / 5.6, 0, 1) ** 1.35 + 0.18 * np.exp(-((R - 0.62) / 0.2) ** 2)
    pit = np.exp(-((R / 0.52) ** 4)) * 0.9
    gully = (np.abs(np.sin(A * 7 + fbm(X, Y, 3, 3) * 2.4)) - 0.5) * 0.34 * np.clip(R / 1.2, 0, 1) * np.clip(1 - R / 6, 0, 1)
    rock = fbm(X, Y, 1, 7, 0.55) * (0.32 + 0.35 * np.clip((R - 3) / 4, 0, 1))
    # The channels: from the lip, down, joining the river that reaches the front.
    runs = [
        ([(-0.12, -0.5), (-0.3, -1.3), (-0.05, -2.2), (0.42, -3.2), (0.25, -4.4), (0.75, -5.6), (0.55, -7.2), (1.2, -9.4), (0.9, -12)], 0.13, 0.62),
        ([(0.4, -0.38), (0.95, -1.0), (1.2, -1.9), (1.75, -2.8), (1.6, -3.8), (0.75, -5.6)], 0.09, 0.2),
        ([(-0.45, -0.3), (-1.0, -0.9), (-1.35, -1.8), (-1.1, -2.7), (-1.75, -3.7), (-1.6, -4.7)], 0.075, 0.12),
        ([(-0.3, -1.3), (-0.7, -2.1), (-0.45, -2.9), (0.25, -4.4)], 0.05, 0.08),
    ]
    hot, down = np.zeros_like(X), np.zeros_like(X)
    wob = fbm(X, Y, 5, 5, 1.6) * 0.2
    carve = np.zeros_like(X)
    for pts, w0, w1 in runs:
        d, s = near(X, Y, pts)
        w = w0 + (w1 - w0) * np.clip(s / 10, 0, 1) ** 1.4
        q = np.clip(1.25 - (d + wob * (0.5 + w)) / w, 0, 1)
        down = np.where(q > hot, s, down)
        hot = np.maximum(hot, q)
        carve = np.maximum(carve, np.exp(-((d / (w * 1.5)) ** 2)) * (0.10 + 0.12 * w))
    Z = cone - pit + (gully + rock) * (1 - 0.75 * np.clip(hot, 0, 1)) - carve
    hot = np.maximum(hot, np.exp(-((R / 0.5) ** 4)))
    m, nt, p = bsdf("mountain", "#2A1C1C", rough=0.72)
    ob = grid_mesh("mountain", X, Y, Z, m)
    paint(ob, "hot", hot)
    paint(ob, "down", down)
    pos, _ = pos_sep(nt)
    bump(nt, p, noise(nt, pos, 5.0, 9.0, 0.65), 0.8, 0.12)
    HOT, DOWN = attr(nt, "hot"), attr(nt, "down")
    crust = voronoi(nt, pos, 3.4, "DISTANCE_TO_EDGE")
    # Black plates ride on the river further down; the seams between them stay white-hot.
    plate = mth(nt, "MULTIPLY", mth(nt, "MINIMUM", mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", crust, 0.03), 0.0), 11.0), 1.0), mth(nt, "MINIMUM", mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", DOWN, 4.2), 0.0), 0.32), 0.93))
    heat = mth(nt, "MULTIPLY", mth(nt, "POWER", HOT, 0.8), mth(nt, "SUBTRACT", 1.0, plate))
    zones = {"a": (-1.0, 2.6), "b": (2.6, 5.6), "c": (5.6, 30.0)}
    k = heat
    if layer in zones:
        lo, hi = zones[layer]
        up = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "ADD", mth(nt, "SUBTRACT", DOWN, lo), 0.5), 0.0), 1.0)
        dn = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "ADD", mth(nt, "SUBTRACT", hi, DOWN), 0.5), 0.0), 1.0)
        k = mth(nt, "MULTIPLY", heat, mth(nt, "MULTIPLY", up, dn))
    nt.links.new(ramp(nt, [(0.0, "#1C0402"), (0.3, "#D81400"), (0.62, "#FF5200"), (0.85, "#FF9A10"), (1.0, "#FFD860")], heat), p.inputs["Emission Color"])
    nt.links.new(mth(nt, "MULTIPLY", k, 1.7 if layer in zones else 0.14), p.inputs["Emission Strength"])
    if layer in zones:
        for x, y, z, e in {"a": [(-0.1, -1.2, 3.4, 30), (0.9, -1.3, 3.0, 20), (-1.0, -1.4, 2.7, 14)], "b": [(0.4, -3.4, 1.6, 40), (1.6, -3.2, 1.6, 20), (-1.4, -3.6, 1.2, 12)], "c": [(0.6, -6.4, 0.5, 60), (0.9, -8.6, 0.5, 50)]}[layer]:
            point((x, y - 0.4, z + 0.5), e, "#FF5A10", 0.4)
    # The fountain: threads of molten rock thrown up and over, each ending in a clot; a bright throat.
    fire = {c: (lamp(f"fire{i}", c, k, glow=g) if crater else off(f"fire{i}", c)) for i, (c, k, g) in enumerate((("#FFB030", 2.4, 0.9), ("#FF6A08", 1.9, 0.7), ("#FF2C04", 1.5, 0.5)))}
    keys = list(fire)
    if crater:
        cs, rs = [], []
        for i in range(90):
            a = rng.uniform(0, math.tau)
            v = Vector((math.cos(a) * rng.uniform(0.1, 1.7), math.sin(a) * 0.6 * rng.uniform(0.1, 1.2), rng.uniform(1.6, 3.9)))
            t1 = rng.uniform(0.5, 1.15) * v.z / 4.4
            t0 = max(0.0, t1 - rng.uniform(0.25, 0.7))
            t = np.linspace(t0, t1, 12)
            pts = [Vector((v.x * q, v.y * q, H - 0.45 + v.z * q - 2.6 * q * q)) for q in t]
            wire(pts, rng.uniform(0.012, 0.034), fire[keys[min(2, int(t1 * 1.6))]], radii=np.linspace(0.25, 1.3, 12), res=2)
            cs.append(tuple(pts[-1]))
            rs.append(rng.uniform(0.02, 0.055))
        swarm(cs, rs, fire[keys[1]], sub=2)
        q = rng.normal(size=(260, 3)) * np.array([1.5, 0.8, 1.1]) + np.array([0, 0, H + 1.0])
        swarm(q, rng.uniform(0.006, 0.02, 260), fire[keys[1]])
        lathe([(0.0, H + 1.5), (0.07, H + 1.1), (0.16, H + 0.5), (0.33, H - 0.2), (0.45, H - 0.7)], fire[keys[0]], seg=32)
        point((0, -0.9, H + 1.0), 900, "#FF6A18", 0.5)
        point((0.2, -0.2, H + 1.9), 1100, "#FF3C10", 0.6)
    # Ash: heavy billows leaning back over the mountain, dark but for what the fire shows of them.
    ash, ant, ap = bsdf("ash", "#7A5A58", rough=1.0, spec=0.05)
    bump(ant, ap, noise(ant, pos_sep(ant)[0], 2.4, 8.0, 0.62), 0.9, 0.4)
    for i in range(80):
        t = rng.uniform(0, 1) ** 0.8
        s = 0.42 + 1.25 * t
        c = Vector((0.4 + 5.2 * t * rng.uniform(-0.55, 1.2), 1.5 + 2.0 * t + rng.uniform(-0.4, 0.6), H + 0.1 + 2.4 * t + rng.normal() * 0.35))
        b = ball(c, s, ash, seg=48)
        tx = bpy.data.textures.new("puff", "CLOUDS")
        tx.noise_scale = 0.55 * s
        tx.noise_depth = 4
        d = b.modifiers.new("puff", "DISPLACE")
        d.texture, d.strength, d.texture_coords = tx, 0.55 * s, "GLOBAL"
    area((-6, -7, 8), (0, -2, 1.5), 2600, 2.5, "#A890C0")
    area((9, 1, 7), (0.5, -1, 1.5), 1500, 2.0, "#FF5A28")


# ================================================================================================= Neon City


def _tower(x, y, w, d, h, rot, mats, rng, lit):
    """A tower: a dark body, crisp rows of windows let into it, light along its edges, a crown."""
    body, wins, edge = mats
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z")
    parts = [(0.0, h, 1.0)]
    if rng.random() < 0.55:
        k = rng.uniform(0.6, 0.8)
        parts = [(0.0, h * k, 1.0), (h * k, h, rng.uniform(0.55, 0.78))]
    for z0, z1, s in parts:
        ob = box((0, 0, 0), (w * s, d * s, z1 - z0), body, 0.02)
        ob.matrix_world = M @ Matrix.Translation((0, 0, (z0 + z1) / 2))
        for sx, sy in ((-1, -1), (1, -1), (-1, 1)):
            if rng.random() < 0.6:
                p = [M @ Vector((sx * w * s / 2, sy * d * s / 2, z)) for z in (z0 + 0.05, z1)]
                wire(p, 0.016, edge, res=1)
        q = [M @ Vector((sx * w * s / 2, sy * d * s / 2, z1)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        wire(q, 0.018, edge, closed=True, res=1)
        # Windows: one plate a floor and bay, some dark.
        for face, (fw, axis) in enumerate(((w * s, 0), (d * s, 1))):
            cols = max(2, int(fw / 0.15))
            rows = max(2, int((z1 - z0) / 0.17))
            v, f, fm = [], [], []
            for r in range(rows):
                run = rng.random() < 0.7
                for c in range(cols):
                    if not run or rng.random() < 0.38:
                        continue
                    a = (c + 0.5) / cols * fw - fw / 2
                    z = z0 + (r + 0.6) / rows * (z1 - z0)
                    aw, ah = fw / cols * 0.32, (z1 - z0) / rows * 0.27
                    e = 0.006
                    quad = [(a - aw, z - ah), (a + aw, z - ah), (a + aw, z + ah), (a - aw, z + ah)]
                    k = len(v)
                    for g, zz in quad:
                        v.append((g, -d * s / 2 - e, zz) if axis == 0 else (-w * s / 2 - e, -g, zz))
                    f.append((k, k + 1, k + 2, k + 3))
                    fm.append(0 if rng.random() < 0.8 else 1)
            if f:
                ob = K.meshw("win", v, f, mats=list(wins), fmat=fm)
                ob.matrix_world = M
    if rng.random() < 0.5:
        a = M @ Vector((0, 0, h))
        wire([a, a + Vector((0, 0, rng.uniform(0.4, 1.0)))], 0.018, body, res=1)
        ball(a + Vector((0, 0, 0.95)), 0.03, edge, seg=12)


def city(layer=None):
    """Neon City (shop): the city stands up on the right in violet glass, and a pink expressway comes out of the
    foreground, bends past the towers and is lost between them, pulling the eye in. Wet ground doubles it all.
    Layers: "glass" (windows and edges), "a", "b", "c": the road's light, near, middle and far, running into town."""
    glass = layer == "glass"
    lobes("#020108", [((0.5, 1.0, 0.1), 14.0, "#6A1498", 0.8), ((-0.5, 0.8, 0.1), 14.0, "#0C1048", 0.6), ((0.0, -0.3, 1.0), 6.0, "#1C1C48", 0.5)])
    sky(40, [(0.0, "#06031A"), (0.5, "#2A0A66"), (1.0, "#8A1CB8")], 0.05, 0.36, 3.2, 0.7 if layer == "glass" else 0.35, -26, 14, 0.9, 1.0)
    cam((-3.2, -13.5, 2.5), (0.6, 0, 2.25), lens=36, at=(238, 56))
    rng = np.random.default_rng(22)
    body, bnt, bp = bsdf("glass", "#1C1850", 0.75, 0.16, coat=1.0)
    sets = {}
    for name, w1, w2, e in (("violet", "#8A5CFF", "#FF5CD0", "#A03CFF"), ("cyan", "#3CB8FF", "#A8F0FF", "#00C8FF"), ("pink", "#FF4CB0", "#6A7CFF", "#FF1C9C")):
        if glass:
            sets[name] = (body, (lamp(w1, w1, 1.0, 0.1), lamp(w2, w2, 1.5, 0.15)), lamp("e" + e, e, 1.7, 0.5))
        else:
            sets[name] = (body, (off(w1, w1), off(w2, w2)), off("e" + e, e))
    near_ = [(-1.5, 1.6, 0.9, 0.9, 3.3, "cyan"), (-0.35, 2.4, 1.0, 1.0, 5.0, "violet"), (1.05, 3.0, 1.0, 1.0, 6.1, "pink"), (2.7, 1.3, 1.15, 1.0, 4.7, "cyan"), (4.1, 0.6, 1.1, 1.1, 5.7, "violet"), (-2.7, 2.6, 0.8, 0.8, 2.2, "violet"),
             (3.5, 3.8, 1.2, 1.2, 6.7, "violet"), (-3.7, 3.6, 0.8, 0.8, 1.6, "cyan"), (5.6, 2.4, 1.2, 1.2, 4.3, "pink"), (2.0, 5.0, 1.2, 1.2, 5.4, "cyan"), (-1.3, 4.6, 1.1, 1.0, 4.0, "pink"), (0.1, 6.2, 1.2, 1.2, 5.9, "cyan")]
    for x, y, w, d, h, s in near_:
        _tower(x, y, w, d, h, rng.uniform(-0.25, 0.1), sets[s], rng, glass)
    for i in range(34):  # the city beyond, falling away to the left
        x = rng.uniform(-13, 9)
        h = (0.9 + 3.2 * rng.random()) * (0.32 + 0.68 * min(1, max(0, (x + 9) / 8)))
        _tower(x, rng.uniform(8, 13), 0.9, 0.9, h, 0, sets[("violet", "cyan", "pink")[i % 3]], rng, glass)
    # The expressway: a deck on piers, two rails of light and lanes of traffic.
    P = [(-1.2, -9.2, 0.55), (1.3, -7.4, 0.62), (2.7, -5.1, 0.75), (2.1, -2.9, 0.92), (0.2, -1.5, 1.08), (-0.9, -0.2, 1.22), (-0.65, 1.0, 1.36), (0.45, 1.75, 1.5), (1.75, 2.0, 1.62), (2.3, 3.2, 1.75), (1.6, 5.0, 1.9)]
    cu = []
    for i in range(1, len(P) - 2):  # a smooth line through the points
        p0, p1, p2, p3 = (Vector(q) for q in P[i - 1 : i + 3])
        for t in np.linspace(0, 1, 24, endpoint=False):
            cu.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t**3))
    cu = np.array(cu)
    tan = np.gradient(cu, axis=0)
    side = np.stack([tan[:, 1], -tan[:, 0], np.zeros(len(cu))], -1)
    side /= np.linalg.norm(side, axis=1)[:, None]
    L = np.linspace(0, 1, len(cu))
    wide = 0.52
    prof = [(-wide, 0.0), (-wide, 0.13), (-wide + 0.05, 0.13), (-wide + 0.05, 0.02), (wide - 0.05, 0.02), (wide - 0.05, 0.13), (wide, 0.13), (wide, 0.0), (0.3, -0.13), (-0.3, -0.13)]
    X = np.stack([cu[:, 0] + side[:, 0] * a for a, _ in prof], 1)
    Yy = np.stack([cu[:, 1] + side[:, 1] * a for a, _ in prof], 1)
    Zz = np.stack([cu[:, 2] + b for _, b in prof], 1)
    deck, _, _ = bsdf("deck", "#14102C", 0.4, 0.3, coat=0.8)
    grid_mesh("road", X, Yy, Zz, deck, smooth=False, wrap_u=True)
    for i in range(6, len(cu) - 4, 17):
        cyl((cu[i, 0], cu[i, 1], cu[i, 2] / 2 - 0.2), 0.10, cu[i, 2] + 0.2, deck, seg=20)
    zones = {"a": (0.0, 0.36), "b": (0.36, 0.68), "c": (0.68, 1.01)}
    dark = off("rail", "#FF1090")
    for z, (lo, hi) in zones.items():
        sel = np.nonzero((L >= lo - 0.006) & (L <= hi))[0]
        on = layer == z
        for a, r, zz, c, k in ((-wide + 0.02, 0.030, 0.15, "#FF0E90", 2.6), (wide - 0.02, 0.030, 0.15, "#FF0E90", 2.6), (-0.30, 0.013, 0.05, "#FFB8E8", 2.4), (-0.17, 0.013, 0.05, "#FF5CC0", 2.2), (0.0, 0.010, 0.05, "#FF5CC0", 1.4), (0.18, 0.013, 0.05, "#7A5CFF", 2.2), (0.31, 0.013, 0.05, "#FFB8E8", 2.0)):
            wire([cu[i] + side[i] * a + np.array([0, 0, zz]) for i in sel], r, lamp(f"rail{c}{a}", c, k, glow=0.8 if r > 0.02 else 0.3) if on else dark, res=2)
        if on:
            for i in sel[4::14]:
                point(Vector(cu[i]) + Vector((0, 0, 0.32)), 7, "#FF2AA0", 0.25)
    pool(-0.02, "#04030E", 0.12, 0.22, 2.6)
    area((-6, -7, 7), (0, 0, 2), 120, 3.0, "#9C9CFF")
    area((0, 9, 3.0), (0, 0, 2), 500 if glass else 160, 6.0, "#B02CFF")


# ================================================================================================= Maple dusk


def _roof(hw, hd, z, rise, over, tile, rib, flip=0.34):
    """One roof of the pagoda: four slopes that sag, corners that lift, a ridge of tiles down each hip."""
    n = 25
    for k in range(4):
        t = np.linspace(-1, 1, n)
        s = np.linspace(0, 1, 12)
        T, S = np.meshgrid(t, s)
        ex, ey = (hw, hd) if k % 2 == 0 else (hd, hw)
        out = ey * 0.30 + (ey + over - ey * 0.30) * S
        wid = ex * 0.30 + (ex + over - ex * 0.30) * S
        x, y = T * wid, -out
        zz = z + rise * (1 - S) ** 1.6 + flip * S**3 * np.abs(T) ** 4
        a = k * math.pi / 2
        c, q = math.cos(a), math.sin(a)
        ob = grid_mesh("roof", x * c - y * q, x * q + y * c, zz, tile)
        sol = ob.modifiers.new("thick", "SOLIDIFY")
        sol.thickness = 0.05
        for j in range(1, n - 1):  # the rows of tiles
            pts = [(x[i, j] * c - y[i, j] * q, x[i, j] * q + y[i, j] * c, zz[i, j] + 0.012) for i in range(12)]
            wire(pts, 0.018, tile, res=1)
        for j in (0, n - 1):
            pts = [(x[i, j] * c - y[i, j] * q, x[i, j] * q + y[i, j] * c, zz[i, j] + 0.03) for i in range(12)]
            wire(pts, 0.042, rib, res=2)
        pts = [(x[-1, j] * c - y[-1, j] * q, x[-1, j] * q + y[-1, j] * c, zz[-1, j] - 0.01) for j in range(n)]
        wire(pts, 0.03, rib, res=2)


def _leaf():
    """A maple leaf's outline: seven points, cut deep between, a stalk."""
    r = [(90, 1.0), (76, 0.62), (70, 0.66), (62, 0.38), (44, 0.90), (30, 0.60), (22, 0.62), (14, 0.34), (-4, 0.66), (-22, 0.34), (-52, 0.30), (-84, 0.16)]
    pts = [(q * math.cos(math.radians(a)), q * math.sin(math.radians(a))) for a, q in r]
    return pts + [(0.02, -0.55), (-0.02, -0.55)] + [(-x, y) for x, y in pts[::-1][:-1]]


def maple(layer=None):
    """Maple dusk (new, B): a pagoda on its rock against the biggest sun of the year, hills going back in mist to the
    left, a maple reaching in from the right with every leaf modelled. Layers: "sun" (the disc and the light it throws
    through the leaves), "lamps" (the pagoda's windows and lanterns), "leaves" (the leaves in the air catching it)."""
    sun = layer == "sun"
    lobes("#05040E", [((0.4, 1.0, 0.05), 12.0, "#6A1018", 0.9), ((-0.7, 0.7, 0.2), 6.0, "#1A1440", 1.0), ((-0.4, -0.6, 0.8), 6, "#6A6CA8", 0.4)])
    cam((-2.2, -13.5, 1.5), (0.4, 0, 2.15), lens=41, at=(236, 58))
    rng = np.random.default_rng(31)
    disc, dnt, dp = bsdf("sun", "#3A0A0A", rough=1.0, spec=0.0, emit="#FF3414", emit_k=1.0)
    _, sep = pos_sep(dnt)
    h = mth(dnt, "DIVIDE", sep.outputs[2], 8.0)
    dnt.links.new(ramp(dnt, [(0.0, "#A00820"), (0.4, "#E81810"), (0.85, "#FF4A14"), (1.0, "#FF6A20")], h), dp.inputs["Emission Color"])
    dp.inputs["Emission Strength"].default_value = 0.95 if sun else 0.14
    if sun:
        studio._glow(disc, "#FF3A18", 0.5)
    cyl((2.5, 24, 4.7), 4.7, 0.05, disc, (math.pi / 2, 0, 0), 160)
    # The hills, one behind another, each paler with the mist in front of it.
    for i, (y, z, a, c) in enumerate(((20, 0.3, 2.6, "#3A1430"), (15, -0.2, 2.0, "#240F2C"), (10, -0.6, 1.6, "#150B22"), (6, -1.0, 1.1, "#0B0818"))):
        xs = np.linspace(-26, 22, 260)
        zz = z + a * (0.5 + fbm(xs, np.full_like(xs, i * 7.0), 40 + i, 6, 0.16) * 1.5)
        hm, _, hp = bsdf(f"hill{i}", c, rough=1.0, spec=0.0, emit=c, emit_k=0.55 if sun else 0.2)
        prism([(xs[0], -8), (xs[-1], -8)] + list(zip(xs, zz))[::-1], 0, 0.2, hm, loc=(0, y, 0), rot=(math.pi / 2, 0, 0))
    # The rock it stands on.
    n = 150
    a = np.linspace(0, math.tau, n, endpoint=False)
    zl = np.linspace(-5.0, 0.55, 60)
    AA, ZZ = np.meshgrid(a, zl)
    rr = 1.95 + (0.55 - ZZ) * 0.26 + fbm(AA * 3.0, ZZ * 0.9, 8, 6, 0.9) * 0.75 * np.clip((0.75 - ZZ), 0, 1)
    rr = np.concatenate([rr, rr[-1:] * 0.6, rr[-1:] * 0.01])
    ZZ = np.concatenate([ZZ, ZZ[-1:] + 0.05, ZZ[-1:] + 0.06])
    AA = np.concatenate([AA, AA[-1:], AA[-1:]])
    rk, rnt, rp = bsdf("rock", "#1A1420", rough=0.8)
    bump(rnt, rp, noise(rnt, pos_sep(rnt)[0], 3.5, 9.0, 0.65), 0.9, 0.12)
    grid_mesh("rock", 0.95 + rr * 1.25 * np.cos(AA), 0.6 + rr * np.sin(AA), ZZ, rk, wrap_u=True)
    # The pagoda.
    tile, _, _ = bsdf("tile", "#3A3A5C", 0.2, 0.36)
    rib, _, _ = bsdf("rib", "#6A2430", 0.3, 0.4)
    wood, _, _ = bsdf("wood", "#7A1A1E", rough=0.4, coat=0.4)
    dark, _, _ = bsdf("dark", "#1E1016", rough=0.6)
    gold, _, _ = bsdf("gold", "#E8A83C", 1.0, 0.25)
    pane = lamp("pane", "#FF8A1C", 0.8, 0.5) if layer == "lamps" else off("pane", "#FFA030")
    before = set(bpy.context.scene.collection.all_objects)
    z = 0.0
    for i, (hw, hh, rise) in enumerate(((0.98, 0.72, 0.42), (0.78, 0.60, 0.38), (0.58, 0.52, 0.62))):
        box((0, 0, z + 0.04), (hw * 2.35, hw * 2.35, 0.08), wood, 0.015)
        box((0, 0, z + hh / 2), (hw * 1.7, hw * 1.7, hh), dark)
        for k in range(4):
            q = k * math.pi / 2
            rot = Matrix.Rotation(q, 4, "Z")
            for j in range(5):  # posts and paper windows
                x = (-1 + j / 2) * hw * 0.85
                ob = box((0, 0, 0), (0.07, 0.07, hh), wood, 0.01)
                ob.matrix_world = rot @ Matrix.Translation((x, -hw * 0.86, z + hh / 2))
                if j < 4:
                    ob = box((0, 0, 0), (hw * 0.30, 0.02, hh * 0.46), pane)
                    ob.matrix_world = rot @ Matrix.Translation((x + hw * 0.2125, -hw * 0.855, z + hh * 0.50))
            for zz in (0.16, 0.27):  # the balcony's rail
                p = [rot @ Vector((s * hw * 1.15, -hw * 1.15, z + zz)) for s in (-1, 1)]
                wire(p, 0.016, wood, res=1)
        _roof(hw, hw, z + hh, rise, 0.46 - i * 0.05, tile, rib, 0.27)
        z += hh + rise * 0.52
    cyl((0, 0, z + 0.55), 0.03, 1.0, gold, seg=16)
    for i in range(5):
        cyl((0, 0, z + 0.36 + i * 0.13), 0.12 - i * 0.016, 0.03, gold, seg=32)
    ball((0, 0, z + 1.08), 0.06, gold, seg=24)
    M = Matrix.Translation((1.05, 0.2, 0.62)) @ Matrix.Rotation(math.radians(24), 4, "Z") @ Matrix.Scale(0.96, 4)
    for ob in set(bpy.context.scene.collection.all_objects) - before:
        ob.matrix_world = M @ ob.matrix_world
    if layer == "lamps":
        for zz in (0.95, 1.95, 2.8):
            point((0.6, -1.25, zz), 7, "#FF9A30", 0.2)
    # The maple: a trunk from the right edge, limbs over the top and along the foot, and its leaves.
    bark, _, _ = bsdf("bark", "#1A0E12", rough=0.8)
    limbs = [[(5.0, -2.6, -0.6), (4.2, -2.5, 0.9), (4.35, -2.4, 2.4), (3.5, -2.3, 3.6), (2.2, -2.4, 4.25), (0.7, -2.6, 4.45), (-0.6, -2.8, 4.3)], [(4.35, -2.4, 2.4), (3.5, -2.9, 2.5), (2.95, -3.1, 2.2)], [(4.2, -2.5, 0.6), (3.3, -3.2, 0.35), (2.2, -3.5, 0.1), (1.1, -3.6, 0.0)], [(3.5, -2.3, 3.6), (3.0, -2.8, 3.3), (2.5, -3.0, 3.2)]]
    reds = ("#C8060E", "#E81A12", "#FF3A18", "#8A0414")
    lm = []
    for i, c in enumerate(reds):
        q, _, qp = bsdf(f"leaf{i}", c, rough=0.45, coat=0.3, emit=c, emit_k=0.24 if sun else 0.05)
        lm.append(q)
    me = prism(_leaf(), -0.012, 0.012, lm[0]).data
    for ob in [o for o in bpy.data.objects if o.data == me]:
        bpy.data.objects.remove(ob)
    v = np.array([q.co[:] for q in me.vertices])
    v[:, 2] += -0.16 * (v[:, 0] ** 2) + 0.10 * np.sin(v[:, 1] * 2.0)
    me.vertices.foreach_set("co", v.ravel())
    for li, pts in enumerate(limbs):
        q = [Vector(p) + Vector((-1.35, 0, -0.45 if li != 2 else 0.05)) for p in (pts[:-1] if li == 0 else pts)]
        fine = [q[i].lerp(q[i + 1], t) for i in range(len(q) - 1) for t in np.linspace(0, 1, 8, endpoint=False)] + [q[-1]]
        fine = [p + Vector((rng.normal(), 0, rng.normal())) * 0.035 for p in fine]
        wire(fine, 0.17 if li == 0 else 0.07, bark, radii=np.linspace(1, 0.14, len(fine)), res=3)
        for i, p in enumerate(fine):
            if li == 0 and i < 18:
                continue
            for _ in range(11 if li != 2 else 9):
                c = p + Vector((rng.normal() * 0.33, rng.normal() * 0.4, rng.normal() * 0.24 - 0.05))
                put(me, c, rng.uniform(0.13, 0.27), (rng.uniform(0.5, 2.2), rng.normal() * 0.6, rng.uniform(0, math.tau)), lm[int(rng.choice(4, p=(0.35, 0.33, 0.2, 0.12)))])
    # Loose leaves on the wind, out over the valley.
    air = lamp("air", "#FF2A12", 1.5, 0.35, glass="#FF3A1A") if layer == "leaves" else lm[1]
    for x, y, zz, s in ((-1.5, -3, 3.5, 0.17), (-2.5, -3, 2.3, 0.13), (-0.9, -4, 1.2, 0.2), (-3.6, -3, 3.4, 0.12), (-2.0, -5, 0.5, 0.2), (0.1, -4, 2.9, 0.15), (-4.6, -4, 1.5, 0.12), (-3.2, -5, 0.2, 0.14), (-0.3, -5, 0.3, 0.2)):
        put(me, (x, y, zz), s, (rng.uniform(0.8, 2.0), rng.uniform(-0.8, 0.8), rng.uniform(0, 6)), air)
    area((-5, -7, 6), (0.5, 0, 2), 640, 2.4, "#C4BCFF")
    area((3.5, 5.5, 5.5), (0.8, -1, 1.8), 900 if sun else 160, 3.0, "#FF6A34")
    if sun:
        area((-4.0, 5.0, 3.0), (0.8, 0, 1.0), 350, 2.0, "#FF4A28")


PLACES = {
    "card-art.lava": (lava, ["crater", "a", "b", "c"]),
    "card-art.neon-city": (city, ["glass", "a", "b", "c"]),
    "card-art.maple-dusk": (maple, ["sun", "lamps", "leaves"]),
}
PLACE_GRADE = {"card-art.lava": (1.25,), "card-art.neon-city": (1.35,), "card-art.maple-dusk": (1.25,)}
