"""The identity cosmetics of the second pass (docs/design/cosmetics-redraws/ART-DIRECTION.md), rendered in Blender:

  nc.<name>       name colours: the material itself, a polished bar of it seen straight on (512 x 128); the name's
                  letters are filled with it (background-clip: text), so every name is cut from real chrome, lacquer
                  or anodised metal, with the dark edge every name keeps
  fin.<name>      avatar finishes: a sphere of the material (a matcap, 300 x 300); the avatar's main shapes take it as
                  their paint, so the shading of a real object of that material falls across them
  acc.bolt2       the Neon Bolt accessory: a glass bolt with a lit core
  emote2.*        the reaction packs' objects and plates, at 3x each emote's own size
  cel2.*          the celebrations' stages (720 x 450, 3x the 240 x 150 scene)
  tile2.circuit   the Circuit Trace tile: a real circuit board (270 x 270)

  python identity_cosmetics.py [group …]   groups: names finishes accessory emotes celebrations tile
"""
import math
import os
import sys

import bpy
import bmesh  # noqa: E402 (available once bpy is loaded)
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib  # noqa: E402

SAMPLES = int(os.environ.get("SAMPLES", 128))
GOLD = (1.0, 0.74, 0.34)
NAVY = (0.012, 0.022, 0.07)
PINK, CYAN = (1.0, 0.24, 0.8), (0.13, 0.9, 1.0)
LOG = []


CHROME_ENV = [(0.0, 0.12), (0.3, 0.55), (0.47, 0.42), (0.5, 0.05), (0.53, 2.4), (0.62, 0.95), (0.85, 1.15), (1.0, 1.5)]


def studio(top=0.3, band=2.4, floor=0.04, tint=(1.0, 0.97, 0.92), stops=None):
    """A dark studio with a bright horizon band (what polished things reflect), or `stops` (position, level)."""
    w = lib.world((0, 0, 0), 1.0)
    nt = w.node_tree
    bg = nt.nodes["Background"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    stops = stops or [(0.0, floor), (0.48, floor), (0.56, band), (0.63, 0.12), (0.8, 0.05), (1.0, top)]
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = stops[0][0], tuple(stops[0][1] * t for t in tint) + (1,)
    el[1].position, el[1].color = stops[-1][0], tuple(stops[-1][1] * t for t in tint) + (1,)
    for pos, v in stops[1:-1]:
        el.new(pos).color = tuple(v * t for t in tint) + (1,)
    nt.links.new(coord.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], bg.inputs[0])


def nodes(m):
    return m.node_tree, m.node_tree.nodes["Principled BSDF"]


def mat_chrome():
    return lib.material("chrome", base=(0.96, 0.97, 0.99), metallic=1.0, roughness=0.04)


def mat_candy(colour):
    """Candy lacquer: a metallic flake base under a thick clear coat."""
    m = lib.material(f"candy{colour}", base=colour, metallic=0.75, roughness=0.32, coat=1.0)
    nt, b = nodes(m)
    b.inputs["Coat Roughness"].default_value = 0.03
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 600
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def mat_anodised(colour):
    return lib.material(f"anod{colour}", base=colour, metallic=1.0, roughness=0.18)


def mat_carbon():
    """Woven carbon fibre (a two-direction weave) under a clear coat."""
    m = lib.material("carbon", base=(0.03, 0.03, 0.035), metallic=0.3, roughness=0.42, coat=1.0)
    nt, b = nodes(m)
    b.inputs["Coat Roughness"].default_value = 0.02
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (9, 9, 9)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], mp.inputs[0])
    nt.links.new(mp.outputs[0], sep.inputs[0])

    def math_(op, a, b_=None, v=None):
        n = nt.nodes.new("ShaderNodeMath")
        n.operation = op
        nt.links.new(a, n.inputs[0])
        if b_ is not None:
            nt.links.new(b_, n.inputs[1])
        if v is not None:
            n.inputs[1].default_value = v
        return n.outputs[0]

    cx = math_("FLOOR", sep.outputs["X"])
    cz = math_("FLOOR", sep.outputs["Z"])
    par = math_("MODULO", math_("ADD", cx, cz), v=2)
    fx = math_("SINE", math_("MULTIPLY", sep.outputs["X"], v=math.pi))
    fz = math_("SINE", math_("MULTIPLY", sep.outputs["Z"], v=math.pi))
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "FLOAT"
    nt.links.new(par, mix.inputs["Factor"])
    nt.links.new(math_("ABSOLUTE", fx), mix.inputs["A"])
    nt.links.new(math_("ABSOLUTE", fz), mix.inputs["B"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.012, 0.012, 0.016, 1)
    ramp.color_ramp.elements[1].color = (0.13, 0.135, 0.15, 1)
    nt.links.new(mix.outputs["Result"], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.4
    nt.links.new(mix.outputs["Result"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def mat_holo():
    """Holographic foil: polished silver whose colour runs through the spectrum with the viewing angle and a drifting
    grain (the foil's diffraction), under a thin clear coat."""
    m = lib.material("holo", base=(0.92, 0.94, 0.98), metallic=1.0, roughness=0.1, coat=0.6)
    nt, b = nodes(m)
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.6
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 9.0
    noise.inputs["Distortion"].default_value = 2.0
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "MULTIPLY_ADD"
    add.inputs[1].default_value = 1.4
    nt.links.new(lw.outputs["Facing"], add.inputs[0])
    nt.links.new(noise.outputs["Fac"], add.inputs[2])
    fr = nt.nodes.new("ShaderNodeMath")
    fr.operation = "FRACT"
    nt.links.new(add.outputs[0], fr.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    el = ramp.color_ramp.elements
    cols = [(0.55, 0.95, 1.0), (0.75, 0.6, 1.0), (1.0, 0.6, 0.9), (1.0, 0.9, 0.55), (0.6, 1.0, 0.8), (0.55, 0.95, 1.0)]
    el[0].color = (*cols[0], 1)
    el[1].color = (*cols[-1], 1)
    for i, c in enumerate(cols[1:-1], 1):
        el.new(i / (len(cols) - 1)).color = (*c, 1)
    nt.links.new(fr.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs["Base Color"])
    return m


def mat_glass(colour=(1, 1, 1)):
    return lib.material(f"glass{colour}", base=colour, roughness=0.0, transmission=1.0, ior=1.5)


def mat_enamel(colour, rough=0.12):
    return lib.material(f"enamel{colour}", base=colour, roughness=rough, coat=1.0)


def lift(floor, saturate=1.0):
    """Levels in HSV: the darkest value raised to `floor` (a name's letters never go dark), hue and saturation kept
    (times `saturate`), highlights kept."""
    def post(img):
        hsv = np.asarray(img.convert("RGB").convert("HSV")).astype(np.float32) / 255
        hsv[..., 2] = floor + (1 - floor) * hsv[..., 2]
        hsv[..., 1] = np.clip(hsv[..., 1] * saturate, 0, 1)
        return Image.fromarray((hsv * 255).astype(np.uint8), "HSV").convert("RGB")
    return post


def go(name, w, h, build, transparent=True, samples=SAMPLES, quality=86, view="AgX", post=None):
    s = lib.reset(w, h, samples=samples, transparent=transparent)
    if view == "Standard":
        s.view_settings.view_transform = "Standard"
    build(s)
    png = os.path.join(lib.TMP, f"{name}.png")
    secs = lib.render(png)
    img = Image.open(png)
    img = img.convert("RGBA") if transparent else img.convert("RGB")
    if post:
        img = post(img)
    _, size = lib.save_webp(img, name, quality=quality)
    LOG.append((name, secs, size))
    print(f"{name}: {secs:.1f} s, {size / 1024:.1f} KB")


# ------------------------------------------------------------------ name colours (512 x 128 bars)

def name_bar(material):
    def build(s):
        studio(stops=CHROME_ENV, tint=(0.95, 0.97, 1.0))
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=1.25, depth=20, location=(0, 0, 0), rotation=(0, math.pi / 2, 0))
        bpy.ops.object.shade_smooth()
        bpy.context.object.data.materials.append(material())
        lib.area_light((-4, -6, 8), (0, 0, 0), 900, 6, (1, 0.97, 0.92))
        lib.camera((0, -12, 0.0), (0, 0, 0), ortho_scale=8.0)
    return build


NAMES = {
    "chrome": mat_chrome,
    "neon-pink": lambda: mat_candy((1.0, 0.22, 0.7)),
    "neon-cyan": lambda: mat_candy((0.05, 0.75, 0.95)),
    "neon-red": lambda: mat_candy((0.95, 0.08, 0.12)),
    "electric-orange": lambda: mat_anodised((1.0, 0.42, 0.06)),
}


def names():
    for n, m in NAMES.items():
        go(f"nc.{n}", 512, 128, name_bar(m), transparent=False, samples=64, quality=84, post=lift(0.42, 1.0) if n == "chrome" else lift(0.48, 1.25))


# ------------------------------------------------------------------ finishes (matcaps, 300 x 300)

def matcap(material):
    def build(s):
        studio(stops=CHROME_ENV, tint=(0.95, 0.97, 1.0))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.0)
        bpy.ops.object.shade_smooth()
        bpy.context.object.data.materials.append(material())
        lib.area_light((-3, -4, 4), (0, 0, 0), 500, 3, (1, 0.97, 0.92))
        lib.area_light((4, -2, -1), (0, 0, 0), 120, 2, (0.75, 0.85, 1.0))
        lib.camera((0, -10, 0), (0, 0, 0), ortho_scale=2.0)
    return build


def glass_tube_sheen(s):
    """Neon Glow: what a glass tube adds over the player's own colour: only its reflections, on a black sphere."""
    studio(top=0.6, band=3.2)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=1.0)
    bpy.ops.object.shade_smooth()
    m = lib.material("sheen", base=(0, 0, 0), roughness=0.03, metallic=0.0, coat=1.0)
    bpy.context.object.data.materials.append(m)
    lib.area_light((-3, -4, 4), (0, 0, 0), 600, 2, (1, 1, 1))
    lib.camera((0, -10, 0), (0, 0, 0), ortho_scale=2.0)


def finishes():
    go("fin.chrome", 300, 300, matcap(mat_chrome), transparent=False, quality=84, post=lift(0.2))
    go("fin.carbon", 300, 300, matcap(mat_carbon), transparent=False, quality=84)
    go("fin.holographic", 300, 300, matcap(mat_holo), transparent=False, quality=84, post=lift(0.3, 2.2))
    go("fin.neon-glow", 300, 300, glass_tube_sheen, transparent=False, quality=84)


# ------------------------------------------------------------------ the bolt (accessory and Zap)

BOLT = [(-0.075, 1.0), (0.425, 1.0), (0.075, 0.2), (0.425, 0.2), (-0.325, -1.0), (-0.075, -0.1), (-0.425, -0.1)]


def bolt_obj(scale, depth, bevel, mat):
    bm = bmesh.new()
    vs = [bm.verts.new((x * scale, -depth / 2, y * scale)) for x, y in BOLT]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("bolt")
    bm.to_mesh(me)
    o = bpy.data.objects.new("bolt", me)
    bpy.context.scene.collection.objects.link(o)
    b = o.modifiers.new("bevel", "BEVEL")
    b.width = bevel
    b.segments = 4
    o.data.materials.append(mat)
    return o


def glass_bolt(core_colour, glass_tint):
    def build(s):
        studio(stops=CHROME_ENV, tint=(0.95, 0.97, 1.0))
        o = bolt_obj(1.0, 0.36, 0.07, mat_glass(glass_tint))
        o.rotation_euler = (0, 0, math.radians(-24))
        core = bolt_obj(0.62, 0.1, 0.03, lib.emission_material("core", core_colour, 9))
        core.rotation_euler = (0, 0, math.radians(-24))
        lib.area_light((-3, -4, 4), (0, 0, 0), 500, 2.5, (1, 0.97, 0.92))
        l = bpy.data.lights.new("in", "POINT")
        l.energy = 120
        l.color = core_colour
        lo = bpy.data.objects.new("in", l)
        bpy.context.scene.collection.objects.link(lo)
        lib.camera((3.5, -9, 1.5), (0, 0, 0), ortho_scale=2.15)
    return build


def accessory():
    go("acc.bolt2", 120, 120, glass_bolt((0.2, 0.92, 1.0), (0.85, 0.97, 1.0)), view="Standard")


# ------------------------------------------------------------------ emotes

def rounded_box(size, bevel, loc=(0, 0, 0), segments=6):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    m = o.modifiers.new("b", "BEVEL")
    m.width, m.segments = bevel, segments
    return o


def plate(w, h, colour, kind):
    """A plate seen straight on, a little from above: a ceramic bubble, a key cap, a sign box, a gold plaque."""
    def build(s):
        studio(top=0.45, band=2.2)
        aspect = w / h
        hw, hh = 0.9 * aspect, 0.86
        if kind == "bubble":
            mat = mat_enamel(colour, 0.18)
            o = rounded_box((hw * 2 - 0.1, 0.4, (hh - 0.2) * 2), 0.36, loc=(0, 0, 0.12), segments=8)
            o.data.materials.append(mat)
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.24, radius2=0.02, depth=0.5, location=(-hw + 0.6, 0, -hh + 0.06), rotation=(0, math.radians(200), 0))
            t = bpy.context.object
            t.data.materials.append(mat)
            bpy.ops.object.shade_smooth()
        elif kind == "key":
            o = rounded_box((hw * 2 - 0.05, 0.5, hh * 2 - 0.05), 0.24)
            o.data.materials.append(lib.material(f"keyside{colour}", base=tuple(c * 0.6 for c in colour), roughness=0.35))
            top = rounded_box((hw * 2 - 0.42, 0.2, hh * 2 - 0.44), 0.12, loc=(0, -0.3, 0.06))
            top.data.materials.append(lib.material(f"keytop{colour}", base=colour, roughness=0.28, coat=0.4))
        elif kind == "sign":
            o = rounded_box((hw * 2, 0.3, hh * 2), 0.1, segments=4)
            o.data.materials.append(lib.material("signbox", base=(0.01, 0.012, 0.02), metallic=0.5, roughness=0.3))
            cu = bpy.data.curves.new("tube", "CURVE")
            cu.dimensions = "3D"
            cu.bevel_depth = 0.05
            sp = cu.splines.new("POLY")
            ix, iz = hw - 0.16, hh - 0.16
            pts = [(-ix, iz), (ix, iz), (ix, -iz), (-ix, -iz), (-ix, iz)]
            sp.points.add(len(pts) - 1)
            for i, (x, z) in enumerate(pts):
                sp.points[i].co = (x, -0.2, z, 1)
            t = bpy.data.objects.new("tube", cu)
            bpy.context.scene.collection.objects.link(t)
            t.data.materials.append(lib.emission_material(f"neon{colour}", colour, 6))
        elif kind == "plaque":
            o = rounded_box((hw * 2, 0.3, hh * 2), 0.2)
            o.data.materials.append(lib.material("plaquegold", base=GOLD, metallic=1.0, roughness=0.16))
            f = rounded_box((hw * 2 - 0.3, 0.1, hh * 2 - 0.34), 0.04, loc=(0, -0.12, 0))
            f.data.materials.append(lib.material("plaquebrushed", base=(1.0, 0.86, 0.55), metallic=1.0, roughness=0.42))
        lib.area_light((-2 * aspect, -5, 4), (0, 0, 0), (700 if kind in ('bubble', 'plaque') else 300) * aspect, 3 * aspect, (1, 0.97, 0.92))
        lib.camera((0, -10, 1.2), (0, 0, 0), ortho_scale=2 * max(hw, hh) * 1.04 + (0.1 if kind == "bubble" else 0))
    return build


def heart_key(s):
    plate(60, 60, (0.95, 0.45, 0.78), "key")(s)
    heart = lib.material("heart", base=(0.95, 0.06, 0.18), roughness=0.08, coat=1.0)
    for (x, z) in ((-0.17, 0.14), (0.17, 0.14)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.24, location=(x, -0.42, z))
        o = bpy.context.object
        o.scale = (1, 0.55, 1)
        o.data.materials.append(heart)
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.4, depth=0.42, location=(0, -0.42, -0.12), rotation=(math.pi, 0, 0))
    c = bpy.context.object
    c.scale = (1, 0.55, 1)
    c.data.materials.append(heart)
    bpy.ops.object.shade_smooth()


def star(s):
    studio(stops=CHROME_ENV, tint=(1.0, 0.97, 0.9))
    bm = bmesh.new()
    pts = []
    for i in range(8):
        a = math.pi / 2 + i * math.pi / 4
        r = 1.0 if i % 2 == 0 else 0.3
        pts.append((r * math.cos(a), r * math.sin(a)))
    top = bm.verts.new((0, -0.32, 0))
    bot = bm.verts.new((0, 0.32, 0))
    ring = [bm.verts.new((x, 0, y)) for x, y in pts]
    for i in range(8):
        bm.faces.new((top, ring[i], ring[(i + 1) % 8]))
        bm.faces.new((bot, ring[(i + 1) % 8], ring[i]))
    me = bpy.data.meshes.new("star")
    bm.to_mesh(me)
    o = bpy.data.objects.new("star", me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(lib.material("stargold", base=(1.0, 0.8, 0.3), metallic=1.0, roughness=0.1))
    o.rotation_euler = (0, 0, math.radians(8))
    for (x, z, r) in ((0.72, 0.68, 0.16), (-0.7, -0.62, 0.11)):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r, location=(x, -0.2, z))
        bpy.context.object.data.materials.append(lib.emission_material("glint", (1, 0.92, 0.7), 6))
    lib.area_light((-3, -4, 4), (0, 0, 0), 500, 2.5, (1, 0.97, 0.92))
    lib.camera((2.5, -9, 1.6), (0, 0, 0), ortho_scale=2.12)


CALL_W_PX = (102, 114, 96, 144)  # Captain's Calls' bubbles, each emote's own width
SIGN_W_PX = (74, 64, 114, 74)  # Neon Signs' boxes
SIGN_COLOURS = (PINK, CYAN, (1.0, 0.5, 0.15), (0.75, 1.0, 0.2))


def emotes():
    go("emote2.spark", 228, 228, star)
    go("emote2.zap", 240, 228, glass_bolt((1.0, 0.85, 0.35), (0.95, 0.98, 1.0)), view="Standard")
    go("emote2.clutch", 354, 144, plate(118, 48, GOLD, "plaque"))
    for i, w in enumerate(CALL_W_PX):
        go(f"emote2.bubble-{i}", w * 3, 138, plate(w, 46, (0.97, 0.96, 0.93), "bubble"))
    go("emote2.key-0", 180, 180, heart_key)
    for i, c in enumerate(((0.12, 0.78, 0.92), (1.0, 0.72, 0.18), (0.24, 0.84, 0.48))):
        go(f"emote2.key-{i + 1}", 180, 180, plate(60, 60, c, "key"))
    for i, (w, c) in enumerate(zip(SIGN_W_PX, SIGN_COLOURS)):
        go(f"emote2.sign-{i}", w * 3, 120, plate(w, 40, c, "sign"), view="Standard")


# ------------------------------------------------------------------ celebrations (720 x 450)

def podium(z0=0.0):
    """A gold-rimmed navy lacquer drum with a gold top: the winner's step."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=1.0, depth=0.55, location=(0, 0, z0 + 0.275))
    d = bpy.context.object
    m = d.modifiers.new("b", "BEVEL")
    m.width, m.segments = 0.04, 4
    d.data.materials.append(mat_enamel(NAVY, 0.15))
    bpy.ops.object.shade_smooth()
    for z in (z0 + 0.04, z0 + 0.52):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.0, minor_radius=0.04, location=(0, 0, z))
        bpy.context.object.data.materials.append(lib.material("rimgold", base=GOLD, metallic=1.0, roughness=0.14))
        bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=0.98, depth=0.04, location=(0, 0, z0 + 0.57))
    bpy.context.object.data.materials.append(lib.material("topgold", base=GOLD, metallic=1.0, roughness=0.22))


def stage_floor(material):
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0))
    bpy.context.object.data.materials.append(material)


def cel_camera(dist=7.2):
    lib.camera((0, -dist, 2.0 * dist / 7.2), (0, 0, 0.62), lens=50)


def spotlight(s):
    s.cycles.volume_bounces = 1
    lib.world((0.004, 0.005, 0.012), 1.0)
    stage_floor(lib.material("stage", base=(0.02, 0.022, 0.035), roughness=0.18))
    podium()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 3))
    h = bpy.context.object
    h.scale = (14, 10, 6)
    vm = bpy.data.materials.new("haze")
    vm.use_nodes = True
    nt = vm.node_tree
    for nd in list(nt.nodes):
        nt.nodes.remove(nd)
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Density"].default_value = 0.09
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    h.data.materials.append(vm)
    for x in (-3.4, 3.4):
        l = bpy.data.lights.new("spot", "SPOT")
        l.energy = 6000
        l.spot_size = math.radians(18)
        l.spot_blend = 0.35
        l.color = (1.0, 0.9, 0.7)
        lo = bpy.data.objects.new("spot", l)
        bpy.context.scene.collection.objects.link(lo)
        lo.location = (x, 1.5, 5.2)
        lib.look_at(lo, (0, 0, 0.6))
    lib.area_light((0, -6, 3), (0, 0, 0.5), 40, 4, (0.6, 0.7, 1.0))
    cel_camera()


def shockwave(s):
    lib.world((0.004, 0.006, 0.016), 1.0)
    stage_floor(lib.material("glassfloor", base=(0.01, 0.015, 0.04), roughness=0.05, coat=1.0))
    podium()
    for i, (r, e) in enumerate(((1.6, 7), (2.4, 4), (3.3, 2.2))):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.03, location=(0, 0, 0.03))
        bpy.context.object.data.materials.append(lib.emission_material(f"ring{i}", (0.35, 0.85, 1.0), e))
    lib.area_light((-3, -4, 4), (0, 0, 0.5), 260, 3, (1, 0.96, 0.9))
    lib.area_light((3, 2, 1.5), (0, 0, 0.6), 120, 2, (0.35, 0.8, 1.0))
    cel_camera()


def circuit_floor():
    """A dark circuit board floor with raised gold traces, a few lit."""
    rng = np.random.default_rng(9)
    stage_floor(lib.material("pcb", base=(0.012, 0.03, 0.025), roughness=0.3, coat=0.6))
    trace = lib.material("trace", base=GOLD, metallic=1.0, roughness=0.2)
    lit = lib.emission_material("tracelit", (1.0, 0.8, 0.4), 4)
    for k in range(44):
        x, y = rng.uniform(-6, 6), rng.uniform(-1.5, 6)
        if abs(x) < 1.3 and abs(y) < 1.3:
            continue
        pts = [(x, y)]
        for _ in range(3):
            if rng.random() < 0.5:
                x += rng.choice([-1, 1]) * rng.uniform(0.6, 1.8)
            else:
                y += rng.choice([-1, 1]) * rng.uniform(0.6, 1.8)
            pts.append((x, y))
        cu = bpy.data.curves.new("tr", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.035
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, (px, py) in enumerate(pts):
            sp.points[i].co = (px, py, 0.02, 1)
        o = bpy.data.objects.new("tr", cu)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(lit if k % 3 == 0 else trace)
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.1, depth=0.04, location=(pts[-1][0], pts[-1][1], 0.03))
        bpy.context.object.data.materials.append(trace)


def circuit(s):
    lib.world((0.004, 0.006, 0.012), 1.0)
    circuit_floor()
    podium()
    lib.area_light((-3, -4, 4), (0, 0, 0.5), 260, 3, (1, 0.96, 0.9))
    lib.area_light((0, 3, 2), (0, 0, 0.6), 80, 3, (1.0, 0.8, 0.45))
    # From higher than the other stages, so the board's traces read as a circuit, not sticks.
    lib.camera((0, -6.6, 5.4), (0, 0.55, -0.35), lens=46)


def celebrations():
    go("cel2.spotlight", 720, 450, spotlight, transparent=False, quality=82)
    go("cel2.shockwave", 720, 450, shockwave, transparent=False, quality=82)
    go("cel2.circuit", 720, 450, circuit, transparent=False, quality=82)


# ------------------------------------------------------------------ the tile (270 x 270)

def tile(s):
    studio(top=0.4, band=1.6)
    circuit_floor()
    for (x, y, w, h) in ((-0.8, 0.9, 1.1, 0.8), (1.0, -0.9, 0.8, 0.8)):
        o = rounded_box((w, h, 0.18), 0.03, loc=(x, y, 0.1), segments=3)
        o.data.materials.append(lib.material("epoxy", base=(0.02, 0.02, 0.025), roughness=0.5))
    lib.area_light((-3, -3, 5), (0, 0, 0), 1100, 3, (1, 0.97, 0.92))
    lib.camera((0, 0, 12), (0, 0, 0), ortho_scale=4.4)


# ------------------------------------------------------------------ the light pass (stage 12 A4, 5 Dec 2026)
# Clutch, Captain's Calls, Neon Signs and Circuit Trace on the studio's light and materials, as the card arts and frames
# of stage 12: a dark studio with soft strip lights the polished faces can reflect, a key from the top left, nothing
# blown out. Shapes and sizes are the second pass's, so each piece lies exactly where its emote's text expects it.
# Written as emote4.* and tile4.circuit (docs/art/blender/light-pass/ until Joe approves them in place of emote2.*).

def strip(loc, target, energy, size, size_y, colour=(1.0, 0.97, 0.92)):
    o = lib.area_light(loc, target, energy, size, colour)
    o.data.shape = "RECTANGLE"
    o.data.size_y = size_y
    return o


def plate4(w, h, colour, kind):
    def build(s):
        aspect = w / h
        hw, hh = 0.9 * aspect, 0.86
        if kind == "plaque":
            # Polished gold: a deep studio with a bright band low and a soft strip above, so the face holds a gradient
            # (gold reads as metal only where it has something to reflect). The face tilted back a touch.
            studio(stops=[(0.0, 0.02), (0.44, 0.03), (0.5, 0.9), (0.56, 0.18), (0.7, 0.05), (1.0, 0.6)], tint=(1.0, 0.94, 0.84))
            o = rounded_box((hw * 2, 0.3, hh * 2), 0.2)
            o.data.materials.append(lib.material("plaquegold4", base=(1.0, 0.76, 0.36), metallic=1.0, roughness=0.12))
            f = rounded_box((hw * 2 - 0.3, 0.1, hh * 2 - 0.34), 0.04, loc=(0, -0.12, 0))
            fm = lib.material("plaquebrushed4", base=(1.0, 0.8, 0.46), metallic=1.0, roughness=0.3)
            nt, b = nodes(fm)
            b.inputs["Anisotropic"].default_value = 0.6
            f.data.materials.append(fm)
            # An engraved line round the field.
            g = rounded_box((hw * 2 - 0.46, 0.02, hh * 2 - 0.5), 0.02, loc=(0, -0.175, 0))
            g.data.materials.append(lib.material("engrave4", base=(0.35, 0.22, 0.06), metallic=1.0, roughness=0.5))
            gi = rounded_box((hw * 2 - 0.52, 0.04, hh * 2 - 0.56), 0.02, loc=(0, -0.175, 0))
            gi.data.materials.append(fm)
            for ob in (o, f, g, gi):
                ob.rotation_euler = (math.radians(-6), 0, 0)
            strip((0, -6, 4.5), (0, 0, 0), 520 * aspect, 4 * aspect, 0.6, (1.0, 0.95, 0.86))
            lib.area_light((-2.6 * aspect, -5, 2.5), (0, 0, 0), 260 * aspect, 2.5 * aspect, (1, 0.96, 0.9))
        elif kind == "bubble":
            # Glazed white ceramic: a key from the top left, a strip above for the glaze's highlight along the top edge.
            studio(top=0.5, band=1.4, tint=(1.0, 0.98, 0.95))
            mat = lib.material("ceramic4", base=colour, roughness=0.35, coat=1.0)
            nodes(mat)[1].inputs["Coat Roughness"].default_value = 0.04
            o = rounded_box((hw * 2 - 0.1, 0.4, (hh - 0.2) * 2), 0.36, loc=(0, 0, 0.12), segments=8)
            o.data.materials.append(mat)
            bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.24, radius2=0.02, depth=0.5, location=(-hw + 0.6, 0, -hh + 0.06), rotation=(0, math.radians(200), 0))
            t = bpy.context.object
            t.data.materials.append(mat)
            bpy.ops.object.shade_smooth()
            lib.area_light((-2 * aspect, -5, 4), (0, 0, 0), 520 * aspect, 3 * aspect, (1, 0.97, 0.92))
            strip((0, -4, 5), (0, 0, 0.6), 160 * aspect, 3 * aspect, 0.3)
            lib.area_light((3 * aspect, -3, -2), (0, 0, 0), 60 * aspect, 4 * aspect, (0.85, 0.9, 1.0))
        elif kind == "sign":
            # A brushed gunmetal box, its face dark; the tube glass round a lit core in the sign's colour (never white),
            # lighting the face round it.
            studio(top=0.2, band=0.8)
            o = rounded_box((hw * 2, 0.3, hh * 2), 0.1, segments=4)
            box = lib.material("signbox4", base=(0.05, 0.055, 0.07), metallic=0.8, roughness=0.38)
            o.data.materials.append(box)
            face = rounded_box((hw * 2 - 0.12, 0.05, hh * 2 - 0.12), 0.02, loc=(0, -0.13, 0))
            face.data.materials.append(lib.material("signface4", base=(0.012, 0.012, 0.02), roughness=0.55))
            ix, iz = hw - 0.16, hh - 0.16
            pts = [(-ix, iz), (ix, iz), (ix, -iz), (-ix, -iz), (-ix, iz)]
            for name, depth, m in (("core", 0.028, lib.emission_material(f"neoncore4{colour}", colour, 3.2)), ("glass", 0.05, lib.material(f"neonglass4{colour}", base=tuple(0.5 + 0.5 * c for c in colour), roughness=0.08, transmission=1.0, coat=1.0))):
                cu = bpy.data.curves.new(name, "CURVE")
                cu.dimensions = "3D"
                cu.bevel_depth = depth
                cu.bevel_resolution = 6
                sp = cu.splines.new("POLY")
                sp.points.add(len(pts) - 1)
                for i, (x, z) in enumerate(pts):
                    sp.points[i].co = (x, -0.22, z, 1)
                t = bpy.data.objects.new(name, cu)
                bpy.context.scene.collection.objects.link(t)
                t.data.materials.append(m)
            lib.area_light((-2 * aspect, -5, 4), (0, 0, 0), 160 * aspect, 3 * aspect, (1, 0.97, 0.92))
        lib.camera((0, -10, 1.2), (0, 0, 0), ortho_scale=2 * max(hw, hh) * 1.04 + (0.1 if kind == "bubble" else 0))
    return build


def tile4(s):
    """Circuit Trace: a denser board, gold traces ending in pads, vias, two chips with their legs, lit evenly by a broad
    soft key (no hotspot) so the whole tile reads as one board."""
    studio(top=0.15, band=0.5)
    rng = np.random.default_rng(13)
    # A matt solder mask (a gloss would mirror the soft key across half the tile); only the gold catches the light.
    stage_floor(lib.material("pcb4", base=(0.01, 0.045, 0.03), roughness=0.7))
    trace = lib.material("trace4", base=(1.0, 0.68, 0.27), metallic=1.0, roughness=0.3)
    lit = lib.emission_material("tracelit4", (1.0, 0.78, 0.36), 2.4)
    via = trace
    chips = ((-0.8, 0.9, 1.1, 0.8), (1.0, -0.9, 0.8, 0.8))
    for k in range(70):
        x, y = rng.uniform(-2.4, 2.4), rng.uniform(-2.4, 2.4)
        if any(abs(x - cx) < w / 2 + 0.2 and abs(y - cy) < h / 2 + 0.2 for cx, cy, w, h in chips):
            continue
        pts = [(x, y)]
        for _ in range(int(rng.integers(2, 4))):
            if rng.random() < 0.5:
                x += rng.choice([-1, 1]) * rng.uniform(0.3, 0.9)
            else:
                y += rng.choice([-1, 1]) * rng.uniform(0.3, 0.9)
            pts.append((x, y))
        cu = bpy.data.curves.new("tr4", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.022
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, (px, py) in enumerate(pts):
            sp.points[i].co = (px, py, 0.02, 1)
        o = bpy.data.objects.new("tr4", cu)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(lit if k % 5 == 0 else trace)
        for j, end in enumerate((pts[0], pts[-1])):
            # Each pad a hair higher than the last, so two pads on one spot never fight for the same surface.
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.06, depth=0.03, location=(end[0], end[1], 0.03 + (2 * k + j) * 2e-4))
            bpy.context.object.data.materials.append(via)
    for (x, y, w, h) in chips:
        o = rounded_box((w, h, 0.16), 0.03, loc=(x, y, 0.1), segments=3)
        o.data.materials.append(lib.material("epoxy4", base=(0.025, 0.025, 0.03), roughness=0.42, coat=0.3))
        n = int(w / 0.14)
        for i in range(n):
            lx = x - w / 2 + 0.1 + i * (w - 0.2) / max(1, n - 1)
            for sy in (-1, 1):
                leg = rounded_box((0.05, 0.14, 0.04), 0.01, loc=(lx, y + sy * (h / 2 + 0.06), 0.04), segments=2)
                leg.data.materials.append(trace)
    for o in (lib.area_light((-4, -4, 16), (0, 0, 0), 2600, 12, (1, 0.97, 0.92)), lib.area_light((5, 5, 16), (0, 0, 0), 500, 12, (0.8, 0.9, 1.0))):
        o.visible_camera = False
    lib.camera((0, 0, 12), (0, 0, 0), ortho_scale=4.4)


def lightpass():
    go("emote4.clutch", 354, 144, plate4(118, 48, GOLD, "plaque"), view="Standard")
    for i, w in enumerate(CALL_W_PX):
        go(f"emote4.bubble-{i}", w * 3, 138, plate4(w, 46, (0.97, 0.96, 0.93), "bubble"))
    for i, (w, c) in enumerate(zip(SIGN_W_PX, SIGN_COLOURS)):
        go(f"emote4.sign-{i}", w * 3, 120, plate4(w, 40, c, "sign"), view="Standard")
    go("tile4.circuit", 270, 270, tile4, transparent=False, quality=84)


# ------------------------------------------------------------------ keep the idea (15 Nov 2026, Joe's rule)

def spark_character(s):
    """Spark, as the original: a cheerful five-point star with a face and sparkles, now a puffy, polished gold toy."""
    studio(top=0.25, band=1.6, tint=(1.0, 0.95, 0.85))
    bm = bmesh.new()
    pts = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = 1.0 if i % 2 == 0 else 0.5
        pts.append((r * math.cos(a), r * math.sin(a)))
    face = bm.faces.new([bm.verts.new((x, -0.17, z)) for x, z in pts])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += 0.34
    me = bpy.data.meshes.new("spark")
    bm.to_mesh(me)
    o = bpy.data.objects.new("spark", me)
    bpy.context.scene.collection.objects.link(o)
    bev = o.modifiers.new("b", "BEVEL")
    bev.width, bev.segments, bev.limit_method = 0.16, 6, "NONE"
    sub = o.modifiers.new("s", "SUBSURF")
    sub.levels = sub.render_levels = 2
    gold = lib.material("sparkgold", base=(1.0, 0.72, 0.06), metallic=0.1, roughness=0.22, coat=0.6)
    o.data.materials.append(gold)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
    o.rotation_euler = (0, math.radians(-6), 0)
    ink = lib.material("eye", base=(0.03, 0.03, 0.05), roughness=0.05, coat=1.0)
    for x in (-0.17, 0.17):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, -0.27, 0.06))
        e = bpy.context.object
        e.scale = (0.075, 0.04, 0.11)
        e.data.materials.append(ink)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.026, location=(x - 0.025, -0.31, 0.11))
        bpy.context.object.data.materials.append(lib.emission_material("catch", (1, 1, 1), 4))
    for x in (-0.33, 0.33):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, -0.24, -0.08))
        b = bpy.context.object
        b.scale = (0.08, 0.02, 0.05)
        b.data.materials.append(lib.material("blush", base=(1.0, 0.42, 0.55), roughness=0.4))
    # The smile: a short arc.
    cu = bpy.data.curves.new("smile", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.022
    sp = cu.splines.new("POLY")
    arc = [(0.11 * math.cos(t), -0.27, -0.12 + 0.07 * math.sin(t)) for t in np.linspace(math.radians(200), math.radians(340), 12)]
    sp.points.add(len(arc) - 1)
    for i, p in enumerate(arc):
        sp.points[i].co = (*p, 1)
    sm = bpy.data.objects.new("smile", cu)
    bpy.context.scene.collection.objects.link(sm)
    sm.data.materials.append(ink)
    # Two little sparkles, as the original's.
    for (x, z, r) in ((0.86, 0.78, 0.17), (-0.8, -0.74, 0.11)):
        bm = bmesh.new()
        sp_pts = []
        for i in range(8):
            a = math.pi / 2 + i * math.pi / 4
            rr = r if i % 2 == 0 else r * 0.28
            sp_pts.append(bm.verts.new((x + rr * math.cos(a), -0.2, z + rr * math.sin(a))))
        bm.faces.new(sp_pts)
        me2 = bpy.data.meshes.new("glint")
        bm.to_mesh(me2)
        g = bpy.data.objects.new("glint", me2)
        bpy.context.scene.collection.objects.link(g)
        g.data.materials.append(lib.emission_material("glintgold", (1.0, 0.72, 0.15), 2.2))
    lib.area_light((-3, -4, 4), (0, 0, 0), 820, 2.5, (1, 0.97, 0.92))
    lib.area_light((3, -3, -1), (0, 0, 0), 180, 2.5, (0.9, 0.95, 1.0))
    lib.camera((0, -9, 0.4), (0, 0, 0), ortho_scale=2.3)


def arcade_screen(s):
    """Retro Arcade's plate, as the original (a dark screen in a bright square frame), made real: a gunmetal bezel with a
    polished chrome lip round a black glass CRT screen with a faint glow (the pixel art and words are drawn on it)."""
    studio(top=0.04, band=2.4)
    o = rounded_box((1.8, 0.4, 1.8), 0.28, segments=8)
    o.data.materials.append(lib.material("bezel", base=(0.08, 0.09, 0.12), metallic=0.85, roughness=0.28))
    lip = rounded_box((1.58, 0.1, 1.58), 0.2, loc=(0, -0.2, 0), segments=8)
    lip.data.materials.append(lib.material("lip", base=(0.95, 0.96, 0.99), metallic=1.0, roughness=0.06))
    scr = rounded_box((1.42, 0.1, 1.42), 0.16, loc=(0, -0.24, 0), segments=8)
    m = lib.material("crt", base=(0.004, 0.006, 0.012), roughness=0.12, coat=0.5, emission=(0.03, 0.05, 0.14), strength=0.25)
    scr.data.materials.append(m)
    lib.area_light((-2, -5, 4), (0, 0, 0), 320, 3, (1, 0.97, 0.92))
    lib.camera((0, -10, 0.9), (0, 0, 0), ortho_scale=1.9)


def keep_idea():
    go("emote3.spark", 228, 228, spark_character)
    go("emote3.arcade", 180, 180, arcade_screen)


# ------------------------------------------------------------------ keep the idea: the cyan neon bolts (Zap, Neon Bolt)

ZAP_BOLT = [(50, 2), (24, 40), (38, 40), (30, 74), (64, 30), (48, 30), (58, 2)]  # Zap's own outline (80 x 76 units)
# The Neon Bolt, as large as its slot above the avatar's circle allows: Zap's bolt at half size over x 40..60, y -34..2.
ACC_BOLT = [(40 + (x - 24) * 0.5, -34 + (y - 2) * 0.5) for x, y in ZAP_BOLT]


def neon_bolt(outline, box, scale_px):
    """A bolt of cyan neon on the item's own outline: a cyan glass body lit from inside, a white-hot core, a lit tube
    round its edge; camera straight on over `box` (x0, y0, w, h in the item's units), so the svg drawn over it lines up."""
    x0, y0, bw, bh = box

    def build(s):
        studio(top=0.05, band=1.2)
        cx = sum(p[0] for p in outline) / len(outline)
        cy = sum(p[1] for p in outline) / len(outline)
        pts = [(x, -y) for x, y in outline]

        def slab(points, depth, y_front, mat, bevel):
            bm = bmesh.new()
            f = bm.faces.new([bm.verts.new((x, y_front, z)) for x, z in points])
            ext = bmesh.ops.extrude_face_region(bm, geom=[f])
            for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
                v.co.y += depth
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            me = bpy.data.meshes.new("slab")
            bm.to_mesh(me)
            o = bpy.data.objects.new("slab", me)
            bpy.context.scene.collection.objects.link(o)
            b = o.modifiers.new("b", "BEVEL")
            b.width, b.segments, b.limit_method = bevel, 4, "NONE"
            o.data.materials.append(mat)
            return o

        unit = bw / 80
        body = lib.material("cyanglass", base=(0.05, 0.75, 0.95), roughness=0.08, coat=1.0, emission=(0.1, 0.85, 1.0), strength=1.4)
        slab(pts, 4 * unit, -2 * unit, body, 1.4 * unit)
        inner = [(cx + (x - cx) * 0.5, -(cy + (-z - cy) * 0.5)) for x, z in pts]
        slab(inner, 1 * unit, -2.6 * unit, lib.emission_material("core", (0.85, 1.0, 1.0), 9), 0.4 * unit)
        cu = bpy.data.curves.new("tube", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 0.9 * unit
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts))
        for i, (x, z) in enumerate(pts + pts[:1]):
            sp.points[i].co = (x, -2.4 * unit, z, 1)
        t = bpy.data.objects.new("tube", cu)
        bpy.context.scene.collection.objects.link(t)
        t.data.materials.append(lib.emission_material("tube", (0.2, 0.92, 1.0), 6))
        lib.area_light((x0 - bw, -60 * unit, -y0 + bh), (cx, 0, -cy), 2600 * unit * unit, 30 * unit, (1, 1, 1))
        lib.camera((x0 + bw / 2, -400, -(y0 + bh / 2)), (x0 + bw / 2, 0, -(y0 + bh / 2)), ortho_scale=max(bw, bh))
        s.render.resolution_x, s.render.resolution_y = round(bw * scale_px), round(bh * scale_px)

    return build


def neon_glow(img, radius=6, amount=0.9):
    """The neon's light round it (its own colour, blurred), kept under the tube."""
    from PIL import ImageFilter

    a = img.convert("RGBA")
    halo = a.filter(ImageFilter.GaussianBlur(radius))
    arr = np.asarray(halo).astype(np.float32)
    arr[..., 3] *= amount
    out = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
    out.alpha_composite(a)
    return out


def neon_bolts():
    go("emote3.zap", 240, 228, neon_bolt(ZAP_BOLT, (0, 0, 80, 76), 3), view="Standard", post=lambda i: neon_glow(i, 7, 0.85))
    go("acc.bolt3", 96, 96, neon_bolt(ACC_BOLT, (36, -38, 28, 42), 3), view="Standard", post=lambda i: neon_glow(i, 4, 0.9))


# ------------------------------------------------------------------ Spark and Zap, bolder (Joe, 6 Dec 2026)
# Joe: "bigger, brighter and filling their box (today's are bolder)". Each keeps its idea and a glossy white enamel rim,
# the originals' bold white outline made real: Spark a deep, glowing gold star filling its 76 box; Zap a fatter, brighter bolt across its box.


def star_points(r_out, r_in, n=5):
    return [((r_out if i % 2 == 0 else r_in) * math.cos(math.pi / 2 + i * math.pi / n),
             (r_out if i % 2 == 0 else r_in) * math.sin(math.pi / 2 + i * math.pi / n)) for i in range(2 * n)]


def star_slab(pts, y0, depth, bevel, mat, name, subsurf=True):
    bm = bmesh.new()
    face = bm.faces.new([bm.verts.new((x, y0, z)) for x, z in pts])
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    for v in [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    b = o.modifiers.new("b", "BEVEL")
    b.width, b.segments, b.limit_method = bevel, 6, "NONE"
    if subsurf:
        sub = o.modifiers.new("s", "SUBSURF")
        sub.levels = sub.render_levels = 2
    o.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth()
    return o


def spark_bold(s):
    """Spark: the cheerful star, puffier and filling its box, a deep polished gold lit a little from within, on a dark
    white enamel rim, the original's bold white outline; its face and two small sparkles."""
    studio(top=0.3, band=2.0, tint=(1.0, 0.95, 0.86))
    tilt = math.radians(-6)
    gold = lib.material("sparkgold5", base=(1.0, 0.64, 0.03), metallic=0.15, roughness=0.18, coat=0.7,
                        emission=(1.0, 0.42, 0.0), strength=0.3)
    ink = lib.material("sparkrim5", base=(0.92, 0.93, 0.96), roughness=0.22, coat=0.8)
    star = star_slab(star_points(1.0, 0.56), -0.19, 0.38, 0.17, gold, "spark5")
    edge = star_slab(star_points(1.1, 0.64), 0.0, 0.16, 0.1, ink, "sparkedge5")
    for o in (star, edge):
        o.rotation_euler = (0, tilt, 0)
    eye = lib.material("eye5", base=(0.03, 0.03, 0.05), roughness=0.05, coat=1.0)
    for x in (-0.18, 0.18):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, -0.3, 0.07))
        e = bpy.context.object
        e.scale = (0.085, 0.045, 0.125)
        e.data.materials.append(eye)
        bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.03, location=(x - 0.028, -0.35, 0.12))
        bpy.context.object.data.materials.append(lib.emission_material("catch5", (1, 1, 1), 4))
    for x in (-0.36, 0.36):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, -0.27, -0.09))
        b = bpy.context.object
        b.scale = (0.09, 0.02, 0.055)
        b.data.materials.append(lib.material("blush5", base=(1.0, 0.3, 0.45), roughness=0.4))
    cu = bpy.data.curves.new("smile5", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = 0.026
    sp = cu.splines.new("POLY")
    arc = [(0.13 * math.cos(t), -0.31, -0.13 + 0.08 * math.sin(t)) for t in np.linspace(math.radians(200), math.radians(340), 12)]
    sp.points.add(len(arc) - 1)
    for i, pt in enumerate(arc):
        sp.points[i].co = (*pt, 1)
    sm = bpy.data.objects.new("smile5", cu)
    bpy.context.scene.collection.objects.link(sm)
    sm.data.materials.append(eye)
    for (x, z, r) in ((0.9, 0.84, 0.13), (-0.88, -0.8, 0.09)):
        pts = []
        bm = bmesh.new()
        for i in range(8):
            a = math.pi / 2 + i * math.pi / 4
            rr = r if i % 2 == 0 else r * 0.3
            pts.append(bm.verts.new((x + rr * math.cos(a), -0.25, z + rr * math.sin(a))))
        bm.faces.new(pts)
        me2 = bpy.data.meshes.new("glint5")
        bm.to_mesh(me2)
        g = bpy.data.objects.new("glint5", me2)
        bpy.context.scene.collection.objects.link(g)
        g.data.materials.append(lib.emission_material("glintgold5", (1.0, 0.8, 0.25), 3.5))
    lib.area_light((-3, -4, 4), (0, 0, 0), 1100, 2.5, (1, 0.97, 0.92))
    lib.area_light((3, -3, -1), (0, 0, 0), 260, 2.5, (0.9, 0.95, 1.0))
    lib.area_light((0, -2, 4), (0, 0, 0), 300, 1.0, (1.0, 0.9, 0.7))
    lib.camera((0, -9, 0.0), (0, 0, 0), ortho_scale=2.16)


# Zap's bolt 1.25x as wide about its middle (x 44), the full height: x 19..69 of 80, y 2..74 of 76.
ZAP_BOLT5 = [(44 + (x - 44) * 1.25, y) for x, y in ZAP_BOLT]


def neon_bolt_bold(outline, box, scale_px):
    """Zap, bolder: neon_bolt's lit cyan glass on a fatter outline, brighter, with a glossy white enamel rim round it (the
    original's bold white outline) under the lit tube."""
    x0, y0, bw, bh = box
    base = neon_bolt(outline, box, scale_px)

    def build(s):
        base(s)
        unit = bw / 80
        for m in bpy.data.materials:
            if m.name.startswith("cyanglass"):
                b = m.node_tree.nodes["Principled BSDF"]
                b.inputs["Base Color"].default_value = (0.0, 0.62, 1.0, 1)
                b.inputs["Emission Color"].default_value = (0.0, 0.62, 1.0, 1)
                b.inputs["Emission Strength"].default_value = 1.3
        pts = [(x, -y) for x, y in outline]
        cu = bpy.data.curves.new("inkedge", "CURVE")
        cu.dimensions = "3D"
        cu.bevel_depth = 3.2 * unit
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts))
        for i, (x, z) in enumerate(pts + pts[:1]):
            sp.points[i].co = (x, 2.6 * unit, z, 1)
        t = bpy.data.objects.new("inkedge", cu)
        bpy.context.scene.collection.objects.link(t)
        t.data.materials.append(lib.material("zaprim5", base=(0.92, 0.93, 0.96), roughness=0.22, coat=0.8))

    return build


def bold_glow(img, radius=7, amount=0.95):
    """The neon's own light round it, from its lit pixels."""
    from PIL import ImageFilter

    a = img.convert("RGBA")
    arr = np.asarray(a).astype(np.float32)
    lit = arr.copy()
    lum = arr[..., :3].max(axis=2)
    lit[..., 3] *= np.clip((lum - 80) / 120, 0, 1)
    halo = Image.fromarray(lit.astype(np.uint8), "RGBA").filter(ImageFilter.GaussianBlur(radius))
    h = np.asarray(halo).astype(np.float32)
    h[..., 3] *= amount
    out = Image.fromarray(np.clip(h, 0, 255).astype(np.uint8), "RGBA")
    out.alpha_composite(a)
    return out


def bold_emotes():
    go("emote5.spark", 228, 228, spark_bold, view="Standard", post=lambda i: bold_glow(i, 5, 0.7))
    go("emote5.zap", 240, 228, neon_bolt_bold(ZAP_BOLT5, (0, 0, 80, 76), 3), view="Standard", post=lambda i: bold_glow(i, 7, 0.95))


GROUPS = {
    "names": names,
    "finishes": finishes,
    "accessory": accessory,
    "emotes": emotes,
    "celebrations": celebrations,
    "circuit": lambda: go("cel2.circuit", 720, 450, circuit, transparent=False, quality=82),
    "tile": lambda: go("tile2.circuit", 270, 270, tile, transparent=False, quality=84),
    "keepidea": keep_idea,
    "neonbolts": neon_bolts,
    "lightpass": lightpass,
    "boldemotes": bold_emotes,
}
for g in sys.argv[1:] or list(GROUPS):
    GROUPS[g]()
print("sizes:", ", ".join(f"{n} {t:.1f} s {s / 1024:.1f} KB" for n, t, s in LOG))
