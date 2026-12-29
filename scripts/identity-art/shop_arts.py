"""
The shop art build's card arts (24 Dec 2026, docs/design/shop-art-dec24/build/README.md): thirteen scenes, each
modelled, lit and rendered on the studio's own settings from an idea on Joe's concept sheets, never from the picture
itself. Rendered and published by card_arts.py like every other card art; the light is cut into layers there, so the
app can move it. `layer` names the light that is on; None is the scene with every moving light out.

The subject stands on the card's right (x 185 to 292 of 300); the left stays dark and calm for the name.
"""
import math

import bpy
import numpy as np
from mathutils import Matrix, Vector

import shop_kit as K
import studio
from shop_kit import _calm, area, ball, bolt_outline, box, bsdf, bump, cam, cyl, grid_mesh, hexc, lamp, link, lobes, mth, noise, off, point, pos_sep, prism, put, ramp, spot, voronoi, wire

# ================================================================================================= Grid


def grid(layer=None):
    """Grid (starter): the flat neon floor falls into a well. A sheet of black glass is drawn down into a deep throat
    on the right, its grid of light tubes with it: magenta out on the flat, violet at the lip, turquoise down the
    throat, white-hot at the bottom. Layers: "web" (every line), then "a", "b", "c", rings of light falling inwards."""
    lobes("#010108", [((0.3, 0.2, 1.0), 3.0, "#1A0C40", 1.0), ((-0.4, 1.0, 0.25), 8.0, "#2A0E58", 0.8)])
    cam((0.0, -13.0, 8.6), (0.0, 0.0, -0.9), lens=37, at=(231, 62))
    R0, R1, DEEP = 0.62, 13.0, 5.2

    def well(r):
        return -DEEP * np.exp(-((r - R0) / 1.25) ** 0.92) if np.ndim(r) else -DEEP * math.exp(-(max(r - R0, 0) / 1.25) ** 0.92)

    def twist(r):
        return 1.15 * math.exp(-(r - R0) / 1.5)

    # The sheet of glass, a little under the tubes.
    rr = np.concatenate([np.linspace(R0, 4.0, 70), np.linspace(4.1, 40, 24)])
    t = np.linspace(0, math.tau, 144, endpoint=False)
    zz = well(rr)
    m, nt, p = bsdf("sheet", "#05051A", rough=0.3, spec=0.35)
    grid_mesh("sheet", rr[:, None] * np.cos(t), rr[:, None] * np.sin(t), np.repeat((zz - 0.05)[:, None], len(t), 1), m, wrap_u=True)
    # Rings spaced evenly along the slope; every fourth falls in one of the three phases.
    s = np.linspace(R0, R1, 4000)
    arc = np.concatenate([[0], np.cumsum(np.hypot(np.diff(s), np.diff(well(s))))])
    n_rings = 26
    radii = np.interp(np.linspace(0, 1, n_rings) ** 1.12 * arc[-1], arc, s)
    bands = [(1.0, "#28FFD8", 1.9), (2.3, "#00E0C0", 1.35), (3.2, "#0090E8", 1.5), (4.6, "#6A1CFF", 1.7), (99, "#B414E8", 0.62)]
    on = layer == "web"
    mats = [lamp(f"tube{i}", c, k, glow=0.35) if on else off(f"tube{i}", c) for i, (_, c, k) in enumerate(bands)]
    hot = [lamp(f"hot{i}", c, k * 1.8, glow=0.9) for i, (_, c, k) in enumerate(bands)]

    def band(r):
        return next(i for i, b in enumerate(bands) if r <= b[0])

    for k, r in enumerate(radii):
        phase = "cba"[k % 3] if r < 7 else None
        mat = hot[band(r)] if layer and layer == phase else mats[band(r)]
        a = np.linspace(0, math.tau, 160, endpoint=False)
        th = 0.018 + 0.010 * min(r / 3, 1)
        wire(np.stack([r * np.cos(a), r * np.sin(a), np.full_like(a, well(r))], -1), th, mat, closed=True)
    for k in range(32):
        a0 = k / 32 * math.tau
        last = None
        for i, (hi, _, _) in enumerate(bands):
            lo = R0 if i == 0 else bands[i - 1][0]
            seg = np.linspace(lo, min(hi, R1), 24)
            pts = [(r * math.cos(a0 + twist(r)), r * math.sin(a0 + twist(r)), well(r)) for r in seg]
            wire(pts, 0.022, mats[i], radii=[0.6 + 0.6 * min(r / 3, 1) for r in seg])
    # The bottom of the throat is a light: it washes the glass on the way up.
    if layer:
        k = 1.0 if on else 0.45
        point((0, 0, -DEEP + 1.0), 420 * k, "#10FFD0", 0.4)
        point((0, 0, 0.8), 30 * k, "#5A3CFF", 0.6)
    ball((0, 0, -DEEP - 0.3), 0.75, lamp("core", "#D8FFFA", 14.0 if on else 0.0, glow=2.0) if on else off("core", "#22F0E0"))


# ================================================================================================= Circuit


def _routes(n, pitch, side, rng, far):
    """One side's tracks, in the chip's plane: out from each pin, a 45-degree fan away from the middle, straight on to
    a pad. Neighbours keep their order, so no two tracks cross."""
    out = []
    mid = (n - 1) / 2
    for k in range(n):
        s = (k - mid) * pitch
        d = abs(k - mid)
        l1 = 0.35 + 0.16 * (mid - d)
        jog = math.copysign(0.30 * d, s) if s else 0.0
        end = far * rng.uniform(0.5, 1.0)
        pts = [(2.05, s), (2.05 + l1, s), (2.05 + l1 + abs(jog), s + jog), (2.05 + l1 + abs(jog) + end, s + jog)]
        if rng.random() < 0.55 and d > 1:
            e = pts[-1]
            j2 = math.copysign(rng.uniform(0.5, 1.6), s)
            pts += [(e[0] + abs(j2), e[1] + j2), (e[0] + abs(j2) + rng.uniform(0.6, 2.5), e[1] + j2)]
        c, sn = math.cos(side * math.pi / 2), math.sin(side * math.pi / 2)
        out.append([(x * c - y * sn, x * sn + y * c) for x, y in pts])
    return out


def _cut(pts, a, b):
    """The part of a polyline between lengths a and b."""
    out, run = [], 0.0
    for p, q in zip(pts, pts[1:]):
        L = math.dist(p, q)
        if L < 1e-9:
            continue
        lo, hi = max(a - run, 0) / L, min(b - run, L) / L
        if hi > lo:
            f = lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
            if not out:
                out.append(f(lo))
            out.append(f(hi))
        run += L
    return out


def circuit(layer=None):
    """Circuit (starter): the processor, close enough to touch. A black ceramic package with a polished rim and a
    window of green glass, the Joulz bolt cut from yellow glass standing on it; bent steel legs on every side, and from
    every leg a track of light under the board's varnish. Layers: "core" (the window and the bolt), then "a", "b", "c":
    the tracks' near, middle and far thirds, so the current runs outwards from the pins."""
    lobes("#000301", [((-0.35, 0.80, 0.62), 60.0, "#D8FFEC", 3.0), ((0.8, 0.5, 0.55), 40.0, "#7AFFB0", 4.0), ((-0.8, 0.2, 0.6), 30.0, "#2CFF90", 1.2), ((0.1, 1, 0.35), 10, "#0F5A34", 0.8)])
    cam((-1.9, -7.2, 9.8), (0, 0, 0.2), lens=45, at=(231, 56))
    rng = np.random.default_rng(5)
    rot = math.radians(-24)
    M = Matrix.Rotation(rot, 4, "Z")
    tw = lambda x, y, z=0.0: M @ Vector((x, y, z))
    # The board: near-black green varnish over a fine weave.
    m, nt, p = bsdf("board", "#02180B", rough=0.5, coat=0.10, coat_rough=0.12, spec=0.25)
    pos, sep = pos_sep(nt)
    bump(nt, p, mth(nt, "ADD", mth(nt, "SINE", mth(nt, "MULTIPLY", sep.outputs[0], 60.0)), mth(nt, "SINE", mth(nt, "MULTIPLY", sep.outputs[1], 60.0))), 0.06, 0.02)
    box((0, 0, -0.1), (60, 60, 0.2), m)
    steel, _, _ = bsdf("steel", "#C9D6D0", 1.0, 0.16)
    rim, _, _ = bsdf("rim", "#B8D8C4", 1.0, 0.1)
    black, _, _ = bsdf("ceramic", "#0A0D0C", rough=0.34, coat=0.6, coat_rough=0.12)
    # The package.
    box(tw(0, 0, 0.30), (3.5, 3.5, 0.42), black, 0.06, (0, 0, rot))
    # A polished frame, bevelled wide, holds the window.
    fr, _, _ = bsdf("frame", "#8CD8AC", 1.0, 0.12)
    for a_ in range(4):
        q = 1.62
        prof = [(-q, -q), (q, -q), (q - 0.30, -q + 0.30), (-q + 0.30, -q + 0.30)]
        v_ = [(x, y, z) for (x, y), z in zip(prof, (0.50, 0.50, 0.72, 0.72))]
        ob = K.meshw("bevel", v_, [(0, 1, 2, 3)], fr)
        ob.matrix_world = M @ Matrix.Rotation(a_ * math.pi / 2, 4, "Z")
    for z, s, r in ((0.71, 2.72, 0.035), (0.51, 3.32, 0.028)):
        q = s / 2
        ring = []
        for cx, cy, a0 in ((q, q, 0), (-q, q, 90), (-q, -q, 180), (q, -q, 270)):
            for a in np.linspace(a0, a0 + 90, 8):
                ring.append(tw(cx - math.copysign(0.22, cx) + 0.22 * math.cos(math.radians(a)), cy - math.copysign(0.22, cy) + 0.22 * math.sin(math.radians(a)), z))
        wire(ring, r, rim, closed=True)
    core = layer == "core"
    win, wnt, wp = bsdf("window", "#023A1C" if core else "#021A0C", rough=0.035, coat=1.0, emit="#04E05C", emit_k=0.0, spec=0.6)
    if core:  # lit from under its middle
        ps, sp = pos_sep(wnt)
        d = mth(wnt, "SQRT", mth(wnt, "ADD", mth(wnt, "POWER", sp.outputs[0], 2.0), mth(wnt, "POWER", sp.outputs[1], 2.0)))
        k = mth(wnt, "MULTIPLY", mth(wnt, "POWER", mth(wnt, "MAXIMUM", mth(wnt, "SUBTRACT", 1.0, mth(wnt, "DIVIDE", d, 2.1)), 0.0), 2.4), 0.5)
        wnt.links.new(k, wp.inputs["Emission Strength"])
        studio._glow(win, "#0CFF6A", 0.18)
    box(tw(0, 0, 0.66), (2.66, 2.66, 0.1), win, 0.04, (0, 0, rot))
    bolt = bsdf("bolt", "#C8F000", rough=0.10, coat=1.0, emit="#B8FF00", emit_k=0.8)[0] if core else bsdf("bolt.off", "#7A9410", rough=0.10, coat=1.0)[0]
    prism(bolt_outline(0.0285), 0.70, 0.96, bolt, 0.05, rot=(0, 0, rot + 0.10))
    # The bolt's own edge, polished: a bright line round its top, so it stands off the window.
    edge = lamp("bolt.edge", "#F0FF90", 2.2, glow=0.2) if core else rim
    c_, s_ = math.cos(rot + 0.10), math.sin(rot + 0.10)
    wire([(x * c_ - y * s_, x * s_ + y * c_, 0.965) for x, y in bolt_outline(0.0285)], 0.022, edge, closed=True)
    # Legs and tracks.
    n, pitch = 13, 0.245
    cols = ("#7CFF10", "#30F020", "#10E868")
    lit = {"a": 0, "b": 1, "c": 2}.get(layer)
    dark, _, _ = bsdf("track.off", "#0E4A2A", 0.8, 0.3, coat=1.0)
    trk = [lamp(f"track{i}", c, (3.6, 3.3, 2.8)[i], glow=(1.1, 1.0, 0.8)[i]) if lit == i else dark for i, c in enumerate(cols)]
    for t_ in trk:
        if t_ is not dark:
            _calm(t_, -7.5, -2.6)
    pad, _, _ = bsdf("pad", "#BFE6CC", 1.0, 0.2)
    thirds = ((0.0, 1.15), (1.15, 2.9), (2.9, 40.0))
    for side in range(4):
        c, s = math.cos(side * math.pi / 2), math.sin(side * math.pi / 2)
        for k in range(n):
            o = (k - (n - 1) / 2) * pitch
            leg = [(1.74, o, 0.36), (1.9, o, 0.36), (1.97, o, 0.3), (2.01, o, 0.08), (2.08, o, 0.03), (2.24, o, 0.03)]
            wire([tw(x * c - y * s, x * s + y * c, z) for x, y, z in leg], 0.052, steel, res=2)
        for pts in _routes(n, pitch, side, rng, 6.0 if side == 2 else 4.5):
            for i, (a, b) in enumerate(thirds):
                q = _cut(pts, a, b)
                if len(q) > 1:
                    wire([tw(x, y, 0.012) for x, y in q], 0.024, trk[i], res=2)
            x, y = pts[-1]
            cyl(tw(x, y, 0.02), 0.085, 0.05, trk[2] if trk[2] is not dark else pad, seg=24)
            cyl(tw(x, y, 0.03), 0.05, 0.05, black, seg=16)
    # Parts round it: capacitors and resistors in rows, square to the chip.
    can, _, _ = bsdf("can", "#9FB8AC", 1.0, 0.24)
    tan, _, _ = bsdf("tan", "#6A5230", rough=0.4)
    for x, y, h in ((3.1, 3.0, 0.75), (3.75, 2.6, 0.55), (3.2, -2.7, 0.5)):
        cyl(tw(x, y, h / 2), 0.27, h, can, bevel=0.03)
        cyl(tw(x, y, h * 0.12), 0.29, h * 0.2, black)
    for x, y in ((-3.9, 2.4), (-3.9, 2.0), (-4.0, -2.2), (3.9, -2.2), (2.7, -3.5), (2.3, -3.5)):
        box(tw(x, y, 0.09), (0.34, 0.17, 0.16), tan, 0.02, (0, 0, rot))
        for e in (-0.17, 0.17):
            box(tw(x + e, y, 0.09), (0.08, 0.19, 0.18), steel, 0.02, (0, 0, rot))
    area((-3.5, -4.5, 7), (0.4, 0, 0), 170, 3.0, "#E8FFF2")
    area((5.5, 4.5, 3.0), (0, 0, 0.4), 320, 1.0, "#8CFFC0", size_y=5.0)


# ================================================================================================= the name bars


def _bar_cam():
    studio.ortho_box((0, 0, 512, 128), 0.01, origin=(256.0, 64.0), depth=12.0)


def cut_bar(seed=3, n=9):
    """A long stone cut for a name's letters: a girdle, a steep crown above and below, and a table cut into slanting
    facets that each face their own way, so one letter catches the light and the next goes deep."""
    lobes("#202020", [((-0.35, -1.0, 0.9), 5.0, "#FFFFFF", 1.5), ((0.7, -1.0, -0.2), 10.0, "#FFFFFF", 0.5)])
    _bar_cam()
    rng = np.random.default_rng(seed)
    m, _, _ = bsdf("stone", "#B8B8B8", metallic=1.0, rough=0.29)
    xs = np.linspace(-2.9, 2.9, n + 1)
    xs[1:-1] += rng.uniform(-0.12, 0.12, n - 1)
    lean = 0.21
    v, f = [], []
    rows = ((0.78, 0.0), (0.30, 0.34), (-0.34, 0.42), (-0.80, 0.0))  # height on the bar, depth towards the viewer
    for i in range(n):
        a, b = xs[i], xs[i + 1]
        k = len(v)
        tip = rng.uniform(-0.09, 0.09, 4)
        for r, (z, d) in enumerate(rows):
            v += [(a + lean * z, -(d + tip[r % 4]), z), (b + lean * z, -(d - tip[(r + 1) % 4]), z)]
        mid = len(v)
        v.append(((a + b) / 2, -(0.47 + rng.uniform(-0.06, 0.12)), rng.uniform(-0.1, 0.06)))
        f += [(k, k + 1, k + 3, k + 2)[::-1], (k + 4, k + 5, k + 7, k + 6)[::-1]]
        f += [(k + 2, k + 3, mid)[::-1], (k + 3, k + 5, mid)[::-1], (k + 5, k + 4, mid)[::-1], (k + 4, k + 2, mid)[::-1]]
    K.meshw("bar", v, f, m)
    area((-2, -5, 7), (0, 0, 0.2), 700, 3.0)
    area((3, -7, 1), (1, 0, 0), 120, 1.0)


def rod_bar():
    """A polished chrome rod in an open place: sky above, a crisp horizon a little below the middle, bright ground."""
    w = bpy.data.worlds.new("place")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    k = mth(nt, "MULTIPLY_ADD", sep.outputs[2], 0.5, 0.5)
    nt.links.new(ramp(nt, [(0.0, "#7C8EB4"), (0.22, "#8A9CC2"), (0.40, "#C4D2EC"), (0.43, "#FFFFFF"), (0.48, "#253C65"), (0.53, "#4C6699"), (0.80, "#A8BADC"), (0.95, "#F4F8FF"), (1.0, "#FFFFFF")], k), nt.nodes["Background"].inputs["Color"])
    _bar_cam()
    m, mnt, p = bsdf("chrome", "#F4F8FF", metallic=1.0, rough=0.05)
    bump(mnt, p, noise(mnt, None, 0.7, 1.0), 0.05, 0.2)
    z = np.linspace(-math.pi / 2, math.pi / 2, 60)
    xs = np.linspace(-3, 3, 40)
    X, A = np.meshgrid(xs, z)
    grid_mesh("rod", X, -np.cos(A) * 0.68, np.sin(A) * 0.73, m)


def tube_bar():
    """A lit tube of glass: its gas brightest along the middle, falling to the colour of the glass at the edges, the
    room's window along its top."""
    lobes("#101010", [((-0.2, -0.5, 1.0), 14.0, "#FFFFFF", 0.7)])
    _bar_cam()
    m, nt, p = bsdf("tube", "#606060", rough=0.12, coat=1.0, emit="#FFFFFF", emit_k=1.0)
    _, sep = pos_sep(nt)
    z = mth(nt, "ABSOLUTE", mth(nt, "ADD", sep.outputs[2], 0.02))
    nt.links.new(mth(nt, "MULTIPLY", mth(nt, "POWER", mth(nt, "MAXIMUM", mth(nt, "SUBTRACT", 1.0, mth(nt, "DIVIDE", z, 0.72)), 0.0), 1.1), 0.9), p.inputs["Emission Strength"])
    a = np.linspace(-math.pi / 2, math.pi / 2, 60)
    X, A = np.meshgrid(np.linspace(-3, 3, 30), a)
    grid_mesh("tube", X, -np.cos(A) * 0.6, np.sin(A) * 0.74, m)


# Each bar's own light mapped through the material's colours (card_arts.gem_grade): the darkest is what 4.5:1 allows.
NAMES = {
    "name-colour.sapphire": (lambda: cut_bar(3, 4), [(0.0, "#2488FF"), (0.22, "#2F93FF"), (0.45, "#46B8FF"), (0.72, "#8CE4FF"), (0.9, "#E2FAFF"), (1.0, "#FFFFFF")]),
    "name-colour.amethyst": (lambda: cut_bar(8, 5), [(0.0, "#B070FF"), (0.2, "#B878FF"), (0.45, "#D08CFF"), (0.72, "#EEA8FF"), (0.9, "#FFE6FF"), (1.0, "#FFFFFF")]),
    "name-colour.chrome": (rod_bar, [(0.0, "#6E8CC6"), (0.25, "#8CA8DE"), (0.5, "#CFE0FA"), (0.75, "#F6FAFF"), (1.0, "#FFFFFF")]),
    "name-colour.neon-red": (tube_bar, [(0.0, "#FF4A50"), (0.5, "#FF5256"), (0.76, "#FF7A6C"), (0.9, "#FFC2B2"), (1.0, "#FFFAF4")]),
    "name-colour.electric-orange": (tube_bar, [(0.0, "#FF6A00"), (0.5, "#FF8200"), (0.76, "#FFAE1C"), (0.9, "#FFE468"), (1.0, "#FFFFE6")]),
}


# ================================================================================================= the list

LOOK = {}  # how each scene is developed (K.develop), where it isn't the usual way

SAMPLES = 48
# The masters made first took more: the same count renders the same picture, to the pixel.
MORE = {}
POLISH = {
    # The shine pass (25 Dec 2026).
    **{k: 12 for k in NAMES},
    **{f"card-art.{k}": 12 for k in ("tier.charge", "tier.surge", "emerald", "neon-pulse", "grid", "circuit", "dots", "static", "event-horizon", "frost", "lava", "neon-city", "maple-dusk")},
}
MORE.update(POLISH)
ARTS = {
    "card-art.grid": (grid, ["web", "a", "b", "c"]),
    "card-art.circuit": (circuit, ["core", "a", "b", "c"]),
}

import shop_places  # noqa: E402
import shop_scenes  # noqa: E402

ARTS.update(shop_scenes.SCENES)
LOOK.update(shop_scenes.LOOK)
ARTS.update(shop_places.PLACES)
LOOK.update(shop_places.LOOK)
SHINE = {**shop_scenes.SHINE}  # the arts of the shine pass (25 Dec 2026), and how each is finished


# How much of its light each scene keeps in the strip the player's name crosses (4.5:1 for a fifteen-letter name at the
# scene's brightest moment: scripts/shots/shop-shine.ts contrast). Charge's is in its own look.
QUIET = {
    "card-art.grid": 0.49, "card-art.circuit": (0.7, 0.68, 0.3), "card-art.dots": 0.83, "card-art.tier.surge": (0.32, 0.54, 0.84), "card-art.emerald": (0.6, 0.84, 0.5),
    "card-art.lava": (0.95, 0.67, 0.3), "card-art.frost": (0.5, 0.68, 0.94), "card-art.static": 0.85, "card-art.neon-pulse": 0.62,
}
STRIP = (76, 30, 252, 49, 9)  # card units: x0, y0, x1, y1, how far it fades


def finish(item, raw, layer=None):
    """A scene's raw light as its picture: through shop_shine's finish for the arts of the shine pass."""
    if item not in SHINE:
        return K.develop(raw, **LOOK.get(item, {}))
    import shop_shine as Z

    s = SHINE[item]
    look = {"quiet": [(*STRIP, QUIET[item])], **s["look"]} if item in QUIET else s["look"]
    return Z.develop(raw, glints=s.get("glints", {}).get(layer, ()), to_px=Z.art_px, **look)
