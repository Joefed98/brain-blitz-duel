"""Things more than one arena uses: crowds, water, clouds, bunting, splashes, smoke."""
from mascot import *
RND = random.Random(7)
def join(objs, name="j"):
    """Bake several objects into one mesh, keeping their materials."""
    import bmesh
    C.view_layer.update(); V0, F0, MI, SM, ms = [], [], [], [], []
    for o in objs:
        me = o.data; m = o.material_slots[0].material if o.material_slots else None
        if m not in ms: ms.append(m)
        b = len(V0); V0 += [tuple(o.matrix_world @ v.co) for v in me.vertices]
        for p in me.polygons: F0.append(tuple(b + i for i in p.vertices)); MI.append(ms.index(m)); SM.append(p.use_smooth)
    me = D.meshes.new(name); me.from_pydata(V0, [], F0); [me.materials.append(m) for m in ms]; me.polygons.foreach_set("material_index", MI); me.polygons.foreach_set("use_smooth", SM); me.update()
    for o in objs: D.objects.remove(o)
    return me
def inst(me, at, rot=(0, 0, 0), s=1, parent=None):
    o = D.objects.new("i", me); C.scene.collection.objects.link(o); o.location = at; o.rotation_euler = rot; o.scale = (s, s, s) if isinstance(s, (int, float)) else s; o.parent = parent; return o
def randmat(cols, rough=.6, key=None, k=1, em=0):
    """One material, a different colour for every object that wears it."""
    kk = key or ("rand", tuple(cols), rough, k, em)
    if kk in MATS: return MATS[kk]
    m = D.materials.new("r"); t, N, L = nodes(m); b = N["Principled BSDF"]; b.inputs["Roughness"].default_value = rough; i = N.new("ShaderNodeObjectInfo"); r = N.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; E = r.color_ramp.elements
    for j, c in enumerate(cols): e = E[j] if j < 2 else E.new(1); e.position = j / len(cols); e.color = lin(c, k)
    L.new(i.outputs["Random"], r.inputs[0]); L.new(r.outputs[0], b.inputs["Base Color"]); 
    if em: L.new(r.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = em
    MATS[kk] = m; return m
FANS = ["#e9524a", "#f4c542", "#f5f2ea", "#3d7fd6", "#35b58a", "#f08a3c", "#9d6bd8", "#f2f2f2", "#2c4f94", "#f06d94"]
def fans(cols=FANS):
    """Four toy spectators: little capsules with eyes, some with their arms up."""
    k = ("fans", tuple(cols))
    if k in MESH: return MESH[k]
    body = randmat(cols, .6); out = []
    for v in range(4):
        o = [obj(blob(1, .8, 16, 10), body, (0, 0, .42), s=(.24, .20, .44)), obj(blob(u=16, v=10), randmat([mix(c, "#ffffff", .55) for c in cols], .6), (0, -.01, .98), s=(.21, .2, .21))]
        for s in (-1, 1):
            o += [obj(blob(u=10, v=6), mat("#ffffff", .3), (s * .08, -.18, 1.02), s=(.055, .035, .065)), obj(blob(u=8, v=6), dark(), (s * .08, -.213, 1.02), s=(.028, .02, .036))]
            h = [(s * .34, -.06, 1.22), (s * .40, -.1, .95), (s * .3, -.24, .55), (s * .22, 0, 1.36)][(v + (s > 0)) % 4]; o.append(obj(tube([(s * .2, 0, .66), (s * .33, -.02, (.66 + h[2]) / 2), h], [.07, .065, .07], 8, 4), body))
        o.append(obj(blob(u=10, v=6), mat("#5a1220", .5), (0, -.195, .90), s=(.05, .02, .035))); out.append(join(o, "fan"))
    MESH[k] = out; return out
def crowd(rows, spot, seed=3, gap=.62, fill=.94, cols=FANS, s=1):
    """rows: [(row, length)]. spot(row, along) -> (x, y, z, yaw)."""
    r = random.Random(seed); F = fans(cols)
    for i, n in rows:
        for j in range(n):
            if r.random() > fill: continue
            x, y, z, yaw = spot(i, (j + .5 * (i % 2)) / n + r.uniform(-.15, .15) / n); inst(r.choice(F), (x, y, z + r.choice((0, 0, .05, .16))), (0, 0, yaw + r.uniform(-.3, .3)), s * r.uniform(.9, 1.08))
def pool(size=80, z=0, a="#19b7d8", b="#7ff0ef", tile="#17a3c8", wave=.5, scale=.55):
    """Sunlit pool water seen from above: tiles under it, bright moving lines over them, a hard shine on top."""
    m = D.materials.new("pool"); t, N, L = nodes(m); p = N["Principled BSDF"]; co = N.new("ShaderNodeTexCoord"); O = co.outputs["Object"]
    nz = N.new("ShaderNodeTexNoise"); nz.inputs["Scale"].default_value = 1.1; L.new(O, nz.inputs["Vector"]); ad = N.new("ShaderNodeVectorMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = (.7, .7, 0); L.new(nz.outputs["Color"], ad.inputs[0]); L.new(O, ad.inputs[2])
    br = N.new("ShaderNodeTexBrick"); br.offset = 0; br.inputs["Color1"].default_value = lin(a); br.inputs["Color2"].default_value = lin(mix(a, "#ffffff", .08)); br.inputs["Mortar"].default_value = lin(tile); br.inputs["Scale"].default_value = 1; br.inputs["Mortar Size"].default_value = .05; br.inputs["Mortar Smooth"].default_value = 1; br.inputs["Brick Width"].default_value = 1.5; br.inputs["Row Height"].default_value = 1.5; L.new(ad.outputs[0], br.inputs["Vector"])
    def caust(sc): v = N.new("ShaderNodeTexVoronoi"); v.feature = "SMOOTH_F1"; v.inputs["Smoothness"].default_value = .35; v.inputs["Scale"].default_value = sc; L.new(ad.outputs[0], v.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .42; r.inputs[2].default_value = .78; r.interpolation_type = "SMOOTHSTEP"; L.new(v.outputs["Distance"], r.inputs[0]); return r.outputs[0]
    mx = N.new("ShaderNodeMath"); mx.operation = "MAXIMUM"; L.new(caust(scale), mx.inputs[0]); L.new(caust(scale * 1.9), mx.inputs[1]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[7].default_value = lin(b); L.new(mx.outputs[0], x.inputs[0]); L.new(br.outputs[0], x.inputs[6]); L.new(x.outputs[2], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = .03; p.inputs["Coat Weight"].default_value = .6; w = N.new("ShaderNodeTexNoise"); w.inputs["Scale"].default_value = 1.6; w.inputs["Detail"].default_value = 3; L.new(O, w.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = wave; bp.inputs["Distance"].default_value = .12; L.new(w.outputs[0], bp.inputs["Height"]); L.new(bp.outputs[0], p.inputs["Normal"]); L.new(bp.outputs[0], p.inputs["Coat Normal"])
    return obj(grid(1, 1, lambda u, v: ((u - .5) * size, (v - .5) * size, z)), m)
def splash(at, r=1, seed=2, c="#eafcff", n=90, h=1.6):
    m = mat(c, .08, coat=1, emit=c, ek=.18); q = random.Random(seed); R = empty(at)
    for k, (rr, hh, nn) in enumerate(((r, h, 15), (r * .62, h * 1.35, 10))):
        for i in range(nn):
            t = i * tau / nn + q.uniform(-.15, .15); l = hh * q.uniform(.55, 1.1); o = q.uniform(1.12, 1.5); a = V((math.cos(t), math.sin(t), 0)); obj(tube([a * rr * .8 + V((0, 0, -.1)), a * rr * 1.0 + V((0, 0, l * .5)), a * rr * o + V((0, 0, l))], [.17 * r, .10 * r, .015], 10, 5), m, parent=R)
            obj(blob(u=12, v=8), m, a * rr * (o + .1) + V((0, 0, l + .12)), s=.07 * r * q.uniform(.7, 1.3), parent=R)
    for i in range(n): t = q.random() * tau; d = r * q.uniform(.3, 2.3); z = max(.05, h * 1.7 * (1 - (d / r / 2.4)) * q.uniform(.4, 1.2)); obj(blob(u=10, v=6), m, (d * math.cos(t), d * math.sin(t), z), s=.05 * r * q.uniform(.4, 1.4), parent=R)
    for k in (1.35, 1.9, 2.6): obj(torus(r * k, .05 * r / k, 60, 8), m, (0, 0, .02), s=(1, 1, .35), parent=R)
    return R
def cloudmesh(seed=1, n=16, w=3, h=1.0):
    q = random.Random(seed); k = ("cl", seed, n, w, h)
    if k in MESH: return MESH[k]
    m = D.metaballs.new("m"); m.resolution = .16; m.render_resolution = .13; m.threshold = .5; o = D.objects.new("mb%d" % seed, m); C.scene.collection.objects.link(o)
    for i in range(n): x = q.uniform(-1, 1); e = m.elements.new(); e.co = (x * w, q.uniform(-.35, .35) * w * .5, abs(q.gauss(0, .55)) * h * (1.1 - abs(x))); e.radius = q.uniform(.7, 1.35) * (1.15 - .45 * abs(x)) * h
    C.view_layer.update(); me = D.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); D.objects.remove(o); me.polygons.foreach_set("use_smooth", [True] * len(me.polygons)); MESH[k] = me; return me
def cloud(at, s=1, seed=1, c="#ffffff", em=.25, m=None, rot=0, n=16, w=3, h=1.0): return obj(cloudmesh(seed, n, w, h), m or mat(c, 1, emit=c, ek=em, sss=.3), at, (0, 0, rot), s)
def bunting(a, b, sag=1, n=18, cols=("#e9524a", "#ffffff", "#2f86d8", "#f4c542"), size=.32):
    a, b = V(a), V(b); P = [a.lerp(b, i / n) - V((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; obj(tube(P, .018, 6, 1), mat("#f7f4ea", .6)); f = make(("flag",), [(-.5, 0, 0), (.5, 0, 0), (0, .12, -1.15)], [(0, 1, 2)], False)
    for i in range(n): d = P[i + 1] - P[i]; obj(f, mat(cols[i % len(cols)], .7, sheen=.3), (P[i] + P[i + 1]) / 2, (RND.uniform(-.35, .35), 0, math.atan2(d.y, d.x)), size)
def smoke(at, r=1, c="#cfd3df", n=9, seed=1, em=.1, squashz=.8, a=None):
    q = random.Random(seed); m = mat(c, 1, emit=c, ek=em, sss=.2)
    for i in range(n): t = q.random() * tau; d = r * q.uniform(.1, .9); obj(blob(u=20, v=12), m, V(at) + V((math.cos(t) * d, math.sin(t) * d, q.uniform(0, .7) * r * squashz)), s=r * q.uniform(.22, .5))
def speed(at, d, n=7, l=1.6, w=.6, c="#ffffff", k=1.6, seed=1, a=.55, rad=.02):
    """Streaks left behind something moving along d."""
    q = random.Random(seed); d = V(d).normalized(); s = d.cross(V((0, 0, 1))).normalized(); m = ghost(c, k, a)
    for i in range(n): o = V(at) + s * q.uniform(-w, w) + V((0, 0, q.uniform(.1, 1.5) * w)) - d * q.uniform(.3, .8); obj(tube([o, o - d * l * q.uniform(.5, 1.1)], [rad, .002], 6, 1), m)
def tags(ms, dz=.0): return {m["id"]: under(m) for m in ms}
