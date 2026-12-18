"""Outpost, round 3: a lit 3D diorama of crystal towers on a slab of rock, rendered with Blender's Cycles.

Every number (camera, slab, roads, sockets, towers, orbs and the clip's little sim) comes from the 3D-SCENE block in
src/pages/outpost.js, which this script runs through node; the page projects its HTML overlay with the same block, so
the cooldown rings, health bars and tap targets sit on the render. In the app the 3D engine would draw these same models
live with three.js (docs/three-engine.md); the stills stand for that.

    /path/to/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/outpost.py [--states start,win] [--sizes 375,390]
        [--clip] [--draft]
"""
import json
import math
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from common import (GALLERY, FPS, CLIP_SECS, args, reset, mat, assign, light, camera,  # noqa: E402
                    render_still, render_clip_frame)

GAME = "outpost"
PAGE = os.path.join(GALLERY, "src", "pages", "outpost.js")
STATES = ["start", "play-a", "play-b", "win", "loss", "reveal", "easy", "normal", "hard", "expert"]


def scenes(jobs):
    """Run the page's 3D-SCENE block in node and return OP3.scene(...) for each [state, t, w, h]."""
    src = open(PAGE, encoding="utf8").read()
    block = src[src.index("// ==3D-SCENE=="):src.index("// ==END 3D-SCENE==")]
    js = block + "\nconst J = " + json.dumps(jobs) + ";\nprocess.stdout.write(JSON.stringify(J.map(([s, t, w, h]) => OP3.scene(s, t, w, h))));"
    out = subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def sizes_for(state, phone):
    src = open(PAGE, encoding="utf8").read()
    block = src[src.index("// ==3D-SCENE=="):src.index("// ==END 3D-SCENE==")]
    js = block + f"\nprocess.stdout.write(JSON.stringify(OP3.size({json.dumps(state)}, {phone})));"
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


def hexrgb(hx):
    hx = hx.lstrip("#")
    c = [int(hx[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


TCOL = {"bolt": "#ffc83a", "frost": "#5ee6ff", "mortar": "#ff7a3d"}
OCOL = {"g": "#3ee27a", "r": "#ffb43a", "a": "#8fa6dc", "f": "#b07bff", "s": "#4fe0b8"}


# ───────── materials ─────────
def stone(name, c1, c2, scale=3.0, bump=0.35, rough=0.78, strata=False):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = rough
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 8
    noise.inputs["Roughness"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[0].color = (*hexrgb(c1), 1)
    ramp.color_ramp.elements[1].position = 0.7
    ramp.color_ramp.elements[1].color = (*hexrgb(c2), 1)
    src = noise.outputs["Fac"]
    if strata:
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "Z"
        wave.inputs["Scale"].default_value = 2.2
        wave.inputs["Distortion"].default_value = 6
        wave.inputs["Detail"].default_value = 4
        nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
        mix = nt.nodes.new("ShaderNodeMath")
        mix.operation = "MULTIPLY"
        nt.links.new(noise.outputs["Fac"], mix.inputs[0])
        nt.links.new(wave.outputs["Fac"], mix.inputs[1])
        src = mix.outputs[0]
        ramp.color_ramp.elements[0].position = 0.05
        ramp.color_ramp.elements[1].position = 0.45
    nt.links.new(src, ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bm = nt.nodes.new("ShaderNodeBump")
    bm.inputs["Strength"].default_value = bump
    nt.links.new(noise.outputs["Fac"], bm.inputs["Height"])
    nt.links.new(bm.outputs["Normal"], b.inputs["Normal"])
    return m


def glowstrip(name, hx, strength):
    """An emissive strip that fades to nothing at its two long edges (UV v across the ribbon)."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    out = nt.nodes["Material Output"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    e = nt.nodes.new("ShaderNodeEmission")
    e.inputs["Color"].default_value = (*hexrgb(hx), 1)
    e.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    mix.inputs["Fac"].default_value = 0.4
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(e.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def emit(name, hx, strength, base=None):
    return mat(name, color=hexrgb(base or "#000000"), rough=0.5, emit=hexrgb(hx), emit_strength=strength)


def crystal(name, hx, strength, tint=None):
    """A lit crystal: glassy, tinted, glowing from inside."""
    return mat(name, color=hexrgb(tint or hx), rough=0.08, transmission=0.55, ior=1.5, emit=hexrgb(hx), emit_strength=strength, coat=0.6)


class M:
    pass


def materials(sc):
    m = M()
    m.slab = stone("slab-top", "#120f2e", "#2b2560", scale=2.2, bump=0.25)
    m.side = stone("slab-side", "#0a0820", "#2a2050", scale=1.4, bump=0.5, strata=True)
    m.road = mat("road", hexrgb("#0b0a22"), rough=0.22, coat=0.8)
    gold = sc["fin"] == "win"
    dead = sc["fin"] == "loss"
    m.edge = emit("road-edge", "#ffcf6a" if gold else "#8f7bff", 0.8 if dead else 2.6)
    m.flow = emit("road-flow", "#ffe7a6" if gold else "#b9a6ff", 0.8 if dead else 5.0)
    m.glow = glowstrip("road-glow", "#ffb02a" if gold else "#7a5cff", 0.3 if dead else 3.0)
    m.inlay = emit("inlay", "#8e80ff", 1.0 if dead else 3.0)
    m.pad = mat("pad", hexrgb("#1a1642"), rough=0.35, metal=0.4)
    m.padrim = emit("pad-rim", "#8e80ff", 1.5 if dead else 5.0)
    m.padsel = emit("pad-sel", "#7ff4ff", 14.0)
    m.plinth = mat("plinth", hexrgb("#221d4e"), rough=0.3, metal=0.75)
    m.trim = mat("trim", hexrgb("#e2c07a"), rough=0.25, metal=1.0)
    m.rock = mat("rock", hexrgb("#1c1842"), rough=0.85)
    m.cy = crystal("shard-cy", "#5ee6ff", 3.0)
    m.vi = crystal("shard-vi", "#b18cff", 3.0)
    m.dark = mat("dark", hexrgb("#0b0a1e"), rough=0.4)
    m.dome = mat("dome", hexrgb("#3a1a2a"), rough=0.35, metal=0.6)
    m.tw = {}
    for k, hx in TCOL.items():
        m.tw[k] = crystal("tw-" + k, hx, 0.4 if dead else 2.2)
        m.tw[k + "-ready"] = crystal("twr-" + k, hx, 0.6 if dead else 4.5)
    m.ember = emit("ember", "#ff8a3d", 1.0 if dead else 12.0, base="#ff7a3d")
    m.core = crystal("core", "#ffc23a" if gold else "#9c84ff", 7.0 if gold else 3.0, tint="#ffd98a" if gold else "#b9a6ff")
    if dead:
        m.core = mat("core-dead", hexrgb("#3a3450"), rough=0.3, emit=hexrgb("#ff3b5c"), emit_strength=0.6, coat=0.5)
    m.portal = emit("portal", "#ff5ab0", 10.0)
    m.portal_in = emit("portal-in", "#5a0a3a", 3.0)
    m.ice = mat("ice", hexrgb("#d8f8ff"), rough=0.12, transmission=0.85, ior=1.31, emit=hexrgb("#9eefff"), emit_strength=1.2)
    m.orb = {}
    for k, hx in OCOL.items():
        m.orb[k] = mat("orb-" + k, hexrgb("#ffffff"), rough=0.04, transmission=1.0, ior=1.25, coat=1.0)
        m.orb[k + "-core"] = emit("orbc-" + k, hx, 9.0, base=hx)
    m.band = mat("band", hexrgb("#1a2246"), rough=0.3, metal=0.8)
    m.shield = mat("shield", hexrgb("#8ff4ff"), rough=0.1, transmission=0.9, emit=hexrgb("#4fe0b8"), emit_strength=1.5, alpha=0.5)
    m.wing = emit("wing", "#c9a6ff", 4.0, base="#b07bff")
    m.eye = mat("eye", hexrgb("#05040f"), rough=0.2, coat=1.0)
    m.beam = emit("beam", "#ffd23f", 3.0)
    m.spark = emit("spark", "#fff0a0", 20.0)
    m.nova = emit("nova", "#bff6ff", 16.0)
    return m


# ───────── meshes ─────────
def mesh_obj(name, verts, faces, m, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return assign(o, m)


def bipyramid(name, x, y, z, rad, height, m, sides=6, tilt=(0, 0, 0), waist=0.45):
    """A crystal: a point at the top, a shorter point below, `sides` facets."""
    verts = [(0, 0, height), (0, 0, 0)]
    for i in range(sides):
        a = 2 * math.pi * i / sides
        verts.append((rad * math.cos(a), rad * math.sin(a), height * waist * 0.55))
    faces = []
    for i in range(sides):
        j = (i + 1) % sides
        faces.append((0, 2 + i, 2 + j))
        faces.append((1, 2 + j, 2 + i))
    o = mesh_obj(name, verts, faces, m)
    o.location = (x, y, z)
    o.rotation_euler = tilt
    return o


def prism(name, x, y, z, rad, height, m, sides=6, rot=0.0, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=rad, depth=height, location=(x, y, z + height / 2), rotation=(0, 0, rot))
    o = bpy.context.object
    o.name = name
    if bevel:
        b = o.modifiers.new("bev", "BEVEL")
        b.width = bevel
        b.segments = 2
        b.limit_method = "ANGLE"
    return assign(o, m)


def sphere(name, x, y, z, r, m, seg=24, smooth=True):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=max(8, seg // 2), radius=r, location=(x, y, z))
    o = bpy.context.object
    o.name = name
    if smooth:
        bpy.ops.object.shade_smooth()
    return assign(o, m)


def ico(name, x, y, z, r, m, sub=1, scale=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(x, y, z), rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    return assign(o, m)


def torus(name, x, y, z, R, r, m, rot=(0, 0, 0), seg=48, minor=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=minor, location=(x, y, z), rotation=rot)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    return assign(o, m)


def polycurve(name, pts, z, depth, m, cyclic=False):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = depth
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p[0], p[1], z, 1)
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    return o


def offset_line(pts, d):
    out = []
    n = len(pts)
    for i in range(n):
        a = pts[max(0, i - 1)]
        b = pts[min(n - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1
        out.append((pts[i][0] - dy / L * d, pts[i][1] + dx / L * d))
    return out


def ribbon(name, pts, width, z, m):
    L = offset_line(pts, width / 2)
    R = offset_line(pts, -width / 2)
    verts = [(x, y, z) for x, y in L] + [(x, y, z) for x, y in R]
    n = len(pts)
    faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
    return mesh_obj(name, verts, faces, m)


def hexring(r):
    return [(r * math.cos(math.pi / 3 * i), r * math.sin(math.pi / 3 * i)) for i in range(6)]


# ───────── the diorama ─────────
def build(sc, draft=False):
    reset()
    S = bpy.context.scene
    S.cycles.max_bounces = 8
    S.cycles.diffuse_bounces = 2
    S.cycles.glossy_bounces = 3
    S.cycles.transmission_bounces = 6
    S.cycles.transparent_max_bounces = 6
    S.cycles.caustics_reflective = False
    S.cycles.caustics_refractive = False
    S.cycles.blur_glossy = 1.0
    S.cycles.sample_clamp_indirect = 8.0
    m = materials(sc)
    mp = sc["map"]
    fin = sc["fin"]
    dead = fin == "loss"

    # backdrop: a dark violet world, a little lighter toward the horizon, so the slab's rim reads against it
    w = S.world
    nt = w.node_tree
    bg = nt.nodes["Background"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -1.0
    mr.inputs["From Max"].default_value = -0.2
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs["Result"], ramp.inputs["Fac"])
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (*hexrgb("#03020c"), 1)
    ramp.color_ramp.elements[1].position = 1.0
    ramp.color_ramp.elements[1].color = (*hexrgb("#4a1446" if dead else "#2a2272"), 1)
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = 0.6

    # far behind: a faint nebula wall and a few floating rocks with rim light, so the space above the slab has depth
    bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 34, 2), rotation=(math.radians(80), 0, 0))
    wall = bpy.context.object
    wall.scale = (90, 50, 1)
    wm = bpy.data.materials.new("nebula")
    wm.use_nodes = True
    wn = wm.node_tree
    wout = wn.nodes["Material Output"]
    for nd in list(wn.nodes):
        if nd.type == "BSDF_PRINCIPLED":
            wn.nodes.remove(nd)
    ntx = wn.nodes.new("ShaderNodeTexNoise")
    ntx.inputs["Scale"].default_value = 2.4
    ntx.inputs["Detail"].default_value = 6
    wr = wn.nodes.new("ShaderNodeValToRGB")
    wr.color_ramp.elements[0].position = 0.42
    wr.color_ramp.elements[0].color = (0, 0, 0, 1)
    wr.color_ramp.elements[1].position = 0.75
    wr.color_ramp.elements[1].color = (*hexrgb("#7a2050" if dead else "#3b2aa8"), 1)
    we = wn.nodes.new("ShaderNodeEmission")
    we.inputs["Strength"].default_value = 1.8
    wn.links.new(ntx.outputs["Fac"], wr.inputs["Fac"])
    wn.links.new(wr.outputs["Color"], we.inputs["Color"])
    wn.links.new(we.outputs[0], wout.inputs["Surface"])
    assign(wall, wm)
    for j, (ix, iy, iz, isz) in enumerate([(-9, 16, -3, 1.6), (8.5, 19, -1.5, 2.2), (-3, 24, -6, 2.8), (12, 11, -5, 1.2)]):
        ico(f"isle{j}", ix, iy, iz, isz, m.side, sub=2, scale=(1.4, 1.1, 0.55), rot=(0.2, 0.1, j))
        bipyramid(f"isle-c{j}", ix + 0.3, iy, iz + isz * 0.4, isz * 0.18, isz * 1.1, m.vi if j % 2 else m.cy, sides=5, tilt=(0.1, 0.15, 0))

    # the slab of rock: a bevelled block, violet stone on top, banded strata on the sides
    X0, X1, Y0, Y1 = -5.0, 5.0, -7.2, 7.0
    D = 1.25
    bpy.ops.mesh.primitive_cube_add(location=(0, 0, -D / 2))
    slab = bpy.context.object
    slab.scale = ((X1 - X0) / 2, (Y1 - Y0) / 2, D / 2)
    bpy.ops.object.transform_apply(scale=True)
    bev = slab.modifiers.new("bev", "BEVEL")
    bev.width = 0.12
    bev.segments = 3
    slab.data.materials.append(m.slab)
    slab.data.materials.append(m.side)
    for p in slab.data.polygons:
        p.material_index = 0 if p.normal.z > 0.5 else 1
    # a shelf of darker rock under the slab, so it sits on something rather than floating
    bpy.ops.mesh.primitive_cube_add(location=(0, 0, -D - 0.35))
    base = bpy.context.object
    base.scale = ((X1 - X0) / 2 - 0.25, (Y1 - Y0) / 2 - 0.25, 0.35)
    assign(base, m.side)
    # a thin lit inlay round the top edge
    inset = 0.16
    polycurve("inlay", [(X0 + inset, Y0 + inset), (X1 - inset, Y0 + inset), (X1 - inset, Y1 - inset), (X0 + inset, Y1 - inset)], 0.006, 0.018, m.inlay, cyclic=True)

    # the road: a dark glossy channel with lit edges and a flow of light toward the core
    RW = 0.9
    for i, pts in enumerate(mp["roads"]):
        ribbon(f"road{i}", pts, RW, 0.01, m.road)
        ribbon(f"glow{i}", pts, 0.24, 0.014, m.glow)
        polycurve(f"edgeL{i}", offset_line(pts, RW / 2), 0.03, 0.02, m.edge)
        polycurve(f"edgeR{i}", offset_line(pts, -RW / 2), 0.03, 0.02, m.edge)
        # flow dots every 0.55 m, moving with the clip's time
        seglen = [0]
        for a, b in zip(pts, pts[1:]):
            seglen.append(seglen[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        Ltot = seglen[-1]
        off = (sc.get("flow", 0) * 0.9) % 1.2
        d = off
        j = 1
        while d < Ltot:
            while j < len(seglen) - 1 and seglen[j] < d:
                j += 1
            k = (d - seglen[j - 1]) / max(1e-6, seglen[j] - seglen[j - 1])
            x = pts[j - 1][0] + (pts[j][0] - pts[j - 1][0]) * k
            y = pts[j - 1][1] + (pts[j][1] - pts[j - 1][1]) * k
            j2 = min(len(pts) - 1, j)
            ang = math.atan2(pts[j2][1] - pts[j2 - 1][1], pts[j2][0] - pts[j2 - 1][0])
            o = sphere("flow", x, y, 0.03, 0.04, m.flow, seg=8)
            o.scale = (2.2, 1, 0.5)
            o.rotation_euler = (0, 0, ang)
            d += 1.2

    # decor: low dark rocks and a few lit shards
    for i, (x, y, s, kind, rot) in enumerate(mp["rocks"]):
        if kind == "rock":
            ico(f"rock{i}", x, y, s * 0.25, s, m.rock, sub=1, scale=(1.3, 1.0, 0.7), rot=(0.3, 0.2, rot))
        else:
            mm = m.cy if kind == "cy" else m.vi
            for k in range(3):
                a = rot + k * 2.1
                bipyramid(f"shard{i}-{k}", x + 0.12 * math.cos(a), y + 0.12 * math.sin(a), 0, 0.07 + 0.02 * k, s * 2.4 - k * 0.1, mm, sides=5, tilt=(0.35 * math.cos(a), 0.35 * math.sin(a), 0))

    # build sockets: a hexagonal plate with a lit rim
    sel = sc.get("sel") or {}
    built = {t["pad"] for t in sc["towers"]}
    for i, (x, y) in enumerate(mp["pads"]):
        prism(f"pad{i}", x, y, 0, 0.56, 0.1, m.pad, rot=math.pi / 6, bevel=0.02)
        rim = m.padsel if sel.get("pad") == i and not sel.get("tower") else m.padrim
        polycurve(f"padrim{i}", [(x + px, y + py) for px, py in hexring(0.5)], 0.105, 0.025, rim, cyclic=True)
        if i not in built:
            polycurve(f"plus{i}a", [(x - 0.14, y), (x + 0.14, y)], 0.11, 0.025, rim)
            polycurve(f"plus{i}b", [(x, y - 0.14), (x, y + 0.14)], 0.11, 0.025, rim)
        if sel.get("pad") == i and not sel.get("tower"):
            light("POINT", (x, y, 0.6), 18, hexrgb("#7ff4ff"), size=0.3)

    for t in sc["towers"]:
        tower(m, t, mp["pads"][t["pad"]], dead, held=sel.get("tower") and sel.get("pad") == t["pad"])

    core(m, mp["core"], fin)
    for g in mp["gates"]:
        portal(m, g, sc["cam"])

    for i, e in enumerate(sc["enemies"]):
        orb(m, e, i, sc["cam"])
    for i, p in enumerate(sc.get("pops", [])):
        f = min(1.0, p["age"] / 0.5)
        if f >= 1:
            continue
        for k in range(8):
            a = 2 * math.pi * k / 8
            rr = 0.1 + f * 0.7
            sphere(f"pop{i}-{k}", p["x"] + rr * math.cos(a), p["y"] + rr * math.sin(a), 0.45 + 0.25 * math.sin(a * 2) * f, 0.06 * (1 - f) + 0.01, m.orb[p["ty"] + "-core"], seg=8)
    nova = sc.get("fx", {}).get("nova")
    if nova:
        f = nova["f"]
        e = 1 - (1 - min(1, f)) ** 3
        R = nova["r"] * (0.3 + 0.7 * e)
        mn = emit("nova-f", "#bff6ff", 18 * (1 - f) + 1)
        torus("nova", nova["x"], nova["y"], 0.12, R, 0.05 + 0.05 * (1 - f), mn)
        light("POINT", (nova["x"], nova["y"], 0.8), 120 * (1 - f), hexrgb("#9eefff"), size=0.5)

    # lights: a cool key from the front left, a strong violet-cyan rim from behind, a dim fill
    light("AREA", (-7, -6, 11), 1800 if not dead else 700, hexrgb("#c9c4ff"), size=7, rot=(math.radians(35), math.radians(-30), 0))
    rim = light("AREA", (2, 13, 6), 2200 if not dead else 1200, hexrgb("#7f9cff") if not dead else hexrgb("#ff5a7a"), size=10)
    from mathutils import Vector
    rim.rotation_euler = (Vector((0, 0, 0)) - rim.location).to_track_quat("-Z", "Y").to_euler()
    light("AREA", (0, -16, -1), 500, hexrgb("#8a7cff") if not dead else hexrgb("#ff6a7a"), size=12, rot=(math.radians(95), 0, 0))
    light("AREA", (9, -4, 5), 250, hexrgb("#5ee6ff"), size=6, rot=(math.radians(60), math.radians(50), 0))

    cam = sc["cam"]
    c = camera(tuple(cam["loc"]), tuple(cam["target"]), lens=cam["lens"])
    c.data.sensor_fit = "VERTICAL"
    c.data.sensor_height = cam["sensor"]
    c.data.clip_end = 200


def tower(m, t, p, dead, held=False):
    x, y = p
    k, br = t["type"], t.get("br")
    ready = (t.get("cd") or 0) >= 1 and not dead
    cm = m.tw[k + ("-ready" if ready else "")]
    up = br is not None
    h0 = 0.1
    prism("plinth", x, y, h0, 0.4, 0.2, m.plinth, rot=math.pi / 6, bevel=0.03)
    polycurve("trim", [(x + px, y + py) for px, py in hexring(0.41)], h0 + 0.2, 0.018, m.trim, cyclic=True)
    top = h0 + 0.2
    if up:  # a second tier: upgraded towers stand taller, with a gold band
        prism("tier2", x, y, top, 0.3, 0.16, m.plinth, rot=math.pi / 6, bevel=0.02)
        polycurve("trim2", [(x + px, y + py) for px, py in hexring(0.31)], top + 0.16, 0.02, m.trim, cyclic=True)
        top += 0.16
    col = hexrgb(TCOL[k])
    if k == "bolt":
        hgt = 1.85 if br == "lance" else 1.5
        bipyramid("bolt", x, y, top, 0.24, hgt, cm, sides=4, waist=0.55)
        if br == "lance":
            torus("lance-ring", x, y, top + hgt * 0.62, 0.28, 0.025, m.trim)
        if br == "arc":
            for j in range(3):
                a = j * 2.094 + 0.4
                bipyramid("arc", x + 0.36 * math.cos(a), y + 0.36 * math.sin(a), top + 0.45, 0.07, 0.45, cm, sides=4)
        lz = top + hgt * 0.55
    elif k == "frost":
        bipyramid("frost-c", x, y, top, 0.2, 1.4, cm, sides=6)
        bipyramid("frost-l", x - 0.19, y + 0.02, top, 0.12, 0.85, cm, sides=5, tilt=(0, -0.45, 0))
        bipyramid("frost-r", x + 0.19, y - 0.02, top, 0.13, 0.95, cm, sides=5, tilt=(0, 0.42, 0))
        if br == "glacier":
            for j in range(6):
                a = j * math.pi / 3
                bipyramid("glacier", x + 0.36 * math.cos(a), y + 0.36 * math.sin(a), top - 0.16, 0.06, 0.4, cm, sides=5, tilt=(0.4 * -math.sin(a), 0.4 * math.cos(a), 0))
        if br == "shatter":
            for j in range(3):
                a = j * 2.094
                bipyramid("shatter", x + 0.12 * math.cos(a), y + 0.12 * math.sin(a), top + 0.55, 0.06, 0.55, cm, sides=4, tilt=(0.9 * -math.sin(a), 0.9 * math.cos(a), 0))
        lz = top + 0.6
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.34, location=(x, y, top))
        d = bpy.context.object
        d.scale = (1, 1, 0.8)
        bpy.ops.object.shade_smooth()
        assign(d, m.dome)
        orbs = [(0, 0)] if br != "cluster" else [(-0.13, -0.05), (0.13, -0.05), (0, 0.12)]
        for j, (ox, oy) in enumerate(orbs):
            sphere(f"ember{j}", x + ox, y + oy, top + 0.4, 0.16 if br != "cluster" else 0.11, m.ember)
        lz = top + 0.4
    light("POINT", (x, y, lz), (6 if dead else (55 if ready else 32)), col, size=0.25)
    if held:  # the held tower lifts a little ring of light under it
        polycurve("held", [(x + px, y + py) for px, py in hexring(0.62)], 0.12, 0.04, emit("held", "#ffffff", 10.0), cyclic=True)


def core(m, p, fin):
    x, y = p
    dead = fin == "loss"
    win = fin == "win"
    prism("dais", x, y, 0, 1.05, 0.22, m.plinth, rot=math.pi / 6, bevel=0.04)
    polycurve("dais-trim", [(x + px, y + py) for px, py in hexring(1.06)], 0.22, 0.03, m.trim if not dead else emit("dt", "#ff3b5c", 4), cyclic=True)
    prism("dais2", x, y, 0.22, 0.75, 0.16, m.plinth, rot=math.pi / 6, bevel=0.03)
    polycurve("dais2-trim", [(x + px, y + py) for px, py in hexring(0.76)], 0.38, 0.025, m.trim, cyclic=True)
    if not dead:
        bipyramid("core", x, y, 0.38, 0.42, 2.4, m.core, sides=6, waist=0.5)
    else:  # broken: a stump, and the top lying on the dais
        bipyramid("core-stump", x, y, 0.38, 0.42, 1.1, m.core, sides=6, waist=1.0)
        bipyramid("core-top", x + 0.55, y - 0.3, 0.55, 0.34, 1.5, m.core, sides=6, tilt=(0.3, 1.45, 0.4))
    for j, (ox, oy, hh, tl) in enumerate([(-0.5, 0.1, 1.2, 0.35), (0.5, 0.15, 1.35, -0.32), (-0.2, -0.45, 0.9, 0.25), (0.3, -0.45, 0.8, -0.3)]):
        bipyramid(f"core-s{j}", x + ox, y + oy, 0.3, 0.17, hh * (0.6 if dead else 1), m.core, sides=5, tilt=(tl * 0.6, tl, 0))
    if win:
        light("POINT", (x + 0.4, y - 1.7, 1.6), 320, hexrgb("#ffd23f"), size=0.5)
        for j, (rz, rr) in enumerate([(1.0, 1.25), (1.9, 0.95), (2.7, 0.7)]):
            torus(f"halo{j}", x, y, rz, rr, 0.03, m.spark)
        # gold motes rising round the core
        for j in range(26):
            a = j * 2.39996
            r = 0.7 + (j * 0.37) % 1.6
            ico(f"mote{j}", x + r * math.cos(a), y + r * math.sin(a), 0.6 + (j * 0.53) % 3.2, 0.045 + (j % 3) * 0.02, m.spark, sub=1)
    elif dead:
        light("POINT", (x, y - 0.9, 2.4), 400, hexrgb("#ff3b5c"), size=0.8)
        for j in range(5):  # smoke
            ico(f"smoke{j}", x - 0.1 + 0.08 * j, y + 0.05 * j, 1.6 + j * 0.45, 0.22 + j * 0.08, mat(f"smk{j}", hexrgb("#2a2238"), rough=1, alpha=1), sub=2)
    else:
        light("POINT", (x, y - 0.9, 3.2), 260, hexrgb("#b9a6ff"), size=0.8)


def portal(m, g, cam):
    x, y = g
    # face the camera's direction (around z only)
    ang = math.atan2(cam["loc"][0] - x, -(cam["loc"][1] - y))
    prism("portal-base", x, y, 0, 0.5, 0.12, m.plinth, rot=math.pi / 6, bevel=0.02)
    torus("portal", x, y, 0.82, 0.58, 0.08, m.portal, rot=(math.pi / 2, 0, ang))
    bpy.ops.mesh.primitive_circle_add(vertices=32, radius=0.54, fill_type="NGON", location=(x, y, 0.82), rotation=(math.pi / 2, 0, ang))
    assign(bpy.context.object, m.portal_in)
    light("POINT", (x, y - 0.4, 0.9), 60, hexrgb("#ff5ab0"), size=0.4)


def orb(m, e, i, cam):
    ty = e["ty"]
    r = {"g": 0.34, "r": 0.29, "a": 0.38, "f": 0.32, "s": 0.34}[ty]
    z = 1.35 if ty == "f" else r + 0.08
    x, y = e["x"], e["y"]
    sphere(f"orb{i}", x, y, z, r, m.orb[ty])
    sphere(f"orbc{i}", x, y, z, r * 0.55, m.orb[ty + "-core"], seg=16)
    # eyes on the camera side
    dx, dy, dz = cam["loc"][0] - x, cam["loc"][1] - y, cam["loc"][2] - z
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    fx, fy, fz = dx / L, dy / L, dz / L
    sx, sy = -fy, fx
    sl = math.hypot(sx, sy) or 1
    sx, sy = sx / sl, sy / sl
    for sgn in (-1, 1):
        sphere(f"eye{i}{sgn}", x + fx * r * 0.92 + sx * r * 0.33 * sgn, y + fy * r * 0.92 + sy * r * 0.33 * sgn, z + fz * r * 0.6 - 0.02, r * 0.14, m.eye, seg=10)
    if ty == "a":
        torus(f"band{i}", x, y, z + r * 0.25, r * 0.97, r * 0.16, m.band)
    if ty == "f":
        for sgn in (-1, 1):
            verts = [(0, 0, 0), (sgn * 0.55, 0.05, 0.22), (sgn * 0.45, 0.02, -0.12)]
            o = mesh_obj(f"wing{i}{sgn}", verts, [(0, 1, 2)], m.wing)
            o.location = (x + sgn * r * 0.6, y, z)
        # a faint shadow spot on the slab under the flyer
        bpy.ops.mesh.primitive_circle_add(vertices=24, radius=0.25, fill_type="NGON", location=(x, y, 0.02))
        assign(bpy.context.object, mat(f"fsh{i}", hexrgb("#000000"), rough=1))
    if ty == "s":
        ico(f"shield{i}", x, y, z, r * 1.45, m.shield, sub=1)
    if e.get("frozen"):
        ico(f"ice{i}", x, y, z, r * 1.6, m.ice, sub=1, rot=(0.4, 0.2, i))


def _blur(a, r):
    """Three box-blur passes along both axes (close to a gaussian); a is H x W x C."""
    import numpy as np
    for _ in range(3):
        for ax in (0, 1):
            c = np.cumsum(np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(3)], mode="edge"), axis=ax)
            hi = np.take(c, range(2 * r + 1, c.shape[ax]), axis=ax)
            lo = np.take(c, range(0, c.shape[ax] - 2 * r - 1), axis=ax)
            a = (hi - lo) / (2 * r + 1)
    return a


def bloom(path, fmt, quality, strength=0.55, thr=0.55):
    """A soft glow round the bright, lit parts (the crystals, the road, the orbs' cores), done in numpy after the render,
    the way the app's three.js build would add an UnrealBloom pass. Deterministic."""
    import numpy as np
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    a = px.reshape(h, w, 4)[:, :, :3]
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    bright = a * (np.clip((lum - thr) / (1 - thr), 0, 1) ** 1.5)[:, :, None]
    k = 4
    hh, ww = h // k * k, w // k * k
    small = bright[:hh, :ww].reshape(hh // k, k, ww // k, k, 3).mean(axis=(1, 3))
    glow = 0.6 * _blur(small, 2) + 0.4 * _blur(small, 7)
    up = np.repeat(np.repeat(glow, k, axis=0), k, axis=1)
    up = _blur(up, 2)
    full = np.zeros_like(a)
    full[:hh, :ww] = up
    a = 1 - (1 - np.clip(a, 0, 1)) * (1 - np.clip(full * strength * 2.2, 0, 1))  # screen blend
    out = px.reshape(h, w, 4)
    out[:, :, :3] = a
    img.pixels.foreach_set(out.ravel())
    img.file_format = fmt
    img.save(filepath=path, quality=quality)
    bpy.data.images.remove(img)


def hide_lights():
    """Lights light the scene but are never seen by the camera (an area light seen edge-on reads as a bright bar)."""
    for o in bpy.data.objects:
        if o.type == "LIGHT":
            o.visible_camera = False


def main():
    a = args()
    phones = [int(s) for s in (a["sizes"] or ["375", "390"])]
    samples, scale = (10, 1.0) if a["draft"] else (48, 2)
    if a["clip"]:
        w, h = sizes_for("clip", 390)
        jobs = [["clip", i / FPS, w, h] for i in range(FPS * CLIP_SECS)]
        if a["states"]:  # --states 0,40,80 renders just those frame numbers (a check)
            jobs = [jobs[int(i)] for i in a["states"]]
        for sc, job in zip(scenes(jobs), jobs):
            done = os.path.join(GALLERY, ".cache", "3d", GAME, "clip", f"f{int(round(job[1] * FPS)):04d}.jpg")
            if os.path.exists(done) and not a["draft"] and "--force" not in sys.argv:
                continue  # resume: a long clip render can be restarted and only draws the missing frames
            build(sc)
            hide_lights()
            out = render_clip_frame(GAME, int(round(job[1] * FPS)), w, h, samples=6 if a["draft"] else 10, scale=1.0 if a["draft"] else 1.5)
            bloom(out, "JPEG", 88)
            print(out, flush=True)
        return
    states = a["states"] or STATES
    jobs = []
    for st in states:
        for ph in phones:
            w, h = sizes_for(st, ph)
            jobs.append([st, 99, w, h])
    for sc, job in zip(scenes(jobs), jobs):
        build(sc)
        hide_lights()
        out = render_still(GAME, job[0], job[2], job[3], samples=samples, scale=scale)
        bloom(out, "WEBP", 86)
        print(out, flush=True)


if __name__ == "__main__":
    main()
