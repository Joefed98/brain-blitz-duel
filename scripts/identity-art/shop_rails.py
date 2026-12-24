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
import studio
from frame_build import F
from shop_frames import FOUR, P, at, dim, ellipse, gem_cut, gem_mat, leaf, meshw, mirror, plaque, prism, rail, rich, strips, turn, wire
from shop_kit import bolt_outline, bsdf, lamp, mth


def swept(path, widths, high, mat, m=6, z=1.0, lift=None, name="swept"):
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
    for key, v in (("t", np.repeat(np.linspace(0, 1, len(p))[:, None], len(s), 1)), ("s", np.repeat(s[None], len(p), 0))):
        a = ob.data.attributes.new(key, "FLOAT", "POINT")
        a.data.foreach_set("value", v.astype(np.float32).ravel())
    return ob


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
    strips(17000, "#FFE2C4")
    dim(front=0.6)
    b = rich("#B5662E", 0.22, "bronze")
    edge = rich("#D98C4A", 0.14, "bronze.edge")
    dark = rich("#2C1A12", 0.35, "bronze.dark")
    fire = lamp("fire", "#FF5200", 0.42, glow=0.6) if layer else S.bsdf("fire.off", "#3A1206", rough=0.4, emit="#FF4A08", emit_k=0.06)[0]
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
        for x, y in ((0.8, 1.2), (21, -0.3), (-0.6, 19)):
            bx, by = at(sx, sy, x, y + 1.0)
            F.disc(bx, by, 2.4, 1.2, dark, z=6.0, bevel=0.2, vertices=32)
            prism([(1.75 * math.cos(a), 1.75 * math.sin(a)) for a in np.arange(6) / 6 * math.tau + 0.3], 6.4, 8.2, edge, 0.3, loc=P(bx, by), name="bolt")
    # The vents in the ends: slats leaning like a grille, fire between.
    for sx in (1, -1):
        cx = 3.0 if sx > 0 else 297.0
        plaque([(-6.8, -23), (6.4, -23), (6.4, 23), (-6.8, 23)] if sx > 0 else [(-6.4, -23), (6.8, -23), (6.8, 23), (-6.4, 23)], cx, 56, 0.0, 2.2, dark, 0.6)
        plaque([(-4.8, -20), (4.8, -20), (4.8, 20), (-4.8, 20)], cx, 56, 2.0, 2.7, fire, 0.1)
        for k in range(5):
            y = 56 + (k - 2) * 8.6
            q = [(-6.2, -1.7 - 1.6 * sx), (6.2, -1.7 + 1.6 * sx), (6.2, 1.7 + 1.6 * sx), (-6.2, 1.7 - 1.6 * sx)]
            plaque(q, cx, y, 2.0, 5.2, edge if k % 2 == 0 else b, 0.6)
    # The checkerboard, set in a frame of its own.
    light = rich("#E8B07A", 0.18, "check.light")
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
    strips(19000, "#EAF2FF")
    dim(front=0.62)
    a = rich("#E4EAF6", 0.09, "silver")
    b = rich("#8FA0C0", 0.2, "silver.deep")
    dark = rich("#28324E", 0.3, "silver.dark")
    gem = gem_mat("sapphire", "#0424C0", "#0C50FF", 0.8 if layer else 0.3, 0.9 if layer else 0.2)
    rail([(-4.8, 0.2, 0), (-4.6, 2.0, 0), (-3.4, 2.0, 1), (-3.0, 3.4, 1), (-1.4, 3.4, 2), (-1.0, 1.8, 2), (0.8, 1.8, 0), (1.2, 4.2, 0), (2.6, 4.2, 1), (3.0, 2.4, 1), (4.4, 2.4, 0), (4.6, 0.2, 0)], [a, b, dark], 5.4)

    def blade(x, y, ang, L, w, z, mat):
        q = [(0, -w * 0.34), (L * 0.84, -w / 2), (L, 0), (L * 0.84, w / 2), (0, w * 0.34)]
        ob = prism(q, z, z + 1.5, mat, 0.55, loc=P(x, y), rot=(0, 0, math.radians(ang)), name="blade")
        rib = prism([(2, -0.35), (L * 0.9, -0.35), (L * 0.95, 0), (L * 0.9, 0.35), (2, 0.35)], z + 1.3, z + 2.2, b if mat is a else a, 0.2, loc=P(x, y), rot=(0, 0, math.radians(ang)), name="rib")
        return ob, rib

    for sx, sy in FOUR:
        x, y = at(sx, sy, 6.5, 6.5)
        for k, (ang, L) in enumerate(((3, 44), (12, 35), (22, 27), (33, 20))):  # out along each rail, over the edge
            blade(*at(sx, sy, 7, 6), turn(sx, sy, ang), L, 6.6, 6.4 - k * 1.3, a if k % 2 == 0 else b)
            blade(*at(sx, sy, 6, 7), turn(sx, sy, -90 - ang), L * 0.76, 6.6, 6.4 - k * 1.3, a if k % 2 == 0 else b)
        for ang, L in ((135, 17), (112, 15.5), (158, 15.5)):
            blade(*at(sx, sy, 7, 7), turn(sx, sy, ang), L, 6.6, 5.0, a if ang == 135 else b)
        blade(*at(sx, sy, 6, 6), turn(sx, sy, -45), 15, 8, 5.4, b)
        gem_cut(x, y, 15.5, 9.4, gem, a, z=8.2, ang=turn(sx, sy, -45), collet=1.2)
    for cy, s in ((5.4, 1), (106.6, -1)):
        k = 1.0 if s > 0 else 0.72
        for i, (ang, L) in enumerate(((0, 47), (11, 37), (24, 28), (40, 21), (61, 16.5))):
            for q in (ang, 180 - ang):
                blade(150, cy, q * s, L * k, 6.8 * k, 6.6 - i * 0.9, a if i % 2 == 0 else b)
        blade(150, cy, 90 * s, 16.5 * k, 8 * k, 2.6, a)
        if s > 0:
            blade(150, cy, -90, 10.5, 9, 4.6, b)
        gem_cut(150, cy - 0.6 * s, 8.8 * k, 17 * k, gem, a, z=9.0, collet=1.22)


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
    strips(17000, "#F2F8FF")
    dim(front=0.5, world=0.8)
    w = rich("#8C9CBC", 0.12, "white gold")

    def stones(name, k):
        # A deep ice blue, a paler one and a white: the same stone cut from three parcels.
        looks = (("#021036", "#0A50C8", "#4CB0FF"), ("#04142E", "#2A7CC8", "#9CD4FA"), ("#0A1C38", "#5E9CD0", "#D4ECFC"))
        return [_fire(f"{name}{i}", k, 0.5 if k > 0.6 else 0.0, *q) for i, q in enumerate(looks)]

    zone = {z: stones(z, 0.8 if layer == z else 0.12) for z in "abc"}
    big = _fire("crown", 0.9 if layer == "c" else 0.14, 0.8 if layer == "c" else 0.0, "#010C38", "#0050E0", "#30A8FF")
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

    step = 5.1
    for y in (5.4, 106.6):
        n = int(252 / step)
        for i in range(n):
            x = 24 + (i + 0.5) * 252 / n
            d = abs(x - 150)
            baguette(x, y, 90, 5.9, step * 0.94, zone["b"][int(rng.choice(3, p=(0.25, 0.45, 0.3)))]).name = "splinter"
    for x in (5.4, 294.6):
        for i in range(13):
            baguette(x, 56 + (i - 6) * step, 0, 5.9, step * 0.94, zone["b" if abs(i - 6) < 4 else "a"][int(rng.choice(3, p=(0.25, 0.45, 0.3)))]).name = "splinter"
    # The corners: a big square-set stone turned on its point, long stones raying off it.
    for sx, sy in FOUR:
        plaque([(p[0] * sx, p[1] * sy) for p in ((-9, 9), (17, 6.5), (20, 0), (9, -5), (5, -9), (0, -20), (-6.5, -17))], *at(sx, sy, 5, 5), 0.2, 3.0, w, 0.8)
        for ang, L in ((2, 19), (-92, 17), (24, 14), (-114, 13), (135, 6.5), (105, 6.5), (165, 6.5), (-45, 12)):
            q = math.radians(ang)
            cx, cy = at(sx, sy, 5.4 + (5.6 + L / 2) * math.cos(q), 5.4 - (5.6 + L / 2) * math.sin(q))
            baguette(cx, cy, turn(sx, sy, ang), L, 4.6, zone["a"][1 + (abs(ang) % 2)], z=3.0)
            wire([P(*at(sx, sy, 5.4 + d * math.cos(q), 5.4 - d * math.sin(q)), 2.6) for d in (4, 6.6 + L)], 1.5, w)
        _brilliant(*at(sx, sy, 5.4, 5.4), 6.6, zone["a"][0], w, z=4.6, spin=0.2)
    # The crown: tall stones leaning away from the great one.
    for cy, s, k in ((8.0, 1, 1.0), (106.4, -1, 0.62)):
        for i in range(9):
            for q in (-1, 1):
                x = 150 + q * (15.5 + i * 5.5) * k
                L = (17.5 - i * 1.15) * k
                baguette(x, cy - s * (L * 0.18), 90 + q * (-20 + i * 1.6) * s * -1, L, 5.0 * k, zone["c" if i < 5 else "b"][int(rng.choice(3, p=(0.3, 0.4, 0.3)))], z=3.2)
        path = [P(150 + x * k, cy + s * 2.6 * k, 3.0) for x in np.linspace(-64, 64, 40)]
        wire(path, 1.5 * k, w)
        if s > 0:
            for q in range(14):
                a = q / 14 * math.tau
                _brilliant(150 + 15.2 * math.cos(a), cy - 15.2 * math.sin(a) * 0.98, 1.9, zone["c"][2], w, z=4.0, claws=False)
            _brilliant(150, cy, 12.6, big, w, z=5.0, spin=math.pi / 8)
        else:
            _brilliant(150, cy, 6.4, big, w, z=4.6, spin=math.pi / 8)


# ================================================================================================= Neon Circuit


def neon_circuit(layer=None):
    """Neon Circuit (pass): gunmetal armour with its wiring on show. From each corner a turquoise line leaves a pad,
    steps round the plates and runs to a coil of hot pink light over the middle. Layers: "a", "b", "c" (the lines'
    far, middle and near parts, the current running to the coil) and "core" (the coil, and the pink lights in the ends)."""
    strips(9000, "#C9D4FF")
    dim(front=0.35, key=0.7, world=0.5)
    g = rich("#4A5470", 0.26, "gunmetal")
    hi = rich("#8A96B8", 0.2, "gunmetal.edge")
    dark = rich("#141828", 0.4, "gunmetal.dark")
    lit = {z: lamp("cy" + z, "#00D8E8", 1.9, glow=1.0) for z in "abc"}
    un = S.bsdf("cy.off", "#0A5A6A", rough=0.2, coat=1.0, emit="#00C8E0", emit_k=0.35)[0]
    core = lamp("pink", "#FF1090", 1.9, glow=1.3) if layer == "core" else S.bsdf("pink.off", "#6A0A44", rough=0.15, coat=1.0, emit="#FF1090", emit_k=0.35)[0]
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
    for cy, s, k in ((5.6, 1, 1.0), (106.8, -1, 0.72)):
        q = lambda pts: [(x * k, y * k * s) for x, y in pts]
        plaque(mirror(q([(0, 12.5), (15, 12.5), (22, 8), (44, 6.6), (48, 0), (42, -5.6), (22, -7), (16, -10.5), (0, -10.5)])), 150, cy, 0.0, 3.6, g, 1.0)
        for e in (-1, 1):
            plaque([(e * x, y) for x, y in q([(22, 5.6), (39, 4.2), (41.5, 0), (38, -3), (22, -4.4)])], 150, cy, 3.4, 5.6, hi, 0.7)
            plaque([(e * x, y) for x, y in q([(26, 2.6), (35, 2.0), (36.6, 0), (34.6, -1.0), (26, -1.6)])], 150, cy, 5.4, 6.5, core, 0.3)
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
    strips(19000)
    dim(front=0.7)
    g = rich("#EDAA34", 0.12)
    pale = rich("#F6C860", 0.2)
    deep = rich("#A8661A", 0.28)
    ruby = gem_mat("ruby", "#90000F", "#F00418", 0.75 if layer else 0.22, 0.6 if layer else 0.0)
    enamel = S.bsdf("ruby.enamel", "#86000F", rough=0.06, coat=1.0, emit="#F00418", emit_k=0.32 if layer else 0.02, glow=0.3 if layer else 0.0)[0]
    silk = S.bsdf("ribbon", "#B80A20", rough=0.35, sheen=0.5, coat=0.3)[0]
    rail([(-4.8, 0.2, 0), (-4.6, 2.2, 0), (-3.9, 3.4, 0), (-3.0, 3.4, 0), (-2.5, 2.0, 1), (2.5, 2.0, 1), (3.0, 3.6, 0), (3.9, 3.6, 0), (4.6, 2.2, 0), (4.8, 0.2, 0)], [g, enamel], 5.4)
    # Wings: three rows of feathers from the shoulder, the longest on the outside, reaching in along the top rail.
    for sx in (1, -1):
        root = at(sx, 1, 5.0, 17.0)
        for row, (n, a0, a1, L0, L1, wd, z, mat) in enumerate(((9, 4, 118, 47, 17, 6.4, 2.0, g), (8, 6, 112, 32, 12, 5.8, 4.2, pale), (6, 10, 105, 19, 8, 5.2, 6.2, g))):
            for i in range(n):
                t = i / (n - 1)
                a = a0 + (a1 - a0) * t
                L = (L0 + (L1 - L0) * t**0.8) * (1 - 0.42 * math.sin(math.radians(a)) ** 2)  # the upright ones shorter: the wing sweeps in along the rail
                x = root[0] + sx * 3.0 * math.cos(math.radians(a))
                y = root[1] - 6.5 * math.sin(math.radians(a)) - 2.0 * (1 - t)
                leaf(x, y, turn(sx, 1, a), L, wd, mat, z=z + 0.18 * i, lift=1.6, bend=0.10 * sx, cup=1.1, tip=1.9, name="feather")
        for ang, L in ((-88, 34), (-80, 24), (-97, 24)):
            leaf(*at(sx, 1, 4.6, 20), turn(sx, 1, ang), L, 6.0, g, z=2.4, lift=0.8, cup=1.1, tip=1.8)
        gem_cut(*at(sx, 1, 6.4, 18.0), 9.2, 11.5, ruby, pale, z=7.4)
    # The foot corners: a ruby in a gold shield, and a leaf each way.
    for sx in (1, -1):
        x, y = at(sx, -1, 6, 6)
        for ang, L in ((4, 38), (-94, 32), (17, 26), (-107, 22), (135, 13)):
            leaf(*at(sx, -1, 6, 6), turn(sx, -1, ang), L, 6.2, g, z=2.4, lift=1.0, cup=1.1, tip=1.7)
        gem_cut(x, y, 13, 9.4, ruby, pale, z=5.2, ang=turn(sx, -1, -45))
    for ang, L in ((4, 34), (176, 34), (16, 24), (164, 24)):
        leaf(150 + (30 if ang < 90 else -30), 106.0, -ang, L, 6.0, g, z=2.4, lift=1.0, cup=1.1, tip=1.7)
    # The title's plaque (the app writes CHAMPION on it), a ruby at each end.
    navy = S.bsdf("plaque.navy", "#060A22", rough=0.12, coat=1.0)[0]
    for hw, hh, z0, z1, mat, bev in ((31, 6.6, 2.0, 5.6, g, 0.9), (28.4, 4.7, 5.0, 6.2, pale, 0.4), (27.4, 3.9, 5.8, 6.5, navy, 0.15)):
        plaque([(-hw, 0), (-hw + hh, -hh), (hw - hh, -hh), (hw, 0), (hw - hh, hh), (-hw + hh, hh)], 150, 105, z0, z1, mat, bev)
    for e in (-1, 1):
        gem_cut(150 + e * 33.5, 105, 7.5, 7.5, ruby, pale, z=5.0, ang=45)
    # The ribbon.
    for e in (-1, 1):
        t = np.linspace(0, 1, 40)
        path = [(150 + e * (6 + 43 * q), 14.0 - 4.4 * math.sin(q * math.pi * 1.5) + 2.0 * q) for q in t]
        swept(path, 8.0 * (1 - 0.1 * t), 0.10, silk, z=3.6, lift=1.8 * np.sin(t * math.pi * 3) + 1.0)
        tail = [(150 + e * (49 + 10 * q), 16.8 - 8.2 * q + 5.0 * q * q) for q in np.linspace(0, 1, 14)]
        swept(tail, 7.2, 0.10, silk, z=2.6)
    # The cup: turned on a lathe and laid on its back, so it stands proud of the card.
    prof = [(0, -14.0), (6.4, -14.0), (6.6, -13.0), (5.6, -12.2), (3.2, -11.2), (1.7, -9.4), (1.5, -7.8), (2.6, -6.8), (1.6, -5.8), (3.6, -4.6), (6.8, -2.2), (8.6, 1.4), (9.2, 5.6), (9.0, 8.0), (10.0, 9.0), (10.0, 9.9), (8.8, 9.9), (8.0, 8.4), (0, 6.6)]
    cup = K.lathe([(r * 0.98, h * 0.98) for r, h in prof], g, seg=96, sharp=28, name="cup")
    cup.rotation_euler = (math.radians(-64), 0, 0)
    cup.location = P(150, 5.6, 7.0)
    for e in (-1, 1):
        h = [(150 + e * (8.6 + 6.4 * math.sin(q * math.pi) ** 0.8 - 3.6 * q), 5.6 - (7.6 - 11.2 * q) * 0.9, 8.6) for q in np.linspace(0, 1, 26)]
        wire([P(*p) for p in h], 1.05, pale)
    prism(bolt_outline(0.105), 0, 1.4, ruby, 0.3, loc=P(150, 3.6, 15.0), rot=(math.radians(26), 0, 0), name="bolt")
    for e in (-1, 1):  # a spray each side of it
        for k, (dx, dy, a, L) in enumerate(((13, 8.5, 12, 13), (15, 3.6, 34, 12), (15.6, -1.4, 55, 11), (14.6, -6.4, 76, 9.5))):
            leaf(150 + e * dx, 5.6 + dy, a if e > 0 else 180 - a, L, L * 0.36, pale, z=4.0 + 0.5 * k, lift=1.6, cup=1.2)


# ================================================================================================= Season 1 Surge


def surge(layer=None):
    """Season 1 Surge (earned): the season was called Surge, so the frame breaks. A wave rises out of each end, throws
    its crest over the corner and curls; water runs along both rails in twisted ropes to a cut shield with the season's
    number. Layers: "water" (the light through the crests)."""
    strips(13000, "#D4ECFF")
    dim(front=0.55, world=0.8)
    ag = rich("#9FB4DC", 0.12, "steel")
    dark = rich("#1E2E5C", 0.3, "steel.dark")
    k = 0.62 if layer else 0.08
    m, nt, p = S.bsdf("water", "#0A6ACC", rough=0.07, coat=1.0, spec=0.9, emit="#00C8F0", emit_k=0.0)
    T, W_ = attr(nt, "t"), attr(nt, "s")
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(mth(nt, "MULTIPLY", T, 3.0), comb.inputs[0])
    nt.links.new(mth(nt, "MULTIPLY", W_, 6.0), comb.inputs[1])
    n = K.noise(nt, comb.outputs[0], 1.7, 5.0, 0.6, 0.5)
    q = mth(nt, "ADD", mth(nt, "MULTIPLY", T, 0.75), mth(nt, "MULTIPLY", mth(nt, "SUBTRACT", n, 0.45), 1.1))
    col = K.ramp(nt, [(0.0, "#04246E"), (0.35, "#0A62C8"), (0.62, "#10B4E0"), (0.82, "#7CF0F4"), (1.0, "#F4FFFF")], q)
    nt.links.new(col, p.inputs["Base Color"])
    nt.links.new(K.ramp(nt, [(0.0, "#0030A0"), (0.5, "#00A8E8"), (1.0, "#50FFF0")], q), p.inputs["Emission Color"])
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "MAXIMUM", q, 0.05), k), p.inputs["Emission Strength"])
    K.bump(nt, p, n, 0.7, 0.9)
    foam = S.bsdf("foam", "#E4F8FF", rough=0.5, sheen=0.3, emit="#8CE8FF", emit_k=0.3 if layer else 0.06)[0]
    rail([(-4.8, 0.2, 0), (-4.4, 2.6, 0), (-3.4, 3.0, 0), (-2.8, 1.4, 1), (2.8, 1.4, 1), (3.4, 3.0, 0), (4.4, 2.6, 0), (4.8, 0.2, 0)], [ag, dark], 5.4)
    # Two ropes of water twisted along each rail.
    for y in (5.4, 106.6):
        for ph in (0, math.pi):
            t = np.linspace(0, 1, 260)
            x = 20 + 260 * t
            path = np.stack([x, y + 1.9 * np.sin(x * 0.15 + ph)], -1)
            swept(path, 3.6 + 0.9 * np.cos(x * 0.15 + ph), 0.34, m, z=1.6, lift=1.3 + 1.2 * np.cos(x * 0.15 + ph))
    rng = np.random.default_rng(115)
    cs, rs = [], []
    from shop_scenes import swarm

    for sx, sy in FOUR:
        big = 1.0 if sy > 0 else 0.72
        mv = lambda pts: [at(sx, sy, 6 + (x - 6) * big, 6 + (y - 6) * big) for x, y in pts]
        # Each crest: up the side, over the corner, and round into its curl.
        for j, (cx, cy, r0, r1, a0, a1, foot, w, z) in enumerate(((13.5, 11.5, 15.5, 3.4, 205, -165, 60, 10.5, 2.4), (12.0, 14.0, 11.4, 2.6, 200, -120, 50, 7.0, 4.4), (16, 9.5, 19.0, 9.0, 190, 20, 40, 6.4, 1.4))):
            c = arc(cx, cy, r0, r1, a0, a1, 60)
            up = [(3.4 + 1.2 * math.sin(u * 5), foot * (1 - u) + c[0][1] * u) for u in np.linspace(0, 1, 26, endpoint=False)]
            up = [(x + (c[0][0] - x) * u**3, y) for (x, y), u in zip(up, np.linspace(0, 1, 26))]
            path = np.array(mv(up + c))
            t = np.linspace(0, 1, len(path))
            wd = w * big * np.interp(t, [0, 0.25, 0.5, 0.8, 1], [0.25, 0.75, 1.0, 0.62, 0.12])
            swept(path, wd, 0.40, m, z=z, lift=2.4 * np.sin(t * math.pi))
            tan = np.gradient(path, axis=0)
            nr = np.stack([-tan[:, 1], tan[:, 0]], -1) / np.linalg.norm(tan, axis=1)[:, None]
            out = 1 if (sx * sy) > 0 else -1
            for _ in range(int(560 * big)):
                i = int(np.clip(rng.beta(3.2, 1.7), 0, 0.999) * len(path))
                d = abs(rng.normal())
                e = path[i] + nr[i] * out * (wd[i] * 0.42 + d * 1.3) + rng.normal(size=2) * 0.5
                cs.append(P(e[0], e[1], z + 2.4 * math.sin(t[i] * math.pi) + rng.uniform(0.4, 2.6)))
                rs.append(rng.uniform(0.25, 1.0) * math.exp(-d * 0.45))
        for _ in range(26):  # drops thrown clear
            a = math.radians(rng.uniform(40, 175))
            d = rng.uniform(14, 21) * big
            x, y = 12 + d * math.cos(a), 12 - d * math.sin(a)
            if x > -9 and y > -9:
                cs.append(P(*mv([(x, y)])[0], rng.uniform(2, 6)))
                rs.append(rng.uniform(0.3, 0.85))
    swarm(cs, rs, foam, sub=2)
    # The shield and its number.
    hexa = lambda r, sq=1.0: [(r * math.cos(a) * sq, r * math.sin(a)) for a in np.arange(6) / 6 * math.tau + math.pi / 6]
    for e in (-1, 1):
        for a, L in ((0, 34), (15, 26), (-15, 26)):
            S.shard(150 + e * 6, 5.6, a if e > 0 else 180 - a, L, 6.4, ag, z=1.2, lift=0.8, sides=5, base=0.7)
    plaque(hexa(15.2), 150, 5.6, 0.4, 5.4, ag, 1.2)
    plaque(hexa(12.6), 150, 5.6, 5.0, 6.4, dark, 0.4)
    gem = gem_mat("shield", "#0478D8", "#10B8FF", 0.8 if layer else 0.4, 0.6 if layer else 0.0)
    v = [(*q, 6.4) for q in hexa(11.2)] + [(*q, 9.0) for q in hexa(8.2)]
    ob = meshw("shield", v, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)] + [tuple(range(6, 12))], gem)
    ob.location = P(150, 5.6)
    one = [(-3.6, -6.0), (3.9, -6.0), (3.9, -3.7), (1.7, -3.7), (1.7, 6.2), (-0.6, 6.2), (-3.7, 4.4), (-3.7, 2.0), (-1.1, 3.1), (-1.1, -3.7), (-3.6, -3.7)]
    plaque(one, 150, 5.6, 8.8, 10.6, S.bsdf("one", "#F6FBFF", rough=0.2, coat=1.0, emit="#FFFFFF", emit_k=0.35)[0], 0.35)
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
    strips(9000, "#FFD8A8")
    dim(front=0.45, key=0.8, world=0.7)
    gold_ = rich("#E89A2C", 0.16)

    def fire(name, on, roots="#6A0406", mids="#E02408", tips="#FFB428"):
        m, nt, p = S.bsdf(name, "#C02008", metallic=0.35, rough=0.24, coat=0.8, coat_rough=0.08, emit="#FF5010", emit_k=0.0, glow=0.55 if on else 0.0)
        T, W_ = attr(nt, "t"), attr(nt, "s")
        c = K.ramp(nt, [(0.0, roots), (0.4, mids), (0.75, "#FF6A10"), (1.0, tips)], T)
        nt.links.new(c, p.inputs["Base Color"])
        nt.links.new(c, p.inputs["Emission Color"])
        quill = mth(nt, "POWER", mth(nt, "SUBTRACT", 1.0, mth(nt, "ABSOLUTE", W_)), 3.0)
        k = mth(nt, "ADD", mth(nt, "MULTIPLY", quill, 0.7), mth(nt, "POWER", T, 1.6))
        nt.links.new(mth(nt, "MULTIPLY", k, 1.05 if on else 0.13), p.inputs["Emission Strength"])
        barbs = mth(nt, "SINE", mth(nt, "ADD", mth(nt, "MULTIPLY", T, 70.0), mth(nt, "MULTIPLY", mth(nt, "ABSOLUTE", W_), -9.0)))
        K.bump(nt, p, barbs, 0.35, 0.25)
        return m

    mats = {z: fire("fire." + z, layer == z) for z in ("a", "b", "wings")}
    ember = S.bsdf("ember", "#3A0608", 0.4, 0.3, coat=0.8, emit="#FF2A08", emit_k=0.12)[0]
    rail([(-3.0, 0.2, 0), (-2.8, 1.8, 0), (-2.0, 2.8, 0), (-1.2, 1.8, 1), (1.2, 1.8, 1), (2.0, 2.8, 0), (2.8, 1.8, 0), (3.0, 0.2, 0)], [gold_, ember], 5.4)

    def plume(x, y, ang, L, wd, mat, z=2.4, curl=0.6, lift=2.0):
        """A flame-shaped feather: it leaves along `ang` (90 is up) and curls by `curl` radians on its way."""
        n = 26
        t = np.linspace(0, 1, n)
        a = math.radians(ang) + curl * t**1.4 * 1.6
        dx = np.cumsum(np.cos(a)) * L / n
        dy = np.cumsum(np.sin(a)) * L / n
        w = wd * np.sin(np.pi * np.clip(t, 0, 1) ** 0.62) ** 0.9 + 0.10
        return swept(np.stack([x + dx, y - dy], -1), w, 0.26, mat, z=z, lift=lift * t, m=5, name="plume")

    def corner(sx, sy, k):
        c = lambda x, y: at(sx, sy, x, y)
        flip = sx * sy  # a mirrored corner curls the other way
        pl = lambda x, y, a, L, wd, mat, z, curl, lift=2.0: plume(*c(x, y), turn(sx, sy, a), L * k, wd * k, mats[mat], z, curl * flip, lift)
        # Along the top (a long sweep), down the side, and the fan over the corner itself.
        for x, y, a, L, wd, mat, z, curl in (
            (9, 6, -8, 54, 7.4, "b", 1.8, 0.42), (10, 7, -20, 40, 6.8, "b", 3.0, 0.55), (8, 6, 4, 36, 6.4, "b", 2.6, 0.5), (9, 8, -32, 26, 6.0, "a", 4.0, 0.6),
            (6, 9, -82, 47, 7.4, "b", 1.8, -0.42), (7, 10, -70, 35, 6.8, "b", 3.0, -0.55), (6, 8, -94, 32, 6.4, "b", 2.6, -0.5), (8, 9, -58, 24, 6.0, "a", 4.0, -0.6),
            (9, 9, 22, 21, 6.0, "a", 4.2, 0.7), (9, 9, 60, 16.5, 5.6, "a", 4.6, 0.5), (9, 9, 100, 15.5, 5.4, "a", 5.0, 0.3), (9, 9, 135, 17.5, 6.0, "a", 5.6, 0.0), (9, 9, 170, 15.5, 5.4, "a", 5.0, -0.3), (9, 9, 210, 16.5, 5.6, "a", 4.6, -0.5), (9, 9, 248, 21, 6.0, "a", 4.2, -0.7)):
            pl(x, y, a, L, wd, mat, z, curl)
        F.disc(*c(9, 9), 3.6 * k, 3.0, gold_, z=7.0, bevel=1.3, vertices=40)

    for sx, sy in FOUR:
        corner(sx, sy, 1.0 if sy > 0 else 0.84)
    # The bird: two wings of three rows, a body, a crested head turned to one side.
    for e in (1, -1):
        for n, a0, a1, L0, L1, wd, z, x0 in ((10, 1, 74, 60, 17, 6.6, 3.0, 5.0), (8, 3, 66, 42, 13, 6.0, 5.2, 4.5), (6, 6, 56, 25, 9.5, 5.2, 7.2, 4.0)):
            for i in range(n):
                t = i / (n - 1)
                a = a0 + (a1 - a0) * t**1.15
                L = L0 + (L1 - L0) * t**0.62
                plume(150 + e * (x0 + 1.5 * (1 - t)), 9.5 - 3.5 * t, a if e > 0 else 180 - a, L, wd, mats["wings"], z + 0.15 * i, -0.22 * e, 1.6)
        for a, L in ((-14, 34), (-30, 22), (-48, 15.5)):  # its tail, under the wings
            plume(150 + e * 3, 11, a if e > 0 else 180 - a, L, 6.0, mats["b"], 2.4, 0.3 * e)
    for a, L, cu in ((-90, 13.5, 0.0), (-72, 13, 0.3), (-108, 13, -0.3)):
        plume(150, 11, a, L, 5.6, mats["b"], 4.4, cu)
    body = swept([(150 + 1.6 * math.sin(u * 3.0), 15.5 - 18.5 * u) for u in np.linspace(0, 1, 26)], 10.4 * np.interp(np.linspace(0, 1, 26), [0, 0.3, 0.62, 0.85, 1], [0.25, 1, 0.62, 0.52, 0.4]), 0.48, mats["wings"], z=8.0, lift=np.linspace(0, 2.4, 26))
    gm = S.bsdf("head", "#FF9A20", 0.5, 0.2, coat=1.0, emit="#FF8A18", emit_k=0.8 if layer == "wings" else 0.12)[0]
    K.ball(P(150.6, -3.4, 12.2), 2.9, gm)
    prism([(0, 1.7), (6.0, -0.9), (4.8, -1.5), (0, -1.5)], 0, 1.8, gold_, 0.5, loc=P(152.6, -3.6, 11.6), name="beak")
    K.ball(P(151.9, -4.2, 14.6), 0.62, S.bsdf("eye", "#1A0204", rough=0.1, coat=1.0)[0], seg=16)
    for a, L in ((150, 9.5), (128, 9), (172, 9)):
        plume(149.6, -4.4, a, L * 0.72, 2.6, mats["wings"], 12.0, -0.4)
    # The foot of the card: a small flame with a feather each way.
    for e in (1, -1):
        for a, L, wd in ((-2, 34, 6.0), (-14, 25, 5.4), (12, 22, 5.0)):
            plume(150 + e * 3, 106.6, a if e > 0 else 180 - a, L, wd, mats["b"], 2.6, 0.4 * e)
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
RAIL_SAT = {"frame.bronze": 1.25, "frame.silver": 1.15, "frame.diamond": 1.3, "frame.neon-circuit": 1.35, "frame.championship": 1.2, "frame.s1-surge": 1.3, "frame.firebird": 1.25}
