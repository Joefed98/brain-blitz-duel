"""
Trophies, medals, the podium block, the award art and Captain Joulz's two poses in Blender (S5 lane E, PR C).

Every shape is the approved geometry, read from the approved SVG sources and extruded, bevelled or moulded, never
redrawn: the four trophies and the three medals from src/design/art/markup.ts (docs/art/source/gen.py), the podium
block from identity_art.build_podium_block (style sheet 2, option (b), Joe's pick), Captain Joulz from
docs/art/svg/captain-joulz-{ready,win}.svg. The award art (Fastest Finger, Perfectionist, Comeback Kid, So Close) is
new: a round medallion in Joulz's own language with a simple icon, for Joe's approval. Materials and studio are the
rest of the identity art's (identity_art.py: the --jz-metal-* stops, a procedural studio, no image inputs); the
Championship takes the Legendary look (near-black navy, thick polished gold, thin cyan current). No sparkles, no
rainbow (Joe, 28-29 Nov 2026).

Pieces (name -> where it is drawn):
    trophy-bronze|silver|gold|championship   TROPHY_BOX (markup.ts), drawn 80 / 94 / 112 / 176 px wide
    medal-gold|silver|bronze                 MEDAL_BOX 0 0 120 140, drawn 22 / 36 / 64 px wide
    podium-1|2|3                             the wide block, one per place (its own box)
    award-fastest|perfectionist|comeback|close   a round medallion (--award=navy|colour: stage 12 A4's badge standard)
    captain-ready|win                        the approved art's box -10 -40 180 240

Usage (Blender as a Python module, outside the project; see identity_art.py):
    <venv>/bin/python scripts/identity-art/trophy_build.py <out dir> [piece ...]
        [--font=<Archivo 900 ttf>] [--samples=64] [--ss=2] [--scale=1]
Writes <out>/<group>/<piece>.png (RGBA) at the shipped pixel sizes (x --scale, for a quick look at less).
"""
import math
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

import bpy
from mathutils import Matrix
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import badge_build as bb  # noqa: E402  (registers gold-rich and the Legendary look's metals)
import identity_art as ia  # noqa: E402
from avatar_build import affine, apply, shape_path, subs_of  # noqa: E402

ROOT = ia.ROOT
f60 = ia.Frame(60, 60)
LEGEND_NAVY = "#050B26"
GOLD_RICH = "gold-rich"

# The app's boxes (src/design/art/markup.ts) and the widths each piece is drawn at (x2 for the shipped pixels).
TROPHY_BOX = {
    "bronze": (0, -4, 120, 144),
    "silver": (0, -4, 120, 152),
    "gold": (0, -22, 120, 170),
    "championship": (-26, -44, 172, 210),
}
TROPHY_DRAW_W = {"bronze": 80, "silver": 94, "gold": 112, "championship": 176}
MEDAL_BOX = (0, 0, 120, 140)
MEDAL_DRAW_W = 64
CAPTAIN_BOX = (-10, -40, 180, 240)
CAPTAIN_PX = (300, 400)  # 2x the largest use (150 px wide, FirstOpen's win pose)
AWARD_PX = 96


# ---------------------------------------------------------------------------------------------------------- helpers


def bez(p0, c1, c2, p3, n=16):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((u**3 * p0[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t**3 * p3[0],
                    u**3 * p0[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t**3 * p3[1]))
    return out


def metal(name, key, finish="polished"):
    return ia.metal(name, ia.METALS[key], finish)


def navy(name="navy", colour="#1E2640", rough=0.15):
    return ia.enamel(name, colour, rough)


def legend_navy():
    m = ia.enamel("legend-navy", LEGEND_NAVY, 0.35)
    m.node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.12
    return m


def polished_enamel(name, colour):
    """A deep, glossy dark enamel: the colour under a mirror-clear coat (a finished plinth, not a flat slab)."""
    m = ia.enamel(name, colour, 0.02)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.3
    p.inputs["Coat Weight"].default_value = 0.55
    p.inputs["Coat Roughness"].default_value = 0.03
    p.inputs["Specular IOR Level"].default_value = 0.3
    return m


def _lightning(rnd, p0, p1, disp, depth, rough=0.58):
    """A jagged line from p0 to p1 by midpoint displacement: each level moves every midpoint sideways by a random amount
    (halved by `rough` each level), so the line breaks into short, uneven, sharply turning runs, as a real bolt does."""
    pts = [p0, p1]
    for _ in range(depth):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]):
            dx, dy = b[0] - a[0], b[1] - a[1]
            ln = math.hypot(dx, dy) or 1.0
            nx, ny = -dy / ln, dx / ln
            t = rnd.uniform(0.35, 0.65)  # the break is rarely in the middle
            off = rnd.uniform(-1, 1) * disp
            out.append((a[0] + dx * t + nx * off, a[1] + dy * t + ny * off))
            out.append(b)
        pts = out
        disp *= rough
    return pts


def crackle(frame, seed, cx, cy, r, z, bolts=4):
    """A fine, irregular, branching crackle of cyan current close to a piece, in the bolt motif's jagged style: every
    arc is broken into short uneven runs that turn sharply, and forks leave it at some of the breaks, each one broken
    again and finer than its parent. Seeded, so the same every render."""
    import random

    rnd = random.Random(seed)
    core = ia.glow("crackle", "#E6FDFF", 26.0)
    halo = ia.glow("crackle-halo", ia.CYAN, 8.0)
    paths = []  # (points, width scale)

    def fork(pts, depth_left, scale):
        for j in range(2, len(pts) - 2):
            if rnd.random() < 0.3:
                (x0, y0), (x1, y1) = pts[j - 1], pts[j + 1]
                base = math.atan2(y1 - y0, x1 - x0) + rnd.choice((-1, 1)) * rnd.uniform(0.45, 1.0)
                ln = rnd.uniform(6, 12) * (0.8 if depth_left == 0 else 1.0)
                end = (pts[j][0] + ln * math.cos(base), pts[j][1] + ln * math.sin(base))
                sub = _lightning(rnd, pts[j], end, ln * 0.28, 3)
                paths.append((sub, scale * 0.62))
                if depth_left > 0:
                    fork(sub, depth_left - 1, scale * 0.62)

    for k in range(bolts):
        a0 = math.radians(-168 + k * 48 + rnd.uniform(-8, 8))  # spread over the cup's upper half
        a1 = a0 + math.radians(rnd.uniform(34, 52))
        rr = r + rnd.uniform(-3, 4)
        p0 = (cx + rr * math.cos(a0), cy + rr * math.sin(a0))
        p1 = (cx + (rr + rnd.uniform(-3, 3)) * math.cos(a1), cy + (rr + rnd.uniform(-3, 3)) * math.sin(a1))
        pts = _lightning(rnd, p0, p1, 6.5, 4)
        paths.append((pts, 1.0))
        fork(pts, 1, 1.0)
    for pts, w in paths:
        d = "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts)
        ia.tube("crackle", d, frame, z, 0.0048 * w, core, flat=0.6)
        ia.tube("crackle-halo", d, frame, z - 0.01, 0.0125 * w, halo, flat=0.3)


def white_gold(lit=0.8):
    m = ia.metal("white-gold", ("#FFFBEA", "#FFE3A0", "#E2C07A", "#FFF0C4"), "polished")
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Emission Color"].default_value = ia.hexc("#FFD36B")
    p.inputs["Emission Strength"].default_value = lit
    return m


def ortho(box, frame=f60):
    bb.ortho(box, frame)


def label(font_path, text, x, y, size, mat, z, frame=f60, stretch=1.0, extrude=0.03):
    font = bpy.data.fonts.load(font_path)
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = text
    cu.font = font
    cu.size = size * ia.S
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = extrude
    cu.bevel_depth = 0.003
    cu.bevel_resolution = 2
    ob = bpy.data.objects.new("txt", cu)
    px, py = frame.xy((x, y))
    ob.location = (px, py, z)
    ob.scale.x = stretch
    ob.data.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    return ob


# ---------------------------------------------------------------------------------------------------------- trophies

CUP_FACE = "M34 22 H86 V40 C86 62 74 74 60 76 C46 74 34 62 34 40 Z"
BOLT_ON_CUP = "M63 30 L52 50 H59 L56 66 L69 44 H62 Z"
FINIAL = "M63 -16 L52 4 H59 L56 16 L69 -6 H62 Z"
WING = "M104 30 L132 18 L124 32 L140 30 L124 44 L136 46 L110 60 Z"
BOLT = ia.BOLT


def build_trophy(kind, font):
    lvl = {"bronze": 0, "silver": 1, "gold": 2, "championship": 3}[kind]
    legend = kind == "championship"
    mk = {"bronze": "bronze", "silver": "silver", "gold": "gold", "championship": GOLD_RICH}[kind]
    body = metal("body", mk)
    face_m = metal("face", mk, "brushed")
    face_m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc(ia.METALS[mk][2])
    plinth = polished_enamel("plinth", "#0C1226")
    plate_m = metal("nameplate", mk, "matte")
    plate_m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc(ia.METALS[mk][2])
    base_m = metal("base", mk, "matte")
    base_m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = tuple(
        c * k for c, k in zip(ia.hexc(ia.METALS[mk][2])[:3], (0.5, 0.5, 0.5))) + (1.0,) if mk == "silver" else (
        tuple(c * 0.75 for c in ia.hexc(ia.METALS[mk][2])[:3]) + (1.0,))
    base_m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.34
    if legend:
        plinth = polished_enamel("plinth", "#050B26")
        face_m = legend_navy()
    bolt_m = white_gold(1.2) if legend else metal("bolt", mk)
    ink = ia.enamel("ink", "#06080F", 0.1)
    f = f60
    # The cup (lathe): the approved outline, round about the vertical axis.
    side = bez((92, 40), (92, 66), (78, 80), (60, 82))[::-1]  # from the base up to the rim's start
    cup = [(0, 82)] + [(x - 60, y) for x, y in side[1:]] + [(32, 18), (31.2, 16.6), (0, 18.4)]
    ia.lathe("cup", cup, f, body)
    if lvl >= 2:
        dome = bez((90, 18), (90, 2), (30, 2), (30, 18))
        prof = sorted([(abs(x - 60), y) for x, y in dome], key=lambda p: -p[1])
        ia.lathe("lid", [(0, prof[-1][1] - 0.2)] + [(r, y) for r, y in prof[::-1]][1:] + [(30.6, 18.4)], f, body)
        if lvl == 2:
            ia.slab("finial", FINIAL, f, 0.0, 0.14, 0.035, body)
        else:
            edge = ia.enamel("crown-edge", "#1A1206", 0.2)
            for x, bot, sc in ((38, 12, 0.42), (60, 8, 0.6), (82, 12, 0.42)):
                ia.slab("crown", BOLT, f, -0.04, 0.1, 0.03, body, tx=x - 61 * sc, ty=bot - 104 * sc, sc=sc)
                ia.tube("crown-edge", BOLT, f, -0.02, 0.012, edge, tx=x - 61 * sc, ty=bot - 104 * sc, sc=sc, flat=0.6)
    # Handles.
    hw = 6 + (2 if lvl >= 2 else 0)
    for d in ("M32 30 C8 30 8 66 40 70", "M88 30 C112 30 112 66 80 70"):
        ia.tube("handle", d, f, 0.0, hw / 2 * ia.S * 1.3, body)
    # The face plate on the cup, its engraved bolt.
    ia.slab("plate", CUP_FACE, f, 0.5, 0.045, 0.014, face_m)
    ia.tube("plate-rim", CUP_FACE, f, 0.55, 0.012 if not legend else 0.02, body, flat=0.7)
    if lvl >= 1:
        ia.tube("plate-band", "M34 30 H86", f, 0.56, 0.008, ink, flat=0.5)
    ia.slab("bolt", BOLT_ON_CUP, f, 0.55, 0.05, 0.014, bolt_m if legend else ink)
    # Stem, knop and foot.
    stem = [(0, 81), (6, 82), (6, 88), (10, 89), (10, 91), (6, 92), (6, 97), (19, 98.5), (21, 100), (26, 110.5), (26.5, 112), (0, 112)]
    ia.lathe("stem", stem, f, body)
    # The plinth: navy block, a name plate, then the base slabs.
    def box(name, x0, y0, x1, y1, z0, depth, mat, bevel=0.025):  # noqa: E301
        return ia.slab(name, f"M{x0} {y0} H{x1} V{y1} H{x0} Z", f, z0, depth, bevel, mat)

    def edged(name, x0, y0, x1, y1, z, r=0.013):
        """The fine metal edge round a plinth's front face."""
        ia.tube(name, f"M{x0} {y0} H{x1} V{y1} H{x0} Z", f, z, r, body, flat=0.75)

    if lvl == 0:
        box("plinth", 28, 112, 92, 136, -0.3, 0.6, plinth, 0.07)
        edged("plinth-edge", 28.6, 112.6, 91.4, 135.4, 0.3)
        box("nameplate", 42, 119, 78, 129, 0.3, 0.03, plate_m, 0.012)
    elif lvl < 3:
        box("plinth", 26, 112, 94, 134, -0.3, 0.6, plinth, 0.07)
        edged("plinth-edge", 26.6, 112.6, 93.4, 133.4, 0.3)
        box("nameplate", 40, 118, 80, 128, 0.3, 0.03, plate_m, 0.012)
        box("base", 20, 134, 100, 144, -0.32, 0.64, base_m)
    else:
        box("plinth", 22, 112, 98, 138, -0.3, 0.6, plinth, 0.07)
        edged("plinth-edge", 22.8, 112.8, 97.2, 137.2, 0.3, 0.016)
        box("nameplate", 34, 118, 86, 132, 0.3, 0.03, legend_navy(), 0.012)
        label(font, "CHAMPION", 60, 125, 8.2, white_gold(1.4), 0.33, extrude=0.02)
        box("base", 14, 138, 106, 148, -0.34, 0.68, base_m)
        box("base2", 6, 148, 114, 160, -0.36, 0.72, polished_enamel("base2", "#050B26"), 0.07)
        edged("base2-edge", 6.8, 148.8, 113.2, 159.2, 0.36, 0.014)
    if legend:
        # One clean silhouette (Joe, 29 Nov 2026): no rays and no wings. A soft, tight cyan glow behind the cup, and a
        # fine, irregular crackle of current close to it, in the bolt's angular style.
        ia.glow_disc("bloom", f, 60, 56, 66, ia.CYAN, -0.5, strength=1.5, alpha=0.8, falloff=1.9)
        crackle(f, 41, 60, 50, 41, 0.62)


# ---------------------------------------------------------------------------------------------------------- medals

LAUREL = [*range(116, 250, 26), *range(-64, 65, 26)]


def build_medal(metal_key):
    f = f60
    ia.world_gain("overhead", 0.65)
    body = metal("body", metal_key, "brushed")
    deep = metal("deep", metal_key, "brushed")
    deep.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc(ia.METALS[metal_key][2])
    hi = metal("hi", metal_key)
    ink = ia.enamel("ink", ia.INK, 0.08)
    ribbon_l = navy("ribbon-l", "#0A1C2A", 0.4)
    ribbon_r = navy("ribbon-r", "#12182C", 0.4)
    engrave = metal("engrave", metal_key, "matte")
    engrave.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc(ia.METALS[metal_key][2])
    engrave.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.5
    cyan = ia.glow("cyan", ia.CYAN, 3.0)
    # The ribbon: two panels in a V, a cyan stripe and a metal stripe.
    ia.slab("ribbon-l", "M38 4 H54 L66 46 H50 Z", f, -0.05, 0.06, 0.012, ribbon_l)
    ia.slab("ribbon-r", "M82 4 H66 L54 46 H70 Z", f, -0.07, 0.06, 0.012, ribbon_r)
    ia.tube("stripe-c", "M44 4 L56 46", f, 0.03, 0.022, cyan, flat=0.5)
    ia.tube("stripe-m", "M76 4 L64 46", f, 0.0, 0.022, body, flat=0.5)
    # The disc: a thick polished rim, a deeper face, the laurel ring, a raised centre and the ink bolt.
    ia.slab("disc", ia.circle(40, 60, 86), f, 0.0, 0.16, 0.05, body)
    ia.tube("disc-edge", ia.circle(38.4, 60, 86), f, 0.16, 0.026, hi, flat=0.7)
    ia.slab("face", ia.circle(31, 60, 86), f, 0.15, 0.03, 0.01, deep)
    ia.tube("ring", ia.circle(26, 60, 86), f, 0.19, 0.01, engrave, flat=0.5)
    for a in LAUREL:
        x = 60 + 22 * math.cos(math.radians(a))
        y = 86 + 22 * math.sin(math.radians(a))
        rot = a + 90 + (30 if 90 < a < 270 else -30)
        pts = [(2.6 * math.cos(t), 6 * math.sin(t)) for t in [i * math.pi / 8 for i in range(16)]]
        ca, sa = math.cos(math.radians(rot)), math.sin(math.radians(rot))
        d = "M" + " L".join(f"{x + px * ca - py * sa:.2f} {y + px * sa + py * ca:.2f}" for px, py in pts) + "Z"
        ia.slab("leaf", d, f, 0.18, 0.02, 0.008, engrave)
    ia.slab("centre", ia.circle(15, 60, 86), f, 0.18, 0.08, 0.03, hi)
    ia.tube("centre-rim", ia.circle(15, 60, 86), f, 0.26, 0.01, ink, flat=0.5)
    ia.slab("bolt", "M63 72 L53 90 H59 L56 101 L67 82 H61 Z", f, 0.26, 0.04, 0.012, ink)


# ---------------------------------------------------------------------------------------------------------- podium


def build_podium(place):
    """The wide block (style sheet 2, option b) in the place's metal, taller for 1st. Drawn with a slight tilt so the
    block has depth; cropped to its alpha."""
    key = {1: "gold", 2: "silver", 3: "bronze"}[place]
    h = {1: 78, 2: 66, 3: 54}[place]  # taller than the sample (62 / 48 / 36) so the panel holds a name and a total at 112 px wide
    f = ia.Frame(80, 60)
    body = metal("block", key, "brushed")
    deep = metal("deep", key, "matte")
    # The panel holds the name and total in the metal's own ink, so it must stay light enough for 4.5:1 (theme-check):
    # bronze's deeper stop was 3.85:1 at its darkest, so the bronze panel takes the lighter stop.
    deep.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc(ia.METALS[key][1 if key == "bronze" else 2])
    eng = ia.enamel("engrave", "#2A1A06" if key != "silver" else "#1A2034", 0.3)
    top = 90
    y0 = top - h
    cut = 14
    block = f"M{cut} {y0} H160 V{top - cut} L{160 - cut} {top} H0 V{y0 + cut} Z"
    ia.slab("block", block, f, -0.7, 0.7, 0.03, body)
    pt, pb = y0 + 12, top - 12
    ia.slab("panel", f"M18 {pt} H126 V{pb} H12 V{pt + 6} Z", f, 0.0, 0.015, 0.006, deep)
    ia.slab("bolt", ia.BOLT, f, 0.0, 0.02, 0.006, eng, sc=0.5, about=(61, 69), tx=83, ty=(y0 + top) / 2 - 69 + 0)
    ia.world_gain("floor", 0.05)
    ia.world_gain("overhead", 0.8)
    ia.world_gain("front", 0.2)
    ia.studio_lights(rim=0)


# ---------------------------------------------------------------------------------------------------------- awards

AWARD_RING = ia.circle(54, 60, 60)

# Joe, 29 Nov 2026: each award reads instantly and differently at app size, in Joulz's language (a navy face, a fine
# gold rim, a white-gold icon). Two or three options each, for his pick; the others are dropped after.
AWARD_OPTIONS = {
    "fastest": ("a",),
    "perfectionist": ("a",),
    "comeback": ("b",),
    "close": ("bolts", "gauge"),
}


def arrow_head(f, x, y, ang, size, mat, z=0.16):
    """A solid arrowhead with its tip at (x, y) pointing along `ang` (degrees, SVG: 0 = right, 90 = down)."""
    a = math.radians(ang)
    def pt(dx, dy):
        return (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a))
    p = [pt(0, 0), pt(-size, -size * 0.62), pt(-size * 0.62, 0), pt(-size, size * 0.62)]
    d = "M" + " L".join(f"{u:.2f} {v:.2f}" for u, v in p) + "Z"
    ia.slab("head", d, f, z, 0.08, 0.02, mat)


def award_icon(kind, f, mat, ink):
    """The award icons: bold raised shapes in white-gold on the navy face. All kinds fill about 70 % of it."""
    name, opt = kind.split("-")
    T = 0.075  # a bold line (tube radius, Blender units)
    if (name, opt) == ("fastest", "a"):
        # The bolt, running: three speed lines trail it.
        ia.slab("bolt", ia.BOLT, f, 0.16, 0.09, 0.025, mat, sc=1.12, about=(61, 69), tx=9, ty=0)
        for y, x0, x1 in ((46, 14, 40), (62, 8, 34), (78, 14, 38)):
            ia.tube("speed", f"M{x0} {y} H{x1}", f, 0.2, 0.045, mat, flat=0.8)
    elif (name, opt) == ("fastest", "b"):
        # A stopwatch: ring, crown, a bold hand and the quarter swept.
        ia.tube("ring", ia.circle(27, 60, 66), f, 0.2, 0.06, mat, flat=0.8)
        ia.slab("crown", "M53 30 H67 V36 H53 Z", f, 0.16, 0.08, 0.02, mat)
        ia.slab("stem", "M57 36 H63 V40 H57 Z", f, 0.16, 0.08, 0.02, mat)
        ia.slab("wedge", "M60 66 L60 44 A22 22 0 0 1 82 66 Z", f, 0.15, 0.05, 0.012, mat)
        ia.tube("hand", "M60 66 L72 46", f, 0.2, 0.055, ink, flat=0.8)
    elif (name, opt) == ("perfectionist", "a"):
        # A cut diamond: flawless.
        outline = "M26 50 L42 34 L78 34 L94 50 L60 92 Z"
        ia.slab("gem", outline, f, 0.16, 0.09, 0.03, mat)
        for d in ("M26 50 H94", "M42 34 L52 50 L60 34 L68 50 L78 34", "M52 50 L60 92 L68 50"):
            ia.tube("facet", d, f, 0.27, 0.012, ink, flat=0.5)
    elif (name, opt) == ("perfectionist", "b"):
        # A clean tick in a ring.
        ia.tube("ring", ia.circle(36, 60, 60), f, 0.2, 0.04, mat, flat=0.8)
        ia.tube("tick", "M40 62 L54 76 L82 44", f, 0.2, T, mat, flat=0.8)
    elif (name, opt) == ("comeback", "a"):
        # Climbing back: a stair up to an arrow.
        ia.tube("line", "M30 82 H42 V70 H54 V58 H64 V50 L74 40", f, 0.2, 0.07, mat, flat=0.8)
        arrow_head(f, 86, 28, -50, 20, mat)
    elif (name, opt) == ("comeback", "b"):
        # Three rising chevrons: moving up the places.
        for dy in (0, -17, -34):
            ia.tube("chev", f"M32 {88 + dy} L60 {64 + dy} L88 {88 + dy}", f, 0.2, 0.06, mat, flat=0.8)
    elif (name, opt) == ("close", "bolts"):
        # Two bolts pointing at each other, tip to tip on the diagonal with a small gap, and a spark jumping it.
        sc = 0.52  # Joe, 29 Nov 2026: smaller, so the bolts sit inside the gold rim with clear space all round
        for ang_deg, tip in ((-35.0, (58.0, 56.2)), (145.0, (62.0, 63.8))):
            ca, sa = math.cos(math.radians(ang_deg)), math.sin(math.radians(ang_deg))

            def xf(q, ca=ca, sa=sa, tip=tip):
                x, y = q[0] - 52, q[1] - 104  # the bolt's tip at the origin
                return (tip[0] + sc * (x * ca - y * sa), tip[1] + sc * (x * sa + y * ca))

            moved = [[[tuple(xf(q) for q in seg) for seg in segs], closed] for segs, closed in ia.transform_path(ia.BOLT)]
            ia.slab("bolt", None, f, 0.16, 0.09, 0.025, mat, subs=moved)
        spark = ia.glow("spark", "#E6FDFF", 40.0)
        halo = ia.glow("spark-halo", ia.CYAN, 14.0)
        ia.glow_disc("spark-glow", f, 60, 60, 11, ia.CYAN, 0.12, strength=6.0, alpha=0.9, falloff=1.2)
        d = "M58.4 57.2 L59.8 58.6 L58.9 60.4 L61.0 59.7 L60.4 61.9 L61.6 63.0"
        ia.tube("spark", d, f, 0.27, 0.012, spark, flat=0.7)
        ia.tube("spark-halo", d, f, 0.25, 0.03, halo, flat=0.3)
    elif (name, opt) == ("close", "gauge"):
        # A small gauge: the scale sweeps the top, a bold mark ends it, and the needle stops just short of that mark.
        cx, cy, R = 60, 64, 33
        a_start, a_end = 225.0, -45.0  # clockwise over the top, degrees, y up

        def at(deg, rad):
            return (cx + rad * math.cos(math.radians(deg)), cy - rad * math.sin(math.radians(deg)))

        pts = [at(a_start + (a_end - a_start) * i / 48, R) for i in range(49)]
        ia.tube("scale", "M" + " L".join(f"{x:.2f} {y:.2f}" for x, y in pts), f, 0.2, 0.04, mat, flat=0.8)
        for i in range(1, 6):
            d0 = a_start + (a_end - a_start) * i / 6
            (x0, y0), (x1, y1) = at(d0, R - 3), at(d0, R - 10)
            ia.tube("tick", f"M{x0:.2f} {y0:.2f} L{x1:.2f} {y1:.2f}", f, 0.2, 0.026, mat, flat=0.8)
        (x0, y0), (x1, y1) = at(a_end, R + 4), at(a_end, R - 14)
        ia.tube("top", f"M{x0:.2f} {y0:.2f} L{x1:.2f} {y1:.2f}", f, 0.2, 0.05, mat, flat=0.8)
        nx, ny = at(a_end + 34.0, R - 9)  # stops short of the top mark
        ia.tube("needle", f"M{cx} {cy} L{nx:.2f} {ny:.2f}", f, 0.22, 0.05, mat, flat=0.8)
        ia.slab("hub", ia.circle(5.5, cx, cy), f, 0.16, 0.09, 0.03, mat)
    elif (name, opt) == ("close", "a"):
        # A chequered flag on its pole: the finish.
        ia.tube("pole", "M30 26 V96", f, 0.2, 0.05, mat, flat=0.8)
        cols, rows, x0, y0, w, h = 4, 3, 36, 28, 15.5, 13
        for r in range(rows):
            for c in range(cols):
                if (r + c) % 2 == 0:
                    ia.slab("sq", f"M{x0 + c * w} {y0 + r * h} h{w} v{h} h{-w} Z", f, 0.16, 0.07, 0.012, mat)
        ia.tube("flag-edge", f"M{x0} {y0} h{cols * w} v{rows * h} h{-cols * w} Z", f, 0.2, 0.014, mat, flat=0.6)
    elif (name, opt) == ("close", "b"):
        # A photo finish: two bars, the lower one just short of the line.
        ia.slab("top", "M22 42 H94 V54 H22 Z", f, 0.16, 0.08, 0.02, mat)
        ia.slab("bottom", "M22 66 H84 V78 H22 Z", f, 0.16, 0.08, 0.02, mat)
        ia.tube("line", "M95 30 V90", f, 0.2, 0.03, mat, flat=0.8)
    elif (name, opt) == ("close", "c"):
        # Two arrows, nearly touching.
        ia.tube("l", "M18 60 H44", f, 0.2, 0.065, mat, flat=0.8)
        arrow_head(f, 52, 60, 0, 20, mat)
        ia.tube("r", "M102 60 H76", f, 0.2, 0.065, mat, flat=0.8)
        arrow_head(f, 68, 60, 180, 20, mat)


# Stage 12 A4 (6 Dec 2026): the awards on the badges' standard (badge_build.py): guilloché enamel under a clear coat, a
# thicker polished rich-gold rim with a soft gold glow, and the approved icon raised in polished gold that catches the
# studio's light, lit a little from within so it reads at 32 px. Two faces for Joe: "navy" keeps Joulz's navy (the
# Legendary badges' enamel); "colour" gives each award its own enamel from the badges' rarity colours.
AWARD_V2 = {"style": None}
AWARD_ENAMEL = {"fastest": "#8E1129", "perfectionist": "#4E1CB8", "comeback": "#0B7A52", "close": "#0A2766"}


def build_award_v2(kind, face_style):
    f = f60
    name = kind.split("-")[0]
    rim = metal("rim", GOLD_RICH)
    face = ia.enamel("award-face", "#061440" if face_style == "navy" else AWARD_ENAMEL[name], guilloche=True)
    mat = ia.metal("icon-gold", ia.METALS[GOLD_RICH], "polished")
    pm = mat.node_tree.nodes["Principled BSDF"]
    pm.inputs["Emission Color"].default_value = ia.hexc("#FFD36B")
    pm.inputs["Emission Strength"].default_value = 0.22
    ink = ia.enamel("ink", "#050B26", 0.1)
    ia.glow_disc("bloom", f, 60, 60, 62, "#FFC75A", -0.3, strength=2.4, alpha=0.7, falloff=1.4)
    ia.slab("plate", AWARD_RING, f, 0.0, 0.12, 0.04, rim)
    ia.tube("rim", AWARD_RING, f, 0.125, 0.055, rim, sc=0.93, about=(60, 60), flat=0.7)
    ia.slab("face", AWARD_RING, f, 0.1, 0.05, 0.012, face, sc=0.86, about=(60, 60))
    award_icon(kind, f, mat, ink)
    ortho((-6, -6, 132, 132))


def build_award(kind):
    if AWARD_V2["style"]:
        return build_award_v2(kind, AWARD_V2["style"])
    f = f60
    rim = metal("rim", GOLD_RICH)
    face = legend_navy()
    mat = white_gold(1.0)
    ink = ia.enamel("ink", "#050B26", 0.1)
    ia.glow_disc("bloom", f, 60, 60, 62, ia.CYAN, -0.3, strength=1.2, alpha=0.7, falloff=1.6)
    ia.slab("plate", AWARD_RING, f, 0.0, 0.1, 0.035, rim)
    ia.tube("rim", AWARD_RING, f, 0.105, 0.034, rim, sc=0.945, about=(60, 60), flat=0.7)
    ia.slab("face", AWARD_RING, f, 0.1, 0.05, 0.012, face, sc=0.9, about=(60, 60))
    award_icon(kind, f, mat, ink)
    ortho((-6, -6, 132, 132))


# ---------------------------------------------------------------------------------------------------------- Captain


def mul(p, q):
    a, b, c, d, e, f = p
    A, B, C, D, E, F = q
    return (a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f)


def walk(el, m=(1.0, 0.0, 0.0, 1.0, 0.0, 0.0)):
    for ch in el:
        tag = ch.tag.split("}")[-1]
        mm = mul(m, affine(ch.get("transform"))) if ch.get("transform") else m
        if tag == "g":
            yield from walk(ch, mm)
        elif tag in ("defs", "linearGradient", "radialGradient", "stop"):
            continue
        else:
            yield ch, mm


def build_captain(pose):
    f = f60
    root = ET.parse(ROOT / f"docs/art/svg/captain-joulz-{pose}.svg").getroot()
    gold = metal("gold", "gold")
    gp = gold.node_tree.nodes["Principled BSDF"]
    gp.inputs["Emission Color"].default_value = ia.hexc("#FFD36B")  # lit a little from within, so it reads at 72 px
    gp.inputs["Emission Strength"].default_value = 0.27
    suit = ia.enamel("suit", "#18243D", 0.135)
    ink = ia.enamel("ink", "#06080F", 0.1)
    line = metal("dark-gold", "bronze", "matte")
    cyan = ia.glow("visor", ia.CYAN, 1.7, glass="#005678")
    # A recessed upper edge, a blue middle and a thin luminous lower bevel.
    nt = cyan.node_tree
    coord = nt.nodes.new("ShaderNodeTexCoord")
    axes = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(coord.outputs["Generated"], axes.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    stops = ramp.color_ramp.elements
    stops[0].color, stops[1].color = ia.hexc("#BAFFFF"), ia.hexc("#00304A")
    stops.new(0.36).color = ia.hexc("#00DCFF")
    stops.new(0.81).color = ia.hexc("#0076B7")
    nt.links.new(axes.outputs["Y"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs[0], nt.nodes["Principled BSDF"].inputs["Emission Color"])
    cyan_line = ia.glow("cyan-line", ia.CYAN, 2.0)
    white = ia.enamel("glint", "#FFFFFF", 0.1)
    cape = metal("cape", "gold", "brushed")
    ia.world_gain("overhead", 0.55)
    ia.world_gain("kicker", 0.3)
    z = 0.0
    DZ = 0.012
    first = True

    def mat_for(c):
        c = (c or "").upper()
        if c.startswith("URL(#HGOLD"):
            return gold
        if c == "#141A2E":
            return suit
        if c == "#06080F":
            return ink
        if c == "#9A7A3A":
            return line
        if c == "#22E4FF":
            return cyan
        if c == "#FFFFFF":
            return white
        return None

    for el, m in walk(root):
        tag = el.tag.split("}")[-1]
        if tag == "polygon":
            pts = [float(v) for v in re.split(r"[\s,]+", el.get("points").strip())]
            d = "M" + " L".join(f"{pts[i]} {pts[i + 1]}" for i in range(0, len(pts), 2)) + "Z"
        else:
            d = shape_path(el)
        if not d:
            continue
        fill, stroke = el.get("fill"), el.get("stroke")
        op = float(el.get("opacity", 1))
        if fill and fill.startswith("url(#hsheen"):
            continue  # the flat art's sheen: the studio does that now
        if op < 1 and (el.get("fill") or "").upper() != "#FFFFFF":
            continue  # faint fold lines and engravings
        subs = subs_of(d, m)
        z += DZ
        if fill and fill != "none":
            mt = mat_for(fill)
            if mt is None:
                continue
            if mt is white:
                z += 0.004
                ia.slab("glint", None, f, z, 0.012, 0.004, white, subs=subs)  # the visor's glass highlight
                continue
            bevel = 0.023 if mt in (gold, cyan) else 0.016
            ia.slab("fill", None, f, z, 0.05, bevel, cape if (first and mt is gold) else mt, subs=subs)
            first = False
        if stroke and stroke != "none":
            mt = mat_for(stroke)
            if mt is None:
                continue
            sw = float(el.get("stroke-width", 1)) * (m[0] ** 2 + m[1] ** 2) ** 0.5
            faint = float(el.get("stroke-opacity", 1)) < 1
            if faint and mt is cyan:
                mt = cyan_line
            if fill and fill != "none":
                # An outline on a filled shape: a thin raised edge round it.
                ia.tube("edge", None, f, z + 0.04, max(0.008, sw / 2 * ia.S), mt, subs=subs, flat=0.6)
            else:
                # A limb is three strokes (ink, gold, suit) of falling widths: stacked flat tubes, the last one round.
                top = mt is suit
                ia.tube("limb", None, f, z + (0.02 if top else 0.0), sw / 2 * ia.S, mt, subs=subs, flat=0.9 if top else (0.5 if mt is gold else 0.22))
    ortho(CAPTAIN_BOX)


# ---------------------------------------------------------------------------------------------------------- run


def px_for(name, scale):
    s = scale
    if name.startswith("trophy-"):
        k = name[7:]
        b = TROPHY_BOX[k]
        w = 2 * TROPHY_DRAW_W[k]
        return round(w * s), round(w * b[3] / b[2] * s)
    if name.startswith("medal-"):
        w = 2 * MEDAL_DRAW_W
        return round(w * s), round(w * MEDAL_BOX[3] / MEDAL_BOX[2] * s)
    if name.startswith("award-"):
        return round(AWARD_PX * s), round(AWARD_PX * s)
    if name.startswith("captain-"):
        return round(CAPTAIN_PX[0] * s), round(CAPTAIN_PX[1] * s)
    return round(1024 * s), round(640 * s)


NAMES = (
    [f"trophy-{k}" for k in TROPHY_BOX]
    + ["medal-gold", "medal-silver", "medal-bronze"]
    + ["podium-1", "podium-2", "podium-3"]
    + [f"award-{k}-{o}" for k, opts in AWARD_OPTIONS.items() for o in opts]
    + ["captain-ready", "captain-win"]
)


def crop_alpha(img, pad=6):
    bbox = img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return img
    x0, y0, x1, y1 = bbox
    return img.crop((max(0, x0 - pad), max(0, y0 - pad), min(img.width, x1 + pad), min(img.height, y1 + pad)))


def main():
    args = sys.argv[1:]
    opts = {a.split("=")[0][2:]: a.split("=", 1)[1] for a in args if a.startswith("--") and "=" in a}
    pos = [a for a in args if not a.startswith("--")]
    out = Path(pos[0])
    names = pos[1:] or NAMES
    samples = int(opts.get("samples", 64))
    ss = int(opts.get("ss", 2))
    scale = float(opts.get("scale", 1))
    font = opts.get("font", str(ROOT / "node_modules/.cache/archivo-900.ttf"))
    AWARD_V2["style"] = opts.get("award")  # navy | colour (stage 12 A4); none: the approved 29 Nov medallions
    for n in names:
        ia.reset(64, samples)
        if not n.startswith("podium-"):
            ia.studio_lights()
        w, h = px_for(n, scale)
        if n.startswith("trophy-"):
            k = n[7:]
            build_trophy(k, font)
            ortho(TROPHY_BOX[k])
        elif n.startswith("medal-"):
            build_medal(n[6:])
            ortho(MEDAL_BOX)
        elif n.startswith("podium-"):
            build_podium(int(n[7:]))
            ia.camera(3.0, tilt=14, target=(0.0, 0.0, -0.3))
        elif n.startswith("award-"):
            build_award(n[6:])
        elif n.startswith("captain-"):
            build_captain(n[8:])
        group = n.split("-")[0]
        (out / group).mkdir(parents=True, exist_ok=True)
        path = out / group / f"{n}.png"
        bpy.context.scene.render.resolution_x, bpy.context.scene.render.resolution_y = w * ss, h * ss
        tmp = path.with_suffix(".full.png")
        ia.render(tmp)
        img = Image.open(tmp)
        if n.startswith("podium-"):
            img = crop_alpha(img)
            img = img.resize((round(img.width / ss), round(img.height / ss)), Image.LANCZOS)
        else:
            img = img.resize((w, h), Image.LANCZOS)
        img.save(path)
        tmp.unlink()
        print("rendered", n, img.size, flush=True)


if __name__ == "__main__":
    main()
