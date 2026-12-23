"""Mock-up asset kit: Blender (bpy) modelling helpers, a denoised lightmap bake and a reflection probe for three.js."""

import bpy, bmesh, math, os, time, numpy as np
from mathutils import Vector, Matrix

S = os.environ["WORK"]
OUT = S + "/assets"
D = math.radians
MATS = {}


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hx(h, a=1.0):
    h = h.lstrip("#")
    return (lin(int(h[0:2], 16)), lin(int(h[2:4], 16)), lin(int(h[4:6], 16)), a)


def reset():
    BOXES.clear()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.view_settings.view_transform = "Standard"
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 4
    sc.cycles.caustics_reflective = False
    sc.cycles.sample_clamp_indirect = 6
    return sc


def coll(o):
    bpy.context.scene.collection.objects.link(o)
    return o


def M(
    name,
    col="#888888",
    rough=0.5,
    metal=0.0,
    coat=0.0,
    emit=None,
    power=0.0,
    tex=None,
    scale=None,
    alpha=1.0,
    coatr=0.05,
    normal=None,
):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    nt = m.node_tree
    b.inputs["Base Color"].default_value = hx(col)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coatr
    if emit:
        b.inputs["Emission Color"].default_value = hx(emit)
        b.inputs["Emission Strength"].default_value = power
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
    if tex:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = bpy.data.images.load(
            tex if tex.startswith("/") else f"{OUT}/{tex}", check_existing=True
        )
        uv = nt.nodes.new("ShaderNodeUVMap")
        uv.uv_map = "uv"
        nt.links.new(uv.outputs[0], n.inputs[0])
        nt.links.new(n.outputs[0], b.inputs["Base Color"])
    MATS[name] = m
    return m


def _fin(o, mat, bevel=0, seg=3, smooth=True, loc=(0, 0, 0), rot=(0, 0, 0), angle=35):
    if o.name not in bpy.context.scene.collection.objects:
        coll(o)
    o.location = loc
    o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    if bevel > 0:
        md = o.modifiers.new("b", "BEVEL")
        md.width = bevel
        md.segments = seg
        md.limit_method = "ANGLE"
        md.angle_limit = D(40)
        md.harden_normals = False
    if smooth:
        for p in o.data.polygons:
            p.use_smooth = True
    o["angle"] = angle
    return o


def mesh(name, bm, mat, **k):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    return _fin(o, mat, **k)


def box(name, s, loc=(0, 0, 0), mat=None, bevel=0.01, rot=(0, 0, 0), seg=3):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=s, verts=bm.verts)
    return mesh(name, bm, mat, bevel=bevel, seg=seg, loc=loc, rot=rot)


def cyl(name, r, h, loc=(0, 0, 0), mat=None, bevel=0.005, rot=(0, 0, 0), seg=48, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h
    )
    return mesh(name, bm, mat, bevel=bevel, loc=loc, rot=rot)


def sph(name, r, loc=(0, 0, 0), mat=None, seg=32, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return mesh(name, bm, mat, loc=loc)


def lathe(
    name, prof, loc=(0, 0, 0), mat=None, seg=64, rot=(0, 0, 0), a0=0.0, a1=2 * math.pi, angle=35
):
    """prof: [(r,z)] ; closed on the axis where r=0. Material index per segment may be given as third value. Normals follow the profile: up = outward, inward = up, down = inward."""
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    n = seg if full else seg + 1
    bm = bmesh.new()
    rings = []
    for p in prof:
        r, z = p[0], p[1]
        rings.append(
            [bm.verts.new((0, 0, z))] * n
            if r < 1e-7
            else [
                bm.verts.new(
                    (
                        r * math.cos(a0 + (a1 - a0) * i / seg),
                        r * math.sin(a0 + (a1 - a0) * i / seg),
                        z,
                    )
                )
                for i in range(n)
            ]
        )
    for k in range(len(prof) - 1):
        for i in range(seg):
            j = (i + 1) % n
            vs = []
            for v in (rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]):
                if v not in vs:
                    vs.append(v)
            if len(vs) > 2:
                f = bm.faces.new(vs)
                f.material_index = int(prof[k][2]) if len(prof[k]) > 2 else 0
    mats = mat if isinstance(mat, (list, tuple)) else [mat]
    o = mesh(name, bm, mats[0], loc=loc, rot=rot, angle=angle)
    for m in mats[1:]:
        o.data.materials.append(m)
    return o


def torus(name, R, r, loc=(0, 0, 0), mat=None, rot=(0, 0, 0), seg=72, ms=14):
    pr = [(R + r * math.cos(t), r * math.sin(t)) for t in [2 * math.pi * i / ms for i in range(ms)]]
    pr.append(pr[0])
    o = lathe(name, pr, loc, mat, seg, rot)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def tube(
    name,
    pts,
    r,
    mat=None,
    cyc=False,
    res=8,
    bev=6,
    smooth=True,
    loc=(0, 0, 0),
    rot=(0, 0, 0),
    radii=None,
    fill=True,
):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = bev
    cu.resolution_u = res
    cu.use_fill_caps = fill
    sp = cu.splines.new("NURBS" if smooth else "POLY")
    sp.points.add(len(pts) - 1)
    for i, (p, q) in enumerate(zip(sp.points, pts)):
        p.co = (*q, 1)
        p.radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyc
    if smooth:
        sp.order_u = min(4, len(pts))
        sp.use_endpoint_u = not cyc
    o = bpy.data.objects.new(name + "_c", cu)
    coll(o)
    return _tomesh(o, name, mat, loc, rot)


def _tomesh(o, name, mat, loc, rot):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    me.materials.clear()
    return _fin(bpy.data.objects.new(name, me), mat, loc=loc, rot=rot)


def text(
    name,
    s,
    size,
    mat,
    ext=0.02,
    bev=0.004,
    loc=(0, 0, 0),
    rot=(0, 0, 0),
    font="archivo-black.ttf",
    space=1.0,
    shear=0.0,
    fillm=None,
):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = s
    cu.size = size
    cu.extrude = ext
    cu.bevel_depth = bev
    cu.bevel_resolution = 2
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.font = bpy.data.fonts.load(f"{OUT}/{font}", check_existing=True)
    cu.space_character = space
    cu.shear = shear
    cu.resolution_u = 6
    o = bpy.data.objects.new(name + "_c", cu)
    coll(o)
    return _tomesh(o, name, mat, loc, rot)


def poly(name, pts, depth, mat, bevel=0.01, loc=(0, 0, 0), rot=(0, 0, 0), holes=(), seg=3):
    """2D outline (x,y) extruded up z by depth; holes are outlines too."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = depth / 2 - bevel
    cu.bevel_depth = bevel
    cu.bevel_resolution = seg
    cu.offset = -bevel
    for ps in [pts, *holes]:
        sp = cu.splines.new("POLY")
        sp.points.add(len(ps) - 1)
        sp.use_cyclic_u = True
        for p, q in zip(sp.points, ps):
            p.co = (q[0], q[1], depth / 2, 1)
    o = bpy.data.objects.new(name + "_c", cu)
    coll(o)
    return _tomesh(o, name, mat, loc, rot)


def grid(name, nx, ny, f, mat, uv=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    """f(u,v)->(x,y,z) for u,v in 0..1, uv layer 'uv' = (u,v) (or uv(u,v))."""
    bm = bmesh.new()
    L = bm.loops.layers.uv.new("uv")
    V = [[bm.verts.new(f(i / nx, j / ny)) for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            fa = bm.faces.new([V[b][a] for a, b in q])
            for lp, (a, b) in zip(fa.loops, q):
                u, v = a / nx, b / ny
                lp[L].uv = uv(u, v) if uv else (u, v)
    return mesh(name, bm, mat, loc=loc, rot=rot)


def boxuv(o, scale=1.0, axis=None, off=(0, 0), swap=False):
    """World-ish box projection into layer 'uv' (metres × scale)."""
    me = o.data
    L = me.uv_layers.get("uv") or me.uv_layers.new(name="uv")
    for p in me.polygons:
        n = p.normal
        a = axis if axis is not None else max(range(3), key=lambda i: abs(n[i]))
        for li in p.loop_indices:
            c = me.vertices[me.loops[li].vertex_index].co
            u, v = {0: (c.y, c.z), 1: (c.x, c.z), 2: (c.x, c.y)}[a]
            if swap:
                u, v = v, u
            L.data[li].uv = (u * scale + off[0], v * scale + off[1])
    return o


BOXES = []


def area(loc, size, power, col="#ffffff", aim=(0, 0, 0), sy=None, spread=180):
    l = bpy.data.lights.new("a", "AREA")
    l.energy = power
    l.color = hx(col)[:3]
    l.size = size
    l.spread = D(spread)
    if sy:
        l.shape = "RECTANGLE"
        l.size_y = sy
    o = coll(bpy.data.objects.new("a", l))
    o.location = loc
    o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    BOXES.append((o, power, col, size, sy or size))
    return o


def point(loc, power, col="#ffffff", r=0.05):
    l = bpy.data.lights.new("p", "POINT")
    l.energy = power
    l.color = hx(col)[:3]
    l.shadow_soft_size = r
    o = coll(bpy.data.objects.new("p", l))
    o.location = loc
    return o


def sun(dirn, power, col="#ffffff", ang=1.0):
    l = bpy.data.lights.new("s", "SUN")
    l.energy = power
    l.color = hx(col)[:3]
    l.angle = D(ang)
    o = coll(bpy.data.objects.new("s", l))
    o.rotation_euler = Vector(dirn).to_track_quat("-Z", "Y").to_euler()
    return o


def world(col="#000000", power=1.0, sky=None):
    w = bpy.data.worlds.new("w")
    bpy.context.scene.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value = hx(col)
    b.inputs[1].default_value = power
    if sky:
        n = w.node_tree.nodes.new("ShaderNodeTexImage" if False else "ShaderNodeTexEnvironment")
        n.image = bpy.data.images.load(sky)
        w.node_tree.links.new(n.outputs[0], b.inputs[0])
    return w


def apply_all(obs):
    dg = bpy.context.evaluated_depsgraph_get()
    for o in obs:
        me = bpy.data.meshes.new_from_object(
            o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg
        )
        mats = [s.material for s in o.material_slots]
        o.modifiers.clear()
        o.data = me
        for i, m in enumerate(mats):
            if i < len(me.materials):
                me.materials[i] = m
        me.set_sharp_from_angle(angle=D(o.get("angle", 35)))
        if not me.uv_layers.get("uv"):
            L = me.uv_layers.new(name="uv")


def join(name, obs):
    apply_all(obs)
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    with bpy.context.temp_override(
        active_object=obs[0], selected_objects=obs, selected_editable_objects=obs
    ):
        bpy.ops.object.join()
    o = obs[0]
    o.name = name
    o.data.name = name
    return o


def denoise(px, w, h):
    """OIDN over a finished picture: an orthographic one-sample render of it as an emissive plane."""
    old = bpy.context.window.scene if bpy.context.window else bpy.context.scene
    sc = bpy.data.scenes.new("dn")
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 1
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.pixel_filter_type = "BOX"
    sc.cycles.filter_width = 0.01
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.view_settings.view_transform = "Raw" if False else "Standard"
    im = bpy.data.images.new("dnsrc", w, h, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(px.astype(np.float32).ravel())
    me = bpy.data.meshes.new("q")
    a = w / h
    me.from_pydata([(-a, -1, 0), (a, -1, 0), (a, 1, 0), (-a, 1, 0)], [], [(0, 1, 2, 3)])
    L = me.uv_layers.new(name="uv")
    for l, uv in zip(L.data, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        l.uv = uv
    m = bpy.data.materials.new("q")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    t = nt.nodes.new("ShaderNodeTexImage")
    t.image = im
    t.interpolation = "Closest"
    e = nt.nodes.new("ShaderNodeEmission")
    o = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(t.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], o.inputs[0])
    me.materials.append(m)
    ob = bpy.data.objects.new("q", me)
    sc.collection.objects.link(ob)
    c = bpy.data.cameras.new("q")
    c.type = "ORTHO"
    c.ortho_scale = 2 * max(a, 1)
    co = bpy.data.objects.new("qc", c)
    co.location = (0, 0, 2)
    sc.collection.objects.link(co)
    sc.camera = co
    p = f"{OUT}/_dn.exr"
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    sc.render.filepath = p
    bpy.ops.render.render(write_still=True, scene=sc.name)
    r = bpy.data.images.load(p, check_existing=False)
    r.colorspace_settings.name = "Non-Color"
    out = np.empty(w * h * 4, np.float32)
    r.pixels.foreach_get(out)
    bpy.data.images.remove(r)
    bpy.data.images.remove(im)
    bpy.data.scenes.remove(sc)
    return out.reshape(h, w, 4)


def save_png(path, rgb, srgb=True):
    from PIL import Image

    a = np.clip(rgb, 0, 1)
    if srgb:
        a = np.where(
            a <= 0.0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-9), 1 / 2.4) - 0.055
        )
    Image.fromarray((a[::-1] * 255 + 0.5).astype(np.uint8)).save(path)


def lightmap(name, obs, res=1024, spp=48, k=4.0, margin=6, extra_uv_scale=None):
    """Shared second-UV lightmap (irradiance only) over the static objects; writes <name>-lm.png (sRGB, ÷k).
    extra_uv_scale: {object: factor} for what is barely seen and need not take up the picture."""
    apply_all(obs)
    t = time.time()
    sc = bpy.context.scene
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
        me = o.data
        L = me.uv_layers.get("lm") or me.uv_layers.new(name="lm")
        me.uv_layers.active = L
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=D(60),
        island_margin=0.0,
        area_weight=0.0,
        correct_aspect=False,
        scale_to_bounds=False,
    )
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    if extra_uv_scale:
        bpy.ops.object.mode_set(mode="OBJECT")
        for o in obs:
            if o.name.split(".")[0] in extra_uv_scale:
                for q in o.data.uv_layers["lm"].data:
                    q.uv = q.uv * extra_uv_scale[o.name.split(".")[0]]
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=3 / res, rotate=True, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    im = bpy.data.images.new("lm", res, res, float_buffer=True)
    im.colorspace_settings.name = "Non-Color"
    mats = {m for o in obs for m in o.data.materials if m}
    ns = []
    for m in mats:
        n = m.node_tree.nodes.new("ShaderNodeTexImage")
        n.image = im
        ns.append((m, n, m.node_tree.nodes.active))
        m.node_tree.nodes.active = n
        for x in m.node_tree.nodes:
            x.select = False
        n.select = True
    metal = [
        (m, m.node_tree.nodes["Principled BSDF"].inputs["Metallic"].default_value) for m in mats
    ]
    sc.cycles.samples = spp
    sc.cycles.use_denoising = False
    bpy.ops.object.bake(
        type="DIFFUSE",
        pass_filter={"DIRECT", "INDIRECT"},
        margin=margin,
        margin_type="EXTEND",
        use_clear=True,
    )
    for m, n, a in ns:
        m.node_tree.nodes.remove(n)
    px = np.empty(res * res * 4, np.float32)
    im.pixels.foreach_get(px)
    px = px.reshape(res, res, 4)
    d = denoise(px, res, res)
    save_png(f"{OUT}/{name}-lm.png", np.maximum(d[..., :3], 0) / k)
    print(
        f"[lm] {name} {len(obs)} objs {res}px {spp}spp max {np.percentile(d[..., :3], 99.5):.2f} {time.time()-t:.0f}s",
        flush=True,
    )


def probe(name, loc, w=512, spp=48, hide=(), boxk=1.0):
    """Equirectangular reflection picture from `loc`, as .exr (three: EXRLoader → PMREM)."""
    t = time.time()
    sc = bpy.context.scene
    c = bpy.data.cameras.new("pr")
    c.type = "PANO"
    c.panorama_type = "EQUIRECTANGULAR"
    o = coll(bpy.data.objects.new("pr", c))
    o.location = loc
    o.rotation_euler = (D(90), 0, 0)
    sc.camera = o
    c.clip_start = 0.01
    for h in hide:
        h.hide_render = True
    sb = []
    for (
        a,
        P,
        cl,
        sx,
        sy,
    ) in BOXES:  # the softboxes themselves, so metal and lacquer have something to reflect
        L = min(P / (math.pi * sx * sy) * boxk, 14)
        q = grid(
            "sb", 1, 1, lambda u, v: ((0.5 - u) * sx, (v - 0.5) * sy, 0), M("sbm", emit=cl, power=L)
        )
        q.location = a.location
        q.rotation_euler = a.rotation_euler
        a.hide_render = True
        sb.append((q, a))
    sc.render.resolution_x = w
    sc.render.resolution_y = w // 2
    sc.cycles.samples = spp
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    s = sc.render.image_settings
    s.file_format = "OPEN_EXR"
    s.color_depth = "16"
    s.exr_codec = "ZIP"
    sc.render.filepath = f"{OUT}/{name}-env.exr"
    bpy.ops.render.render(write_still=True)
    for h in hide:
        h.hide_render = False
    for q, a in sb:
        bpy.data.objects.remove(q)
        a.hide_render = False
    bpy.data.objects.remove(o)
    print(f"[env] {name} {time.time()-t:.0f}s", flush=True)


def shot(path, eye, at, fov=40, w=390, h=792, spp=24):
    sc = bpy.context.scene
    c = bpy.data.cameras.new("sh")
    c.sensor_fit = "VERTICAL"
    c.angle_y = D(fov)
    o = coll(bpy.data.objects.new("sh", c))
    o.location = eye
    o.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
    sc.camera = o
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.cycles.samples = spp
    sc.cycles.use_denoising = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o)


def export(name, obs, ao=False):
    """ao: carry the baked occlusion with it as vertex colours."""
    apply_all([o for o in obs if o.modifiers or not o.data.uv_layers.get("uv")])
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs:
        o.select_set(True)
        me = o.data
        order = ["uv", "lm"] if me.uv_layers.get("lm") else ["uv"]
        if (
            me.uv_layers[0].name != "uv"
        ):  # glTF writes layers in order: uv = TEXCOORD_0, lm = TEXCOORD_1
            data = {n: np.empty(len(me.loops) * 2, np.float32) for n in order}
            for n in order:
                me.uv_layers[n].data.foreach_get("uv", data[n])
            while me.uv_layers:
                me.uv_layers.remove(me.uv_layers[0])
            for n in order:
                L = me.uv_layers.new(name=n)
                L.data.foreach_set("uv", data[n])
        me.uv_layers[0].active_render = True
    bpy.ops.export_scene.gltf(
        filepath=f"{OUT}/{name}.glb",
        export_format="GLB",
        use_selection=True,
        export_image_format="AUTO",
        export_yup=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=False,
        export_unused_images=False,
        export_unused_textures=False,
        export_vertex_color="ACTIVE" if ao else "MATERIAL",
        export_all_vertex_colors=False,
    )
    print(f'[glb] {name} {os.path.getsize(f"{OUT}/{name}.glb")//1024} KB', flush=True)


def glyph_text(
    name,
    s,
    size,
    depth,
    mat,
    bevel=0.004,
    loc=(0, 0, 0),
    rot=(0, 0, 0),
    font="archivo-black.ttf",
    space=1.0,
    shear=0.0,
    grow=0.0,
    width=None,
):
    """Solid lettering straight from the font's outlines (quadratics flattened), centred on its cap height.
    width: set the word to exactly this width, corner to corner, with the same clear gap between every two letters
    (the font's own side space, and `space`, are ignored)."""
    from fontTools.ttLib import TTFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen

    f = TTFont(f"{OUT}/{font}")
    gs = f.getGlyphSet()
    cm = f.getBestCmap()
    up = f["head"].unitsPerEm
    cap = f["OS/2"].sCapHeight or 700
    x = 0
    loops = []
    letters = []
    for ch in s:
        gn = cm.get(ord(ch))
        if gn is None:
            x += up * 0.3
            continue
        p = DecomposingRecordingPen(gs)
        gs[gn].draw(p)
        cur = None
        lp = []
        for op, a in p.value:
            if op == "moveTo":
                lp = [a[0]]
                cur = a[0]
            elif op == "lineTo":
                lp.append(a[0])
                cur = a[0]
            elif op == "qCurveTo":
                pts = list(a)
                on = pts[-1]
                off = pts[:-1]
                q = cur
                for i, c in enumerate(off):
                    e = (
                        on
                        if i == len(off) - 1
                        else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                    )
                    for t in (0.2, 0.4, 0.6, 0.8, 1.0):
                        lp.append(
                            (
                                (1 - t) ** 2 * q[0] + 2 * t * (1 - t) * c[0] + t * t * e[0],
                                (1 - t) ** 2 * q[1] + 2 * t * (1 - t) * c[1] + t * t * e[1],
                            )
                        )
                    q = e
                cur = on
            elif op == "curveTo":
                q = cur
                c1, c2, e = a
                for t in [i / 8 for i in range(1, 9)]:
                    lp.append(
                        tuple(
                            (1 - t) ** 3 * q[k]
                            + 3 * t * (1 - t) ** 2 * c1[k]
                            + 3 * t * t * (1 - t) * c2[k]
                            + t**3 * e[k]
                            for k in (0, 1)
                        )
                    )
                cur = e
            elif op in ("closePath", "endPath"):
                if len(lp) > 1 and lp[0] == lp[-1]:
                    lp.pop()
                loops.append([(px + x, py) for px, py in lp])
        letters.append(loops)
        loops = []
        x += gs[gn].width * space
    k = size / cap
    if width:
        ink = [
            (min(px for l in q for px, _ in l), max(px for l in q for px, _ in l)) for q in letters
        ]
        # the slant adds its lean over the cap height, and the outline its growth on both sides
        full = width / k - abs(shear) * cap - 2 * grow / k
        gap = (full - sum(b - a for a, b in ink)) / (len(ink) - 1)
        at = 0
        for i, (a, b) in enumerate(ink):
            letters[i] = [[(px - a + at, py) for px, py in l] for l in letters[i]]
            at += b - a + gap
        x = full
        print(f"[text] {s}: {gap * k:.4f} between letters", flush=True)
    loops = [l for q in letters for l in q]
    loops = [
        [((px - x / 2) * k + shear * (py - cap / 2) * k, (py - cap / 2) * k) for px, py in l]
        for l in loops
    ]
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "2D"
    cu.fill_mode = "BOTH"
    cu.extrude = max(depth / 2 - bevel, 1e-4)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 2
    cu.offset = -bevel + grow
    for ps in loops:
        sp = cu.splines.new("POLY")
        sp.points.add(len(ps) - 1)
        sp.use_cyclic_u = True
        for p, q in zip(sp.points, ps):
            p.co = (q[0], q[1], depth / 2, 1)
    o = bpy.data.objects.new(name + "_c", cu)
    coll(o)
    return _tomesh(o, name, mat, loc, rot)
