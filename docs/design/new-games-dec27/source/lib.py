"""Shared modelling for the pictures: 1 unit = 10 px of the 390 by 792 play area, camera straight on, y up."""
import bpy, math, random, json, sys, os
from mathutils import Vector, Matrix, noise
W, H = 390, 792
def reset(samples=40, scale=2, transparent=True, w=W, h=H):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = "CYCLES"; q_ = os.environ.get("QUICK"); scale = 1 if q_ else scale; sc.cycles.samples = 9 if q_ else samples; sc.cycles.use_denoising = True; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .1
    sc.cycles.max_bounces = 6; sc.cycles.transmission_bounces = 6; sc.cycles.transparent_max_bounces = 8; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = round(w * scale), round(h * scale); sc.render.film_transparent = transparent; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.threads_mode = "FIXED"; sc.render.threads = int(os.environ.get("THREADS", "4"))
    wd = bpy.data.worlds.new("w"); sc.world = wd; wd.use_nodes = True; return sc
def world(col=(.02, .03, .06), k=1.0, top=None):
    nt = bpy.context.scene.world.node_tree; bg = nt.nodes["Background"]
    if top:
        tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); rp = nt.nodes.new("ShaderNodeValToRGB"); nt.links.new(tc.outputs["Generated"], sp.inputs[0]); mp = nt.nodes.new("ShaderNodeMapRange"); mp.inputs["From Min"].default_value = -1; nt.links.new(sp.outputs[top[3] if len(top) > 3 else "Y"], mp.inputs["Value"]); nt.links.new(mp.outputs[0], rp.inputs[0]); rp.color_ramp.elements[0].color = (*col, 1); rp.color_ramp.elements[1].color = (*top[:3], 1); nt.links.new(rp.outputs[0], bg.inputs[0])
    else: bg.inputs[0].default_value = (*col, 1)
    bg.inputs[1].default_value = k
def cam_ortho(h=H):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.type = "ORTHO"; c.ortho_scale = h / 10; o.location = (0, 0, 100); c.clip_end = 400; bpy.context.scene.camera = o; return o
def cam(loc, look, lens=35, shift=(0, 0)):
    c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o); c.lens = lens; c.sensor_fit = "VERTICAL"; c.sensor_height = 36; c.clip_end = 2000; o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); c.shift_x, c.shift_y = shift; bpy.context.scene.camera = o; return o
def P(x, y, z=0): return Vector(((x - W / 2) / 10, (H / 2 - y) / 10, z))
def area(loc, look, size, power, col=(1, 1, 1), sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power; l.color = col; l.size = size
    if sy: l.shape = "RECTANGLE"; l.size_y = sy
    o = bpy.data.objects.new("a", l); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); return o
def sun(d, power, col=(1, 1, 1), ang=.1):
    l = bpy.data.lights.new("s", "SUN"); l.energy = power; l.color = col; l.angle = ang; o = bpy.data.objects.new("s", l); o.rotation_euler = Vector(d).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); return o
def point(loc, power, col, r=.3):
    l = bpy.data.lights.new("p", "POINT"); l.energy = power; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new("p", l); o.location = loc; bpy.context.collection.objects.link(o); return o
def hexc(h): h = h.lstrip("#"); return tuple(((int(h[i:i + 2], 16) / 255) ** 2.2) for i in (0, 2, 4))
_m = {}
def mat(name, col="#808080", metal=1.0, rough=.3, emit=None, ek=0.0, glass=0.0, ior=1.45, coat=0.0, bump=0.0, scale=8.0, alpha=1.0, wear=0.0):
    key = (name, col, metal, rough, emit, ek, glass, coat, bump, alpha, wear)
    try:
        if key in _m and _m[key].name: return _m[key]
    except ReferenceError: pass
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*hexc(col), 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough; b.inputs["IOR"].default_value = ior; b.inputs["Transmission Weight"].default_value = glass; b.inputs["Coat Weight"].default_value = coat; b.inputs["Alpha"].default_value = alpha
    if emit: b.inputs["Emission Color"].default_value = (*hexc(emit), 1); b.inputs["Emission Strength"].default_value = ek
    if bump or wear:
        tc = nt.nodes.new("ShaderNodeTexCoord"); n = nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 6; nt.links.new(tc.outputs["Object"], n.inputs["Vector"])
        if bump: bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; nt.links.new(n.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"])
        if wear:
            mr = nt.nodes.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = .35; mr.inputs["From Max"].default_value = .65; mr.inputs["To Min"].default_value = max(.05, rough - wear); mr.inputs["To Max"].default_value = min(1, rough + wear); nt.links.new(n.outputs[0], mr.inputs["Value"]); nt.links.new(mr.outputs[0], b.inputs["Roughness"])
    _m[key] = m; return m
def obj(name, verts, faces, m=None, bevel=0.0, seg=2, smooth=False, par=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(m)
    fin(o, bevel, seg, smooth); o.parent = par; return o
def fin(o, bevel=0.0, seg=2, smooth=False):
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = .5; b.harden_normals = False
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
def recalc(o):
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def plate(pts, z0, z1, m, bevel=.08, par=None, top=1.0, seg=2, name="plate"):
    n = len(pts); cx = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n
    v = [(x, y, z0) for x, y in pts] + [(cx + (x - cx) * top, cy + (y - cy) * top, z1) for x, y in pts]
    return recalc(obj(name, v, [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)], m, bevel, seg, par=par))
def mir(pts): return pts + [(-x, y) for x, y in reversed(pts) if abs(x) > 1e-6]
def box(c, s, m, bevel=.05, par=None, rot=None, seg=2):
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2; v = [(a * x, b * y, d * z) for d in (-1, 1) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    o = obj("box", v, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], m, bevel, seg, par=par); o.location = c
    if rot: o.rotation_euler = rot
    return o
def lathe(prof, m, n=48, par=None, loc=(0, 0, 0), rot=None, smooth=True):
    v = [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for r, z in prof for k in range(n)]; f = [[i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k] for i in range(len(prof) - 1) for k in range(n)]
    f += [list(range(n))[::-1], [(len(prof) - 1) * n + k for k in range(n)]]; o = recalc(obj("lathe", v, f, m, 0, smooth=smooth, par=par)); o.location = loc
    if smooth: a = o.modifiers.new("e", "EDGE_SPLIT"); a.split_angle = .6
    if rot: o.rotation_euler = rot
    return o
def ball(r, m, loc=(0, 0, 0), par=None, sub=4, sc=None):
    import bmesh; me = bpy.data.meshes.new("ball"); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new("ball", me); bpy.context.collection.objects.link(o); me.materials.append(m); o.location = loc; o.parent = par
    for p in me.polygons: p.use_smooth = True
    if sc: o.scale = sc
    return o
def cyl(a, b, r, m, par=None, n=20, r2=None):
    a, b = Vector(a), Vector(b); L = (b - a).length; o = lathe([(r, 0), (r if r2 is None else r2, L)], m, n, par, a); o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); return o
def torus(R, r, m, loc=(0, 0, 0), rot=None, par=None, n=64, k=14):
    v = [((R + r * math.cos(2 * math.pi * j / k)) * math.cos(2 * math.pi * i / n), (R + r * math.cos(2 * math.pi * j / k)) * math.sin(2 * math.pi * i / n), r * math.sin(2 * math.pi * j / k)) for i in range(n) for j in range(k)]
    f = [[i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + (j + 1) % k, i * k + (j + 1) % k] for i in range(n) for j in range(k)]; o = obj("torus", v, f, m, smooth=True, par=par); o.location = loc
    if rot: o.rotation_euler = rot
    return o
def grp(loc=(0, 0, 0), rot=(0, 0, 0), s=1.0):
    o = bpy.data.objects.new("g", None); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s) if not isinstance(s, tuple) else s; return o
def rock(r, m, seed, loc=(0, 0, 0), sub=5, amp=.32, par=None, flat=.8):
    o = ball(r, m, loc, par, sub); off = Vector((seed * 7.3, seed * 3.1, seed * 1.7))
    for v in o.data.vertices:
        d = v.co.normalized(); a = noise.fractal(d * 1.3 + off, 1.0, 2.0, 5) * amp; c = noise.cell(d * 2.2 + off) * .10; cr = 0
        for q in range(5):
            w = Vector((math.sin(seed * 5 + q * 2.1), math.cos(seed * 3 + q * 3.7), .3 + .7 * math.sin(seed + q))).normalized(); t = (d - w).length / (.30 + .1 * math.sin(q + seed)); cr -= .13 * max(0, 1 - t * t) if t < 1 else 0; cr += .04 * math.exp(-((t - 1.05) / .12) ** 2)
        v.co = d * r * (1 + a + c * .4 + cr)
    return o
def text(s, size, m, loc=(0, 0, 0), ext=.05, font=None, par=None, rot=None, bevel=.01):
    c = bpy.data.curves.new("t", "FONT"); c.body = str(s); c.size = size; c.extrude = ext; c.bevel_depth = bevel; c.align_x = "CENTER"; c.align_y = "CENTER"
    if font: c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new("t", c); bpy.context.collection.objects.link(o); c.materials.append(m); o.location = loc; o.parent = par
    if rot: o.rotation_euler = rot
    return o
def proj(pts):
    from bpy_extras.object_utils import world_to_camera_view as w; bpy.context.view_layer.update(); sc = bpy.context.scene; r = []
    for p in pts: q = w(sc, sc.camera, Vector(p)); r.append([q.x * 390, (1 - q.y) * 792])
    return r
def quick(n=16):
    """many small lamps: let them glow without each one being a light source"""
    bpy.context.scene.cycles.samples = n
    for m in bpy.data.materials:
        if m.use_nodes: m.cycles.emission_sampling = "NONE"
def render(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
