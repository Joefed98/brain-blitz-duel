"""Shared Blender helpers for the trial mockups' art (Blender 5.3 as a Python module, outside the project).
   <venv>/bin/python art/<game>.py [names…]    writes ../assets/<game>/*.webp and *.glb
Every sprite is a Cycles render of a model built here in code: no downloaded or generated art."""
import bpy, bmesh, math, os, random, sys, tempfile
from mathutils import Vector, Matrix, noise
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ASSETS = HERE.parent / "assets"


def lin(c):
    c /= 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hx(h, a=1.0):
    h = h.lstrip("#")
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), a)


def reset(samples=48, view="AgX", look="AgX - Punchy", exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples
    s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.cycles.seed = 1
    s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 12; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.film_transparent = True
    s.view_settings.view_transform = view
    try: s.view_settings.look = look
    except TypeError: s.view_settings.look = "None"
    s.view_settings.exposure = exposure
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    return s


def world(col, strength):
    b = bpy.context.scene.world.node_tree.nodes["Background"]
    b.inputs[0].default_value = hx(col) if isinstance(col, str) else col; b.inputs[1].default_value = strength


def world_gradient(top, mid, low, strength=1.0):
    """A soft three-tone surround, so metal and glass have something to reflect."""
    t = bpy.context.scene.world.node_tree; n, l = t.nodes, t.links
    bg = n["Background"]; tc = n.new("ShaderNodeTexCoord"); sx = n.new("ShaderNodeSeparateXYZ"); mr = n.new("ShaderNodeMapRange"); r = n.new("ShaderNodeValToRGB")
    mr.inputs[1].default_value = -1; mr.inputs[2].default_value = 1
    l.new(tc.outputs["Generated"], sx.inputs[0]); l.new(sx.outputs["Z"], mr.inputs[0]); l.new(mr.outputs[0], r.inputs[0])
    e = r.color_ramp.elements; e[0].color = hx(low); e[1].color = hx(top); m = e.new(0.5); m.color = hx(mid)
    l.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = strength


def sun(direction, power, col="#ffffff", angle=2.0):
    d = bpy.data.lights.new("sun", "SUN"); d.energy = power; d.color = hx(col)[:3]; d.angle = math.radians(angle)
    o = bpy.data.objects.new("sun", d); bpy.context.collection.objects.link(o)
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector(direction).normalized().to_track_quat("Z", "Y")
    return o


def area(loc, target, power, size, col="#ffffff"):
    d = bpy.data.lights.new("area", "AREA"); d.energy = power; d.size = size; d.color = hx(col)[:3]
    o = bpy.data.objects.new("area", d); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(loc) - Vector(target)).to_track_quat("Z", "Y")
    return o


def camera(loc, target, ortho=None, fov=35, up="Y", shift=(0, 0)):
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = loc; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector(loc) - Vector(target)).to_track_quat("Z", up)
    c.clip_end = 20000
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    else: c.angle = math.radians(fov)
    c.shift_x, c.shift_y = shift
    return o


class Mat:
    """A principled material with a node graph helper."""
    def __init__(self, name, col="#888888", metal=0.0, rough=0.5, **kw):
        m = bpy.data.materials.new(name); m.use_nodes = True; self.m = m; self.t = m.node_tree; self.n = self.t.nodes; self.l = self.t.links
        self.b = self.n["Principled BSDF"]
        self.set("Base Color", hx(col) if isinstance(col, str) else col); self.set("Metallic", metal); self.set("Roughness", rough)
        for k, v in kw.items(): self.set(k.replace("_", " "), hx(v) if isinstance(v, str) else v)

    def set(self, k, v):
        i = self.b.inputs[k]
        if hasattr(v, "is_output") or v.__class__.__name__.startswith("NodeSocket"): self.l.new(v, i)
        else: i.default_value = v
        return self

    def node(self, kind, inputs=None, **props):
        nd = self.n.new("ShaderNode" + kind)
        for k, v in props.items(): setattr(nd, k, v)
        for k, v in (inputs or {}).items():
            s = nd.inputs[k]
            if v.__class__.__name__.startswith("NodeSocket"): self.l.new(v, s)
            else: s.default_value = v
        return nd

    def coord(self, kind="Object"): return self.node("TexCoord").outputs[kind]

    def noise(self, scale, detail=8, rough=0.55, dist=0.0, vec=None, out="Fac"):
        nd = self.node("TexNoise", {"Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": dist, "Vector": vec or self.coord()})
        return nd.outputs[0] if out == "Fac" else nd.outputs[1]

    def voronoi(self, scale, feature="F1", vec=None, rand=1.0, out=0):
        nd = self.node("TexVoronoi", feature=feature); nd.inputs["Scale"].default_value = scale; nd.inputs["Randomness"].default_value = rand
        self.l.new(vec or self.coord(), nd.inputs["Vector"]); return nd.outputs[out]

    def ramp(self, fac, stops, interp="LINEAR"):
        nd = self.node("ValToRGB", {0: fac}); e = nd.color_ramp.elements; nd.color_ramp.interpolation = interp
        while len(e) > 1: e.remove(e[-1])
        e[0].position = stops[0][0]; e[0].color = self._c(stops[0][1])
        for p, c in stops[1:]: x = e.new(p); x.color = self._c(c)
        return nd.outputs[0]

    @staticmethod
    def _c(c): return hx(c) if isinstance(c, str) else (c, c, c, 1) if isinstance(c, (int, float)) else c

    def mix(self, fac, a, b, blend="MIX"):
        nd = self.node("MixRGB", {0: fac}, blend_type=blend)
        for i, v in ((1, a), (2, b)):
            if v.__class__.__name__.startswith("NodeSocket"): self.l.new(v, nd.inputs[i])
            else: nd.inputs[i].default_value = self._c(v)
        return nd.outputs[0]

    def math(self, op, a, b=0.0, clamp=False):
        nd = self.node("Math", operation=op, use_clamp=clamp)
        for i, v in ((0, a), (1, b)):
            if v.__class__.__name__.startswith("NodeSocket"): self.l.new(v, nd.inputs[i])
            else: nd.inputs[i].default_value = v
        return nd.outputs[0]

    def bump(self, height, strength=0.4, dist=0.05, normal=None):
        nd = self.node("Bump", {"Height": height, "Strength": strength, "Distance": dist})
        if normal: self.l.new(normal, nd.inputs["Normal"])
        self.set("Normal", nd.outputs[0]); return nd.outputs[0]

    def edges(self, radius=0.03, samples=6):
        """0..1, brighter on worn edges (the bevel trick)."""
        bv = self.node("Bevel", samples=samples); bv.inputs[0].default_value = radius; geo = self.node("NewGeometry")
        d = self.node("VectorMath", operation="DOT_PRODUCT"); self.l.new(bv.outputs[0], d.inputs[0]); self.l.new(geo.outputs["Normal"], d.inputs[1])
        return self.math("SUBTRACT", 1.0, d.outputs["Value"], True)

    def ao(self, dist=0.4, samples=6):
        nd = self.node("AmbientOcclusion", samples=samples); nd.inputs["Distance"].default_value = dist; return nd.outputs["AO"]

    def emit(self, col, strength): self.set("Emission Color", hx(col) if isinstance(col, str) else col); self.set("Emission Strength", strength); return self


def obj(name, me, mat=None, parent=None):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if mat: o.data.materials.append(mat.m if isinstance(mat, Mat) else mat)
    if parent: o.parent = parent
    return o


def mesh(verts, faces, name="m", mat=None, smooth=False, parent=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate(); me.update()
    if smooth: me.shade_smooth()
    return obj(name, me, mat, parent)


def bm_obj(fn, name="m", mat=None, smooth=False, parent=None):
    bm = bmesh.new(); fn(bm); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth()
    return obj(name, me, mat, parent)


def bevel(o, w=0.02, seg=2, angle=35, harden=True):
    m = o.modifiers.new("bev", "BEVEL"); m.width = w; m.segments = seg; m.limit_method = "ANGLE"; m.angle_limit = math.radians(angle); m.harden_normals = harden
    o.data.shade_smooth(); return o


def subsurf(o, lv=2):
    m = o.modifiers.new("sub", "SUBSURF"); m.levels = lv; m.render_levels = lv; o.data.shade_smooth(); return o


def box(size, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.02, seg=2, parent=None, taper=None):
    """A bevelled block; taper=(tx,ty) shrinks the top face."""
    x, y, z = (s / 2 for s in size); tx, ty = taper or (1, 1)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * tx, -y * ty, z), (x * tx, -y * ty, z), (x * tx, y * ty, z), (-x * tx, y * ty, z)]
    o = mesh(v, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], "box", mat, parent=parent)
    o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, bev, seg)
    return o


def cyl(r, h, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, seg=32, bev=0.01, r2=None, parent=None):
    o = bm_obj(lambda bm: bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h), "cyl", mat, parent=parent)
    o.location = loc; o.rotation_euler = rot
    if bev: bevel(o, bev, 2)
    else: o.data.shade_smooth()
    return o


def lathe(profile, seg=48, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, parent=None, sharp=30):
    """Turns (r, z) points round z."""
    v = []; f = []; n = len(profile)
    for i in range(seg):
        a = math.tau * i / seg
        for r, z in profile: v.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(seg):
        j = (i + 1) % seg
        for k in range(n - 1): f.append((i * n + k, j * n + k, j * n + k + 1, i * n + k + 1))
    o = mesh(v, f, "lathe", mat, True, parent)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    o.data.shade_smooth()
    m = o.modifiers.new("es", "EDGE_SPLIT"); m.split_angle = math.radians(sharp)
    o.location = loc; o.rotation_euler = rot; return o


def sphere(r, loc=(0, 0, 0), mat=None, sub=5, parent=None, scale=None, ico=True):
    o = bm_obj(lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r) if ico else bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=r), "sph", mat, True, parent)
    o.location = loc
    if scale: o.scale = scale
    return o


def tube(points, radius, mat=None, seg=8, parent=None, radii=None, name="tube"):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = radius; cu.bevel_resolution = seg // 2; cu.use_fill_caps = True; cu.resolution_u = 6
    s = cu.splines.new("NURBS" if len(points) > 3 else "POLY"); s.points.add(len(points) - 1)
    for i, p in enumerate(points): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    if s.type == "NURBS": s.use_endpoint_u = True; s.order_u = 4
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o)
    if mat: cu.materials.append(mat.m)
    if parent: o.parent = parent
    return o


def empty(loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if parent: o.parent = parent
    return o


def render(path, w, h, samples=None, crop=False, quality=92, keep_png=False):
    s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    if samples: s.cycles.samples = samples
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if s.render.film_transparent else "RGB"; s.render.image_settings.color_depth = "8"
    path = ASSETS / path; path.parent.mkdir(parents=True, exist_ok=True)
    tmp = tempfile.mktemp(suffix=".png"); s.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im = Image.open(tmp)
    if crop: im = im.crop(im.getbbox())
    im.save(path, "WEBP", quality=quality, method=5); os.unlink(tmp); print("wrote", path.name, im.size, flush=True)
    return im.size


def want(name): return len(sys.argv) < 2 or name in sys.argv[1:]
