"""Iron Wall's battlefield: the River Valley, seen from the wall. Camera, land, river, bridge, trees, fort, wall and gun."""
import numpy as np
from tanks import *
RND = random.Random(7)
W, H = 390, 792
def cam(k=1): return camera((0, 0, 6.2), (0, math.cos(math.radians(16.7)) * 30, 6.2 - math.sin(math.radians(16.7)) * 30), fov=60, up="Y")
def cat(P, n=16):
    o = []
    for i in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(n): t = k / n; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return np.array(o + [P[-1]], np.float32)
# x, y, height
MAIN = cat([(0.2, -4, 0), (0.2, 5, 0), (0.5, 11, 0), (0.6, 16, 0.12), (0.2, 21, 0.3), (-0.2, 27, 0.25), (1.0, 33, 0.5), (5.0, 41, 1.1), (9.5, 50, 2.1), (8.0, 60, 2.8), (0, 68, 3.3), (-9, 78, 4.2), (-12, 92, 5.4), (-6, 108, 6.2), (4, 130, 7.5)])
LEFT = cat([(0.4, 9.5, 0), (-1.6, 12.6, 0), (-4.4, 15.2, 0), (-9, 16.4, 0.05), (-16, 15.5, 0.2), (-30, 14, 0.5)])
RIVER = cat([(-60, 30, 0), (-36, 25, 0), (-18, 23.2, 0), (-8, 22.6, 0), (0, 21.4, 0), (8, 20.6, 0), (18, 22, 0), (34, 28, 0), (60, 27, 0)])
def dist(P, X, Y):
    """Distance to a polyline, the height there and the length along it."""
    d = np.full(X.shape, 1e9, np.float32); z = np.zeros_like(d); s = np.zeros_like(d); L = 0
    for a, b in zip(P[:-1], P[1:]):
        v = b[:2] - a[:2]; l = float(np.hypot(*v)) + 1e-6; t = np.clip(((X - a[0]) * v[0] + (Y - a[1]) * v[1]) / l / l, 0, 1); q = np.hypot(X - a[0] - t * v[0], Y - a[1] - t * v[1]); m = q < d; d = np.where(m, q, d); z = np.where(m, a[2] + (b[2] - a[2]) * t, z); s = np.where(m, L + t * l, s); L += l
    return d, z, s
class PN:
    def __init__(s, seed): r = np.random.default_rng(seed); p = r.permutation(256); s.p = np.concatenate([p, p]); a = r.random(256) * 6.283; s.g = np.stack([np.cos(a), np.sin(a)], -1)
    def __call__(s, x, y):
        i = np.floor(x).astype(int); j = np.floor(y).astype(int); u = x - i; v = y - j; f = lambda t: t * t * t * (t * (t * 6 - 15) + 10); fu, fv = f(u), f(v); i &= 255; j &= 255
        def d(a, b): g = s.g[s.p[(s.p[(i + a) & 255] + ((j + b) & 255)) & 511]]; return g[..., 0] * (u - a) + g[..., 1] * (v - b)
        return (d(0, 0) * (1 - fu) + d(1, 0) * fu) * (1 - fv) + (d(0, 1) * (1 - fu) + d(1, 1) * fu) * fv
def fb(x, y, seed, o=5, g=.5, rid=False):
    s = 0; a = 1; t = 0
    for i in range(o): n = PN(seed * 17 + i)(x, y); n = (1 - np.abs(n) * 2.2) ** 2 if rid else n; s = s + n * a; t += a; a *= g; x = x * 2.03 + 5; y = y * 2.03 + 9
    return s / t
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def land(X, Y, bridge=True):
    hill = sm(7, 30, np.abs(X - 2)) * 4.0 * sm(26, 60, Y) + sm(40, 130, Y) * 5.5 + sm(9, 40, np.abs(X)) * 1.8 * sm(4, 18, Y); h = hill + fb(X * .06, Y * .06, 3) * 2.2 * sm(14, 60, Y + np.abs(X)) + fb(X * .35, Y * .35, 4, 5) * .55 * sm(3, 9, np.abs(X) + sm(20, 40, Y) * 9)
    dm, zm, _ = dist(MAIN, X, Y); dl, zl, _ = dist(LEFT, X, Y); w = sm(5.5, 2.0, dl); h = h * (1 - w) + zl * w; w = sm(6.5, 2.1, dm); h = h * (1 - w) + zm * w
    dr, _, _ = dist(RIVER, X, Y); bank = sm(4.9, 2.7, dr + fb(X * .5, Y * .5, 6, 3) * 1.0); h = h * (1 - bank) + (-2.1) * bank; return h
FOG = []
def fog(col="#b9a48e", D=150.0, start=16.0):
    """Air: every material fades towards the haze with distance."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith("nofog"): continue
        n, l = m.node_tree.nodes, m.node_tree.links; out = next((x for x in n if x.type == "OUTPUT_MATERIAL"), None)
        if not out or not out.inputs[0].links: continue
        src = out.inputs[0].links[0].from_socket; cd = n.new("ShaderNodeCameraData"); f = n.new("ShaderNodeMath"); f.operation = "SUBTRACT"; f.inputs[1].default_value = start; l.new(cd.outputs["View Distance"], f.inputs[0]); q = n.new("ShaderNodeMath"); q.operation = "DIVIDE"; q.inputs[1].default_value = -D; l.new(f.outputs[0], q.inputs[0]); e = n.new("ShaderNodeMath"); e.operation = "EXPONENT"; l.new(q.outputs[0], e.inputs[0]); k = n.new("ShaderNodeMath"); k.operation = "SUBTRACT"; k.use_clamp = True; k.inputs[0].default_value = 1.0; l.new(e.outputs[0], k.inputs[1])
        em = n.new("ShaderNodeEmission"); em.inputs[0].default_value = hx(col); em.inputs[1].default_value = 1.0; mx = n.new("ShaderNodeMixShader"); l.new(k.outputs[0], mx.inputs[0]); l.new(src, mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], out.inputs[0])
def grid_mesh(xs, ys, name):
    X, Y = np.meshgrid(xs, ys); Z = land(X, Y); v = np.stack([X, Y, Z], -1).reshape(-1, 3); nx, ny = len(xs), len(ys); i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel(); f = np.stack([i, i + 1, i + nx + 1, i + nx], -1); me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4)); me.update(calc_edges=True); me.shade_smooth()
    dm, _, sm_ = dist(MAIN, X, Y); dl, _, sl = dist(LEFT, X, Y); dr, _, _ = dist(RIVER, X, Y)
    for k, a in (("dm", dm), ("dl", dl), ("dr", dr), ("sm", sm_)): at = me.attributes.new(k, "FLOAT", "POINT"); at.data.foreach_set("value", a.astype(np.float32).ravel())
    return me
def ground():
    xs = np.concatenate([-np.geomspace(90, 7, 90), np.linspace(-6.9, 6.9, 190), np.geomspace(7, 90, 90)]); ys = np.concatenate([np.linspace(1.5, 34, 430), np.geomspace(34.1, 230, 190)]); me = grid_mesh(xs, ys, "ground"); m = M2("ground", "#5b5a34", 0, 0.95); pos = m.node("NewGeometry").outputs["Position"]; at = lambda k: m.node("Attribute", attribute_name=k).outputs["Fac"]
    n1 = m.noise(0.35, 8, 0.6, vec=pos); n2 = m.noise(2.6, 8, 0.65, vec=pos); n3 = m.noise(11, 6, 0.65, vec=pos); grass = m.ramp(n1, [(0.30, "#44501f"), (0.48, "#6d7430"), (0.62, "#8d8440"), (0.75, "#a3914f")]); grass = m.mx(grass, "#2c3316", m.math("MULTIPLY", m.ramp(n3, [(0.45, 0.0), (0.7, 1.0)]), 0.6)); soil = m.ramp(n2, [(0.3, "#4a3823"), (0.5, "#6f573a"), (0.7, "#94784f")]); c = m.mx(grass, soil, m.ramp(n2, [(0.52, 0.0), (0.60, 1.0)]))
    sl = m.node("NewGeometry").outputs["Normal"]; sx = m.node("SeparateXYZ"); m.l.new(sl, sx.inputs[0]); rock = m.ramp(n2, [(0.3, "#4d4740"), (0.7, "#a09684")]); c = m.mx(c, rock, m.ramp(sx.outputs["Z"], [(0.72, 1.0), (0.86, 0.0)]))
    # River bank: wet shingle.
    dr = m.math("ADD", at("dr"), m.math("MULTIPLY", m.math("SUBTRACT", n2, 0.5), 2.2)); c = m.mx(c, m.ramp(n3, [(0.35, "#5c5140"), (0.65, "#a8997a")]), m.ramp(m.math("DIVIDE", dr, 10), [(0.36, 1.0), (0.50, 0.0)]))
    def road(c, d, hw):
        e = m.math("ADD", d, m.math("MULTIPLY", m.math("SUBTRACT", n2, 0.5), 0.9)); c = m.mx(c, soil, m.ramp(m.math("DIVIDE", e, 10), [(hw / 10 + .02, 1.0), (hw / 10 + .10, 0.0)])); stone = m.ramp(n3, [(0.30, "#4c4a4c"), (0.5, "#6f6c6c"), (0.72, "#918c86")]); stone = m.mx(stone, "#3a3536", m.math("MULTIPLY", m.ramp(m.math("ABSOLUTE", m.math("SUBTRACT", m.math("ABSOLUTE", d), 1.0)), [(0.18, 1.0), (0.42, 0.0)]), 0.42)); ck = m.voronoi(1.7, "DISTANCE_TO_EDGE", vec=m.mixv(pos, n2)); stone = m.mx(stone, "#232021", m.math("MULTIPLY", m.ramp(ck, [(0.008, 1.0), (0.035, 0.0)]), m.math("MULTIPLY", m.ramp(m.noise(0.5, 4, 0.5, vec=pos), [(0.46, 0.0), (0.60, 1.0)]), 0.6)))
        return m.mx(c, stone, m.ramp(m.math("DIVIDE", e, 10), [(hw / 10 - .012, 1.0), (hw / 10 + .006, 0.0)]))
    c = road(c, at("dl"), 1.7); c = road(c, at("dm"), 2.15)
    dash = m.math("MULTIPLY", m.ramp(at("dm"), [(0.055, 1.0), (0.075, 0.0)]), m.ramp(m.math("FRACT", m.math("DIVIDE", at("sm"), 3.2)), [(0.44, 1.0), (0.46, 0.0)])); c = m.mx(c, "#d9d2bd", m.math("MULTIPLY", dash, m.ramp(n3, [(0.38, 0.0), (0.52, 0.9)])))
    m.set("Base Color", c); m.bump(m.math("ADD", n2, m.math("MULTIPLY", n3, 0.5)), 0.55, 0.10); o = obj("ground", me, m); return o
def _mixv(m, pos, n): a = m.node("VectorMath", operation="ADD"); m.l.new(pos, a.inputs[0]); s = m.node("VectorMath", operation="SCALE"); s.inputs["Scale"].default_value = 0.5; q = m.node("CombineXYZ"); m.l.new(n, q.inputs[0]); m.l.new(n, q.inputs[1]); m.l.new(q.outputs[0], s.inputs[0]); m.l.new(s.outputs[0], a.inputs[1]); return a.outputs[0]
Mat.mixv = _mixv
def soup(tri, name, mat, shade=None):
    """A mesh from an (n, 3, 3) array of triangles, with a random tint per triangle group."""
    n = len(tri); me = bpy.data.meshes.new(name); me.vertices.add(n * 3); me.vertices.foreach_set("co", tri.astype(np.float32).ravel()); me.loops.add(n * 3); me.loops.foreach_set("vertex_index", np.arange(n * 3)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(0, n * 3, 3)); me.update(calc_edges=True)
    if shade is not None: at = me.attributes.new("tint", "FLOAT", "FACE"); at.data.foreach_set("value", shade.astype(np.float32))
    return obj(name, me, mat) if mat else me
def leafmat(name, stops, tr=0.25): m = M2(name, "#556030", 0, 0.75); m.set("Base Color", m.ramp(m.node("Attribute", attribute_name="tint").outputs["Fac"], stops)); m.set("Transmission Weight", 0.0); m.set("Subsurface Weight", 0.0); return m
def grass(n=230000):
    r = np.random.default_rng(3); y = 5.0 + (r.random(n) ** 1.9) * 60; x = (r.random(n) * 2 - 1) * (y * .42 + 3); dm = dist(MAIN, x, y)[0]; dl = dist(LEFT, x, y)[0]; dr = dist(RIVER, x, y)[0]; dens = fb(x * .35, y * .35, 21, 4); ok = (dm > 2.35 + r.random(n) * .5) & (dl > 1.85 + r.random(n) * .5) & (dr > 3.6) & (dens + r.random(n) * .5 > .08); x, y = x[ok], y[ok]; n = len(x); z = land(x, y); s = (.10 + .22 * r.random(n) ** 2) * (1 + y * .022) * (1 + np.clip(dens[ok], 0, .5)); a = r.random(n) * 6.283; w = .010 * (1 + y * .10) ; le = r.normal(size=(n, 2)) * .35 * s[:, None]; p = np.stack([x, y, z - .02], -1); dx = np.stack([np.cos(a) * w, np.sin(a) * w, a * 0], -1); tip = p + np.stack([le[:, 0], le[:, 1], s], -1)
    return soup(np.stack([p - dx, p + dx, tip], 1), "grass", leafmat("grass", [(0, "#3f4d1c"), (.45, "#75803a"), (.8, "#a89c56"), (1, "#c9b873")]), np.clip(r.random(n) * .7 + dens[ok] * .8, 0, 1))
def conifer(seed):
    r = np.random.default_rng(seed); T = []; Sh = []
    for lv in range(26):
        t = lv / 25; z = .10 + .88 * t; R = (.30 * (1 - t) ** .85 + .012) * r.uniform(.85, 1.12); nb = int(13 - 7 * t)
        for b in range(nb):
            a = 6.283 * (b + r.random() * .8) / nb; d = np.array([math.cos(a), math.sin(a), 0]); sd = np.array([-d[1], d[0], 0]); L = R * r.uniform(.75, 1.15); k = 15
            for i in range(k):
                u = (i + .5) / k; c = d * L * u + np.array([0, 0, z - .10 * L / .3 * u * u - .02 * u]); w = .062 * (1 - u) * (L / .3) ** .5 + .012
                for s in (-1, 1):
                    e = c + sd * s * w + d * .022 + np.array([0, 0, -.018 - r.random() * .012]); T.append([c - d * .012, c + d * .016, e]); Sh.append(.15 + .55 * u + r.random() * .3)
                    if i % 2 == 0: T.append([c - d * .01, c + d * .014, c + np.array([0, 0, -.045 * (1 - u) - .012]) + sd * s * .008]); Sh.append(.1 + r.random() * .2)
    return soup(np.array(T), f"fir{seed}", None, np.array(Sh))
def broad(seed):
    r = np.random.default_rng(seed); c = r.normal(size=(15, 3)) * [.20, .20, .15] + [0, 0, .62]; R = r.uniform(.13, .22, 15); n = 5200; k = r.integers(0, 15, n); d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); p = c[k] + d * R[k, None] * r.uniform(.82, 1.05, n)[:, None]; a = r.normal(size=(n, 3)); a /= np.linalg.norm(a, axis=1, keepdims=True); b = np.cross(a, d); s = .026
    return soup(np.stack([p - a * s, p + a * s, p + b * s * 1.5], 1), f"oak{seed}", None, np.clip(.35 + d[:, 2] * .3 + r.random(n) * .3, 0, 1))
def trees():
    fm = leafmat("fir", [(0, "#1d2d1a"), (.5, "#35502a"), (1, "#6c8142")]); om = leafmat("oak", [(0, "#3a3f16"), (.5, "#77702a"), (1, "#c69a3f")]); bark = Mat("bark", "#4a3524", 0, 0.9); F = [conifer(i) for i in range(3)]; O = [broad(i + 9) for i in range(3)]
    for m in F: m.materials.append(fm.m)
    for m in O: m.materials.append(om.m)
    tr = bpy.data.meshes.new("trunk"); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=8, radius1=.022, radius2=.008, depth=.8); bmesh.ops.translate(bm, vec=(0, 0, .40), verts=bm.verts); bm.to_mesh(tr); bm.free(); tr.materials.append(bark.m)
    P = [(-6.4, 28.5, 8.5, 0), (-8.8, 31, 10, 0), (-11, 29.5, 9, 1), (-7.6, 35, 9, 0), (9.6, 27.6, 7.5, 0), (11.6, 29, 10.5, 0), (13.5, 27, 7.5, 1), (-7.6, 41, 7, 1), (-10.5, 40, 11, 0), (-13, 37, 10, 0), (13.8, 36, 11, 0), (15.8, 41, 12, 0), (-7.4, 18.6, 3.2, 1), (6.6, 15.6, 3.0, 1), (7.8, 17.2, 4.4, 0)]
    for i in range(330):
        y = 42 + 90 * RND.random() ** 1.2; x = RND.uniform(-1, 1) * (y * .5 + 6)
        if fb(np.array([x * .05]), np.array([y * .05]), 40, 3)[0] < -.06 + .1 * RND.random(): continue
        if min(dist(MAIN, np.array([x]), np.array([y]))[0][0], 99) < 4.5 + y * .02 or abs(x - 1) < 5 + (y - 42) * .10: continue
        P.append((x, y, RND.uniform(5, 9), 0 if RND.random() < .72 else 1))
    for x, y, s, k in P:
        z = float(land(np.array([x]), np.array([y]))[0]) - .1; rz = RND.random() * 6.28; w = RND.uniform(.85, 1.15) * (1.0 if k == 0 else 1.15)
        for me in ((F if k == 0 else O)[RND.randrange(3)], tr): o = bpy.data.objects.new("t", me); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.scale = (s * w, s * w, s); o.rotation_euler = (0, 0, rz)
def stonemat(name="stone", a="#8f8370", b="#c2b294", scale=2.2, moss=0.25):
    m = M2(name, a, 0, 0.9); pos = m.node("NewGeometry").outputs["Position"]; n = m.noise(scale, 8, 0.65, vec=pos); rnd = m.node("ObjectInfo").outputs["Random"]; c = m.ramp(n, [(0.3, a), (0.7, b)]); c = m.mx(c, m.ramp(rnd, [(0, "#6f6556"), (0.5, "#a39478"), (1, "#c9ad82")]), 0.45); c = m.mx("#1f1a16", c, m.ramp(m.ao(0.25, 6), [(0.2, 0.25), (0.8, 1.0)])); c = m.mx(c, "#dccdb0", m.math("MULTIPLY", m.ramp(m.edges(0.03, 4), [(0.02, 0.0), (0.2, 1.0)]), 0.5)); c = m.mx(c, "#55602f", m.math("MULTIPLY", m.ramp(m.noise(1.3, 6, 0.6, vec=pos), [(0.55, 0.0), (0.68, 1.0)]), moss)); m.set("Base Color", c); m.bump(m.noise(14, 8, 0.7, vec=pos), 0.35, 0.02); return m
def block(sz, lo, ro, mat, j=0.012, bev=0.03):
    """A cut stone, never quite square."""
    x, y, z = [s / 2 for s in sz]; q = lambda: RND.uniform(-j, j); o = mesh([(sx * x + q(), sy * y + q(), s2 * z + q()) for s2 in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], "block", mat); o.location = lo; o.rotation_euler = ro; bevel(o, bev, 2); return o
def bridge():
    st = stonemat("bridge", moss=0.5); y0, y1 = 16.4, 26.0; hw = 2.45; deck = lambda y: float(np.interp(y, MAIN[:, 1][:120], MAIN[:, 2][:120])) + .02; cx = lambda y: float(np.interp(y, MAIN[:, 1][:120], MAIN[:, 0][:120]))
    for s in (-1, 1):
        n = 21
        for i in range(n):
            y = y0 + (y1 - y0) * (i + .5) / n
            for c in range(2): block((.34, (y1 - y0) / n * .97, .30), (cx(y) + s * hw, y + (.1 if c else 0), deck(y) + .15 + c * .31), (0, 0, 0), st, .014, .035)
            if i % 7 == 3: block((.52, .52, .95), (cx(y) + s * (hw + .02), y, deck(y) + .45), (0, 0, 0), st, .012, .04); block((.62, .62, .14), (cx(y) + s * (hw + .02), y, deck(y) + .98), (0, 0, 0), st, .01, .04)
            block((.40, (y1 - y0) / n * 1.04, .16), (cx(y) + s * (hw + .02), y, deck(y) + .70), (0, 0, 0), st, .010, .035)
        # Spandrels with two arches.
        for i in range(48):
            y = y0 + (y1 - y0) * (i + .5) / 48; u = ((y - y0) / (y1 - y0) * 2) % 1; arch = -2.2 + 2.0 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2 * 1.18)) if abs(2 * u - 1) < .92 else -2.6; top = deck(y) + .02; hgt = top - arch
            if hgt > .05: block((.42, (y1 - y0) / 48 * 1.02, hgt), (cx(y) + s * (hw - .02), y, arch + hgt / 2), (0, 0, 0), st, .012, .02)
    for i in range(48):
        y = y0 + (y1 - y0) * (i + .5) / 48; u = ((y - y0) / (y1 - y0) * 2) % 1; arch = -2.2 + 2.0 * math.sqrt(max(0, 1 - (2 * u - 1) ** 2 * 1.18)) if abs(2 * u - 1) < .92 else -2.6; top = deck(y) - .06
        box((hw * 2, (y1 - y0) / 48 * 1.02, top - arch), (cx(y), y, (top + arch) / 2), mat=st, bev=0)
    # The deck: worn paving.
    pv = stonemat("paving", "#6f6b68", "#98918a", 3.0, 0.05); y = y0
    while y < y1:
        x = -hw + .1; 
        while x < hw - .1: w = min(RND.uniform(.4, .7), hw - .1 - x); block((w * .96, .42, .12), (cx(y) + x + w / 2, y, deck(y) - .02 + RND.uniform(-.008, .008)), (0, 0, 0), pv, .012, .02); x += w
        y += .44
def water():
    m = M2("water", "#16302f", 0.0, 0.05); pos = m.node("NewGeometry").outputs["Position"]; mp = m.node("Mapping"); m.l.new(pos, mp.inputs["Vector"]); mp.inputs["Scale"].default_value = (0.55, 1.6, 1); m.bump(m.noise(2.2, 8, 0.62, 0.4, vec=mp.outputs[0]), 0.35, 0.10); m.set("Specular IOR Level", 0.9); m.set("Base Color", m.ramp(m.noise(3.0, 8, 0.7, 0.8, vec=mp.outputs[0]), [(0.45, "#14302f"), (0.60, "#1e4544"), (0.72, "#a9c0b6")])); o = mesh([(-90, 14, -.95), (90, 14, -.95), (90, 42, -.95), (-90, 42, -.95)], [(0, 1, 2, 3)], "water", m); return o
def mountains():
    m = M2("mount", "#5a5f70", 0, 1.0); g = m.node("NewGeometry"); sx = m.node("SeparateXYZ"); m.l.new(g.outputs["Normal"], sx.inputs[0]); sp = m.node("SeparateXYZ"); m.l.new(g.outputs["Position"], sp.inputs[0]); n = m.noise(0.03, 8, 0.65, vec=g.outputs["Position"]); c = m.ramp(n, [(0.3, "#3a3f4e"), (0.7, "#7c7c86")]); snow = m.math("MULTIPLY", m.ramp(m.math("ADD", m.math("DIVIDE", sp.outputs["Z"], 95), m.math("MULTIPLY", m.math("SUBTRACT", n, .5), .8)), [(0.40, 0.0), (0.52, 1.0)]), m.ramp(sx.outputs["Z"], [(0.42, 0.0), (0.62, 1.0)])); m.set("Base Color", m.mx(c, "#e9eaf0", snow))
    xs = np.linspace(-330, 330, 330); ys = np.linspace(300, 620, 150); X, Y = np.meshgrid(xs, ys); r = fb(X * .0085 + 3, Y * .0085, 51, 7, .5, True); env = sm(300, 430, Y) * (1 - .35 * sm(500, 620, Y)); Z = (r ** 1.3) * 74 * env * (.62 + .5 * np.exp(-((X + 70) / 90) ** 2) + .35 * np.exp(-((X - 130) / 70) ** 2)) + 8; v = np.stack([X, Y, Z], -1).reshape(-1, 3); nx = len(xs); i = np.arange((len(ys) - 1) * nx).reshape(-1, nx)[:, :-1].ravel(); f = np.stack([i, i + 1, i + nx + 1, i + nx], -1); o = mesh(v.tolist(), f.tolist(), "mount", m, True)
def fort(x, y, k=1.0):
    """The enemy's old keep on the ridge (today's skyline)."""
    st = M2("fort", "#6b6470", 0, 0.95); z = float(land(np.array([x]), np.array([y]))[0]) - 1
    def tower(tx, ty, r, h, sq=False):
        if sq: box((r * 2, r * 2, h), (x + tx * k, y + ty * k, z + h * k / 2), mat=st, bev=.05).scale = (k, k, k)
        else: cyl(r * k, h * k, (x + tx * k, y + ty * k, z + h * k / 2), mat=st, seg=24, bev=0)
        n = 8 if not sq else 12
        for i in range(n): a = 6.283 * i / n; box((r * .42 * k, r * .42 * k, .9 * k), (x + (tx + math.cos(a) * r * .95) * k, y + (ty + math.sin(a) * r * .95) * k, z + (h + .35) * k), (0, 0, a), st, 0)
    tower(-6, 0, 1.7, 9); tower(6.5, 1, 1.9, 8); tower(0, 3, 2.6, 13); tower(2.6, 1.5, 1.2, 15.5); tower(-3.2, 2, 1.3, 10.5); box((13 * k, 1.2 * k, 5.5 * k), (x, y, z + 2.7 * k), mat=st, bev=0)
    for i in range(9): box((.7 * k, 1.3 * k, .8 * k), (x + (-5 + i * 1.25) * k, y, z + 5.8 * k), mat=st, bev=0)
def props():
    wood = plain("wood2", "#6b4c2e", 0, .85, k=.2); st = stonemat("field", moss=.5); ir = plain("iron", "#4b4644", .7, .55, k=.5); sb = plain("sack", "#a08a5e", 0, .95, k=.4)
    g = lambda x, y: float(land(np.array([x], float), np.array([y], float))[0])
    # Tank traps, a stone field wall, a telegraph line, sandbags by the junction.
    for x, y, a in ((-3.6, 7.6, .3), (3.9, 8.4, 1.1), (4.9, 10.9, .5)):
        for ro in ((.75, .62, a), (-.75, .62, a + 2.1), (.1, -.72, a + 1.1)):
            for q in (0, 1): box((.13 if q else .025, .025 if q else .13, 1.7), (x, y, g(x, y) + .48), ro, ir, .006)
    for i in range(34):
        x = 3.3 + i * .22 + RND.uniform(-.03, .03); y = 12.9 + i * .06
        if i in (9, 10, 11, 12): continue
        for c in range(3 if i % 5 else 2): block((.26, .24, .17), (x + (.1 if c % 2 else 0), y, g(x, y) + .07 + c * .165), (RND.uniform(-.1, .1), 0, RND.uniform(-.2, .2)), st, .02, .03)
    for i, (x, y) in enumerate(((-3.6, 29.5), (3.0, 40), (13.4, 49), (4.2, 65))):
        z = g(x, y); cyl(.10, 6.2, (x, y, z + 3), (RND.uniform(-.05, .05), RND.uniform(-.06, .06), 0), wood, 10, 0); box((1.7, .10, .12), (x, y, z + 5.7), (0, .03, .2), wood, .01); box((1.3, .10, .12), (x, y, z + 5.25), (0, .03, .2), wood, .01)
    for c in range(3):
        for i in range(6 - c): a = -.5 + (i + c * .5) * .20; o = sphere(.24, (-3.1 + math.sin(a) * 1.9 - .6, 10.4 - math.cos(a) * .9, g(-3.4, 10) + .11 + c * .19), sb, 3, scale=(1.15, .72, .46)); o.rotation_euler = (0, 0, -a)
    # A shelled farmhouse on the near bank.
    hx_, hy = -6.7, 21.4 - 2.0; 
def house(x, y, rz, k=1.0):
    st = stonemat("house", "#8d7a62", "#c4ab86", moss=.25); rf = plain("tile", "#8a4a30", 0, .8, k=.25); wood = plain("beam", "#4a3322", 0, .85, k=.2); z = float(land(np.array([x]), np.array([y]))[0]) - .15; e = empty((x, y, z), (0, 0, rz)); e.scale = (k, k, k); L, Dp, Hh = 4.6, 3.4, 2.7
    def wall(p0, p1, holes, ragged):
        d = Vector(p1) - Vector(p0); ln = d.length; n = int(ln / .42); a = math.atan2(d.y, d.x)
        for c in range(int(Hh / .26)):
            for i in range(n + 1):
                u = (i + (.5 if c % 2 else 0)) / n
                if u > 1: continue
                zz = c * .26 + .13
                if any(h0 < u < h1 and z0 < zz < z1 for h0, h1, z0, z1 in holes) or zz > ragged(u): continue
                o = block((ln / n * .98, .34, .25), (p0[0] + d.x * u, p0[1] + d.y * u, zz), (0, 0, a), st, .016, .025); o.parent = e
    wall((-L / 2, -Dp / 2), (L / 2, -Dp / 2), [(.16, .30, .9, 1.9), (.44, .60, 0, 2.0), (.74, .87, .9, 1.9)], lambda u: 2.8 if u < .55 else 2.8 - (u - .55) * 4.5); wall((-L / 2, -Dp / 2), (-L / 2, Dp / 2), [(.4, .6, .9, 1.9)], lambda u: 2.8 + 1.5 * (1 - abs(2 * u - 1))); wall((L / 2, -Dp / 2), (L / 2, Dp / 2), [], lambda u: 1.1 + 1.3 * u); wall((-L / 2, Dp / 2), (L / 2, Dp / 2), [], lambda u: 2.6)
    for s in (-1, 1):
        for i in range(9):
            for j in range(8):
                if i > 4 + (j % 3) - (s < 0) * 1: continue
                t = j / 8; o = box((.42, .30, .05), (-L / 2 - .1 + i * .40, s * (Dp / 2 + .15 - t * (Dp / 2 + .1)), Hh + t * 1.5 + .05), (-s * -.72, 0, RND.uniform(-.03, .03)), rf, .01); o.parent = e
    for i in range(6): t = -L / 2 + i * .85; [setattr(box((.10, 2.5, .10), (t, s * .85, Hh + .72), (s * -.72, 0, 0), wood, .01), "parent", e) for s in (-1, 1)]
    for i in range(26): o = block((RND.uniform(.2, .45), .3, .2), (RND.uniform(.2, 3.1), RND.uniform(-2.7, -1.6), .12), (RND.random(), RND.random(), RND.random() * 3), st, .03, .03); o.parent = e
def light(mode):
    if mode == "dusk":  # Today's 2D sky: blue evening, a low pale sun at the right.
        world_gradient("#6f95cc", "#c3cbd8", "#5c5856", 1.05); sun((0.95, -0.12, 0.52), 5.0, "#ffd3a0", 1.5); area((-14, -6, 16), (0, 14, 0), 900, 12, "#8fb4ff"); return dict(col="#8c9db8", D=210.0, start=22)
    world_gradient("#6a8cc6", "#f0c09a", "#7a5a44", 0.95); sun((-0.95, -0.05, 0.42), 6.0, "#ffae62", 1.5); area((14, -6, 14), (0, 14, 0), 800, 12, "#a9c0ff"); return dict(col="#dba072", D=190.0, start=22)
def parapet(broken=0):
    """Our wall: sandstone courses, a gap for the gun. `broken` chips the merlons as the base is hit."""
    st = stonemat("wall", "#a98f66", "#d8be8e", 3.0, 0.10); mort = Mat("mortar", "#4a3c2a", 0, .95); top = 3.95
    def course(y, z, x0, x1, dy, hh, seed=0):
        x = x0 - RND.random() * .3
        while x < x1: w = RND.uniform(.42, .66); block((w * .97, dy, hh * .96), (x + w / 2, y + RND.uniform(-.012, .012), z), (0, 0, 0), st, .010, .028); x += w
    for c in range(7): course(2.62, top - .14 - c * .28, -3.4, 3.4, .55, .28)
    course(2.62, top + .05, -3.4, 3.4, .70, .12); box((7, .5, 2.4), (0, 2.66, top - 1.35), mat=mort, bev=0)
    for s in (-1, 1):
        for c in range(4):
            if broken and s == -1 and c == 3: continue
            course(2.62, top + .26 + c * .28, *((s * 2.9 - .75, s * 2.9 + .75) if True else 0), .55, .28)
        if not (broken and s == -1): course(2.62, top + .26 + 4 * .28 - .06, s * 2.9 - .85, s * 2.9 + .85, .72, .14)
    return st
def wallgun(yaw=0.0, pitch=0.0, recoil=0.0):
    """The gun on the wall, seen from behind: breech, cradle, recoil gear, shield and barrel."""
    K = Kit("#56604f", "#3c463c", .1); K.p = paint("gunpaint", "#5d6858", "#4a5548", z1=.1); r = empty((-0.05, 1.52, 4.36)); r.scale = (.70, .70, .70); r.rotation_euler = (pitch - .20, 0, -yaw); g = empty((0, -recoil, 0), parent=r); X = (-math.pi / 2, 0, 0); R = .155
    lathe([(0, -.55), (R * 1.75, -.55), (R * 1.85, -.50), (R * 1.85, .28), (R * 1.60, .36), (R * 1.55, .9), (R * 1.32, .98), (R * 1.24, 1.9), (R * 1.36, 1.92), (R * 1.36, 2.12), (R * 1.18, 2.14), (R * 1.02, 3.0), (R * 1.70, 3.04), (R * 1.70, 3.14), (R * 1.25, 3.16), (R * 1.25, 3.24), (R * 1.80, 3.26), (R * 1.80, 3.42), (R * 1.5, 3.46), (R * .74, 3.46), (R * .74, 3.0)], 72, (0, 0, 0), X, K.p, g)
    # Breech ring and wedge, with the brass of the round showing.
    box((.62, .42, .56), (0, -.62, 0), mat=K.p, bev=.045, parent=g); box((.36, .30, .62), (0, -.62, .02), mat=K.st, bev=.02, parent=g); cyl(.115, .06, (0, -.845, .0), X, K.brass, 40, .012, parent=g); cyl(.045, .07, (0, -.85, 0), X, K.st, 24, .006, parent=g); box((.07, .30, .07), (.36, -.66, .12), (0, .3, 0), K.st, .015, parent=g); sphere(.05, (.42, -.80, .16), K.red if False else K.dk, 3, g)
    for i in range(12): a = math.tau * i / 12; cyl(.017, .03, (math.cos(a) * R * 1.72, .30, math.sin(a) * R * 1.72), X, K.st, 6, 0, parent=g)
    # Recoil cylinders above and below, on their cradle.
    for x, z in ((-.17, -.26), (.17, -.26)): cyl(.075, 1.55, (x, .55, z), X, K.p, 32, .012, parent=r); cyl(.085, .08, (x, 1.30, z), X, K.st, 32, .012, parent=r); cyl(.085, .08, (x, -.18, z), X, K.st, 32, .012, parent=r); cyl(.04, .5, (x, 1.55, z), X, K.st, 20, .004, parent=r)
    box((.50, .12, .16), (0, .95, -.26), mat=K.p, bev=.02, parent=r); box((.50, .12, .16), (0, .1, -.26), mat=K.p, bev=.02, parent=r); box((.42, 1.7, .10), (0, .55, -.34), mat=K.p, bev=.025, parent=r)
    # The shield: two angled plates with a slot between, bolted and braced.
    for s in (-1, 1):
        o = box((.92, .05, .62), (s * .78, .62, -.10), (0, 0, s * -.34), K.p, .016, parent=r); box((.90, .06, .05), (s * .78, .585, .22), (0, 0, s * -.34), K.st, .012, parent=r); box((.05, .07, .60), (s * .36, .45, -.10), (0, 0, s * -.34), K.st, .012, parent=r)
        for i in range(6):
            for z in (-.30, .14): t = -.36 + i * .145; cyl(.022, .03, (s * .78 + t * math.cos(-s * .34), .585 + t * math.sin(-s * .34), z), X, K.st, 6, 0, parent=r)
    cyl(.18, .10, (-.52, -.10, -.08), (0, math.pi / 2, 0), K.p, 32, .015, parent=r); tubering = lathe([(.155, -.014), (.185, -.014), (.185, .014), (.155, .014)], 40, (-.60, -.10, -.08), (0, math.pi / 2, 0), K.st, r); [box((.02, .33, .025), (-.60, -.10, -.08), (a, 0, 0), K.st, .004, parent=r) for a in (0, 1.05, 2.1)]; cyl(.022, .14, (-.67, -.10, .09), (0, math.pi / 2, 0), K.wood, 14, .006, parent=r)
    # Pedestal.
    cyl(.34, .9, (0, .1, -.75), mat=K.p, seg=40, bev=.03, parent=r); return r
def shells(n, spent=0):
    """The five-round rack beside the gun: what is left is what you see."""
    br = Mat("shellbrass", "#e0ab48", 1.0, .22); br.bump(br.noise(20, 6, .6), .05, .01); st = Mat("shellsteel", "#5a5f66", .9, .3); rd = Mat("shellband", "#c8502c", 0, .4); wd = plain("rack", "#4c5548", .3, .5, k=.1); e = empty((.55, 2.34, 4.14)); e.scale = (.60, .60, .60)
    box((.98, .30, .05), (.10, 0, .02), mat=wd, bev=.012, parent=e); box((1.02, .05, .16), (.10, .16, .26), mat=wd, bev=.012, parent=e); box((1.02, .05, .16), (.10, -.15, .10), mat=wd, bev=.012, parent=e)
    for i in range(5):
        x = -.29 + i * .195; lathe([(0, .045), (.088, .045), (.088, .06), (.075, .065), (.075, .035), (0, .035)], 28, (x, 0, 0), (0, 0, 0), wd, e)
        if i >= n: continue
        lathe([(0, .05), (.080, .05), (.080, .075), (.070, .08), (.078, .10), (.074, .52), (.060, .57), (.058, .60)], 40, (x, 0, 0), (0, 0, 0), br, e); lathe([(.058, .60), (.060, .605), (.060, .64), (.058, .645)], 40, (x, 0, 0), (0, 0, 0), rd, e); lathe([(.058, .645), (.054, .72), (.040, .80), (.020, .86), (0, .885)], 40, (x, 0, 0), (0, 0, 0), st, e)
    return e
def rubble(st, n, box_, seed=5, size=(.22, .5)):
    r = random.Random(seed)
    for i in range(n):
        x, y, z = [r.uniform(a, b) for a, b in box_]; k = r.uniform(*size); block((k * 1.25, k * .9, k * .55), (x, y, z), (r.random() * 6, r.random() * 6, r.random() * 6), st, .03, .03)
def breach(stage):
    """The base destroyed: 1 the wall bursting in on us, 2 what is left when the dust settles."""
    st = stonemat("wall", "#a98f66", "#d8be8e", 3.0, 0.10); core = stonemat("core", "#6b5a42", "#9c835d", 5.0, 0.0); top = 3.95; r = random.Random(9)
    gap = lambda x, c: (abs(x + .15) < 1.05 + .13 * c + .10 * math.sin(c * 2.3)) if stage == 1 else (abs(x + .06) < .20 + .055 * max(0, c - 7) + .05 * math.sin(c * 2.3) or (c > 11 and abs(x) < .50 + .12 * (c - 11)))
    for c in range(12 if stage == 1 else 15):
        z = .60 + c * .28; x = -3.6
        while x < 3.6:
            w = r.uniform(.42, .66); cx = x + w / 2
            if not gap(cx, c):
                e = abs(abs(cx + .15) - 1.05 - .13 * c) if stage == 1 else abs(cx) - .15; lean = max(0, .35 - e) * 1.0; block((w * .97, .55, .27), (cx, 2.62 - lean * .3, z), (0, r.uniform(-1, 1) * lean * .5, r.uniform(-1, 1) * lean * .9), st, .010, .028)
            x += w
        for s in ((-1, 1) if stage == 1 else ()): block((.45, .5, .28), (s * (1.05 + .13 * c + .40) - .15, 2.66, z), (0, 0, 0), core, .05, .05)
    for s in ((-1, 1) if stage == 1 else ()):
        for c in range(3 if s < 0 else 4):
            x = s * 2.9 - .75
            while x < s * 2.9 + .75: w = r.uniform(.42, .66); block((w * .97, .55, .27), (x + w / 2, 2.62, 4.21 + c * .28), (0, 0, 0), st, .010, .028); x += w
    if stage == 1:
        # Blocks on the way in: big, few, tumbling out of one point.
        for i in range(24):
            a = r.uniform(0, 6.283); q = r.uniform(.35, 1.9); t = r.uniform(0, 1); y = 2.5 - 1.55 * t; k = r.uniform(.34, .62); block((k * 1.2, k * .85, k * .55), (-.15 + math.cos(a) * q * (.6 + .5 * t), y, 4.15 + math.sin(a) * q * .62 + .35 * t), (r.random() * 6, r.random() * 6, r.random() * 6), st if i % 3 else core, .03, .03)
        g = wallgun(0, 0); g.location = (.50, 1.75, 4.55); g.rotation_euler = (.75, .55, -.55)
    else:
        rubble(st, 26, ((-.9, .9), (2.5, 3.7), (2.6, 3.35)), 5, (.24, .46)); rubble(core, 22, ((-.9, .9), (2.6, 3.9), (2.5, 3.3)), 6, (.12, .28)); g = wallgun(0, 0); g.scale = (.62,) * 3; g.location = (.42, 2.75, 3.98); g.rotation_euler = (-.10, 1.25, .62)
def flag():
    """Our colours on the wall."""
    st = plain("pole", "#c9ccd2", .9, .3, k=.05); cyl(.035, 6.4, (1.52, 6.0, 3.75), mat=st, seg=20, bev=.005); sphere(.07, (1.52, 6.0, 7.0), Mat("ball", "#f0bb4a", 1, .2), 4); n, k = 192, 104; v = []
    for i in range(n + 1):
        for j in range(k + 1): u = i / n; w = j / k; v.append((1.49 - u * 1.22, 6.0 + .16 * u ** .7 * math.sin(u * 8.5 - w * 1.2 + .5) , 6.86 - w * .92 - .10 * u * u + .035 * math.sin(u * 9 + 1) * u))
    f = [(i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1) for i in range(n) for j in range(k)]; m = M2("flag", "#0f6f7a", 0, .7); m2 = Mat("flag2", "#f2c14b", 0, .6); o = mesh(v, f, "flag", m, True); o.data.materials.append(m2.m); m.set("Sheen Weight", .4); m.bump(m.noise(120, 2, .5), .12, .004)
    def tower(x, y):  # Our wall's own mark: a gold keep. x 0..1.33 from the pole, y 0..1 from the foot.
        x = abs(x - .60); return (.18 < y < .60 and x < .17 and not (y < .36 and x < .055)) or (.60 <= y < .70 and x < .235) or (.70 <= y < .82 and (x < .05 or .12 < x < .235))
    for p in o.data.polygons: j = p.index % k; i = p.index // k; p.material_index = 1 if tower((i + .5) / n * 1.33, 1 - (j + .5) / k) or not .045 < (j + .5) / k < .955 else 0
# Who is where. (class, x, y, heading from straight at us, turret turn)
CAST = [("heavy", 1.25, 15.5, 0.20, -0.24), ("scout", -3.3, 16.2, 0.95, -0.60), ("medium", -0.05, 23.4, 0.03, 0.05), ("medium", 6.6, 43.8, -0.50, 0.42)]
def place(kind, x, y, a, t):
    r, HH, T = {"heavy": heavy, "medium": medium, "scout": scout}[kind](); P = np.array([x, y - 1.6 * math.cos(a) , 0]); z = lambda px, py: float(land(np.array([px], float), np.array([py], float))[0]); f = 1.6; zf = z(x + math.sin(a) * f, y - math.cos(a) * f); zb = z(x - math.sin(a) * f, y + math.cos(a) * f)
    if 16.6 < y < 26: zf = zb = float(np.interp(y, MAIN[:, 1][:120], MAIN[:, 2][:120])) + .07
    r.rotation_euler = (math.atan2(zb - zf, 2 * f) * -1, 0, a); r.location = (x, y, (zf + zb) / 2 + .02); T.rotation_euler = (0, 0, t); return r, HH, T
if __name__ == "__main__":
    A = sys.argv[1:]; mode = "dusk" if "dusk" in A else "gold"; q = 1 if "q" in A else 2
    reset(20 if q == 1 else 40, "AgX", "AgX - Punchy", 0.95); s = bpy.context.scene; F = light(mode); cam()
    if "land" in A:
        ground(); grass(60000 if q == 1 else 230000); trees(); bridge(); water(); mountains(); fort(-26, 128, 1.15); fort(30, 150, 1.0); props(); house(-6.9, 19.0, 0.35, .92)
        if "all" in A:
            for c in CAST: place(*c)
        fog(**F); render(f"bastion/{mode}-land.webp", W * q, H * q, quality=94)
    if "wall" in A:
        parapet(1 if "broken" in A else 0); pre = set(s.objects)
        if "broken" not in A: wallgun(0.09, 0.03); shells(3)
        for o in set(s.objects) - pre: o.visible_camera = False
        render(f"bastion/{mode}-wall{'-broken' if 'broken' in A else ''}.webp", W * q, H * q, quality=94)
    for nm, fn in (("burst", lambda: breach(1)), ("breach", lambda: breach(2)), ("flag", flag)):
        if nm in A: fn(); render(f"bastion/{mode}-{nm}.webp", W * q, H * q, quality=94)
    if "gun" in A:
        for o in list(s.objects):
            if o.type in ("MESH", "CURVE"): bpy.data.objects.remove(o)
        wallgun(0.09, 0.03); shells(3); render(f"bastion/{mode}-gun.webp", W * q, H * q, quality=94)
