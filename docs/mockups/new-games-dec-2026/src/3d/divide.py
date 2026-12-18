"""The Divide (Joulz arcade), round 4 look round: the field's two materials rendered once in Blender's Cycles.

The Divide's board changes every frame (the wire, the sparks, the claim front), so it is not rendered per state. Instead
three still PLATES are rendered per field size, seen straight down through an orthographic camera (1 px of the field = 1 px of
the plate, so every tile sits exactly on its cell: arcade bounds rule), and the page stacks them:
    open   the open field: bevelled tiles of smoked glass over a dark substrate whose faint ghost circuitry shows through,
           under a soft key light from the top left (falloff to the bottom right), a cool fill and a window-like sheen
    claim  your land: one raised slab of brushed gold with the cell lines etched in and the circuit traces standing proud and
           glowing; the page shows it only through the claimed cells (an SVG clip of the land you hold)
    rim    the open tiles lit only from the horizon: black tops, bright bevels. The page tints it and lets it through soft
           masks round your spark, the sparks, the wire and the claim front, so their light falls on the tiles' edges
The grid and traces come from the page's 3D-SCENE block (src/pages/divide.js), run through node. In the app the 3D engine
would draw the same tiles live with three.js (docs/three-engine.md); the plates stand for that.

    /path/to/bpyvenv/bin/python docs/mockups/new-games-dec-2026/src/3d/divide.py [--states open,claim,rim] [--sizes 359x537] [--draft]
"""
import json
import math
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402

from common import GALLERY, args, light, reset, set_world_color  # noqa: E402

GAME = "divide"
PAGE = os.path.join(GALLERY, "src", "pages", "divide.js")
U = 100.0  # px per Blender unit


def scene_data():
    src = open(PAGE, encoding="utf8").read()
    block = src[src.index("// ==3D-SCENE=="):src.index("// ==END 3D-SCENE==")]
    js = block + "\nprocess.stdout.write(JSON.stringify({ TILE: DV3.TILE, sizes: DV3.SIZES.map(([w, h]) => { const g = DV3.geom(w, h); return { g, pcb: DV3.pcb(g) }; }) }));"
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


def P(x, y, z=0.0):
    return (x / U, -y / U, z / U)


# ───────── meshes ─────────
def mesh_obj(name, verts, faces, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    if smooth:
        me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def tile_template(tw, th, hz, bev):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= tw / U
        v.co.y *= th / U
        v.co.z = (v.co.z + 0.5) * hz / U
    top_edges = [e for e in bm.edges if all(v.co.z > 0.5 * hz / U for v in e.verts) or abs(e.verts[0].co.z - e.verts[1].co.z) > 1e-6]
    bmesh.ops.bevel(bm, geom=top_edges, offset=bev / U, segments=4, profile=0.5, affect="EDGES", clamp_overlap=True)
    verts = [tuple(v.co) for v in bm.verts]
    faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return verts, faces


def tiles(name, g, T, height):
    tv, tf = tile_template(g["cw"] - T["gap"], g["ch"] - T["gap"], height, T["bevel"])
    verts, faces = [], []
    for r in range(g["rows"]):
        for c in range(20):
            ox, oy = (c + 0.5) * g["cw"] / U, -(r + 0.5) * g["ch"] / U
            base = len(verts)
            verts.extend((x + ox, y + oy, z) for x, y, z in tv)
            faces.extend([i + base for i in f] for f in tf)
    return mesh_obj(name, verts, faces)


def strips(name, lines, width, z0, z1):
    """Raised boxes along polylines (px), width px, from z0 to z1 px; square joints are covered by the pads."""
    verts, faces = [], []
    for line in lines:
        for (ax, ay), (bx, by) in zip(line, line[1:]):
            L = math.hypot(bx - ax, by - ay)
            if L < 1e-6:
                continue
            dx, dy = (bx - ax) / L, (by - ay) / L
            ax, ay, bx, by = ax - dx * width / 2, ay - dy * width / 2, bx + dx * width / 2, by + dy * width / 2
            px, py = -dy * width / 2, dx * width / 2
            q = [(ax + px, ay + py), (bx + px, by + py), (bx - px, by - py), (ax - px, ay - py)]
            base = len(verts)
            for z in (z0, z1):
                verts.extend(P(x, y, z) for x, y in q)
            faces.extend([[base + 4, base + 5, base + 6, base + 7], [base, base + 1, base + 5, base + 4], [base + 1, base + 2, base + 6, base + 5],
                          [base + 2, base + 3, base + 7, base + 6], [base + 3, base, base + 4, base + 7]])
    return mesh_obj(name, verts, faces)


def discs(name, pts, r, z0, z1, n=20):
    verts, faces = [], []
    for x, y in pts:
        base = len(verts)
        for z in (z0, z1):
            verts.extend(P(x + r * math.cos(2 * math.pi * i / n), y + r * math.sin(2 * math.pi * i / n), z) for i in range(n))
        faces.append([base + n + i for i in range(n)])
        faces.extend([base + i, base + (i + 1) % n, base + n + (i + 1) % n, base + n + i] for i in range(n))
    return mesh_obj(name, verts, faces, smooth=False)


def box(name, x0, y0, x1, y1, z0, z1):
    v = [P(x, y, z) for z in (z0, z1) for x, y in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))]
    f = [[4, 5, 6, 7], [0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
    return mesh_obj(name, v, f)


# ───────── materials ─────────
def nmat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    return m, nt.nodes, nt.links, nt.nodes["Principled BSDF"]


def put(ob, m):
    ob.data.materials.clear()
    ob.data.materials.append(m)
    return ob


def noise(nodes, links, scale, detail=4.0, rough=0.55):
    tc = nodes.new("ShaderNodeTexCoord")
    nz = nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = detail
    nz.inputs["Roughness"].default_value = rough
    links.new(tc.outputs["Object"], nz.inputs["Vector"])
    return nz


def ramp(nodes, links, src, a, b, ca, cb):
    r = nodes.new("ShaderNodeValToRGB")
    r.color_ramp.elements[0].position = a
    r.color_ramp.elements[0].color = (*ca, 1)
    r.color_ramp.elements[1].position = b
    r.color_ramp.elements[1].color = (*cb, 1)
    links.new(src, r.inputs["Fac"])
    return r


def glass_mat():
    """Smoked glass: dark tint, a hint of cloud in the roughness so the sheen breaks up a little."""
    m, nodes, links, b = nmat("smoked")
    b.inputs["Base Color"].default_value = (0.30, 0.36, 0.52, 1)
    b.inputs["Transmission Weight"].default_value = 1.0
    b.inputs["IOR"].default_value = 1.5
    nz = noise(nodes, links, 9.0)
    rr = ramp(nodes, links, nz.outputs["Fac"], 0.35, 0.7, (0.03, 0.03, 0.03), (0.12, 0.12, 0.12))
    links.new(rr.outputs["Color"], b.inputs["Roughness"])
    return m


def substrate_mat():
    m, nodes, links, b = nmat("substrate")
    b.inputs["Base Color"].default_value = (0.004, 0.006, 0.014, 1)
    b.inputs["Roughness"].default_value = 0.7
    return m


def ghost_mat():
    m, nodes, links, b = nmat("ghost")
    b.inputs["Base Color"].default_value = (0.02, 0.03, 0.06, 1)
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Emission Color"].default_value = (0.30, 0.48, 1.0, 1)
    b.inputs["Emission Strength"].default_value = 0.16
    return m


def gold_slab_mat(g):
    """Brushed gold with the cell lines etched in (darker, rougher grooves on every cell edge)."""
    m, nodes, links, b = nmat("goldslab")
    b.inputs["Metallic"].default_value = 1.0
    geo = nodes.new("ShaderNodeNewGeometry")
    sep = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geo.outputs["Position"], sep.inputs[0])
    acc = None
    for ax, size, sign in (("X", g["cw"] / U, 1), ("Y", g["ch"] / U, -1)):
        mul = nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = sign / size
        links.new(sep.outputs[ax], mul.inputs[0])
        fr = nodes.new("ShaderNodeMath"); fr.operation = "FRACT"
        links.new(mul.outputs[0], fr.inputs[0])
        sub = nodes.new("ShaderNodeMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = 0.5
        links.new(fr.outputs[0], sub.inputs[0])
        ab = nodes.new("ShaderNodeMath"); ab.operation = "ABSOLUTE"
        links.new(sub.outputs[0], ab.inputs[0])
        # 1 within ~1.3 px of a cell edge, soft over 0.6 px
        sm = nodes.new("ShaderNodeMapRange"); sm.interpolation_type = "SMOOTHSTEP"
        sm.inputs["From Min"].default_value = 0.5 - 1.6 / (size * U)
        sm.inputs["From Max"].default_value = 0.5 - 0.9 / (size * U)
        links.new(ab.outputs[0], sm.inputs["Value"])
        if acc is None:
            acc = sm
        else:
            mx = nodes.new("ShaderNodeMath"); mx.operation = "MAXIMUM"
            links.new(acc.outputs[0], mx.inputs[0]); links.new(sm.outputs[0], mx.inputs[1])
            acc = mx
    # brushed: a stretched noise along x
    tc = nodes.new("ShaderNodeTexCoord")
    mp = nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (2.0, 60.0, 1.0)
    links.new(tc.outputs["Object"], mp.inputs["Vector"])
    nz = nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 6.0; nz.inputs["Detail"].default_value = 6.0
    links.new(mp.outputs["Vector"], nz.inputs["Vector"])
    base = ramp(nodes, links, nz.outputs["Fac"], 0.3, 0.75, (0.72, 0.36, 0.07), (0.96, 0.58, 0.17))
    mixc = nodes.new("ShaderNodeMix"); mixc.data_type = "RGBA"
    links.new(acc.outputs[0], mixc.inputs["Factor"])
    links.new(base.outputs["Color"], mixc.inputs[6])
    mixc.inputs[7].default_value = (0.16, 0.09, 0.03, 1)
    links.new(mixc.outputs[2], b.inputs["Base Color"])
    rough = ramp(nodes, links, nz.outputs["Fac"], 0.3, 0.75, (0.26, 0.26, 0.26), (0.36, 0.36, 0.36))
    mixr = nodes.new("ShaderNodeMix"); mixr.data_type = "FLOAT"
    links.new(acc.outputs[0], mixr.inputs["Factor"])
    rsep = nodes.new("ShaderNodeSeparateColor")
    links.new(rough.outputs["Color"], rsep.inputs[0])
    links.new(rsep.outputs[0], mixr.inputs[2])
    mixr.inputs[3].default_value = 0.7
    links.new(mixr.outputs[0], b.inputs["Roughness"])
    return m


def trace_mat():
    m, nodes, links, b = nmat("trace")
    b.inputs["Base Color"].default_value = (1.0, 0.76, 0.36, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Roughness"].default_value = 0.14
    b.inputs["Emission Color"].default_value = (1.0, 0.74, 0.36, 1)
    b.inputs["Emission Strength"].default_value = 1.3
    return m


def pad_hole_mat():
    m, nodes, links, b = nmat("padhole")
    b.inputs["Base Color"].default_value = (0.05, 0.03, 0.01, 1)
    b.inputs["Roughness"].default_value = 0.4
    return m


def rim_tile_mat():
    m, nodes, links, b = nmat("rimtile")
    b.inputs["Base Color"].default_value = (0.0, 0.0, 0.0, 1)
    b.inputs["Metallic"].default_value = 1.0
    b.inputs["Base Color"].default_value = (0.9, 0.9, 0.9, 1)
    b.inputs["Roughness"].default_value = 0.22
    return m


def black_mat():
    m, nodes, links, b = nmat("black")
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Roughness"].default_value = 1.0
    b.inputs["Specular IOR Level"].default_value = 0.0
    return m


def emitter(name, quad, z, color, strength, shape=None):
    """A camera-invisible glowing panel above the board (quad: four px corners): the gold and the glass reflect it.
    shape: None (even), ("band", nx, ny, c, sigma) a soft diagonal band (px; strength peaks where x nx + y ny = c), or
    ("spot", x, y, R) a soft pool that falls off to nothing at R px from (x, y)."""
    ob = mesh_obj(name, [P(x, y, z) for x, y in quad], [[0, 1, 2, 3]])
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    if shape:
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(geo.outputs["Position"], sep.inputs[0])

        def op(o, a, b=None):
            n = nt.nodes.new("ShaderNodeMath"); n.operation = o
            for i, v in enumerate((a, b)):
                if v is None:
                    continue
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    nt.links.new(v, n.inputs[i])
            return n.outputs[0]
        X = op("MULTIPLY", sep.outputs["X"], U)
        Y = op("MULTIPLY", sep.outputs["Y"], -U)
        if shape[0] == "band":
            _, nx, ny, c, sig = shape
            v = op("DIVIDE", op("SUBTRACT", op("ADD", op("MULTIPLY", X, nx), op("MULTIPLY", Y, ny)), c), sig)
            f = op("EXPONENT", op("MULTIPLY", op("MULTIPLY", v, v), -1.0))
        else:
            _, cx, cy, R = shape
            dx, dy = op("SUBTRACT", X, cx), op("SUBTRACT", Y, cy)
            d = op("SQRT", op("ADD", op("MULTIPLY", dx, dx), op("MULTIPLY", dy, dy)))
            k = op("MAXIMUM", op("SUBTRACT", 1.0, op("DIVIDE", d, R)), 0.0)
            f = op("MULTIPLY", k, k)
        nt.links.new(op("MULTIPLY", f, strength), em.inputs["Strength"])
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(em.outputs[0], out.inputs[0])
    put(ob, m)
    ob.visible_camera = False
    ob.visible_shadow = False
    ob.visible_diffuse = False
    return ob


def band(W, H, v0, v1, slope=0.45):
    """A diagonal band across the board, from v0 to v1 (fractions of the height at the left edge), falling to the right."""
    return [(-W * 0.3, H * v0 - W * 0.3 * slope), (W * 1.3, H * v0 + W * 1.3 * slope), (W * 1.3, H * v1 + W * 1.3 * slope), (-W * 0.3, H * v1 - W * 0.3 * slope)]


def horizon_world():
    """For the rim plate: black overhead, bright towards the horizon, so only the tiles' bevels catch light."""
    w = bpy.context.scene.world
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.6
    mr.inputs["From Max"].default_value = 0.05
    mr.inputs["To Min"].default_value = 0.0
    mr.inputs["To Max"].default_value = 3.0
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    bg = nt.nodes.new("ShaderNodeBackground")
    nt.links.new(mr.outputs[0], bg.inputs["Strength"])
    bg.inputs["Color"].default_value = (1, 1, 1, 1)
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs[0], out.inputs[0])


def studio_world(color, top, horizon, key=(-0.72, 0.69)):
    """A dark studio: a dim overhead, a brighter band towards the horizon that is strongest from the key side (top left), so
    the bevels facing the key catch a soft light and the far ones stay dark."""
    w = bpy.context.scene.world
    nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    hz = nt.nodes.new("ShaderNodeMapRange")
    hz.inputs["From Min"].default_value = 0.75
    hz.inputs["From Max"].default_value = 0.1
    nt.links.new(sep.outputs["Z"], hz.inputs["Value"])
    dot = nt.nodes.new("ShaderNodeVectorMath"); dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = (key[0], key[1], 0)
    nt.links.new(tc.outputs["Generated"], dot.inputs[0])
    side = nt.nodes.new("ShaderNodeMapRange")
    side.inputs["From Min"].default_value = -0.4
    side.inputs["From Max"].default_value = 0.9
    side.inputs["To Min"].default_value = 0.12
    nt.links.new(dot.outputs["Value"], side.inputs["Value"])
    m1 = nt.nodes.new("ShaderNodeMath"); m1.operation = "MULTIPLY"
    nt.links.new(hz.outputs[0], m1.inputs[0]); nt.links.new(side.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new("ShaderNodeMath"); m2.operation = "MULTIPLY_ADD"
    nt.links.new(m1.outputs[0], m2.inputs[0]); m2.inputs[1].default_value = horizon; m2.inputs[2].default_value = top
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (*color, 1)
    nt.links.new(m2.outputs[0], bg.inputs["Strength"])
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs[0], out.inputs[0])


# ───────── the plates ─────────
def ortho_camera(g):
    bpy.ops.object.camera_add(location=(g["w"] / 2 / U, -g["h"] / 2 / U, 6.0), rotation=(0, 0, 0))
    cam = bpy.context.object
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(g["w"], g["h"]) / U
    cam.data.sensor_fit = "AUTO"
    cam.data.clip_end = 20
    bpy.context.scene.camera = cam


def key_lights(g, k=1.0):
    W, H = g["w"] / U, g["h"] / U
    key = light("AREA", (-0.6 * W, 0.35 * H, 2.4), 260 * k * (W * H) / 2.0, (1.0, 0.93, 0.82), size=2.2)
    key.data.shape = "DISK"
    from mathutils import Vector
    d = Vector((0.45 * W, -0.42 * H, 0)) - key.location
    key.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    fill = light("AREA", (1.5 * W, -1.4 * H, 1.2), 70 * k * (W * H) / 2.0, (0.45, 0.62, 1.0), size=2.5)
    d = Vector((0.5 * W, -0.5 * H, 0)) - fill.location
    fill.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def build(kind, g, pcb, T):
    reset()
    sc = bpy.context.scene
    ortho_camera(g)
    W, H = g["w"], g["h"]
    if kind == "open":
        studio_world((0.55, 0.68, 1.0), 0.006, 14.0)
        put(box("floor", -40, -40, W + 40, H + 40, -2, 0), substrate_mat())
        put(strips("ghost", pcb["lines"], 1.4, 0, 0.4), ghost_mat())
        put(discs("ghostpads", pcb["pads"], 2.4, 0, 0.4), ghost_mat())
        put(tiles("tiles", g, T, T["height"]), glass_mat())
        key_lights(g)
        # the sheen: two long soft windows above, on a diagonal, that the glass tops reflect
        n = (-0.41, 0.91)  # the sheen's diagonal, falling to the right
        full = [(-W, -H), (2 * W, -H), (2 * W, 2 * H), (-W, 2 * H)]
        emitter("sheen", full, 300, (0.75, 0.84, 1.0), 2.6, ("band", n[0], n[1], 0.2 * H, 0.06 * H))
        emitter("sheen2", full, 301, (0.75, 0.84, 1.0), 1.2, ("band", n[0], n[1], 0.33 * H, 0.018 * H))
    elif kind == "claim":
        studio_world((1.0, 0.86, 0.66), 0.01, 1.5)
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"
        put(box("slab", -40, -40, W + 40, H + 40, -2, T["claimH"]), gold_slab_mat(g))
        z = T["claimH"]
        put(strips("traces", pcb["lines"], 2.6, z, z + 1.4), trace_mat())
        put(discs("pads", pcb["pads"], 2.9, z, z + 1.8), trace_mat())
        put(discs("padholes", pcb["pads"], 1.2, z + 1.8, z + 1.9), pad_hole_mat())
        put(discs("vias", pcb["vias"], 2.1, z, z + 2.0), trace_mat())
        key_lights(g, 0.8)
        # a broad warm ceiling the gold reflects, brighter towards the top left (two panels), so the land shines with falloff
        full = [(-W, -H), (2 * W, -H), (2 * W, 2 * H), (-W, 2 * H)]
        emitter("ceilA", full, 300, (1.0, 0.86, 0.62), 1.7, ("spot", W * 0.1, H * 0.05, 1.25 * math.hypot(W, H)))
        emitter("ceilB", full, 301, (1.0, 0.92, 0.8), 1.4, ("band", -0.41, 0.91, 0.3 * H, 0.09 * H))
    else:  # rim
        horizon_world()
        sc.view_settings.view_transform = "Standard"
        sc.view_settings.look = "None"
        put(box("floor", -40, -40, W + 40, H + 40, -2, 0), black_mat())
        put(tiles("tiles", g, T, T["height"]), rim_tile_mat())
    return sc


def render(kind, g, samples, scale):
    sc = bpy.context.scene
    sc.render.resolution_x = int(round(g["w"] * scale))
    sc.render.resolution_y = int(round(g["h"] * scale))
    sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.cycles.max_bounces = 8
    sc.cycles.transmission_bounces = 8
    sc.cycles.sample_clamp_indirect = 1.5
    sc.cycles.blur_glossy = 1.0
    sc.render.image_settings.file_format = "WEBP"
    sc.render.image_settings.quality = 84 if kind != "rim" else 80
    out = os.path.join(GALLERY, "assets", "3d", GAME, f"{kind}-{int(g['w'])}x{int(g['h'])}.webp")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print("wrote", out, flush=True)


def main():
    a = args()
    if "--samples" in sys.argv:
        a["samples"] = int(sys.argv[sys.argv.index("--samples") + 1])
    data = scene_data()
    kinds = a["states"] or ["open", "claim", "rim"]
    for s in data["sizes"]:
        g = s["g"]
        if a["sizes"] and f"{int(g['w'])}x{int(g['h'])}" not in a["sizes"]:
            continue
        for kind in kinds:
            build(kind, g, s["pcb"], data["TILE"])
            render(kind, g, a.get("samples") or (12 if a["draft"] else 48), 1 if a["draft"] else 2)


main()
