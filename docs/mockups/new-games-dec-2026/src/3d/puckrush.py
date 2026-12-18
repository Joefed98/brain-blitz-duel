"""Puck Rush, round 3: the arena air-hockey table in Blender (Cycles).

The scene numbers (table, levels, camera, where every object is in every state and clip frame) live ONCE in the
SCENE block of src/pages/puckrush.js; this script runs that block in node and builds the same scene, so the page's HTML
overlay (reach ring, aim line, touch rings) projects through the very same camera and sits on the table.

    /path/to/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/puckrush.py [--states start,win] [--sizes 374x724] [--clip] [--draft]

Stills -> assets/3d/puckrush/<state>-<w>x<h>.webp (normal shares start's still); clip -> .cache/3d/puckrush/clip/fNNNN.jpg
(the 390 x 844 field, 374 x 724). Deterministic: fixed seed, no random module (a small LCG places the crowd and confetti).
"""
import json
import math
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import common as C  # noqa: E402

GAME = "puckrush"
FIELD = {"390x844": (374, 724), "375x667": (359, 547)}
REVEAL = {"390x844": (374, 603), "375x667": (359, 426)}
CLIP_SIZE = (374, 724)


def shared():
    js = open(os.path.join(C.GALLERY, "src", "pages", f"{GAME}.js"), encoding="utf8").read()
    block = re.search(r"/\* SCENE-BEGIN.*?\*/(.*?)/\* SCENE-END \*/", js, re.S).group(1)
    sizes = sorted(set(FIELD.values()) | set(REVEAL.values()))
    tail = (
        "\nconst out = { TABLE, LV3, cams: {}, states: {}, clip: [] };\n"
        f"for (const [w, h] of {json.dumps(sizes)}) out.cams[w + 'x' + h] = camFor(w, h);\n"
        "for (const s of SCENE_STATES) out.states[s] = scene(s, 99);\n"
        f"for (let i = 0; i < {C.FPS * C.CLIP_SECS}; i++) out.clip.push(scene('clip', i / {C.FPS}));\n"
        "process.stdout.write(JSON.stringify(out));\n"
    )
    res = subprocess.run(["node", "-e", block + tail], capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


D = shared()
T = D["TABLE"]


class LCG:
    def __init__(self, seed):
        self.s = seed & 0xFFFFFFFF

    def __call__(self):
        self.s = (1664525 * self.s + 1013904223) & 0xFFFFFFFF
        return self.s / 4294967296


# ───────── materials ─────────
def node_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links


def surface_mat():
    """Glossy deep-blue playing surface with a grid of air holes (procedural, in table units)."""
    m, n, l = node_mat("surface")
    b = n["Principled BSDF"]
    tc = n.new("ShaderNodeTexCoord")
    mp = n.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (16, 16, 1)
    l.new(tc.outputs["Object"], mp.inputs["Vector"])
    fr = n.new("ShaderNodeVectorMath"); fr.operation = "FRACTION"
    l.new(mp.outputs["Vector"], fr.inputs[0])
    sub = n.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = (0.5, 0.5, 0)
    l.new(fr.outputs[0], sub.inputs[0])
    ln = n.new("ShaderNodeVectorMath"); ln.operation = "LENGTH"
    l.new(sub.outputs[0], ln.inputs[0])
    hole = n.new("ShaderNodeMath"); hole.operation = "LESS_THAN"; hole.inputs[1].default_value = 0.11
    l.new(ln.outputs["Value"], hole.inputs[0])
    # a soft light pool down the middle of the table
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Object"], sep.inputs[0])
    ax = n.new("ShaderNodeMath"); ax.operation = "ABSOLUTE"; l.new(sep.outputs["X"], ax.inputs[0])
    ramp = n.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (0.016, 0.1, 0.26, 1)
    ramp.color_ramp.elements[1].position = 1.0; ramp.color_ramp.elements[1].color = (0.004, 0.028, 0.085, 1)
    l.new(ax.outputs[0], ramp.inputs["Fac"])
    keep = n.new("ShaderNodeMath"); keep.operation = "MULTIPLY_ADD"; keep.inputs[1].default_value = -0.85; keep.inputs[2].default_value = 1.0
    l.new(hole.outputs[0], keep.inputs[0])
    sc_ = n.new("ShaderNodeVectorMath"); sc_.operation = "SCALE"
    l.new(ramp.outputs["Color"], sc_.inputs[0]); l.new(keep.outputs[0], sc_.inputs["Scale"])
    l.new(sc_.outputs[0], b.inputs["Base Color"])
    rough = n.new("ShaderNodeMath"); rough.operation = "MULTIPLY_ADD"; rough.inputs[1].default_value = 0.4; rough.inputs[2].default_value = 0.07
    l.new(hole.outputs[0], rough.inputs[0]); l.new(rough.outputs[0], b.inputs["Roughness"])
    b.inputs["Coat Weight"].default_value = 0.85
    b.inputs["Coat Roughness"].default_value = 0.05
    b.inputs["Specular IOR Level"].default_value = 0.6
    return m


def emit_mat(name, rgb, strength):
    m, n, l = node_mat(name)
    for x in list(n):
        if x.type == "BSDF_PRINCIPLED":
            n.remove(x)
    e = n.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*rgb, 1)
    e.inputs["Strength"].default_value = strength
    l.new(e.outputs[0], n["Material Output"].inputs["Surface"])
    return m


def glow_mat(name, rgb, strength, along="Z", invert=False):
    """Additive fading glow (light shafts, flares): emission over transparency, faded along one generated axis."""
    m, n, l = node_mat(name)
    for x in list(n):
        if x.type == "BSDF_PRINCIPLED":
            n.remove(x)
    tc = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"], sep.inputs[0])
    fac = n.new("ShaderNodeMath"); fac.operation = "SUBTRACT" if invert else "ADD"
    if invert:
        fac.inputs[0].default_value = 1.0; l.new(sep.outputs[along], fac.inputs[1])
    else:
        fac.inputs[1].default_value = 0.0; l.new(sep.outputs[along], fac.inputs[0])
    pw = n.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 3.0
    l.new(fac.outputs[0], pw.inputs[0])
    st = n.new("ShaderNodeMath"); st.operation = "MULTIPLY"; st.inputs[1].default_value = strength
    l.new(pw.outputs[0], st.inputs[0])
    e = n.new("ShaderNodeEmission"); e.inputs["Color"].default_value = (*rgb, 1)
    l.new(st.outputs[0], e.inputs["Strength"])
    tr = n.new("ShaderNodeBsdfTransparent")
    add = n.new("ShaderNodeAddShader")
    l.new(tr.outputs[0], add.inputs[0]); l.new(e.outputs[0], add.inputs[1])
    l.new(add.outputs[0], n["Material Output"].inputs["Surface"])
    return m


RAIL_COL = {"green": (0.25, 1.0, 0.28), "gold": (1.0, 0.72, 0.25), "red": (1.0, 0.12, 0.2)}
CYAN = (0.25, 0.85, 1.0)
GOLDC = (1.0, 0.72, 0.28)


# ───────── geometry helpers ─────────
def box(name, cx, cy, cz, sx, sy, sz, m, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=(cx, cy, cz))
    o = bpy.context.object; o.name = name
    o.scale = (sx / 2, sy / 2, sz / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new("bv", "BEVEL"); bv.width = bevel; bv.segments = 3
    C.assign(o, m)
    return o


def cyl(name, x, y, z, r, d, m, verts=64, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=(x, y, z))
    o = bpy.context.object; o.name = name
    if bevel:
        bv = o.modifiers.new("bv", "BEVEL"); bv.width = bevel; bv.segments = 3
    bpy.ops.object.shade_smooth()
    C.assign(o, m)
    return o


def torus(name, x, y, z, R, r, m):
    bpy.ops.mesh.primitive_torus_add(location=(x, y, z), major_radius=R, minor_radius=r, major_segments=72, minor_segments=16)
    o = bpy.context.object; o.name = name
    bpy.ops.object.shade_smooth()
    C.assign(o, m)
    return o


def sphere(name, x, y, z, r, m, sz=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=48, ring_count=24)
    o = bpy.context.object; o.name = name; o.scale = (1, 1, sz)
    bpy.ops.object.shade_smooth()
    C.assign(o, m)
    return o


def ring_flat(name, x, y, R, w, m, z=0.0015):
    o = torus(name, x, y, z, R, w, m)
    o.scale = (1, 1, 0.08)
    return o


def parent(objs, name, loc=(0, 0, 0)):
    bpy.ops.object.empty_add(location=loc)
    e = bpy.context.object; e.name = name
    for o in objs:
        o.parent = e
        o.location = Vector(o.location) - Vector(loc)
    return e


# ───────── the scene ─────────
def build(S, cam_key, W, H):
    sc = C.reset()
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.max_bounces = 6
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 12
    sc.render.use_persistent_data = True
    L = D["LV3"][S["lv"]]
    dim = 1.0 - 0.55 * S["dim"]
    C.set_world_color((0.006, 0.008, 0.018), 1.0)
    hw, hl, rw, rh = T["hw"], T["hl"], T["rail"], T["railH"]
    rail = RAIL_COL[S["rail"]]
    flash = S["flash"]

    # materials
    m_surf = surface_mat()
    m_body = C.mat("body", (0.012, 0.016, 0.03), rough=0.35, metal=0.6, coat=0.4)
    m_railtop = C.mat("railtop", (0.03, 0.04, 0.07), rough=0.22, metal=0.85, coat=0.6)
    m_neon = emit_mat("neon", rail, (9.0 if S["rail"] != "green" else 6.5) * dim)
    m_line = emit_mat("line", (0.3, 1.0, 0.35), 2.2 * dim)
    m_mark = emit_mat("mark", (0.55, 0.85, 1.0), 1.1 * dim)
    m_chrome = C.mat("chrome", (0.85, 0.87, 0.92), rough=0.12, metal=1.0)
    m_gold = C.mat("gold", (1.0, 0.72, 0.32), rough=0.2, metal=1.0)
    m_goldk = C.mat("goldk", (1.0, 0.7, 0.3), rough=0.38, metal=1.0)
    m_goldfelt = C.mat("goldfelt", (0.55, 0.34, 0.08), rough=0.85)
    m_puck = C.mat("puck", (0.75, 0.03, 0.06), rough=0.45, coat=0.3)
    m_keep = C.mat("keep", (0.25, 0.3, 0.42), rough=0.22, metal=0.9, coat=0.5)
    m_cyan = emit_mat("cyan", CYAN, 14.0 * (0.6 if S["k"]["mode"] == "beaten" else 1.0) * dim)
    m_amber = emit_mat("amber", (1.0, 0.55, 0.12), 6.0 * dim)
    m_pillar = C.mat("pillar", (0.08, 0.09, 0.14), rough=0.25, metal=0.8, coat=0.5)
    m_dark = C.mat("dark", (0.004, 0.005, 0.01), rough=0.9)

    # floor and table body
    box("floor", 0, 0, -0.95, 30, 30, 0.1, C.mat("floor", (0.01, 0.012, 0.02), rough=0.25, coat=0.5))
    box("body", 0, 0, -0.175, 2 * (hw + rw) + 0.06, 2 * (hl + rw) + 0.06, 0.34, m_body, bevel=0.03)
    box("apron", 0, 0, -0.33, 2 * (hw + rw) + 0.2, 2 * (hl + rw) + 0.2, 0.04, emit_mat("apron", rail, 1.6 * dim))
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl("leg", sx * (hw - 0.1), sy * (hl - 0.15), -0.62, 0.07, 0.6, m_body, verts=24)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
    surf = bpy.context.object; surf.scale = (2 * hw, 2 * hl, 1); bpy.ops.object.transform_apply(scale=True)
    C.assign(surf, m_surf)

    # markings: centre line, centre circle, the two creases, the spot
    box("centre", 0, 0, 0.001, 2 * hw, 0.022, 0.002, m_line)
    ring_flat("circle", 0, 0, 0.34, 0.012, m_mark)
    ring_flat("spot", SPOT_X, SPOT_Y, 0.04, 0.01, m_line)
    # creases: half-circles at both ends (full rings, the far half hidden under the rail and the body)
    for cy_, R in ((hl, L["gw"] + 0.12), (-hl, 0.46)):
        ring_flat("crease", 0, cy_, R, 0.011, m_mark)

    # rails: dark metal with a neon strip on the inner top edge; the far rail has the goal gap
    gw = L["gw"]
    box("rail_l", -(hw + rw / 2), 0, rh / 2, rw, 2 * hl + 2 * rw, rh, m_railtop, bevel=0.012)
    box("rail_r", hw + rw / 2, 0, rh / 2, rw, 2 * hl + 2 * rw, rh, m_railtop, bevel=0.012)
    box("rail_n", 0, -(hl + rw / 2), rh / 2, 2 * hw, rw, rh, m_railtop, bevel=0.012)
    seg = hw - gw
    for sx in (-1, 1):
        box("rail_f", sx * (gw + seg / 2), hl + rw / 2, rh / 2, seg, rw, rh, m_railtop, bevel=0.012)
    neon_r = 0.011
    for sx in (-1, 1):
        box("neon_s", sx * (hw + 0.006), 0, rh * 0.72, 0.014, 2 * hl, 0.018, m_neon)
        box("neon_f", sx * (gw + seg / 2), hl + 0.006, rh * 0.72, seg, 0.014, 0.018, m_neon)
    box("neon_n", 0, -(hl + 0.006), rh * 0.72, 2 * hw, 0.014, 0.018, m_neon)
    # goal: a dark pocket behind the gap, chrome posts, a net, and the goal light on a post above it
    box("pocket", 0, hl + 0.22, -0.06, 2 * gw + 0.04, 0.4, 0.2, m_dark)
    for sx in (-1, 1):
        cyl("post", sx * (gw + 0.02), hl + 0.02, rh / 2 + 0.01, 0.035, rh + 0.06, m_chrome, verts=32)
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=int(gw * 40), y_subdivisions=4, size=1, location=(0, hl + 0.2, 0.0))
    net = bpy.context.object; net.scale = (2 * gw, 0.16, 1); net.rotation_euler = (math.radians(70), 0, 0)
    wf = net.modifiers.new("wf", "WIREFRAME"); wf.thickness = 0.006
    netcol = GOLDC if flash > 0 or S["lamp"] == "gold" else (0.35, 0.42, 0.6)
    C.assign(net, emit_mat("net", netcol, (3.0 * max(flash, 0.35)) if netcol == GOLDC else 0.25))
    lampcol = {"gold": GOLDC, "red": (1.0, 0.1, 0.16), "off": (0.06, 0.08, 0.14)}[S["lamp"]]
    cyl("lamppost", 0, hl + 0.42, 0.06, 0.05, 0.3, m_body, verts=16)
    cyl("lampbase", 0, hl + 0.42, 0.22, 0.1, 0.04, m_chrome, verts=32)
    lamp = sphere("lamp", 0, hl + 0.42, 0.25, 0.085, emit_mat("lampm", lampcol, 5.0 if S["lamp"] != "off" else 0.4), sz=0.85)
    if S["lamp"] != "off":
        C.light("POINT", (0, hl + 0.38, 0.4), 160 if S["lamp"] == "gold" else 90, lampcol, size=0.2)
    if flash > 0:
        # the goal-light flash: a burst at the goal mouth and gold light washing back down the table
        C.light("POINT", (S["netX"], hl + 0.1, 0.25), 260 * flash, GOLDC, size=0.25)
        wash = C.light("AREA", (0, hl - 0.6, 1.6), 380 * flash, GOLDC, size=1.6)
        wash.visible_glossy = False

    # keeper track (cyan) across the goal
    box("track", 0, T["ky"], 0.0012, 2 * gw + 0.2, 0.012, 0.002, emit_mat("trackm", CYAN, 1.4 * dim))

    # the keeper bot: dark metal mallet with a cyan rim light, a domed knob, a cyan eye
    K = S["k"]; kx = K["x"]; kr = L["kr"]
    parts = [
        cyl("k_base", kx, T["ky"], 0.03, kr, 0.06, m_keep, bevel=0.008),
        torus("k_rim", kx, T["ky"], 0.045, kr - 0.004, 0.014, m_cyan),
        cyl("k_neck", kx, T["ky"], 0.1, kr * 0.42, 0.09, m_keep, bevel=0.006),
        sphere("k_knob", kx, T["ky"], 0.16, kr * 0.5, m_keep, sz=0.8),
        box("k_eye", kx, T["ky"] - kr * 0.46, 0.165, kr * 0.5, 0.02, 0.022, emit_mat("eye", (1.0, 0.45, 0.55) if K["mode"] == "beaten" else (0.85, 0.98, 1.0), 9.0)),
    ]
    ke = parent(parts, "keeper", (kx, T["ky"], 0))
    ke.rotation_euler = (math.radians(K["tilt"] * 0.4), math.radians(K["tilt"]), 0)
    if K["tilt"]:
        ke.location.z = abs(math.sin(math.radians(K["tilt"]))) * kr * 0.9
    C.light("POINT", (kx, T["ky"] - 0.1, 0.12), 14 * dim, CYAN, size=0.1)
    if K["mode"] == "save" and K["flash"] > 0:
        C.light("POINT", (kx, T["ky"] - 0.15, 0.15), 60 * K["flash"], (0.8, 0.97, 1.0), size=0.12)
        ring_flat("k_shock", kx, T["ky"], kr + 0.07, 0.012, emit_mat("shock", (0.85, 0.98, 1.0), 12 * K["flash"]))

    # blockers: pillars and the sliding bar (amber)
    for (px, py) in L["pillars"]:
        cyl("pillar", px, py, 0.06, 0.11, 0.12, m_pillar, bevel=0.01)
        torus("pillar_r", px, py, 0.1, 0.112, 0.012, m_amber)
        cyl("pillar_top", px, py, 0.125, 0.06, 0.012, m_chrome)
    if L["bar"] and S["bar"] is not None:
        b = L["bar"]
        box("bar", S["bar"], b["y"], 0.04, b["w"], 0.09, 0.08, m_pillar, bevel=0.012)
        box("bar_n", S["bar"], b["y"] - 0.047, 0.05, b["w"] - 0.04, 0.008, 0.02, m_amber)
        box("bar_track", 0, b["y"], 0.001, 2 * hw - 0.1, 0.02, 0.002, emit_mat("bart", (1.0, 0.55, 0.12), 0.7))

    # pucks: red rubber top, chrome rim, white ring
    for p in S["pucks"]:
        if p["a"] <= 0.05:
            continue
        z0 = 0.0
        y = p["y"]
        if y > hl:  # in the goal pocket: dropped below the surface
            z0 = -0.05 * min(1, (y - hl) / 0.1)
        cyl("puck", p["x"], y, z0 + T["ph"] / 2, T["pr"], T["ph"], m_puck, bevel=0.006)
        torus("puck_rim", p["x"], y, z0 + T["ph"] * 0.5, T["pr"] - 0.003, 0.008, m_chrome)
        ring_flat("puck_line", p["x"], y, T["pr"] * 0.6, 0.006, emit_mat("pl", (1.0, 0.85, 0.85), 1.2), z=z0 + T["ph"] + 0.001)
        if y <= hl:
            C.light("POINT", (p["x"], y, 0.09), 1.2, (1.0, 0.3, 0.3), size=0.05)

    # my mallet: brushed gold rim, felt top, a heavy knob
    mr = T["mr"]
    mx, my = S["mallet"] if S["mallet"] else (0, -9)
    if S["mallet"]:
        cyl("m_base", mx, my, 0.025, mr, 0.05, m_gold, bevel=0.01)
        cyl("m_felt", mx, my, 0.051, mr * 0.84, 0.004, m_goldfelt)
        torus("m_lip", mx, my, 0.05, mr * 0.86, 0.008, m_gold)
        cyl("m_neck", mx, my, 0.1, mr * 0.33, 0.1, m_gold, bevel=0.01)
        sphere("m_knob", mx, my, 0.17, mr * 0.45, m_goldk, sz=0.85)

    # the arena: dark stands rising behind the far end and down both sides, a scatter of crowd lights, light shafts
    m_stand = C.mat("stand", (0.012, 0.014, 0.026), rough=0.6)
    for i in range(9):
        box("stand_f", 0, hl + 1.6 + i * 0.45, -0.6 + i * 0.32, 9, 0.45, 0.32 + 0.02, m_stand)
        for sx in (-1, 1):
            box("stand_s", sx * (2.6 + i * 0.45), 0.2, -0.6 + i * 0.32, 0.45, 9, 0.34, m_stand)
    R = LCG(2026)
    m_crowd = [emit_mat("crowd%d" % j, c, 1.4 * dim) for j, c in enumerate([(1.0, 0.85, 0.6), (0.5, 0.8, 1.0), (0.6, 1.0, 0.6), (1.0, 0.6, 0.6)])]
    for i in range(420):
        row = int(R() * 9)
        x = (R() - 0.5) * 8.6
        y = hl + 1.6 + row * 0.45 + (R() - 0.5) * 0.2
        z = -0.6 + row * 0.32 + 0.2
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.012 + R() * 0.01, location=(x, y, z))
        C.assign(bpy.context.object, m_crowd[int(R() * 4)])
    # ad boards behind the goal: a dim green band
    box("board", 0, hl + 1.2, -0.25, 6.5, 0.05, 0.4, C.mat("boardd", (0.01, 0.012, 0.02), rough=0.3, coat=0.5))
    box("board_led", 0, hl + 1.17, -0.1, 6.5, 0.02, 0.03, emit_mat("boardm", rail, 3.0 * dim))
    shaft_col = GOLDC if S["lamp"] == "gold" else (0.6, 0.75, 1.0)
    shaft_k = (1.6 if S["lamp"] == "gold" else 0.3) * dim
    for sx in (-1, 1):
        top = Vector((sx * 2.2, hl + 2.6, 4.2)); foot = Vector((sx * 0.55, hl - 0.4, 0.0))
        mid = (top + foot) / 2
        bpy.ops.mesh.primitive_cone_add(vertices=48, radius1=0.42, radius2=0.03, depth=(top - foot).length, location=mid, end_fill_type="NOTHING")
        cone = bpy.context.object
        cone.rotation_euler = (foot - top).to_track_quat("-Z", "Y").to_euler()
        bpy.ops.object.shade_smooth()
        C.assign(cone, glow_mat("shaft", shaft_col, 0.22 * shaft_k, along="Z", invert=True))
        sh = C.light("SPOT", tuple(top), 900 * shaft_k, shaft_col, size=0.05)
        sh.rotation_euler = (foot - top).to_track_quat("-Z", "Y").to_euler(); sh.data.spot_size = math.radians(22); sh.data.spot_blend = 0.6
        sh.visible_glossy = False
    # a row of arena floodlights along the top of the stands
    for i in range(9):
        box("flood", -4 + i, hl + 5.6, 2.6, 0.32, 0.06, 0.16, emit_mat("floodm", (1.0, 0.95, 0.85), 9.0 * dim))
    # main lights: a soft canopy over the table, cool rims from the sides, warm key from behind the camera
    for sx in (-0.75, 0.75):  # two long strip lights over the table: their reflections run down the glossy surface
        st_ = C.light("AREA", (sx, 0.3, 2.6), 120 * dim, (0.85, 0.92, 1.0), size=0.12)
        st_.data.shape = "RECTANGLE"; st_.data.size_y = 3.6
    C.light("AREA", (0, 0.6, 4.0), 70 * dim, (0.7, 0.8, 1.0), size=3.0)
    C.light("AREA", (-2.6, -0.6, 1.6), 110 * dim, (0.45, 0.7, 1.0), size=1.5, rot=(0, math.radians(-60), 0))
    C.light("AREA", (2.6, 0.8, 1.6), 110 * dim, (0.45, 1.0, 0.6) if S["rail"] == "green" else rail, size=1.5, rot=(0, math.radians(60), 0))
    sp_ = C.light("SPOT", (0, -4.5, 3.0), 260 * dim, (1.0, 0.92, 0.8), size=1.2, rot=(math.radians(55), 0, 0)); sp_.data.spot_blend = 0.9; sp_.data.spot_size = math.radians(70); sp_.visible_glossy = False
    if S["rail"] == "red":
        red_ = C.light("AREA", (0, 1.0, 1.5), 90, (1.0, 0.15, 0.2), size=2.0)
        red_.visible_glossy = False

    # confetti over the goal on a win
    if S["confetti"] > 0:
        R2 = LCG(77)
        cols = [emit_mat("cf%d" % j, c, 4.0) for j, c in enumerate([GOLDC, (0.4, 1.0, 0.45), (1.0, 0.95, 0.8), (1.0, 0.55, 0.15)])]
        for i in range(60):
            x = (R2() - 0.5) * 2.2
            y = hl - 0.2 + R2() * 0.9 - 0.6 * R2()
            z = 0.2 + R2() * 1.2
            bpy.ops.mesh.primitive_plane_add(size=0.022 + R2() * 0.014, location=(x, y, z), rotation=(R2() * 6.28, R2() * 6.28, R2() * 6.28))
            C.assign(bpy.context.object, cols[i % 4])

    # the camera: the same numbers the page projects with
    cam = D["cams"][cam_key]
    for o in bpy.data.objects:  # lights light the scene but are never seen as blobs
        if o.type == "LIGHT":
            o.visible_camera = False
            if o.data.type == "POINT":
                o.visible_glossy = False
    c = C.camera(cam["loc"], cam["at"], lens=cam["lens"])
    c.data.sensor_fit = "HORIZONTAL"
    c.data.sensor_width = 36
    return sc


SPOT_X, SPOT_Y = 0.0, -0.72


def main():
    a = C.args()
    states = a["states"] or [s for s in D["states"] if s != "normal"]
    sizes = a["sizes"]
    samples, scale = (10, 1) if a["draft"] else (int(os.environ.get("PR_SAMPLES", "48")), 2)  # PR_SAMPLES: fewer on a busy machine (denoised)
    for st in states:
        if st not in D["states"]:
            continue
        for key, (w, h) in (REVEAL if st == "reveal" else FIELD).items():
            if sizes and f"{w}x{h}" not in sizes:
                continue
            out = os.path.join(C.GALLERY, "assets", "3d", GAME, f"{st}-{w}x{h}.webp")
            if os.environ.get("PR_SKIP_DONE") and os.path.exists(out) and os.path.getmtime(out) > float(os.environ["PR_SKIP_DONE"]):
                continue
            build(D["states"][st], f"{w}x{h}", w, h)
            print("render", st, w, h, flush=True)
            C.render_still(GAME, st, w, h, samples=samples, scale=scale)
    if a["clip"]:
        w, h = CLIP_SIZE
        step = int(os.environ.get("PR_CLIP_STEP", "1"))  # 2: render 10 frames a second, the page shows each twice
        frames = range(0, len(D["clip"]), step)
        only = os.environ.get("PR_FRAMES")
        if only:
            lo, hi = map(int, only.split("-"))
            frames = range(lo, hi + 1, step)
        for i in frames:
            out = os.path.join(C.GALLERY, ".cache", "3d", GAME, "clip", f"f{i:04d}.jpg")
            if os.environ.get("PR_SKIP_DONE") and os.path.exists(out) and os.path.getmtime(out) > float(os.environ["PR_SKIP_DONE"]):
                continue
            build(D["clip"][i], f"{w}x{h}", w, h)
            C.render_clip_frame(GAME, i, w, h, samples=6 if a["draft"] else int(os.environ.get("PR_CLIP_SAMPLES", "12")), scale=1.0 if a["draft"] else float(os.environ.get("PR_CLIP_SCALE", "1.5")))
            print("frame", i, flush=True)


if __name__ == "__main__":
    main()
