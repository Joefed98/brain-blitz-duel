"""Shared Blender helpers for the Strategy mockups' models and renders (bpy 5.3; Cycles on the CPU, fixed seeds)."""
import math
import os
import sys

import bpy
from mathutils import Vector
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(os.path.dirname(HERE), "art")
TMP = os.environ.get("RENDER_TMP", "/tmp")


def lin(h):
    h = h.lstrip("#")
    c = [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c)


def reset(w=256, h=256, samples=96, look="AgX - Medium High Contrast", view="AgX"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.seed = 7
    s.cycles.max_bounces = 12
    s.cycles.transmission_bounces = 12
    s.cycles.caustics_refractive = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.film_transparent = True
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA"
    s.view_settings.view_transform = view
    s.view_settings.look = look
    world((0, 0, 0), 0)
    return s


def world(c, k):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value = (*c, 1)
    b.inputs[1].default_value = k


def pbr(name, c, metal=0.0, rough=0.4, trans=0.0, ior=1.45, coat=0.0, emit=None, k=0.0, sss=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*(lin(c) if isinstance(c, str) else c), 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Transmission Weight"].default_value = trans
    b.inputs["IOR"].default_value = ior
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.03
    b.inputs["Subsurface Weight"].default_value = sss
    b.inputs["Alpha"].default_value = alpha
    if emit:
        b.inputs["Emission Color"].default_value = (*lin(emit), 1)
        b.inputs["Emission Strength"].default_value = k
    return m


def look(o, t):
    o.rotation_euler = (Vector(t) - o.location).to_track_quat("-Z", "Y").to_euler()


def cam(loc, tgt, ortho=None, lens=60):
    c = bpy.data.cameras.new("c")
    o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o)
    bpy.context.scene.camera = o
    o.location = loc
    look(o, tgt)
    c.lens = lens
    if ortho:
        c.type = "ORTHO"
        c.ortho_scale = ortho
    return o


def area(loc, tgt, e, size, c=(1, 1, 1), y=None):
    l = bpy.data.lights.new("a", "AREA")
    l.energy, l.size, l.color = e, size, c
    if y:
        l.shape, l.size_y = "RECTANGLE", y
    o = bpy.data.objects.new("a", l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look(o, tgt)
    return o


def link(name, verts, faces, mat=None, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def active(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def bevel(o, w=0.02, seg=3, angle=30):
    m = o.modifiers.new("b", "BEVEL")
    m.width, m.segments, m.limit_method, m.angle_limit = w, seg, "ANGLE", math.radians(angle)
    m.harden_normals = False
    return o


def shade_auto(o, deg=35):
    active(o)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(deg))
    return o


def box(name, size, at, mat=None, bev=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        o.data.materials.append(mat)
    if bev:
        bevel(o, bev)
        shade_auto(o)
    return o


def cyl(name, r, h, at, mat=None, n=40, bev=0.0, rot=(0, 0, 0), r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=at, vertices=n, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, location=at, vertices=n, rotation=rot)
    o = bpy.context.object
    o.name = name
    if mat:
        o.data.materials.append(mat)
    if bev:
        bevel(o, bev)
    shade_auto(o)
    return o


def ball(name, r, at, mat=None, scale=(1, 1, 1), seg=40):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=at, segments=seg, ring_count=seg // 2)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.shade_smooth()
    if mat:
        o.data.materials.append(mat)
    return o


def torus(name, R, r, at, mat=None, rot=(0, 0, 0), a=64, b=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=at, rotation=rot, major_segments=a, minor_segments=b)
    o = bpy.context.object
    o.name = name
    bpy.ops.object.shade_smooth()
    if mat:
        o.data.materials.append(mat)
    return o


def render(name, out=None, size=None, q=92, pad=None):
    p = os.path.join(TMP, name + ".png")
    s = bpy.context.scene
    s.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = Image.open(p).convert("RGBA")
    if size:
        im = im.resize(size if isinstance(size, tuple) else (size, size), Image.LANCZOS)
    os.makedirs(ART, exist_ok=True)
    im.save(os.path.join(ART, (out or name) + ".webp"), "WEBP", quality=q, method=6)
    return im


def want(name):
    a = [x for x in sys.argv[1:] if not x.startswith("-")]
    return not a or any(name.startswith(x) for x in a)
