"""Tight Fit's art: one steel rib of the tunnel and the steel wall, rendered in Blender.

    python scripts/tightfit-art/render.py <raw folder> [name ...]     (needs the bpy module; Blender 5)
    bun scripts/new-games-art.ts                                       (packs the raw pictures into public/tightfit)

The modelling and the lamps are the signed mockup's (PR 986, stage-2/source/scenes/tightfit.py and lib.py): 1 unit is 10 px of
the 390 by 792 play area, the camera straight on 60 units off with its vanishing point at (195, 235). Everything that moves is
flat to the screen, so the game slides a rib or a wall by scaling its picture about that point.
"""
import math
import os
import random
import sys

import bpy
from mathutils import Vector

W, H = 390, 792
P = lambda x, y, z=0: Vector(((x - W / 2) / 10, (H / 2 - y) / 10, z))
Q = P(195, 560)


def hexc(h):
    h = h.lstrip("#")
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def reset(w, h, spp, clear=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.samples, s.cycles.use_denoising = spp, True
    s.cycles.max_bounces, s.cycles.caustics_reflective, s.cycles.caustics_refractive = 6, False, False
    s.render.resolution_x, s.render.resolution_y, s.render.film_transparent = w, h, clear
    s.view_settings.view_transform, s.view_settings.look = "AgX", "AgX - Medium High Contrast"
    s.render.image_settings.file_format, s.render.image_settings.color_mode = "PNG", "RGBA"
    wd = bpy.data.worlds.new("w")
    s.world = wd
    wd.use_nodes = True
    bg = wd.node_tree.nodes["Background"]
    bg.inputs[0].default_value, bg.inputs[1].default_value = (.03, .04, .09, 1), 1
    MATS.clear()


def cam(ortho, at):
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    c.type, c.ortho_scale, c.clip_end, o.location = "ORTHO", ortho, 2000, (*at, 100)


def area(loc, look, size, power, col):
    d = bpy.data.lights.new("a", "AREA")
    d.energy, d.color, d.size = power, col, size
    o = bpy.data.objects.new("a", d)
    o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


MATS = {}


def mat(col, metal=1.0, rough=.3, emit=None, ek=0.0, coat=0.0, bump=0.0, scale=8.0, wear=0.0):
    key = (col, metal, rough, emit, ek, coat, bump, scale, wear)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new("m")
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*hexc(col), 1)
    b.inputs["Metallic"].default_value, b.inputs["Roughness"].default_value, b.inputs["Coat Weight"].default_value = metal, rough, coat
    if emit:
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (*hexc(emit), 1), ek
    if bump or wear:
        tc, n = t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeTexNoise")
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value = scale, 6
        t.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if bump:
            bp = t.nodes.new("ShaderNodeBump")
            bp.inputs["Strength"].default_value = bump
            t.links.new(n.outputs[0], bp.inputs["Height"])
            t.links.new(bp.outputs[0], b.inputs["Normal"])
        if wear:
            mr = t.nodes.new("ShaderNodeMapRange")
            mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = .35, .65
            mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = max(.05, rough - wear), min(1, rough + wear)
            t.links.new(n.outputs[0], mr.inputs["Value"])
            t.links.new(mr.outputs[0], b.inputs["Roughness"])
    MATS[key] = m
    return m


def solid(v, f, m, at, rot=(0, 0, 0), bevel=0.0, smooth=False):
    import bmesh
    me = bpy.data.meshes.new("x")
    me.from_pydata(v, [], f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(m)
    o = bpy.data.objects.new("x", me)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = at, rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, 2, "ANGLE", .5
    return o


def box(c, s, m, bevel=.05, rot=(0, 0, 0)):
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2
    v = [(a * x, b * y, d * z) for d in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return solid(v, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], m, c, rot, bevel)


def bolt(x, y, z, r, h, m):
    v = [(r * math.cos(math.pi * k / 3), r * math.sin(math.pi * k / 3), q) for q in (0, h) for k in range(6)]
    solid(v, [[5, 4, 3, 2, 1, 0], [6, 7, 8, 9, 10, 11]] + [[k, (k + 1) % 6, 6 + (k + 1) % 6, 6 + k] for k in range(6)], m, (x, y, z), bevel=.06)


RIB = lambda: mat("#5b678c", 1, .32, wear=.12)
Y0, Y1 = Q.y - 14.2, Q.y + 33.2


def lights():
    area((0, Q.y + 40, 24), (0, Q.y, 0), 30, 12000, (1, .9, .78))
    area((-20, Q.y - 6, 26), (0, Q.y, -10), 14, 4200, (.35, .6, 1))
    area((20, Q.y + 6, 10), (0, Q.y, -20), 14, 3600, (.95, .35, .85))


def rib():
    """One rib with its posts, straight on: 60 by 54 units about the vanishing point's line, 20 px a unit."""
    reset(1200, 1080, 40)
    cam(60, (0, (Y0 + Y1) / 2))
    lights()
    st = RIB()
    for a in (-1, 1):
        box((a * 24.6, (Y0 + Y1) / 2, 0), (2.2, Y1 - Y0 + 3, 1.6), st, .25)
        box((a * 26.5, Y1 - 2.2, -5), (4.5, 2.2, 5), st, .4)
    box((0, Y0, 0), (50, 2.0, 1.6), st, .25)


def wall():
    """The whole wall, straight on, before the game cuts its hole: 46 by 47 units, 18 px a unit."""
    reset(828, 846, 56)
    y0, y1 = Q.y - 14, Q.y + 33
    cam(47, (0, (y0 + y1) / 2))
    lights()
    st, dk = mat("#8b96b8", 1, .30, bump=.06, scale=.8, wear=.14), mat("#3a4362", 1, .4, wear=.1)
    for a, b in ((-23, -8.7), (-8.7, 8.7), (8.7, 23)):
        for c, d in ((y0, y0 + 24), (y0 + 24, y1)):
            box(((a + b) / 2, (c + d) / 2, -1.5), (b - a - .10, d - c - .10, 3), st, .12)
    for x in (-21, -14, 14, 21):
        for y in (y0 + 2, y0 + 9, y1 - 14, y1 - 2):
            bolt(x, y, -.1, .75, .6, dk)
    box((0, y1 - 8, .1), (38, .5, .3), dk, .05)
    for k in range(10):
        box((-17 + k * 3.8, y1 - 11.4, .06), (1.5, 3.4, .2), mat("#ffb52e", .3, .45, wear=.1), .04, (0, 0, -.5))


def card():
    """The performance box: a piece of the wall with its own stepped outline, lit all round. 39 by 57 units, 20 px a unit."""
    reset(780, 1140, 48)
    cam(57, (0, 0))
    area((-14, 26, 34), (0, 0, 0), 18, 9000, (1, .9, .8))
    area((18, -20, 30), (0, 0, 0), 18, 6000, (.5, .66, 1))
    st, lit, deep = mat("#8b96b8", 1, .30, bump=.02, scale=.25, wear=.04), mat("#000000", 0, .4, "#ffe9b8", 9), mat("#0a0f20", .1, .8)
    u = 6.0
    cells = {(a, b) for a in range(6) for b in range(9) if not ((b in (0, 1) and a in (0, 5)) or (b == 8 and a in (0, 1, 4, 5)) or (b == 0 and a in (1, 4)))}
    for a, b in cells:
        x, y = (a - 2.5) * u, (4 - b) * u
        box((x, y, -.6), (u + .02, u + .02, 3), st, 0)
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            if (a + dx, b + dy) not in cells:
                box((x + dx * u / 2, y - dy * u / 2, 1.0), (.5 if dx else u + .5, .5 if dy else u + .5, .9), lit, .1)
    box((0, -3, 1.1), (31.5, 33.5, .6), deep, 1.2)


SHOTS = {"rib": rib, "wall": wall, "box": card}

if __name__ == "__main__":
    out = sys.argv[1]
    for name in sys.argv[2:] or SHOTS:
        SHOTS[name]()
        s = bpy.context.scene
        s.render.filepath = os.path.join(out, name + ".png")
        s.render.threads_mode, s.render.threads = "FIXED", int(os.environ.get("THREADS", "4"))
        bpy.ops.render.render(write_still=True)
