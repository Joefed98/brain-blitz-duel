"""Small Blender kit for the desktop mockups' worlds and set pieces (mockup tool; pictures only).
Run with a Python that has `bpy`:  python worlds.py <name> <out.png> [samples]"""
import bpy, math, random
from mathutils import Vector

def hexc(h, a=1.0):
    h = h.lstrip("#"); r, g, b = (int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), a)

def reset(w, h, samples=64, exposure=0.0, look="AgX - Medium High Contrast"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = samples
    s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.03
    s.cycles.max_bounces = 6; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 6
    s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100
    s.view_settings.view_transform = "AgX"; s.view_settings.look = look; s.view_settings.exposure = exposure
    return s

def world(col, strength=0.3):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True
    n = w.node_tree.nodes; bg = n.get("Background") or n.new("ShaderNodeBackground")
    bg.inputs[0].default_value = hexc(col); bg.inputs[1].default_value = strength

_m = {}
def mat(name, col="#888888", rough=0.5, metal=0.0, emit=None, power=0.0, noise=0.0, scale=6.0, col2=None, bump=0.0, coat=0.0, stretch=(1, 1, 1), trans=0.0, sheen=0.0):
    key = (name,); 
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = hexc(col); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = 0.12
    if trans: b.inputs["Transmission Weight"].default_value = trans
    if sheen: b.inputs["Sheen Weight"].default_value = sheen
    if emit: b.inputs["Emission Color"].default_value = hexc(emit); b.inputs["Emission Strength"].default_value = power
    if col2 or bump:
        tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch
        nz = nt.nodes.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = scale; nz.inputs["Detail"].default_value = 8; nz.inputs["Roughness"].default_value = 0.62
        nt.links.new(tc.outputs["Object"], mp.inputs[0]); nt.links.new(mp.outputs[0], nz.inputs["Vector"])
        if col2:
            r = nt.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = 0.36; r.color_ramp.elements[1].position = 0.66
            r.color_ramp.elements[0].color = hexc(col); r.color_ramp.elements[1].color = hexc(col2)
            nt.links.new(nz.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
        if bump:
            bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = 0.02
            nt.links.new(nz.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
    return m

def _finish(o, m, bevel=0.0, seg=3, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel:
        md = o.modifiers.new("b", "BEVEL"); md.width = bevel; md.segments = seg; md.limit_method = "ANGLE"
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel:
            wn = o.modifiers.new("wn", "WEIGHTED_NORMAL"); wn.keep_sharp = True
    return o

def box(x, y, z, sx, sy, sz, m, bevel=0.01, rot=(0, 0, 0)):
    """Centre and full size."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot); o = bpy.context.object
    o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, m, bevel)

def cyl(x, y, z, r, h, m, bevel=0.0, rot=(0, 0, 0), v=48, r2=None):
    if r2 is None: bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, vertices=v, location=(x, y, z), rotation=rot)
    else: bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2, depth=h, vertices=v, location=(x, y, z), rotation=rot)
    o = bpy.context.object; _finish(o, m, bevel or 0.0005, 2); return o

def sph(x, y, z, r, m, scale=(1, 1, 1), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=seg, ring_count=seg // 2, location=(x, y, z)); o = bpy.context.object; o.scale = scale
    return _finish(o, m)

def torus(x, y, z, R, r, m, rot=(0, 0, 0), flat=None, v=128):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=v, minor_segments=14, location=(x, y, z), rotation=rot); o = bpy.context.object
    if flat: o.scale = (1, 1, flat)
    return _finish(o, m)

def lathe(x, y, z, prof, m, v=40, rot=(0, 0, 0), s=1.0):
    """prof: [(radius, height)…] from the foot up."""
    vs, fs = [], []
    for r, h in prof:
        for i in range(v): a = 2 * math.pi * i / v; vs.append((r * s * math.cos(a), r * s * math.sin(a), h * s))
    for j in range(len(prof) - 1):
        for i in range(v): k = (i + 1) % v; fs.append((j * v + i, j * v + k, (j + 1) * v + k, (j + 1) * v + i))
    me = bpy.data.meshes.new("l"); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new("l", me); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = rot
    return _finish(o, m)

def tube(pts, r, m, cyclic=False):
    c = bpy.data.curves.new("t", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = 16
    sp = c.splines.new("BEZIER"); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = cyclic
    for p, q in zip(sp.bezier_points, pts): p.co = q; p.handle_left_type = p.handle_right_type = "AUTO"
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); c.materials.append(m); return o

def poly(pts, y0, y1, m, bevel=0.0):
    """A flat shape in x,z pushed from y0 to y1."""
    n = len(pts); vs = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    fs = [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, n + i, n + (i + 1) % n, (i + 1) % n] for i in range(n)]
    me = bpy.data.meshes.new("p"); me.from_pydata(vs, [], fs); me.validate(); me.update()
    o = bpy.data.objects.new("p", me); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode="OBJECT"); o.select_set(False)
    return _finish(o, m, bevel, smooth=bool(bevel))

def area(x, y, z, power, col, size=1.0, target=(0, 0, 0), sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = hexc(col)[:3]; l.size = size
    if sy: l.shape = "RECTANGLE"; l.size_y = sy
    o = bpy.data.objects.new("a", l); bpy.context.collection.objects.link(o); o.location = (x, y, z)
    o.rotation_euler = (Vector(target) - Vector((x, y, z))).to_track_quat("-Z", "Y").to_euler(); return o

def point(x, y, z, power, col, r=0.05):
    l = bpy.data.lights.new("p", "POINT"); l.energy = power; l.color = hexc(col)[:3]; l.shadow_soft_size = r
    o = bpy.data.objects.new("p", l); bpy.context.collection.objects.link(o); o.location = (x, y, z); return o

def cam(loc, target, lens=30, fstop=None, focus=None):
    c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus or (Vector(target) - Vector(loc)).length
    bpy.context.scene.camera = o; return o

def ortho(w, h):
    """1 unit = 100 px; the picture's centre is the origin; the view is from -y."""
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h) / 100; o = bpy.data.objects.new("c", c)
    bpy.context.collection.objects.link(o); o.location = (0, -30, 0); o.rotation_euler = (math.pi / 2, 0, 0); c.clip_end = 100
    bpy.context.scene.camera = o; return o

def save(path):
    s = bpy.context.scene; s.render.filepath = path; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
