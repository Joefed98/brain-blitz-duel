"""
The card frames in Blender (S5 lane E, PR D): every frame in one studio look, drawn over the exact box the app draws it in.

A frame is the border round a player card (src/design/identity/playerCardArt.data.ts, `FRAMES`): a rounded rectangle 300 x
112 card units with a 10-unit corner (the sources' `<rect width="300" height="112" rx="10">`), the card art inside and
the frame over it. The tiles of the nameplate strip and the mini card are the card's left and right 56 units of the
same image, so the frame closes round the tile. The render is 960 x 396 (3 px a unit) over the box -10 -10 320 132 (the
redrawn frames' own, `<image x="-10" y="-10" width="320" height="132">`), so a render drops into the old drawing's
place and no layout moves. Glow is the post-pass: the frame's own alpha blurred, tinted and laid under it.

The look is Joulz's (docs/identity-art/HANDOVER.md): the metal ladder (matte, brushed, polished, live current), the
rarity colours, the Legendary look (near-black navy, thick polished gold, thin cyan current) for the top frames, no
sparkles and no rainbow. Plates ("SEASON 1", "FOUNDER") are drawn blank where the app writes a live number.

The drawing is today's approved frame, element for element (the sources' own rects, paths and plates, read from
playerCardArt.data.ts), each drawn in real metal: slimmer bars, the same inner lines, deco corner brackets, dotted
edges, chevron notches and facets, with no rainbow, sparkle or sweep. Current is the Championship trophy's fine, jagged,
branching crackle. Plates are navy enamel.

Usage (Blender as a Python module, outside the project; see identity_art.py and docs/art/blender/frames/README.md):
    <venv>/bin/python scripts/identity-art/frame_build.py <out dir> [frame ...] [--samples=64] [--scale=1] [--font=<ttf>] [--blend]
Writes <out>/<frame>.png (RGBA, 960 x 396 x scale; the glow already laid under it) and, with --blend, <out>/<frame>.blend
(the scene as rendered, compressed, for opening in Blender).
"""
import json
import math
import random
import sys
from pathlib import Path

import bpy
from PIL import Image, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import identity_art as ia  # noqa: E402
import trophy_build as tb  # noqa: E402  (registers gold-rich and the Legendary look's metals, the crackle)

ROOT = ia.ROOT
CARD_W, CARD_H, CARD_R = 300.0, 112.0, 10.0
BOX = (-10, -10, 320, 132)
PX = (960, 396)  # 3 px a unit
f = ia.Frame(CARD_W / 2, CARD_H / 2)
S = ia.S
CYAN = ia.CYAN


# ----------------------------------------------------------------------------------------------------- geometry


def rrect(x, y, w, h, r, ccw=False):
    """A rounded rectangle as an SVG path (clockwise on screen, or the reverse for a hole). The sources' `<rect>`."""
    k = r * 0.5523
    if not ccw:
        return (f"M{x + r} {y} H{x + w - r} C{x + w - r + k} {y} {x + w} {y + r - k} {x + w} {y + r} V{y + h - r} "
                f"C{x + w} {y + h - r + k} {x + w - r + k} {y + h} {x + w - r} {y + h} H{x + r} "
                f"C{x + r - k} {y + h} {x} {y + h - r + k} {x} {y + h - r} V{y + r} C{x} {y + r - k} {x + r - k} {y} {x + r} {y} Z")
    return (f"M{x + r} {y} C{x + r - k} {y} {x} {y + r - k} {x} {y + r} V{y + h - r} "
            f"C{x} {y + h - r + k} {x + r - k} {y + h} {x + r} {y + h} H{x + w - r} "
            f"C{x + w - r + k} {y + h} {x + w} {y + h - r + k} {x + w} {y + h - r} V{y + r} "
            f"C{x + w} {y + r - k} {x + w - r + k} {y} {x + w - r} {y} Z")


def outline_point(s, x, y, w, h, r, off=0.0):
    """The point `s` (0..1 round the outline, from the top edge's left end, clockwise) on a rounded rectangle, pushed
    `off` outward along its normal."""
    r = max(min(r, w / 2, h / 2), 0.01)
    L = [w - 2 * r, math.pi * r / 2, h - 2 * r, math.pi * r / 2, w - 2 * r, math.pi * r / 2, h - 2 * r, math.pi * r / 2]
    total = sum(L)
    d = (s % 1.0) * total
    for i, ln in enumerate(L):
        if d <= ln or i == 7:
            u = d / ln if ln else 0
            if i == 0:
                return (x + r + (w - 2 * r) * u, y - off)
            if i == 2:
                return (x + w + off, y + r + (h - 2 * r) * u)
            if i == 4:
                return (x + w - r - (w - 2 * r) * u, y + h + off)
            if i == 6:
                return (x - off, y + h - r - (h - 2 * r) * u)
            a = math.radians(-90 + (i // 2) * 90 + u * 90)
            ccx = (x + w - r, x + w - r, x + r, x + r)[i // 2]
            ccy = (y + r, y + h - r, y + h - r, y + r)[i // 2]
            return (ccx + (r + off) * math.cos(a), ccy + (r + off) * math.sin(a))
        d -= ln
    return (x + r, y - off)


def metal(key, finish="polished", name=None):
    return tb.metal(name or key, key, finish)


def emissive(name, colour, strength):
    return ia.glow(name, colour, strength)


def navy_enamel(name="navy"):
    """A deep navy enamel that stays navy under the studio's overhead softbox (a plate, not a grey slab)."""
    m = ia.enamel(name, "#030A2E", 0.55)
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Coat Weight"].default_value = 0.0
    p.inputs["Specular IOR Level"].default_value = 0.12
    return m


def stroke(d, sw, mat, z=0.0, flat=0.7):
    """A drawn stroke of width `sw` (card units) in metal: a rounded tube along the same path."""
    return ia.tube("stroke", d, f, z, sw * S / 2, mat, flat=flat)


def rect(x, y, w, h, rx, sw, mat, z=0.0, flat=0.7):
    return stroke(rrect(x, y, w, h, rx), sw, mat, z, flat)


def dots(x, y, w, h, rx, pitch, radius, mat, z=0.04):
    """A fine dotted edge: tiny domes `pitch` apart along a rectangle's outline (the source's stroke-dasharray)."""
    r = max(min(rx, w / 2, h / 2), 0.01)
    total = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * math.pi * r
    n = int(total / pitch)
    for i in range(n):
        px, py = outline_point(i / n, x, y, w, h, rx)
        _dome(px, py, radius, mat, z)


def _dome(x, y, r, mat, z):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r * S, segments=12, ring_count=8, location=(*f.xy((x, y)), z))
    ob = bpy.context.active_object
    ob.scale.z = 0.6
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = True


def fill(d, mat, z0=0.0, depth=0.03, bevel=0.006):
    return ia.slab("fill", d, f, z0, depth, bevel, mat)


def liner(x, y, w, h, rx, t, colour_mat, z0=-0.005):
    """A navy enamel ring of width t inside the outline (x, y, w, h, rx): the Legendary face between bar and inner line."""
    d = rrect(x, y, w, h, rx) + " " + rrect(x + t, y + t, w - 2 * t, h - 2 * t, max(rx - t, 1.2), ccw=True)
    return ia.slab("liner", d, f, z0, 0.025, 0.004, colour_mat)


def plate(x, y, w, h, key, text="", font=None, size=8.5, rx=4.0, sw=1.6, ink="#FFFFFF"):
    """A plaque (navy enamel, a rim in the frame's metal; the text baked in, or blank where the app writes it live)."""
    fill(rrect(x, y, w, h, rx), navy_enamel("plate"), 0.02, 0.035, 0.008)
    rect(x, y, w, h, rx, sw, metal(key, "polished", "plate-rim"), 0.05, 0.6)
    if text:
        tb.label(font or FONT, text, x + w / 2, y + h / 2 + 0.2, size, emissive("plate-text", ink, 1.1), 0.075, f, extrude=0.01)


def gem_cap(cx, cy, r, mat, z=0.045):
    """A cut diamond: a four-faced pyramid of radius r (the source's rhombus), each facet catching the studio differently."""
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=r * S, radius2=0.0, depth=0.05, location=(*f.xy((cx, cy)), z))
    ob = bpy.context.active_object
    ob.data.materials.append(mat)
    for p in ob.data.polygons:
        p.use_smooth = False


def bolt_mark(cx, cy, sc, mat, z0=0.04, depth=0.04):
    ia.slab("bolt", ia.BOLT, f, z0, depth, 0.008, mat, tx=cx - 61, ty=cy - 69, sc=sc, about=(61, 69))


# --- current: the Championship trophy's fine, jagged, branching crackle, along the frame's edge ---


def edge_crackle(seed, bolts, rect_xywhr, span=(0.035, 0.075), off=(2.4, 4.6), disp=2.8, colour=CYAN, core_col="#E6FDFF",
                 core_strength=26.0, halo_strength=8.0, halo_scale=1.0, avoid=(), z=0.06):
    """Cyan current as the approved crackle: each bolt a run along the outline from a midpoint-displaced line (short,
    uneven, sharply turning runs) with finer forks leaving it at some of the breaks, each fork broken again and thinner
    than its parent. Seeded, so the same every render. `avoid` lists (x0, x1) ranges on the top and bottom edges where a
    plate or crest sits."""
    rnd = random.Random(seed)
    x, y, w, h, r = rect_xywhr
    core = ia.glow("crackle", core_col, core_strength)
    halo = ia.glow("crackle-halo", colour, halo_strength)
    paths = []

    def fork(pts, depth_left, scale):
        for j in range(2, len(pts) - 2):
            if rnd.random() < 0.3:
                (x0, y0), (x1, y1) = pts[j - 1], pts[j + 1]
                base = math.atan2(y1 - y0, x1 - x0) + rnd.choice((-1, 1)) * rnd.uniform(0.45, 1.0)
                ln = rnd.uniform(3.5, 6.5) * (0.8 if depth_left == 0 else 1.0)
                end = (pts[j][0] + ln * math.cos(base), pts[j][1] + ln * math.sin(base))
                sub = tb._lightning(rnd, pts[j], end, ln * 0.28, 3)
                paths.append((sub, scale * 0.62))
                if depth_left > 0:
                    fork(sub, depth_left - 1, scale * 0.62)

    made = 0
    guard = 0
    while made < bolts and guard < 400:
        guard += 1
        s0 = rnd.random()
        sw = rnd.uniform(*span)
        o0, o1 = rnd.uniform(*off), rnd.uniform(*off)
        p0 = outline_point(s0, x, y, w, h, r, o0)
        p1 = outline_point(s0 + sw, x, y, w, h, r, o1)
        pts = tb._lightning(rnd, p0, p1, disp, 4)
        if any((py < 16 or py > h - 4) and x0 - 6 <= px <= x1 + 6 for px, py in pts for x0, x1 in avoid):
            continue
        paths.append((pts, 1.0))
        fork(pts, 1, 1.0)
        made += 1
    for pts, wscale in paths:
        # keep every point inside the render's margin (the box is 10 units wider than the card on each side)
        pts = [(min(max(px, BOX[0] + 2.0), BOX[0] + BOX[2] - 2.0), min(max(py, BOX[1] + 2.0), BOX[1] + BOX[3] - 2.0)) for px, py in pts]
        d = "M" + " L".join(f"{px:.2f} {py:.2f}" for px, py in pts)
        ia.tube("crackle", d, f, z, 0.0048 * wscale, core, flat=0.6)
        ia.tube("crackle-halo", d, f, z - 0.01, 0.0125 * wscale * halo_scale, halo, flat=0.3)


CARD_RECT = (0, 0, CARD_W, CARD_H, CARD_R)

# ----------------------------------------------------------------------------------------------------- the frames
# Each builder draws one frame as today's drawing does and returns its glow: (colour, radius in card units, strength).


def b_plain():
    m = metal("obsidian", "brushed")
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = ia.hexc("#4A5680")
    rect(1.0, 1.0, 298, 110, 10, 2.0, m)
    return None


def b_bronze():
    rect(1.5, 1.5, 297, 109, 10, 3.0, metal("bronze", "polished"), flat=1.0)
    return None


def b_silver():
    rect(1.5, 1.5, 297, 109, 10, 3.0, metal("silver", "polished"), flat=1.0)
    return None


def b_gold():
    gm = metal("gold-rich", "polished")
    rect(3, 3, 294, 106, 4, 4.2, gm, flat=1.0)  # today's 6, slimmed
    dots(3, 3, 294, 106, 4, 6.2, 0.55, ia.enamel("dot", "#5A3C0A", 0.3), 0.045)  # the fine dotted edge
    rect(10, 10, 280, 92, 2, 1.2, metal("gold-rich", "polished", "inner"), flat=1.0)
    bm = metal("gold-rich", "polished", "bracket")
    for d in ("M10 26 H18 V18 H26 V10", "M290 26 H282 V18 H274 V10", "M10 86 H18 V94 H26 V102", "M290 86 H282 V94 H274 V102"):
        stroke(d, 1.8, bm, 0.02, 1.0)  # the stepped deco corners
    nm = metal("gold-rich", "polished", "notch")
    stroke("M136 1 L150 8 L164 1", 1.6, nm, 0.03, 0.9)
    stroke("M136 111 L150 104 L164 111", 1.6, nm, 0.03, 0.9)
    return ("#FFC75A", 7.0, 0.45)


def b_obsidian():
    rect(3.5, 3.5, 293, 105, 10, 6.0, ia.metal("black-nickel", ("#4A5680", "#1E2640", "#0B0F1C", "#36406A"), "polished"), flat=1.0)
    chrome = ia.metal("chrome", ("#F4F7FF", "#C9CFEA", "#8791B8", "#E6EAFA"), "polished")
    rect(1, 1, 298, 110, 10, 1.6, chrome, 0.03, 1.0)
    rect(7.5, 7.5, 285, 97, 7, 1.2, ia.metal("chrome-in", ("#F4F7FF", "#C9CFEA", "#8791B8", "#E6EAFA"), "polished"), 0.03, 1.0)
    pm = ia.enamel("facet", "#2A1366", 0.1)
    em = metal("silver", "polished", "facet-edge")
    for d in ("M-3 -3 L30 6 L6 30 Z", "M303 -3 L270 6 L294 30 Z", "M-3 115 L30 106 L6 82 Z", "M303 115 L270 106 L294 82 Z"):
        fill(d, pm, 0.0, 0.04, 0.008)
        stroke(d, 1.1, em, 0.045, 1.0)
    return ("#A979FF", 8.0, 0.6)


def b_diamond():
    """Legendary: slim polished gold-rich bar, navy face, the cut-diamond caps in platinum, the approved crackle."""
    rect(0, 0, 300, 112, 11, 5.0, metal("gold-rich", "polished"), flat=1.0)
    liner(2.5, 2.5, 295, 107, 8.5, 4.0, navy_enamel("liner"))
    rect(7.5, 7.5, 285, 97, 6, 1.6, metal("gold-rich", "polished", "inner"), 0.03, 1.0)
    pt = metal("platinum", "polished", "cap")
    for cx, cy, r in ((2, 2, 10), (298, 2, 10), (2, 110, 10), (298, 110, 10), (150, 0, 7), (150, 112, 7)):
        gem_cap(cx, cy, r, pt)
    edge_crackle(11, 6, CARD_RECT, span=(0.04, 0.08))
    return ("#7FE8FF", 9.0, 0.6)


def b_founding():
    rect(0, 0, 300, 112, 11, 5.5, metal("gold-rich", "polished"), flat=1.0)
    liner(2.8, 2.8, 294.4, 106.4, 8.2, 4.0, navy_enamel("liner"))
    rect(7.5, 7.5, 285, 97, 6, 1.6, emissive("lit", "#22E4FF", 2.4), 0.03, 0.8)
    plate(84, -7.5, 132, 18, "gold-rich", "", None, rx=5, sw=2.0)  # the number is the app's: the tab is blank
    for side in (1, -1):
        cx = 0 if side == 1 else CARD_W
        d = f"M{cx + side * 2} 36 L{cx - side * 8} 60 H{cx - side} L{cx - side * 5} 80 L{cx + side * 10} 52 H{cx + side} L{cx + side * 8} 36 Z"
        fill(d, emissive("flare", "#3EC6FF", 1.4), 0.05, 0.03, 0.007)
    edge_crackle(17, 5, CARD_RECT, span=(0.03, 0.06), avoid=[(84, 216)])
    return ("#F2C14E", 9.0, 0.55)


TOP500_BOLTS = [
    "M120.2 -25.9 L113.6 -14.9 H118 L115.8 -6.1 L122.4 -17.1 H118 Z", "M136.5 -33.25 L129.0 -20.75 H134 L131.5 -10.75 L139.0 -23.25 H134 Z",
    "M152.9 -40.05 L144.2 -25.55 H150 L147.1 -13.95 L155.8 -28.45 H150 Z", "M168.5 -33.25 L161.0 -20.75 H166 L163.5 -10.75 L171.0 -23.25 H166 Z",
    "M184.2 -25.9 L177.6 -14.9 H182 L179.8 -6.1 L186.4 -17.1 H182 Z",
]


def b_top500():
    """The approved Top 500 frame: a platinum bar (no iridescence), gold lines, the wings at the sides, the crown of five
    bolts, the TOP 500 plate, and a strong violet crackle."""
    pm = metal("pearl", "polished")
    rect(5, 5, 290, 102, 8, 5.0, pm, flat=1.0)
    gm = metal("gold-rich", "polished")
    rect(1, 1, 298, 110, 10, 1.6, gm, 0.03, 1.0)
    rect(10.5, 10.5, 279, 91, 5, 1.4, metal("gold-rich", "polished", "inner"), 0.03, 1.0)
    wm = metal("gold-rich", "polished", "wing")
    for y0 in (42, 52, 62):
        fill(f"M1 {y0} Q8 {y0 - 5} 11 {y0 - 3} Q7 {y0 + 1} 1 {y0 + 5} Z", wm, 0.03, 0.03, 0.006)
        fill(f"M299 {y0} Q292 {y0 - 5} 289 {y0 - 3} Q293 {y0 + 1} 299 {y0 + 5} Z", wm, 0.03, 0.03, 0.006)
    cm = metal("gold-rich", "polished", "crown")
    for d in TOP500_BOLTS:
        ia.slab("crown", d, f, 0.04, 0.035, 0.007, cm, ty=26.3, sc=0.55, about=(150, 0))
    ia.slab("crown-gem", "M150 -46 L157 -39 L150 -32 L143 -39 Z", f, 0.04, 0.035, 0.007, metal("pearl", "polished", "crown-gem"), ty=26.3, sc=0.55, about=(150, 0))
    plate(114, 98, 72, 13, "gold-rich", "TOP 500", None, size=7.6, rx=4, sw=1.4, ink="#F2C14E")
    edge_crackle(23, 9, CARD_RECT, colour="#7A44FF", core_col="#D2B0FF", core_strength=5.0, halo_strength=4.0, halo_scale=1.6, span=(0.04, 0.085), avoid=[(114, 186)])
    return ("#B57CFF", 11.0, 1.1)


def b_neon():
    ia.tube("neon-outer", rrect(3, 3, 294, 106, 10), f, 0.0, 2.25 * S, emissive("neon", CYAN, 5.0), flat=0.7)
    ia.tube("neon-edge", rrect(3, 3, 294, 106, 10), f, -0.01, 3.2 * S, emissive("neon-glow", "#0A8FB0", 1.2), flat=0.3)
    mag = emissive("magenta", "#FF3DCB", 4.2)
    ia.tube("neon-in", rrect(9, 9, 282, 94, 7), f, 0.02, 0.8 * S, mag)
    for d in ("M2 30 h12", "M2 82 h12", "M298 30 h-12", "M298 82 h-12", "M60 2 v10", "M240 2 v10", "M60 110 v-10", "M240 110 v-10"):
        ia.tube("spoke", d, f, 0.02, 1.0 * S, mag)
    for x, y in ((14, 30), (14, 82), (286, 30), (286, 82), (60, 12), (240, 12), (60, 100), (240, 100)):
        bpy.ops.mesh.primitive_torus_add(major_radius=2.6 * S, minor_radius=0.8 * S, location=(*f.xy((x, y)), 0.025), major_segments=24, minor_segments=8)
        bpy.context.active_object.data.materials.append(mag)
        bpy.ops.mesh.primitive_circle_add(vertices=24, radius=2.6 * S, fill_type="NGON", location=(*f.xy((x, y)), 0.02))
        bpy.context.active_object.data.materials.append(ia.enamel("node", "#06080F", 0.3))
    return (CYAN, 7.0, 0.75)


TIERS_S1 = {  # id -> (metal key, finish)
    "spark": ("bronze", "polished"), "charge": ("silver", "polished"), "volt": ("gold-rich", "polished"),
    "surge": ("platinum", "polished"), "storm": ("obsidian", "polished"), "lightning": ("gold-rich", "polished"),
}


def s1_base(tier, inner_key=None):
    key, finish = TIERS_S1[tier]
    rect(2, 2, 296, 108, 10, 4.0, metal(key, finish), flat=1.0)
    rect(7.5, 7.5, 285, 97, 6, 1.5, metal(inner_key or key, "polished", "inner"), 0.03, 1.0)
    plate(115, 98, 70, 14, inner_key or key, "SEASON 1", None, size=7.2, rx=4, sw=1.5)


def b_s1_spark():
    s1_base("spark")
    return None


def b_s1_charge():
    s1_base("charge")
    return None


def b_s1_volt():
    s1_base("volt")
    return ("#FFC75A", 6.0, 0.4)


def b_s1_surge():
    s1_base("surge")
    return ("#7FE8FF", 6.0, 0.45)


def b_s1_storm():
    s1_base("storm", "gold-rich")  # the edge for obsidian is gold, as its emblem's inner edge
    return ("#A979FF", 8.0, 0.6)


def b_s1_lightning():
    s1_base("lightning")
    edge_crackle(31, 8, CARD_RECT, avoid=[(115, 185)])
    return ("#FFC75A", 8.0, 0.55)


def b_s1_top500():
    rect(2, 2, 296, 108, 10, 4.0, metal("pearl", "polished"), flat=1.0)
    rect(7.5, 7.5, 285, 97, 6, 1.5, metal("pearl", "polished", "inner"), 0.03, 1.0)
    plate(115, 98, 70, 14, "pearl", "SEASON 1", None, size=7.2, rx=4, sw=1.5)
    edge_crackle(41, 9, CARD_RECT, colour="#7A44FF", core_col="#D2B0FF", core_strength=5.0, halo_strength=4.0, halo_scale=1.6, span=(0.04, 0.085), avoid=[(115, 185)])
    return ("#B57CFF", 11.0, 1.1)


def b_championship():
    """New (the Championship frame is sourceless today): the Legendary look, the CHAMPION plate on the top edge between two
    white-gold bolts, the approved crackle."""
    rect(0, 0, 300, 112, 11, 5.0, metal("gold-rich", "polished"), flat=1.0)
    liner(2.5, 2.5, 295, 107, 8.5, 4.0, navy_enamel("liner"))
    rect(7.5, 7.5, 285, 97, 6, 1.6, metal("gold-rich", "polished", "inner"), 0.03, 1.0)
    plate(100, -8.5, 100, 17, "gold-rich", "CHAMPION", None, size=8.4, rx=5, sw=2.0)
    for bx in (78.0, 222.0):
        bolt_mark(bx, 3.0, 0.34, tb.white_gold(1.0), z0=0.05)
    edge_crackle(53, 7, CARD_RECT, avoid=[(66, 234)])
    return ("#7FE8FF", 9.0, 0.6)


def crest(cx, cy, sc, z0=0.05):
    """A small crest: the gold shield, its navy face, the bolt (the approved SHIELD and BOLT)."""
    gm = metal("gold-rich", "polished", "crest")
    ia.slab("crest", ia.SHIELD, f, z0, 0.05, 0.012, gm, tx=cx - 60, ty=cy - 70, sc=sc, about=(60, 70))
    ia.slab("crest-face", ia.SHIELD, f, z0 + 0.05, 0.02, 0.006, navy_enamel("crest-face"), tx=cx - 60, ty=cy - 70, sc=sc * 0.8, about=(60, 70))
    bolt_mark(cx, cy - 1, sc * 0.55, tb.white_gold(0.9), z0=z0 + 0.075, depth=0.02)


def b_supporter():
    """Founding Supporter (Joe's pick, option A): the Legendary bar with the crest at the top centre."""
    rect(0, 0, 300, 112, 11, 5.0, metal("gold-rich", "polished"), flat=1.0)
    liner(2.5, 2.5, 295, 107, 8.5, 4.0, navy_enamel("liner"))
    rect(7.5, 7.5, 285, 97, 6, 1.6, metal("gold-rich", "polished", "inner"), 0.03, 1.0)
    crest(CARD_W / 2, 6.0, 0.30)
    return ("#FFC75A", 8.0, 0.5)


OVERHEAD = 1.5
FONT = str(ROOT / "node_modules/.cache/archivo-900.ttf")  # --font=<ttf> overrides (HANDOVER.md: how to make it)

BUILDERS = {
    "plain": b_plain,
    "bronze": b_bronze,
    "silver": b_silver,
    "gold": b_gold,
    "obsidian": b_obsidian,
    "diamond": b_diamond,
    "founding": b_founding,
    "top-500": b_top500,
    "neon-circuit": b_neon,
    "s1-spark": b_s1_spark,
    "s1-charge": b_s1_charge,
    "s1-volt": b_s1_volt,
    "s1-surge": b_s1_surge,
    "s1-storm": b_s1_storm,
    "s1-lightning": b_s1_lightning,
    "s1-top-500": b_s1_top500,
    "championship": b_championship,
    "supporter": b_supporter,
}
NAMES = list(BUILDERS)


# ----------------------------------------------------------------------------------------------------- render


def glow_under(img, colour, radius_px, strength):
    """The frame's alpha blurred, tinted and laid under it."""
    a = img.getchannel("A")
    # outside the card only: the card art is under the frame, its glow is not
    k = img.width / BOX[2]
    inside = Image.new("L", img.size, 0)
    from PIL import ImageDraw
    ImageDraw.Draw(inside).rounded_rectangle(((0 - BOX[0] + 1.0) * k, (0 - BOX[1] + 1.0) * k, (CARD_W - BOX[0] - 1.0) * k, (CARD_H - BOX[1] - 1.0) * k), radius=(CARD_R - 1.0) * k, fill=255)
    blur = a.filter(ImageFilter.GaussianBlur(radius_px))
    blur = blur.point(lambda v: min(255, int(v * strength)))
    from PIL import ImageChops
    blur = ImageChops.multiply(blur, ImageChops.invert(inside))
    tint = Image.new("RGBA", img.size, tuple(int(colour.lstrip("#")[i:i + 2], 16) for i in (0, 2, 4)) + (0,))
    tint.putalpha(blur)
    out = Image.new("RGBA", img.size, (0, 0, 0, 0))
    out = Image.alpha_composite(out, tint)
    return Image.alpha_composite(out, img)


def main():
    args = sys.argv[1:]
    opts = {a.split("=")[0][2:]: a.split("=", 1)[1] for a in args if a.startswith("--") and "=" in a}
    flags = {a[2:] for a in args if a.startswith("--") and "=" not in a}
    pos = [a for a in args if not a.startswith("--")]
    out = Path(pos[0])
    names = pos[1:] or NAMES
    samples = int(opts.get("samples", 64))
    scale = float(opts.get("scale", 1))
    global FONT
    FONT = opts.get("font", FONT)
    out.mkdir(parents=True, exist_ok=True)
    for n in names:
        ia.reset(64, samples)
        ia.studio_lights()
        ia.world_gain("overhead", OVERHEAD)  # a lower overhead softbox than the trophies': gold-rich reads amber, not yellow
        glow = BUILDERS[n]()
        tb.ortho(BOX, f)
        if "blend" in flags:
            bpy.ops.wm.save_as_mainfile(filepath=str(out / f"{n}.blend"), compress=True)
        w, h = round(PX[0] * scale), round(PX[1] * scale)
        sc = bpy.context.scene
        sc.render.resolution_x, sc.render.resolution_y = w * 2, h * 2
        tmp = out / f"{n}.full.png"
        ia.render(tmp)
        img = Image.open(tmp).resize((w, h), Image.LANCZOS)
        tmp.unlink()
        if glow:
            colour, rad, strength = glow
            img = glow_under(img, colour, rad * PX[0] / BOX[2] * scale, strength)
        img.save(out / f"{n}.png")
        print("rendered", n, img.size, flush=True)


if __name__ == "__main__":
    main()
