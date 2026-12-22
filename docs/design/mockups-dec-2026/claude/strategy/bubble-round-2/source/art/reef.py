"""Coral Pop round 2: five creatures modelled once and set in two kinds of glass, and the twisted coral roots.
   <venv>/bin/python art/reef.py [a-crab b-fish a-chest roots …]    writes ../assets/*.webp"""
from lib import *
import numpy as np, random

DARK = "#0a1020"
# The glass (edge, body, light), then the creature's colours in each style (low, high, detail).
HUE = {
    "crab": (("#78001c", "#ea1430", "#ff7a66"), ("#ff5a3a", "#ffc09a", "#fff0dc"), ("#7a0014", "#c2102a", "#ff9a8a")),
    "starfish": (("#c87800", "#ffcc00", "#fff27a"), ("#dc3204", "#ff7a1e", "#fff0b8"), ("#a83c00", "#ec6a0c", "#ffe08a")),
    "fish": (("#006a42", "#06b85e", "#5cf6a2"), ("#8cf04a", "#eaffa0", "#ffffff"), ("#00482e", "#04844e", "#a4ff86")),
    "jellyfish": (("#06249a", "#1a66f4", "#62bcff"), ("#5cc4ff", "#dcf8ff", "#ffffff"), ("#04186e", "#0c3ec4", "#8cd0ff")),
    "shell": (("#4e0e9e", "#9432ee", "#d48cff"), ("#f080f4", "#ffe0ff", "#ffffff"), ("#3e0a80", "#6e1cc4", "#f0c4ff")),
}
AMBER = ("#5a2604", "#b8661a", "#ffc860")


def stage(sm=48):
    reset(sm, "Standard", "None", 0.0)
    world_gradient("#c8f0ff", "#4a8fc4", "#0a3a6a", .75)
    area((-3.6, 4.6, 6.4), (0, 0, 0), 640, 2.4, "#ffffff"); area((3.0, -5.5, 2.2), (0, 0, 0), 90, 3, "#9fe8ff")
    for o in bpy.data.objects:
        if o.type == "LIGHT": o.data.shape = "DISK"
    camera((0, 0, 10), (0, 0, 0), ortho=2.12); c = bpy.context.scene.camera; c.rotation_mode = "QUATERNION"; c.rotation_quaternion = (1, 0, 0, 0)


# ---- creatures: simple solids fused into one skin, lying in the picture plane and facing the player
def ball_(x, y, z, r, s=(1, 1, 1)): return sphere(1, (x, y, z), None, 4, scale=(r * s[0], r * s[1], r * s[2]))
def limb(pts, r0, r1, n=14):
    """A tapered limb along a smooth path, as overlapping balls."""
    P = np.array([(*p, 0) if len(p) == 2 else p for p in pts], float); t = np.linspace(0, len(P) - 1, n * (len(P) - 1) + 1); out = []
    for u in t:
        i = min(int(u), len(P) - 2); f = u - i; a, b = P[i], P[i + 1]; pa = P[max(i - 1, 0)]; pb = P[min(i + 2, len(P) - 1)]
        q = .5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f * f + (3 * a - pa - 3 * b + pb) * f ** 3); k = u / (len(P) - 1); out.append(ball_(*q, r0 + (r1 - r0) * k))
    return out
def fuse(objs, vox=.022, smooth=4):
    dg = bpy.context.evaluated_depsgraph_get(); V, F = [], []
    for o in objs:
        me = o.evaluated_get(dg).data; m = o.matrix_world.copy(); b = len(V); V += [tuple(m @ v.co) for v in me.vertices]; F += [tuple(b + i for i in p.vertices) for p in me.polygons]
    for o in objs: bpy.data.objects.remove(o)
    o = mesh(V, F, "skin", None, True); r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = vox; r.use_smooth_shade = True
    s = o.modifiers.new("s", "SMOOTH"); s.iterations = smooth; s.factor = .5
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.shade_smooth(); return obj("skin", me)
def build(objs, **k): bpy.context.view_layer.update(); return fuse(objs, **k)


def crab():
    b = [ball_(0, -.13, 0, 1, (.37, .27, .24))]
    for s in (-1, 1):
        b += limb([(s * .30, -.02), (s * .50, .08), (s * .47, .26)], .075, .07) + limb([(s * .44, .24), (s * .60, .36), (s * .52, .56)], .125, .035) + limb([(s * .44, .24), (s * .34, .38), (s * .41, .53)], .11, .03)
        for y, l in ((-.18, .60), (-.30, .54), (-.38, .42)): b += limb([(s * .26, y + .06), (s * (l - .08), y + .03), (s * l, y - .10)], .055, .028)
        b += limb([(s * .13, .06), (s * .14, .19)], .05, .05)
    return build(b), [(-.14, .22, .105), (.14, .22, .105)], [("smile", 0, -.13, .11)]
def starfish():
    b = []
    for i in range(5): a = math.pi / 2 + i * math.tau / 5; b += limb([(0, 0), (math.cos(a) * .36, math.sin(a) * .36), (math.cos(a) * .66, math.sin(a) * .66)], .275, .075)
    d = []
    for i in range(5): a = math.pi / 2 + i * math.tau / 5; d += [("dot", math.cos(a) * q, math.sin(a) * q, w) for q, w in ((.40, .040), (.53, .030))]
    return build(b), [(-.12, .05, .092), (.12, .05, .092)], d + [("smile", 0, -.10, .10)]
def fish_():
    b = [ball_(-.10, 0, 0, 1, (.46, .34, .24))] + limb([(.24, 0), (.44, .14), (.62, .34)], .11, .07) + limb([(.24, 0), (.44, -.14), (.62, -.34)], .11, .07) + limb([(.40, .10), (.48, 0), (.40, -.10)], .10, .10)
    b += limb([(-.24, .26), (-.02, .44), (.20, .40)], .10, .05) + limb([(-.10, -.28), (.06, -.44), (.18, -.40)], .08, .04)
    return build(b), [(-.30, .07, .105)], [("arc", .04, -.02, .15), ("mouth", -.50, -.10, .05)]
def jellyfish():
    b = [ball_(0, .20, 0, 1, (.47, .40, .26)), ball_(0, .06, 0, 1, (.50, .19, .24))]
    for i, x in enumerate((-.38, -.19, 0, .19, .38)): L = (-.50, -.62, -.56, -.64, -.50)[i]; b += limb([(x, 0), (x + .035, L * .35), (x - .035, L * .70), (x + .03, L)], .070, .040)
    return build(b), [(-.165, .15, .095), (.165, .15, .095)], [("smile", 0, .02, .09), ("dot", -.22, .42, .045), ("dot", -.10, .49, .03)]
def shell():
    n = 7; b = [ball_(0, -.42, 0, 1, (.26, .10, .13))]; d = []
    for i in range(n):
        a = math.pi / 2 + (i - (n - 1) / 2) * .315; L = .98 - abs(i - 3) * .035; b += limb([(0, -.44), (math.cos(a) * L * .55, -.44 + math.sin(a) * L * .55), (math.cos(a) * L, -.44 + math.sin(a) * L)], .06, .135)
        if i < n - 1: q = a + .1575; d.append(("rib", q, .30, .86))
    return build(b, smooth=2), [], d + [("pearl", 0, -.40, .15)]
MAKE = {"crab": crab, "starfish": starfish, "fish": fish_, "jellyfish": jellyfish, "shell": shell}


def ray(o, x, y):
    hit, p, n, _ = o.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1))); return p if hit else Vector((x, y, 0))
def creature(kind, style, scale, wrap):
    """Builds the creature, puts its face on, and hands every piece through `wrap` (where it sits in or on the ball)."""
    lo, hi, dt = HUE[kind][1 if style == "a" else 2]; o, eyes, marks = MAKE[kind](); bpy.context.view_layer.update(); D = Mat("detail", dt, 0, .3).emit(dt, .5); parts = []
    tone = Mat("skin", hi, 0, .26, Coat_Weight=1, Coat_Roughness=.06); g = tone.node("NewGeometry"); sx = tone.node("SeparateXYZ", {0: g.outputs["Normal"]})
    c = tone.ramp(tone.math("ADD", tone.math("MULTIPLY", sx.outputs[1], .42), tone.math("MULTIPLY", sx.outputs[2], .62)), [(.0, lo), (.42, lo), (.95, hi)]); tone.set("Base Color", c); tone.emit(c, .34 if style == "a" else .30); o.data.materials.clear(); o.data.materials.append(tone.m)
    W = Mat("white", "#ffffff", 0, .08, Coat_Weight=1).emit("#ffffff", .45); K = Mat("pupil", DARK, 0, .05, Coat_Weight=1); L = Mat("spark", "#ffffff").emit("#ffffff", 1); I = Mat("ink", lo if style == "a" else DARK, 0, .4); Pm = Mat("pearl", "#fff4ff", 0, .1, Coat_Weight=1).emit("#fff0ff", .45)
    if style == "a": I = Mat("ink", HUE[kind][0][0], 0, .4)
    for x, y, r in eyes:
        z = ray(o, x, y).z; k = -.02 if kind == "fish" else -x * .16
        parts += [sphere(r, (x, y, z + r * .15), W, 4), sphere(r * .60, (x + k, y - r * .05, z + r * .72), K, 4), sphere(r * .20, (x + k - r * .20, y + r * .24, z + r * 1.32), L, 3)]
    for m in marks:
        if m[0] == "dot": parts.append(sphere(m[3], (m[1], m[2], ray(o, m[1], m[2]).z), D, 3))
        if m[0] == "pearl": parts.append(sphere(m[3], (m[1], m[2], ray(o, m[1], m[2]).z + .02), Pm, 5))
        path = [(m[1] + math.cos(t) * m[3], m[2] + math.sin(t) * m[3] * .8) for t in np.linspace(math.pi * 1.15, math.pi * 1.85, 9)] if m[0] == "smile" else [(m[1] + math.cos(t) * m[3], m[2] + math.sin(t) * m[3]) for t in np.linspace(-1.35, 1.35, 11)] if m[0] == "arc" else [(m[1], m[2]), (m[1] + m[3], m[2] - .02), (m[1] + m[3] * 2, m[2] + .015)] if m[0] == "mouth" else [(math.cos(m[1]) * q, -.44 + math.sin(m[1]) * q) for q in np.linspace(m[2], m[3], 8)] if m[0] == "rib" else None
        if path: w = {"smile": .020, "arc": .036, "mouth": .018, "rib": .022}[m[0]]; parts += [sphere(w, (a, b, ray(o, a, b).z + w * .2), D if m[0] in ("arc", "rib") else I, 2) for a, b in [(path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f) for i in range(len(path) - 1) for f in np.linspace(0, 1, 7)]]
    bpy.context.view_layer.update()
    for p in [o, *parts]:
        M = p.matrix_world.copy(); me = p.data
        for v in me.vertices: v.co = wrap(M @ v.co * scale)
        me.update(); p.matrix_world = Matrix()


def chest_ball(style, wrap_z):
    import importlib.util
    r = empty(); wd = Mat("wood", "#a85a22", 0, .5, Coat_Weight=.4).emit("#a85a22", .22); n = wd.noise(3, 5, vec=wd.node("Mapping", {"Vector": wd.coord(), "Scale": (1, 9, 9)}).outputs[0]); c = wd.ramp(n, [(.25, "#7a3a10"), (.6, "#c06a28"), (.85, "#e08a44")]); wd.set("Base Color", c); wd.emit(c, .25); br = Mat("brass", "#ffc648", .85, .22).emit("#ffb020", .30); dk = Mat("dk", "#2a1206", 0, .6)
    box((1.18, .56, .5), (0, -.24, 0), mat=wd, bev=.05, seg=4, parent=r)
    pr = [(math.cos(t) * .25, math.sin(t) * .36) for t in np.linspace(0, math.pi, 21)]
    def lid(w, x, m, k): V = [(x + s * w / 2, .06 + y * k, z * k) for s in (-1, 1) for z, y in pr]; q = len(pr); F = [(i, q + i, q + i + 1, i + 1) for i in range(q - 1)] + [tuple(range(q)), tuple(range(2 * q - 1, q - 1, -1)), (0, q - 1, 2 * q - 1, q)]; o = mesh(V, F, "lid", m, False, r); bevel(o, .03, 3)
    lid(1.18, 0, wd, 1)
    for x in (-.47, .47): box((.17, .60, .56), (x, -.24, 0), mat=br, bev=.025, parent=r); lid(.17, x, br, 1.07)
    box((1.22, .10, .56), (0, .04, 0), mat=br, bev=.025, parent=r); box((.30, .32, .14), (0, -.03, .27), mat=br, bev=.05, seg=4, parent=r); sphere(.055, (0, .01, .345), dk, 3, r); box((.045, .13, .03), (0, -.07, .345), mat=dk, bev=.01, parent=r)
    r.scale = (.95,) * 3; r.location = (0, -.04, wrap_z); r.rotation_euler = (math.radians(30), math.radians(-24), math.radians(-3))


# ---- the two glasses
def glass_a(cols):
    """A: a clear ball lit from inside. We look through its face at the far wall: deep at the rim, light pooled low."""
    e, m, l = cols; M = Mat("wall", m, 0, .5); p = M.node("SeparateXYZ", {0: M.coord()}); x, y = p.outputs[0], p.outputs[1]
    rad = M.math("SQRT", M.math("ADD", M.math("MULTIPLY", x, x), M.math("MULTIPLY", y, y))); body = M.ramp(rad, [(0, l), (.34, m), (.72, m), (.97, e), (1, e)])
    y2 = M.math("ADD", y, .66); pool = M.math("SQRT", M.math("ADD", M.math("MULTIPLY", x, M.math("MULTIPLY", x, .55)), M.math("MULTIPLY", y2, M.math("MULTIPLY", y2, 3.2)))); body = M.mix(M.ramp(pool, [(0, .95), (.30, .55), (.62, 0)]), body, l)
    M.set("Base Color", (0, 0, 0, 1)); M.set("Specular IOR Level", 0.0); M.emit(body, 1.0)
    o = sphere(.985, (0, 0, 0), M, 6); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > .02], context="VERTS"); bm.to_mesh(o.data); bm.free()
    G = Mat("face", "#ffffff"); t = G.t; tr = G.node("BsdfTransparent"); gl = G.node("BsdfGlossy", {"Color": (1, 1, 1, 1), "Roughness": .035}); g = G.node("NewGeometry"); z = G.node("SeparateXYZ", {0: g.outputs["Normal"]}).outputs[2]
    fr = G.math("MULTIPLY", G.math("POWER", G.math("SUBTRACT", 1.0, z, True), 2.4), .55, True); tr.inputs[0].default_value = (1, 1, 1, 1); mx = G.node("MixShader", {0: fr}); t.links.new(tr.outputs[0], mx.inputs[1]); t.links.new(gl.outputs[0], mx.inputs[2]); t.links.new(mx.outputs[0], G.n["Material Output"].inputs[0])
    o = sphere(1, (0, 0, 0), G, 6); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02], context="VERTS"); bm.to_mesh(o.data); bm.free(); o.visible_shadow = False
def glass_b(cols):
    """B: the trial's bright solid ball, with a deeper turn at the edge and light gathered low."""
    e, m, l = cols; M = Mat("ball", m, 0, .5, Specular_IOR_Level=0.0); g = M.node("NewGeometry"); s = M.node("SeparateXYZ", {0: g.outputs["Normal"]}); x, y, z = s.outputs[0], s.outputs[1], s.outputs[2]
    c = M.ramp(z, [(0, e), (.16, e), (.46, m), (.80, m), (1, l)]); y2 = M.math("ADD", y, .70); pool = M.math("SQRT", M.math("ADD", M.math("MULTIPLY", x, M.math("MULTIPLY", x, .7)), M.math("MULTIPLY", y2, M.math("MULTIPLY", y2, 4.5)))); c = M.mix(M.ramp(pool, [(0, .9), (.30, .45), (.60, 0)]), c, l); c = M.mix(M.ramp(M.ao(.16, 8), [(.45, .75), (.95, 0)]), c, e); M.set("Base Color", c); M.emit(c, .40); sphere(1, (0, 0, 0), M, 6)
def on_ball(v):
    x, y = v.x, v.y; q = min(.93, math.hypot(x, y)); z = math.sqrt(1 - q * q); return Vector((x, y, z)) * (1.0 + max(-.05, v.z) * .62 - .015)


# ---- the roots: two smooth strands wound round each other, red into orange, with rough side shoots that cup the reef
def strand_mat():
    M = Mat("strand", "#f04a34", 0, .28, Coat_Weight=.6, Coat_Roughness=.2); g = M.node("NewGeometry"); d = M.node("VectorMath", operation="DOT_PRODUCT"); M.l.new(g.outputs["Normal"], d.inputs[0]); d.inputs[1].default_value = Vector((-.36, .10, .93)).normalized()
    c = M.ramp(d.outputs["Value"], [(0, "#6a0a24"), (.40, "#b81c30"), (.70, "#f0402e"), (.94, "#ff5a30"), (.98, "#ff8446"), (1, "#ffa05a")]); c = M.mix(M.ramp(M.ao(.22, 8), [(.35, .8), (.9, 0)]), c, "#4a0820"); M.set("Base Color", c); M.emit(c, .20); M.bump(M.noise(16, 4), .10, .02); return M
def rough_mat():
    M = Mat("rough", "#f0523a", 0, .5, Subsurface_Weight=.2, Subsurface_Scale=.04); v = M.voronoi(17); c = M.mix(M.ramp(v, [(0, .55), (.30, 0)]), "#ff5a34", "#ffa468"); c = M.mix(M.ramp(v, [(.42, 0), (.8, .8)]), c, "#b8242c"); c = M.mix(M.ramp(M.ao(.22, 6), [(.3, .7), (.9, 0)]), c, "#4a0820"); M.set("Base Color", c); M.emit(c, .14); M.bump(M.math("SMOOTH_MIN", v, .5), .8, .03); return M
P2 = lambda x, y, z=0: ((x - 195) / 100, -y / 100, z)
def spline(pts, n=16):
    P = np.array(pts, float); out = []
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; pa = P[max(i - 1, 0)]; pb = P[min(i + 2, len(P) - 1)]
        for f in np.linspace(0, 1, n, endpoint=False): out.append(.5 * (2 * a + (b - pa) * f + (2 * pa - 5 * a + 4 * b - pb) * f * f + (3 * a - pa - 3 * b + pb) * f ** 3))
    return np.array(out + [P[-1]])
def cord(pts, mat, seg=20):
    """A smooth strand; each point is css x, y, depth, radius px."""
    S_ = spline(pts); tube([P2(p[0], p[1], p[2] / 100) for p in S_[::2]], 1.0, mat, seg, radii=[p[3] / 100 for p in S_[::2]]); q = S_[::2][-1]; sphere(q[3] / 100, P2(q[0], q[1], q[2] / 100), mat, 4)
def wound(x, y0, y1, amp, turns, r, ends, S, seed=0):
    """Two strands from the ceiling to `ends` (two css points), crossing `turns` times on the way."""
    for k in (0, 1):
        pts = []; n = int(10 * turns) + 4
        for i in range(n + 1):
            t = i / n; y = y0 + (y1 - y0) * t; a = math.pi * k + turns * math.pi * t + .5; w = amp * (.75 + .25 * t); pts.append((x + math.cos(a) * w, y, math.sin(a) * w * .9, r * (1.12 - .16 * t)))
        e = ends[k if math.cos(math.pi * k + turns * math.pi + .5) < 0 else 1 - k] if False else (min(ends) if pts[-1][0] < x else max(ends)); lx, ly = pts[-1][0], pts[-1][1]
        pts += [(lx + (e[0] - lx) * .55, ly + (e[1] - ly) * .42, -4, r * .92), (e[0], e[1], -14, r * .78), (e[0] + (e[0] - x) * .05, e[1] + 26, -34, r * .55)]; cord(pts, S)
def shoot(r, pts, R_, T, w=6.2):
    """A rough side shoot with a pale cut tip, and a bud or two along it."""
    Q = spline(pts, 10); n = len(Q); tube([P2(q[0], q[1], q[2] / 100) for q in Q], 1.0, R_, 12, radii=[(w * (1 - .42 * i / (n - 1)) + math.sin(i * 1.9) * .35) / 100 for i in range(n)]); q = Q[-1]; d = Q[-1] - Q[-3]; d /= np.linalg.norm(d[:2]) + 1e-6
    sphere(w * .66 / 100, P2(q[0] + d[0] * 1.2, q[1] + d[1] * 1.2, q[2] / 100 + .01), T, 4)
    for f in (.45, .72):
        if r.random() < .75: i = int(f * n); q = Q[i]; s = r.choice((-1, 1)); u = Q[min(i + 1, n - 1)] - q; nx, ny = -u[1], u[0]; L = math.hypot(nx, ny) + 1e-6; a = (q[0] + nx / L * s * w * 1.9, q[1] + ny / L * s * w * 1.9); tube([P2(q[0], q[1], q[2] / 100), P2((q[0] + a[0]) / 2, (q[1] + a[1]) / 2, q[2] / 100 + .02), P2(*a, q[2] / 100 + .03)], 1.0, R_, 12, radii=[w * .55 / 100, w * .48 / 100, w * .42 / 100]); sphere(w * .44 / 100, P2(*a, q[2] / 100 + .03), T, 3)
def roots(top=-520):
    S, R_, T = strand_mat(), rough_mat(), Mat("cut", "#ffc48a", 0, .5).emit("#ffb070", .22); r = random.Random(11)
    for m in (1, -1):
        X = lambda x: 195 + m * (x - 195)
        wound(X(84), top, 54, 13, 10.6, 9.6, [(X(58), 92), (X(112), 92)], S)
        # Side shoots: they spread over the shoulders of the top row.
        shoot(r, [(X(80), 30, -10), (X(52), 58, -8), (X(28), 66, -4), (X(9), 78, 0)], R_, T, 6.6); shoot(r, [(X(90), 34, -10), (X(122), 58, -8), (X(142), 66, -4), (X(163), 76, 0)], R_, T, 6.6)
        shoot(r, [(X(88), 40, -20), (X(84), 66, -18), (X(77), 90, -18)], R_, T, 5.4); shoot(r, [(X(76), 2, -14), (X(56), 14, -14), (X(42), 12, -12)], R_, T, 5.0)
    # On through the reef, behind the bubbles, to the last one each section carries.
    for path in ([(58, 100), (48, 138), (62, 172), (55, 205), (80, 222), (72, 256), (58, 290), (46, 322), (58, 350)], [(112, 100), (100, 138), (118, 172), (98, 208), (80, 226), (94, 262), (84, 300), (70, 330)], [(137, 118), (128, 150), (120, 176), (110, 200)]): cord([(x, y, -36, max(2.6, 6.4 - i * .52)) for i, (x, y) in enumerate(path)], S)
    for path in ([(332, 100), (342, 138), (328, 172), (335, 205), (318, 226), (300, 256), (294, 290)], [(278, 100), (290, 138), (272, 172), (292, 208), (310, 240), (306, 270)], [(253, 118), (262, 150), (270, 176), (280, 200)]): cord([(x, y, -36, max(2.6, 6.4 - i * .6)) for i, (x, y) in enumerate(path)], S)


if __name__ == "__main__":
    W = sys.argv[1:] or [f"{s}-{k}" for s in "ab" for k in (*HUE, "chest")] + ["roots"]
    for n in W:
        if n == "roots":
            reset(40, "Standard", "None", .08); sun((-.7, 1.6, 1.5), 4.2, "#fff6ec", 6); area((3, -6, 5), (0, -2, 0), 170, 4, "#3fd0ff"); world_gradient("#b8ecff", "#3a88b4", "#06304e", .7); roots()
            c = bpy.context.scene; camera((0, 0, 20), (0, 0, 0), ortho=9.6); c.camera.rotation_mode = "QUATERNION"; c.camera.rotation_quaternion = (1, 0, 0, 0); c.camera.location = (0, .2, 20); render("roots.webp", 780, 1920, quality=94); continue
        s, k = n.split("-"); stage(); cols = AMBER if k == "chest" else HUE[k][0]; (glass_a if s == "a" else glass_b)(cols)
        if k == "chest": chest_ball(s, .15 if s == "a" else 1.05)
        elif s == "a": creature(k, s, 1.06 if k == "fish" else 1.0 if k == "jellyfish" else .97, lambda v: Vector((v.x, v.y - .01, v.z * .9 + .10)))
        else: creature(k, s, 1.08 if k == "fish" else 1.0, on_ball)
        render(f"{n}.webp", 400, 400, quality=95)
