"""Codebreaker (Logic puzzle), round 3: glass pegs on a brushed-brass board in a walnut case, rendered with Cycles.

The page (src/pages/codebreaker.js) is the one source of the layout. For every state and phone size it writes
window.__spec3d in screen px on the brass: the board's size, the slots, pegs ([x, y, d, colour, scale, smoky]), marks
([x, y, r, kind, scale]: "hit" a gold bead, "near" a gold ring, "none" an engraved dash), the empty mark pits, the row
numbers, the highlighted row, the lid (and how far open) and the padlock. `--scenes` saves those specs to
assets/3d/codebreaker/scenes.json (the same dump as blueprint.py), and every render reads that file.

Camera: ORTHOGRAPHIC, tilted TILT degrees from straight down (the page's TILT), 1 Blender unit = 100 px. A point on the
brass at page (x, y) is Blender (x/100, -y/(100 cos TILT)) about the board's centre, so it lands on the same px, and a
thing h px tall shows its top h sin(TILT) px higher; the key's words drawn over the render line up.

Every peg carries its round-2 shape (circle, square, triangle, diamond, star, plus, hexagon, cross) etched into the glass
as a frosted mark, so colour is never the only cue. The tray keys are sprites of the same pegs (peg-<i>.webp).

    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/codebreaker.py --scenes
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/codebreaker.py --pegs           # the tray sprites
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/codebreaker.py [--states a,b] [--sizes 375x667] [--draft]
    ~/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/codebreaker.py --clip [--draft]
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402  (bmesh loads with bpy)
import numpy as np  # noqa: E402

from blueprint import dump_scenes  # noqa: E402
from common import GALLERY, args, light, mat, render_clip_frame, render_still, reset, set_world_color, aim  # noqa: E402

GAME = "codebreaker"
SCENES = os.path.join(GALLERY, "assets", "3d", GAME, "scenes.json")
U = 100.0  # px per Blender unit
# the eight glass colours (the page's round-2 colours)
HEX = ["#e8425a", "#3a7bea", "#f5cf3a", "#33c27a", "#9b5de5", "#f38a2b", "#2ad4e8", "#ff6bd6"]


def lin(hx):
    def c(v):
        v = int(v, 16) / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (c(hx[1:3]), c(hx[3:5]), c(hx[5:7]))


# ───────── the etched shapes: 0/1 masks over the peg's top, in the peg's own units (radius 1) ─────────
GLYPH_PX = 160


def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    t = np.clip(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1)
    return np.hypot(px - (ax + t * vx), py - (ay + t * vy))


def poly_outline(px, py, pts, w):
    d = np.full(px.shape, 9.0)
    for i in range(len(pts)):
        a, b = pts[i], pts[(i + 1) % len(pts)]
        d = np.minimum(d, seg_dist(px, py, a[0], a[1], b[0], b[1]))
    return d < w / 2


def poly_fill(px, py, pts):
    inside = np.zeros(px.shape, bool)
    j = len(pts) - 1
    for i in range(len(pts)):
        xi, yi = pts[i]; xj, yj = pts[j]
        cond = ((yi > py) != (yj > py)) & (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi)
        inside ^= cond
        j = i
    return inside


def glyph_mask(i):
    """The round-2 SVG shapes, scaled from a peg of radius r to radius 1 (y up)."""
    g = np.linspace(-1, 1, GLYPH_PX)
    px, py = np.meshgrid(g, -g)
    w = 0.2
    if i == 0:
        m = np.abs(np.hypot(px, py) - 0.36) < w / 2
    elif i == 1:
        m = poly_outline(px, py, [(-0.33, -0.33), (0.33, -0.33), (0.33, 0.33), (-0.33, 0.33)], w)
    elif i == 2:
        m = poly_outline(px, py, [(0, 0.42), (0.4, -0.3), (-0.4, -0.3)], w)
    elif i == 3:
        m = poly_outline(px, py, [(0, 0.44), (0.37, 0), (0, -0.44), (-0.37, 0)], w)
    elif i == 4:
        pts = []
        for k in range(10):
            a = math.pi / 2 + k * math.pi / 5
            r = 0.46 if k % 2 == 0 else 0.2
            pts.append((r * math.cos(a), r * math.sin(a)))
        m = poly_fill(px, py, pts)
    elif i == 5:
        m = (np.minimum(seg_dist(px, py, -0.38, 0, 0.38, 0), seg_dist(px, py, 0, -0.38, 0, 0.38)) < 0.12)
    elif i == 6:
        pts = [(0.42 * math.cos(k * math.pi / 3 + math.pi / 6), 0.42 * math.sin(k * math.pi / 3 + math.pi / 6)) for k in range(6)]
        m = poly_outline(px, py, pts, w)
    else:
        m = (np.minimum(seg_dist(px, py, -0.31, -0.31, 0.31, 0.31), seg_dist(px, py, 0.31, -0.31, -0.31, 0.31)) < 0.12)
    return m.astype(np.float32)


def glyph_image(i):
    name = f"glyph{i}"
    if name in bpy.data.images:
        return bpy.data.images[name]
    m = glyph_mask(i)
    # a soft edge (one pixel of blur) so the etching does not alias
    m = (m + np.roll(m, 1, 0) + np.roll(m, -1, 0) + np.roll(m, 1, 1) + np.roll(m, -1, 1)) / 5
    img = bpy.data.images.new(name, GLYPH_PX, GLYPH_PX, alpha=False, float_buffer=True)
    rgba = np.stack([m, m, m, np.ones_like(m)], -1)[::-1].reshape(-1)  # Blender rows run bottom up
    img.colorspace_settings.name = "Non-Color"
    img.pixels[:] = rgba.astype(np.float32).tolist()
    img.update()
    img.pack()
    return img


# ───────── materials ─────────
def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes["Principled BSDF"]


def brass_mat(name="brass", color=(0.62, 0.41, 0.13), rough=(0.14, 0.3), stretch=90.0):
    """Brushed brass: fine streaks along X from a stretched noise, in both colour and roughness."""
    m, nodes, links, b = node_mat(name)
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (2.0, stretch, 2.0)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 6.0
    nz.inputs["Detail"].default_value = 8.0
    links.new(mp.outputs[0], nz.inputs["Vector"])
    rr = nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value, rr.inputs["To Max"].default_value = rough
    links.new(nz.outputs["Fac"], rr.inputs["Value"])
    links.new(rr.outputs["Result"], b.inputs["Roughness"])
    mix = nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    links.new(nz.outputs["Fac"], mix.inputs["Factor"])
    mix.inputs["A"].default_value = (*[c * 0.75 for c in color], 1)
    mix.inputs["B"].default_value = (*color, 1)
    links.new(mix.outputs["Result"], b.inputs["Base Color"])
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Anisotropic"].default_value = 0.0
    return m


def walnut_mat():
    m, nodes, links, b = node_mat("walnut")
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 6.0, 1.0)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])
    wave = nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 3.0
    wave.inputs["Distortion"].default_value = 7.0
    wave.inputs["Detail"].default_value = 4.0
    links.new(mp.outputs[0], wave.inputs["Vector"])
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.035, 0.016, 0.008, 1)
    ramp.color_ramp.elements[1].color = (0.13, 0.065, 0.03, 1)
    links.new(wave.outputs["Fac"], ramp.inputs[0])
    links.new(ramp.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Coat Roughness"].default_value = 0.1
    return m


def glass_mat(ci, smoky=False):
    """Coloured glass with the peg's shape etched (frosted, faintly lit) into its top."""
    name = f"glass{ci}{'s' if smoky else ''}"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nodes, links, b = node_mat(name)
    col = lin(HEX[ci])
    if smoky:
        col = tuple(0.18 + 0.25 * c for c in col)
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.06 if not smoky else 0.32
    b.inputs["IOR"].default_value = 1.52
    b.inputs["Emission Color"].default_value = (*col, 1)
    b.inputs["Emission Strength"].default_value = 0.08 if not smoky else 0.0
    out = nodes["Material Output"]
    # the etching: frosted white where the mask is, on the upward faces only
    et = nodes.new("ShaderNodeBsdfPrincipled")
    et.inputs["Base Color"].default_value = (0.95, 0.95, 0.95, 1)
    et.inputs["Roughness"].default_value = 0.55
    et.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    et.inputs["Emission Strength"].default_value = 0.35 if not smoky else 0.12
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.5, 0.5, 0)
    mp.inputs["Scale"].default_value = (0.5, 0.5, 1)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = glyph_image(ci)
    tex.extension = "CLIP"
    tex.interpolation = "Cubic"
    links.new(mp.outputs[0], tex.inputs["Vector"])
    sep = nodes.new("ShaderNodeSeparateXYZ")
    vt = nodes.new("ShaderNodeVectorTransform")
    vt.vector_type = "NORMAL"; vt.convert_from = "WORLD"; vt.convert_to = "OBJECT"
    geo = nodes.new("ShaderNodeNewGeometry")
    links.new(geo.outputs["Normal"], vt.inputs[0])
    links.new(vt.outputs[0], sep.inputs[0])
    up = nodes.new("ShaderNodeMapRange")
    up.inputs["From Min"].default_value = 0.55; up.inputs["From Max"].default_value = 0.8
    links.new(sep.outputs["Z"], up.inputs["Value"])
    fac = nodes.new("ShaderNodeMath"); fac.operation = "MULTIPLY"
    links.new(tex.outputs["Color"], fac.inputs[0]); links.new(up.outputs["Result"], fac.inputs[1])
    mix = nodes.new("ShaderNodeMixShader")
    links.new(fac.outputs[0], mix.inputs[0])
    links.new(b.outputs[0], mix.inputs[1]); links.new(et.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def mats():
    M = {
        "brass": brass_mat(),
        "keybrass": brass_mat("keybrass", color=(0.86, 0.66, 0.34), rough=(0.2, 0.34), stretch=60.0),
        "lid": brass_mat("lidbrass", color=(0.30, 0.19, 0.07), rough=(0.16, 0.3), stretch=70.0),
        "walnut": walnut_mat(),
        "gold": mat("gold", color=(1.0, 0.74, 0.32), rough=0.16, metal=1.0, emit=(1.0, 0.7, 0.3), emit_strength=0.5),
        "bezel": mat("bezel", color=(0.95, 0.74, 0.40), rough=0.18, metal=1.0),
        "ebony": mat("ebony", color=(0.012, 0.010, 0.010), rough=0.22, coat=0.8),
        "hole": mat("hole", color=(0.012, 0.010, 0.008), rough=0.6),
        "seat": mat("seat", color=(0.96, 0.93, 0.86), rough=0.25, metal=0.0, coat=0.5),
        "engrave": mat("engrave", color=(0.03, 0.022, 0.012), rough=0.55),
        "dash": mat("dash", color=(0.55, 0.42, 0.22), rough=0.4, metal=1.0),
        "pit": mat("pit", color=(0.16, 0.12, 0.07), rough=0.4, metal=0.6),
        "numlit": mat("numlit", color=(1.0, 0.92, 0.7), rough=0.4, emit=(1.0, 0.86, 0.55), emit_strength=2.2),
        "teal": mat("teal", color=(0.1, 0.8, 0.7), emit=(0.12, 0.95, 0.80), emit_strength=6.0),
        "wingold": mat("wingold", color=(1.0, 0.8, 0.4), emit=(1.0, 0.66, 0.25), emit_strength=3.5),
        "lockgold": mat("lockgold", color=(1.0, 0.76, 0.36), rough=0.2, metal=1.0, coat=0.3),
        "lockred": mat("lockred", color=(0.8, 0.08, 0.12), rough=0.3, metal=0.4, emit=(1.0, 0.1, 0.15), emit_strength=1.6),
        "steel": mat("steel", color=(0.82, 0.82, 0.86), rough=0.16, metal=1.0),
    }
    return M


# ───────── geometry helpers ─────────
def box(name, x0, y0, x1, y1, z0, z1, m, bevel=0.0):
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= (x1 - x0); v.co.y *= (y1 - y0); v.co.z *= (z1 - z0)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, (z1 - z0) * 0.45), segments=3, profile=0.5, affect="EDGES")
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    o.location = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    me.materials.append(m)
    bpy.context.scene.collection.objects.link(o)
    return o


def smooth(o):
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def sphere(name, loc, r, m, sz=1.0, seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1.0, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = (r, r, r * sz)
    smooth(o)
    o.data.materials.append(m)
    return o


def cyl(name, loc, r, depth, m, verts=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    return o


def torus(name, loc, R, r, m):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=40, minor_segments=14, location=loc)
    o = bpy.context.object
    o.name = name
    smooth(o)
    o.data.materials.append(m)
    return o


def text(name, body, loc, size, m):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.extrude = 0.002
    o = bpy.data.objects.new(name, cu)
    o.location = loc
    cu.materials.append(m)
    bpy.context.scene.collection.objects.link(o)
    return o


# ───────── the scene ─────────
def build(spec, sprite=None):
    sc = reset()
    sc.cycles.max_bounces = 10
    sc.cycles.transmission_bounces = 10
    sc.cycles.glossy_bounces = 6
    sc.cycles.blur_glossy = 0.6
    sc.cycles.caustics_refractive = True
    sc.cycles.caustics_reflective = False
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = -0.6
    M = mats()
    bw, bh, tilt = spec["bw"], spec["bh"], math.radians(spec["tilt"])
    ct, st = math.cos(tilt), math.sin(tilt)
    PX = lambda x: (x - bw / 2) / U  # noqa: E731
    PY = lambda y: -(y - bh / 2) / (U * ct)  # noqa: E731
    lt = spec["light"]
    set_world_color((0.05, 0.04, 0.032) if lt != "loss" else (0.04, 0.015, 0.017), 1.0)

    # the camera: orthographic, tilted from straight down, 1 unit = 100 px
    bpy.ops.object.camera_add(location=(0, -40 * st, 40 * ct), rotation=(tilt, 0, 0))
    cam = bpy.context.object
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.sensor_fit = "HORIZONTAL"
    cam.data.ortho_scale = bw / U
    cam.data.clip_start = 1
    cam.data.clip_end = 100

    # the walnut case: a floor and a raised rim
    F = spec["F"]
    x0, x1, y0, y1 = PX(0), PX(bw), PY(bh), PY(0)
    f = F / U
    box("case", x0, y0, x1, y1, -0.12, -0.02, M["walnut"])
    for nm, a in (("rimL", (x0, y0, x0 + f, y1)), ("rimR", (x1 - f, y0, x1, y1)), ("rimB", (x0, y0, x1, y0 + f / ct)), ("rimT", (x0, y1 - f / ct, x1, y1))):
        box(nm, *a, -0.12, 0.045, M["walnut"], bevel=0.012)
    # the brushed brass plate (its top is the page's z = 0)
    p = spec["plate"]
    plate = box("plate", PX(p[0]), PY(p[3]), PX(p[2]), PY(p[1]), -0.05, 0.0, M["brass"], bevel=0.006)
    plate.cycles.is_caustics_receiver = True

    # the ledger lines between rows, engraved; and the key strip
    rows = spec["rows"]
    if rows:
        rh = rows[1][1] - rows[0][1] if len(rows) > 1 else 40
        for i in range(len(rows) + 1):
            y = rows[0][1] - rh / 2 + i * rh if i < len(rows) else rows[-1][1] + rh / 2
            box(f"line{i}", PX(p[0] + 8), PY(y) - 0.004, PX(p[2] - 8), PY(y) + 0.004, -0.001, 0.0012, M["engrave"])
    for i, (x, y, txt, bright) in enumerate(rows):
        text(f"num{i}", txt, (PX(x), PY(y), 0.0015), max(0.15, min(0.2, rh * 0.5 / U)), M["numlit" if bright else "engrave"])
    ks = spec["keyStrip"]
    box("keystrip", PX(ks[0]), PY(ks[3]), PX(ks[2]), PY(ks[1]), -0.01, 0.012, M["ebony"], bevel=0.006)

    # the highlighted row: a lit inlay round the row (teal for the row being filled, gold for the winning row)
    hi = spec.get("hi")
    if hi:
        m = M["teal"] if hi["kind"] == "cur" else M["wingold"]
        a, b = PX(p[0] + 4), PX(p[2] - 4)
        ya, yb = PY(hi["y1"]), PY(hi["y0"])
        t = 0.018
        for nm, rr in (("hiT", (a, yb - t, b, yb)), ("hiB", (a, ya, b, ya + t)), ("hiL", (a, ya, a + t, yb)), ("hiR", (b - t, ya, b, yb))):
            box(nm, *rr, 0.0, 0.004, m)

    # the slots: a polished bezel round a dark well (a pale seat under a peg so light comes back through the glass)
    filled = {(round(pg[0], 1), round(pg[1], 1)) for pg in spec["pegs"]}
    for i, (x, y, d) in enumerate(spec["slots"]):
        r = d / 2 / U
        full = (round(x, 1), round(y, 1)) in filled
        if full:
            torus(f"bz{i}", (PX(x), PY(y), 0.0), r * 1.04, r * 0.09, M["bezel"])
            cyl(f"well{i}", (PX(x), PY(y), -0.0005), r * 0.98, 0.002, M["seat"])
        else:
            # an empty slot: a small drilled hole with a polished lip
            torus(f"bz{i}", (PX(x), PY(y), 0.0), r * 0.36, r * 0.07, M["bezel"])
            cyl(f"well{i}", (PX(x), PY(y), 0.0003), r * 0.33, 0.001, M["hole"], verts=24)

    # the pegs: domed coloured glass
    for i, (x, y, d, ci, k, smoky) in enumerate(spec["pegs"]):
        if k <= 0:
            continue
        r = d / 2 / U * k
        o = sphere(f"peg{i}", (PX(x), PY(y), 0.0), r, glass_mat(ci, bool(smoky)), sz=0.68)
        o.cycles.is_caustics_caster = True

    # the marks sit on ebony inlays so the gold reads against the brass
    for i, (a0, b0, a1, b1) in enumerate(spec["inlays"]):
        box(f"inlay{i}", PX(a0), PY(b1), PX(a1), PY(b0), -0.002, 0.003, M["ebony"], bevel=0.0025)
    for i, (x, y, r, kind, k) in enumerate(spec["key"]):
        cyl(f"kpad{i}", (PX(x), PY(y), 0.012), r * 1.55 / U, 0.004, M["ebony"], verts=32)
    for i, (x, y, r) in enumerate(spec.get("pads", [])):
        cyl(f"pad{i}", (PX(x), PY(y), 0.002), r / U, 0.004, M["ebony"], verts=32)
    # the marks, all one gold, told apart by shape
    for i, (x, y, r, kind, k) in enumerate(spec["marks"] + spec["key"]):
        rr = r / U * k
        loc = (PX(x), PY(y), 0.0)
        zk = 0.016 if i >= len(spec["marks"]) else 0.003  # on the key's pads, or on the row's inlay
        if kind == "hit":
            sphere(f"bead{i}", (loc[0], loc[1], rr * 0.25 + zk), rr * 0.92, M["gold"], sz=0.75, seg=24)
        elif kind == "near":
            torus(f"ring{i}", (loc[0], loc[1], rr * 0.18 + zk), rr * 0.68, rr * 0.27, M["gold"])
        else:
            box(f"dash{i}", loc[0] - rr * 0.55, loc[1] - rr * 0.15, loc[0] + rr * 0.55, loc[1] + rr * 0.15, zk + 0.001, zk + 0.004, M["dash"])
    for i, (x, y, r) in enumerate(spec["pits"]):
        cyl(f"pit{i}", (PX(x), PY(y), 0.0035), r / U, 0.0016, M["pit"], verts=16)

    # the lid over the code: hinged at its top edge; open swings it up and back
    lid = spec["lid"]
    hinge_y = PY(lid["y0"])
    bpy.ops.object.empty_add(location=(PX((lid["x0"] + lid["x1"]) / 2), hinge_y, 0.012))
    hinge = bpy.context.object
    lo = box("lid", PX(lid["x0"]), PY(lid["y1"]), PX(lid["x1"]), hinge_y, 0.004, 0.03, M["lid"], bevel=0.008)
    lo.parent = hinge
    lo.location = (lo.location.x - hinge.location.x, lo.location.y - hinge.location.y, lo.location.z - hinge.location.z)
    for i, (x, y, d) in enumerate(spec["slots"][: len([s for s in spec["slots"] if abs(s[1] - spec["slots"][0][1]) < 0.5])]):
        q = text(f"q{i}", "?", (PX(x) - hinge.location.x, PY(y) - hinge.location.y, 0.031 - 0.012), d * 0.62 / U, M["bezel"])
        q.parent = hinge
    for sx in (lid["x0"] + 16, lid["x1"] - 16):
        k = cyl("knuckle", (PX(sx), hinge_y, 0.014), 0.012, 0.16, M["bezel"], verts=16)
        k.rotation_euler = (0, math.radians(90), 0)
    hinge.rotation_euler = (-math.radians(92) * lid["open"], 0, 0)

    # the padlock, lying on the brass at the code row's left; open lifts the shackle out and swings it aside
    lk = spec["lock"]
    s = lk["sz"] / U
    cx, cy = PX(lk["x"]), PY(lk["y"])
    body = box("lockbody", cx - s * 0.45, cy - s * 0.52, cx + s * 0.45, cy + s * 0.12, 0.0, s * 0.3, M["lockred"] if lk["red"] else M["lockgold"], bevel=s * 0.1)
    cyl("keyhole", (cx, cy - s * 0.22, s * 0.3), s * 0.08, 0.002, M["hole"], verts=16)
    bpy.ops.object.empty_add(location=(cx - s * 0.27, cy + s * 0.08, s * 0.15))
    piv = bpy.context.object
    sh = torus("shackle", (s * 0.27, s * 0.2, 0.0), s * 0.27, s * 0.075, M["steel"])
    bm = bmesh.new(); bm.from_mesh(sh.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -1e-4], context="VERTS")
    bm.to_mesh(sh.data); bm.free()
    sh.parent = piv
    for lx in (0.0, s * 0.54):
        leg = cyl("leg", (lx, s * 0.1, 0.0), s * 0.075, s * 0.2, M["steel"], verts=16)
        leg.rotation_euler = (math.radians(90), 0, 0)
        leg.parent = piv
    op = lk["open"]
    piv.location.y += s * 0.24 * op
    piv.rotation_euler = (0, 0, math.radians(38) * op)

    # light: a warm soft key from the upper left, a cool fill, a small hard glint for the glass, a rim
    key = 1.0 if lt != "loss" else 0.5
    k = light("AREA", (-1.8, 3.4, 6.5), 520 * key, (1.0, 0.92, 0.8), size=2.6)
    aim(k, (0, 0, 0)); k.data.cycles.is_caustics_light = True
    fl = light("AREA", (3.0, -2.0, 3.0), 60 * key, (0.75, 0.85, 1.0), size=3.0)
    aim(fl, (0, 0, 0))
    gl = light("POINT", (-1.0, -1.5, 3.5), 70 * key, (1.0, 0.97, 0.9), size=0.05)
    gl.data.cycles.is_caustics_light = True
    if lt == "win":
        w = light("AREA", (0, hi and PY((hi["y0"] + hi["y1"]) / 2) or 0, 1.2), 40, (1.0, 0.75, 0.38), size=2.5)
        aim(w, (0, w.location.y, 0))
        u = light("POINT", (PX(lk["x"]), PY(lk["y"]), 0.6), 6, (1.0, 0.8, 0.45), size=0.1)
    if lt == "loss":
        r = light("AREA", (0, 4.0, 2.0), 320, (1.0, 0.12, 0.16), size=4.0)
        aim(r, (0, 0, 0))
        u = light("POINT", (PX(lk["x"]), PY(lk["y"]), 0.5), 8, (1.0, 0.15, 0.2), size=0.1)
    return sc


def render_pegs(draft):
    """The tray keys: one peg per colour on a transparent background, from the same tilted camera."""
    for ci in range(len(HEX)):
        sc = reset()
        sc.cycles.transmission_bounces = 10
        sc.view_settings.look = "AgX - Medium High Contrast"
        sc.view_settings.exposure = -0.4
        sc.render.film_transparent = True
        set_world_color((0.05, 0.045, 0.04), 1.0)
        tilt = math.radians(15)
        bpy.ops.object.camera_add(location=(0, -10 * math.sin(tilt), 10 * math.cos(tilt)), rotation=(tilt, 0, 0))
        cam = bpy.context.object
        sc.camera = cam
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = 0.5
        # a pale seat under the peg so its colour glows, as on the board
        cyl("seat", (0, 0, -0.001), 0.2, 0.002, mat("seat", color=(0.96, 0.93, 0.86), rough=0.25, coat=0.5))
        torus("bz", (0, 0, 0), 0.208, 0.018, mat("bezel", color=(0.95, 0.74, 0.40), rough=0.18, metal=1.0))
        sphere("peg", (0, 0, 0), 0.2, glass_mat(ci), sz=0.68)
        k = light("AREA", (-2.2, 3.0, 5.0), 260, (1.0, 0.93, 0.82), size=3.0)
        aim(k, (0, 0, 0))
        light("POINT", (-1.0, -1.5, 3.5), 70, (1.0, 0.97, 0.9), size=0.05)
        fl = light("AREA", (3.0, -2.0, 3.0), 60, (0.75, 0.85, 1.0), size=3.0)
        aim(fl, (0, 0, 0))
        sc.render.resolution_x = sc.render.resolution_y = 96
        sc.cycles.samples = 16 if draft else 64
        sc.render.image_settings.file_format = "WEBP"
        sc.render.image_settings.color_mode = "RGBA"
        sc.render.image_settings.quality = 90
        sc.render.filepath = os.path.join(GALLERY, "assets", "3d", GAME, f"peg-{ci}.webp")
        bpy.ops.render.render(write_still=True)


def main():
    a = args()
    if "--scenes" in sys.argv:
        dump_scenes(GAME, SCENES)
        return
    if "--pegs" in sys.argv:
        render_pegs(a["draft"])
        return
    with open(SCENES) as fh:
        data = json.load(fh)
    if a["clip"]:
        for s in data["clip"]:
            build(s)
            render_clip_frame(GAME, s["frame"], s["bw"], s["bh"], samples=6 if a["draft"] else 10, scale=1.0 if a["draft"] else 1.5)
        return
    for s in data["stills"]:
        if a["states"] and s["state"] not in a["states"]:
            continue
        if a["sizes"] and f"{s['size'][0]}x{s['size'][1]}" not in a["sizes"]:
            continue
        build(s)
        render_still(GAME, s["state"], s["bw"], s["bh"], samples=12 if a["draft"] else 36, scale=2 if (not a["draft"] or "--hi" in sys.argv) else 1)


if __name__ == "__main__":
    main()
