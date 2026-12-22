"""Iron Wall's three tanks and the wall gun. Fictional machines, modelled part by part; front faces -Y, ground at z = 0, metres."""
from lib import *
class M2(Mat):
    def mx(s, a, b, f): return s.mix(f, a, b)
def paint(name, a, b, dirt="#5b4a35", wear="#9a9c9a", z1=1.3, metal=0.15):
    """Two-tone field paint: faded, chipped to steel at the edges, dust thrown up from the ground, soot in the corners."""
    m = M2(name, a, metal, 0.62); c = m.coord("Object"); g = m.node("NewGeometry"); pos = g.outputs["Position"]; sep = m.node("SeparateXYZ"); m.l.new(pos, sep.inputs[0])
    cam = m.ramp(m.noise(0.55, 3, 0.5, 0.6, vec=pos), [(0.47, a), (0.51, b)]); fade = m.noise(3.2, 8, 0.65, vec=pos); col = m.mx(cam, m.ramp(fade, [(0.3, "#1c1f18"), (0.7, "#e6e2c8")]), 0.16)
    ao = m.ao(0.30, 8); col = m.mx("#16140f", col, m.ramp(ao, [(0.25, "#4a4a4a"), (0.85, "#ffffff")]))
    e = m.edges(0.028, 6); chip = m.math("MULTIPLY", m.ramp(e, [(0.03, "#000000"), (0.14, "#ffffff")]), m.ramp(m.noise(9, 8, 0.7, vec=pos), [(0.42, "#000000"), (0.62, "#ffffff")])); col = m.mx(col, wear, chip)
    up = m.math("MULTIPLY", m.ramp(sep.outputs["Z"], [(0.0, "#ffffff"), (1.0, "#000000")]) if z1 == 1 else m.math("SUBTRACT", 1.0, m.math("DIVIDE", sep.outputs["Z"], z1), True), m.ramp(m.noise(4.0, 8, 0.7, vec=pos), [(0.30, "#303030"), (0.65, "#ffffff")])); col = m.mx(col, dirt, m.math("MULTIPLY", up, 0.85))
    m.set("Base Color", col); m.set("Roughness", m.math("SUBTRACT", 0.72, m.math("MULTIPLY", chip, 0.35))); m.bump(m.noise(26, 6, 0.6, vec=pos), 0.10, 0.02); return m
def plain(name, col, metal=0.0, rough=0.6, dust="#6a573d", k=0.35):
    m = M2(name, col, metal, rough); g = m.node("NewGeometry"); n = m.noise(6, 8, 0.7, vec=g.outputs["Position"]); m.set("Base Color", m.mx(m.mx("#0c0b0a", col, m.ramp(m.ao(0.18, 6), [(0.3, "#606060"), (0.8, "#ffffff")])), dust, m.math("MULTIPLY", m.ramp(n, [(0.42, "#000000"), (0.70, "#ffffff")]), k))); return m
if os.environ.get("HAND"): from hand import paint, plain      # the hand-built style
class Kit:
    def __init__(s, a, b, z1):
        s.p = paint("paint", a, b, z1=z1); s.tr = plain("track", "#3a3938", 0.8, 0.42, dust="#5a4a38", k=0.42); s.rub = plain("rubber", "#15161a", 0.0, 0.85, k=0.45); s.st = plain("steel", "#6d7278", 0.95, 0.38, k=0.25); s.dk = plain("dark", "#121418", 0.3, 0.5, k=0.15); s.gl = Mat("lens", "#0b1a26", 0.0, 0.06, Coat_Weight=1.0).emit("#6fc8ff", 0.12); s.lamp = Mat("lamp", "#ffe9bb").emit("#ffdf9a", 3.0); s.can = plain("canvas", "#6f6142", 0, 0.95); s.wood = plain("wood", "#5b4026", 0, 0.8); s.red = Mat("red", "#d23a1a").emit("#ff3a1a", 2.0); s.brass = Mat("brass", "#d9a441", 1.0, 0.28)
def tracks(K, r, x, w, L, h, n, wr, gr=0.42, wheels=True, z0=0.0):
    """One running gear each side: x is the track's centre, w its width, L its length on the ground, h its height."""
    for s in (-1, 1):
        # The belt's centre line: a ground run, two raised ends, a sagging top run.
        yf, yb, rr = -L / 2 - 0.62, L / 2 + 0.55, h * 0.40; zf = zb = h - rr - 0.07; pts = []
        for i in range(12): pts.append((lerp_(-L / 2, L / 2, i / 11), 0.07))
        a0 = math.atan2(zb - 0.07, yb - L / 2)
        for i in range(9): a = lerp_(-math.pi / 2 + 0.55, math.pi / 2, i / 8); pts.append((yb + math.cos(a) * rr, zb + math.sin(a) * rr))
        for i in range(1, 12): t = i / 12; pts.append((lerp_(yb, yf, t), h - 0.07 - 0.07 * abs(math.sin(t * math.pi * 3)) * (0.6 + 0.4 * t)))
        for i in range(9): a = lerp_(math.pi / 2, 1.5 * math.pi - 0.55, i / 8); pts.append((yf + math.cos(a) * rr, zf + math.sin(a) * rr))
        P = [Vector((0, *p)) for p in pts]; d = [0.0]
        for i in range(len(P)): d.append(d[-1] + (P[(i + 1) % len(P)] - P[i]).length)
        cnt = int(d[-1] / 0.155); me = None
        for k in range(cnt):
            t = d[-1] * k / cnt; i = max(j for j in range(len(P)) if d[j] <= t); u = (t - d[i]) / max(1e-6, d[i + 1] - d[i]); q = P[i].lerp(P[(i + 1) % len(P)], u); dr = (P[(i + 1) % len(P)] - P[i]).normalized(); a = math.atan2(dr.z, dr.y)
            if me is None:
                bm = bmesh.new()
                def bx(sz, lo):
                    g = bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=sz, verts=g["verts"]); bmesh.ops.translate(bm, vec=lo, verts=g["verts"])
                bx((w, 0.118, 0.045), (0, 0, 0)); bx((w * 0.96, 0.036, 0.045), (0, 0, -0.040)); bx((w * 0.30, 0.09, 0.03), (-w * 0.30, 0, -0.032)); bx((w * 0.30, 0.09, 0.03), (w * 0.30, 0, -0.032)); bx((0.05, 0.05, 0.10), (0, 0, 0.065)); bx((0.07, 0.165, 0.05), (-w * 0.46, 0, 0)); bx((0.07, 0.165, 0.05), (w * 0.46, 0, 0))
                me = bpy.data.meshes.new("link"); bm.to_mesh(me); bm.free(); me.materials.append(K.tr.m)
            o = bpy.data.objects.new("link", me); bpy.context.collection.objects.link(o); o.parent = r; o.location = (s * x, q.y, q.z + z0); o.rotation_euler = (a, 0, 0)
        if not wheels: continue
        def wheel(y, z, R, off=0.0, hub=True):
            f = s * (x + off); ro = (0, s * math.pi / 2, 0)
            lathe([(0, w * 0.26), (R * 0.20, w * 0.26), (R * 0.24, w * 0.20), (R * 0.60, w * 0.10), (R * 0.72, w * 0.20), (R * 0.80, w * 0.24)], 32, (f, y, z), ro, K.p, r); lathe([(R * 0.80, w * 0.25), (R * 0.97, w * 0.25), (R, w * 0.22), (R, -w * 0.25), (R * 0.8, -w * 0.25)], 36, (f, y, z), ro, K.rub, r)
            for i in range(8): a = math.tau * i / 8; cyl(0.022, 0.05, (f + s * w * 0.13, y + math.cos(a) * R * 0.46, z + math.sin(a) * R * 0.46), ro, K.st, 8, 0, parent=r)
            cyl(R * 0.17, 0.07, (f + s * w * 0.27, y, z), ro, K.st, 16, 0.01, parent=r)
        for i in range(n): wheel(lerp_(-L / 2 + wr * 0.6, L / 2 - wr * 0.6, i / (n - 1)), wr + 0.10 + z0, wr)
        wheel(yb, zb + z0, rr * 0.86); 
        # Drive sprocket at the front, with teeth.
        cyl(rr * 0.70, w * 0.5, (s * x, yf, zf + z0), (0, math.pi / 2, 0), K.st, 32, 0.02, parent=r); wheel(yf, zf + z0, rr * 0.60)
        for i in range(14): a = math.tau * i / 14; box((w * 0.42, 0.06, 0.12), (s * x, yf + math.cos(a) * rr * 0.86, zf + z0 + math.sin(a) * rr * 0.86), (a - math.pi / 2, 0, 0), K.st, 0.01, parent=r)
        for i in range(3): cyl(0.10, w * 0.5, (s * x, lerp_(-L / 3, L / 3, i / 2), h - 0.27 + z0), (0, math.pi / 2, 0), K.rub, 20, 0.01, parent=r)
def lerp_(a, b, t): return a + (b - a) * t
def loft(rings, mat, parent, bev=0.03, name="hull"):
    """A closed solid through horizontal outlines [(z, [(x, y)…])…]."""
    v = []; f = []; n = len(rings[0][1])
    for z, pts in rings: v += [(x, y, z) for x, y in pts]
    for k in range(len(rings) - 1):
        for i in range(n): j = (i + 1) % n; f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    f.append(tuple(range(n))[::-1]); f.append(tuple((len(rings) - 1) * n + i for i in range(n))); o = mesh(v, f, name, mat, parent=parent)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if bev: bevel(o, bev, 3, 20)
    return o
def bolts(pts, r, K, R=0.018):
    for p in pts: cyl(R, 0.025, p, (0, 0, 0), K.st, 6, 0, parent=r)
def hatch(K, r, x, y, z, R):
    cyl(R + 0.05, 0.07, (x, y, z + 0.03), mat=K.p, seg=40, bev=0.015, parent=r); cyl(R, 0.06, (x, y, z + 0.08), mat=K.p, seg=40, bev=0.02, parent=r); box((0.05, 0.20, 0.05), (x, y, z + 0.13), mat=K.st, bev=0.012, parent=r); box((0.16, 0.07, 0.05), (x, y + R + 0.02, z + 0.07), mat=K.st, bev=0.01, parent=r)
def cupola(K, r, x, y, z, R):
    cyl(R + 0.04, 0.16, (x, y, z + 0.07), mat=K.p, seg=40, bev=0.02, parent=r)
    for i in range(8): a = math.tau * i / 8 + math.pi / 8; box((0.15, 0.07, 0.085), (x + math.sin(a) * (R + 0.03), y - math.cos(a) * (R + 0.03), z + 0.16), (0, 0, a), K.p, 0.012, parent=r); box((0.11, 0.02, 0.045), (x + math.sin(a) * (R + 0.07), y - math.cos(a) * (R + 0.07), z + 0.165), (0, 0, a), K.gl, 0, parent=r)
    cyl(R - 0.02, 0.07, (x, y, z + 0.20), mat=K.p, seg=40, bev=0.02, parent=r); box((0.04, 0.16, 0.04), (x, y, z + 0.25), mat=K.st, bev=0.01, parent=r)
def lampbox(K, r, x, y, z, on=True):
    cyl(0.095, 0.13, (x, y, z), (math.pi / 2, 0, 0), K.dk, 28, 0.015, parent=r); cyl(0.075, 0.02, (x, y - 0.066, z), (math.pi / 2, 0, 0), K.lamp if on else K.gl, 28, 0.004, parent=r)
    for q in (-1, 1): tube([(x + q * 0.13, y + 0.08, z - 0.09), (x + q * 0.13, y - 0.12, z - 0.09), (x + q * 0.13, y - 0.13, z + 0.12), (x + q * 0.13, y + 0.06, z + 0.14)], 0.010, K.st, 6, r)
def gun(K, r, y0, z, L, R, brake=True, tilt=0.0):
    """Barrel along -Y from the mantlet at y0. Returns the muzzle's y."""
    g = empty((0, y0, z), (tilt, 0, 0), r); X = (math.pi / 2, 0, 0)
    prof = [(0, 0), (R * 1.9, 0), (R * 1.9, 0.30), (R * 1.55, 0.42), (R * 1.30, 0.44), (R * 1.22, L * 0.45), (R * 1.36, L * 0.45 + 0.02), (R * 1.36, L * 0.45 + 0.34), (R * 1.18, L * 0.45 + 0.36), (R, L * 0.96)]
    if brake: prof += [(R, L - 0.02), (R * 1.75, L), (R * 1.75, L + 0.10), (R * 1.2, L + 0.12), (R * 1.2, L + 0.20), (R * 1.85, L + 0.22), (R * 1.85, L + 0.36), (R * 1.5, L + 0.40), (R * 0.72, L + 0.40), (R * 0.72, L + 0.05)]
    else: prof += [(R, L - 0.10), (R * 1.22, L - 0.08), (R * 1.22, L), (R * 0.66, L), (R * 0.66, L - 0.3)]
    lathe(prof, 40, (0, 0, 0), X, K.p, g); cyl(R * 0.70, 0.02, (0, -L + 0.02, 0), X, K.dk, 24, 0, parent=g)
    for i in range(8): a = math.tau * i / 8; cyl(0.018, 0.04, (math.cos(a) * R * 1.62, -0.31, math.sin(a) * R * 1.62), X, K.st, 6, 0, parent=g)
    return g
def antenna(K, r, x, y, z, h, lean=0.12): cyl(0.045, 0.14, (x, y, z + 0.05), mat=K.dk, seg=16, bev=0.01, parent=r); tube([(x, y, z + 0.1), (x + 0.02, y + lean * 0.4, z + h * 0.5), (x + 0.04, y + lean * 1.6, z + h)], 0.011, K.dk, 6, r, [1, 0.8, 0.4])
def cable(K, r, pts, R=0.022): tube(pts, R, K.st, 8, r)
def smoke_tubes(K, r, x, y, z, s):
    box((0.10, 0.36, 0.05), (x, y, z), (0, 0, 0), K.p, 0.01, parent=r)
    for i in range(3): cyl(0.055, 0.22, (x + s * 0.05, y - 0.12 + 0.12 * i, z + 0.08), (0.95, 0, s * 0.5), K.p, 16, 0.008, parent=r); 
def heavy(a="#66705a", b="#4d5748"):
    K = Kit(a, b, 1.25); r = empty(); H = empty(parent=r); T = empty((0, 0.25, 1.72), parent=r)
    tracks(K, H, 1.48, 0.62, 4.5, 1.22, 6, 0.36)
    loft([(0.42, [(-1.12, -2.55), (1.12, -2.55), (1.12, 2.7), (-1.12, 2.7)]), (0.95, [(-1.14, -3.02), (1.14, -3.02), (1.14, 2.95), (-1.14, 2.95)]), (1.18, [(-1.14, -2.95), (1.14, -2.95), (1.14, 2.95), (-1.14, 2.95)])], K.p, H, 0.03)
    loft([(1.16, [(-1.80, -2.72), (1.80, -2.72), (1.80, 2.95), (-1.80, 2.95)]), (1.24, [(-1.82, -2.70), (1.82, -2.70), (1.82, 2.95), (-1.82, 2.95)]), (1.72, [(-1.62, -1.72), (1.62, -1.72), (1.62, 2.72), (-1.62, 2.72)])], K.p, H, 0.035)
    # Skirts in plates, each bolted on, one lost.
    for s in (-1, 1):
        for i in range(5):
            if s == 1 and i == 3: continue
            y = -2.15 + i * 1.02; o = box((0.05, 0.97, 0.56), (s * 1.85, y, 0.98), (0, s * 0.03, 0.012 * (i % 2)), K.p, 0.014, parent=H)
            for q in (-0.36, 0.36): cyl(0.03, 0.05, (s * 1.885, y + q, 1.16), (0, math.pi / 2, 0), K.st, 8, 0, parent=H)
        box((0.66, 1.05, 0.05), (s * 1.48, -2.92, 1.20), (0.30, 0, 0), K.p, 0.015, parent=H); box((0.66, 0.05, 0.26), (s * 1.48, -3.42, 0.98), (-0.10, 0, 0), K.p, 0.015, parent=H)
        lampbox(K, H, s * 1.42, -2.98, 1.42); 
        box((0.42, 1.5, 0.30), (s * 1.62, 1.55, 1.62), (0, 0, 0), K.p, 0.03, parent=H); box((0.03, 0.10, 0.09), (s * 1.84, 1.2, 1.66), mat=K.st, bev=0.01, parent=H); box((0.03, 0.10, 0.09), (s * 1.84, 1.9, 1.66), mat=K.st, bev=0.01, parent=H)
        for z, y in ((0.70, -2.98),): cyl(0.09, 0.10, (s * 0.80, y, z), (math.pi / 2, 0, 0), K.st, 20, 0.02, parent=H); lathe([(0.055, -0.03), (0.095, -0.03), (0.095, 0.03), (0.055, 0.03)], 20, (s * 0.80, y - 0.11, z), (0, math.pi / 2, 0), K.st, H)
    # Spare links across the glacis, driver's visor, bow gun, tools and cable.
    for i in range(6): box((0.27, 0.17, 0.07), (-0.80 + i * 0.32, -2.60, 1.13 + 0.10), (0.92 + 0.0, 0, 0), K.tr, 0.015, parent=H)
    box((0.62, 0.10, 0.20), (-0.62, -2.10, 1.60), (-0.62, 0, 0), K.p, 0.025, parent=H); box((0.40, 0.03, 0.055), (-0.62, -2.17, 1.60), (-0.62, 0, 0), K.gl, 0, parent=H); sphere(0.17, (0.68, -2.05, 1.52), K.p, 4, H); cyl(0.035, 0.42, (0.68, -2.32, 1.55), (math.pi / 2, 0, 0), K.dk, 16, 0.005, parent=H)
    cable(K, H, [(-1.15, -2.62, 1.36), (-0.5, -2.36, 1.48), (0.2, -2.42, 1.46), (1.10, -2.60, 1.36)]); hatch(K, H, -0.70, -1.42, 1.72, 0.24); hatch(K, H, 0.70, -1.42, 1.72, 0.24)
    for i in range(7): box((1.5, 0.05, 0.04), (0, 1.75 + i * 0.12, 1.75), (0.5, 0, 0), K.dk, 0.005, parent=H)
    for s in (-1, 1): cyl(0.13, 0.75, (s * 0.70, 2.95, 1.45), (0.35, 0, 0), K.dk, 24, 0.02, parent=H)
    # Turret: a slab-sided block with sloped cheeks, a heavy mantlet, a bustle full of kit.
    o1 = [(-0.62, -1.42), (0.62, -1.42), (1.24, -0.55), (1.30, 0.90), (0.95, 1.55), (-0.95, 1.55), (-1.30, 0.90), (-1.24, -0.55)]; sc = lambda k, dy=0: [(x * k, y * k + dy) for x, y in o1]
    cyl(1.12, 0.14, (0, 0, 0.02), mat=K.dk, seg=64, bev=0.02, parent=T); loft([(0.08, sc(0.93)), (0.30, sc(1.02)), (0.80, sc(0.88, 0.03)), (0.86, sc(0.85, 0.03))], K.p, T, 0.045)
    loft([(0.20, [(-0.60, -1.62), (0.60, -1.62), (0.66, -1.20), (-0.66, -1.20)]), (0.45, [(-0.64, -1.72), (0.64, -1.72), (0.68, -1.20), (-0.68, -1.20)]), (0.74, [(-0.56, -1.56), (0.56, -1.56), (0.60, -1.10), (-0.60, -1.10)])], K.p, T, 0.05); gun(K, T, -1.60, 0.47, 3.0, 0.105); cyl(0.03, 0.30, (0.38, -1.80, 0.52), (math.pi / 2, 0, 0), K.dk, 16, 0.004, parent=T)
    cupola(K, T, -0.48, 0.30, 0.86, 0.30); hatch(K, T, 0.52, 0.25, 0.86, 0.25); box((0.24, 0.20, 0.16), (0.46, -0.52, 0.92), mat=K.p, bev=0.02, parent=T); box((0.17, 0.02, 0.08), (0.46, -0.625, 0.94), mat=K.gl, bev=0, parent=T)
    # Pintle gun on the cupola.
    cyl(0.03, 0.30, (-0.48, -0.05, 1.18), mat=K.dk, seg=12, bev=0.004, parent=T); box((0.09, 0.46, 0.12), (-0.48, -0.10, 1.36), mat=K.dk, bev=0.015, parent=T); cyl(0.022, 0.62, (-0.48, -0.60, 1.38), (math.pi / 2, 0, 0), K.dk, 12, 0.003, parent=T); box((0.12, 0.15, 0.13), (-0.37, -0.06, 1.33), mat=K.can, bev=0.02, parent=T)
    for s in (-1, 1):
        smoke_tubes(K, T, s * 1.24, -0.30, 0.45, s)
        for i in range(3): box((0.05, 0.27, 0.34), (s * 1.27, 0.30 + i * 0.30, 0.46), (0, -s * 0.20, 0), K.tr, 0.012, parent=T)
    tube([(-1.0, 1.50, 0.18), (-1.0, 2.05, 0.18), (1.0, 2.05, 0.18), (1.0, 1.50, 0.18)], 0.022, K.st, 6, T); tube([(-1.0, 1.50, 0.52), (-1.0, 2.05, 0.52), (1.0, 2.05, 0.52), (1.0, 1.50, 0.52)], 0.022, K.st, 6, T)
    for x, R, m in ((-0.55, 0.17, K.can), (0.05, 0.19, K.can), (0.62, 0.16, K.wood)): cyl(R, 0.50, (x, 1.78, 0.34), (0, math.pi / 2, 0), m, 20, 0.05, parent=T)
    antenna(K, T, 0.85, 0.95, 0.82, 2.0); antenna(K, T, -0.92, 0.95, 0.82, 1.4); return r, H, T
def medium(a="#7b7a4e", b="#5a5e3a"):
    K = Kit(a, b, 1.1); r = empty(); H = empty(parent=r); T = empty((0, -0.10, 1.52), parent=r)
    tracks(K, H, 1.22, 0.48, 3.9, 1.05, 5, 0.38)
    loft([(0.40, [(-0.95, -2.0), (0.95, -2.0), (0.95, 2.35), (-0.95, 2.35)]), (0.78, [(-0.97, -2.62), (0.97, -2.62), (0.97, 2.55), (-0.97, 2.55)]), (1.08, [(-0.97, -2.52), (0.97, -2.52), (0.97, 2.55), (-0.97, 2.55)])], K.p, H, 0.05)
    loft([(1.06, [(-1.44, -2.10), (1.44, -2.10), (1.44, 2.45), (-1.44, 2.45)]), (1.12, [(-1.45, -2.08), (1.45, -2.08), (1.45, 2.45), (-1.45, 2.45)]), (1.52, [(-1.20, -1.10), (1.20, -1.10), (1.20, 2.10), (-1.20, 2.10)])], K.p, H, 0.04)
    for s in (-1, 1):
        box((0.52, 0.95, 0.045), (s * 1.22, -2.45, 1.06), (0.38, 0, 0), K.p, 0.012, parent=H); lampbox(K, H, s * 1.10, -2.30, 1.26); box((0.34, 1.1, 0.24), (s * 1.28, 1.3, 1.34), mat=K.p, bev=0.025, parent=H); cyl(0.10, 0.9, (s * 1.30, -0.2, 1.34), (math.pi / 2, 0, 0), K.can, 18, 0.03, parent=H); cyl(0.075, 0.08, (s * 0.66, -2.62, 0.72), (math.pi / 2, 0, 0), K.st, 18, 0.015, parent=H)
    for i in range(4): box((0.24, 0.15, 0.06), (-0.42 + i * 0.28, -2.05, 1.22), (0.82, 0, 0), K.tr, 0.012, parent=H)
    box((0.50, 0.09, 0.17), (-0.48, -1.50, 1.42), (-0.60, 0, 0), K.p, 0.02, parent=H); box((0.32, 0.025, 0.05), (-0.48, -1.555, 1.42), (-0.60, 0, 0), K.gl, 0, parent=H); sphere(0.14, (0.50, -1.50, 1.36), K.p, 4, H); cyl(0.028, 0.34, (0.50, -1.72, 1.38), (math.pi / 2, 0, 0), K.dk, 12, 0.004, parent=H)
    for i in range(6): box((1.2, 0.045, 0.035), (0, 1.25 + i * 0.12, 1.545), (0.5, 0, 0), K.dk, 0.004, parent=H)
    cyl(0.10, 0.6, (0.7, 2.5, 1.25), (0.3, 0, 0), K.dk, 20, 0.015, parent=H)
    # A cast, rounded turret.
    cyl(0.92, 0.12, (0, 0, 0.02), mat=K.dk, seg=56, bev=0.02, parent=T); rings = []
    for z, k in ((0.06, 0.90), (0.18, 1.0), (0.40, 1.0), (0.62, 0.86), (0.74, 0.64), (0.78, 0.40)): rings.append((z, [(math.cos(a) * 0.98 * k, math.sin(a) * (1.20 if math.sin(a) > 0 else 1.02) * k + 0.05) for a in [math.tau * i / 40 for i in range(40)]]))
    o = loft(rings, K.p, T, 0); o.data.shade_smooth(); loft([(0.14, [(-0.46, -1.18), (0.46, -1.18), (0.50, -0.70), (-0.50, -0.70)]), (0.36, [(-0.50, -1.26), (0.50, -1.26), (0.54, -0.70), (-0.54, -0.70)]), (0.60, [(-0.42, -1.10), (0.42, -1.10), (0.46, -0.62), (-0.46, -0.62)])], K.p, T, 0.06); gun(K, T, -1.18, 0.37, 2.3, 0.080, True)
    cupola(K, T, -0.36, 0.32, 0.72, 0.26); hatch(K, T, 0.38, 0.22, 0.70, 0.20); box((0.7, 0.42, 0.26), (0, 1.32, 0.36), mat=K.p, bev=0.03, parent=T)
    for s in (-1, 1): smoke_tubes(K, T, s * 0.98, -0.25, 0.44, s)
    antenna(K, T, 0.62, 0.72, 0.60, 1.7); return r, H, T
def scout(a="#a48d5c", b="#7e7148"):
    K = Kit(a, b, 0.95); r = empty(); H = empty(parent=r); T = empty((0, 0.05, 1.20), parent=r)
    tracks(K, H, 1.0, 0.34, 2.9, 0.84, 4, 0.33)
    loft([(0.34, [(-0.80, -1.5), (0.80, -1.5), (0.80, 1.75), (-0.80, 1.75)]), (0.60, [(-0.82, -2.10), (0.82, -2.10), (0.82, 1.9), (-0.82, 1.9)]), (0.84, [(-1.17, -1.86), (1.17, -1.86), (1.17, 1.9), (-1.17, 1.9)]), (0.90, [(-1.18, -1.82), (1.18, -1.82), (1.18, 1.9), (-1.18, 1.9)]), (1.20, [(-0.88, -0.86), (0.88, -0.86), (0.88, 1.55), (-0.88, 1.55)])], K.p, H, 0.035)
    for s in (-1, 1):
        lampbox(K, H, s * 0.82, -1.86, 1.04); box((0.38, 0.6, 0.035), (s * 1.0, -2.0, 0.86), (0.4, 0, 0), K.p, 0.01, parent=H)
        for i in range(2): box((0.13, 0.30, 0.36), (s * 1.12, 0.6 + i * 0.36, 1.10), mat=K.can, bev=0.03, parent=H)
    box((0.42, 0.08, 0.15), (-0.36, -1.18, 1.12), (-0.68, 0, 0), K.p, 0.018, parent=H); box((0.28, 0.02, 0.045), (-0.36, -1.225, 1.12), (-0.68, 0, 0), K.gl, 0, parent=H); hatch(K, H, 0.40, -0.62, 1.18, 0.18)
    for i in range(4): box((0.9, 0.04, 0.03), (0, 0.95 + i * 0.11, 1.22), (0.5, 0, 0), K.dk, 0.004, parent=H)
    o1 = [(-0.34, -0.78), (0.34, -0.78), (0.70, -0.20), (0.66, 0.62), (-0.66, 0.62), (-0.70, -0.20)]; sc = lambda k: [(x * k, y * k) for x, y in o1]
    cyl(0.62, 0.10, (0, 0, 0.02), mat=K.dk, seg=48, bev=0.015, parent=T); loft([(0.06, sc(0.95)), (0.18, sc(1.04)), (0.50, sc(0.80)), (0.54, sc(0.77))], K.p, T, 0.03); loft([(0.12, [(-0.26, -0.92), (0.26, -0.92), (0.28, -0.6), (-0.28, -0.6)]), (0.42, [(-0.24, -0.90), (0.24, -0.90), (0.26, -0.55), (-0.26, -0.55)])], K.p, T, 0.03); gun(K, T, -0.86, 0.27, 1.55, 0.048, True)
    hatch(K, T, -0.22, 0.18, 0.54, 0.20); box((0.16, 0.14, 0.12), (0.28, -0.18, 0.60), mat=K.p, bev=0.015, parent=T); box((0.11, 0.015, 0.06), (0.28, -0.255, 0.61), mat=K.gl, bev=0, parent=T); antenna(K, T, 0.46, 0.45, 0.50, 1.8, 0.3); return r, H, T
if __name__ == "__main__":
    for nm, fn, d in (("heavy", heavy, 9.5), ("medium", medium, 8), ("scout", scout, 6.6)):
        if not want("test-" + nm): continue
        reset(24, "AgX", "AgX - Punchy", 0.5); world_gradient("#9fb6d8", "#8a8f98", "#4a3f34", 0.9); sun((0.8, -0.9, 0.7), 4.5, "#ffd9a6", 2); r, H, T = fn(); r.rotation_euler = (0, 0, 0.55); T.rotation_euler = (0, 0, -0.3); camera((0, -d, 3.4), (0, 0, 1.0), fov=40, up="Y"); render(f"../assets/.build/t-{nm}.webp", 760, 560)
