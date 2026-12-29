"""
The shop art build's frames, part two (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): Bronze, Silver,
Diamond, Neon Circuit, Championship, Season 1 Surge and the new Firebird, on the helpers of shop_frames.py, which lists
and renders them. `layer` names the light that is on; None is the frame with every moving light out.
"""
import math

import bpy
import numpy as np

import shop_frames as S
import shop_kit as K
import shop_shine as shine
import studio
from frame_build import F
from mathutils import Vector
from shop_frames import FOUR, P, at, dim, jewel, ellipse, gem_cut, gem_mat, leaf, meshw, mirror, plaque, prism, rail, rich, strips, turn, wire
from shop_kit import bolt_outline, bsdf, lamp, mth


def swept(path, widths, high, mat, m=6, z=1.0, lift=None, name="swept", t0=0.0):
    """A raised, rounded band along card points, `widths` across it point by point; its length is painted on as "t"
    and its width as "s" (-1 to 1)."""
    p = np.array(path, float)
    tan = np.gradient(p, axis=0)
    tan /= np.maximum(np.linalg.norm(tan, axis=1), 1e-9)[:, None]
    nrm = np.stack([-tan[:, 1], tan[:, 0]], -1)
    w = np.broadcast_to(np.asarray(widths, float), (len(p),))
    s = np.linspace(-1, 1, 2 * m + 1)
    X = p[:, :1] + nrm[:, :1] * s * w[:, None] / 2
    Y = p[:, 1:] + nrm[:, 1:] * s * w[:, None] / 2
    up = np.zeros(len(p)) if lift is None else np.asarray(lift, float)
    Z = z + up[:, None] + np.sqrt(np.maximum(1 - s**2, 0)) * w[:, None] * high
    ob = K.grid_mesh(name, X, -Y, Z, mat)
    for key, v in (("t", np.repeat(np.linspace(t0, 1, len(p))[:, None], len(s), 1)), ("s", np.repeat(s[None], len(p), 0))):
        a = ob.data.attributes.new(key, "FLOAT", "POINT")
        a.data.foreach_set("value", v.astype(np.float32).ravel())
    return ob


def plume(x, y, ang, L, wd, mat, z=2.4, curl=0.6, lift=2.0):
    """A flame-shaped feather: it leaves along `ang` (90 is up) and curls by `curl` radians on its way."""
    n = 26
    t = np.linspace(0, 1, n)
    a = math.radians(ang) + curl * t**1.4 * 1.6
    dx = np.cumsum(np.cos(a)) * L / n
    dy = np.cumsum(np.sin(a)) * L / n
    w = wd * np.sin(np.pi * np.clip(t, 0, 1) ** 0.62) ** 0.9 + 0.10
    return swept(np.stack([x + dx, y - dy], -1), w, 0.26, mat, z=z, lift=lift * t, m=5, name="plume")


def attr(nt, name):
    n = nt.nodes.new("ShaderNodeAttribute")
    n.attribute_name = name
    return n.outputs["Fac"]


def arc(cx, cy, r0, r1, a0, a1, n=30):
    """Card points round a centre, the radius and the angle (90 is up) running from one value to the other."""
    return [(cx + r * math.cos(math.radians(a)), cy - r * math.sin(math.radians(a))) for r, a in zip(np.linspace(r0, r1, n), np.linspace(a0, a1, n))]


# ================================================================================================= Bronze


def bronze(layer=None):
    """Bronze (pass): a machine's casing. A bevelled bronze rail, heavy corner plates bolted on, a checkerboard of
    light and dark metal let into the middle of each long side, and vents cut in the ends with the furnace behind them.
    Layers: "vents" (the fire in the vents and slots)."""
    strips(12000, "#FFE2C4")
    shine.jeweller("#FFF6EC", "#FFC498", "#C86A3C", face=1.5)
    b = shine.metal("bronze", "#7C4A30", "#120603", "#FFDCBC", 0.17, edge=1.4, grain=0.05)
    edge = shine.metal("bronze.edge", "#D89E72", "#28120A", "#FFF0DC", 0.13, edge=1.9, grain=0.05)
    dark = rich("#2C1A12", 0.35, "bronze.dark")
    fire = S.bsdf("fire", "#3A1000", rough=0.3, coat=1.0, emit="#FF5A04", emit_k=5.0)[0] if layer else S.bsdf("fire.off", "#5A1C04", rough=0.3, coat=1.0, emit="#FF5204", emit_k=0.35)[0]
    if layer:  # hotter in some places than others, as embers are
        nt = fire.node_tree
        nt.links.new(K.ramp(nt, [(0.32, "#FF2400"), (0.52, "#FF6A00"), (0.70, "#FFE780")], K.noise(nt, K.pos_sep(nt)[0], 0.22, 4.0)), nt.nodes["Principled BSDF"].inputs["Emission Color"])
    rail([(-4.8, 0.2, 0), (-4.6, 2.2, 0), (-3.6, 3.2, 0), (-2.6, 3.2, 1), (-2.2, 2.0, 1), (1.4, 2.0, 0), (1.8, 2.8, 0), (3.4, 2.8, 0), (4.4, 1.6, 0), (4.6, 0.2, 0)], [b, dark], 5.4)
    # Slots of fire along the long sides.
    for y in (5.4, 106.6):
        for x in (66, 84, 216, 234):
            plaque([(-6.4, -1.3), (6.4, -1.3), (6.4, 1.3), (-6.4, 1.3)], x, y, 1.0, 2.6, fire, 0.3, name="trace")
            for s in (-1, 1):
                plaque([(-1.3, -2.6), (1.3, -2.6), (1.3, 2.6), (-1.3, 2.6)], x + s * 7.6, y, 1.0, 4.4, edge, 0.4, name="trace")
    # The corner plates: an outline with cut shoulders, stepped twice, three bolts.
    for sx, sy in FOUR:
        m = lambda pts: [(p[0] * sx, p[1] * sy) for p in pts]
        x0, y0 = at(sx, sy, 0, 0)
        big = m([(-7, 6), (-1, 9), (30, 8.5), (38, 1), (34, -5.5), (16, -10), (10, -16), (6.5, -34), (0.5, -38), (-8, -30), (-9, 1)])
        top = m([(-4.8, 4.4), (0, 6.6), (27, 6.2), (32.5, 0.8), (30, -3.4), (13, -7.4), (7.4, -13.4), (4.4, -30), (0.4, -33), (-5.6, -27), (-6.4, 0.6)])
        plaque(big, x0, y0, 0.0, 4.2, b, 1.0)
        plaque(top, x0, y0, 4.0, 5.6, edge, 0.7)
        plaque(m([(-1.5, 2.2), (22, 2.4), (24, -0.4), (9, -5.0), (3.4, -10), (1.4, -23), (-2.6, -20)]), x0, y0, 5.4, 6.4, b, 0.35)
        # A window of dark mesh let into each arm, as a machine breathes.
        for hole, (hx, hy), long in (([(0, 0), (13, 0.4), (10, -3.4), (0, -4.2)], (6, 1.6), 0), ([(-1.4, 0), (2.4, -0.4), (1.6, -11), (-1.8, -9.4)], (0.2, -9.4), 1)):
            plaque(m([(x + hx, y + hy) for x, y in hole]), x0, y0, 6.3, 6.6, dark, 0.05)
            for i in range(6 if not long else 5):
                q = [(hx + 0.8 + i * 1.9, hy - 0.4), (hx + 1.6 + i * 1.9, hy - 0.4), (hx + 0.9 + i * 1.7, hy - 3.2), (hx + 0.1 + i * 1.7, hy - 3.2)] if not long else [(hx - 1.4, hy - 1.0 - i * 1.9), (hx + 1.8, hy - 1.6 - i * 1.9), (hx + 1.8, hy - 2.4 - i * 1.9), (hx - 1.4, hy - 1.8 - i * 1.9)]
                plaque(m(q), x0, y0, 6.5, 7.1, fire if i % 2 else edge, 0.1)
        for x, y in ((0.8, 1.2), (21, -0.3), (-0.6, 19)):
            bx, by = at(sx, sy, x, y + 1.0)
            F.disc(bx, by, 2.4, 1.2, dark, z=6.0, bevel=0.2, vertices=32)
            prism([(1.75 * math.cos(a), 1.75 * math.sin(a)) for a in np.arange(6) / 6 * math.tau + 0.3], 6.4, 8.2, edge, 0.3, loc=P(bx, by), name="bolt")
    # The vents in the ends: slats leaning like a grille, fire between.
    for sx in (1, -1):
        cx = 3.0 if sx > 0 else 297.0
        plaque([(-6.6, -22), (6.2, -22), (6.2, 22), (-6.6, 22)] if sx > 0 else [(-6.2, -22), (6.6, -22), (6.6, 22), (-6.2, 22)], cx, 56, 0.0, 2.2, dark, 0.6)
        for k in range(3):
            y = 56 + (k - 1) * 14.6
            lean = 3.4 * sx
            slat = lambda hw, hh: [(-hw, -hh - lean * hw / 6.6), (hw, -hh + lean * hw / 6.6), (hw, hh + lean * hw / 6.6), (-hw, hh - lean * hw / 6.6)]
            plaque(slat(7.4, 6.6), cx, y, 1.6, 5.2, edge if k % 2 else b, 0.8)
            plaque(slat(5.6, 4.8), cx, y, 5.0, 5.9, fire, 0.4)
    # The checkerboard, set in a frame of its own.
    light = rich("#7C8494", 0.22, "check.light")
    for cy, s in ((5.0, 1), (107.0, -1)):
        hw, hh = (33, 8.2) if s > 0 else (27, 6.2)
        o = [(-hw - 7, -hh * s), (hw + 7, -hh * s), (hw, hh * s), (-hw, hh * s)]
        plaque(o, 150, cy, 0.4, 4.0, b, 0.9)
        plaque([(x * 0.93, y * 0.76) for x, y in o], 150, cy, 3.8, 5.0, edge, 0.5)
        plaque([(x * 0.89, y * 0.60) for x, y in o], 150, cy, 4.8, 5.4, dark, 0.1)
        cell = hh * 0.36
        for r in range(3):
            for c in range(-14, 15):
                if (r + c) % 2:
                    continue
                x, y = c * cell * 1.02, (r - 1) * cell
                lim = (hw + 7 * (1 - (y * s + hh) / (2 * hh))) * 0.86
                if abs(x) + cell / 2 < lim:
                    plaque([(-cell / 2, -cell / 2), (cell / 2, -cell / 2), (cell / 2, cell / 2), (-cell / 2, cell / 2)], 150 + x, cy - y, 5.2, 6.2, light, 0.22)


# ================================================================================================= Silver


def silver(layer=None):
    """Silver (pass): a jeweller's rail of three polished steps; at each corner the steps open like the blades of a
    fan, two ways, round a long sapphire, and a taller fan stands over the middle. Layers: "gems" (the sapphires)."""
    strips(5000, "#EAF2FF")
    shine.jeweller("#FFFFFF", "#8CB4FF", "#3C6CD8", face=1.5)
    a = shine.metal("silver", "#D4E0F6", "#141C30", "#FFFFFF", 0.10, edge=1.5, grain=0.04)
    b = shine.metal("silver.deep", "#7084A8", "#080E20", "#E8F2FF", 0.15, edge=1.1, grain=0.04)
    dark = rich("#28324E", 0.3, "silver.dark")
    gem = shine.stone("sapphire", 3.0 if layer else 0.35, "#00083C", "#0430E8", "#2C9CFF", cells=0.36, split=0.5, hot="#D0ECFF", faces=True)
    rail([(-4.8, 0.2, 0), (-4.6, 2.0, 0), (-3.4, 2.0, 1), (-3.0, 3.4, 1), (-1.4, 3.4, 2), (-1.0, 1.8, 2), (0.8, 1.8, 0), (1.2, 4.2, 0), (2.6, 4.2, 1), (3.0, 2.4, 1), (4.4, 2.4, 0), (4.6, 0.2, 0)], [a, b, dark], 5.4)

    def blade(x, y, ang, L, w, z, mat):
        # A blade ground to a ridge: one side takes the light, the other keeps its shade.
        v = [(0, -w * 0.34, 0), (L * 0.84, -w / 2, 0), (L, 0, 0), (L * 0.84, w / 2, 0), (0, w * 0.34, 0), (0, 0, 1.9), (L * 0.80, 0, 1.9)]
        f = [(0, 1, 6, 5), (1, 2, 6), (2, 3, 6), (3, 4, 5, 6)]
        ob = meshw("blade", v, f, mat)
        ob.location, ob.rotation_euler = P(x, y, z), (0, 0, math.radians(ang))
        rib = prism([(0, -w * 0.34 - 0.3), (L * 0.85, -w / 2 - 0.4), (L + 0.6, 0), (L * 0.85, w / 2 + 0.4), (0, w * 0.34 + 0.3)], z - 1.2, z, b if mat is a else a, 0.15, loc=P(x, y), rot=(0, 0, math.radians(ang)), name="rib")
        return ob, rib

    for sx, sy in FOUR:
        x, y = at(sx, sy, 6.5, 6.5)
        for k, (ang, L) in enumerate(((3, 44), (12, 35), (22, 27), (33, 20))):  # out along each rail, over the edge
            blade(*at(sx, sy, 7, 6), turn(sx, sy, ang), L, 8.2, 6.4 - k * 1.3, a if k % 2 == 0 else b)
            blade(*at(sx, sy, 6, 7), turn(sx, sy, -90 - ang), L * 0.76, 8.2, 6.4 - k * 1.3, a if k % 2 == 0 else b)
        for ang, L in ((135, 17), (112, 15.5), (158, 15.5)):
            blade(*at(sx, sy, 7, 7), turn(sx, sy, ang), L, 6.6, 5.0, a if ang == 135 else b)
        blade(*at(sx, sy, 6, 6), turn(sx, sy, -45), 15, 8, 5.4, b)
        gem_cut(x, y, 10.2, 14.5, gem, a, z=8.4, ang=45, corner=0.1, collet=1.28, tall=0.6)
    for cy, s in ((5.4, 1), (106.6, -1)):
        k = 1.0 if s > 0 else 0.72
        for i, (ang, L) in enumerate(((0, 47), (11, 37), (24, 28), (40, 21), (61, 16.5))):
            for q in (ang, 180 - ang):
                blade(150, cy, q * s, L * k, 8.6 * k, 6.6 - i * 0.9, a if i % 2 == 0 else b)
        blade(150, cy, 90 * s, 16.5 * k, 8 * k, 2.6, a)
        if s > 0:
            blade(150, cy, -90, 10.5, 9, 4.6, b)
        kite = lambda q: [(0, 13.5 * q * k), (8.2 * q * k, 5.0 * q * k), (5.4 * q * k, -5.0 * q * k), (0, -11.0 * q * k), (-5.4 * q * k, -5.0 * q * k), (-8.2 * q * k, 5.0 * q * k)]
        prism(kite(1.24), 1.0, 9.2, a, 0.7, loc=P(150, cy), rot=(0, 0, 0 if s > 0 else math.pi), name="collet")
        v = [(*q, 9.2) for q in kite(1.0)] + [(*q, 12.0) for q in kite(0.55)]
        ob = meshw("gem", v, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i)[::-1] for i in range(6)] + [tuple(range(6, 12))[::-1]], gem)
        ob.location, ob.rotation_euler = P(150, cy), (0, 0, 0 if s > 0 else math.pi)


# ================================================================================================= Diamond


def _fire(name, k, glow, deep="#03102C", mid="#1262C4", pale="#8CCBF8"):
    """A white stone's facets: what makes one read as a diamond is that each facet, next to its neighbour, is near black
    or near white. Every face carries its own "fire" (0 to 1); the light a layer adds is the brightest facets' most."""
    m, nt, p = S.bsdf(name, "#FFFFFF", rough=0.04, coat=1.0, coat_rough=0.0, spec=0.6, emit="#FFFFFF", emit_k=0.0, glow=glow)
    f = attr(nt, "fire")
    col = K.ramp(nt, [(0.0, deep), (0.42, mid), (0.72, pale), (0.93, "#F2FAFF"), (1.0, "#FFFFFF")], f)
    nt.links.new(col, p.inputs["Base Color"])
    nt.links.new(col, p.inputs["Emission Color"])
    nt.links.new(K.mth(nt, "MULTIPLY", K.mth(nt, "POWER", f, 2.6), k), p.inputs["Emission Strength"])
    return m


def _facets(ob, fire):
    a = ob.data.attributes.new("fire", "FLOAT", "FACE")
    a.data.foreach_set("value", np.clip(fire, 0, 1).astype(np.float32))
    return ob


def _brilliant(x, y, r, mat, setting, z=3.0, n=8, claws=True, spin=0.0):
    """A round brilliant from above: table, star, bezel and girdle facets, in a collet with claws."""
    F.disc(x, y, r * 1.12, z + 0.3, setting, z=0.4, bevel=0.5, vertices=48)
    v, f, fire = [], [], []
    rings = [(1.0, 0.0, 16, 0.5), (0.80, 0.22 * r, 8, 0.0), (0.54, 0.40 * r, 8, 0.5)]
    idx = []
    for k, h, c, o in rings:
        idx.append(len(v))
        for i in range(c):
            q = spin + (i + o) / c * math.tau
            v.append((k * r * math.cos(q), k * r * math.sin(q), z + h))
    g, m, t = idx
    for i in range(8):
        j = (i + 1) % 8
        a, b, c = g + (2 * i - 1) % 16, g + 2 * i, g + (2 * i + 1) % 16
        f += [(a, b, m + i), (b, c, m + i), (m + i, c, m + j)]
        f += [(m + i, m + j, t + i), (t + (i - 1) % 8, m + i, t + i)]
        fire += [0.30 + 0.35 * (i % 2), 0.92 - 0.5 * (i % 2), 0.12 + 0.2 * (i % 3), 0.50 + 0.4 * ((i * 3) % 2), 0.95 - 0.7 * ((i + 1) % 2)]
    # Through the table, the pavilion's star: eight mains to the point, light and dark about.
    v.append((0, 0, z + 0.40 * r))
    for i in range(8):
        f += [(t + i, t + (i + 1) % 8, len(v) - 1)]
        fire += [(0.06, 0.88, 0.22, 0.98, 0.10, 0.72, 0.30, 1.0)[i]]
    ob = _facets(meshw("brilliant", v, f, mat), np.array(fire))
    ob.location = P(x, y)
    if claws:
        for i in range(4):
            q = math.pi / 4 + i * math.pi / 2
            K.ball(P(x + r * math.cos(q), y - r * math.sin(q), z + 0.12 * r), max(0.5, r * 0.13), setting, seg=16)
    return ob


def diamond(layer=None):
    """Diamond (shop): the rail itself is cut stone. Baguettes stand shoulder to shoulder all the way round between two
    white-gold beads, a fan of longer ones climbs to the crown, and the crown is one great blue-white brilliant. Layers:
    "a", "b", "c": the light in the corner stones, along the rails, and in the crown, so one glint runs corner to crown."""
    strips(5000, "#F2F8FF")
    shine.jeweller("#F6FAFF", "#7CB8FF", "#3C8CFF", face=2.3)
    w = shine.metal("white gold", "#A9B6CE", "#0A1228", "#F2F8FF", 0.16, edge=2.0, grain=0.03)

    def stones(name, k):
        # A deep ice blue, a paler one and a white: the same stone cut from three parcels.
        looks = (("#0C2C5C", "#5C9ED8", "#C8EAFF"), ("#2A4C78", "#98C4E8", "#E8F6FF"), ("#4A668C", "#B8D4EE", "#FAFDFF"))
        return [shine.stone(f"{name}{i}", k, *q, cells=0.42, split=0.42) for i, q in enumerate(looks)]

    zone = {z: stones(z, 1.7 if layer == z else 0.18) for z in "abc"}
    rail([(-4.9, 0.2, 0), (-4.6, 2.4, 0), (-3.9, 3.0, 0), (-3.2, 2.4, 0), (-3.0, 1.0, 0), (3.0, 1.0, 0), (3.2, 2.4, 0), (3.9, 3.0, 0), (4.6, 2.4, 0), (4.9, 0.2, 0)], [w], 5.4)
    rng = np.random.default_rng(38)

    def baguette(x, y, ang, L, wd, mat, z=1.6):
        """A long cut stone: a flat table and four slopes, each its own way."""
        a, b, h = L / 2, wd / 2, wd * 0.42
        i = wd * 0.27
        tilt = rng.uniform(-0.25, 0.25) * h
        v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a + i, -b + i, h + tilt), (a - i, -b + i, h - tilt), (a - i, b - i, h - tilt), (-a + i, b - i, h + tilt)]
        # Under the table the step cut's keel: two long facets and two ends.
        c = max(0.0, a - i - (b - i) * 1.2)
        v += [(-c, 0, h), (c, 0, h)]
        f = [(4, 5, 9, 8), (6, 7, 8, 9), (5, 6, 9), (7, 4, 8), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        up = rng.random() < 0.5
        fire = np.array([0.95, 0.12, 0.62, 0.35, 0.55, 0.30, 0.18, 0.80])
        fire = (fire if up else fire[[1, 0, 3, 2, 6, 7, 4, 5]]) + rng.normal(size=8) * 0.10
        ob = _facets(meshw("baguette", v, f, mat), fire)
        ob.location, ob.rotation_euler = P(x, y, z), (0, 0, math.radians(ang))
        return ob

    # Along the top the baguettes stand up out of the rail, taller and taller towards the crown, each leaning back from it.
    for e in (-1, 1):
        x = 23.0
        while x < 126:
            t = x / 126
            wd = 6.4 + 3.4 * t
            L = 9.5 + 9.0 * t**1.5
            ob = baguette(150 - e * (150 - x - wd / 2), 5.4 - (L - 9.5) * 0.22, 90 + e * 12, L, wd * 0.95, zone["b"][int(rng.choice(3, p=(0.2, 0.45, 0.35)))], z=2.2)
            ob.name = "splinter"
            x += wd
    # The foot is quiet: long, low stones end to end.
    for i in range(12):
        x = 28 + (i + 0.5) * 244 / 12
        if abs(x - 150) > 14:
            baguette(x, 106.6, 0, 19.4, 5.0, zone["b"][int(rng.choice(3, p=(0.3, 0.4, 0.3)))]).name = "splinter"
    for x in (5.4, 294.6):
        for i in range(4):
            baguette(x, 56 + (i - 1.5) * 14.6, 90, 14.0, 5.0, zone["b" if 0 < i < 3 else "a"][int(rng.choice(3, p=(0.3, 0.4, 0.3)))]).name = "splinter"

    def cut_gem(outline, x, y, mat, z, tall, ang=0.0, k=1.0, inner=0.55, lift=(0.0, 0.0), collet=1.16):
        """A coloured stone of any outline: crown facets to a table, the table broken into a star, all of it claw-set."""
        n = len(outline)
        r_ = math.radians(ang)
        prism([(px * k * collet, py * k * collet) for px, py in outline], 0.6, z + 0.8, w, 0.8, loc=P(x, y), rot=(0, 0, r_), name="collet")
        v = [(px * k, py * k, z + 0.6) for px, py in outline]
        mid = [((outline[i][0] + outline[(i + 1) % n][0]) / 2, (outline[i][1] + outline[(i + 1) % n][1]) / 2) for i in range(n)]
        v += [(px * k * inner + lift[0], py * k * inner + lift[1], z + tall) for px, py in mid]
        v.append((lift[0], lift[1], z + tall))
        f, fire = [], []
        for i in range(n):
            j = (i + 1) % n
            f += [(i, j, n + i), (n + i, j, n + j), (n + i, n + j, 2 * n)]
            fire += [(0.62, 0.30, 0.80, 0.42)[i % 4], (0.95, 0.52, 0.24, 0.70)[i % 4], (0.35, 0.86, 0.55, 1.0, 0.18, 0.72)[i % 6]]
        ob = _facets(meshw("stone", v, f, mat), np.array(fire) * 0.84)
        ob.location, ob.rotation_euler = P(x, y), (0, 0, r_)
        return ob

    aqua = shine.stone("aqua", 3.0 if layer == "a" else 0.30, "#001C50", "#0088E0", "#28D8FF", cells=0.34, split=0.5, hot="#D8FBFF")
    # The crown keeps each facet whole (hardly any `split`), so it reads as a diamond before anything else.
    big = shine.stone("crown", 2.2 if layer == "c" else 0.42, "#002A78", "#0094E8", "#4CE4FF", cells=0.30, split=0.24, hot="#F2FEFF", body=0.22)
    seam = lamp("crown seam", "#C4F6FF", 1.2 if layer == "c" else 0.6)
    kite = [(0, 15), (5.6, 5.5), (5.0, -4.0), (0, -12.5), (-5.0, -4.0), (-5.6, 5.5)]
    for sx, sy in FOUR:  # the corners: a long aqua kite on the diagonal, blades of white gold sweeping off it
        for x, y, a, L, wd in ((8, 6, 2, 34, 8.0), (6, 8, -92, 30, 8.0), (12, 9, -10, 24, 6.5), (9, 12, -80, 22, 6.5)):
            S.shard(*at(sx, sy, x, y), turn(sx, sy, a), L, wd, w, z=1.8, lift=1.0, sides=4, base=0.8, spin=0.78)
        cut_gem(kite, *at(sx, sy, 9.5, 9.5), aqua, 5.0, 3.2, ang=turn(sx, sy, -45) + 90, k=0.92)
    # The crown: one great brilliant seen from its side, table up, as a child draws a diamond.
    side = [(-11, 9.5), (-3.8, 10.4), (3.8, 10.4), (11, 9.5), (16.5, 3.2), (9.0, -5.0), (0, -13.5), (-9.0, -5.0), (-16.5, 3.2)]
    for e in (-1, 1):
        for a, L, wd in ((-20, 26, 6.5), (-33, 22, 6.0)):  # they rise from under the setting and point down the rail
            S.shard(150 + e * 15, 9.0, a if e > 0 else 180 - a, L, wd, w, z=1.0, lift=1.0, sides=4, base=0.8, spin=0.78)
    prism([(x * 1.86, y * 1.60 - 0.3) for x, y in side], 0.6, 5.2, w, 1.2, loc=P(150, 4.6), name="collet")
    ring = [(150 + x * 1.76, -4.6 + y * 1.50 - 0.2, 6.4) for x, y in side]
    wire(ring, 1.25, bsdf("setting", "#DCE6F6", 0.85, 0.16, coat=1.0, emit="#A8B8D8", emit_k=0.42)[0], closed=True, res=6)
    prism([(x * 1.66, y * 1.40 - 0.1) for x, y in side], 5.0, 6.6, K.bsdf("crown.back", "#010614", rough=0.2, coat=1.0)[0], 0.3, loc=P(150, 4.6), name="collet")
    girdle = [(-16.5, 3.2), (-8.6, 2.6), (0, 2.2), (8.6, 2.6), (16.5, 3.2)]
    top = [(-11, 9.5), (-3.8, 10.4), (3.8, 10.4), (11, 9.5)]
    v = [(*q, 6.6) for q in girdle] + [(*q, 6.6) for q in top] + [(0, -13.5, 6.6), (-9.0, -5.0, 6.6), (9.0, -5.0, 6.6), (-7.2, 6.4, 9.6), (0, 6.8, 10.2), (7.2, 6.4, 9.6), (-4.6, -2.6, 9.4), (4.6, -2.6, 9.4), (0, -5.4, 9.0)]
    f = [(0, 5, 12), (5, 6, 12), (6, 13, 12), (6, 7, 13), (7, 14, 13), (7, 8, 14), (8, 4, 14), (0, 12, 1), (12, 13, 1), (1, 13, 2), (13, 3, 2), (13, 14, 3), (14, 4, 3),
         (0, 1, 15), (0, 15, 10), (1, 2, 15), (2, 17, 15), (2, 16, 17), (2, 3, 16), (3, 4, 16), (4, 11, 16), (10, 15, 9), (15, 17, 9), (17, 16, 9), (16, 11, 9)]
    # Above the girdle it is pale and bright, below it deep blue with a few clear flashes: how a diamond is known.
    fire = [0.58, 0.84, 0.54, 0.76, 0.62, 0.98, 0.56, 0.50, 0.80, 0.60, 0.70, 0.88, 0.40, 0.62, 0.22, 0.80, 0.34, 0.58, 0.18, 0.46, 0.12, 0.30, 0.74, 0.44, 0.16]
    ob = _facets(meshw("crown", v, [q[::-1] for q in f], big), np.array(fire) * 0.84)
    ob.location = P(150, 4.6)
    ob.scale = (1.56, 1.30, 1)
    done = set()
    for q in f:
        for i in range(3):
            a, b = sorted((q[i], q[(i + 1) % 3]))
            if (a, b) not in done:
                done.add((a, b))
                rim = a in (0, 4, 5, 6, 7, 8, 9, 10, 11) and b in (0, 4, 5, 6, 7, 8, 9, 10, 11) or (a < 5 and b < 5)
                o = P(150, 4.6)
                wire([(o[0] + v[k][0] * 1.56, o[1] + v[k][1] * 1.30, v[k][2] + 0.05) for k in (a, b)], 0.17 if rim else 0.09, seam, res=1)
    cut_gem([(0, 9.5), (8.5, 0), (0, -9.5), (-8.5, 0)], 150, 106.4, big, 3.6, 3.0)
    for e in (-1, 1):
        S.shard(150 + e * 8, 106.4, 0 if e > 0 else 180, 26, 6.5, w, z=1.8, lift=0.4, sides=4, base=0.8, spin=0.78)


# ================================================================================================= Neon Circuit


def neon_circuit(layer=None):
    """Neon Circuit (pass): gunmetal armour with its wiring on show. From each corner a turquoise line leaves a pad,
    steps round the plates and runs to a coil of hot pink light over the middle. Layers: "a", "b", "c" (the lines'
    far, middle and near parts, the current running to the coil) and "core" (the coil, and the pink lights in the ends)."""
    strips(5000, "#C9D4FF")
    shine.jeweller("#E8ECFF", "#B08CFF", "#4C5CFF", face=0.9)
    g = shine.metal("gunmetal", "#465078", "#060814", "#C8D4FF", 0.22, edge=0.9, grain=0.04)
    hi = shine.metal("gunmetal.edge", "#8C9CCC", "#10142C", "#F0F4FF", 0.16, edge=1.3, grain=0.04)
    dark = rich("#141828", 0.4, "gunmetal.dark", 0.25)
    lit = {z: S.bsdf("cy" + z, "#003038", rough=0.2, coat=1.0, emit="#00E8FF", emit_k=6.0)[0] for z in "abc"}
    un = S.bsdf("cy.off", "#0A5A6A", rough=0.2, coat=1.0, emit="#00C8E0", emit_k=0.35)[0]
    core = S.bsdf("pink", "#40001C", rough=0.1, coat=1.0, emit="#FF10A0", emit_k=5.0)[0] if layer == "core" else S.bsdf("pink.off", "#6A0A44", rough=0.15, coat=1.0, emit="#FF1090", emit_k=0.35)[0]
    rail([(-4.8, 0.2, 0), (-4.4, 2.4, 0), (-3.0, 3.4, 1), (-2.2, 3.4, 1), (-1.6, 1.6, 2), (2.4, 1.6, 2), (2.8, 2.8, 0), (4.0, 2.8, 0), (4.6, 0.2, 0)], [g, hi, dark], 5.4)
    for sx, sy in FOUR:
        c = lambda x, y: at(sx, sy, x, y)
        m = lambda pts: [(p[0] * sx, p[1] * sy) for p in pts]
        x0, y0 = c(0, 0)
        plaque(m([(2, 8), (40, 8), (46, 2), (43, -4), (20, -7.6), (10, -16), (7, -36), (1, -40), (-8, -35), (-8, -3)]), x0, y0, 0.0, 3.6, g, 1.0)
        plaque(m([(3.5, 5.6), (30, 5.6), (33, 2.5), (31, -0.6), (15, -3.6), (6, -12), (3.8, -26), (0.4, -28.5), (-5.6, -25), (-5.6, -3.6)]), x0, y0, 3.4, 5.2, hi, 0.7)
        plaque(m([(4.5, 3.8), (28, 3.8), (29.6, 2.2), (28.4, 0.8), (13.5, -2.0), (4.4, -11), (2.6, -23), (0, -24.8), (-3.8, -22.4), (-3.8, -4.4)]), x0, y0, 5.0, 5.7, dark, 0.2)
        # The pink slot across the corner.
        plaque(m([(-2.8, -7.4), (6.8, 2.2), (8.6, 0.6), (-1.0, -9.2)]), x0, y0, 5.6, 6.8, core, 0.3)
        # The lines: from a pad by the corner along the rail to the middle; a second down the side to its own pad.
        long_ = [(16, 1.8), (30, 1.8), (36, 7.2), (62, 7.2), (67, 3.2), (92, 3.2), (97, 7.6), (118, 7.6), (123, 5.0), (131, 5.0)]
        parts = _split(long_, (0.36, 0.7))
        for z, q in zip("abc", parts):
            wire([P(*c(x, y), 6.6 if x < 31 else 3.0) for x, y in q], 0.85, lit[z] if layer == z else un).name = "trace"
        short = [(3.2, 15), (3.2, 26), (7.6, 32), (7.6, 47), (4.4, 51)]
        wire([P(*c(x, y), 6.4 if y < 28 else 3.0) for x, y in short], 0.85, lit["a"] if layer == "a" else un).name = "trace"
        for x, y, h in ((16, 1.8, 6.4), (3.2, 15, 6.4), (62, 7.2, 3.0), (97, 7.6, 3.0)):
            F.ring(*c(x, y), 1.9, 0.75, lit["a"] if layer == "a" and x < 30 else lit["b"] if layer == "b" and x > 30 else un, h)
            bpy.context.scene.objects[-1].name = "trace"  # it stays on the line it ends
    # The ends: a plate and a pink tube.
    for x, s in ((4.6, 1), (295.4, -1)):
        plaque([(-6 * s, -13), (3.6 * s, -13), (5.8 * s, -9), (5.8 * s, 9), (3.6 * s, 13), (-6 * s, 13)], x, 56, 0.0, 4.4, g, 0.9, name="trace")
        plaque([(-3.6, -9.6), (2.8, -9.6), (2.8, 9.6), (-3.6, 9.6)], x, 56, 4.2, 5.0, dark, 0.3, name="trace")
        wire([P(x - 0.4 * s, 47.6, 5.6), P(x - 0.4 * s, 64.4, 5.6)], 1.5, core, name="trace")
    # The coil over the middle, between two shoulders.
    for cy, s, k in ((5.6, 1, 1.32), (106.8, -1, 0.95)):
        q = lambda pts: [(x * k, y * k * s) for x, y in pts]
        plaque(mirror(q([(0, 12.5), (15, 12.5), (22, 8), (44, 6.6), (48, 0), (42, -5.6), (22, -7), (16, -10.5), (0, -10.5)])), 150, cy, 0.0, 3.6, g, 1.0)
        for e in (-1, 1):
            plaque([(e * x, y) for x, y in q([(22, 5.6), (39, 4.2), (41.5, 0), (38, -3), (22, -4.4)])], 150, cy, 3.4, 5.6, hi, 0.7)
            plaque([(e * x, y) for x, y in q([(24, 4.4), (35, 3.4), (38.4, 0), (34.6, -2.2), (24, -3.4)])], 150, cy, 5.4, 6.5, core, 0.3)
            cap = prism(ellipse(3.0 * k, 9.6 * k, 40), 0, 8.4, hi, 0.9, loc=P(150 + e * 14.6 * k, cy, 0.6), name="cap")
        rod = K.cyl(P(150, cy, 4.4), 6.0 * k, 25 * k, core, (0, math.pi / 2, 0), 48)
        for i in range(-2, 3):
            t = [(150 + i * 4.7 * k, cy + 6.9 * k * math.cos(a), 4.4 + 6.9 * k * math.sin(a)) for a in np.linspace(-0.2, math.pi + 0.2, 24)]
            wire([P(*p) for p in t], 0.85 * k, hi)


def _split(pts, cuts):
    """A line of points cut at shares of its length."""
    L = [0.0]
    for a, b in zip(pts, pts[1:]):
        L.append(L[-1] + math.dist(a, b))
    cuts = [0.0] + [c * L[-1] for c in cuts] + [L[-1]]
    out = []
    for lo, hi in zip(cuts, cuts[1:]):
        f = lambda s: tuple(np.interp(s, L, [p[i] for p in pts]) for i in (0, 1))
        out.append([f(lo)] + [p for p, s in zip(pts, L) if lo + 1e-6 < s < hi - 1e-6] + [f(hi)])
    return out


# ================================================================================================= Championship


def championship(layer=None):
    """Championship: a rail of ruby enamel in gold, a golden wing opening from each top corner, and the cup itself
    standing over the middle in full relief, a ribbon through its foot. Layers: "ruby" (the light in the red glass)."""
    strips(3000)
    shine.jeweller("#FFF1D2", "#FFA458", "#B8662C", face=1.3)
    g = shine.metal("gold", "#E8A44C", "#4A1C06", "#FFE4B0", 0.14, edge=1.8, grain=0.12)
    pale = shine.metal("gold.pale", "#F0BE78", "#4A2008", "#FFF0D0", 0.16, edge=1.8, grain=0.12)
    k = 1.0 if layer else 0.0
    ruby = shine.stone("ruby", 0.10 + 1.0 * k, "#300014", "#B4002C", "#F0104C", cells=0.30, split=0.35, hot="#FF7C9C", body=0.06, faces=True)
    enamel = shine.enamel("ruby.enamel", 0.05 + 0.85 * k, "#24000E", "#84002C", "#D80848", "#FF5C8C", scale=0.055)
    silk = shine.enamel("ribbon", 0.05 + 0.6 * k, "#48001A", "#A40034", "#E01050", "#FF5C8C", scale=0.05, rough=0.18)
    rail([(-4.8, 0.2, 0), (-4.6, 2.2, 0), (-3.9, 3.4, 0), (-3.0, 3.4, 0), (-2.5, 2.0, 1), (2.5, 2.0, 1), (3.0, 3.6, 0), (3.9, 3.6, 0), (4.6, 2.2, 0), (4.8, 0.2, 0)], [g, enamel], 5.4)
    # Wings: the shoulder on the top rail, three rows of broad feathers swept out over the corner and down the side.
    quill = shine.metal("gold.quill", "#FFDA9A", "#7A3A10", "#FFF6E0", 0.16, edge=1.2, grain=0.05)
    for sx in (1, -1):
        for n, a0, a1, L0, L1, wd, z, x0, mat in ((6, 172, 246, 60, 35, 16.0, 2.2, 55, g), (5, 170, 242, 43, 25, 13.0, 4.8, 54, pale), (4, 168, 238, 26, 15, 10.0, 7.4, 53, g)):
            for i in range(n):
                t = i / (n - 1)
                a, L = a0 + (a1 - a0) * t, L0 + (L1 - L0) * t**0.9
                x, y = x0 - 15 * t, 6.4 + 4.2 * t
                f = plume(*at(sx, 1, x, y), turn(sx, 1, a), L, wd, mat, z + 0.24 * (n - i), 0.15 * sx, 2.2)
                co = np.empty(len(f.data.vertices) * 3, np.float32)
                f.data.vertices.foreach_get("co", co)
                mid = co.reshape(-1, 11, 3)[2:-3, 5]
                wire([Vector(p) + Vector((0, 0, 0.1)) for p in mid[::3]], 0.34, quill, radii=np.linspace(1, 0.4, len(mid[::3])))
        gem_cut(*at(sx, 1, 5.4, 46.0), 8.6, 14.0, ruby, pale, z=4.4, corner=0.5)
    # The foot corners: a ruby in a gold shield, and a leaf each way.
    for sx in (1, -1):
        x, y = at(sx, -1, 6, 6)
        for ang, L in ((4, 38), (-94, 32), (17, 26), (-107, 22), (135, 13)):
            leaf(*at(sx, -1, 6, 6), turn(sx, -1, ang), L, 6.2, g, z=2.4, lift=1.0, cup=1.1, tip=1.7)
        gem_cut(x, y, 12, 12, ruby, pale, z=5.2, ang=45, corner=0.12, collet=1.25)
    for ang, L in ((4, 34), (176, 34), (16, 24), (164, 24)):
        leaf(150 + (30 if ang < 90 else -30), 106.0, -ang, L, 6.0, g, z=2.4, lift=1.0, cup=1.1, tip=1.7)
    # The title's plaque (the app writes CHAMPION on it), a ruby at each end.
    navy = S.bsdf("plaque.navy", "#060A22", rough=0.12, coat=1.0)[0]
    for hw, hh, z0, z1, mat, bev in ((31, 6.6, 2.0, 5.6, g, 0.9), (28.4, 4.7, 5.0, 6.2, pale, 0.4), (27.4, 3.9, 5.8, 6.5, navy, 0.15)):
        plaque([(-hw, 0), (-hw + hh, -hh), (hw - hh, -hh), (hw, 0), (hw - hh, hh), (-hw + hh, hh)], 150, 105, z0, z1, mat, bev)
    for e in (-1, 1):
        gem_cut(150 + e * 33.5, 105, 7.5, 7.5, ruby, pale, z=5.0, ang=45)
    # Double-back satin with a raised gold selvedge and a split fly end.
    for e in (-1, 1):
        for rear in (True, False):
            t = np.linspace(0, 1, 72)
            x = 150 + e * (32 + 19*t if rear else 6 + 39*t)
            y = 5 + 4*np.sin(t*4) if rear else 7 + 5*np.sin(t*5 + 0.4)
            lift = 4 + 1.6*np.cos(t*5) if rear else 7 + 3*np.sin(t*5)
            # Creases fan out from the two knots, under the raised piping.
            lift += (1.4 if rear else 2.3) * np.sin(16*t + 0.6) * np.sin(np.pi*t)
            w = 11 - t if rear else 15 - 2*t
            path = np.stack((x, y), -1)
            swept(path, w, 0.16, silk, z=1, lift=lift)
            for side in (-1, 1):
                swept(np.stack((x, y + side*w*0.41), -1), 0.58, 0.35, pale, z=2.25, lift=lift)
            if rear:
                for side in (-1, 1):
                    plume(x[-1]-e*5, y[-1]+side*2, (16 if e>0 else 164)*side,
                          12, 5, silk, 5, -side*e*0.12)
    # The cup: turned on a lathe and laid on its back, so it stands proud of the card.
    prof = [(0, -14.0), (6.4, -14.0), (6.6, -13.0), (5.6, -12.2), (3.2, -11.2), (1.7, -9.4), (1.5, -7.8), (2.6, -6.8), (1.6, -5.8), (3.6, -4.6), (6.8, -2.2), (8.6, 1.4), (9.2, 5.6), (9.0, 8.0), (10.0, 9.0), (10.0, 9.9), (8.8, 9.9), (8.0, 8.4), (0, 6.6)]
    bright = S.bsdf("cup", "#FFC568", 1.0, 0.27, coat=0.8, coat_rough=0.06, emit="#E89430", emit_k=0.16)[0]
    cup = K.lathe([(r * 2.13, h * 1.22) for r, h in prof], bright, seg=96, sharp=28, name="cup")
    cup.rotation_euler = (math.radians(-75), 0, 0)
    cup.location = P(150, 5.6, 13.0)
    for e in (-1, 1):
        h = [(150 + e * (17.5 + 15.5 * math.sin(q * math.pi) ** 0.8 - 4.2 * q), 5.6 - (8.8 - 12.8 * q) * 1.0, 19.6) for q in np.linspace(0, 1, 26)]
        wire([P(*p) for p in h], 1.8, pale)
    for height, radius in ((9, 19.8), (0.5, 17.9), (-11, 4.9)):
        ring = K.lathe([(radius-1, height-0.7), (radius+1, height), (radius, height+0.7)], pale, seg=80)
        ring.rotation_euler = cup.rotation_euler
        ring.location = cup.location
    for a in np.linspace(-1.2, 1.2, 13):
        ribs = [(r*2.16*math.sin(a), -r*2.16*math.cos(a), h*1.22) for r,h in prof[9:13]]
        rib = wire(ribs, 0.32, pale)
        rib.rotation_euler = cup.rotation_euler
        rib.location = cup.location
    gem_cut(150, 4, 11, 12, ruby, pale, z=36, corner=0.5)
    prism(bolt_outline(0.093), 0, 1.4, pale, 0.3, loc=P(150, 4, 41), rot=(math.radians(26), 0, 0), name="bolt")
    for e in (-1, 1):  # a laurel branch each side of it, rising out of the foot
        stem = _curve([(13, 21.5), (23, 19.5), (32, 13), (37, 3.5)], 40)
        wire([P(150 + e * x, y, 13.4) for x, y in stem], 0.5, pale, radii=np.linspace(1, 0.4, 40))
        for i in range(6):
            x, y = stem[int(4 + i * 6.4)]
            dx, dy = stem[int(4 + i * 6.4) + 3] - stem[int(4 + i * 6.4)]
            along = math.degrees(math.atan2(-dy, dx))
            for s_ in (1, -1):
                a = along + s_ * 38
                leaf(150 + e * x, y, a if e > 0 else 180 - a, 8.4 - 0.5 * i, 3.8, g if s_ > 0 else pale, z=13.6 + 0.2 * i, lift=1.0, cup=1.2, name="laurel")


# ================================================================================================= Season 1 Surge


def _curve(pts, n):
    """A smooth run of `n` card points through the ones given (Catmull-Rom)."""
    p = np.array([pts[0], *pts, pts[-1]], float)
    out = []
    for q in np.linspace(0, len(pts) - 1 - 1e-6, n):
        i, f = int(q), q - int(q)
        a, b, c, d = p[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f**2 + (3 * b - a - 3 * c + d) * f**3))
    return np.array(out)


def surge(layer=None):
    """Season 1 Surge (earned): the season was called Surge, so the frame breaks. A wave draws up each end, stands
    along the side and throws its crest over the corner in fingers of foam; water runs along both rails in twisted ropes to a cut shield with the season's
    number. Layers: "water" (the light through the crests)."""
    strips(2500, "#D4ECFF")
    shine.jeweller("#EAF8FF", "#48B0FF", "#1458FF", face=0.8)
    ag = shine.metal("steel", "#A8B8D8", "#0A1230", "#F0F6FF", 0.10, edge=1.2, grain=0.3)
    dark = shine.metal("steel.dark", "#1C44A8", "#030A28", "#6CC0FF", 0.16, edge=1.0)
    k = 1.7 if layer else 0.14
    m, nt, p = S.bsdf("water", "#0A6ACC", rough=0.07, coat=1.0, spec=0.6, emit="#00C8F0", emit_k=0.0)
    T, W_ = attr(nt, "t"), attr(nt, "s")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(mth(nt, "MULTIPLY", T, 3.0), comb.inputs[0])
    nt.links.new(mth(nt, "MULTIPLY", W_, 6.0), comb.inputs[1])
    n = K.noise(nt, comb.outputs[0], 1.7, 5.0, 0.6, 0.5)
    lines = mth(nt, "POWER", mth(nt, "ADD", 0.5, mth(nt, "MULTIPLY", mth(nt, "SINE", mth(nt, "ADD", mth(nt, "MULTIPLY", W_, 9.0), mth(nt, "MULTIPLY", n, 9.0))), 0.5)), 5.0)
    lip = mth(nt, "MAXIMUM", mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", mth(nt, "ABSOLUTE", W_), 0.72), 2.6), 0.0)
    q = mth(nt, "ADD", mth(nt, "ADD", mth(nt, "MULTIPLY", lines, 0.24), mth(nt, "ADD", lip, mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", T, T), 0.16))), mth(nt, "ADD", mth(nt, "MULTIPLY", T, 0.29), mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", n, 0.47), 2.1)))
    col = K.ramp(nt, [(0.0, "#010A34"), (0.30, "#02208C"), (0.52, "#0068D8"), (0.70, "#00C0DC"), (0.86, "#60FFF0"), (1.0, "#F4FFFF")], q)
    # Deep blue at the foot of the wave, sea green where it stands thin enough for the light to come through.
    thin = mth(nt, "MULTIPLY", shine._step(nt, T, 0.52, 0.93), 0.62)
    sea = K.ramp(nt, [(0.0, "#00283C"), (0.26, "#003978"), (0.50, "#007CB9"), (0.70, "#1CE8DC"), (0.88, "#B0FFF4"), (1.0, "#FFFFFF")], q)
    both = nt.nodes.new("ShaderNodeMix")
    both.data_type = "RGBA"
    nt.links.new(thin, both.inputs["Factor"])
    nt.links.new(col, both.inputs["A"])
    nt.links.new(sea, both.inputs["B"])
    nt.links.new(both.outputs["Result"], p.inputs["Base Color"])
    nt.links.new(K.ramp(nt, [(0.0, "#0018A0"), (0.40, "#0078F0"), (0.66, "#00D8E8"), (1.0, "#90FFF4")], q), p.inputs["Emission Color"])
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "POWER", mth(nt, "MAXIMUM", q, 0.05), 1.7), k), p.inputs["Emission Strength"])
    K.bump(nt, p, n, 0.55, 0.7)
    foam = shine.foam("foam", 1.1 if layer else 0.18)
    rail([(-4.8, 0.2, 0), (-4.4, 2.6, 0), (-3.4, 3.0, 0), (-2.8, 1.4, 1), (2.8, 1.4, 1), (3.4, 3.0, 0), (4.4, 2.6, 0), (4.8, 0.2, 0)], [ag, dark], 5.4)
    # Two broad ribbons of water along each rail, crossing once each side and swelling towards the middle.
    for y, up in ((5.4, -1), (106.6, 1)):
        for e in (-1, 1):
            t = np.linspace(0, 1, 90)
            x = 150 + e * (12 + 112 * t)
            for ph, wd, z, mt in ((0.0, 7.0, 1.6, m), (math.pi, 3.4, 2.6, ag)):
                swell = 4.4 * (1 - t) ** 0.7 + 0.8
                path = np.stack([x, y + up * 0.6 * swell + swell * 0.75 * np.sin(t * 7.0 + ph)], -1)
                swept(path, wd * np.interp(t, [0, 0.1, 0.5, 1], [0.35, 0.8, 1.0, 0.06]), 0.30, mt, z=z, lift=1.4 + 1.2 * np.cos(t * 7.0 + ph))
    rng = np.random.default_rng(115)
    cs, rs = [], []
    from shop_scenes import swarm

    # One breaking wave each side: it draws up from the foot of the card, stands along the side and throws its crest
    # over the top corner. `outer` is its back, `inner` its hollow face; the two meet at the lip.
    outer = _curve([(66, 109.6), (46, 110.6), (24, 110), (9, 105), (2, 88), (1, 62), (1.4, 36), (4.4, 16), (13, 3), (27, -3.6), (41, -2.6), (52, 4.6), (56.5, 15.5)], 150)
    inner = _curve([(66, 107.4), (46, 105), (31, 101), (19, 92), (12, 77), (10, 60), (10.4, 44), (16, 34), (22, 25), (32, 20), (42, 18), (49, 19), (54, 23)], 150)
    N, M_ = len(outer), 40
    t = np.linspace(0, 1, N)[:, None]
    s_ = np.linspace(-1, 1, M_)[None]
    u = (s_ + 1) / 2
    grow = 2.2 + 6.8 * t**0.9 * (1 - np.clip((t - 0.93) / 0.07, 0, 1) ** 2 * 0.8)
    groove = np.sin(u * 26 + 5 * np.sin(t * 7) + 3 * np.sin(t * 17 + u * 3)) * 0.34 * np.sin(u * math.pi) ** 0.5
    Z = 1.2 + grow * (np.sin(np.clip(u, 0, 1) ** 0.62 * math.pi) ** 0.7 * 0.75 + 0.35 * (1 - u)) + groove
    for sx in (1, -1):
        X = outer[:, :1] * (1 - u) + inner[:, :1] * u
        Y = outer[:, 1:] * (1 - u) + inner[:, 1:] * u
        ob = K.grid_mesh("crest", X if sx > 0 else 300.0 - X, -Y, Z, m)
        for key, v in (("t", np.broadcast_to(t * 1.05, X.shape)), ("s", np.broadcast_to(s_ * 0.98, X.shape))):
            ob.data.attributes.new(key, "FLOAT", "POINT").data.foreach_set("value", v.astype(np.float32).ravel())
        put = lambda x, y, z: P(x if sx > 0 else 300.0 - x, y, z)
        # Follow the wave tangent as the crest rolls over.
        tan = np.gradient(outer, axis=0)
        nr = np.stack([tan[:, 1], -tan[:, 0]], -1) / np.linalg.norm(tan, axis=1)[:, None]
        # Torn sheets of spindrift along the moving crest. Stagger their ends and
        # run thin, branching streaks into the hollow, leaving dark troughs between.
        for j in range(72):
            start = rng.uniform(0.52, 0.97)
            u0 = rng.uniform(0.01, 0.24 if j < 38 else 0.89)
            t0 = np.linspace(0, 1, 24)
            idx = (N-1) * np.minimum(1, start + t0 * rng.uniform(0.05, 0.20))
            edge = u0 + 0.045*np.sin(7*t0+j) + t0**3*rng.uniform(-0.15, 0.20)
            path = np.stack([np.interp(idx, np.arange(N), a)*(1-edge) +
                             np.interp(idx, np.arange(N), b)*edge
                             for a,b in zip(outer.T, inner.T)], -1)
            if sx < 0:
                path[:,0] = 300-path[:,0]
            width = (0.08 + np.sin(t0*math.pi)**0.65) * rng.uniform(0.30, 2.15)
            swept(path, width, 0.22, foam, z=9.4, m=3, name="trace.spray")
        # Fine airborne mist above the continuous white lip.
        for _ in range(350):
            i = int(rng.uniform(0.60, 0.999)*N)
            pt = outer[i] + rng.normal(size=2)*1.8
            if pt[0] > 1 and pt[1] > -5:
                cs.append(put(*pt, 8))
                rs.append(rng.uniform(0.10, 0.44))
        for k_ in range(15):
            v = 0.74 + 0.26 * (k_ / 14) ** 0.7
            i = min(N - 1, int(v * N))
            face_ = k_ % 2 == 0
            root = (inner if face_ else outer)[i] * 0.86 + (outer if face_ else inner)[i] * 0.14
            d0 = tan[i] / np.linalg.norm(tan[i])
            side = -nr[i] if face_ else nr[i]
            L = rng.uniform(5.0, 8.0) * (0.45 + 0.75 * (v - 0.74) / 0.26) * (0.8 if not face_ else 1.0)
            tt = np.linspace(0, 1, 16)[:, None]
            a_ = d0 * 0.75 + side * 0.65
            path = root + a_ * L * tt + np.array([0.0, 1.0]) * L * 0.55 * tt**2.2
            if path[:, 1].min() < -5 or path[:, 0].min() < 0.8:
                continue
            path[:, 0] = path[:, 0] if sx > 0 else 300.0 - path[:, 0]
            # Froth, not icicles: the lip tumbles forward in clots that shrink as they fall.
            for n_ in range(46):
                q_ = rng.uniform(0, 1) ** 1.3
                i_ = q_ * 15
                e_ = np.array([np.interp(i_, np.arange(16), path[:, c_]) for c_ in (0, 1)])
                j = rng.normal(size=2) * 1.15 * (1 - 0.6 * q_)
                r_ = rng.uniform(0.25, 1.15) * (1 - 0.72 * q_)
                cs.append(P(e_[0] + j[0], e_[1] + j[1], 5.2 + grow[i, 0] * 0.7 + rng.uniform(-0.6, 0.9)))
                rs.append(r_)
        # Two small curls peel off the hollow face on the way up, as a wave's shoulder does.
        for (cx, cy), r0 in (((14.2, 70), 5.6), ((29.0, 91.0), 6.6)):
            c = arc(cx, cy, r0, 0.9, 262, -110, 40)
            pth = np.array(c) if sx > 0 else np.array([(300.0 - x, y) for x, y in c])
            tq = np.linspace(0, 1, len(pth))
            swept(pth, r0 * 1.0 * np.interp(tq, [0, 0.4, 1], [0.5, 1.0, 0.2]), 0.42, m, z=3.4, t0=0.6, name="trace.curl")
            for _ in range(170):
                i = int(rng.beta(2.4, 1.6) * 39)
                d = abs(rng.normal())
                w_ = np.array(c[i]) - np.array((cx, cy))
                w_ = w_ / np.linalg.norm(w_)
                cs.append(put(*(np.array(c[i]) + w_ * (r0 * 0.2 + d * 0.6)), 4.4 + rng.uniform(0, 1.2)))
                rs.append(rng.uniform(0.12, 0.46) * math.exp(-d * 0.4))
        for _ in range(34):  # drops thrown clear, over the lip
            x, y = rng.uniform(30, 68), rng.uniform(-4.5, 27)
            if (x - 43) ** 2 + (y - 56) ** 2 > 31**2:
                cs.append(put(x, y, rng.uniform(4, 8)))
                rs.append(rng.uniform(0.22, 0.75))
    swarm(cs, rs, foam, sub=2, name="trace.foam")  # (all of the wave is placed by hand: nothing for `fit` to draw in)
    # The shield and its number.
    ice = S.bsdf("ice", "#4CA0F0", 0.55, 0.26, coat=1.0, coat_rough=0.05, emit="#1C78E0", emit_k=0.30)[0]
    hexa = lambda r, sq=1.0: [(r * math.cos(a) * sq, r * math.sin(a)) for a in np.arange(6) / 6 * math.tau + math.pi / 6]
    for e in (-1, 1):
        for a, L in ((0, 34), (15, 26), (-15, 26)):
            S.shard(150 + e * 6, 5.6, a if e > 0 else 180 - a, L, 6.4, ice, z=1.2, lift=0.8, sides=5, base=0.7)
    plaque(hexa(17.2), 150, 5.6, 0.4, 5.4, ag, 1.2)
    plaque(hexa(14.4), 150, 5.6, 5.0, 6.4, dark, 0.4)
    gem = shine.stone("shield", 0.9 if layer else 0.2, "#003C90", "#0070C8", "#0CA0E0", cells=0.5, split=0.3, hot="#38D8FF", rough=0.42, body=0.10, faces=True)
    v = [(*q, 6.4) for q in hexa(13.0)] + [(*q, 9.0) for q in hexa(9.6)]
    ob = meshw("shield", v, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [tuple(range(6, 12))], gem)
    ob.location = P(150, 5.6)
    one = [(-3.6, -6.0), (3.9, -6.0), (3.9, -3.7), (1.7, -3.7), (1.7, 6.2), (-0.6, 6.2), (-3.7, 4.4), (-3.7, 2.0), (-1.1, 3.1), (-1.1, -3.7), (-3.6, -3.7)]
    plaque([(x * 1.16, y * 1.16) for x, y in one], 150, 5.6, 8.8, 10.6, S.bsdf("one", "#F6FBFF", rough=0.2, coat=1.0, emit="#FFFFFF", emit_k=0.35)[0], 0.35)
    plaque([(0, 9), (7.6, 0), (0, -9), (-7.6, 0)], 150, 106.6, 0.4, 5.0, ag, 1.0)
    v = [(0, 6.4, 5), (5.4, 0, 5), (0, -6.4, 5), (-5.4, 0, 5), (0, 0, 8)]
    ob = meshw("drop", v, [(1, 0, 4), (2, 1, 4), (3, 2, 4), (0, 3, 4)], gem)
    ob.location = P(150, 106.6)


# ================================================================================================= Firebird


def firebird(layer=None):
    """Firebird (new, D): a bird of fire with its wings laid along the top of the card and its tail feathers curling at
    every corner. Each feather is its own piece, dark ember at the root and gold at the tip, with a hot quill down it.
    Layers: "a" (the corners' tips), "b" (the feathers nearer the middle), "wings" (the bird): the fire travels in from
    the corners until the wings light."""
    strips(2500, "#FFD8A8")
    shine.jeweller("#FFE8B8", "#FF7A28", "#E02008", face=0.40, gain=0.5)
    gold_ = shine.metal("gold", "#E09040", "#300A02", "#FFDCA0", 0.13, edge=1.1, grain=0.1)

    def fire(name, on, roots="#4A0208", mids="#B00C08", tips="#FFC040", late="#EE4408", end="#FFF0A8", rim=0.85):
        m, nt, p = S.bsdf(name, "#C02008", metallic=0.2, rough=0.22, coat=1.0, coat_rough=0.06, emit="#FF5010", emit_k=0.0, glow=0.55 if on else 0.0)
        T, W_ = attr(nt, "t"), attr(nt, "s")
        c = K.ramp(nt, [(0.0, roots), (0.42, mids), (0.70, late), (0.88, tips), (1.0, end)], T)
        nt.links.new(c, p.inputs["Base Color"])
        nt.links.new(c, p.inputs["Emission Color"])
        quill = mth(nt, "POWER", mth(nt, "SUBTRACT", 1.0, mth(nt, "ABSOLUTE", W_)), 3.0)
        k = mth(nt, "ADD", mth(nt, "MULTIPLY", quill, 0.7), mth(nt, "POWER", T, 1.6))
        # Every feather is edged in gold, so each reads against the next at any size.
        rim_ = mth(nt, "MINIMUM", mth(nt, "MAXIMUM", mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", mth(nt, "ABSOLUTE", W_), 0.84), 9.0), 0.0), 1.0)
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        nt.links.new(mth(nt, "MULTIPLY", rim_, rim * 0.8), mix.inputs["Factor"])
        nt.links.new(c, mix.inputs["A"])
        mix.inputs["B"].default_value = S.hexc("#FFB848")
        for to in ("Base Color", "Emission Color"):
            nt.links.new(mix.outputs["Result"], p.inputs[to])
        k = mth(nt, "ADD", k, mth(nt, "MULTIPLY", rim_, 0.35))
        # Dark between the feathers and lit along them: each stands clear of the next.
        ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao.samples = 8
        ao.inputs["Distance"].default_value = 3.2
        open_ = shine._step(nt, ao.outputs["AO"], 0.22, 0.80)
        shade_ = nt.nodes.new("ShaderNodeMix")
        shade_.data_type, shade_.blend_type = "RGBA", "MULTIPLY"
        shade_.inputs["Factor"].default_value = 1.0
        nt.links.new(mix.outputs["Result"], shade_.inputs["A"])
        nt.links.new(K.ramp(nt, [(0.0, "#38040A"), (1.0, "#FFFFFF")], open_), shade_.inputs["B"])
        nt.links.new(shade_.outputs["Result"], p.inputs["Base Color"])
        nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MULTIPLY", k, mth(nt, "ADD", 0.12, open_)), 2.2 if on else 0.16), p.inputs["Emission Strength"])
        barbs = mth(nt, "SINE", mth(nt, "ADD", mth(nt, "MULTIPLY", T, 70.0), mth(nt, "MULTIPLY", mth(nt, "ABSOLUTE", W_), -9.0)))
        K.bump(nt, p, barbs, 0.35, 0.25)
        return m

    # The corners' feathers: gold ones ("a") over red ones that leave the root gold ("b").
    mats = {"a": fire("fire.a", layer == "a", "#5A0804", "#D05010", "#FFC060", "#F48C20", "#FFECC0", 0.6), "b": fire("fire.b", layer == "b", "#4C0210", "#A00410", "#F0300C", "#D8100C", "#FF7830", 0.7), "wings": fire("fire.wings", layer == "wings")}
    # The wing's long feathers leave the bone gold and burn down to red; the small ones over the bone are all gold.
    mats["long"] = fire("fire.long", layer == "wings", "#B84808", "#CC1C08", "#B00414", "#C80A10", "#FF4A18", 0.7)
    mats["mid"] = fire("fire.mid", layer == "wings", "#7A1004", "#D8540C", "#E8380C", "#F05410", "#FF9040", 0.7)
    mats["covert"] = fire("fire.covert", layer == "wings", "#7A1C04", "#EC8424", "#FFD898", "#FFB050", "#FFF0D0", 0.6)
    mats["ribbon"] = fire("fire.ribbon", layer == "b", "#FFC040", "#F0500A", "#C01008", "#E0280A", "#8A0408", 0.9)
    ember = S.bsdf("ember", "#3A0608", 0.4, 0.3, coat=0.8, emit="#FF2A08", emit_k=0.12)[0]
    rail([(-3.0, 0.2, 0), (-2.8, 1.8, 0), (-2.0, 2.8, 0), (-1.2, 1.8, 1), (1.2, 1.8, 1), (2.0, 2.8, 0), (2.8, 1.8, 0), (3.0, 0.2, 0)], [gold_, ember], 5.4)

    def corner(sx, sy, k):
        c = lambda x, y: at(sx, sy, x, y)
        flip = sx * sy  # a mirrored corner curls the other way
        # Each feather is rooted low on the side rail, climbs it and breaks over the corner like a flame; the longest
        # runs out along the other rail. The tips fan apart, dark red below, gold above.
        for x, y, a, L, wd, mat, z, curl in (
            (5.5, 50, 96, 62, 8.0, "b", 1.6, -0.62), (7.5, 47, 92, 52, 7.6, "b", 2.6, -0.56), (4.5, 46, 100, 48, 7.2, "b", 2.2, -0.24), (8.5, 42, 88, 42, 7.0, "a", 3.6, -0.50), (5.5, 38, 98, 40, 6.6, "a", 4.0, -0.10), (3.6, 40, 108, 36, 6.0, "b", 3.0, 0.16),
            (9.0, 33, 80, 32, 6.6, "b", 4.6, -0.42), (6.5, 28, 92, 29, 6.0, "a", 5.4, -0.16), (10, 25, 66, 34, 6.4, "b", 5.2, -0.36), (10, 18, 52, 34, 6.0, "b", 6.0, -0.40), (13, 12, 22, 40, 6.6, "b", 3.0, -0.12), (20, 8, 8, 44, 6.0, "b", 2.0, 0.10),
            (12, 14, 38, 30, 5.0, "a", 6.6, -0.34), (7.5, 34, 84, 25, 4.6, "a", 6.4, -0.44), (22, 9.5, -4, 36, 4.6, "a", 2.6, 0.34)):
            X = 6 + (x - 6) * k
            Y = 4 + (y - 4) * k
            vane = plume(*c(X, Y), turn(sx, sy, a), L * k, wd * k * 1.18, mats[mat], z, curl * flip * 1.22, 3.1)
            # A gold barb traces the convex edge right up to the tip.
            xyz = np.array([v.co[:] for v in vane.data.vertices]).reshape(-1, 11, 3)
            edge = xyz[2:, 1 if flip > 0 else -2]
            wire(edge + (0, 0, 0.26), 0.37, gold_, radii=np.linspace(1, 0.18, len(edge)))

        # Broad flame fans over the rail, with fine curled golden shafts.
        for j, (ang, length, bend) in enumerate(((42, 37, -0.76), (28, 48, -0.55),
                                                 (13, 58, -0.28), (4, 52, 0.26), (-8, 42, 0.58))):
            origin = c(11, 17-j*1.7)
            for width, key, rise in ((8, "b", 0), (4.2, "a", 1.55), (0.9, "covert", 2.55)):
                plume(*origin, turn(sx, sy, ang), length*k*1.14, width*k*1.12, mats[key],
                      7+j*0.76+rise, bend*flip*1.26, 3.6)
    for sx, sy in FOUR:
        corner(sx, sy, 1.0 if sy > 0 else 0.91)
    # The bird, rising over the rail with its wings thrown up: an arm of bone each side, the long fingers opening from
    # the wrist, shorter feathers hanging along the arm, and two rows of gold over the bone.
    bone = _curve([(4.0, 15.5), (13, 13.2), (23, 8.8), (32, 6.6), (39, 6.8)], 60)
    on_arm = lambda u: bone[min(59, int(u * 59))]
    for e in (1, -1):
        side = lambda a: a if e > 0 else 180 - a

        def quill(u, a, L, wd, m, z, cu, arch=1.6):
            x, y = on_arm(u)
            plume(150 + e * x, y, side(a), L, wd, mats[m], z, cu * e, arch)

        for i in range(8):  # the fingers, from the lowest up; each springs a little further out along the arm
            t = i / 7
            quill(0.62 + 0.36 * t, -30 + 48 * t, 40 - 9 * abs(t - 0.35) - 6 * t, 6.6 - 1.2 * t, "long", 3.0 + 0.5 * i, 0.30 + 0.16 * t)
        for i in range(8):  # the feathers hanging along the arm
            t = i / 7
            quill(0.05 + 0.55 * t, -74 + 42 * t, 11 + 14 * t, 5.6, "long" if i % 2 else "mid", 2.6 + 0.35 * i, 0.22)
        for i in range(9):  # over them, a row of orange
            t = i / 8
            quill(0.06 + 0.88 * t, -62 + 66 * t, 9 + 9.5 * t, 4.8, "mid", 6.6 + 0.3 * i, 0.20)
        for i in range(12):  # and the gold along the bone
            t = i / 11
            quill(0.02 + 0.94 * t, -52 + 60 * t, 6.2 + 4.8 * t, 3.6, "covert", 9.4 + 0.22 * i, 0.16)
        # Two ribbons of flame streaming out along the rail behind the wings.
        plume(150 + e * 34, 10.5, side(-6), 44, 5.6, mats["ribbon"], 1.6, 0.42 * e, 1.8)
        plume(150 + e * 30, 13.0, side(-16), 34, 5.0, mats["ribbon"], 1.2, 0.55 * e, 1.8)
    for a, L, cu in ((-90, 12.5, 0.0), (-70, 11.5, 0.35), (-110, 11.5, -0.35), (-52, 10, 0.5), (-128, 10, -0.5)):  # its tail
        plume(150, 13.5, a, L, 4.6, mats["long"], 4.4, cu)
    # The breast tapers up into a swan's neck, laid with small feathers like tiles; the head is thrown up, crying out.
    spine = _curve([(150, 22), (149.6, 17), (148.6, 11.5), (148.6, 7.0), (150.2, 3.2), (152.2, 1.0)], 40)
    swept(spine, np.interp(np.linspace(0, 1, 40), [0, 0.22, 0.45, 0.72, 1], [1.0, 9.6, 7.8, 4.8, 4.2]), 0.52, mats["covert"], z=10.5, lift=np.linspace(0, 3.4, 40), t0=0.45)
    for row in range(8):
        w_ = 1.0 - 0.085 * row
        cx, cy = spine[int(np.interp(row, [0, 7], [9, 30]))]
        for j in (-2, 2, -1, 1, 0):
            plume(cx + j * 1.5 * w_, cy - 1.2, -90 + j * 13, 5.2 * w_, 2.5 * w_, mats["covert" if (row + j) % 3 else "mid"], 13.4 + row * 0.55 - abs(j) * 0.8, 0.0, 0.5)
    gm = S.bsdf("head", "#FF9A20", 0.35, 0.2, coat=1.0, emit="#FF8A14", emit_k=0.45 if layer == "wings" else 0.10)[0]
    swept([(150.9, 2.6), (152.3, 0.9), (154.2, 0.0), (156.2, -0.6), (157.6, -1.2)], [3.6, 5.4, 5.6, 4.2, 2.6], 0.5, gm, z=14.6, name="skull")
    beak_ = rich("#FFC860", 0.18)
    prism([(-0.8, 1.2), (1.6, 1.3), (4.2, 0.5), (5.8, -1.3), (5.7, -2.2), (3.4, -0.7), (0.6, -0.4)], 0, 1.7, beak_, 0.45, loc=P(156.9, -1.3, 14.8), name="beak")
    prism([(-0.6, 0.5), (1.6, 0.0), (3.8, -1.5), (4.4, -2.7), (2.2, -1.9), (-0.4, -0.7)], 0, 1.3, beak_, 0.3, loc=P(156.0, 1.3, 14.4), name="beak")
    K.ball(P(154.7, -0.6, 17.3), 0.62, S.bsdf("eye", "#140102", rough=0.08, coat=1.0)[0], seg=16)
    K.ball(P(154.9, -0.8, 17.8), 0.2, S.bsdf("glint", "#FFFFFF", emit="#FFFFFF", emit_k=1.0)[0], seg=12)
    for a, L, x, y, cu in ((172, 21, 152.6, -1.6, -0.45), (182, 19, 151.6, 0.0, -0.50), (192, 16, 150.8, 1.8, -0.55), (160, 10, 153.6, -2.0, -0.30)):  # its crest, streaming back
        plume(x, y, a, L, 2.5, mats["mid"], 13.2, cu, 1.0)
    # The foot of the card: a small flame with a feather each way.
    for e in (1, -1):
        for a, L, wd in ((-3, 46, 6.0), (-12, 33, 5.4), (13, 30, 5.2), (4, 26, 4.6)):
            plume(150 + e * 3, 106.6, a if e > 0 else 180 - a, L, wd, mats["a" if L in (26, 30) else "b"], 2.6, 0.4 * e)
    for a, cu, L in ((90, 0, 13), (62, 0.5, 10.5), (118, -0.5, 10.5)):
        plume(150, 109, a, L, 5.0, mats["wings"], 4.4, cu)
    gem_cut(150, 107.4, 5.2, 7.4, gem_mat("spark", "#FF7A10", "#FFB030", 1.0 if layer == "wings" else 0.4, 0.5), gold_, z=7.0)


RAILS = {
    "frame.bronze": (bronze, ["vents"]),
    "frame.silver": (silver, ["gems"]),
    "frame.diamond": (diamond, ["a", "b", "c"]),
    "frame.neon-circuit": (neon_circuit, ["a", "b", "c", "core"]),
    "frame.championship": (championship, ["ruby"]),
    "frame.s1-surge": (surge, ["water"]),
    "frame.firebird": (firebird, ["a", "b", "wings"]),
}
LOOK = {"frame.diamond": {"deep": 1.35, "sat": 1.15}, "frame.championship": {"deep": 1.5, "sat": 1.1}, "frame.silver": {"ev": -0.32, "deep": 1.3}, "frame.bronze": {"ev": -0.28, "sat": 1.12, "deep": 1.15}, "frame.firebird": {"ev": 0.22, "sat": 1.12, "deep": 1.35, "bloom": 0.34, "start": 0.7}, "frame.neon-circuit": {"ev": -0.3, "deep": 1.3}, "frame.s1-surge": {"ev": -0.34, "sat": 1.18, "deep": 1.5}}

# The shine pass (25 Dec 2026): how these are finished (shop_shine.develop), and the glints each light carries.
SHINE = {
    "frame.diamond": {
        "window": (12, 11, 11, 11),
        "ev": -1.5, "bloom": 0.4, "start": 0.7, "sat": 1.25, "deep": 1.15, "clarity": 0.3, "pop": 0.45,
        "glints": {
            "c": [(132, -8, 8, "#8CE8FF", 0.9), (150, 106, 6, "#8CE8FF", 0.6)],
            "a": [(4, 3, 10, "#8CE8FF", 0.75), (296, 3, 10, "#8CE8FF", 0.75), (4, 109, 6, "#8CE8FF", 0.6), (296, 109, 6, "#8CE8FF", 0.6)],
            "b": [(72, 2, 5, "#CFF2FF", 0.6), (228, 2, 5, "#CFF2FF", 0.6), (60, 106, 6, "#CFF2FF"), (222, 106, 6, "#CFF2FF")],
        },
    },
    "frame.championship": {
        "window": (10.5, 10.5, 10.5, 10.5),
        "ev": -0.8, "bloom": 0.42, "start": 0.75, "sat": 1.08, "deep": 1.08, "clarity": 0.3, "pop": 0.45,
        "glints": {"ruby": [(139, -4, 5, "#FFE0A0", 0.6), (78, 107, 7, "#FFC0A0"), (222, 107, 7, "#FFC0A0"), (92, 3, 6, "#FFC0A0"), (208, 3, 6, "#FFC0A0")]},
    },
    "frame.firebird": {
        "window": (9, 15.5, 9, 14.5),
        "ev": -0.45, "bloom": 0.55, "start": 0.6, "sat": 1.1, "deep": 1.15, "clarity": 0.32, "pop": 0.45,
        "glints": {"wings": [(152, -2, 5, "#FFD890", 0.6), (150, 107, 7, "#FFD890", 0.7)], "a": [(20, 8, 6, "#FFD890", 0.6), (280, 8, 6, "#FFD890", 0.6)]},
    },
    "frame.s1-surge": {
        "window": (10.5, 14.5, 10.5, 14.5),
        "ev": -0.9, "bloom": 0.45, "start": 0.7, "sat": 1.25, "deep": 1.12, "clarity": 0.32, "pop": 0.45,
        "glints": {"water": [(164, -5, 5, "#A0F0FF", 0.8), (90, 107, 7, "#60C0FF"), (210, 107, 7, "#60C0FF")]},
    },
    "frame.bronze": {
        "window": (11.5, 11, 11, 11),
        "ev": -0.8, "bloom": 0.45, "start": 0.85, "sat": 1.05, "deep": 1.15, "clarity": 0.35, "pop": 0.6,
        "glints": {"vents": [(14, 6, 5, "#FFD0A0", 0.6), (286, 6, 5, "#FFD0A0", 0.6), (112, 4, 5, "#FFD0A0", 0.6), (188, 4, 5, "#FFD0A0", 0.6)]},
    },
    "frame.silver": {
        "window": (11, 11, 11, 11),
        "ev": -1.0, "bloom": 0.4, "start": 0.75, "sat": 1.2, "deep": 1.12, "clarity": 0.3, "pop": 0.45,
        "glints": {"gems": [(138, -6, 6, "#A0C8FF", 0.7), (8, 3, 7, "#A0C8FF", 0.8), (292, 3, 7, "#A0C8FF", 0.8), (90, 107, 5, "#CFE4FF", 0.7), (210, 107, 5, "#CFE4FF", 0.7)]},
    },
    "frame.gold": {
        "window": (11, 11, 11, 11),
        "ev": -0.7, "bloom": 0.42, "start": 0.85, "sat": 1.0, "deep": 1.2, "clarity": 0.38, "pop": 0.6,
        "glints": {None: [(150, -2, 6, "#FFE8A0", 0.7), (10, 4, 6, "#FFE8A0", 0.7), (290, 4, 6, "#FFE8A0", 0.7), (14, 106, 5, "#FFE8A0", 0.6), (286, 106, 5, "#FFE8A0", 0.6)]},
    },
    "frame.obsidian": {
        "window": (11, 11, 11, 11),
        "ev": -0.7, "bloom": 0.6, "start": 0.6, "sat": 1.2, "deep": 1.1, "clarity": 0.3, "pop": 0.45,
        "glints": {"gems": [(10, 6, 7, "#E0A0FF", 0.8), (290, 6, 7, "#E0A0FF", 0.8), (12, 105, 6, "#E0A0FF", 0.7), (288, 105, 6, "#E0A0FF", 0.7)]},
    },
    "frame.neon-circuit": {
        "window": (11, 11, 11, 11),
        "ev": -0.6, "bloom": 0.6, "start": 0.6, "sat": 1.2, "deep": 1.1, "clarity": 0.3, "pop": 0.45,
    },
}
