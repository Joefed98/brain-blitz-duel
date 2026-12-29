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
from shop_kit import fbm, halo_wall, near, ridged, area, ball, box, bsdf, bump, cam, cyl, grid_mesh, hexc, lamp, lathe, link, lobes, mth, noise, off, point, pos_sep, prism, put, ramp, spot, voronoi, wire
from shop_scenes import attr, paint, pool, sky, swarm


# ================================================================================================= Lava


def lava(layer=None):
    """Lava (shop): the mountain at the height of its eruption. A craggy cone of black rock, molten stone thrown from
    the crater, rivers that split round its spurs and meet again at the viewer's feet, and an ash sky lit from below.
    Layers: "crater" (the fountain and its light on the cloud), "a", "b", "c": the channels' upper, middle and lower
    runs, so the heat travels down to the front."""
    lobes("#030102", [((0.2, 1.0, 0.25), 5.0, "#3A0C04", 0.7), ((-0.6, -0.5, 0.7), 8.0, "#4A2A1C", 0.5)])
    cam((-1.4, -15.0, 5.4), (0.2, 0, 1.75), lens=24, at=(232, 49))
    crater = layer == "crater"
    rng = np.random.default_rng(9)
    n = 640
    gx, gy = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    X = 0.4 + np.sign(gx) * np.abs(gx) ** 1.4 * 14
    Y = -2.4 + np.sign(gy) * np.abs(gy) ** 1.4 * 9.5
    R = np.hypot(X, Y)
    A = np.arctan2(Y, X)
    H = 4.0
    # Spurs run downhill from the lip; between them, gullies; all of it broken rock.
    warp = fbm(X, Y, 3, 4, 0.5) * 0.9
    cone = H * np.clip(1 - R / 7.8, 0, 1) ** 1.36
    spur = ridged((A + warp * 0.35) * 2.1, R * 0.22, 21, 4, 1.0)
    crag = ridged(X + warp, Y, 33, 7, 0.42)
    body = np.clip(R / 1.1, 0, 1) * np.clip(1.15 - R / 7.5, 0, 1)
    pit = np.exp(-((R / 0.5) ** 4)) * 1.0
    # Low broken ground in front, rising to dark rocks either side of the river.
    front = np.clip((-Y - 3.2) / 3.0, 0, 1)
    runs = [
        ([(-0.10, -0.45), (-0.25, -1.2), (0.10, -1.9), (0.55, -2.7), (0.30, -3.6), (-0.35, -4.4), (-0.15, -5.3), (0.55, -6.2), (0.25, -7.4), (-0.6, -9.0), (-0.9, -12)], 0.12, 0.60),
        ([(0.36, -0.36), (0.85, -0.95), (1.25, -1.7), (1.05, -2.5), (1.75, -3.3), (2.4, -4.2), (2.0, -5.2), (0.55, -6.2)], 0.085, 0.22),
        ([(-0.42, -0.26), (-0.95, -0.8), (-1.2, -1.6), (-1.75, -2.4), (-1.55, -3.3), (-2.3, -4.2), (-2.1, -5.3), (-0.9, -6.6), (0.25, -7.4)], 0.075, 0.20),
        ([(0.10, -1.9), (-0.5, -2.7), (-0.65, -3.5), (-0.35, -4.4)], 0.05, 0.10),
        ([(1.05, -2.5), (0.75, -3.2), (1.0, -4.0), (0.6, -4.8), (-0.15, -5.3)], 0.045, 0.10),
        ([(-1.75, -2.4), (-2.6, -3.1), (-3.0, -4.0), (-3.7, -4.9)], 0.045, 0.06),
        ([(2.4, -4.2), (3.3, -4.9), (3.5, -6.0), (4.4, -7.0)], 0.06, 0.14),
    ]
    hot, down, carve = np.zeros_like(X), np.zeros_like(X), np.zeros_like(X)
    wob = fbm(X, Y, 5, 5, 1.5) * 0.30
    meander = fbm(X, Y, 15, 3, 0.7) * 0.22
    # One incandescent channel cuts across the spurs. Narrow tributaries fade into the crust.
    runs[0] = ([(-0.10, -0.45), (-0.6, -1.5), (0.85, -2.8), (0.55, -3.5),
                (-1.35, -4.65), (-1.5, -5.1), (0.55, -6.2), (0.85, -6.8),
                (-1.4, -8.1), (-2.9, -9.0), (-3.5, -12)], 0.16, 0.73)
    for i, (pts, w0, w1) in enumerate(runs):
        if i:
            w0, w1 = 0.60 * w0, 0.47 * w1
        d, s = near(X + meander, Y, pts)
        w = w0 + (w1 - w0) * np.clip(s / 9, 0, 1) ** 1.3
        q = np.clip(1.3 - (d + wob * (0.4 + w)) / w, 0, 1)
        down = np.where(q > hot, -Y, down)
        hot = np.maximum(hot, q)
        carve = np.maximum(carve, np.exp(-((d / (w * 2.0)) ** 2)))
    rough_ = (spur - 0.40) * 2.1 * body + (crag - 0.30) * (1.0 + 0.9 * front) + (ridged(X * 1.3 + warp, Y, 51, 6, 1.1) - 0.3) * 0.42
    foothills = front * np.clip((np.abs(X) - 1.7) / 3, 0, 1) * (1.1 + crag)
    Z = cone + foothills + rough_ * (1 - 0.92 * carve) - 0.20 * carve - pit
    hot = np.maximum(hot, np.exp(-((R / 0.5) ** 4)))
    m, nt, p = bsdf("mountain", "#382437", rough=0.5, spec=0.6)
    ob = grid_mesh("mountain", X, Y, Z, m)
    paint(ob, "hot", hot)
    paint(ob, "down", down)
    pos, _ = pos_sep(nt)
    bump(nt, p, noise(nt, pos, 4.5, 10.0, 0.68), 1.0, 0.14)
    HOT, DOWN = attr(nt, "hot"), attr(nt, "down")
    crust = voronoi(nt, pos, 3.6, "DISTANCE_TO_EDGE")
    plate = mth(nt, "MULTIPLY", mth(nt, "MINIMUM", mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", crust, 0.035), 0.0), 12.0), 1.0), mth(nt, "MINIMUM", mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", DOWN, 3.0), 0.0), 0.28), 0.9))
    heat = mth(nt, "MULTIPLY", mth(nt, "POWER", HOT, 0.8), mth(nt, "SUBTRACT", 1.0, plate))
    zones = {"a": (-1.0, 2.6), "b": (2.6, 5.0), "c": (5.0, 30.0)}
    k = heat
    if layer in zones:
        lo, hi = zones[layer]
        up = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "ADD", mth(nt, "SUBTRACT", DOWN, lo), 0.5), 0.0), 1.0)
        dn = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "ADD", mth(nt, "SUBTRACT", hi, DOWN), 0.5), 0.0), 1.0)
        k = mth(nt, "MULTIPLY", heat, mth(nt, "MULTIPLY", up, dn))
    nt.links.new(ramp(nt, [(0.0, "#200200"), (0.25, "#C81000"), (0.6, "#FF4600"), (0.85, "#FF8A08"), (1.0, "#FFC840")], heat), p.inputs["Emission Color"])
    nt.links.new(mth(nt, "MULTIPLY", k, 3.6 if layer in zones else 0.25), p.inputs["Emission Strength"])
    if layer in zones:
        for x, y, z, e in {"a": [(-0.1, -1.2, 3.4, 40), (0.9, -1.3, 3.0, 26), (-1.0, -1.4, 2.7, 22)], "b": [(0.2, -3.6, 1.6, 60), (1.7, -3.4, 1.6, 34), (-1.7, -3.6, 1.3, 30)], "c": [(0.3, -6.2, 0.5, 90), (-0.4, -8.2, 0.5, 60), (2.6, -5.2, 0.8, 30), (-2.2, -5.4, 0.8, 26)]}[layer]:
            point((x, y - 0.4, z + 0.45), e, "#FF5208", 0.35)
    # The fountain: threads of molten rock thrown up and over, each ending in a clot; a bright throat.
    fire = {c: (lamp(f"fire{i}", c, k) if crater else off(f"fire{i}", c)) for i, (c, k) in enumerate((("#FF8C20", 2.4), ("#FF6408", 3.4), ("#FF2C04", 2.6)))}
    keys = list(fire)
    if crater:
        cs, rs = [], []
        for i in range(210):
            a = rng.uniform(0, math.tau)
            out = rng.uniform(0.05, 1.0) ** 0.8
            v = Vector((math.cos(a) * 2.6 * out, math.sin(a) * 0.8 * out, rng.uniform(2.0, 4.6) * (1.12 - 0.45 * out)))
            t1 = rng.uniform(0.35, 1.25) * v.z / 5.0
            t0 = max(0.0, t1 - rng.uniform(0.2, 0.6))
            pts = [Vector((v.x * q, v.y * q, H - 0.5 + v.z * q - 2.5 * q * q)) for q in np.linspace(t0, t1, 12)]
            wire(pts, rng.uniform(0.008, 0.028), fire[keys[min(2, int(t1 * 1.7))]], radii=np.linspace(0.2, 1.3, 12), res=1)
            cs.append(tuple(pts[-1]))
            rs.append(rng.uniform(0.014, 0.045))
        swarm(cs, rs, fire[keys[0]], sub=2)
        q = rng.normal(size=(520, 3)) * np.array([2.1, 0.9, 1.0]) + np.array([0, 0, H + 0.9])
        swarm(q, rng.uniform(0.005, 0.018, 520), fire[keys[1]])
        lathe([(0.0, H + 1.3), (0.04, H + 0.9), (0.12, H + 0.3), (0.30, H - 0.3), (0.46, H - 0.8)], fire[keys[0]], seg=32)
        point((0, -0.9, H + 0.7), 700, "#FF6A18", 0.03)
        point((0.2, 0.2, H + 1.6), 1500, "#FF4A10", 0.03)
        for x, z in ((-2.4, H - 0.6), (2.8, H - 0.8), (4.8, H - 0.2)):  # under the ash, so it glows from below
            point((x, 1.6, z), 150, "#FF5A18", 0.5)
    halo_wall(9.5, (0.1, H + 0.6), 3.0, "#C82800", 0.6 if crater else 0.2, 0.35, 3.0, 2.2, core="#FF8018")
    # The ash sky: billows of cloud banked behind the mountain, the fire showing in their undersides.
    sky(26, [(0.0, "#050103"), (0.35, "#3A0C08"), (0.68, "#A82A08"), (1.0, "#FF7A18")], 0.13, 0.28, 3.2, 1.3 if crater else 0.45, -12, 1, 2.2, 2.0)
    ash, ant, ap = bsdf("ash", "#2E1A16", rough=1.0, spec=0.05)
    bump(ant, ap, noise(ant, pos_sep(ant)[0], 2.4, 8.0, 0.62), 1.0, 0.4)
    for i in range(46):
        t = rng.uniform(0, 1) ** 0.8
        s = 0.40 + 1.0 * t
        sd = -1 if i % 4 == 0 else 1
        c = Vector((0.2 + sd * (1.4 + 4.2 * t) + rng.normal() * 0.4, 2.8 + 1.6 * t, H - 0.2 + 1.1 * t + rng.normal() * 0.45))
        b = ball(c, s, ash, seg=48)
        tx = bpy.data.textures.new("puff", "CLOUDS")
        tx.noise_scale = 0.5 * s
        tx.noise_depth = 5
        d = b.modifiers.new("puff", "DISPLACE")
        d.texture, d.strength, d.texture_coords = tx, 0.6 * s, "GLOBAL"
    area((-7, 2.0, 6.0), (0, -2.5, 0.8), 980, 1.0, "#8977AC")
    area((8, 3.5, 5.5), (0.5, -1.5, 1.0), 2600, 1.2, "#FF4A18")


# ================================================================================================= Neon City


def _tower(x, y, w, d, h, rot, mats, rng, crown):
    """A tower: a shaft of lit floors, setbacks, a roof cut on the slant, and a blade of light up one corner."""
    face, edge, body = mats
    M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, "Z")
    parts = [(0.0, h, 1.0)]
    if rng.random() < 0.5:
        k = rng.uniform(0.55, 0.8)
        parts = [(0.0, h * k, 1.0), (h * k, h, rng.uniform(0.6, 0.78))]
    for j, (z0, z1, s) in enumerate(parts):
        a, b = w * s / 2, d * s / 2
        top = crown * w if j == len(parts) - 1 else 0.0  # the slant
        zl, zr = z1 - max(top, 0), z1 - max(-top, 0)
        v = [(-a, -b, z0), (a, -b, z0), (a, b, z0), (-a, b, z0), (-a, -b, zl), (a, -b, zr), (a, b, zr), (-a, b, zl)]
        f = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)]
        ob = K.meshw("tower", v, f, mats=[face, body], fmat=[0, 0, 0, 0, 1])
        ob.matrix_world = M
        at = ob.data.attributes.new("bay", "FLOAT_VECTOR", "CORNER")
        vals = []
        o = rng.integers(0, 400)
        for q in f:
            for i in q:
                X_, Y_, Z_ = v[i]
                vals += [(X_ if q in (f[0], f[2]) else Y_ + 7) / 0.072 + o, Z_ / 0.098, Z_ / 3.4]
        at.data.foreach_set("vector", np.asarray(vals, np.float32))
        if rng.random() < 0.75:
            sx = 1 if rng.random() < 0.5 else -1
            wire([M @ Vector((sx * a, -b, z0)), M @ Vector((sx * a, -b, zr if sx > 0 else zl))], 0.016, edge, res=1)
        if top:
            wire([M @ Vector((-a, -b, zl)), M @ Vector((a, -b, zr))], 0.018, edge, res=1)
    if rng.random() < 0.45:
        a = M @ Vector((0, 0, h - abs(crown) * w / 2))
        wire([a, a + Vector((0, 0, rng.uniform(0.4, 0.9)))], 0.014, body, res=1)


def city(layer=None):
    """Neon City (shop): towers of lit floors packed shoulder to shoulder in violet, turquoise and pink, searchlights
    and haze behind them, and an expressway of pure light that sweeps out from under the viewer and up into town. Wet
    ground doubles it all. Layers: "glass" (windows and edges), "a", "b", "c": the road's light, near to far."""
    glass = layer == "glass"
    lobes("#020108", [((0.5, 1.0, 0.1), 14.0, "#7A1CA8", 1.0), ((-0.5, 0.8, 0.1), 14.0, "#0C1048", 0.6), ((0.0, -0.3, 1.0), 6.0, "#2C2C68", 0.6)])
    cam((-2.6, -13.4, 2.7), (0.5, 0, 2.45), lens=34.5, at=(233, 57))
    rng = np.random.default_rng(22)
    sets = []
    for i, (body, ls, e) in enumerate((("#120E38", ("#5A28FF", "#A848FF", "#FF9CF0"), "#A03CFF"), ("#08183C", ("#0878E8", "#10B8FF", "#B0F4FF"), "#00C8FF"), ("#260A34", ("#C818A0", "#FF3CB4", "#FFC0EC"), "#FF1C9C"), ("#0E1040", ("#3038FF", "#7A5CFF", "#8CD8FF"), "#5A6CFF"))):
        sets.append((_facade(f"face{i}", body, ls, 1.0 if glass else 0.10, i * 3.1 + 1), lamp("e" + e, e, 3.2) if glass else off("e" + e, e), bsdf(f"b{i}", body, 0.6, 0.25)[0]))
    V, C, P_, B_ = 0, 1, 2, 3
    front = [(-1.75, 1.6, 0.8, 0.8, 3.1, C, 0.3), (-0.80, 2.2, 0.85, 0.85, 4.3, V, -0.5), (0.15, 2.8, 0.8, 0.8, 5.0, C, 0.7), (1.05, 2.6, 0.95, 0.95, 6.4, P_, -0.9), (2.0, 2.2, 0.75, 0.8, 4.4, V, 0.4), (2.85, 1.2, 0.9, 0.9, 4.9, C, -0.6), (3.8, 0.9, 0.9, 0.9, 3.9, P_, 0.5),
             (4.7, 0.6, 1.0, 1.0, 5.0, V, -0.4), (-2.6, 2.4, 0.7, 0.7, 2.3, V, 0.0), (-3.3, 3.2, 0.7, 0.7, 1.8, C, 0.4), (3.3, 3.6, 1.0, 1.0, 5.9, B_, 0.5), (1.9, 4.6, 1.0, 1.0, 5.4, C, 0.3), (-0.3, 4.4, 1.0, 1.0, 4.9, P_, 0.4), (-1.6, 4.4, 0.9, 0.9, 3.7, B_, -0.4),
             (0.7, 4.9, 0.9, 0.9, 5.6, B_, 0.0), (5.4, 2.8, 1.0, 1.0, 4.4, C, 0.0), (-0.1, 1.2, 0.5, 0.5, 2.1, P_, 0.0), (2.3, 1.0, 0.45, 0.5, 2.4, B_, 0.6), (-1.2, 0.9, 0.45, 0.45, 1.5, B_, 0.0)]
    for x, y, w, d, h, s, c in front:
        _tower(x, y, w, d, h, rng.uniform(-0.45, 0.05), sets[s], rng, c)
    for i in range(80):  # the city beyond, falling away to the left
        x = rng.uniform(-13, 9)
        h = (1.0 + 3.4 * rng.random()) * (0.22 + 0.78 * min(1, max(0, (x + 8) / 8)))
        _tower(x, rng.uniform(7, 15), rng.uniform(0.6, 0.95), 0.8, h, 0, sets[int(rng.integers(0, 4))], rng, float(rng.choice((0, 0, 0.4, -0.4))))
    # The expressway: a deck on piers, rails and lanes of light, wide where it passes under the viewer.
    P = [(-9.5, -5.6, 0.05), (-6.4, -5.3, 0.08), (-3.4, -4.8, 0.14), (-0.6, -4.1, 0.26), (1.15, -3.1, 0.46), (1.2, -2.0, 0.70), (-0.1, -1.2, 0.92), (-1.1, -0.4, 1.12), (-0.5, 0.45, 1.32), (1.2, 0.45, 1.5), (3.4, -0.2, 1.66), (6.4, -0.9, 1.8)]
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
    wide = 0.56
    prof = [(-wide, 0.0), (-wide, 0.13), (-wide + 0.05, 0.13), (-wide + 0.05, 0.02), (wide - 0.05, 0.02), (wide - 0.05, 0.13), (wide, 0.13), (wide, 0.0), (0.3, -0.13), (-0.3, -0.13)]
    X = np.stack([cu[:, 0] + side[:, 0] * a for a, _ in prof], 1)
    Yy = np.stack([cu[:, 1] + side[:, 1] * a for a, _ in prof], 1)
    Zz = np.stack([cu[:, 2] + b for _, b in prof], 1)
    deck, _, _ = bsdf("deck", "#1C1036", 0.5, 0.18, coat=1.0)
    grid_mesh("road", X, Yy, Zz, deck, smooth=False, wrap_u=True)
    for i in range(70, len(cu) - 4, 15):
        cyl((cu[i, 0], cu[i, 1], cu[i, 2] / 2 - 0.2), 0.08, cu[i, 2] + 0.2, deck, seg=20)
    zones = {"a": (0.0, 0.40), "b": (0.40, 0.68), "c": (0.68, 1.01)}
    dark = off("rail", "#FF1090")
    lanes = [(-wide + 0.02, 0.026, 0.15, "#FF0E90", 4.2), (wide - 0.02, 0.026, 0.15, "#FF0E90", 4.2)]
    lr = np.random.default_rng(8)
    for a in np.linspace(-0.50, 0.50, 17):  # the traffic's trails
        lanes.append((a + lr.normal() * 0.012, lr.uniform(0.004, 0.013), 0.05 + lr.uniform(0, 0.05), str(lr.choice(("#FF1C9C", "#FF5CC8", "#FFA8E4", "#C83CFF", "#FF2A80"))), lr.uniform(1.2, 3.4)))
    for z, (lo, hi) in zones.items():
        sel = np.nonzero((L >= lo - 0.006) & (L <= hi))[0]
        on = layer == z
        for j, (a, r, zz, c, k) in enumerate(lanes):
            wire([cu[i] + side[i] * a + np.array([0, 0, zz]) for i in sel], r, lamp(f"rail{j}", c, k) if on else dark, res=1)
        if on:
            for i in sel[4::14]:
                point(Vector(cu[i]) + Vector((0, 0, 0.35)), 14, "#FF2AA0", 0.25)
    pool(-0.02, "#04030E", 0.10, 0.28, 3.4)
    sky(40, [(0.0, "#04021A"), (0.5, "#220A5A"), (1.0, "#7A1CB0")], 0.05, 0.36, 3.2, 0.8 if glass else 0.3, -26, 14, 0.9, 1.0)
    halo_wall(17, (1.8, 1.6), 4.6, "#6A10C8", 1.2 if glass else 0.15, 0.85, 5.0, 1.4, core="#FF2CC0")
    halo_wall(6.2, (1.2, 0.6), 2.6, "#B0108C", 0.30 if glass else 0.0, 0.0, core="#FF4CC0")
    area((-6, -7, 7), (0, 0, 2), 160, 3.0, "#9C9CFF")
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
    cam((-2.2, -13.5, 1.5), (0.4, 0, 2.15), lens=32, at=(236, 40))
    rng = np.random.default_rng(31)
    disc, dnt, dp = bsdf("sun", "#3A0A0A", rough=1.0, spec=0.0, emit="#FF3414", emit_k=1.0)
    _, sep = pos_sep(dnt)
    h = mth(dnt, "DIVIDE", sep.outputs[2], 8.0)
    dnt.links.new(ramp(dnt, [(0.0, "#80041C"), (0.35, "#C80814"), (0.8, "#F02410"), (1.0, "#FF3414")], h), dp.inputs["Emission Color"])
    # Long bars of cloud across its face, thicker towards the hills.
    band = dnt.nodes.new("ShaderNodeCombineXYZ")
    dnt.links.new(mth(dnt, "MULTIPLY", sep.outputs[0], 0.10), band.inputs[0])
    dnt.links.new(mth(dnt, "MULTIPLY", sep.outputs[2], 1.0), band.inputs[2])
    streak = noise(dnt, band.outputs[0], 1.5, 6.0, 0.6, 0.4)
    clouds = mth(dnt, "MINIMUM", mth(dnt, "MAXIMUM", mth(dnt, "MULTIPLY", mth(dnt, "SUBTRACT", mth(dnt, "SUBTRACT", streak, mth(dnt, "MULTIPLY", h, 0.10)), 0.47), 9.0), 0.0), 0.82)
    dnt.links.new(mth(dnt, "MULTIPLY", mth(dnt, "SUBTRACT", 1.0, clouds), 0.68 if sun else 0.14), dp.inputs["Emission Strength"])
    if sun:
        studio._glow(disc, "#FF2010", 0.12)
    halo_wall(27, (3.0, 5.0), 9.0, "#8A1420", 0.55 if sun else 0.08, 0.0, core="#D82A18")
    cyl((2.5, 24, 3.8), 6.6, 0.05, disc, (math.pi / 2, 0, 0), 160)
    # The hills, one behind another, each paler with the mist in front of it.
    for i, (y, z, a, c) in enumerate(((20, 0.3, 2.6, "#3A1430"), (15, -0.2, 2.0, "#240F2C"), (10, -0.6, 1.6, "#150B22"), (6, -1.0, 1.1, "#0B0818"))):
        xs = np.linspace(-26, 22, 260)
        zz = z + a * (0.5 + fbm(xs, np.full_like(xs, i * 7.0), 40 + i, 6, 0.16) * 1.5)
        hm, _, hp = bsdf(f"hill{i}", c, rough=1.0, spec=0.0, emit=c, emit_k=0.90 if sun else 0.35)
        prism([(xs[0], -8), (xs[-1], -8)] + list(zip(xs, zz))[::-1], 0, 0.2, hm, loc=(0, y, 0), rot=(math.pi / 2, 0, 0))
    # The rock it stands on.
    n = 150
    a = np.linspace(0, math.tau, n, endpoint=False)
    zl = np.linspace(-5.0, 0.55, 60)
    AA, ZZ = np.meshgrid(a, zl)
    rr = 1.18 + (0.55 - ZZ) * 0.13 + fbm(AA * 3.0, ZZ * 0.9, 8, 6, 0.9) * 0.75 * np.clip((0.75 - ZZ), 0, 1)
    rr = np.concatenate([rr, rr[-1:] * 0.6, rr[-1:] * 0.01])
    ZZ = np.concatenate([ZZ, ZZ[-1:] + 0.05, ZZ[-1:] + 0.06])
    AA = np.concatenate([AA, AA[-1:], AA[-1:]])
    rk, rnt, rp = bsdf("rock", "#3C3448", rough=0.7)
    bump(rnt, rp, noise(rnt, pos_sep(rnt)[0], 3.5, 9.0, 0.65), 0.9, 0.12)
    grid_mesh("rock", 0.92 + rr * 1.05 * np.cos(AA), 0.6 + rr * np.sin(AA), ZZ, rk, wrap_u=True)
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
    M = Matrix.Translation((0.55, 0.2, 0.62)) @ Matrix.Rotation(math.radians(24), 4, "Z") @ Matrix.Scale(0.48, 4)
    for ob in set(bpy.context.scene.collection.all_objects) - before:
        ob.matrix_world = M @ ob.matrix_world
    if layer == "lamps":
        for zz in (0.95, 1.95, 2.8):
            point((0.6, -1.25, zz), 7, "#FF9A30", 0.2)
    # The maple: a trunk from the right edge, limbs over the top and along the foot, and its leaves.
    bark, knt, kp = bsdf("bark", "#2A161A", rough=0.75)
    bump(knt, kp, noise(knt, pos_sep(knt)[0], 6.0, 8.0, 0.65), 1.0, 0.08)
    limbs = [[(5.0, -2.6, -0.6), (4.2, -2.5, 0.9), (4.35, -2.4, 2.4), (3.5, -2.3, 3.6), (2.2, -2.4, 4.25), (0.7, -2.6, 4.45), (-0.6, -2.8, 4.3)], [(4.35, -2.4, 2.4), (3.5, -2.9, 2.5), (2.95, -3.1, 2.2)], [(4.2, -2.5, 0.6), (3.3, -3.2, 0.35), (2.2, -3.5, 0.1), (1.1, -3.6, 0.0)], [(3.5, -2.3, 3.6), (3.0, -2.8, 3.3), (2.5, -3.0, 3.2)]]
    reds = ("#D8080E", "#F02014", "#FF5220", "#9A0614")
    lm = []
    for i, c in enumerate(reds):
        q, _, qp = bsdf(f"leaf{i}", c, rough=0.45, coat=0.3, emit=c, emit_k=0.32 if sun else 0.10)
        lm.append(q)
    me = prism(_leaf(), -0.012, 0.012, lm[0]).data
    for ob in [o for o in bpy.data.objects if o.data == me]:
        bpy.data.objects.remove(ob)
    v = np.array([q.co[:] for q in me.vertices])
    v[:, 2] += -0.16 * (v[:, 0] ** 2) + 0.10 * np.sin(v[:, 1] * 2.0)
    me.vertices.foreach_set("co", v.ravel())
    for li, pts in enumerate(limbs):
        q = [Vector(p) + Vector((-1.78, 0, -0.19 if li != 2 else -0.10)) for p in (pts[:-1] if li == 0 else pts)]
        fine = [q[i].lerp(q[i + 1], t) for i in range(len(q) - 1) for t in np.linspace(0, 1, 8, endpoint=False)] + [q[-1]]
        fine = [p + Vector((rng.normal(), 0, rng.normal())) * 0.035 for p in fine]
        wire(fine, 0.34 if li == 0 else 0.08, bark, radii=np.linspace(1, 0.14, len(fine)), res=3)
        for i, p in enumerate(fine):
            if li == 0 and i < 18:
                continue
            for _ in range(8 if li != 2 else 7):
                c = p + Vector((rng.normal() * 0.33, rng.normal() * 0.4, rng.normal() * 0.24 - 0.05))
                put(me, c, rng.uniform(0.13, 0.26), (rng.uniform(0.5, 2.2), rng.normal() * 0.6, rng.uniform(0, math.tau)), lm[int(rng.choice(4, p=(0.35, 0.33, 0.2, 0.12)))])
    # Loose leaves on the wind, out over the valley.
    air = lamp("air", "#FF2A12", 1.5, 0.35, glass="#FF3A1A") if layer == "leaves" else lm[1]
    for x, y, zz, s in ((-1.5, -3, 3.5, 0.17), (-2.5, -3, 2.3, 0.13), (-0.9, -4, 1.2, 0.2), (-3.6, -3, 3.4, 0.12), (-2.0, -5, 0.5, 0.2), (0.1, -4, 2.9, 0.15), (-4.6, -4, 1.5, 0.12), (-3.2, -5, 0.2, 0.14), (-0.3, -5, 0.3, 0.2)):
        put(me, (x, y, zz), s, (rng.uniform(0.8, 2.0), rng.uniform(-0.8, 0.8), rng.uniform(0, 6)), air)
    area((-5, -7, 6), (0.5, 0, 1.2), 1100, 1.6, "#A8A0F0")
    area((3.5, 5.5, 5.5), (0.8, -1, 1.8), 1500 if sun else 160, 3.0, "#FF6A34")
    area((1.0, -9, 5.5), (2.6, -2.4, 2.4), 230, 1.5, "#FFB48A")  # on the maple, from the front
    if sun:
        area((-4.0, 5.0, 3.0), (0.8, 0, 1.0), 350, 2.0, "#FF4A28")


def _facade(name, body, lights, k, seed):
    """Glass and steel with its floors lit: rows of windows worked out in the material, each bay its own brightness,
    whole floors dark, a wash of the street's colour climbing from the foot."""
    m, nt, p = bsdf(name, body, 0.7, 0.14, coat=1.0)
    tc = nt.nodes.new("ShaderNodeAttribute")
    tc.attribute_name = "bay"
    s = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Vector"], s.inputs[0])
    U, V, T = s.outputs[0], s.outputs[1], s.outputs[2]
    fu, fv = mth(nt, "FRACT", U), mth(nt, "FRACT", V)
    pane = mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", mth(nt, "GREATER_THAN", fu, 0.10), mth(nt, "LESS_THAN", fu, 0.92)), mth(nt, "MULTIPLY", mth(nt, "GREATER_THAN", fv, 0.24), mth(nt, "LESS_THAN", fv, 0.80)))
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(mth(nt, "FLOOR", mth(nt, "DIVIDE", U, 4.0)), comb.inputs[0])  # offices, not single windows
    nt.links.new(mth(nt, "FLOOR", V), comb.inputs[1])
    comb.inputs[2].default_value = seed
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise")
    nt.links.new(comb.outputs[0], wn.inputs["Vector"])
    row = nt.nodes.new("ShaderNodeTexWhiteNoise")
    row.noise_dimensions = "1D"
    nt.links.new(mth(nt, "ADD", mth(nt, "FLOOR", V), seed * 7.3), row.inputs["W"])
    lit_ = mth(nt, "MULTIPLY", mth(nt, "GREATER_THAN", wn.outputs["Value"], 0.42), mth(nt, "MULTIPLY_ADD", mth(nt, "GREATER_THAN", row.outputs["Value"], 0.30), 0.9, 0.1))
    amp = mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", pane, lit_), mth(nt, "POWER", wn.outputs["Value"], 1.3))
    foot = mth(nt, "MULTIPLY", mth(nt, "POWER", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, T), 0.0), 2.0), 0.55)
    nt.links.new(ramp(nt, [(0.0, lights[0]), (0.6, lights[1]), (1.0, lights[2])], wn.outputs["Value"]), p.inputs["Emission Color"])
    x_ = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(pos_sep(nt)[0], x_.inputs[0])
    calm = mth(nt, "MAXIMUM", mth(nt, "MINIMUM", mth(nt, "DIVIDE", mth(nt, "ADD", x_.outputs[0], 6.5), 5.0), 1.0), 0.05)
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", mth(nt, "ADD", mth(nt, "MULTIPLY", amp, 0.85), mth(nt, "MULTIPLY", foot, 1.6)), calm), k), p.inputs["Emission Strength"])
    return m


PLACES = {
    "card-art.lava": (lava, ["crater", "a", "b", "c"]),
    "card-art.neon-city": (city, ["glass", "a", "b", "c"]),
    "card-art.maple-dusk": (maple, ["sun", "lamps", "leaves"]),
}
LOOK = {}  # K.develop's settings, where a scene needs its own
