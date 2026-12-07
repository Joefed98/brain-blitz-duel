"""
The three showpiece card arts (stage 12 A3, step 1 of Joe's redo, 4 Dec 2026: "the art is the engine for the shop"):
Neon Circuit, Gold Circuit and Aurora, each filling the card with bold, glowing colour, and each rendered in layers so
the app can animate real light: an unlit base, and each light rendered on its own as the difference it makes (the
tubes' light on the board, the lit traces' warm glow, the curtain and its reflection), which the card screens over the
base. card_arts.py renders and publishes them; scripts/cosmetic-redraws/v3/card-arts.ts animates them, and LIVE (below)
is the geometry the animation follows, in card units, written beside the masters as live.json.

Bright things keep out of the text column (x 66..178, y 18..84 card units): the name, title and number are read only
against the card's own shade.
"""
import math

import bpy
import numpy as np

import card_arts as C
import studio
from card_arts import P, hexc

# ------------------------------------------------------------------------------------------------- the routes

# Neon Circuit's tubes: [colour, points]; each runs in from the card's edge and ends on a gold pad.
NEON_TUBES = [
    ("mag", [(-8, 8), (196, 8), (210, 22), (226, 22)]),
    ("cyan", [(36, 15), (174, 15), (186, 27), (186, 40)]),
    ("cyan", [(-8, 104), (204, 104), (218, 90), (232, 90)]),
    ("mag", [(48, 97), (176, 97), (188, 85), (188, 70)]),
    ("cyan", [(268, 36), (308, 36)]),
    ("mag", [(266, 76), (308, 76)]),
    ("mag", [(258, 6), (308, 6)]),
    ("cyan", [(262, 106), (308, 106)]),
]
NEON_BOLT = ((248.0, 56.0), 1.14)

# Gold Circuit's traces: (lit, points). Top and bottom bands run the card's width into the chip's pins; the right side
# fans out to the edge. Lit traces carry current (a warm glow in the render, pulses in the app).
CHIP = (198.0, 24.0, 270.0, 88.0)


def _gold_routes():
    routes = []
    x0, y0, x1, y1 = CHIP
    pins = [y0 + 6 + i * 8.6 for i in range(7)]
    tops = [5.0, 10.0, 15.0]
    bots = [97.0, 102.0, 107.0]
    for i, y in enumerate(tops):
        py = pins[i]
        jx = 160 + i * 6
        routes.append((i == 1, [(-8, y), (jx, y), (jx + (py - y), py), (x0 - 6, py)]))
    for i, y in enumerate(bots):
        py = pins[6 - i]
        jx = 160 + i * 6
        routes.append((i == 1, [(-8, y), (jx, y), (jx + (y - py), py), (x0 - 6, py)]))
    routes.append((False, [(178, pins[3]), (x0 - 6, pins[3])]))
    for i, py in enumerate(pins):
        out = [12.0, 30.0, 46.0, 56.0, 66.0, 82.0, 100.0][i]
        jog = abs(out - py)
        routes.append((i in (2, 5), [(x1 + 6, py), (x1 + 10, py), (x1 + 10 + jog, out), (308, out)]))
    return routes


GOLD_TRACES = _gold_routes()

# Aurora: the curtain's foot across the sky (x in card units, y the foot's height), three phases for the drift.
LIVE = {
    "card-art.neon-circuit": {
        "tubes": [{"colour": c, "points": C.rounded([(x, y, 0) for x, y in pts], 4)} for c, pts in NEON_TUBES],
        "bolt": {"centre": NEON_BOLT[0], "scale": NEON_BOLT[1], "outline": C.BOLT},
    },
    "card-art.gold-circuit": {
        "traces": [{"lit": lit, "points": C.rounded([(x, y, 0) for x, y in pts], 3)} for lit, pts in GOLD_TRACES],
        "chip": CHIP,
    },
}


def _pts2(points):
    return [(round(x, 2), round(y, 2)) for x, y, *_ in points]


def live_json():
    out = {}
    for item, d in LIVE.items():
        o = dict(d)
        if "tubes" in o:
            o["tubes"] = [{"colour": t["colour"], "points": _pts2(t["points"])} for t in o["tubes"]]
        if "traces" in o:
            o["traces"] = [{"lit": t["lit"], "points": _pts2(t["points"])} for t in o["traces"]]
        out[item] = o
    return out


# ------------------------------------------------------------------------------------------------- the board's detail


def _dist_polyline(px, py, pts):
    """Distance from (px, py) to a polyline."""
    best = 1e9
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        dx, dy = bx - ax, by - ay
        t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy or 1.0)))
        best = min(best, math.hypot(px - (ax + t * dx), py - (ay + t * dy)))
    return best


def metal_softbox(objs, strength=2.4):
    """A gradient softbox behind the camera that only the given metal sees (light linking): a flat polished face
    seen straight on mirrors what is behind the camera, so this is the light its gold shows (a bright band high, a
    dark middle, a warm low band). The board under it never sees it."""
    coll = bpy.data.collections.new("softbox.receivers")
    for ob in objs:
        coll.objects.link(ob)
    sb = C.emit_plane("metal.softbox", [(0.0, "#FFF6E4"), (0.22, "#F2D9A8"), (0.46, "#6E5634"), (0.7, "#1A140C"), (0.9, "#B8975E"), (1.0, "#4A3A22")],
                      x0=-40, y0=0, x1=340, y1=112, z=16.0, strength=strength, axis="z")
    sb.data.flip_normals()  # facing the board (mesh light emits from its front)
    sb.visible_camera = sb.visible_shadow = sb.visible_diffuse = sb.visible_transmission = False
    sb.light_linking.receiver_collection = coll
    return sb


def board_detail(avoid_lines, avoid_rects, trace_mat, via_mat, body_mat, end_mat, seed=5, traces=70, parts=16, clear=3.6):
    """A populated board in seeded detail: fine etched traces on a 3.2-unit pitch (straight runs with one 45° jog),
    each ending on a via, and small two-ended components, all clear of the showpiece's own lines and boxes."""
    rng = np.random.default_rng(seed)
    pitch = 3.2
    used = set()

    def free(x, y, c=clear):
        if any(x0 - c < x < x1 + c and y0 - c < y < y1 + c for x0, y0, x1, y1 in avoid_rects):
            return False
        return all(_dist_polyline(x, y, ln) > c for ln in avoid_lines)

    def cell(x, y):
        return (round(y / pitch * 2), round(x / 2.0))

    made = 0
    for _ in range(traces * 12):
        if made >= traces:
            break
        y = pitch * int(rng.integers(1, int(112 / pitch)))
        x = float(rng.uniform(-6, 300))
        want = float(rng.uniform(14, 70))
        jog_at = float(rng.uniform(0.3, 0.7)) * want if rng.random() < 0.55 else None
        jog = pitch * (1 if rng.random() < 0.5 else -1)
        pts, run, cy = [(x, y)], 0.0, y
        ok = True
        cells = []
        while run < want:
            nx = pts[-1][0] + 2.0
            ny = cy
            if jog_at is not None and run >= jog_at:
                ny, cy, jog_at = cy + jog, cy + jog, None
                nx = pts[-1][0] + abs(jog)
            if not (2 < ny < 110) or not free(nx, ny) or cell(nx, ny) in used:
                ok = run >= 10
                break
            pts.append((nx, ny))
            cells.append(cell(nx, ny))
            run = nx - x
        if not ok or len(pts) < 2 or pts[-1][0] - x < 10:
            continue
        for c in cells:
            used.add(c)
        # Collapse straight runs to their corners.
        clean = [pts[0]]
        for a, b, c in zip(pts, pts[1:], pts[2:]):
            if (b[1] - a[1]) * (c[0] - b[0]) != (c[1] - b[1]) * (b[0] - a[0]):
                clean.append(b)
        clean.append(pts[-1])
        C.tube([(px, py, 0.25) for px, py in clean], 0.42, trace_mat, "etch")
        for vx, vy in (clean[0], clean[-1]):
            if -2 < vx < 302:
                C.studio_pad(vx, vy, 1.15, via_mat)
        made += 1
    placed = 0
    for _ in range(parts * 30):
        if placed >= parts:
            break
        x, y = float(rng.uniform(8, 292)), float(rng.uniform(8, 104))
        w, h = (6.0, 2.6) if rng.random() < 0.6 else (4.2, 2.0)
        if rng.random() < 0.35:
            w, h = h, w
        corners = [(x - w / 2 - 1, y - h / 2 - 1), (x + w / 2 + 1, y + h / 2 + 1), (x - w / 2 - 1, y + h / 2 + 1), (x + w / 2 + 1, y - h / 2 - 1), (x, y)]
        if not all(free(cx, cy, 2.5) and cell(cx, cy) not in used for cx, cy in corners):
            continue
        for cx, cy in corners:
            used.add(cell(cx, cy))
        C.slab(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 0.0, 1.4, body_mat, bevel=0.3, name="part")
        if w > h:
            C.slab(x - w / 2 - 0.2, y - h / 2, x - w / 2 + 1.1, y + h / 2, 0.0, 1.5, end_mat, bevel=0.2, name="cap")
            C.slab(x + w / 2 - 1.1, y - h / 2, x + w / 2 + 0.2, y + h / 2, 0.0, 1.5, end_mat, bevel=0.2, name="cap")
        else:
            C.slab(x - w / 2, y - h / 2 - 0.2, x + w / 2, y - h / 2 + 1.1, 0.0, 1.5, end_mat, bevel=0.2, name="cap")
            C.slab(x - w / 2, y + h / 2 - 1.1, x + w / 2, y + h / 2 + 0.2, 0.0, 1.5, end_mat, bevel=0.2, name="cap")
        placed += 1


# ------------------------------------------------------------------------------------------------- Neon Circuit

NEON = {"cyan": ("#2EE8FF", "#1F5E6E"), "mag": ("#FF2EC4", "#6A1F58")}


def _receivers(*obs):
    """A collection of what a showpiece's spill lights may light (light linking): the board, never the light's own tube."""
    coll = bpy.data.collections.new("spill.receivers")
    for ob in obs:
        coll.objects.link(ob)
    return coll


def neon_circuit(layer=None):
    """Neon tubes run the card's width as a circuit's traces (cyan and magenta), into gold pads and a big polished gold
    Joulz bolt on the right. The board is glossy deep navy and takes the tubes' coloured light. layer None: every tube
    unlit (dim glass); "cyan" / "mag": that colour's tubes lit, with their light on the board."""
    studio.world(0.3)
    C.camera_flat()
    board = studio.enamel("#0D1132", 0.08, "board.navy")
    rx = _receivers(C.plate(board))
    g = studio.gold("polished")
    for colour, pts in NEON_TUBES:
        lit = layer == colour
        core, glass = NEON[colour]
        if lit:
            m = studio.emissive(core, 0.7, glass_colour=core, name=f"neon.{colour}.on", glow=1.3)
        else:
            m = studio.emissive(core, 0.12, glass_colour=glass, name=f"neon.{colour}.off")
        pp = C.rounded([(x, y, 2.4) for x, y in pts], 4)
        C.tube(pp, 1.9, m, "neon")
        for x, y in (pts[-1],) + ((pts[0],) if -2 < pts[0][0] < 300 else ()):
            C.studio_pad(x, y, 3.4, g)
        if lit:
            # The tube's light on the board: a soft strip just in front of each straight run.
            for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
                L = math.hypot(xb - xa, yb - ya)
                if L < 12:
                    continue
                cx, cy = (xa + xb) / 2, (ya + yb) / 2
                ob = studio.area(f"spill.{colour}", P(cx, cy, 9), P(cx, cy, 0), 1.1 * L, L * C.U, core, size_y=4 * C.U)
                ob.rotation_euler.rotate_axis("Z", -math.atan2(yb - ya, xb - xa))
                ob.visible_glossy = False
                ob.light_linking.receiver_collection = rx  # the board alone: the tube keeps its own colour
    (cx, cy), sc = NEON_BOLT
    metal = set(bpy.data.objects)
    C.bolt((cx, cy), sc, g, depth=5.0)
    metal = set(bpy.data.objects) - metal
    # The board populated: fine gold etching, vias and components between the tubes, lit by the tubes' spill.
    before = set(bpy.data.objects)
    board_detail([pts for _, pts in NEON_TUBES], [(214.0, 0.0, 284.0, 112.0)], studio.gold("polished", rough=0.3),
                 studio.gold("polished", rough=0.22), studio.lacquer(), studio.metal("silver", "polished"), seed=5)
    for ob in set(bpy.data.objects) - before:
        rx.objects.link(ob)
    metal_softbox(metal | {o for o in bpy.data.objects if o.name.startswith("Cylinder")})
    C.rig(key=0.7, rim=0.9, fill=0.3)


# ------------------------------------------------------------------------------------------------- Gold Circuit


def gold_circuit(layer=None):
    """Gold on black, across the whole card: polished gold traces run the card's width in two bands into a big chip
    whose lid is gold with the Joulz bolt raised on it, and fan out from its far side to the edge. layer None: unlit;
    "lit": the live traces carry current, a warm light in the gold that lights the lacquer round it."""
    studio.world(0.3)
    C.camera_flat()
    board = studio.enamel("#070604", 0.04, "board.black")
    rx = _receivers(C.plate(board))
    g = studio.gold("polished")
    metal = set(bpy.data.objects)
    live = studio.emissive("#FFA62E", 5.0, name="trace.live", glow=2.0, base="gold-rich") if layer == "lit" else g
    for lit, pts in GOLD_TRACES:
        pp = C.rounded([(x, y, 0.6) for x, y in pts], 3)
        C.tube(pp, 1.15, live if lit else g, "trace")
        x, y = pts[0] if pts[0][0] > -2 else pts[-1]
        if -2 < x < 300:
            C.studio_pad(x, y, 2.4, g)
        if lit and layer == "lit":
            for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
                L = math.hypot(xb - xa, yb - ya)
                if L < 12:
                    continue
                cx, cy = (xa + xb) / 2, (ya + yb) / 2
                ob = studio.area("spill.gold", P(cx, cy, 7), P(cx, cy, 0), 3.2 * L, L * C.U, "#FFB648", size_y=4 * C.U)
                ob.rotation_euler.rotate_axis("Z", -math.atan2(yb - ya, xb - xa))
                ob.visible_glossy = False
                ob.light_linking.receiver_collection = rx
    x0, y0, x1, y1 = CHIP
    metal_end = set(bpy.data.objects)
    C.slab(x0, y0, x1, y1, 0.0, 3.6, studio.lacquer(), bevel=0.8, name="chip")
    for i in range(7):
        yy = y0 + 6 + i * 8.6
        C.slab(x0 - 7, yy - 1.4, x0, yy + 1.4, 0.0, 1.2, g, bevel=0.3, name="pin")
        C.slab(x1, yy - 1.4, x1 + 7, yy + 1.4, 0.0, 1.2, g, bevel=0.3, name="pin")
    C.slab(x0 + 7, y0 + 6, x1 - 7, y1 - 6, 3.6, 4.4, studio.gold("polished", rough=0.26), bevel=0.6, name="lid")
    C.bolt(((x0 + x1) / 2, (y0 + y1) / 2), 0.56, g, depth=6.4)
    shine = (metal_end - metal) | {o for o in set(bpy.data.objects) - metal_end if o.name.startswith(("pin", "lid", "bolt"))}
    # The board populated between the bands: fine gold etching, vias and components, lit by the live traces.
    before = set(bpy.data.objects)
    board_detail([pts for _, pts in GOLD_TRACES], [(x0 - 8, y0 - 4, x1 + 8, y1 + 4)], studio.gold("polished", rough=0.34),
                 studio.gold("polished", rough=0.22), studio.lacquer(), studio.metal("silver", "polished"), seed=9, traces=60,
                 parts=18, clear=3.0)
    for ob in set(bpy.data.objects) - before:
        rx.objects.link(ob)
    metal_softbox(shine)
    C.rig(key=0.8, rim=0.9, fill=0.4)


# ------------------------------------------------------------------------------------------------- Aurora


def star_sky(w, layers=((420.0, 0.09, 1.6), (150.0, 0.07, 6.0)), nebula=(("#3A1E6E", 0.10), ("#0E5A6A", 0.07))):
    """Stars and a faint nebula in a sky_world: Voronoi points on the view direction (most dim, a few bright, each
    cell's own random brightness), and two slow noise veils of colour. Behind everything, and in the water."""
    nt = w.node_tree
    bg = nt.nodes["Background"]
    sky = bg.inputs["Color"].links[0].from_socket
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nrm = nt.nodes.new("ShaderNodeVectorMath")
    nrm.operation = "NORMALIZE"
    nt.links.new(tc.outputs["Generated"], nrm.inputs[0])
    # Above the horizon only (the lake shows them by reflection, not as its own).
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(nrm.outputs[0], sep.inputs[0])
    above = C.node(nt, "ShaderNodeMapRange", **{"From Min": -0.004, "From Max": 0.01})
    nt.links.new(sep.outputs["Z"], above.inputs["Value"])
    acc = sky
    for scale, radius, gain in layers:
        vo = C.node(nt, "ShaderNodeTexVoronoi", Scale=scale)
        vo.voronoi_dimensions = "3D"
        nt.links.new(nrm.outputs[0], vo.inputs["Vector"])
        core = C.node(nt, "ShaderNodeMapRange", **{"From Min": radius, "From Max": 0.0})
        nt.links.new(vo.outputs["Distance"], core.inputs["Value"])
        rnd = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(vo.outputs["Color"], rnd.inputs[0])
        pw = nt.nodes.new("ShaderNodeMath")
        pw.operation = "POWER"
        pw.inputs[1].default_value = 5.0
        nt.links.new(rnd.outputs[0], pw.inputs[0])
        v = core.outputs["Result"]
        for f in (pw.outputs[0], above.outputs["Result"]):
            mul = nt.nodes.new("ShaderNodeMath")
            mul.operation = "MULTIPLY"
            nt.links.new(v, mul.inputs[0])
            nt.links.new(f, mul.inputs[1])
            v = mul.outputs[0]
        g = nt.nodes.new("ShaderNodeMath")
        g.operation = "MULTIPLY"
        g.inputs[1].default_value = gain
        nt.links.new(v, g.inputs[0])
        tint = nt.nodes.new("ShaderNodeMix")
        tint.data_type = "RGBA"
        tint.blend_type = "ADD"
        tint.inputs["Factor"].default_value = 1.0
        nt.links.new(acc, tint.inputs["A"])
        st = nt.nodes.new("ShaderNodeMix")
        st.data_type = "RGBA"
        st.inputs["A"].default_value = (0, 0, 0, 1)
        st.inputs["B"].default_value = (0.9, 0.95, 1.0, 1)
        nt.links.new(g.outputs[0], st.inputs["Factor"])
        nt.links.new(st.outputs["Result"], tint.inputs["B"])
        acc = tint.outputs["Result"]
    for i, (colour, amount) in enumerate(nebula):
        nz = C.node(nt, "ShaderNodeTexNoise", Scale=9.0 + 5.0 * i, Detail=6.0, Roughness=0.62)
        nz.noise_dimensions = "4D"
        nz.inputs["W"].default_value = 3.0 + i
        nt.links.new(nrm.outputs[0], nz.inputs["Vector"])
        cut = C.node(nt, "ShaderNodeMapRange", **{"From Min": 0.48, "From Max": 0.78, "To Max": amount})
        nt.links.new(nz.outputs["Fac"], cut.inputs["Value"])
        m2 = nt.nodes.new("ShaderNodeMath")
        m2.operation = "MULTIPLY"
        nt.links.new(cut.outputs["Result"], m2.inputs[0])
        nt.links.new(above.outputs["Result"], m2.inputs[1])
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "ADD"
        nt.links.new(m2.outputs[0], mix.inputs["Factor"])
        nt.links.new(acc, mix.inputs["A"])
        mix.inputs["B"].default_value = hexc(colour)
        acc = mix.outputs["Result"]
    nt.links.new(acc, bg.inputs["Color"])


FAR = 20.0  # the curtain's distance factor, scaled about the camera (at y -30), so its picture is unchanged


def pines(xs, heights, y, mat, seed=11):
    """Conifer silhouettes standing on a ridge: each a stack of three jagged tiers, seeded sizes and spacing."""
    rng = np.random.default_rng(seed)
    verts, faces = [], []
    x = xs[0]
    while x < xs[-1]:
        base = float(np.interp(x, xs, heights))
        h = float(rng.uniform(0.9, 3.2))
        wdt = h * float(rng.uniform(0.34, 0.46))
        pts = [(x - 0.12, base - 0.3), (x - 0.12, base + h * 0.08)]
        for t, k in ((0.08, 1.0), (0.42, 0.72), (0.70, 0.46)):
            pts += [(x - wdt * k / 2, base + h * t), (x - wdt * k * 0.2, base + h * (t + 0.12))]
        top = [(x, base + h)]
        right = [(2 * x - px, py) for px, py in reversed(pts)]
        poly = pts + top + right
        i0 = len(verts)
        verts += [(px, y, pz) for px, pz in poly]
        faces.append(tuple(range(i0, i0 + len(poly))))
        x += float(rng.uniform(0.35, 1.4)) * (4.0 if rng.random() < 0.1 else 1.0)
    return C.mesh("pines", [C.Vector(v) for v in verts], faces, mat)


def aurora(layer=None):
    """One green-to-teal curtain sweeping the whole sky over a dark ridge and a still lake that holds its light.
    layer None: the night alone (sky, ridge, lake); "a" / "b" / "c": the curtain in three phases of its drift (the app
    cross-fades them), with its reflection in the lake and its light on the ridge's rim."""
    # AgX's Punchy look for this scene (base and every phase alike): it keeps the curtain's green green.
    bpy.context.scene.view_settings.look = "AgX - Punchy"
    star_sky(C.sky_world([(-3.0, "#0A2440"), (-1.0, "#123A5A"), (0.5, "#0B2442"), (2.0, "#061430"), (4.0, "#02060F")]))
    C.scene_cam(lens=150.0, height=0.0, tilt=0.7)
    C.ground(C.water("#02040A", 0.03), z_world=-0.95, depth=4000)
    rock = studio.enamel("#020306", 0.6, "ridge")
    # The far shore on the horizon, 300 units off (about 0.08 units a pixel on the card): low hills just above the
    # water with pines along them, a gap of open water in the middle. The curtain stands far behind it.
    xs = np.linspace(-40.0, 40.0, 900)
    hill = 0.5 + 1.6 * np.exp(-((xs + 22.0) / 9.0) ** 2) + 1.1 * np.exp(-((xs - 25.0) / 8.0) ** 2) + 0.25 * np.sin(xs * 0.9)
    prof = -0.95 + hill * (1.0 - np.exp(-((xs - 3.0) / 6.0) ** 2) * 0.9)
    verts = [(x, 300.0, -1.2) for x in xs] + [(x, 300.0, z) for x, z in zip(xs, prof)]
    n = len(xs)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    C.mesh("ridge", [C.Vector(v) for v in verts], faces, rock)
    shore = np.abs(xs - 3.0) > 7.0
    pines(xs[shore], prof[shore], 299.5, rock)
    if layer is None:
        return
    phase = {"a": 0.0, "b": 1.0, "c": 2.0}[layer]
    m = bpy.data.materials.new("curtain")
    m.use_nodes = True
    nt = m.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["UV"], sep.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    # Saturated green at the foot (kept below AgX's whitening), teal above, a faint violet fringe at the top.
    el[0].position, el[0].color = 0.0, (0.0, 1.0, 0.16, 1.0)
    el[1].position, el[1].color = 1.0, (0.0, 0.0, 0.0, 1.0)
    e = el.new(0.3)
    e.color = (0.0, 0.9, 0.5, 1.0)
    e = el.new(0.58)
    e.color = (0.0, 0.34, 0.44, 1.0)
    e = el.new(0.8)
    e.color = (0.22, 0.04, 0.34, 1.0)
    nt.links.new(sep.outputs["Y"], ramp.inputs[0])
    # Vertical rays (the curtain's own structure), shifted by the phase.
    mp = C.node(nt, "ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (40.0, 0.5, 1.0)
    mp.inputs["Location"].default_value = (phase * 0.37, 0.0, 0.0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nz = C.node(nt, "ShaderNodeTexNoise", Scale=6.0, Detail=2.0)
    nt.links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    ray = nt.nodes.new("ShaderNodeMath")
    ray.operation = "MULTIPLY_ADD"
    ray.inputs[1].default_value = 2.0
    ray.inputs[2].default_value = -0.35
    nt.links.new(nz.outputs["Fac"], ray.inputs[0])
    # The ends fade (cubed: AgX lifts faint light), the foot fades in over its lowest tenth, and the curtain brightens
    # from the name's side (where the card's shade holds it down anyway) to its right.
    pp = nt.nodes.new("ShaderNodeMath")
    pp.operation = "PINGPONG"
    pp.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], pp.inputs[0])
    fu = nt.nodes.new("ShaderNodeMapRange")
    fu.interpolation_type = "SMOOTHSTEP"
    fu.inputs["From Min"].default_value = 0.0
    fu.inputs["From Max"].default_value = 0.12
    nt.links.new(pp.outputs[0], fu.inputs["Value"])
    fv = nt.nodes.new("ShaderNodeMapRange")
    fv.interpolation_type = "SMOOTHSTEP"
    fv.inputs["From Min"].default_value = 0.0
    fv.inputs["From Max"].default_value = 0.08
    nt.links.new(sep.outputs["Y"], fv.inputs["Value"])
    rise = nt.nodes.new("ShaderNodeMapRange")
    rise.inputs["From Min"].default_value = 0.0
    rise.inputs["From Max"].default_value = 1.0
    rise.inputs["To Min"].default_value = 0.45
    rise.inputs["To Max"].default_value = 1.0
    nt.links.new(sep.outputs["X"], rise.inputs["Value"])
    up = nt.nodes.new("ShaderNodeMath")
    up.operation = "SUBTRACT"
    up.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs["Y"], up.inputs[1])
    upp = nt.nodes.new("ShaderNodeMath")
    upp.operation = "POWER"
    upp.inputs[1].default_value = 1.7
    nt.links.new(up.outputs[0], upp.inputs[0])
    acc = ray.outputs[0]
    for f in (fu.outputs["Result"], fv.outputs["Result"], rise.outputs["Result"], upp.outputs[0]):
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        nt.links.new(acc, mul.inputs[0])
        nt.links.new(f, mul.inputs[1])
        acc = mul.outputs[0]
    s = nt.nodes.new("ShaderNodeMath")
    s.operation = "MULTIPLY"
    s.inputs[1].default_value = 1.75
    nt.links.new(acc, s.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs[0], em.inputs[0])
    nt.links.new(s.outputs[0], em.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    add = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(em.outputs[0], add.inputs[0])
    nt.links.new(tr.outputs[0], add.inputs[1])
    nt.links.new(add.outputs[0], out.inputs[0])
    nu, nv = 200, 14
    verts, faces, uvs = [], [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            u, v = i / nu, j / nv
            x = -2.4 + 4.8 * u
            y = 22.0 + 2.0 * math.sin(u * 6.0 + phase * 0.6) + 0.9 * math.sin(u * 15.0 + 1.0 + phase)
            # The foot rises gently from left to right, always behind the shore, folding as it goes.
            foot = -0.55 + 0.75 * u + 0.25 * math.sin(u * 7.0 + phase * 0.8) + 0.1 * math.sin(u * 17.0 + phase)
            z = foot + (2.6 - 0.4 * u) * v
            verts.append((x * 3.0 * FAR, -30.0 + (y + 30.0) * FAR, z * FAR))  # far behind the shore, the same picture
            uvs.append((u, v))
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            faces.append((a, a + 1, a + nu + 2, a + nu + 1))
    me = bpy.data.meshes.new("curtain")
    me.from_pydata(verts, [], faces)
    uvl = me.uv_layers.new()
    for poly in me.polygons:
        for li in poly.loop_indices:
            uvl.data[li].uv = uvs[me.loops[li].vertex_index]
    me.shade_smooth()
    me.materials.append(m)
    C.link(bpy.data.objects.new("curtain", me))
    # Its green light on the ridge's rim and the lake.
    studio.area("aurora.light", (6.0, 250.0, 30.0), (0.0, 300.0, 0.0), 2.2e6, 200.0, "#38FF9A", size_y=30.0).visible_glossy = False


# The showpieces with polished metal: a shine sweeps across it in the app, masked to the metal (shine_mask).
SHINE = {"card-art.neon-circuit", "card-art.gold-circuit"}


def shine_mask(base):
    """Where the metal is, from the base render: warm, bright pixels (the gold), soft-edged, as greyscale. The app
    masks its shine sweep by it, so the light runs over the gold and nothing else."""
    from PIL import Image, ImageFilter

    a = np.asarray(base).astype(np.float32) / 255
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    warm = np.clip(((r - b) - 0.10) / 0.15, 0, 1) * (r >= g - 0.02)
    m = warm * np.clip((lum - 0.18) / 0.25, 0, 1)
    im = Image.fromarray((m * 255).astype(np.uint8), "L")
    return im.filter(ImageFilter.GaussianBlur(1.2)).convert("RGB")


SHOWPIECES = {
    "card-art.neon-circuit": (neon_circuit, ["cyan", "mag"]),
    "card-art.gold-circuit": (gold_circuit, ["lit"]),
    "card-art.aurora": (aurora, ["a", "b", "c"]),
}
