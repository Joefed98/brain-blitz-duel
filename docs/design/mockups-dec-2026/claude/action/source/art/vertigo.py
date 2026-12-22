"""Vertigo's world, modelled here: floating islands, the gate and its portcullis, the paving, kerbs, sound and crumbling tiles, the sliding platform, the metal ball, and single trees to plant.
   python art/vertigo.py <part…>     parts: trees isle0 isle1 isle2 isle3 gate grille slab weak0 weak1 plat kerb paving ball
Writes ../assets/vertigo/. One unit is one course unit (a deck is two wide, the ball 0.6 across)."""
import sys; ARG = sys.argv[1:]; sys.argv = sys.argv[:1]
from lib import *
import numpy as np, bastion as B, foliage as FO
B.OUT = ASSETS / "vertigo"; B.OUT.mkdir(parents=True, exist_ok=True); V3 = Vector

def grid_isle(seed, R=1.0, deep=1.25, nu=190, nv=130, hill=.10, flat=.0):
    """A floating island: a rolling top, a broken cliff and a hanging root of rock."""
    o = V3((seed * 17.3, seed * 5.1, seed * 9.7)); N = lambda p, k: noise.noise(p * k + o); V, F = [], []
    for j in range(nv):
        t = j / (nv - 1)
        for i in range(nu):
            a = math.tau * i / nu; d = V3((math.cos(a), math.sin(a), 0)); rim = R * (1 + .20 * N(d, 1.3) + .10 * N(d, 3.1) + .05 * N(d, 7))
            if t < .42: q = t / .42; r = rim * q ** .8; z = hill * R * (1 - q ** 2) * (.6 + N(d * r, 1.6 / R) * 1.2) * (1 - flat) - .05 * R * q ** 6 + .015 * R * N(d * r, 6 / R); p = d * r + V3((0, 0, z))
            else:
                q = (t - .42) / .58; led = .5 + .5 * math.sin(q * 17 + 3 * N(d, 2.2)); prof = max(0.0, 1 - q) ** (.62 + .3 * N(d, 1.1)) * (1 - .07 * led * (1 - q)); r = rim * max(.0, prof); z = -.05 * R - deep * R * (q ** 1.12) * (1 + .30 * N(d * (1 - q * .4), 1.9)); p = d * r + V3((0, 0, z))
                p2 = p * (1 / R); p += V3((d.x, d.y, -.35)) * R * (.085 * noise.ridged_multi_fractal(p2 * 2.3 + o, 1, 2.1, 4, 1, 2) - .07 + .03 * noise.noise(p2 * 11 + o)) * min(1, q * 7) * (1 - q * .55)
            V.append(p)
    for j in range(nv - 1):
        for i in range(nu): k = (i + 1) % nu; F.append((j * nu + i, (j + 1) * nu + i, (j + 1) * nu + k, j * nu + k))
    return mesh(V, F, f"isle", None, True)
def isle_mat(R):
    m = Mat("isle", "#888888", 0, .95); g = m.node("NewGeometry"); nz = m.node("SeparateXYZ", {0: g.outputs["Normal"]}).outputs[2]; P = m.coord("Object"); z = m.node("SeparateXYZ", {0: P}).outputs[2]; k = 1 / R
    n1 = m.noise(2.4 * k, 9, .6); n2 = m.noise(9 * k, 8, .6); fine = m.noise(38 * k, 5, .65)
    turf = m.ramp(m.math("ADD", m.math("MULTIPLY", n1, .6), m.math("MULTIPLY", fine, .4)), [(.30, "#2f6420"), (.46, "#4d8f2b"), (.58, "#74ad38"), (.72, "#a9c653")])
    band = m.node("TexWave", {"Vector": P, "Scale": 2.6 * k, "Distortion": 5.0, "Detail": 5, "Detail Scale": 1.4}, bands_direction="Z").outputs[1]; rock = m.ramp(m.math("ADD", m.math("MULTIPLY", band, .45), m.math("MULTIPLY", n2, .55)), [(.25, "#544a48"), (.42, "#7f7066"), (.58, "#a8927a"), (.78, "#d2ba96")])
    cav = m.ramp(m.ao(.28 * R, 8), [(.15, "#4a4550"), (.75, "#ffffff")]); rock = m.mix(1, rock, cav, "MULTIPLY"); moss = m.ramp(m.math("ADD", nz, m.math("MULTIPLY", m.math("SUBTRACT", n2, .5), 1.1)), [(.10, 0), (.34, 1)]); rock = m.mix(m.math("MULTIPLY", moss, .75), rock, "#5b8a33")
    edge = m.ramp(m.math("ADD", m.math("MULTIPLY", z, k * 7), m.math("MULTIPLY", m.math("SUBTRACT", n2, .5), 1.4)), [(.0, 0), (.0001, 0), (.001, 0)]); del edge
    lip = m.math("ADD", m.math("MULTIPLY", z, 6.5 * k), m.math("MULTIPLY", m.math("SUBTRACT", m.noise(16 * k, 4), .45), 2.6)); on = m.ramp(m.math("ADD", lip, 1.25), [(.48, 0), (.58, 1)]); m.set("Base Color", m.mix(on, rock, m.mix(1, turf, m.ramp(m.ao(.2 * R, 6), [(.2, "#7f9a86"), (.8, "#ffffff")]), "MULTIPLY"))); return m
SAND = lambda n="sand": B.stone_mat(n, "#b7a88f", "#dccfb4", "#857866")
def gate():
    L = []; R0, R1, dep, foot = 2.05, 2.72, .95, 1.25; blocks = []; n = 15
    for sx in (-1, 1):
        for i in range(3): blocks.append(((sx * (R0 + R1) / 2, 0, .06 + (i + .5) * foot / 3), (R1 - R0 + (.12 if i == 0 else 0), dep + (.14 if i == 0 else 0), foot / 3 - .02), 0))
        blocks.append(((sx * (R0 + R1) / 2, 0, foot + .11), (R1 - R0 + .22, dep + .22, .16), 0))
    for i in range(n):
        if i == n // 2: continue
        a = math.pi * (i + .5) / n; r = (R0 + R1) / 2; blocks.append(((r * math.cos(a), 0, foot + .20 + r * math.sin(a)), (math.pi * (R1 - .06) / n - .012, dep * (.96 if i % 2 else 1.0), R1 - R0), Matrix.Rotation(math.pi / 2 - a, 4, "Y")))
    blocks.append(((0, 0, foot + .24 + (R0 + R1) / 2), (.66, dep + .16, .92), 0)); st = B.stones(blocks, SAND(), 4, 5, .020); L.append(st)
    gold = Mat("gold", "#ffb52e", 1, .28); bronze = Mat("bronze", "#8a5a2c", 1, .38); lamp = Mat("lamp", "#ffe2a0"); lamp.emit("#ffd27a", 4)
    P = [(14, 2), (5, 14), (11, 14), (9, 22), (19, 9), (13, 9)]; s = .034; f = lambda y: [((x - 12) * s, y, foot + .24 + (R0 + R1) / 2 + (12 - z) * s) for x, z in P]
    for y0, y1 in ((-dep / 2 - .16, -dep / 2 - .06), (dep / 2 + .06, dep / 2 + .16)): v = f(y0) + f(y1); L.append(bevel(mesh(v, [tuple(range(6)), tuple(range(11, 5, -1))] + [(i, i + 6, (i + 1) % 6 + 6, (i + 1) % 6) for i in range(6)], "bolt", gold), .012))
    for i in range(1, 14): # the gate's own lights, let into both faces
        if i == 7: continue
        a = math.pi * i / 14; r = R0 + .13
        for y in (-dep / 2 - .02, dep / 2 + .02): L.append(cyl(.085, .10, (r * math.cos(a), y, foot + .20 + r * math.sin(a)), (math.pi / 2, 0, 0), bronze, 20, .012)); L.append(cyl(.060, .13, (r * math.cos(a), y, foot + .20 + r * math.sin(a)), (math.pi / 2, 0, 0), lamp, 16, .012))
    for sx in (-1, 1): # braziers on the shoulders
        x = sx * 2.92; L.append(cyl(.10, .9, (x, -.2, .45), mat=bronze, seg=16, bev=.02)); L.append(lathe([(.08, 0), (.16, .05), (.30, .22), (.33, .34), (.29, .34), (.24, .22), (.0, .14)], 28, (x, -.2, .88), mat=bronze)); L.append(cyl(.24, .05, (x, -.2, 1.15), mat=lamp, seg=24, bev=0))
    return L
def grille():
    b = Mat("iron", "#3a3f4a", .9, .42); e = b.edges(.02, 4); b.set("Base Color", b.mix(b.math("MULTIPLY", e, 5, True), "#343944", "#a9b0ba")); br = Mat("bronze", "#8a5a2c", 1, .35); L = []
    for i in range(-4, 5): x = i * .44; h = 1.25 + math.sqrt(max(0, 2.02 ** 2 - x * x)) ; L += [box((.10, .10, h), (x, 0, h / 2 + .14), mat=b, bev=.02), cyl(.07, .20, (x, 0, .06), (math.pi, 0, 0), b, 8, .004, r2=.004)]
    for z in (.55, 1.25, 1.95, 2.6): w = 2.02 if z < 1.25 else math.sqrt(max(0, 2.02 ** 2 - (z - 1.25) ** 2)); L.append(box((2 * w, .13, .11), (0, 0, z), mat=b, bev=.02)); L += [cyl(.055, .18, (i * .44, 0, z), (math.pi / 2, 0, 0), br, 12, .01) for i in range(-4, 5) if abs(i * .44) < w]
    return L
def slab():   # a sound tile: pale dressed stone with a carved leaf
    m = B.stone_mat("pale", "#c9c0ab", "#ece4cf", "#94896f"); L = [B.stones([((0, 0, -.09), (.98, .98, .18), 0)], m, 9, 14, .010)]; c = Mat("carve", "#79a24a", 0, .8)
    for i in range(4): a = i * math.pi / 2 + .785; L.append(bevel(mesh([(0, .06, .004), (.07, .19, .004), (0, .36, .004), (-.07, .19, .004), (0, .06, -.02), (.07, .19, -.02), (0, .36, -.02), (-.07, .19, -.02)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "leaf", c), .008)); L[-1].rotation_euler = (0, 0, a)
    return L
def weak(seed):   # a crumbling tile: rust-red, split right through, pieces already sagging
    r = random.Random(seed); m = B.stone_mat("rust", "#b4532e", "#e0834a", "#6e2f20"); dk = Mat("deep", "#2a1210", 0, .9); pts = [(r.uniform(-.42, .42), r.uniform(-.42, .42)) for _ in range(9)]; L = []
    def clip(poly, a, b):   # keep the side nearer a than b, drawn in from the joint
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; nx, ny = b[0] - a[0], b[1] - a[1]; l = math.hypot(nx, ny); nx, ny = nx / l, ny / l; f = lambda p: (p[0] - mx) * nx + (p[1] - my) * ny + .017; out = []
        for i in range(len(poly)):
            p, q = poly[i], poly[(i + 1) % len(poly)]; fp, fq = f(p), f(q)
            if fp <= 0: out.append(p)
            if fp * fq < 0: t = fp / (fp - fq); out.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
        return out
    for i, a in enumerate(pts):
        poly = [(-.49, -.49), (.49, -.49), (.49, .49), (-.49, .49)]
        for j, b in enumerate(pts):
            if i != j and len(poly) > 2: poly = clip(poly, a, b)
        if len(poly) < 3: continue
        n = len(poly); th = .11 + .07 * r.random(); v = [(x, y, 0) for x, y in poly] + [(x * .96, y * .96, -th) for x, y in poly]; o = mesh(v, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(k, k + n, (k + 1) % n + n, (k + 1) % n) for k in range(n)], "shard", m); cx, cy = sum(p[0] for p in poly) / n, sum(p[1] for p in poly) / n
        o.data.transform(Matrix.Translation((-cx, -cy, 0))); o.location = (cx, cy, -r.random() ** 2 * .07); o.rotation_euler = (r.uniform(-.07, .07), r.uniform(-.07, .07), 0); bevel(o, .012); o.data.attributes.new("tone", "FLOAT", "POINT").data.foreach_set("value", [r.random()] * (2 * n)); L.append(o)
    return L
def plat():   # the sliding platform: teal steel and brass, a ring of blue light under it; long side along the road
    t = Mat("teal", "#0f6f78", .55, .30); e = t.edges(.03, 4); t.set("Base Color", t.mix(t.math("MULTIPLY", e, 6, True), "#0f6f78", "#8fd6d2")); br = Mat("brass", "#d79a3a", 1, .26); dk = Mat("dk", "#152a33", .6, .4); gl = Mat("lamp", "#8ff0ff"); gl.emit("#5fe6ff", 4); L = [box((1.0, 1.0, .10), (0, 0, -.05), mat=t, bev=.02), box((.92, .92, .10), (0, 0, -.14), mat=dk, bev=.02)]
    L += [box((1.02, .035, .13), (0, s * .5, -.05), mat=br, bev=.01) for s in (-1, 1)] + [box((.05, 1.02, .13), (s * .5, 0, -.05), mat=br, bev=.01) for s in (-1, 1)]; L += [box((.80, .012, .012), (0, y, .004), mat=dk, bev=0) for y in (-.3, -.1, .1, .3)]
    L += [box((.03, .80, .014), (s * .40, 0, .004), mat=gl, bev=0) for s in (-1, 1)]; L += [cyl(.13, .10, (sx * .30, sy * .33, -.22), mat=br, seg=24, bev=.02) for sx in (-1, 1) for sy in (-1, 1)] + [cyl(.10, .05, (sx * .30, sy * .33, -.28), mat=gl, seg=24, bev=0) for sx in (-1, 1) for sy in (-1, 1)]; return L
def kerb(): return [B.stones([((0, i * .5 - .75, .0), (.13, .485, .20), 0) for i in range(4)], SAND("kerb"), 12, 5, .010)]
def paving(n=1024):
    """Two units of road wide, four long, seamless along it: hewn setts in running bond with moss between; baked to a flat map."""
    r = random.Random(6); L = []; y = 0; rows = []
    while y < 3.99: h = min(4 - y, r.choice([.36, .44, .5])); h = 4 - y if 4 - y - h < .3 else h; rows.append((y, h)); y += h
    for j, (y, h) in enumerate(rows):
        x = -1.0 - r.random() * .4
        while x < 1.0: w = r.uniform(.42, .72); L.append(((x + w / 2, y + h / 2 - 2, -.05 + r.uniform(-.012, .012)), (w - .035, h - .035, .10), r.uniform(-.012, .012))); x += w
    m = B.stone_mat("sett", "#a89a83", "#d6c8ad", "#7b6f5e"); st = B.stones(L, m, 21, 6, .010); hi = [st]
    for s in (-4, 4): o = bpy.data.objects.new("st", st.data); bpy.context.collection.objects.link(o); o.location = (0, s, 0); hi.append(o)
    g = Mat("moss", "#4f7a2c", 0, .95); g.set("Base Color", g.ramp(g.noise(14, 6), [(.3, "#33541d"), (.6, "#6f9a35"), (.8, "#93b84a")])); b = bm_obj(lambda bm: bmesh.ops.create_grid(bm, x_segments=200, y_segments=400, size=1), "moss", g); b.scale = (1.2, 2.4, 1); b.location = (0, 0, -.018); 
    for v in b.data.vertices: q = V3((v.co.x * 1.2, v.co.y * 2.4, 0)); v.co.z = .012 * noise.noise(q * 9)
    hi.append(b); low = mesh([(-1, -2, .06), (1, -2, .06), (1, 2, .06), (-1, 2, .06)], [(0, 1, 2, 3)], "low"); low.data.uv_layers.new(name="uv"); [low.data.uv_layers[0].data.__getitem__(i).__setattr__("uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; lm = Mat("low"); low.data.materials.append(lm.m); s = bpy.context.scene; s.cycles.use_denoising = False
    def go(kind, nm, samples):
        im = bpy.data.images.new(nm, n, 2 * n, alpha=False); im.colorspace_settings.name = "sRGB" if nm == "c" else "Non-Color"; i = lm.n.get("I") or lm.n.new("ShaderNodeTexImage"); i.name = "I"; i.image = im; lm.n.active = i; s.cycles.samples = samples
        bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in hi]; low.select_set(True); bpy.context.view_layer.objects.active = low; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.02, max_ray_distance=.4, margin=2); return np.array(im.pixels[:], np.float32).reshape(2 * n, n, 4)[::-1]
    nor = go("NORMAL", "n", 1); ao = go("AO", "a", 12)
    for m_ in {sl.material for o in hi for sl in o.material_slots}:
        t = m_.node_tree; k = t.nodes["Principled BSDF"].inputs["Base Color"]; e = t.nodes.new("ShaderNodeEmission"); t.links.new(k.links[0].from_socket, e.inputs[0]); t.links.new(e.outputs[0], t.nodes["Material Output"].inputs[0])
    c = go("EMIT", "c", 4); c = c[..., :3] * (.45 + .55 * ao[..., :1]); sv = lambda a, f, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(B.OUT / f, "WEBP", quality=q); sv(c, "paving-c.webp", 90); sv(nor[..., :3], "paving-n.webp", 92); print("wrote paving")
def ball():
    """The hero: a polished steel ball, turned grooves round it, amber set into the two outer ones and a bolt on each cap. It rolls about x."""
    R = .30; ch = Mat("chrome", "#ffffff", 1, .04); gr = Mat("groove", "#23262e", 1, .3); am = Mat("seam", "#ffb02a"); am.emit("#ffa21a", 4); gd = Mat("gold", "#ffb52e", 1, .2)
    def band(a0, a1, r, mat): L = [(r * math.cos(a0 + (a1 - a0) * i / 24), r * math.sin(a0 + (a1 - a0) * i / 24)) for i in range(25)]; return lathe(L, 128, rot=(0, math.pi / 2, 0), mat=mat, sharp=80)
    E = [-math.pi / 2, -.74, -.69, -.10, -.055, .055, .10, .69, .74, math.pi / 2]; O = []
    for i in range(9): hole = i % 2 == 1; O.append(band(E[i] + (0 if hole else .004), E[i + 1] - (0 if hole else .004), R - (.007 if hole else 0), (am if i in (1, 7) else gr) if hole else ch))
    for i in range(1, 9): O.append(lathe([(R * math.cos(E[i]), R * math.sin(E[i])), ((R - .009) * math.cos(E[i]), (R - .009) * math.sin(E[i]))], 128, rot=(0, math.pi / 2, 0), mat=gr))
    P = [(14, 2), (5, 14), (11, 14), (9, 22), (19, 9), (13, 9)]; s = .0085
    for sx in (-1, 1): v = [(sx * x, (p[0] - 12) * s * sx, (12 - p[1]) * s) for x in (R * .93, R * 1.012) for p in P]; O.append(mesh(v, [tuple(range(6)), tuple(range(11, 5, -1))] + [(i, i + 6, (i + 1) % 6 + 6, (i + 1) % 6) for i in range(6)], "bolt", gd))
    for k in range(6): a = k * math.pi / 3; O.append(cyl(.016, .012, (0, (R - .002) * math.cos(a), (R - .002) * math.sin(a)), (a - math.pi / 2, 0, 0), gd, 16, .002))   # studs in the middle band: they show it turning
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in O]; bpy.ops.export_scene.gltf(filepath=str(B.OUT / "ball.glb"), use_selection=True, export_format="GLB", export_yup=True, export_apply=True); print("wrote ball")
def trees():
    J = lambda P: tuple(np.concatenate([p[i] for p in P]) for i in range(3)); tuft = lambda h, w: J([FO.quad(np.array([-math.cos(a) * w / 2, -math.sin(a) * w / 2, 0]), np.array([math.cos(a) * w, math.sin(a) * w, 0]), np.array([0, 0, h]), np.array([0, 0, 1.0])) for a in (0, 1.05, 2.1)]); D = {}
    for n, L in (("pine", [J(FO.pine(s)) for s in range(3)]), ("oak", [J(FO.oak(s)) for s in range(3)]), ("bush", [J(FO.oak(s, small=True)) for s in range(3)]), ("tuft", [tuft(.8, .85)])):
        for i, (v, u, nn) in enumerate(L): np.concatenate([v, nn, u], 1).astype(np.float32).tofile(B.OUT / f"{n}{i}.bin"); D[f"{n}{i}"] = len(v)
    print("wrote trees", D)
SIZES = dict(isle0=1536, isle1=1024, isle2=1024, isle3=1024, gate=1536, grille=512, slab=512, weak0=512, weak1=512, plat=768, kerb=512)
for n in ARG:
    if n == "trees": trees(); continue
    reset(6, "Standard", "None"); world("#ffffff", 1)
    if n == "paving": paving(); continue
    if n == "ball": ball(); continue
    if n.startswith("isle"): i = int(n[4]); R = [6, 5, 4, 3][i]; o = grid_isle(i + 2, R, [1.05, 1.5, 1.2, 1.7][i], hill=[.07, .16, .13, .22][i]); o.data.materials.append(isle_mat(R).m); L = [o]
    else: L = {"gate": gate, "grille": grille, "slab": slab, "weak0": lambda: weak(3), "weak1": lambda: weak(8), "plat": plat, "kerb": kerb}[n]()
    B.SIZE[n] = SIZES[n]; bpy.context.view_layer.update(); B.bake(n, L)
