"""Round 3's Blender kit: shapes, materials, camera, light and render. Pictures only. Run with a Python that has bpy (pip install bpy)."""
import bpy, math, random, json, os, sys
import numpy as np
from mathutils import Vector as V, Matrix, Euler, Quaternion
from bpy_extras.object_utils import world_to_camera_view
HERE = os.path.dirname(os.path.abspath(__file__)); HOME = os.path.dirname(os.path.dirname(HERE)); ART = os.path.join(os.path.dirname(HOME), "round-2", "assets", "art")
OUT = os.environ.get("OUT", os.path.join(HOME, "frames")); DRAFT = os.environ.get("DRAFT") == "1"
D, C = bpy.data, bpy.context
tau = math.tau
def lin(h, k=1.0):
    if not isinstance(h, str): return (*h[:3], 1)
    f = lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) * k for i in (1, 3, 5)) + (1,)
def mix(a, b, t): return "#" + "".join(f"{round(int(a[i:i+2],16)+(int(b[i:i+2],16)-int(a[i:i+2],16))*t):02x}" for i in (1, 3, 5))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); MESH.clear()
MATS, MESH = {}, {}
# ---------------------------------------------------------------- materials
def nodes(m): m.use_nodes = True; return m.node_tree, m.node_tree.nodes, m.node_tree.links
def mat(c, rough=.5, metal=0, coat=0, sheen=0, bump=0, bs=40, emit=None, ek=0, alpha=1, trans=0, sss=0, spec=.5, var=0, vs=3, var2=None, rv=0, ior=1.45, key=None, detail=6, stretch=None):
    """A principled material. var: how far the colour wanders towards var2 (noise at vs). bump: height of fine noise at bs. rv: roughness wander."""
    k = key or (c, rough, metal, coat, sheen, bump, bs, emit, ek, alpha, trans, sss, spec, var, vs, var2, rv, ior, detail, str(stretch))
    if k in MATS: return MATS[k]
    m = D.materials.new("m"); t, N, L = nodes(m); p = N["Principled BSDF"]; I = p.inputs
    I["Base Color"].default_value = lin(c); I["Roughness"].default_value = rough; I["Metallic"].default_value = metal; I["Coat Weight"].default_value = coat; I["Coat Roughness"].default_value = .08
    I["Sheen Weight"].default_value = sheen; I["Sheen Roughness"].default_value = .4; I["Specular IOR Level"].default_value = spec; I["IOR"].default_value = ior; I["Transmission Weight"].default_value = trans; I["Alpha"].default_value = alpha
    if sheen: I["Sheen Tint"].default_value = lin(mix(c, "#ffffff", .5)) if isinstance(c, str) else (1, 1, 1, 1)
    if sss: I["Subsurface Weight"].default_value = sss; I["Subsurface Scale"].default_value = .12
    if emit: I["Emission Color"].default_value = lin(emit); I["Emission Strength"].default_value = ek
    if var or bump or rv:
        co = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); L.new(co.outputs["Object"], mp.inputs[0])
        if stretch: mp.inputs["Scale"].default_value = stretch
        def noise(s, d=detail, r=.6): n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = s; n.inputs["Detail"].default_value = d; n.inputs["Roughness"].default_value = r; L.new(mp.outputs[0], n.inputs["Vector"]); return n
        if var:
            n = noise(vs); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .65; r.inputs[4].default_value = var; L.new(n.outputs[0], r.inputs[0])
            x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[6].default_value = lin(c); x.inputs[7].default_value = lin(var2 or mix(c, "#000000", .45)); L.new(r.outputs[0], x.inputs[0]); L.new(x.outputs[2], I["Base Color"])
        if rv: n = noise(vs * 2.3); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = max(0, rough - rv); r.inputs[4].default_value = min(1, rough + rv); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], I["Roughness"])
        if bump: n = noise(bs, 5); b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = min(1, bump); b.inputs["Distance"].default_value = .02 * max(1, bump); L.new(n.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], I["Normal"])
    MATS[k] = m; return m
def glow(c, k=6, key=None):
    kk = key or ("glow", c, k)
    if kk in MATS: return MATS[kk]
    m = D.materials.new("g"); t, N, L = nodes(m); N.clear(); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k; o = N.new("ShaderNodeOutputMaterial"); L.new(e.outputs[0], o.inputs[0]); MATS[kk] = m; return m
def ghost(c, k=1.0, a=.5, key=None):
    """See-through light: emission mixed with nothing. For beams, halos and warning zones."""
    kk = key or ("ghost", c, k, a)
    if kk in MATS: return MATS[kk]
    m = D.materials.new("h"); t, N, L = nodes(m); N.clear(); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k; tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); x.inputs[0].default_value = a; o = N.new("ShaderNodeOutputMaterial")
    L.new(tr.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); MATS[kk] = m; return m
def image(path):
    n = os.path.basename(path); return D.images.get(n) or D.images.load(path)
# ---------------------------------------------------------------- shapes
def obj(me, m=None, at=(0, 0, 0), rot=(0, 0, 0), s=1, parent=None, name="o"):
    o = D.objects.new(name, me); C.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.scale = (s, s, s) if isinstance(s, (int, float)) else s
    if m is not None:
        if len(me.materials) == 0: me.materials.append(None)
        o.material_slots[0].link = "OBJECT"; o.material_slots[0].material = m
    if parent: o.parent = parent
    return o
def empty(at=(0, 0, 0), rot=(0, 0, 0), s=1, parent=None):
    o = D.objects.new("e", None); C.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.scale = (s, s, s) if isinstance(s, (int, float)) else s
    if parent: o.parent = parent
    return o
def make(key, verts, faces, smooth=True, uv=None):
    me = D.meshes.new("k"); me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    if smooth: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if uv is not None:
        l = me.uv_layers.new(); idx = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", idx); l.data.foreach_set("uv", np.asarray(uv, dtype=np.float32)[idx].ravel())
    if key is not None: MESH[key] = me
    return me
def sgn(v, p): return np.sign(v) * np.abs(v) ** p
def blob(e=1.0, n=1.0, u=48, v=28, key=None):
    """A unit superellipsoid: 1 is a ball, towards 0 is a box with soft edges."""
    k = ("blob", e, n, u, v)
    if k in MESH: return MESH[k]
    a = np.linspace(-math.pi, math.pi, u, endpoint=False); b = np.linspace(-math.pi / 2, math.pi / 2, v + 1)[1:-1]
    P = [(0, 0, -1)] + [(float(sgn(math.cos(y), n) * sgn(math.cos(x), e)), float(sgn(math.cos(y), n) * sgn(math.sin(x), e)), float(sgn(math.sin(y), n))) for y in b for x in a] + [(0, 0, 1)]
    F = [(0, 1 + (i + 1) % u, 1 + i) for i in range(u)] + [(1 + j * u + i, 1 + j * u + (i + 1) % u, 1 + (j + 1) * u + (i + 1) % u, 1 + (j + 1) * u + i) for j in range(len(b) - 1) for i in range(u)]
    q = 1 + (len(b) - 1) * u; F += [(q + i, q + (i + 1) % u, len(P) - 1) for i in range(u)]
    return make(k, P, F)
def lathe(prof, u=48, key=None, smooth=True, arc=tau):
    k = ("lathe", tuple(prof), u, smooth, arc)
    if k in MESH: return MESH[k]
    full = arc >= tau - 1e-6; n = u if full else u + 1; P = [(r * math.cos(arc * i / u), r * math.sin(arc * i / u), z) for r, z in prof for i in range(n)]
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n if full else u)]
    return make(k, P, F, smooth)
def torus(R, r, u=64, v=14): return lathe([(R + r * math.cos(t), r * math.sin(t)) for t in np.linspace(0, tau, v + 1)], u)
def box(x, y, z, bev=.03, seg=3):
    k = ("box", x, y, z, bev, seg)
    if k in MESH: return MESH[k]
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, .49 * min(x, y, z)), segments=seg, affect="EDGES", profile=.6)
    me = D.meshes.new("b"); bm.to_mesh(me); bm.free()
    if bev: me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.7)
    MESH[k] = me; return me
def cyl(r, h, bev=.02, u=48, r2=None):
    r2 = r if r2 is None else r2; b = min(bev, r * .4, h * .4)
    me = lathe([(0, 0), (r - b, 0), (r - b * .3, b * .3), (r, b), (r2, h - b), (r2 - b * .3, h - b * .3), (r2 - b, h), (0, h)], u); return me
def plate(pts, z0, z1, bev=0, key=None):
    """A flat outline (x, y) pulled up from z0 to z1."""
    import bmesh
    if key and key in MESH: return MESH[key]
    bm = bmesh.new(); vs = [bm.verts.new((x, y, z0)) for x, y in pts]; f = bm.faces.new(vs); f.normal_update()
    if f.normal.z > 0: f.normal_flip()
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); up = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]; bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=up); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev:
        e = [e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .5]; bmesh.ops.bevel(bm, geom=e, offset=bev, segments=2, affect="EDGES", profile=.6)
    me = D.meshes.new("p"); bm.to_mesh(me); bm.free(); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.6)
    if key: MESH[key] = me
    return me
def tube(pts, rad, v=12, smooth_n=10, closed=False):
    """A smooth round limb through points. rad: one radius or one per point."""
    P = np.array(pts, float); R = np.full(len(P), rad, float) if np.isscalar(rad) else np.array(rad, float)
    if smooth_n > 1:
        n = len(P); T = np.linspace(0, n if closed else n - 1, (n if closed else n - 1) * smooth_n + 1); Q, S = [], []
        g = (lambda i: P[i % n]) if closed else (lambda i: P[min(max(i, 0), n - 1)]); gr = (lambda i: R[i % n]) if closed else (lambda i: R[min(max(i, 0), n - 1)])
        for t in T:
            i = min(int(t), n - 1 if closed else n - 2); f = t - i; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
            Q.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)); S.append(gr(i) + (gr(i + 1) - gr(i)) * (f * f * (3 - 2 * f)))
        P, R = np.array(Q), np.array(S)
    d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
    up = np.array([0, 0, 1.]) if abs(d[0][2]) < .9 else np.array([1., 0, 0]); X = np.cross(d[0], up); X /= np.linalg.norm(X); W = []
    for i in range(len(P)):
        X = X - d[i] * X.dot(d[i]); X /= np.linalg.norm(X) + 1e-9; Y = np.cross(d[i], X); W += [P[i] + R[i] * (X * math.cos(a) + Y * math.sin(a)) for a in np.linspace(0, tau, v, endpoint=False)]
    n = len(P); F = [(j * v + i, j * v + (i + 1) % v, (j + 1) * v + (i + 1) % v, (j + 1) * v + i) for j in range(n - 1) for i in range(v)] + [tuple(range(v))[::-1], tuple((n - 1) * v + i for i in range(v))]
    return make(None, W, F)
def grid(nx, ny, f, key=None, uv=True):
    P = [f(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]; w = nx + 1
    return make(key, P, [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(ny) for i in range(nx)], True, [(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)] if uv else None)
def text(s, size=1, depth=.03, m=None, at=(0, 0, 0), rot=(0, 0, 0), parent=None, stretch=1):
    c = D.curves.new("t", "FONT"); c.body = s; c.size = size; c.extrude = depth; c.bevel_depth = .006 * size; c.align_x = "CENTER"; c.align_y = "CENTER"; f = os.environ.get("FONT")
    if f: c.font = D.fonts.get(os.path.basename(f)) or D.fonts.load(f)
    o = D.objects.new("t", c); C.scene.collection.objects.link(o); c.materials.append(m); o.location = at; o.rotation_euler = rot; o.scale = (stretch, 1, 1); o.parent = parent; return o
def fur(o, n, length, m, rad=.004, seed=1, keep=None, comb=(0, 0, -.35), jitter=.35, pts=4):
    """Short hair over a mesh object: real strands, so edges go soft in the light."""
    me = o.data; r = np.random.default_rng(seed); nt = len(me.loop_triangles) if me.loop_triangles else (me.calc_loop_triangles() or len(me.loop_triangles)); T = np.empty(nt * 3, int); me.loop_triangles.foreach_get("vertices", T); T = T.reshape(-1, 3)
    P = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", P); P = P.reshape(-1, 3).astype(float); Nn = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("normal", Nn); Nn = Nn.reshape(-1, 3).astype(float)
    A = np.linalg.norm(np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]), axis=1); t = r.choice(len(T), n, p=A / A.sum()); w = r.dirichlet((1, 1, 1), n)
    p = (P[T[t]] * w[:, :, None]).sum(1); d = (Nn[T[t]] * w[:, :, None]).sum(1); d /= np.linalg.norm(d, axis=1)[:, None]
    if keep is not None: k = keep(p); p, d = p[k], d[k]
    n = len(p); g = np.array(comb, float); L = length * r.uniform(.6, 1.15, n)[:, None]; J = r.normal(0, jitter, (n, 3)); X = []
    for i in range(pts): f = i / (pts - 1); X.append(p + d * L * f + (g + J) * L * f * f * .8)
    X = np.stack(X, 1).reshape(-1, 3); hc = D.hair_curves.new("fur"); hc.add_curves([pts] * n); hc.attributes["position"].data.foreach_set("vector", X.astype(np.float32).ravel())
    ra = hc.attributes.new("radius", "FLOAT", "POINT"); ra.data.foreach_set("value", np.tile(np.linspace(1, .25, pts) * rad, n).astype(np.float32)); hc.materials.append(m); h = D.objects.new("fur", hc); C.scene.collection.objects.link(h); h.parent = o; return h
# ---------------------------------------------------------------- light, camera, render
def light(kind, at, look=(0, 0, 0), e=100, c="#ffffff", size=1, angle=None, spot=None, blend=.4, vis=False):
    l = D.lights.new("l", kind); l.energy = e; l.color = lin(c)[:3]
    if kind == "SUN": l.angle = angle if angle is not None else .02
    elif kind == "AREA": l.size = size
    else: l.shadow_soft_size = size
    if kind == "SPOT": l.spot_size = spot or .8; l.spot_blend = blend
    o = D.objects.new("l", l); C.scene.collection.objects.link(o); o.location = at; o.rotation_euler = (V(look) - V(at)).to_track_quat("-Z", "Y").to_euler(); o.visible_camera = vis; return o
def world(stops=None, k=1, sky=None):
    """stops: [(height -1..1, colour)] a painted sky. sky: dict for the physical sky."""
    w = D.worlds.new("w"); C.scene.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links; bg = N["Background"]; bg.inputs[1].default_value = k
    if sky: s = N.new("ShaderNodeTexSky"); [setattr(s, a, b) for a, b in sky.items()]; L.new(s.outputs[0], bg.inputs[0]); return w
    co = N.new("ShaderNodeTexCoord"); se = N.new("ShaderNodeSeparateXYZ"); L.new(co.outputs["Generated"], se.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = -1; L.new(se.outputs[2], r.inputs[0]); cr = N.new("ShaderNodeValToRGB"); L.new(r.outputs[0], cr.inputs[0]); L.new(cr.outputs[0], bg.inputs[0]); E = cr.color_ramp.elements
    for i, (z, c) in enumerate(stops): e = E[i] if i < 2 else E.new(1); e.position = (z + 1) / 2; e.color = lin(c)
    return w
def camera(at, look, fov=35, w=1920, h=944, fstop=None, focus=None, roll=0, shift=(0, 0)):
    c = D.cameras.new("c"); c.sensor_fit = "HORIZONTAL"; c.angle = math.radians(fov); c.shift_x, c.shift_y = shift; c.clip_end = 2000; o = D.objects.new("c", c); C.scene.collection.objects.link(o); o.location = at; q = (V(look) - V(at)).to_track_quat("-Z", "Y"); o.rotation_euler = (q @ Quaternion((0, 0, 1), roll)).to_euler()
    if fstop: c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = focus if focus else (V(look) - V(at)).length
    C.scene.camera = o; C.scene.render.resolution_x, C.scene.render.resolution_y = w, h; return o
def px(p):
    r = C.scene.render; v = world_to_camera_view(C.scene, C.scene.camera, V(p)); return [round(v.x * r.resolution_x, 1), round((1 - v.y) * r.resolution_y, 1), round(v.z, 2)]
def render(name, spp=64, exposure=0, look="None", view="Khronos PBR Neutral", marks=None, clear=False, bounces=6, bloom=None, pct=None, clamp=8):
    s = C.scene; s.render.engine = "CYCLES"; y = s.cycles; y.device = "CPU"; y.samples = max(8, spp // 4) if DRAFT else spp; y.use_adaptive_sampling = True; y.adaptive_threshold = .02 if not DRAFT else .06; y.use_denoising = True; y.denoiser = "OPENIMAGEDENOISE"
    y.max_bounces = bounces; y.diffuse_bounces = 3; y.glossy_bounces = 4; y.transmission_bounces = 8; y.transparent_max_bounces = 24; y.sample_clamp_indirect = clamp; y.caustics_reflective = y.caustics_refractive = False; y.blur_glossy = .5
    s.view_settings.view_transform = view
    try: s.view_settings.look = look
    except TypeError: s.view_settings.look = "None"
    s.view_settings.exposure = exposure; s.render.film_transparent = clear; s.render.resolution_percentage = pct or (50 if DRAFT else 100); s.render.threads_mode = "AUTO"; s.render.use_persistent_data = True
    f = os.path.join(OUT, name + ".png"); os.makedirs(os.path.dirname(f), exist_ok=True); s.render.filepath = f; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if clear else "RGB"
    import time; t = time.time(); C.view_layer.update()
    if marks is not None: json.dump({k: px(v) for k, v in marks.items()}, open(f[:-4] + ".json", "w"))
    sys.stdout.flush(); fd = os.dup(1); nul = os.open(os.devnull, os.O_WRONLY); os.dup2(nul, 1)
    try: bpy.ops.render.render(write_still=True)
    finally: os.dup2(fd, 1)
    print(f"{name} {time.time()-t:.0f}s", flush=True); return f
