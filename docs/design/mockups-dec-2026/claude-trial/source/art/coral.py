"""Coral Pop's kit: glass bubbles with today's emblems in relief, chests, corals, roots, launcher, fish."""
from lib import *
import random
import numpy as np
from mathutils import Matrix, Vector
HUE = {"crab": ("#5e0010", "#e01030", "#ff5a62", "#ffb0a0", "#7a0018"), "starfish": ("#8a4a00", "#ffae00", "#ffd62a", "#fff6a8", "#a04a00"), "fish": ("#00452c", "#04b868", "#3cec94", "#c2ffd4", "#005c38"), "jellyfish": ("#04206e", "#1468f0", "#48a4ff", "#c0e8ff", "#062a96"), "shell": ("#3c0a74", "#9a34ea", "#c878ff", "#f2d0ff", "#520c9c")}
def stage(ortho, sm=64):
    reset(sm, "Standard", "None", 0.0); world_gradient("#c8f0ff", "#4a8fc4", "#0a3a6a", 0.75); area((-3.6, 4.6, 6.4), (0, 0, 0), 640, 2.4, "#ffffff"); area((3.0, -5.5, 2.2), (0, 0, 0), 90, 3, "#9fe8ff"); [setattr(o.data, "shape", "DISK") for o in bpy.data.objects if o.type == "LIGHT"]; camera((0, 0, 10), (0, 0, 0), ortho=ortho); bpy.context.scene.camera.rotation_mode = "QUATERNION"; bpy.context.scene.camera.rotation_quaternion = (1, 0, 0, 0)
def shellball(kind, glassy=0.0):
    d, m, l, h, _ = HUE[kind]; M = Mat("ball", m, 0, .12, Coat_Weight=1.0, Coat_Roughness=.03); g = M.node("NewGeometry"); sx = M.node("SeparateXYZ", {0: g.outputs["Normal"]}); up = M.math("MULTIPLY_ADD", sx.outputs[1], -.5); up.node.inputs[2].default_value = .5; z = sx.outputs[2]
    c = M.ramp(M.math("ADD", M.math("MULTIPLY", up, .62), M.math("MULTIPLY", z, .36)), [(0, d), (.30, m), (.62, m), (.86, l), (1, h)]); rim = M.math("POWER", M.math("SUBTRACT", 1.0, z, True), 2.2); c2 = M.mix(M.math("MULTIPLY", rim, .55, True), c, d); M.set("Base Color", c2); M.emit(c2, .34); sphere(1, (0, 0, 0), M, 6)
def relief(kind):
    im = Image.open(ASSETS / f"bubble/mask-{kind}.png").resize((220, 220), Image.LANCZOS); a = np.asarray(im, float) / 255; al = a[..., 3]; lum = a[..., :3].mean(-1) * al; n = 220
    if kind == "shell":  # Scalloped rather than striped.
        lum = lum * 0
    ins = al > .4; dt = np.zeros((n, n)); cur = ins.copy()
    for i in range(26):
        dt += cur; e = cur.copy()
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)): e &= np.roll(cur, s, ax)
        cur = e
    H = np.sqrt(np.clip(dt / 16, 0, 1)) * .13; yy, xx = np.mgrid[0:n, 0:n]; X = (xx - n / 2) / (n / 2) * 1.04; Y = -(yy - n / 2) / (n / 2) * 1.04
    if kind == "shell": an = np.arctan2(X, Y + .80); H += ins * (np.abs(np.cos(an * 11.0)) * .055 - .02) * np.clip(dt / 5, 0, 1)
    if kind == "jellyfish": pass
    if kind == "starfish": an = np.arctan2(X, Y); H += ins * np.cos(an * 5) * .03
    for _ in range(2): H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0) + np.roll(H, 1, 1) + np.roll(H, -1, 1)) / 5
    R = 1.0 + H - .012; r2 = np.clip(X * X + Y * Y, 0, .92); Z = np.sqrt(1 - r2); k = R; V = np.stack([X * k, Y * k, Z * k], -1).reshape(-1, 3); idx = np.arange(n * n).reshape(n, n); q = ins[:-1, :-1] & ins[1:, :-1] & ins[:-1, 1:] & ins[1:, 1:]; F = np.stack([idx[1:, :-1][q], idx[1:, 1:][q], idx[:-1, 1:][q], idx[:-1, :-1][q]], -1)
    M = Mat("emb", HUE[kind][4], .0, .28, Coat_Weight=1.0, Coat_Roughness=.10); mesh(V.tolist(), F.tolist(), "emb", M.emit(HUE[kind][4], .35), True)
    W = Mat("eye", "#ffffff", 0, .2).emit("#ffffff", .4); K = Mat("pup", "#0a1420", 0, .1)
    def eye(x, y, r): z = math.sqrt(1 - x * x - y * y); sphere(r, (x * 1.09, y * 1.09, z * 1.09), W, 3); sphere(r * .55, (x * 1.09 + r * .15, y * 1.09, z * 1.09 + r * .62), K, 3)
    if kind == "fish": eye(-.40, .06, .085)
    if kind == "crab": eye(-.13, .02, .075); eye(.13, .02, .075)
    if kind == "jellyfish": eye(-.13, .15, .06); eye(.13, .15, .06)
def coralmat(name, deep, mid, tip, scale=9.0):
    M = Mat(name, mid, 0, .55, Subsurface_Weight=.25, Subsurface_Scale=.05, Sheen_Weight=.3); ao = M.ao(.25, 6); n = M.noise(3.0, 4); a = M.node("Attribute", attribute_name="tip"); c = M.mix(ao, deep, M.mix(M.math("MULTIPLY", n, .8), mid, deep)); v = M.voronoi(scale); c = M.mix(M.ramp(v, [(.0, .62), (.22, .0)]), c, tip); c = M.mix(M.ramp(v, [(.38, .0), (.75, .75)]), c, deep); M.set("Base Color", c); M.emit(c, .13); M.bump(M.math("SMOOTH_MIN", v, .5), .9, .035); return M
TIP = None
def ycam(loc, at, ortho):
    camera(loc, at, ortho=ortho); c = bpy.context.scene.camera; f = (Vector(loc) - Vector(at)).normalized(); x = Vector((0, 1, 0)).cross(f).normalized(); y = f.cross(x); c.rotation_mode = "QUATERNION"; c.rotation_quaternion = Matrix((x, y, f)).transposed().to_quaternion()
def skin(paths, mat, sub=2):
    """Branches with thickness: paths of (x, y, z, r); merged into one organic skin. Tips are marked for a paler colour."""
    V, E, R, T = [], [], [], []
    for p in paths:
        b = len(V)
        for i, (x, y, z, r) in enumerate(p): V.append((x, y, z)); R.append(r); T.append(max(0, (i / (len(p) - 1) - .62) / .38) if p[-1][3] < .05 else 0); (i and E.append((b + i - 1, b + i)))
    for i, p in enumerate(paths):
        s = 10; o = tube([q[:3] for q in p], 1.0, mat, s, radii=[q[3] for q in p]); o.data.use_radius = True; o.data.use_fill_caps = True
        sphere(p[-1][3] * 1.16, p[-1][:3], TIP if TIP and p[-1][3] < .085 else mat, 4)
def branch(r, x, y, z, a, L, w, depth, out, spread=.55, bend=.25, lean=0):
    n = 7; p = [(x, y, z, w)]; s = L / n
    for i in range(n): a += (r.random() - .5) * bend + lean * .05; x += math.sin(a) * s; y += math.cos(a) * s; z += (r.random() - .5) * .10 * s * 4; p.append((x, y, z, w * (1 - .26 * (i + 1) / n)))
    out.append(p)
    if depth:
        for k in range(2 if r.random() < .8 else 3): t = 3 + int(r.random() * 4.9); q = p[min(t, n)]; branch(r, q[0], q[1], q[2], a + (1 if k % 2 else -1) * (spread * (.7 + .6 * r.random())), L * (.60 + .2 * r.random()), q[3] * .84, depth - 1, out, spread, bend)
def chest(open_=0.0, parent=None):
    r = parent or empty(); wd = Mat("wood", "#8a4a1c", 0, .5, Coat_Weight=.4); n = wd.noise(3, 5, vec=wd.node("Mapping", {"Vector": wd.coord(), "Scale": (1, 9, 9)}).outputs[0]); wd.set("Base Color", wd.ramp(n, [(.25, "#5c2a0c"), (.6, "#a85a22"), (.85, "#c9793a")])); br = Mat("brass", "#ffc648", 1, .22); dk = Mat("dk", "#2a1206", 0, .6)
    box((1.5, .95, .78), (0, 0, -.28), mat=wd, bev=.04, parent=r); lid = empty((0, .47, .11), (0, 0, 0), r)
    pr = [(math.cos(t) * .475, math.sin(t) * .42) for t in np.linspace(0, math.pi, 17)]; V = [(sx, y - .47, z) for sx in (-.75, .75) for y, z in pr]; k = len(pr); F = [(i, i + 1, k + i + 1, k + i) for i in range(k - 1)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k)), (0, k, 2 * k - 1, k - 1)]; o = mesh(V, F, "lid", wd, False, lid); bevel(o, .03, 3)
    for x in (-.62, 0, .62):
        w = .16 if x else .22; box((w, 1.0, .80), (x, 0, -.28), mat=br, bev=.02, parent=r); V = [(x + sx * w / 2, y * 1.055 - .47, z * 1.07) for sx in (-1, 1) for y, z in pr]; o = mesh(V, F, "band", br, False, lid); bevel(o, .015, 2)
        for zz in (-.55, -.05): sphere(.035, (x, -.51, zz), dk, 2, r)
    box((1.56, 1.01, .10), (0, 0, .08), mat=br, bev=.02, parent=r); box((.30, .10, .34), (0, -.54, .04), mat=br, bev=.04, parent=r); cyl(.055, .06, (0, -.60, .06), (math.pi / 2, 0, 0), dk, 20, .005, parent=r); box((.035, .06, .11), (0, -.60, -.02), mat=dk, bev=.005, parent=r); lid.rotation_euler = (-open_, 0, 0)
    if open_:
        g = Mat("coin", "#ffc93a", 1, .18).emit("#ffb020", .7); rr = random.Random(3)
        for i in range(120): a = rr.random() * 6.28; q = math.sqrt(rr.random()); cyl(.10, .028, (math.cos(a) * q * .60, math.sin(a) * q * .34, .10 + .24 * (1 - q * q) + rr.random() * .05), (rr.random() - .5, rr.random() - .5, 0), g, 20, .006, parent=r)
        for x, y, z, c in ((-.3, -.2, .36, "#ff3a62"), (.28, -.12, .38, "#35d8ff"), (.02, .05, .46, "#6dff9a")): m = Mat("gem", c, 0, .05, Coat_Weight=1).emit(c, .8); o = sphere(.10, (x, y, z), m, 1, r); o.data.shade_flat()
        L = bpy.data.lights.new("glow", "POINT"); L.energy = 60; L.color = (1, .7, .25); L.shadow_soft_size = .2; q = bpy.data.objects.new("glow", L); bpy.context.collection.objects.link(q); q.parent = r; q.location = (0, 0, .7)
    return r
PX = lambda x, y, z=0: ((x - 195) / 100, -y / 100, z)
def css_cam(w, h, y0=0): c = bpy.context.scene; camera((0, 0, 20), (0, 0, 0), ortho=max(w, h) / 100); c.camera.rotation_mode = "QUATERNION"; c.camera.rotation_quaternion = (1, 0, 0, 0); c.camera.location = (0, -(y0 + h / 2) / 100, 20)
def warm(): sun((-.7, 1.2, 1.6), 4.0, "#fff4e0", 8); area((3, -4, 4), (0, 0, 0), 120, 4, "#6fd4ff"); world_gradient("#fff2d8", "#b8977a", "#3a2c2a", .85)
def sea_light(): sun((-.7, 1.6, 1.5), 4.4, "#eafcff", 6); area((3, -6, 5), (0, -2, 0), 160, 4, "#3fd0ff"); world_gradient("#9fe6ff", "#2a80b4", "#06304e", .62)
def launcher():
    br = Mat("brass", "#e2a03a", 1, .24); br.set("Base Color", br.mix(br.math("MULTIPLY", br.edges(.03), 2.5, True), br.ramp(br.noise(4, 6), [(.3, "#a8661c"), (.7, "#f0b44a")]), "#ffe9a8")); dk = Mat("in", "#06202e", .2, .4); st = Mat("copper", "#b8552a", 1, .3); gl = Mat("gl", "#0b3f55", 0, .1, Coat_Weight=1)
    lathe([(.30, .02), (.30, .16), (.335, .20), (.39, .20), (.415, .16), (.415, .05), (.30, .02)], 96, (0, 0, 0), (0, 0, 0), br, None, 25); lathe([(.415, .05), (.415, .11), (.52, .11), (.54, .08), (.54, .02), (.415, .02)], 96, (0, 0, 0), (0, 0, 0), dk, None, 25); lathe([(.535, .0), (.535, .15), (.56, .19), (.60, .19), (.63, .14), (.63, .0)], 96, (0, 0, 0), (0, 0, 0), br, None, 25); cyl(.30, .02, (0, 0, .03), mat=gl, seg=64)
    for i in range(12): a = math.tau * (i + .5) / 12; sphere(.028, (math.cos(a) * .58, math.sin(a) * .58, .19), st, 3)
    for s, x in ((1, .98), (1, 1.45)):  # The arm that carries the next two.
        rr = .235 if x < 1.2 else .195; y = -.20 - (x - .98) * .22; lathe([(rr - .035, .0), (rr - .035, .10), (rr - .015, .13), (rr + .02, .13), (rr + .04, .10), (rr + .04, .0)], 72, (x, y, 0), (0, 0, 0), br, None, 25); cyl(rr - .03, .02, (x, y, .02), mat=gl, seg=48)
    tube([(.58, -.12, .05), (.70, -.17, .05), (.78, -.18, .05)], .055, br, 12); tube([(1.22, -.25, .05), (1.26, -.27, .05), (1.30, -.28, .05)], .045, br, 12)
def fish(kind, bend=0.0):
    c = {"a": ("#ff8a1e", "#ffffff", "#1a1206"), "b": ("#ffd428", "#2a6af0", "#0a1c5a")}[kind]; M = Mat("fish", c[0], 0, .35, Coat_Weight=.6); ob = M.node("SeparateXYZ", {0: M.coord()}); w = M.math("ADD", ob.outputs[0], M.math("MULTIPLY", M.noise(2, 2), .10)); st = [(0, c[0]), (.30, c[0]), (.305, c[2]), (.33, c[1]), (.42, c[1]), (.45, c[2]), (.455, c[0]), (.60, c[0]), (.605, c[2]), (.63, c[1]), (.70, c[1]), (.73, c[2]), (.735, c[0])] if kind == "a" else [(0, c[1]), (.42, c[1]), (.55, c[0]), (1, c[0])]; u = M.math("MULTIPLY_ADD", w, .5); u.node.inputs[2].default_value = .5; col = M.ramp(u, st, "LINEAR"); M.set("Base Color", col); M.emit(col, .16); M.bump(M.voronoi(16), .25, .02)
    rings, seg = 28, 24; V = []; B = lambda x: bend * x * x * (1 if x > 0 else .2)
    for i in range(rings + 1): t = i / rings; x = -1 + 1.85 * t; h = .50 * math.sin(math.pi * min(1, t * .93 + .02)) ** .75 * (1 - .25 * t) + .055; d = h * .52; V += [(x, math.sin(a) * h, math.cos(a) * d + B(x)) for a in (math.tau * j / seg for j in range(seg))]
    F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(rings) for j in range(seg)] + [tuple(range(seg))[::-1]]; mesh(V, F, "body", M, True); fm = Mat("fin", c[0], 0, .4); fn = fm.node("TexWave", {"Scale": 9.0, "Vector": fm.coord()}); fm.set("Base Color", fm.mix(fn.outputs[1], c[0], c[1] if kind == "b" else "#ffb45a")); fm.emit(c[0], .25)
    def fin(pts, z=0): o = mesh([(x, y, B(x) + z) for x, y in pts], [tuple(range(len(pts)))], "fin", fm, False); m = o.modifiers.new("s", "SOLIDIFY"); m.thickness = .035; m.offset = 0
    fin([(.78, .05), (1.08, .40), (1.34, .52), (1.22, .20), (1.16, 0), (1.22, -.20), (1.34, -.52), (1.08, -.40), (.78, -.05)]); fin([(-.45, .42), (-.25, .72), (.15, .74), (.50, .56), (.62, .28), (.2, .36)]); fin([(-.10, -.40), (.10, -.68), (.42, -.60), (.55, -.28)]); fin([(-.35, -.05), (-.02, -.10), (.12, -.30), (-.12, -.34), (-.34, -.20)], .27)
    W = Mat("w", "#ffffff", 0, .1).emit("#ffffff", .3); K = Mat("k", "#05080c", 0, .05, Coat_Weight=1); sphere(.115, (-.66, .10, .19 + B(-.66)), W, 4); sphere(.075, (-.69, .10, .255 + B(-.66)), K, 4)
def neck_paths():
    """The roots: trunks from the ceiling, then strands down through the reef (css px)."""
    T = lambda pts: [(*PX(x, y, z)[:2], z, r * 1.28) for x, y, z, r in pts]
    return [T(p) for p in [
        [(66, -520, -.3, .15), (66 + 9, -400, -.3, .15), (66 - 7, -270, -.3, .15), (66, -140, -.3, .15), (62, -60, -.3, .15), (52, 10, -.3, .135), (60, 60, -.3, .12), (72, 100, -.3, .10), (58, 150, -.3, .085), (76, 200, -.3, .075), (62, 236, -.3, .06), (66, 268, -.3, .045)],
        [(56, 20, -.3, .10), (30, 50, -.3, .085), (22, 96, -.3, .07), (30, 150, -.3, .06), (18, 190, -.3, .035)], [(60, 40, -.3, .09), (92, 66, -.3, .075), (104, 104, -.3, .06), (98, 160, -.3, .045), (112, 200, -.3, .03)],
        [(176, -520, -.3, .13), (176 + 9, -400, -.3, .13), (176 - 7, -270, -.3, .13), (176, -140, -.3, .13), (180, -50, -.3, .13), (174, 14, -.3, .12), (186, 60, -.3, .10), (180, 104, -.3, .09), (196, 150, -.3, .08), (200, 196, -.3, .085)],
        [(252, -520, -.3, .13), (252 + 9, -400, -.3, .13), (252 - 7, -270, -.3, .13), (252, -140, -.3, .13), (246, -50, -.3, .125), (256, 16, -.3, .115), (240, 62, -.3, .10), (246, 104, -.3, .085), (222, 150, -.3, .08), (204, 196, -.3, .085)],
        [(202, 190, -.3, .095), (194, 222, -.3, .095), (206, 250, -.3, .095), (196, 286, -.3, .085), (212, 330, -.3, .07), (200, 350, -.3, .05), (200, 366, -.3, .03)], [(198, 270, -.3, .07), (170, 300, -.3, .06), (160, 340, -.3, .045), (170, 372, -.3, .03)], [(204, 264, -.3, .07), (232, 292, -.3, .06), (236, 318, -.3, .045), (226, 336, -.3, .03)],
        [(182, 60, -.3, .075), (214, 84, -.3, .06), (242, 60, -.3, .07)], [(352, -520, -.3, .14), (352 + 9, -400, -.3, .14), (352 - 7, -270, -.3, .14), (352, -140, -.3, .14), (346, -50, -.3, .14), (356, 14, -.3, .125), (344, 60, -.3, .11), (352, 104, -.3, .095), (340, 156, -.3, .08), (354, 206, -.3, .07), (350, 244, -.3, .05), (354, 268, -.3, .03)], [(352, 30, -.3, .09), (376, 58, -.3, .07), (380, 110, -.3, .055), (372, 160, -.3, .035)],
    ]]
def twigs(paths, r, n=2):
    out = []
    for p in paths:
        for i in range(1, len(p) - 1):
            for _ in range(n):
                if r.random() < .55: x, y, z, w = p[i]; a = r.choice((-1, 1)) * (1.0 + r.random() * .9) + math.pi * 0; L = .16 + r.random() * .20; b = []; branch(r, x, y, z + .05, a, L * .8, max(.035, w * .46), 0, b, .7, .4); out += b
    return out
S = sys.argv[1:]; W_ = lambda n: not S or n in S
for k in HUE:
    if W_("ball-" + k): stage(2.12); shellball(k); relief(k); render(f"bubble/{k}.webp", 176, 176, quality=95)
if W_("ball-chest"):
    stage(2.12); d = HUE; M = Mat("amber", "#c4731c", 0, .1, Coat_Weight=1, Coat_Roughness=.02); g = M.node("NewGeometry"); sx = M.node("SeparateXYZ", {0: g.outputs["Normal"]}); z = sx.outputs[2]; c = M.ramp(M.math("ADD", M.math("MULTIPLY", sx.outputs[1], -.25), M.math("MULTIPLY", z, .75)), [(0, "#fff0b8"), (.18, "#ffc648"), (.36, "#a05410"), (.8, "#5a2a08"), (1, "#7a3c10")]); M.set("Base Color", c); M.emit(c, .30); sphere(1, (0, 0, 0), M, 6); r = chest(); r.scale = (.72,) * 3; r.location = (0, -.02, 1.05); r.rotation_euler = (math.radians(-68), 0, 0); render("bubble/chest-ball.webp", 176, 176, quality=95)
for nm, o in (("chest", 0), ("chest-open", 1.5)):
    if W_(nm): reset(64, "Standard", "None", .1); warm(); r = chest(o); camera((-1.6, -5.2, 2.3 if not o else 2.7), (0, 0, .08 if not o else .30), ortho=2.3); render(f"bubble/{nm}.webp", 300, 300, crop=True, quality=94)
if W_("launcher"): reset(64, "Standard", "None", .1); warm(); launcher(); css_cam(260, 160); bpy.context.scene.camera.location = (.45, 0, 20); render("bubble/launcher.webp", 520, 320, quality=95)
for nm, dp, md, tp, seed, sp, L, w in (("coral-pink", "#8a1450", "#ff5a96", "#ffd0dc", 3, .50, .74, .150), ("coral-orange", "#8a2408", "#ff7a34", "#ffe0a0", 8, .46, .80, .165), ("coral-violet", "#38107a", "#a050f0", "#ecc8ff", 12, .52, .66, .135), ("coral-teal", "#04505a", "#1cc4b0", "#c8fff0", 21, .46, .74, .14)):
    if W_(nm):
        reset(48, "Standard", "None", .1); sea_light(); r = random.Random(seed); P = []
        for i in range(3): branch(r, (i - 1) * .12, 0, (i % 2) * -.12, (i - 1) * .50 + .1, L * (.9 + .25 * (i == 1)), w, 3, P, sp, .28)
        TIP = Mat("tip", tp, 0, .5).emit(tp, .3); skin(P, coralmat("c", dp, md, tp, 14)); css_cam(300, 300); bpy.context.scene.camera.location = (0, .95, 20); bpy.context.scene.camera.data.ortho_scale = 3.4; render(f"bubble/{nm}.webp", 520, 520, crop=True, quality=93)
if W_("tubes"):
    reset(48, "Standard", "None", .1); sea_light(); r = random.Random(5); M = coralmat("t", "#7a2a04", "#ffa436", "#fff0b0", 18); I = Mat("hole", "#4a1204", 0, .9)
    for i in range(9): x = (i - 4) * .20 + r.uniform(-.05, .05); h = .45 + .75 * math.cos((i - 4) * .30) * r.uniform(.6, 1); q = .085 + r.random() * .04; z = r.uniform(-.2, .3); g = empty((x, 0, z), (math.radians(r.uniform(4, 16)), 0, -(i - 4) * .09)); lathe([(q * .75, 0), (q, h * .5), (q * 1.22, h), (q * 1.05, h + .03), (q * .85, h - .02), (q * .7, h - .3)], 32, (0, 0, 0), (-math.pi / 2, 0, 0), M, g, 60); cyl(q * .84, .01, (0, h - .06, 0), (-math.pi / 2, 0, 0), I, 24, .001, parent=g)
    ycam((0, 3.4, 9), (0, .6, 0), 2.6); render("bubble/tubes.webp", 420, 420, crop=True, quality=93)
if W_("fan"):
    reset(48, "Standard", "None", .1); sea_light(); TIP = None; r = random.Random(2); P = []; [branch(r, 0, 0, 0, (i - 3) * .28, .55, .05, 5, P, .42, .2) for i in range(7)]; skin([[(x, y, z * .2, w * .62) for x, y, z, w in p] for p in P], coralmat("f", "#6a0a5a", "#e84ac0", "#ffc8f0", 22)); css_cam(300, 300); bpy.context.scene.camera.location = (0, .9, 20); bpy.context.scene.camera.data.ortho_scale = 3.0; render("bubble/fan.webp", 460, 460, crop=True, quality=93)
if W_("brain"):
    reset(48, "Standard", "None", .1); sea_light(); M = Mat("b", "#ff7aa8", 0, .5, Subsurface_Weight=.2); n = M.noise(3.2, 2, .4, 3.0); w = M.math("ABSOLUTE", M.math("SINE", M.math("MULTIPLY", n, 40.0))); c = M.mix(w, "#8a1c58", "#ffb0c4"); M.set("Base Color", M.mix(M.ao(.4), "#40103c", c)); M.emit(c, .12); M.bump(w, 1.0, .06); sphere(.8, (0, 0, 0), M, 6, scale=(1, .72, .8)); ycam((0, 2.2, 9), (0, .05, 0), 2.0); render("bubble/brain.webp", 260, 260, crop=True, quality=93)
if W_("rock"):
    reset(48, "Standard", "None", .1); sea_light(); r = random.Random(4); M = Mat("rk", "#3f5a78", 0, .85); c = M.ramp(M.noise(2.4, 8), [(.3, "#1c3450"), (.55, "#4a6c8c"), (.8, "#86a8b8")]); M.set("Base Color", M.mix(M.ao(.5), "#081c30", c)); M.bump(M.noise(5, 10, .65), .9, .08)
    for x, y, s in ((0, 0, .7), (.75, -.2, .45), (-.72, -.18, .52), (.35, .28, .42)): o = sphere(s, (x, y, 0), M, 6, scale=(1.2, .8, .8)); t = bpy.data.textures.new("d", "CLOUDS"); t.noise_scale = .45; m = o.modifiers.new("d", "DISPLACE"); m.texture = t; m.strength = .45
    ycam((0, 3, 9), (0, 0, 0), 3.4); render("bubble/rock.webp", 460, 460, crop=True, quality=93)
if W_("roots"):
    reset(48, "Standard", "None", .12); sea_light(); P = neck_paths(); r = random.Random(6); TIP = Mat("tip", "#ff9a78", 0, .5).emit("#ff9a78", .15); skin(P + twigs(P, r, 1), coralmat("root", "#8a1a28", "#f0503c", "#ffc49a", 15)); css_cam(390, 960, -500); render("bubble/roots.webp", 780, 1920, quality=93)
for k, b in (("a", .25), ("b", -.22)):
    if W_("fish-" + k): reset(64, "Standard", "None", .1); sea_light(); fish(k, b); ycam((-1.6, 1.0, 9), (.12, .05, 0), 2.9); render(f"bubble/fish-{k}.webp", 320, 320, crop=True, quality=94)
