"""Swerve: the gold ship, the teal, iron and orange rocks, crystal shards, wreck pieces and the ringed planet."""
from lib import *

CAM_PITCH = math.radians(36)


def lights(k=1.0):
    world_gradient("#8a7cc0", "#3a2c70", "#120b2a", 1.0)
    sun((-0.5, -0.25, 0.9), 6.0 * k, "#fff3df", 3)
    sun((0.9, 0.55, 0.25), 3.2 * k, "#b76bff", 6)
    sun((-0.7, 0.7, 0.1), 1.4 * k, "#5fd8ff", 6)


def plate(pts, zf, mat, thick=0.06, bev=0.012, lift=0.0, mirror=True, parent=None):
    out = []
    for s in ((1, -1) if mirror else (1,)):
        p = [(x * s, y) for x, y in pts]
        area2 = sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p)))
        if area2 < 0: p = p[::-1]
        n = len(p)
        v = [(x, y, zf(x, y) + lift) for x, y in p] + [(x, y, zf(x, y) + lift - thick) for x, y in p]
        f = [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        o = mesh(v, f, "plate", mat, parent=parent); bevel(o, bev, 2, 30); out.append(o)
    return out


def gold(name="gold", base="#FFC928"):
    m = Mat(name, base, 0.55, 0.34, Coat_Weight=0.45, Coat_Roughness=0.12)
    e = m.ramp(m.edges(0.02), [(0.02, 0.0), (0.16, 1.0)])
    g = m.ramp(m.noise(5, 9, 0.62), [(0.36, 0.0), (0.62, 1.0)])
    c = m.mix(m.math("MULTIPLY", g, 0.3), base, "#F2A81E"); ao = m.ramp(m.ao(0.12), [(0.25, "#4a2c08"), (0.75, "#ffffff")])
    c = m.mix(1.0, c, ao, "MULTIPLY"); c = m.mix(m.math("MULTIPLY", e, 0.85), c, "#FFF0B8")
    m.set("Base Color", c); m.set("Roughness", m.ramp(m.noise(18, 6), [(0.3, 0.24), (0.7, 0.46)]))
    m.bump(m.noise(60, 4), 0.06, 0.01)
    return m


def ship(parts=False):
    root = empty()
    G = gold(); GD = gold("gold2", "#FFA914")
    dark = Mat("dark", "#1d1f2b", 0.7, 0.42); dark.set("Base Color", dark.mix(dark.ramp(dark.edges(0.015), [(0.02, 0.0), (0.2, 1.0)]), "#1a1c28", "#6f7690"))
    steel = Mat("steel", "#8d94a8", 0.9, 0.28); black = Mat("blk", "#0b0c12", 0.3, 0.5)
    glass = Mat("glass", "#0b1d2c", 0.1, 0.05, Coat_Weight=1.0, Coat_Roughness=0.02); glass.emit("#0d4a63", 0.5)
    cyan = Mat("cyan", "#22e4ff").emit("#00c2ff", 1.8); hot = Mat("hot", "#bff6ff").emit("#66e6ff", 7); red = Mat("red", "#ff3b3b").emit("#ff3a28", 3)

    def z(x, y):
        a = abs(x); w = max(0.0, 1 - a / 1.72)
        return 0.05 + 0.24 * w ** 1.5 * max(0.15, 1 - ((y + 0.05) / 1.35) ** 2) + 0.10 * math.exp(-(a / 0.13) ** 2) * max(0, 1 - ((y - 0.1) / 1.15) ** 2) - 0.03 * a

    # The dark structure under the plates: its gaps read as seams.
    plate([(0.0, 1.10), (0.11, 0.86), (0.535, 0.29), (0.535, -0.49), (0.20, -0.54), (0.0, -0.56)], z, dark, 0.10, 0.02, -0.035)
    plate([(0.515, 0.30), (1.58, -0.41), (1.60, -0.55), (1.24, -0.45), (0.98, -0.60), (0.60, -0.52), (0.515, -0.47)], z, dark, 0.10, 0.02, -0.035)
    P = [
        ([(0.125, 0.86), (0.50, 0.345), (0.50, 0.03), (0.225, 0.13), (0.20, 0.46)], G), ([(0.245, 0.10), (0.50, 0.0), (0.50, -0.24), (0.235, -0.24)], GD), ([(0.235, -0.27), (0.50, -0.27), (0.555, -0.49), (0.215, -0.52)], G),
        ([(0.53, 0.325), (0.80, 0.14), (0.80, -0.08), (0.53, 0.015)], G), ([(0.825, 0.125), (1.06, -0.03), (1.06, -0.19), (0.825, -0.09)], G),
        ([(0.53, -0.015), (0.80, -0.11), (0.785, -0.53), (0.60, -0.48)], GD), ([(0.825, -0.12), (1.06, -0.215), (1.0, -0.565), (0.81, -0.535)], G),
        ([(1.085, -0.05), (1.56, -0.375), (1.60, -0.52), (1.42, -0.475), (1.085, -0.30)], G), ([(1.085, -0.325), (1.38, -0.475), (1.24, -0.435), (1.035, -0.545)], GD),
    ]
    for pts, m in P: plate(pts, z, m, 0.055, 0.014)
    # Spine: the lance's housing, five charge cells along it.
    plate([(0.0, 1.17), (0.055, 1.02), (0.115, 0.80), (0.125, 0.66), (-0.125, 0.66), (-0.115, 0.80), (-0.055, 1.02)], z, G, 0.09, 0.02, 0.012, False)
    plate([(0.12, 0.20), (0.15, 0.0), (0.15, -0.55), (-0.15, -0.55), (-0.15, 0.0), (-0.12, 0.20)], z, G, 0.09, 0.02, 0.012, False)
    for i in range(5):
        y = 0.10 - i * 0.125; box((0.15, 0.062, 0.03), (0, y, z(0, y) + 0.018), mat=black, bev=0.006); box((0.115, 0.034, 0.03), (0, y, z(0, y) + 0.028), mat=cyan, bev=0.004)
    box((0.05, 0.22, 0.05), (0, 1.12, 0.10), mat=dark, bev=0.012); cyl(0.022, 0.14, (0, 1.22, 0.10), (math.pi / 2, 0, 0), steel); sphere(0.028, (0, 1.30, 0.10), hot, 3)
    # Cockpit.
    sphere(1, (0, 0.43, z(0, 0.43) - 0.035), black, 5, None, (0.142, 0.285, 0.105)); sphere(1, (0, 0.43, z(0, 0.43) - 0.02), glass, 5, None, (0.122, 0.255, 0.115))
    for y in (0.34, 0.50): o = tube([(0.128 * math.cos(a), y, z(0, 0.43) - 0.02 + 0.118 * math.sin(a)) for a in [math.pi * t / 12 for t in range(13)]], 0.008, GD); 
    # Engines, fins, intakes, greebles, trim.
    for s in (1, -1):
        x = 0.34 * s
        lathe([(0.0, 0.42), (0.10, 0.40), (0.15, 0.30), (0.165, 0.10), (0.165, 0.0)], 48, (x, -0.52, 0.10), (-math.pi / 2, 0, 0), G)
        lathe([(0.170, 0.05), (0.178, 0.04), (0.178, 0.0), (0.170, -0.01)], 48, (x, -0.52, 0.10), (-math.pi / 2, 0, 0), steel)
        lathe([(0.160, 0.02), (0.168, -0.06), (0.150, -0.17), (0.138, -0.17), (0.145, -0.06), (0.120, 0.05), (0.0, 0.05)], 48, (x, -0.52, 0.10), (-math.pi / 2, 0, 0), dark)
        for k in range(12): a = math.tau * k / 12; box((0.02, 0.10, 0.014), (x + 0.158 * math.cos(a), -0.63, 0.10 + 0.158 * math.sin(a)), (0, -a, 0), steel, 0.004)
        cyl(0.118, 0.02, (x, -0.60, 0.10), (math.pi / 2, 0, 0), hot, 40, 0); lathe([(0.128, 0), (0.118, -0.03)], 40, (x, -0.61, 0.10), (-math.pi / 2, 0, 0), cyan)
        f = plate([(0.70, -0.18), (0.74, -0.18), (0.80, -0.56), (0.70, -0.56)], lambda a, b: 0.0, GD, 0.02, 0.006, 0, False)[0]
        v = [(0, 0.16, 0), (0, -0.20, 0), (0, -0.30, 0.25), (0, -0.16, 0.25)]; vs = [(-0.012, y, h) for _, y, h in v] + [(0.012, y, h) for _, y, h in v]
        bpy.data.objects.remove(f)
        fin = mesh(vs, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "fin", GD); bevel(fin, 0.006, 2); fin.location = (0.68 * s, -0.26, 0.10); fin.rotation_euler = (0, 0.42 * s, 0)
        box((0.013, 0.05, 0.05), (0.79 * s, -0.46, 0.33), (0, 0.42 * s, 0), red, 0.004)
        box((0.16, 0.05, 0.05), (0.36 * s, 0.40, 0.13), (0, 0, -0.9 * s), black, 0.01)
        for k in range(5): box((0.012, 0.13, 0.02), ((0.30 + 0.035 * k) * s, -0.10, z(0.34, -0.1) + 0.012), mat=dark, bev=0.003)
        for k in range(4): box((0.05, 0.018, 0.016), (0.665 * s, -0.10 - 0.07 * k, z(0.665, -0.2) + 0.012), mat=dark, bev=0.003)
        box((0.10, 0.10, 0.025), (0.92 * s, -0.32, z(0.92, -0.32) + 0.006), (0, 0.1 * s, 0.35 * s), dark, 0.008)
        cyl(0.03, 0.03, (0.92 * s, -0.32, z(0.92, -0.32) + 0.018), mat=steel, seg=20)
        tube([(0.13 * s, 0.875, z(0.13, 0.875) - .03), (0.52 * s, 0.33, z(0.52, 0.335) - 0.03), (1.06 * s, -0.035, z(1.06, -0.02) - 0.03), (1.60 * s, -0.40, z(1.6, -0.385) - 0.02)], 0.026, steel)
        sphere(0.022, (1.61 * s, -0.47, z(1.6, -0.47)), hot, 3); tube([(1.60 * s, -0.40, z(1.6, -0.4)), (1.61 * s, -0.55, z(1.6, -0.5))], 0.016, cyan)
        # Wing gun pods.
        cyl(0.032, 0.26, (1.07 * s, -0.02, 0.05), (math.pi / 2, 0, 0), dark); cyl(0.017, 0.12, (1.07 * s, 0.15, 0.05), (math.pi / 2, 0, 0), steel)
    # Stripes painted on the wings.
    st = Mat("stripe", "#2a1c0a", 0.3, 0.4)
    for w0, w1 in ((1.20, 1.25), (1.29, 1.31)): plate([(w0, -0.135 - (w0 - 1.2) * .7), (w1, -0.165 - (w1 - 1.25) * .7), (w1, -0.375), (w0, -0.355)], z, st, 0.012, 0.002, 0.006)
    for o in bpy.context.scene.collection.objects:
        if o.parent is None and o is not root: o.parent = root
    return root


def rock(seed, kind, sub=6):
    r = random.Random(seed); off = Vector((r.random() * 50, r.random() * 50, r.random() * 50))
    dents = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(0.18, 0.55), r.uniform(0.04, 0.13)) for _ in range({"iron": 34, "teal": 12, "orange": 6}[kind])]
    cuts = [(Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(), r.uniform(0.74, 0.9)) for _ in range({"iron": 5, "teal": 13, "orange": 18}[kind])]
    sq = Vector((r.uniform(0.86, 1.08), r.uniform(0.82, 1.0), r.uniform(0.84, 1.04)))

    def build(bm):
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts:
            d = v.co.normalized(); rad = 1.0 + 0.24 * noise.fractal(d * 1.1 + off, 0.9, 2.1, 3)
            for c, lim in cuts:
                k = d.dot(c)
                if k > 0.05 and rad * k > lim: rad = lim / k * 0.88 + rad * 0.12
            for c, size, dep in dents:
                a = d.angle(c) / size
                if a < 1.25: rad += -dep * (1 - a * a) if a < 1 else dep * 0.28 * (1.25 - a) * 4 * (a - 1) * 4
            if kind != "iron":
                rad += 0.055 * noise.fractal(d * 4.3 + off, 0.8, 2.2, 5) + 0.03 * noise.ridged_multi_fractal(d * 3.1 + off, 0.9, 2.1, 5, 1.0, 2.0) - 0.03
            else: rad += 0.016 * noise.fractal(d * 5 + off, 0.8, 2.2, 5)
            v.co = Vector((d.x * sq.x, d.y * sq.y, d.z * sq.z)) * rad
    o = bm_obj(build, "rock", None, True)
    if kind == "iron":
        m = Mat("iron", "#6b7384", 0.92, 0.36); n = m.noise(3.2, 10, 0.62); rust = m.ramp(m.noise(2.3, 12, 0.66, 0.6), [(0.50, 0.0), (0.60, 1.0)])
        c = m.mix(n, "#5c6478", "#aab3c6"); c = m.mix(m.math("MULTIPLY", rust, 0.8), c, "#7a3d1f"); c = m.mix(m.math("MULTIPLY", m.ramp(m.edges(0.05), [(0.02, 0.0), (0.25, 1.0)]), 0.9), c, "#e9efff")
        c = m.mix(1.0, c, m.ramp(m.ao(0.5), [(0.2, "#23263a"), (0.8, "#ffffff")]), "MULTIPLY")
        m.set("Base Color", c); m.set("Metallic", m.math("SUBTRACT", 0.88, m.math("MULTIPLY", rust, 0.7))); m.set("Roughness", m.mix(rust, 0.42, 0.8)); m.bump(m.noise(14, 10, 0.7), 0.35, 0.04)
    else:
        teal = kind == "teal"; m = Mat(kind, "#23212c", 0.05, 0.72)
        vec = m.node("Mapping", {"Vector": m.mix(0.10, m.coord(), m.noise(2.1, 5, 0.6, out="Color"))}).outputs[0]
        ve = m.voronoi(1.55 if teal else 1.9, "DISTANCE_TO_EDGE", vec); mask = m.ramp(m.noise(1.3, 3, vec=m.coord()), [(0.46, 0.0), (0.56, 1.0)] if teal else [(0.30, 0.0), (0.42, 1.0)])
        crack = m.math("MULTIPLY", m.ramp(ve, [(0.0, 1.0), (0.012, 0.95), (0.026, 0.10), (0.07, 0.0)]), mask); halo = m.math("MULTIPLY", m.ramp(ve, [(0.0, 1.0), (0.20, 0.0)]), mask)
        n = m.noise(3.0, 12, 0.66); c = m.mix(n, "#17151f" if teal else "#1d1310", "#575163" if teal else "#6b4a3a"); fine = m.noise(22, 8, 0.7)
        c = m.mix(m.math("MULTIPLY", m.ramp(fine, [(0.55, 0.0), (0.75, 1.0)]), 0.35), c, "#8d859c" if teal else "#a07a62")
        c = m.mix(m.math("MULTIPLY", m.ramp(m.edges(0.045), [(0.02, 0.0), (0.3, 1.0)]), 0.6), c, "#a79fba" if teal else "#c08a66"); c = m.mix(1.0, c, m.ramp(m.ao(0.5), [(0.25, "#121019"), (0.85, "#ffffff")]), "MULTIPLY")
        m.set("Base Color", c)
        core = m.mix(crack, "#00b89a" if teal else "#ff2a00", "#19ffd0" if teal else "#ff8a14")
        m.emit(core, m.math("ADD", m.math("MULTIPLY", crack, 3.0 if teal else 5.0), m.math("MULTIPLY", halo, 0.10 if teal else 0.22)))
        h = m.math("SUBTRACT", m.math("ADD", m.math("MULTIPLY", m.noise(7, 12, 0.7), 1.0), m.math("MULTIPLY", fine, 0.25)), m.math("MULTIPLY", crack, 0.5)); m.bump(h, 0.75, 0.07)
    o.data.materials.append(m.m); return o


def frag(seed, i):
    """A piece of the same teal asteroid, broken open: its own stone outside, a stepped break inside that still glows."""
    r = random.Random(900 + i); o = rock(seed, "teal", 6); me = o.data; s = 1 if i % 2 else -1; off = Vector((i * 7.3, 2.1, 5.7))
    main = Vector((s * r.uniform(.78, .92), -r.uniform(.44, .54), r.uniform(.12, .42))).normalized(); P = [(main, r.uniform(.02, .10)), (Vector((-s * r.uniform(.5, .8), r.uniform(-.1, .5), r.choice([-1, 1]) * r.uniform(.5, .8))).normalized(), r.uniform(.42, .60))]; face = [0.0] * len(me.vertices); deep = [0.0] * len(me.vertices)
    for n, c in P:
        for v in me.vertices:
            k = v.co.dot(n)
            if k < c - .16: continue
            q = v.co - n * k; w = noise.voronoi(q * 2.7 + off); lim = c + .20 * (noise.cell(w[1][0] * 5.3 + off) - .5) + .10 * (w[0][0] - .3) + .05 * noise.fractal(q * 4 + off, .9, 2.1, 4)
            if k > lim: v.co = q + n * lim; face[v.index] = 1.0; deep[v.index] = max(0, 1 - q.length / .98) if n is main else .12
    for n, L in (("face", face), ("deep", deep)): me.attributes.new(n, "FLOAT", "POINT").data.foreach_set("value", L)
    m = Mat("break", "#1c2a30", 0, .5); f = m.node("Attribute", attribute_name="deep").outputs["Fac"]; n1 = m.noise(3.2, 8, .6); g = m.math("ADD", f, m.math("MULTIPLY", m.math("SUBTRACT", n1, .5), .55))
    m.set("Base Color", m.mix(m.noise(5, 9, .65), "#221f2c", "#7a7288")); col = m.ramp(g, [(.26, "#03241f"), (.46, "#04a088"), (.70, "#10f0c4"), (1.0, "#8affe2")]); m.emit(col, m.math("MULTIPLY", m.ramp(g, [(.24, .02), (.44, .40), (.72, 1.0), (1.0, 1.0)]), 1.25)); m.bump(m.noise(9, 10, .7), .8, .06)
    me.materials.append(m.m)
    for p in me.polygons:
        if sum(face[k] for k in p.vertices) >= 2: p.material_index = 1; p.use_smooth = False
    return o
def gem(i):
    """Teal crystal with real faces: a six-sided column cut to a point, one, two or three together."""
    r = random.Random(70 + i); root = empty(rot=(r.uniform(-.25, .25), r.uniform(.15, .5), r.uniform(0, 6)))
    m = Mat("gem", "#12aeb2", 0, .10, Coat_Weight=1, IOR=1.7); L = m.node("LayerWeight", {"Blend": .35}).outputs["Facing"]; m.set("Base Color", m.mix(L, "#059fb0", "#8ffcf2")); e = m.edges(.035, 6); m.emit(m.mix(e, "#04b8b4", "#e6fffb"), m.math("ADD", .24, m.math("MULTIPLY", m.ramp(e, [(.05, 0), (.3, 1)]), 1.1)))
    for j, (x, h, w, tl, yaw) in enumerate([[(0, 1.0, .34, 0, 0)], [(-.10, 1.0, .29, -.06, 0), (.34, .56, .20, .46, 1)], [(0, .86, .42, 0, 0)], [(0, 1.0, .25, 0, 0), (-.34, .62, .19, -.48, 1), (.30, .48, .17, .52, 2)]][i]):
        n = 6; q = lambda z, k: [(w * k * r.uniform(.92, 1.08) * math.cos(math.tau * a / n + yaw), w * k * r.uniform(.92, 1.08) * math.sin(math.tau * a / n + yaw), z(a)) for a in range(n)]; tip = (w * .22, -w * .15, h); a0 = q(lambda a: h * (.52 + .10 * math.sin(a * 2.3 + i)), 1.0); a1 = q(lambda a: -h * .55, .80); end = (0, 0, -h * .92)
        f = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)] + [(1 + k, 1 + n + k, 1 + n + (k + 1) % n, 1 + (k + 1) % n) for k in range(n)] + [(1 + 2 * n, 1 + n + (k + 1) % n, 1 + n + k) for k in range(n)]; o = mesh([tip] + a0 + a1 + [end], f, "gem", m, parent=root); o.location.x = x; o.rotation_euler = (0, tl, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); bevel(o, .014, 1)
def scene(samples=40, ex=0.15, view="AgX", k=1.0): reset(samples, view, exposure=ex); lights(k)


def ship_cam(scale=3.5): camera((0, -10 * math.cos(CAM_PITCH), 10 * math.sin(CAM_PITCH)), (0, -0.0, 0.08), ortho=scale, up="Y")


if __name__ == "__main__":
    if want("ship"):
        scene(48, 0.42); r = ship(); ship_cam(); render("swerve/ship.webp", 840, 480)
        for nm, bank, yaw in (("ship-l", -0.42, 0.10), ("ship-r", 0.42, -0.10)):
            r.rotation_euler = (0.0, bank, yaw); render(f"swerve/{nm}.webp", 840, 600)
    if want("front"):
        scene(48, 0.42); r = ship(); r.rotation_euler = (0.0, 0.28, 0.0); camera((2.2, 9, 3.2), (0, 0.1, 0.05), ortho=3.6, up="Y"); area((2, 8, 3), (0, 0, 0), 500, 5, "#fff0dc"); render("swerve/ship-front.webp", 900, 560, crop=True)
        r.rotation_euler = (0.0, -0.55, 0.0); bpy.data.objects.remove(bpy.context.scene.camera); camera((-6.5, -6.5, 3.6), (0, 0, 0), ortho=3.9, up="Y"); render("swerve/ship-side.webp", 800, 800, crop=True)
    if want("wreck"):
        # The ship in three big pieces, each on its own sprite (the loss), and the pilot's pod.
        scene(40, 0.42); r = ship(); ship_cam(2.6); bpy.context.view_layer.update()
        ob = [o for o in bpy.context.scene.collection.objects if o.type in ("MESH", "CURVE")]
        cx = {o: sum((o.matrix_world @ Vector(c)).x for c in o.bound_box) / 8 for o in ob}
        for nm, test, rot in (("wing-l", lambda x: x < -0.52, (0.25, 0.35, 0.55)), ("wing-r", lambda x: x > 0.52, (0.15, -0.30, -0.75)), ("core", lambda x: abs(x) <= 0.52, (0.25, 0.55, -0.35))):
            for o in ob: o.hide_render = not test(cx[o]) or (nm != "core" and o.name.startswith("tube"))
            r.rotation_euler = rot; r.location = (0, 0, 0); bpy.context.view_layer.update()
            c = sum((o.matrix_world @ Vector(o.bound_box[0]) for o in ob if not o.hide_render), Vector()) / sum(not o.hide_render for o in ob); r.location = -c
            render(f"swerve/{nm}.webp", 700, 700, crop=True)
    if want("pod"):
        scene(40, 0.42); G = gold(); st = Mat("st", "#9aa3b8", 0.9, 0.3); gl = Mat("gl", "#0b1d2c", 0.1, 0.05, Coat_Weight=1.0).emit("#1a9fd0", 1.2); hot = Mat("hot", "#bff6ff").emit("#66e6ff", 6); dk = Mat("dk", "#1a1c28", 0.6, 0.4)
        r = empty(); lathe([(0, 0.62), (0.16, 0.58), (0.30, 0.42), (0.36, 0.15), (0.36, -0.25), (0.30, -0.42), (0.0, -0.42)], 48, (0, 0, 0), (-math.pi / 2, 0, 0), G, r); lathe([(0.375, 0.05), (0.385, 0.03), (0.385, -0.05), (0.375, -0.07)], 48, (0, 0, 0), (-math.pi / 2, 0, 0), st, r)
        sphere(1, (0, 0.18, 0.22), gl, 5, r, (0.2, 0.3, 0.17)); lathe([(0.22, 0.0), (0.27, -0.14), (0.25, -0.14), (0.2, 0.0), (0, 0)], 40, (0, -0.42, 0), (-math.pi / 2, 0, 0), dk, r); cyl(0.19, 0.02, (0, -0.47, 0), (math.pi / 2, 0, 0), hot, 32, 0, parent=r)
        for a in (0.5, 2.6, 4.7): box((0.03, 0.3, 0.16), (0.40 * math.cos(a), -0.25, 0.40 * math.sin(a)), (0, -a + math.pi / 2, 0), dk, 0.008, parent=r)
        r.rotation_euler = (0.2, 0.35, -0.5); camera((0, -10 * math.cos(CAM_PITCH), 10 * math.sin(CAM_PITCH)), (0, 0, 0), ortho=1.7); render("swerve/pod.webp", 400, 400, crop=True)
    if want("shards"):
        # Cyan crystals (what a broken teal rock leaves) and broken rock with a bright cut face.
        for i in range(4):
            scene(40, 0, "Standard", 0.45); r = random.Random(40 + i); m = Mat("cr", "#10cfc4", 0.0, 0.08, Transmission_Weight=0.35, IOR=1.6, Coat_Weight=1.0); m.emit("#00a89c", 0.35)
            n = 5 + i % 2; h = 1.0; w = r.uniform(0.3, 0.45); v = [(0, 0, h), (0, 0, -h * r.uniform(0.5, 0.8))]; b = [(w * math.cos(math.tau * k / n), w * math.sin(math.tau * k / n), r.uniform(0.15, 0.45)) for k in range(n)]; c = [(w * 0.9 * math.cos(math.tau * k / n), w * 0.9 * math.sin(math.tau * k / n), r.uniform(-0.3, -0.05)) for k in range(n)]
            f = [(0, 2 + k, 2 + (k + 1) % n) for k in range(n)] + [(2 + k, 2 + n + k, 2 + n + (k + 1) % n, 2 + (k + 1) % n) for k in range(n)] + [(1, 2 + n + (k + 1) % n, 2 + n + k) for k in range(n)]
            o = mesh(v + b + c, f, "cr", m); o.rotation_euler = (r.uniform(-.5, .5), r.uniform(0.3, 1.2), r.uniform(0, 6)); camera((0, -8, 5.8), (0, 0, 0), ortho=2.3); render(f"swerve/shard{i}.webp", 200, 200, crop=True)
        for i in range(4):
            scene(32, 0, "Standard", 0.42); o = rock(50 + i, "teal", 5); glowm = Mat("face", "#123c3c", 0, 0.45); nz = glowm.noise(2.2, 9, 0.66, 1.6); gv = glowm.ramp(nz, [(0.40, 0.03), (0.475, 0.16), (0.50, 1.0), (0.525, 0.16), (0.62, 0.05)]); glowm.set("Base Color", glowm.mix(glowm.noise(6, 10, 0.7), "#0c2f33", "#2c8a86")); glowm.emit("#0fe6c0", glowm.math("MULTIPLY", gv, 1.0)); glowm.bump(glowm.noise(5, 12, 0.75, 0.8), 1.0, 0.12); o.data.materials.append(glowm.m)
            r = random.Random(i); bm = bmesh.new(); bm.from_mesh(o.data)
            for k in range(2):
                nn = Vector((r.uniform(-1, 1), -0.8, r.uniform(-0.3, 0.7))).normalized(); g = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=nn * 0.08 * (k + 1), plane_no=nn if k == 0 else Vector((r.uniform(-1, 1), 0.2, 1)), clear_outer=True)
                e = [x for x in g["geom_cut"] if isinstance(x, bmesh.types.BMEdge)]; ff = bmesh.ops.contextual_create(bm, geom=e)["faces"]
                for x in ff: x.material_index = 1; x.smooth = False
            bm.to_mesh(o.data); bm.free(); camera((0, -8, 5.8), (0, 0, 0), ortho=2.4); render(f"swerve/chunk{i}.webp", 320, 320, crop=True)
    for i in range(4):
        if want(f"frag{i}"): scene(32); frag([3, 11, 27, 41][i], i); camera((0, -6 * math.cos(CAM_PITCH), 6 * math.sin(CAM_PITCH)), (0, 0, 0), ortho=2.75, up="Y"); render(f"swerve/frag{i}.webp", 440, 440, crop=True)
        if want(f"gem{i}"): scene(40, .75, k=1.3); gem(i); camera((0, -8, 5.8), (0, 0, 0), ortho=2.4); render(f"swerve/gem{i}.webp", 320, 320, crop=True)
    if want("planet"):
        reset(64, "Standard"); world("#2a1850", 0.22); sun((-0.75, -0.45, 0.55), 3.1, "#ffe9d0", 1); m = Mat("pl", "#c79be0", 0, 0.8); co = m.coord(); sep = m.node("SeparateXYZ"); m.l.new(co, sep.inputs[0])
        warp = m.math("MULTIPLY", m.math("SUBTRACT", m.noise(2.2, 8, 0.6, 1.2), 0.5), 0.20); zz = m.math("ADD", sep.outputs["Z"], warp); cb = m.node("CombineXYZ"); m.l.new(zz, cb.inputs[2]); band = m.noise(3.6, 6, 0.62, vec=cb.outputs[0])
        c = m.ramp(band, [(0.28, "#6b3f9e"), (0.40, "#a56bc9"), (0.48, "#e2b4e8"), (0.55, "#b277cf"), (0.64, "#f3d3ea"), (0.76, "#8a55b5")]); m.set("Base Color", m.mix(m.math("MULTIPLY", m.noise(9, 8, 0.7, 2.0), 0.35), c, "#fff0fa"))
        root = empty(rot=(0.42, -0.36, 0)); sphere(1, (0, 0, 0), m, 6, root)
        rg = Mat("ring", "#d9b7e8", 0, 0.9); co = rg.coord(); ln = rg.node("VectorMath", operation="LENGTH"); rg.l.new(co, ln.inputs[0]); cv = rg.node("CombineXYZ"); rg.l.new(ln.outputs["Value"], cv.inputs[0]); nn = rg.noise(9, 6, 0.75, vec=cv.outputs[0])
        rg.set("Base Color", rg.ramp(nn, [(0.3, "#8f6bb8"), (0.5, "#e6c8ee"), (0.7, "#fff1f6")])); fade = rg.ramp(rg.node("MapRange", {0: ln.outputs["Value"], 1: 1.28, 2: 2.25}).outputs[0], [(0.0, 0.0), (0.05, 0.75), (0.42, 0.9), (0.50, 0.12), (0.56, 0.75), (0.92, 0.5), (1.0, 0.0)]); rg.set("Alpha", rg.math("MULTIPLY", fade, rg.ramp(nn, [(0.3, 0.25), (0.6, 1.0)])))
        n = 160; v = [(rr * math.cos(math.tau * k / n), rr * math.sin(math.tau * k / n), 0) for rr in (1.28, 1.6, 1.95, 2.25) for k in range(n)]; f = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(3) for k in range(n)]; mesh(v, f, "ring", rg, True, root)
        camera((0, -10, 1.2), (0, 0, 0), ortho=4.8, up="Y"); render("swerve/planet.webp", 1100, 700, crop=True)
    for i, (k, s) in enumerate([("teal", 3), ("teal", 11), ("teal", 27), ("iron", 5), ("iron", 19), ("orange", 8)]):
        n = f"{k}{[0, 1, 2, 0, 1, 0][i]}"
        if not want(n): continue
        scene(40); rock(s, k); camera((0, -6 * math.cos(CAM_PITCH), 6 * math.sin(CAM_PITCH)), (0, 0, 0), ortho=2.75, up="Y"); render(f"swerve/{n}.webp", 520, 520, crop=True)
