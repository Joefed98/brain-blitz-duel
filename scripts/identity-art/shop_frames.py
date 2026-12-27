"""
The shop art build's frames (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): nine frames modelled on the
frames' own stage (frame_build.stage: looking straight down on the card, 960 x 396 with a 10-unit margin, its own
shadow on the card), each with a silhouette and a subject of its own. Moving light is cut into layers as the card
arts' is, but a frame's layer is written with alpha (its light, straight over whatever is under it).

    <bpy venv>/bin/python scripts/identity-art/shop_frames.py [frame id …] [--samples=N] [--out=dir] [--check]

Masters: docs/art/blender/frames/<id>[.<layer>].webp; published: public/cosmetics/redrawn/frame{5,6}.<id>[.<layer>].webp.
"""
import io
import math
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))

import bpy  # noqa: E402
import numpy as np  # noqa: E402

import frame_build as FB  # noqa: E402
import shop_kit as K  # noqa: E402
import shop_print  # noqa: E402
import shop_shine as Z  # noqa: E402
import studio  # noqa: E402
from frame_build import F  # noqa: E402
from shop_kit import bolt_outline, bsdf, hexc, lamp, meshw, prism, wire  # noqa: E402

MASTERS, PUBLISHED = FB.MASTERS, FB.PUBLISHED
SAMPLES = 32
POLISH_SAMPLES = {
    "frame.s1-surge": 12, "frame.diamond": 12, "frame.firebird": 12, "frame.championship": 8,
    "frame.gold": 8, "frame.bronze": 8, "frame.silver": 8, "frame.obsidian": 8, "frame.neon-circuit": 8,
}
W, H = 300.0, 112.0


def P(x, y, z=0.0):
    """A card point (y down) in the frames' world (y up, z towards the viewer)."""
    return (x, -y, z)


def rail(profile, mats, inset=5.6, name="rail"):
    """A band swept round the card from its own profile: (across, height, material index)."""
    return F.band(name, mats, profile, scale=(1.0, 1.0), inset=inset)


def leaf(x, y, ang, L, wd, mat, z=2.6, lift=0.0, cup=0.9, crease=0.55, bend=0.0, tip=1.35, name="leaf"):
    """A leaf (or a feather's vane) lying on the card: `ang` its direction in degrees (0 right, 90 up on screen), a
    raised body with a sharp crease down its middle, its edges turned down."""
    n, m = 14, 4
    X, Y, Z = (np.zeros((n, 2 * m + 1)) for _ in range(3))
    for i, t in enumerate(np.linspace(0, 1, n)):
        half = wd / 2 * (math.sin(math.pi * t ** (1 / tip)) ** 0.8 if 0 < t < 1 else 0.0) + 0.02
        for j in range(-m, m + 1):
            v = j / m
            X[i, j + m] = t * L
            Y[i, j + m] = v * half + bend * L * t * t
            Z[i, j + m] = cup * wd * 0.22 * (1 - v * v) - (crease * wd * 0.12 if j == 0 else 0) + lift * t
    a = math.radians(ang)
    c, s = math.cos(a), math.sin(a)
    ob = K.grid_mesh(name, x + X * c - Y * s, -y + X * s + Y * c, z + Z, mat, smooth=True)
    ob.modifiers.new("sub", "SUBSURF").render_levels = 1
    return ob


def shard(x, y, ang, L, wd, mat, z=1.0, hi=None, lift=0.0, sides=6, waist=0.62, spin=0.3, base=0.55, name="shard"):
    """A pointed crystal lying along `ang`: faceted sides from a narrower foot to a waist, then its point."""
    hi = hi or wd * 0.5
    rings = [(0.0, base), (waist, 1.0), (waist + (1 - waist) * 0.45, 0.62)]
    v, f = [], []
    for t, k in rings:
        for i in range(sides):
            q = spin + i / sides * math.tau
            v.append((t * L, math.cos(q) * wd / 2 * k, z + hi + math.sin(q) * hi * k + lift * t))
    v.append((L, 0, z + hi + lift))
    for r in range(len(rings) - 1):
        for i in range(sides):
            f.append((r * sides + i, r * sides + (i + 1) % sides, (r + 1) * sides + (i + 1) % sides, (r + 1) * sides + i))
    top = (len(rings) - 1) * sides
    f += [(top + i, top + (i + 1) % sides, len(v) - 1) for i in range(sides)]
    f.append(tuple(range(sides))[::-1])
    a = math.radians(ang)
    c, s = math.cos(a), math.sin(a)
    return meshw(name, [(x + p * c - q * s, -y + p * s + q * c, r) for p, q, r in v], f, mat)


def plaque(outline, x, y, z0, z1, mat, bevel=0.5, name="plaque"):
    """A flat outline (card units, y up, about its own middle) raised off the card at (x, y)."""
    return prism(outline, z0, z1, mat, bevel, loc=P(x, y), name=name)


def mirror(pts):
    """The right half of an outline (y up), closed with its mirror image."""
    return pts + [(-x, y) for x, y in reversed(pts) if abs(x) > 1e-6]


def ellipse(rx, ry, n=64):
    return [(rx * math.cos(i / n * math.tau), ry * math.sin(i / n * math.tau)) for i in range(n)]


def gem_cut(x, y, w, h, mat, setting, z=2.0, ang=0.0, corner=0.32, collet=1.18, tall=0.5):
    """An emerald-cut stone (an octagon with a stepped crown) in a polished collet; `w` along `ang`."""
    def octa(k, inset=0.0):
        a, b = w / 2 * k - inset, h / 2 * k - inset
        c = min(a, b) * corner * 1.6
        return [(a, -b + c), (a, b - c), (a - c, b), (-a + c, b), (-a, b - c), (-a, -b + c), (-a + c, -b), (a - c, -b)]
    r = math.radians(ang)
    prism(octa(collet), 0.0, z + 0.25, setting, min(w, h) * 0.05, loc=P(x, y), rot=(0, 0, r), name="collet")
    levels = [(1.0, 0.0), (0.98, 0.12), (0.78, 0.34), (0.55, 0.5)]
    v, f = [], []
    for k, up in levels:
        v += [(px, py, z + min(w, h) * tall * up * 2 * 0.6) for px, py in octa(k)]
    for j in range(len(levels) - 1):
        f += [(j * 8 + i, j * 8 + (i + 1) % 8, j * 8 + 8 + (i + 1) % 8, j * 8 + 8 + i) for i in range(8)]
    top = (len(levels) - 1) * 8
    f.append(tuple(range(top, top + 8)))
    ob = meshw("gem", v, f, mat)
    ob.location, ob.rotation_euler = P(x, y), (0, 0, r)
    return ob


def gem_mat(name, colour, light, k=0.5, glow=0.6):
    """A cut stone seen from above: coloured glass over a bright foil, a little light of its own inside it."""
    m, nt, p = bsdf(name, colour, rough=0.02, coat=1.0, coat_rough=0.0, spec=1.0, emit=light, emit_k=k, glow=glow)
    # Each facet its own depth of colour, as a real stone's are.
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (-0.55, 0.6, 0.58)
    nt.links.new(geo.outputs["True Normal"], dot.inputs[0])
    s = K.mth(nt, "MULTIPLY", K.mth(nt, "POWER", K.mth(nt, "MAXIMUM", dot.outputs["Value"], 0.0), 3.0), k * 2.6)
    nt.links.new(K.mth(nt, "ADD", s, k * 0.25), p.inputs["Emission Strength"])
    return m


def strips(energy=26000, colour="#FFF6E6"):
    """Four long thin lights along the rails, so polished metal carries a crisp line (Top 500's)."""
    for (x, y), (tx, ty), (w, h) in (((150, -34), (150, 8), (280, 6)), ((150, 146), (150, 104), (280, 6)), ((-34, 56), (8, 56), (6, 100)), ((334, 56), (292, 56), (6, 100))):
        studio.area("strip", F.card_to_world(x, y, 70), F.card_to_world(tx, ty, 0), energy, w, colour, size_y=h)


def jewel(key="#FFFFFF", fill="#8FB4FF", base="#020308", gain=1.0, face=0.10):
    """How a jeweller lights metal: a dark room with a few bright windows. A face turned to the viewer gives back the
    dark, and every edge that leans towards a window flashes: hard light beside deep shade, at any size."""
    for n in ("front", "key", "rim", "fill"):
        bpy.data.lights[n].energy *= {"front": 0.0, "key": 0.55, "rim": 0.5, "fill": 0.15}[n]
    K.lobes(base, [((-0.55, 0.70, 0.62), 22.0, key, 5.5), ((0.25, 0.95, 0.30), 26.0, key, 7.0), ((0.75, -0.45, 0.55), 20.0, fill, 2.6), ((-0.95, -0.15, 0.35), 24.0, key, 3.0), ((0.98, 0.25, 0.30), 24.0, key, 4.0), ((-0.2, -0.95, 0.35), 18.0, fill, 2.0), ((0, 0, 1), 2.0, key, face)], gain)


def dim(front=1.0, key=1.0, rim=1.0, fill=1.0, world=1.0):
    """The stage's own lights turned down for a dark or a coloured material."""
    for n, k in (("front", front), ("key", key), ("rim", rim), ("fill", fill)):
        bpy.data.lights[n].energy *= k
    bpy.context.scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = world


def rich(colour, rough=0.14, name="rich", grain=1.0):
    """A polished metal in a deep colour (the film look pales a bright metal, so the metal itself is deeper)."""
    m, nt, p = bsdf(f"{name}.{colour}.{rough}", colour, metallic=1.0, rough=rough, coat=0.55, coat_rough=0.09)
    shade(nt, p, colour, grain=grain)
    return m


def shade(nt, p, colour, reach_=5.0, grain=1.0):
    """What years of polishing leave: the metal is bright where a cloth reaches and dark down between its forms."""
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.samples = 8
    ao.inputs["Distance"].default_value = reach_
    c = hexc(colour)
    mid = "#" + "".join(f"{int((v * 0.34) ** (1 / 2.2) * 255):02X}" for v in c[:3])
    hot = "#" + "".join(f"{int(min(1, v * 0.55 + 0.42) ** (1 / 2.2) * 255):02X}" for v in c[:3])
    # A sheen lying across the piece in soft diagonal bands, as a polished plate holds the room it stands in.
    pos, sep = K.pos_sep(nt)
    warp = K.noise(nt, pos, 0.055, 3.0, 0.5)
    run = K.mth(nt, "ADD", K.mth(nt, "MULTIPLY", sep.outputs[0], 0.17), K.mth(nt, "MULTIPLY", sep.outputs[1], 0.30))
    band = K.mth(nt, "ADD", 0.5, K.mth(nt, "MULTIPLY", K.mth(nt, "SINE", K.mth(nt, "ADD", run, K.mth(nt, "MULTIPLY", warp, 4.0 * grain))), 0.5))
    sheen = K.ramp(nt, [(0.0, mid), (0.45, colour), (1.0, colour)], band)
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 1.0
    nt.links.new(sheen, mix.inputs["A"])
    nt.links.new(K.ramp(nt, [(0.25, "#1A1A1A"), (0.62, "#FFFFFF"), (1.0, "#FFFFFF")], ao.outputs["AO"]), mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], p.inputs["Base Color"])
    # The worn edge: where the form turns, the metal is brightest.
    geo, bev, dot = nt.nodes.new("ShaderNodeNewGeometry"), nt.nodes.new("ShaderNodeBevel"), nt.nodes.new("ShaderNodeVectorMath")
    bev.samples, bev.inputs["Radius"].default_value, dot.operation = 4, 0.55, "DOT_PRODUCT"
    nt.links.new(geo.outputs["True Normal"], dot.inputs[0])
    nt.links.new(bev.outputs[0], dot.inputs[1])
    worn = K.mth(nt, "MINIMUM", K.mth(nt, "MULTIPLY", K.mth(nt, "MAXIMUM", K.mth(nt, "SUBTRACT", 0.985, dot.outputs["Value"]), 0.0), 7.0), 1.0)
    flash = K.mth(nt, "MULTIPLY", K.mth(nt, "POWER", band, 9.0), 0.16)
    p.inputs["Emission Color"].default_value = hexc(hot)
    nt.links.new(K.mth(nt, "ADD", K.mth(nt, "MULTIPLY", worn, 0.34), flash), p.inputs["Emission Strength"])


FOUR = ((1, 1), (-1, 1), (1, -1), (-1, -1))  # the corners, as signs: x 1 = left, y 1 = top


def at(sx, sy, x, y):
    """A point given for the top left corner, moved to the corner (sx, sy)."""
    return (x if sx > 0 else W - x, y if sy > 0 else H - y)


def turn(sx, sy, ang):
    """A direction given for the top left corner (0 right, 90 up), turned to the corner (sx, sy)."""
    a = math.radians(ang)
    return math.degrees(math.atan2(math.sin(a) * sy, math.cos(a) * sx))


# ================================================================================================= Gold


def gold(layer=None):
    """Gold: a rail of black enamel between two polished gold beads, laurel growing out of each corner along both
    rails and past the card's edge, and over the middle a medal of black enamel with the Joulz bolt in gold, held
    between two sprays. (The concept's winged V was nobody's mark; the bolt is ours.)"""
    strips(6000)
    Z.jeweller("#FFFAEE", "#FFE0AC", "#C88A48", face=1.6)
    g = Z.metal("gold", "#E0982C", "#1A0C00", "#FFF8D8", 0.11, edge=1.8, grain=0.05)
    leafg = Z.metal("gold.leaf", "#F8AE3C", "#2C1400", "#FFF9DC", 0.13, edge=2.0, grain=0.05)
    black = studio.enamel("#050507", 0.03, "gold.black")
    rail([(-4.6, 0.2, 0), (-4.4, 1.8, 0), (-3.8, 2.9, 0), (-3.0, 2.9, 0), (-2.4, 1.9, 1), (-1.4, 1.6, 1), (1.4, 1.6, 0), (2.4, 1.9, 0), (3.0, 3.1, 0), (3.8, 3.1, 0), (4.4, 1.8, 0), (4.6, 0.2, 0)], [g, black], 5.4)
    for sx, sy in FOUR:
        for horizontal, length, n, sz in ((True, 49, 5, 27.5), (False, 32, 3, 24.0)):
            stem = []
            for k in range(n):
                t = k / max(n - 1, 1)
                d = 3.0 + length * t
                off = 4.4 + 1.4 * math.sin(t * math.pi)
                px, py, base = (d, off, 0) if horizontal else (off, d, -90)
                x, y = at(sx, sy, px, py)
                stem.append(P(x, y, 3.4))
                L = sz * (1 - 0.40 * t)
                outer = 1 if horizontal else -1
                for s, a, kL in ((outer, 34 - 8 * t, 1.0), (-outer, 40 - 10 * t, 0.86)):
                    leaf(x, y, turn(sx, sy, base + s * a), L * kL, L * kL * 0.57, leafg, z=2.6 + 0.35 * (n - k) + (0.4 if s == outer else 0), lift=2.4, bend=-0.16 * s * sx * sy, cup=1.2, name="laurel")
                if k == n - 1:
                    leaf(x, y, turn(sx, sy, base), L * 1.05, L * 0.42, leafg, z=3.0, lift=1.0, cup=1.2)
            wire(stem, 0.75, g)
        x, y = at(sx, sy, 4.4, 4.4)
        for a, L in ((135, 13.5), (112, 11.5), (158, 11.5)):
            leaf(x, y, turn(sx, sy, a), L, L * 0.42, leafg, z=4.6, lift=1.2, cup=1.2)
        F.disc(x, y, 3.0, 3.4, g, z=4.0, bevel=1.4, vertices=40)
    # The medal and its sprays.
    for cx, cy, r, up in ((150, 5.6, 14.5, 1), (150, 106.2, 9.4, -1)):
        for s in (1, -1):
            for k, (dx, a, L) in enumerate(((r * 0.6, 3, r * 2.5), (r * 0.6, 17, r * 2.05), (r * 0.6, -12, r * 1.9), (r * 0.5, 33, r * 1.55), (r * 0.5, 52, r * 1.15))):
                a = a * up
                leaf(cx + s * dx, cy, a if s > 0 else 180 - a, L, L * 0.34, leafg, z=2.8 + (0.6 if k == 0 else 0), lift=1.4, cup=1.2)
        F.disc(cx, cy, r, 4.2, g, z=1.4, bevel=1.1, vertices=72)
        F.disc(cx, cy, r * 0.8, 1.2, black, z=4.8, bevel=0.2, vertices=72)
        F.ring(cx, cy, r * 0.84, r * 0.07, g, 6.0)
        for a in np.linspace(0, math.tau, 24, endpoint=False):
            K.ball(P(cx + r*0.92*math.cos(a), cy + r*0.92*math.sin(a), 5.55), r*0.045, leafg, seg=10)
        if up > 0:
            prism(bolt_outline(0.23), 5.8, 8.2, Z.metal("gold.bolt", "#FFC038", "#8A4A00", "#FFF8D0", 0.20, edge=2.2, grain=0.02), 0.45, loc=P(cx, cy), name="bolt")
        else:
            prism([(0, 4.4), (2.9, 0), (0, -4.4), (-2.9, 0)], 5.8, 7.6, g, 0.6, loc=P(cx, cy), name="lozenge")


# ================================================================================================= Obsidian


def obsidian(layer=None):
    """Obsidian: volcanic glass, split into long splinters and set round the card, violet light burning in the seam
    under them; clusters of violet crystal burst from the corners and stand at the middle of each long side. Layers:
    "seam" (the light in the cracks) and "gems" (the crystals lit from inside)."""
    jewel("#D8C8FF", "#8A4CFF", "#020104", 0.8, face=0.02)
    c0 = F.card_to_world(150, 56, 0)
    studio.area("violet.r", F.card_to_world(360, 130, 60), c0, 150000, 60, "#9A5CFF", size_y=200)
    studio.area("violet.t", F.card_to_world(150, -60, 50), c0, 110000, 300, "#C9BAFF", size_y=30)
    from shop_rails import _facets, _fire

    glass, nt, p = bsdf("obsidian", "#3A3052", rough=0.20, coat=0.8, coat_rough=0.06, spec=0.6)
    K.bump(nt, p, K.voronoi(nt, None, 0.22), 0.5, 1.2)
    rim_, ntr, pr = bsdf("obsidian.edge", "#A892E0", 0.8, 0.18, coat=1.0, emit="#7A50E0", emit_k=0.22)
    on, lit = layer == "seam", layer == "gems"
    seam = bsdf("seam", "#2A0040", rough=0.3, emit="#B828FF", emit_k=6.0)[0] if on else bsdf("seam.off", "#2A0A52", rough=0.3, emit="#8A20E0", emit_k=0.5)[0]
    rail([(-4.6, 0.2, 0), (-4.2, 2.2, 0), (-3.4, 2.7, 1), (-2.6, 2.0, 0), (0.0, 2.8, 0), (2.6, 2.0, 0), (3.4, 2.7, 1), (4.2, 2.2, 0), (4.6, 0.2, 0)], [glass, rim_], 5.4)
    rng = np.random.default_rng(12)
    # The cracks: violet light forks along each rail like lightning in rock.
    for horizontal, fixed, lo, hi in ((True, 5.4, 52, 122), (True, 5.4, 178, 248), (True, 106.6, 52, 122), (True, 106.6, 178, 248), (False, 5.4, 38, 76), (False, 294.6, 38, 76)):
        n = 11 if horizontal else 7
        q = np.linspace(lo, hi, n)
        o = np.array([(2.3 if i % 2 else -2.3) * rng.uniform(0.35, 1.0) for i in range(n)])
        line = [(t, fixed + d) if horizontal else (fixed + d, t) for t, d in zip(q, o)]
        wire([P(x, y, 3.0) for x, y in line], 0.72, seam, radii=np.sin(np.linspace(0.15, math.pi - 0.15, n)) + 0.25, res=1)
        for i in range(2, n - 1, 3):
            (x, y), e = line[i], (3.6 if o[i] > 0 else -3.6)
            tip = (x + rng.uniform(3, 6), fixed + e) if horizontal else (fixed + e, y + rng.uniform(3, 5))
            wire([P(x, y, 3.0), P(*tip, 2.8)], 0.5, seam, radii=[1.0, 0.2], res=1)

    stone = Z.stone("stone", 0.16, "#050308", "#241A3C", "#7C64C8", cells=0.16, split=0.30, hot="#E4D8FF", body=0.03)
    hot = Z.stone("crystal", 2.6 if lit else 0.40, "#1C0050", "#8A10F8", "#E068FF", cells=0.28, split=0.42, hot="#FFE0FF", body=0.12)

    def crystal(x, y, ang, L, w, mat, z, top=1.0, flip=1):
        """A cut point seen from above: six flat faces about a ridge, light beside dark."""
        a = math.radians(ang)
        d, n = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)]) * flip
        loc = [(L, 0, 0), (0.34 * L, 0.5 * w, 0), (0, 0.32 * w, 0), (-0.12 * L, 0, 0), (0.05 * L, -0.36 * w, 0), (0.42 * L, -0.5 * w, 0), (0.60 * L, 0.03 * w, 0.42 * w), (0.10 * L, -0.03 * w, 0.40 * w), (0.36 * L, 0.20 * w, 0.42 * w)]
        v = [(*(np.array([x, -y]) + d * p_ + n * q_), z + h) for p_, q_, h in loc]
        f = [(0, 1, 6), (1, 8, 6), (1, 2, 8), (2, 7, 8), (2, 3, 7), (3, 4, 7), (4, 5, 7), (5, 6, 7), (5, 0, 6), (6, 8, 7)]
        f = [q[::-1] if flip < 0 else q for q in f]
        fire = np.array([0.74, 0.98, 0.55, 0.86, 0.34, 0.18, 0.28, 0.42, 0.24, 0.66]) * top
        _facets(meshw("crystal", v, f, mat), fire)

    for sx, sy in FOUR:
        c = lambda x, y: at(sx, sy, x, y)
        k = sx * sy
        # Blades of black glass thrown out along both rails, light on one side of each ridge.
        for x, y, a, L, wd, z in ((14, 6, -4, 46, 11.0, 2.6), (6, 14, -86, 38, 10.0, 2.6), (13, 9, 9, 33, 9.5, 4.2), (9, 13, -99, 27, 9.0, 4.2), (13, 12, -20, 29, 9.5, 5.4), (12, 13, -68, 25, 9.0, 5.4)):
            crystal(*c(x, y), turn(sx, sy, a), L, wd, stone, z, 0.80, k if a > -45 else -k)
        # The crystal: one great point outwards over the corner, two more crowding it, two small ones inside.
        for x, y, a, L, wd, z, t in ((27, 12, 158, 29, 11.0, 7.0, 0.78), (11, 26, 112, 28, 10.5, 7.0, 0.84), (21, 21, 135, 34, 17.5, 8.4, 0.98), (19, 13, 6, 22, 8.5, 8.0, 0.84), (12, 20, -94, 15, 8.0, 8.0, 0.78)):
            crystal(*c(x, y), turn(sx, sy, a), L, wd, hot, z, t, k)
    for cy, up in ((5.4, 1), (106.6, -1)):
        for e in (1, -1):
            for a, L, wd, z in ((1, 46, 10.0, 2.8), (-11, 31, 9.0, 3.8), (15, 32, 9.5, 4.8), (31, 21, 8.5, 5.8)):
                ang = a if e > 0 else 180 - a
                crystal(150 + e * 4, cy, ang * up, L, wd, stone, z, 0.80, e * up)
        crystal(150, cy + 3.0 * up, 90 * up, 15.0, 14.5, hot, 8.0, 0.96, up)
        crystal(150, cy + 1.0 * up, -90 * up, 13.5, 13.0, hot, 7.6, 0.72, -up)


# ================================================================================================= the list

FRAMES = {
    "frame.gold": (gold, []),
    "frame.obsidian": (obsidian, ["seam", "gems"]),
}


LOOK = {"frame.gold": {"deep": 1.3, "sat": 1.08}, "frame.obsidian": {"deep": 1.2, "sat": 1.1}}  # how each is developed (K.develop), where it isn't the usual way


# The shine pass (25 Dec 2026): these frames are finished by shop_shine.develop instead, with these settings.
SHINE = {}

# How far past the card's edge a frame may stand (the shop and Profile draw it whole; a match's card, clipped at its own
# edge, shows the inner part: so what names a frame stands inside), and the card's own corner.
EDGE, RADIUS = -5.2, 10.0


def reach(pts):
    """How far past the card's rounded outline (card.css clips a match's cards to it) each point stands, in units."""
    x, y = pts[:, 0], -pts[:, 1]
    lo, r = EDGE, 5.0
    qx = np.maximum(np.maximum(lo + r - x, x - (W - lo - r)), 0)
    qy = np.maximum(np.maximum(lo + r - y, y - (H - lo - r)), 0)
    return np.where((qx > 0) & (qy > 0), np.hypot(qx, qy) - r, np.maximum(qx, qy) - r)


def tuck(pts, corner, top, foot):
    """The ornaments drawn in: each corner's by `corner` both ways and the two middle crests by `top` and `foot`, whole
    where they are thickest and less and less along the rail, so a spray still grows out of the rail it lies on."""
    x, y = pts[:, 0] - W / 2, -pts[:, 1] - H / 2
    sx, sy = np.sign(x), np.sign(y)
    far = np.maximum(W / 2 - np.abs(x), H / 2 - np.abs(y))  # how far along either rail from the corner
    w = np.interp(far, [18, 30, 44, 60], [1, 0.8, 0.25, 0])
    c = np.interp(np.abs(x), [44, 62, 84], [1, 0.8, 0]) * (np.abs(y) > 14)
    out = pts.copy()
    out[:, 0] = x - sx * w * corner + W / 2
    out[:, 1] = -(y - sy * (w * corner + c * np.where(sy < 0, top, foot)) + H / 2)
    return out


ON_RAIL = ("splinter", "trace")  # pieces that lie on a rail and stay there with it
# How deep the middle crests may hang into the card, top and foot. A match's card drops its title, then the player's
# number, when a frame leaves too little height (rules.ts miniLayers): 28 units between the two costs it nothing.
DEPTH = {"frame.gold": (21, 12), "frame.silver": (19, 12), "frame.diamond": (26, 10.8), "frame.obsidian": (14.2, 10.8), "frame.neon-circuit": (14.6, 10.0), "frame.s1-surge": (21.5, 11.5), "frame.firebird": (25, 10.8), "frame.championship": (27, None)}
BESIDE = ("frame.gold", "frame.obsidian", "frame.diamond")  # whose glow keeps clear of the name (`beside`)
DOWN = {"frame.obsidian": 30.5}  # how far down the side a corner may stand proud of the rail
CORNER = {"frame.neon-circuit": 4.5}  # the furthest a frame's corners come in (13 where it isn't said)


def fit(before, casing=False, corner=13, depth=(15.0, 10.8), down=35.5):
    """Everything modelled since `before`, stood inside the card: a match's card is cut off at its own edge, so a crest
    or a wing past it would lose its head there. The rails stay where they are, on the card's edge; the corners and the
    crests come in, and then any leaf or splinter still past the edge comes in by itself. A `casing` (Bronze) covers the
    card's corners like a machine's plates: only its crests come in."""
    dep = bpy.context.evaluated_depsgraph_get()
    parts = []
    for ob in [o for o in bpy.context.scene.objects if o.name not in before and o.type in ("MESH", "CURVE")]:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dep), preserve_all_data_layers=True, depsgraph=dep)
        me.transform(ob.matrix_world)
        co = np.empty(len(me.vertices) * 3, np.float32)
        me.vertices.foreach_get("co", co)
        parts.append((ob, me, co.reshape(-1, 3)))
    is_rail = [np.ptp(c[:, 0]) > 200 or np.ptp(c[:, 1]) > 84 for *_, c in parts]
    on_rail = [ob.name.startswith(ON_RAIL) for ob, *_ in parts]
    seen = np.concatenate([c for (*_, c), r, o in zip(parts, is_rail, on_rail) if not (r or o)])
    near = np.abs(seen[:, 0] - W / 2) < 48
    cornerish = np.maximum(np.minimum(seen[:, 0], W - seen[:, 0]), np.minimum(-seen[:, 1], H + seen[:, 1])) < 18
    move = [0.0, 0.0, 0.0]
    for k, mask in enumerate((cornerish, near & (-seen[:, 1] < H / 2), near & (-seen[:, 1] > H / 2))):
        if casing and k == 0:
            continue
        while mask.any() and move[k] < (corner if k == 0 else 13) and (reach(tuck(seen[mask], *move)) > 0.25).mean() > 0.001:
            move[k] += 0.25
    print("fit: corners %.2f, top %.2f, foot %.2f" % tuple(move), flush=True)
    placed, group = [], []
    for (ob, me, co), r, o in zip(parts, is_rail, on_rail):
        if not (r or o):
            co = tuck(co, *move)
        if not (r or o or casing):
            x, y = co[:, 0], -co[:, 1]
            co[:, 0] += max(0, EDGE - x.min()) - max(0, x.max() - (W - EDGE))
            co[:, 1] -= max(0, EDGE - y.min()) - max(0, y.max() - (H - EDGE))
        x, y = (co[:, 0].min() + co[:, 0].max()) / 2, -(co[:, 1].min() + co[:, 1].max()) / 2
        placed.append(co)
        group.append(None if r or o or 45 < y < 67 else "crest" if abs(x - W / 2) < 62 else None if casing else "corner")
        if group[-1]:
            group[-1] = (group[-1], x > W / 2 if group[-1] == "corner" else False, y > H / 2)
    for g in sorted({q for q in group if q}):
        mine = [i for i, q in enumerate(group) if q == g]
        co = np.concatenate([placed[i] for i in mine])
        y = H + co[:, 1] if g[2] else -co[:, 1]
        x = W - co[:, 0] if g[1] else co[:, 0]
        k = 1.0
        if g[0] == "crest":  # hung from the card's edge at its middle
            limit = depth[1 if g[2] else 0]
            deep = y[np.abs(co[:, 0] - W / 2) < (42 if casing else 34)].max()
            k = 1.0 if limit is None else min(1.0, (limit - EDGE) / (deep - EDGE))
            pin = (W / 2, EDGE)
        else:  # shortened towards its corner until the rails are clear a third of the way down and a quarter across
            pin = (EDGE, EDGE)
            while k > 0.55 and (((EDGE + (y - EDGE) * k > down) & (EDGE + (x - EDGE) * k > 11)) | ((EDGE + (x - EDGE) * k > 73) & (EDGE + (y - EDGE) * k > 11))).mean() > 0.002:
                k -= 0.01
            pin = (W - EDGE if g[1] else EDGE, EDGE)
        py = -(H - pin[1]) if g[2] else -pin[1]
        print(f"fit: {g[0]} {'right' if g[1] else 'left' if g[0] == 'corner' else ''} {'foot' if g[2] else 'top'} at {k:.2f}", flush=True)
        for i in mine:
            c = placed[i]
            placed[i] = np.stack([pin[0] + (c[:, 0] - pin[0]) * k, py + (c[:, 1] - py) * k, c[:, 2] * k + 1.6 * (1 - k)], -1)
    for (ob, me, _), co in zip(parts, placed):
        me.vertices.foreach_set("co", co.astype(np.float32).ravel())
        me.update()
        new = bpy.data.objects.new(ob.name, me)
        bpy.context.scene.collection.objects.link(new)
        for k in ("visible_camera", "visible_shadow", "visible_glossy", "visible_diffuse", "is_shadow_catcher"):
            setattr(new, k, getattr(ob, k))
        bpy.data.objects.remove(ob)


def inside(h, w):
    """Where a frame's glow may fall: all over the card, gone by the picture's own edge."""
    y, x = np.mgrid[0:h, 0:w]
    d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / h * 123.75
    return np.clip(d / 5.5, 0, 1) ** 1.5


def beside(h, w):
    """The same, and hardly any of it past the rails halfway down: a sparkle there is counted as part of the frame, and
    would take its width from the longest names (card-art-fit-check)."""
    y, x = np.mgrid[0:h, 0:w]
    past = np.clip((np.minimum(x, w - 1 - x) / h * 123.75 - 19.0) / 1.0, 0, 1) * np.clip((0.26 - np.abs(y / h - 0.5)) / 0.06, 0, 1)
    return inside(h, w) * (1 - 0.85 * past)


def soft_shadow(img):
    """The shadow a frame casts on the card, held to a soft edge: the card's art must show right up to the rail."""
    from PIL import Image

    a = np.asarray(img).astype(np.float32)
    dark = a[..., :3].max(-1) < 14
    al = a[..., 3] / 255
    a[..., 3] = np.where(dark, np.interp(al, [0, 0.2, 0.72, 0.97], [0, 0.11, 0.145, 0.97]), al) * 255
    return Image.fromarray(a.round().astype(np.uint8), "RGBA")


def render(item, samples, layer=None, scale=1.0):
    from PIL import Image

    st = FB.stage(samples)
    st.render.resolution_x, st.render.resolution_y = round(960 * scale), round(396 * scale)
    before = {o.name for o in bpy.context.scene.objects}
    FRAMES[item][0](layer)
    fit(before, item == "frame.bronze", CORNER.get(item, 13), DEPTH.get(item, (15.0, 10.8)), DOWN.get(item, 35.5))
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "f.png"
        studio.DEVELOP = lambda raw: finish(item, raw, layer)
        try:
            studio.render(out)
            img = Image.open(out)
            img.load()
        finally:
            studio.DEVELOP = None
        return img.convert("RGBA")


def finish(item, raw, layer=None):
    """A frame's raw light as its picture. An item in shop_shine's own list (SHINE) takes the shine pass's finish; its
    glints belong to the light that is on, so they come and go with it."""
    clip = beside if item in BESIDE else inside
    look = SHINE.get(item)
    if look is None:
        img = K.develop(raw, **{"ev": -0.18, "bloom": 0.25, "sat": 1.04, "star": 0.5, "clip": clip, **LOOK.get(item, {})})
    else:
        look = dict(look)
        glints = look.pop("glints", {}).get(layer, ())
        return Z.develop(raw, **{"clip": clip, "glints": glints, "to_px": Z.frame_px, **look}).convert("RGBA")
    return soft_shadow(img.convert("RGBA"))


def light(base, lit):
    """What a layer's light adds, as a picture laid plainly over the frame: base + d/k at strength k gives exactly
    base + d, with k as small as the colour allows."""
    from PIL import Image

    a, b = (np.asarray(i).astype(np.float64) / 255 for i in (base, lit))
    under = a[..., :3] * a[..., 3:]
    d = np.clip(b[..., :3] * b[..., 3:] - under, 0, 1)
    d[d.max(-1) < 4 / 255] = 0
    k = np.clip((d / np.maximum(1 - under, 1e-3)).max(-1, keepdims=True), 0, 1)
    rgb = np.clip(np.where(k > 0, under + d / np.maximum(k, 1e-6), 0), 0, 1)
    return Image.fromarray((np.concatenate([rgb, k], -1) * 255 + 0.5).astype(np.uint8), "RGBA")


def master_path(key):
    # The original Season 1 frame still has a separate builder and master.
    return MASTERS / (key.replace("frame.s1-surge", "frame6.s1-surge") + ".webp")


def published_name(item, layer=None):
    version = 8 if item in shop_print.FRAMES else 7 if item in SHINE else 6 if item in POLISH_SAMPLES else 5
    return f"frame{version}.{item.removeprefix('frame.')}{'.' + layer if layer else ''}.webp"


# Encoder settings for fine detail on each rail and its separate light passes.
MASTER_Q = {
    "frame.championship.ruby": 46,
    "frame.diamond.c": 46,
    "frame.firebird.a": 46,
    "frame.firebird.b": 46,
    "frame.firebird.wings": 46,
    "frame.silver": 46,
}
PUBLIC_Q = {
    "frame.championship": (78, 80),
    "frame.championship.ruby": (17, 70),
    "frame.diamond.c": (17, 70),
    "frame.firebird": (77, 80),
    "frame.firebird.a": (35, 70),
    "frame.firebird.b": (35, 70),
    "frame.firebird.wings": (35, 70),
    "frame.gold": (66, 80),
    "frame.neon-circuit": (70, 76),
    **{f"frame.neon-circuit.{k}": (42, 40) for k in ("core", "a", "b", "c")},
    "frame.s1-surge": (66, 70),
    "frame.silver": (40, 78),
    "frame.silver.gems": (60, 60),
    "frame.bronze": (76, 78),
    "frame.bronze.vents": (60, 60),
    "frame.obsidian": (76, 78),
    "frame.obsidian.gems": (60, 60),
    "frame.obsidian.seam": (60, 60),
}


def publish(item, layer, img):
    """What the app loads. Nearly all of a frame's weight is its edge (alpha), which needs no more care than its
    colour; light alone is soft and needs less of both."""
    key = f"{item}.{layer}" if layer else item
    img = shop_print.finish(item, img)
    q, aq = PUBLIC_Q.get(key, (88, 80) if layer is None else (70, 70))
    # Soft light with a few glints in it: half the linear resolution keeps the glints fine.
    mist = key == "frame.s1-surge.water"
    if mist:
        from PIL import Image
        img = img.resize((480, 198), Image.Resampling.LANCZOS)
        q, aq = 30, 40
    b = io.BytesIO()
    img.save(b, "WEBP", quality=q, alpha_quality=aq, method=4 if mist else 6)
    (PUBLISHED / published_name(item, layer)).write_bytes(b.getvalue())
    print(f"{item}{'.' + layer if layer else ''}: {len(b.getvalue()) / 1024:.1f} KB", flush=True)


def main():
    """shop_frames.py [frames…] [--check | --publish | --samples=N --scale=S --out=<folder>]: --publish writes the app's
    files again from the masters, with no render."""
    import render_all
    from PIL import Image

    import shop_rails

    FRAMES.update(shop_rails.RAILS)
    LOOK.update(shop_rails.LOOK)
    SHINE.update(shop_rails.SHINE)
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    asked = next((int(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--samples=")), None)
    outdir = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--out=")), None)
    scale = next((float(a.split("=", 1)[1]) for a in sys.argv if a.startswith("--scale=")), 1.0)
    failed = []
    if "--publish" in sys.argv:
        for item in args or list(FRAMES):
            for layer in [None, *FRAMES[item][1]]:
                key = f"{item}.{layer}" if layer else item
                publish(item, layer, Image.open(master_path(key)).convert("RGBA"))
        return
    for item in args or list(FRAMES):
        samples = asked or POLISH_SAMPLES.get(item, SAMPLES)
        base = render(item, samples, None, scale)
        for layer, img in [(None, base)] + [(ly, light(base, render(item, samples, ly, scale))) for ly in FRAMES[item][1]]:
            key = f"{item}.{layer}" if layer else item
            if key == "frame.bronze.vents":
                # Only the cut openings should glow. Suppress faint bounce on the plates.
                pixels = np.asarray(img)
                img = Image.fromarray(np.where(pixels[..., 3:] >= 45, pixels, 0).astype(np.uint8))
            if outdir:
                img.save(Path(outdir) / f"{key}.png")
                continue
            img.info["webp_quality"] = MASTER_Q.get(key, 92)
            mpath = master_path(key)
            if check:
                ok, why = render_all.same(Image.open(io.BytesIO(FB.webp(img, 92))), Image.open(mpath))
                print(f"{key}: {'ok' if ok else 'DIFFERS'} ({why})", flush=True)
                failed += [] if ok else [key]
                continue
            mpath.write_bytes(FB.webp(img, 92))
            publish(item, layer, img)
    if check:
        print("shop_frames --check: " + ("FAIL " + ", ".join(failed) if failed else "every frame renders as its master"))
        sys.exit(1 if failed else 0)


if __name__ == "__main__":
    # One module, however it is reached (shop_rails.py imports it by name).
    import shop_frames

    shop_frames.main()
