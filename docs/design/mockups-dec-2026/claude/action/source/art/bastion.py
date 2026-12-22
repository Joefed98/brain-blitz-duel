"""Iron Wall's staged moment, one scene for both looks: the wall, the gun, River Valley and the attack.
   bl bastion.py view [w] | parts…    (see the foot). x right, y away from the wall, z up, metres; the eye stands on the wall."""
from lib import *
import numpy as np, json
from tanks import *
HAND = bool(os.environ.get("HAND")); OUT = ASSETS / ("bastion-hand" if HAND else "bastion"); ST = __file__.replace("bastion.py", "valley-state.json"); EYE = Vector((0, 0, 8.5)); PITCH = 15.6; FY = 60.0; S = 1.15
SUN = (0.86, 0.10, 0.52)
Z = np.load(OUT / "valley.npz")
def ground_z(x, y):
    i = np.argmin((Z["x"] - x) ** 2 + (Z["y"] - y) ** 2); return float(Z["z"].ravel()[i])
# ---------------------------------------------------------------- stone
STONE = {}
def stone_mat(name="sand", a="#b08a58", b="#d3b27e", c="#7d6040"):
    m = M2(name, a, 0, .9); g = m.node("NewGeometry").outputs["Position"]; rnd = m.node("Attribute", attribute_name="tone").outputs["Fac"]
    col = m.ramp(rnd, [(0, c), (.35, a), (.75, b), (1, "#dfc597")]); col = m.mx(col, m.ramp(m.noise(5, 9, .7, vec=g), [(.3, "#6d5439"), (.7, "#ead3a4")]), .38); col = m.mx(col, "#4b3a28", m.ramp(m.noise(22, 6, .7, vec=g), [(.56, "#000000"), (.74, "#bbbbbb")]))
    col = m.mx("#33261a", col, m.ramp(m.ao(.22, 8), [(.30, "#1c1c1c"), (.85, "#ffffff")])); col = m.mx(col, "#efdcb4", m.math("MULTIPLY", m.ramp(m.edges(.03, 6), [(.03, "#000000"), (.2, "#ffffff")]), .5))
    soot = m.node("Attribute", attribute_name="soot").outputs["Fac"]; col = m.mx(col, "#17120f", m.math("MULTIPLY", soot, m.ramp(m.noise(4, 7, .65, vec=g), [(.25, "#8a8a8a"), (.6, "#ffffff")])))
    m.set("Base Color", col); m.bump(m.math("ADD", m.noise(15, 10, .75, vec=g), m.math("MULTIPLY", m.ramp(m.math("ABSOLUTE", m.math("SUBTRACT", m.noise(1.7, 9, .65, .4, vec=g), .5)), [(0, "#000000"), (.012, "#ffffff")]), .5)), .8, .035); return m
def stones(L, mat, seed=1, cuts=4, rough=.022, soot=None, name="stones"):
    """Hewn blocks [(centre, size, rotation)]: every one worn and chipped in its own way, joined into one mesh."""
    r = random.Random(seed); V, F, T, SO = [], [], [], []
    bm0 = bmesh.new(); bmesh.ops.create_cube(bm0, size=1); bmesh.ops.subdivide_edges(bm0, edges=bm0.edges, cuts=cuts, use_grid_fill=True); bv = [v.co.copy() for v in bm0.verts]; bf = [[v.index for v in f.verts] for f in bm0.faces]; bm0.free()
    for c, s, ro in L:
        M = Matrix.Translation(c) @ (ro if isinstance(ro, Matrix) else Matrix.Rotation(ro, 4, "Z")); o = Vector((r.random() * 90, r.random() * 90, r.random() * 90)); n0 = len(V); tone = r.random(); m = min(s)
        for v in bv:
            p = Vector((v.x * s[0], v.y * s[1], v.z * s[2])); a = [abs(q) * 2 for q in v]; k = sorted(a)[1]; e = max(0, k - .80) / .20   # near an edge: rounded and chipped
            q = p + o; ch = max(0, noise.noise(q * 5.5) * .9 + .15); p -= Vector([math.copysign(1, v[i]) * (a[i] > .99) for i in range(3)]) * (e * (.030 + .10 * ch * ch) * min(1, m * 2.6)); p += noise.noise_vector(q * 3.4) * rough + noise.noise_vector(q * 11) * rough * .35
            w = M @ p; V.append(w); T.append(tone); SO.append(soot(w) if soot else 0)
        F += [[n0 + i for i in f] for f in bf]
    o = mesh(V, F, name, mat, True)
    for n, d in (("tone", T), ("soot", SO)): o.data.attributes.new(n, "FLOAT", "POINT").data.foreach_set("value", d)
    return o
if HAND: from hand import stone_mat, stones, clay
def wall(mat):
    """The parapet: two merlons with the gun's opening between; the right one has taken a hit, which is how the wall's health shows."""
    r = random.Random(4); L = []; hit = Vector((-1.42, 3.30, 6.30)); top = EYE.z - 2.12; soot = lambda p: max(0, 1 - (p - hit).length / 1.35) ** .7 * .95
    for s in (-1, 1):
        for c in range(9):
            z = top - .14 - c * .285; x = .66 + (.0 if c % 2 else .0)
            for row, y in enumerate((2.62, 3.22)):
                x = .62 + r.random() * .03; off = c % 2
                while x < 4.2:
                    w = (.34 if (off and x < .7) else .56) + r.random() * .20; ctr = Vector((s * (x + w / 2), y + (r.random() - .5) * .02, z + (r.random() - .5) * .012)); x += w + .012
                    d = (ctr - hit).length
                    if s < 0 and c < 4 and d < (.62 if row else .42): continue
                    L.append((ctr, (w, .585, .27), (r.random() - .5) * .012 + (0 if d > 1.0 or s > 0 else (r.random() - .5) * .16)))
    # The opening's floor and the courses under it.
    for c in range(3):
        for row, y in enumerate((2.62, 3.22)):
            x = -.62 - .3 * (c % 2)
            while x < .62: w = .52 + r.random() * .14; L.append((Vector((x + w / 2, y, top - .90 - c * .285)), (w, .585, .27), 0)); x += w + .012
    # What came off: big broken blocks where they fell.
    for i in range(17): q = hit + Vector((r.uniform(-.50, .55), r.uniform(-.55, .30), -.28 - .34 * r.random())); s = r.uniform(.10, .27); L.append((q, (s * 1.3, s, s * .8), Euler_(r)))
    a = stones(L, mat, 2, 5, .016, soot, "wall")
    return [a]
def Euler_(r): return Matrix.Rotation(r.random() * 6, 4, Vector((r.random() - .5, r.random() - .5, r.random() - .5)).normalized())
def bridge(mat):
    """Two arches of cut stone over the river, a pier with a cutwater, low walls either side of the road."""
    BR = json.load(open(ST)); a_, b_ = [BR["roads"][0][i] for i in BR["bridge"]]; p0, p1 = Vector((b_[0] * .05, b_[1] * .05, .02)), Vector((a_[0] * .05, a_[1] * .05, .02)); d = p1 - p0; Lh = Vector((d.x, d.y)).length; a = math.atan2(d.y, d.x); r = random.Random(9); L = []; hw = 4.75; w0 = lambda u, v, z: Vector((p0.x + math.cos(a) * u - math.sin(a) * v, p0.y + math.sin(a) * u + math.cos(a) * v, p0.z + (z)))
    A = [(Lh * .26, 1.45), (Lh * .74, 1.45)]; ins = lambda u, z: any(((u - c) / R) ** 2 + ((z + 1.75) / 1.35) ** 2 < 1 for c, R in A)
    for s in (-1, 1):
        for c in range(8):
            z = -.10 - c * .33; u = -1.2 - .3 * (c % 2)
            while u < Lh + 1.2:
                w = .62 + r.random() * .3
                if not ins(u + w / 2, z): L.append((w0(u + w / 2, s * (hw - .16 + r.random() * .03), z), (w - .012, .42, .32), a))
                u += w
        for c, R in A:       # voussoirs, proud of the face
            for i in range(17): t = math.pi * (i + .5) / 17; L.append((w0(c + math.cos(t) * (R + .16), s * (hw - .02), -1.75 + math.sin(t) * 1.50), (.44, .52, .47), Matrix.Rotation(a, 4, "Z") @ Matrix.Rotation(-t, 4, "Y")))
        u = -1.5
        while u < Lh + 1.5: w = 1.42 + r.random() * .2; L.append((w0(u + w / 2, s * (hw - .14), .30), (w - .012, .46, .46), a)); L.append((w0(u + w / 2 + .3, s * (hw - .14), .68), (w - .012, .44, .32), a)); L.append((w0(u + w / 2 + .1, s * (hw - .14), .92), (w - .012, .66, .18), a)); u += w
        for u in (-1.5, Lh * .5, Lh + 1.5): L.append((w0(u, s * (hw - .06), .20), (1.0, .96, 1.2), a)); L.append((w0(u, s * (hw - .06), 1.12), (.94, .90, .66), a)); L.append((w0(u, s * (hw - .06), 1.53), (1.24, 1.2, .20), a)); L.append((w0(u, s * (hw - .06), 1.74), (.62, .6, .26), a))
        for q, (du, dv, da) in enumerate(((.95, .30, .35), (1.75, .75, .62), (2.4, 1.35, .85))): [L.append((w0(e + g * du, s * (hw - .05 + dv), .28 - q * .06 + c * .34), (.98, .44, .33), a + s * g * da)) for e, g in ((-1.5, -1), (Lh + 1.5, 1)) for c in range(-1, 2 - (q == 2))]
    for c in range(8):
        for s in (-1, 1): L.append((w0(Lh * .5, s * (hw + .25), -1.35 - c * .33), (.86, .9, .32), a)); L.append((w0(Lh * .5, s * (hw + .72), -1.45 - c * .33), (.62, .62, .32), Matrix.Rotation(a + .785, 4, "Z")))
        for v in (-3.4, -2.1, -.8, .5, 1.8, 3.1): L.append((w0(Lh * .5, v, -1.1 - c * .33), (.8, 1.32, .32), a))
    o = stones(L, mat, 5, 3, .014, None, "bridge")
    # The vaults' undersides and the road over the top.
    V, F = [], []
    for c, R in A:
        n0 = len(V)
        for i in range(25): t = math.pi * i / 24; V += [w0(c + math.cos(t) * R, -hw + .2, -1.75 + math.sin(t) * 1.35), w0(c + math.cos(t) * R, hw - .2, -1.75 + math.sin(t) * 1.35)]
        F += [(n0 + 2 * i, n0 + 2 * i + 1, n0 + 2 * i + 3, n0 + 2 * i + 2) for i in range(24)]
    va = mesh(V, F, "vault", mat, True); road = M2("deck", "#a79b84", 0, .85); g = road.node("NewGeometry").outputs["Position"]; road.set("Base Color", road.mx(road.ramp(road.noise(1.1, 9, .7, vec=g), [(.3, "#857962"), (.7, "#b8aa8c")]), "#94784f", road.ramp(road.noise(.8, 8, .7, vec=g), [(.5, "#000000"), (.72, "#cccccc")]))); road.bump(road.noise(18, 8, .7, vec=g), .3, .03)
    if HAND: road = clay("deck", "#e3bd82", 0, .85)
    N = 24; V = [w0(-1.7 + (Lh + 3.4) * i / N, v, .02 + .05 * (1 - (v / hw) ** 2)) for i in range(N + 1) for v in (-hw + .25, 0, hw - .25)]; dk = mesh(V, [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for i in range(N) for j in (0, 1)], "deck", road, True)
    return [o, va, dk], w0, a, Lh
# ---------------------------------------------------------------- the gun
def turret_gun(live=5, flash=False):
    """The wall gun from its breech. Local: barrel along +Y, breech face at the origin looking back at the gunner."""
    g = empty(); X = (-math.pi / 2, 0, 0); ol = paint("gunpaint", "#5d6858", "#4a5548", dirt="#5a5040", wear="#a8aaa2", z1=.01, metal=.12); st = plain("gsteel", "#8b9298", .95, .30, k=.10); dk = plain("gdark", "#1b1f24", .7, .42, k=.08); br = Mat("gbrass", "#c79137", 1.0, .27); br.bump(br.noise(40, 5), .05, .01); red = Mat("gred", "#8e2016", .2, .4)
    if HAND: br, red = clay("gbrass", "#eda23a", 0, .42, .10, .5), clay("gred", "#d8342a", 0, .45)
    # Barrel: chamber, jacket with its bands, long taper, muzzle brake with ports.
    lathe([(0, 0), (.150, 0), (.186, .012), (.200, .035), (.200, .30), (.190, .32), (.182, .335), (.182, .62), (.198, .635), (.198, .70), (.182, .715), (.165, .74), (.150, 1.28), (.160, 1.29), (.160, 1.36), (.146, 1.37), (.112, 1.42), (.094, 2.52), (.105, 2.54), (.105, 2.60), (.094, 2.62), (.092, 2.72), (.140, 2.75), (.146, 2.78), (.146, 2.86), (.108, 2.885), (.108, 2.93), (.146, 2.955), (.146, 3.05), (.108, 3.075), (.108, 3.12), (.144, 3.14), (.146, 3.17), (.146, 3.24), (.130, 3.26), (.070, 3.26), (.070, 3.0)], 72, rot=X, mat=ol, parent=g)
    # Breech: a stepped steel door, its hinge and long lever, bolts all round, and a black dial with a rim for the reload ring.
    lathe([(.0, -.030), (.098, -.030), (.104, -.026), (.106, -.012), (.150, -.012), (.156, -.006), (.156, .01)], 72, rot=X, mat=dk, parent=g); lathe([(.150, -.020), (.156, -.026), (.166, -.026), (.172, -.018), (.172, .02), (.150, .02)], 72, rot=X, mat=st, parent=g); lathe([(.106, -.034), (.110, -.038), (.117, -.038), (.120, -.032), (.120, 0), (.106, 0)], 72, rot=X, mat=st, parent=g)
    for i in range(16): a = math.tau * i / 16; cyl(.0085, .02, (math.cos(a) * .185, .008, math.sin(a) * .185), X, st, 6, 0, parent=g)
    lathe([(0, -.062), (.030, -.062), (.036, -.056), (.036, -.02), (.052, -.02), (.052, 0)], 40, rot=X, mat=st, parent=g)
    for i in range(6): a = math.tau * i / 6 + .3; cyl(.007, .012, (math.cos(a) * .074, -.032, math.sin(a) * .074), X, st, 6, 0, parent=g)
    box((.07, .10, .15), (.225, .03, .02), mat=ol, bev=.012, parent=g); cyl(.018, .17, (.232, -.015, .02), mat=st, seg=20, bev=.004, parent=g); tube([(.03, -.055, -.02), (.10, -.085, -.07), (.17, -.075, -.15), (.205, -.06, -.215)], .0125, st, 10, g); sphere(.026, (.21, -.06, -.232), red, 4, g)
    # Recoil cylinders over and beside the barrel, held by strapped collars; cradle under.
    for x, z, R, y1 in ((-.168, -.105, .046, 1.30), (.168, -.105, .046, 1.30)):
        lathe([(0, 0), (R * .7, 0), (R, .02), (R, y1 - .06), (R * 1.12, y1 - .055), (R * 1.12, y1), (R * .5, y1 + .01), (R * .5, y1 + .16), (0, y1 + .16)], 32, (x, .14, z), X, ol, g); lathe([(0, -.012), (R * .55, -.012), (R * .60, -.004), (R * .60, .02)], 24, (x, .14, z), X, st, g)
    for y in (.30, .82, 1.36):
        for x in (-.168, .168): lathe([(.046, -.022), (.056, -.022), (.056, .022), (.046, .022)], 32, (x, y, -.105), X, st, g)
        lathe([(.183, -.02), (.198, -.02), (.198, .02), (.183, .02)], 56, (0, y, 0), X, st, g) if y < 1 else None
    box((.36, 1.55, .10), (0, .78, -.20), mat=ol, bev=.02, parent=g)
    for s in (-1, 1): box((.035, 1.5, .16), (s * .195, .80, -.13), mat=ol, bev=.01, parent=g); [cyl(.011, .02, (s * .215, .14 + i * .165, -.13), (0, math.pi / 2, 0), st, 8, 0, parent=g) for i in range(9)]
    # Trunnions, side frames and the laying wheels.
    for s in (-1, 1):
        cyl(.085, .10, (s * .255, .78, -.06), (0, math.pi / 2, 0), st, 36, .01, parent=g); cyl(.11, .05, (s * .285, .78, -.06), (0, math.pi / 2, 0), ol, 40, .01, parent=g)
        o = loft([(-.62, [(s * .25, .38), (s * .33, .38), (s * .33, 1.20), (s * .25, 1.20)]), (-.10, [(s * .25, .62), (s * .33, .62), (s * .33, .96), (s * .25, .96)]), (.02, [(s * .25, .70), (s * .33, .70), (s * .33, .88), (s * .25, .88)])], ol, g, .012)
    w = empty((-.36, .22, -.27), (0, 0, .18), g); w.scale = (.8,) * 3; o = bm_obj(lambda bm: None, "e"); bpy.data.objects.remove(o)
    lathe([(.112 + .013 * math.cos(t), .013 * math.sin(t)) for t in [math.tau * i / 14 for i in range(15)]], 48, rot=X, mat=st, parent=w, sharp=180); lathe([(0, -.02), (.026, -.02), (.026, .02), (0, .02)], 24, rot=X, mat=st, parent=w)
    for i in range(4): a = math.tau * i / 4 + .4; tube([(0, 0, 0), (math.cos(a) * .112, 0, math.sin(a) * .112)], .009, st, 8, w)
    cyl(.016, .09, (.08, -.05, .078), X, red, 20, .005, parent=w); cyl(.02, .22, (0, .12, 0), X, st, 20, 0, parent=w)
    # The trial's shield: two angled plates of riveted steel either side of the gun, braced on their inner edge.
    for s in (-1, 1):
        t_ = s * -.30; at_ = lambda u, z, y=0: (s * .70 + u * math.cos(t_) - y * math.sin(t_), .30 + u * math.sin(t_) + y * math.cos(t_), z)
        box((.78, .030, .60), at_(0, -.30), (0, 0, t_), ol, .010, parent=g); box((.80, .050, .040), at_(0, .005, -.012), (0, 0, t_), st, .010, parent=g); box((.040, .050, .58), at_(-s * .37, -.30, -.022), (0, 0, t_), st, .010, parent=g)
        for i in range(5):
            for z in (-.075, -.42): cyl(.017, .022, at_(-.30 + i * .15, z, -.022), (-math.pi / 2, 0, t_), st, 12, .006, parent=g)
    # Gunner's sight on the left.
    cyl(.034, .30, (-.245, .40, .20), X, dk, 28, .006, parent=g); cyl(.043, .06, (-.245, .23, .20), X, dk, 28, .008, parent=g); cyl(.028, .01, (-.245, .197, .20), X, Mat("glens", "#112233", 0, .05, Coat_Weight=1).emit("#59b7e8", .5), 28, 0, parent=g); box((.05, .10, .07), (-.215, .42, .15), mat=ol, bev=.008, parent=g)
    # The ready rack: five cups on a bracket by the breech, a shell in each that is left.
    rk = empty((.385, .0, -.02), (0, 0, -.42), g); sh = []
    box((.13, .74, .025), (0, .30, -.20), mat=ol, bev=.008, parent=rk); box((.02, .74, .10), (.066, .30, -.13), mat=ol, bev=.006, parent=rk); box((.12, .04, .05), (-.10, .18, -.21), mat=ol, bev=.006, parent=rk); box((.12, .04, .05), (-.10, .46, -.21), mat=ol, bev=.006, parent=rk)
    for i in range(5):
        y = .02 + i * .142; lathe([(.040, -.19), (.054, -.19), (.054, -.12), (.050, -.115), (.050, -.13), (.040, -.13)], 28, (0, y, 0), mat=st, parent=rk)
        if i >= live: lathe([(0, -.185), (.046, -.185)], 24, (0, y, 0), mat=dk, parent=rk); continue
        lathe([(0, -.17), (.044, -.17), (.047, -.16), (.047, -.15), (.041, -.145), (.044, -.135), (.043, .11), (.036, .135), (.034, .165), (.0345, .17)], 40, (0, y, 0), mat=br, parent=rk); lathe([(.0345, .165), (.0355, .17), (.0355, .182), (.034, .186), (.0325, .235), (.026, .285), (.014, .325), (.004, .342), (0, .343)], 40, (0, y, 0), mat=plain("shell", "#4c5348", .3, .38, k=.0), parent=rk); lathe([(.0350, .190), (.0355, .192), (.0350, .206), (.0340, .207)], 32, (0, y, 0), mat=red, parent=rk)
    return g
GUNP = Vector((.02, 1.62, EYE.z - 1.30)); GUNA = (math.radians(-17), 0, math.radians(7.0)); GUNS = .90
def place_gun(g): g.location = GUNP; g.rotation_mode = "XYZ"; g.rotation_euler = GUNA; g.scale = (GUNS,) * 3
# ---------------------------------------------------------------- the attack
def put(t, x, y, th, tur, k=S, tilt=(0, 0)):
    r, H, T = t; r.location = (x, y, ground_z(x, y)); r.rotation_euler = (tilt[0], tilt[1], th); r.scale = (k,) * 3; T.rotation_euler = (0, 0, tur); return t
def kids(o):
    out = [o]
    for c in o.children: out += kids(c)
    return out
def throw_track(t, side=1):
    """The near track is hit: it snaps at the front, whips up and spills off the wheels."""
    H = t[1]; L = [o for o in kids(H) if o.name.startswith("link") and o.location.x * side > 0]; n = len(L); keep = int(n * .36); r = random.Random(3); x0 = L[0].location.x
    P = [Vector(p) for p in ((x0, -2.45, .75), (x0 + .15, -3.0, 1.30), (x0 + .35, -3.7, 1.75), (x0 + .55, -4.5, 1.55), (x0 + .75, -5.0, .85), (x0 + .95, -5.4, .18), (x0 + 1.2, -6.3, .08))]
    def at(q): q = min(.999, max(0, q)) * (len(P) - 1); i = int(q); f = q - i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
    fly = 40
    for i, o in enumerate(L):
        if i < keep: continue
        j = i - keep
        if j < fly: a, b = at(j / fly), at((j + 1) / fly); o.location = a; d = b - a; o.rotation_mode = "QUATERNION"; o.rotation_quaternion = d.to_track_quat("Y", "Z") @ Matrix.Rotation(.12 * j * .3, 3, "Y").to_quaternion()
        elif j < fly + 5: o.location = Vector((x0 + .3 + r.random() * 1.2, -3.6 + r.random() * 1.6, 1.9 + r.random() * 1.6)); o.rotation_euler = (r.random() * 6, r.random() * 6, r.random() * 6)
        else: bpy.data.objects.remove(o)
def attack():
    o = {}
    o["heavy"] = put(heavy("#68735a", "#465043"), -2.72, 18.3, .26, -.17); o["medium"] = put(medium("#8a8450", "#5d6039"), 3.0, 25.75, -1.18, .62); throw_track(o["medium"], 1)
    o["scout1"] = put(scout(), 1.2, 39.25, .62, -.3, S * 1.12); o["scout1"][0].location.z = 1.70; o["scout2"] = put(scout("#9a8a62", "#746a48"), 9.6, 53.4, -1.45, .35, S * 1.15); return o
def wreck():
    r, H, T = medium("#2a2623", "#1a1715"); put((r, H, T), -12.2, 58.5, 1.9, 0, S * 1.2, (.0, .10)); T.location = (1.9, -1.3, .55); T.rotation_euler = (2.5, .4, .9); return r, H, T
# ---------------------------------------------------------------- land
def land():
    me = bpy.data.meshes.new("ground"); x, y, z = Z["x"], Z["y"], Z["z"]; ny, nx = x.shape; me.vertices.add(nx * ny); me.vertices.foreach_set("co", np.stack([x, y, z], -1).astype(np.float32).ravel()); i = np.arange(nx * ny).reshape(ny, nx); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4); n = len(q); me.loops.add(n * 4); me.loops.foreach_set("vertex_index", q.ravel()); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n) * 4); me.polygons.foreach_set("loop_total", np.full(n, 4)); me.update(); me.shade_smooth()
    uv = me.uv_layers.new(name="uv"); uv.data.foreach_set("uv", np.stack([Z["u"].ravel()[q.ravel()], Z["v"].ravel()[q.ravel()]], -1).astype(np.float32).ravel()); m = Mat("ground", "#777777", 0, .92); t = m.node("TexImage"); t.image = bpy.data.images.load(str(OUT / "ground-c.webp")); m.set("Base Color", t.outputs[0]); tn = m.node("TexImage"); tn.image = bpy.data.images.load(str(OUT / "ground-n.webp")); tn.image.colorspace_settings.name = "Non-Color"; nm = m.node("NormalMap"); nm.inputs[0].default_value = 1.0; m.l.new(tn.outputs[0], nm.inputs[1]); m.set("Normal", nm.outputs[0]); m.set("Specular IOR Level", .25); g = obj("ground", me, m)
    w = Mat("water", "#1d3436", 0, .06); c = w.coord("Object"); w.bump(w.noise(2.6, 5, .6, 1.2, vec=c), .22, .08); w.set("Specular IOR Level", .9); wo = mesh([(-90, 5, -.42), (90, 5, -.42), (90, 62, -.42), (-90, 62, -.42)], [(0, 1, 2, 3)], "water", w); return g, wo
def cards(names=("grass", "reed", "bush", "pine", "oak")):
    F = np.load(OUT / "foliage.npz"); tex = {"grass": "grass", "reed": "reed", "bush": "leaf", "pine": "needle", "oak": "leaf"}; out = []
    for n in names:
        v = F[n + "_v"]; q = len(v) // 4; me = bpy.data.meshes.new(n); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel()); me.loops.add(len(v)); me.loops.foreach_set("vertex_index", np.arange(len(v))); me.polygons.add(q); me.polygons.foreach_set("loop_start", np.arange(q) * 4); me.polygons.foreach_set("loop_total", np.full(q, 4)); me.update(); me.uv_layers.new(name="uv").data.foreach_set("uv", F[n + "_u"].ravel()); k = me.attributes.new("k", "FLOAT", "POINT"); k.data.foreach_set("value", F[n + "_k"]); me.shade_smooth(); me.normals_split_custom_set_from_vertices([tuple(a) for a in F[n + "_n"]])
        m = Mat(n, "#888888", 0, .85); t = m.node("TexImage"); t.image = bpy.data.images.load(str(OUT / (tex[n] + ".webp"))); h = m.node("HueSaturation"); m.l.new(t.outputs[0], h.inputs["Color"]); at = m.node("Attribute", attribute_name="k"); m.l.new(m.math("ADD", m.math("MULTIPLY", at.outputs["Fac"], .6), .75), h.inputs["Value"]); m.set("Base Color", h.outputs[0]); m.set("Alpha", m.math("GREATER_THAN", t.outputs[1], .45)); m.set("Specular IOR Level", .15); out.append(obj(n, me, m))
    P = Z["pine"]; tr = plain("bark", "#4a3626", 0, .95, k=0); [cyl(.16 * (.6 + .5 * p[4]), 5.2 * (.62 + .53 * p[4]), (p[0], p[1], p[2] + 2.5 * (.62 + .53 * p[4])), mat=tr, seg=8, bev=0, r2=.04) for p in P[:60]]
    for p in Z["oak"]: k = .7 + .4 * p[4]; cyl(.22 * k, 3.6 * k, (p[0], p[1], p[2] + 1.7 * k), mat=tr, seg=10, bev=0, r2=.12 * k)
    r = random.Random(8); o = stones([((p[0], p[1], p[2] + .02), [(.22 + .75 * p[4] ** 3) * f for f in (1.3, 1.0, .75)], Euler_(r)) for p in Z["rock"]], stone_mat("grey", "#7a756c", "#9c958a", "#56524c"), 6, 4, .05, None, "rocks"); out.append(o); return out
def mountains():
    # Two ranges beyond the hills, ridged and gullied, snow on the high shaded ground.
    out = []
    for k, (y0, y1, x1, hh, bx, n) in enumerate(((420, 640, 380, 84, 10, 460), (230, 340, 250, 36, -60, 360))):
        ny = n // 3; V = []; q = lambda x, y, s: noise.ridged_multi_fractal(Vector((x / s + 9.1 * k, y / s, 3.7 * k)), .9, 2.1, 8, 1.0, 2.0)
        for j in range(ny):
            for i in range(n):
                x = -x1 + 2 * x1 * i / (n - 1); y = y0 + (y1 - y0) * j / (ny - 1); t = j / (ny - 1); e = math.sin(math.pi * min(1, t * 1.25) ** .9) if t < .8 else max(0, math.sin(math.pi * min(1, t * 1.25) ** .9)); w = .62 + .55 * noise.noise(Vector((x / (120 if k == 0 else 70) + 4 * k, 5.2 + k, 0))) + .35 * math.exp(-((x - bx) / (70 if k == 0 else 50)) ** 2); V.append((x, y, 2 + hh * e * w * (.35 + .42 * q(x, y, 95 if k == 0 else 60))))
        o = mesh(V, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(ny - 1) for i in range(n - 1)], "mountain", None, True); m = M2("mount" + str(k), "#777777", 0, 1.0); g = m.node("NewGeometry"); pz = m.node("SeparateXYZ"); m.l.new(g.outputs["Position"], pz.inputs[0]); nz = m.node("SeparateXYZ"); m.l.new(g.outputs["Normal"], nz.inputs[0]); no = m.noise(.09, 9, .7, vec=g.outputs["Position"])
        col = m.mx("#3f4148", "#77736f", no); col = m.mx(col, "#4b5738" if k else "#555a4a", m.math("MULTIPLY", m.ramp(nz.outputs[2], [(.62, "#000000"), (.80, "#ffffff")]), m.math("SUBTRACT", 1.0, m.math("DIVIDE", pz.outputs[2], 46 if k == 0 else 60), True)))
        if k == 0: col = m.mx(col, "#e6ecf4", m.math("MULTIPLY", m.ramp(m.math("ADD", m.math("DIVIDE", pz.outputs[2], 104), m.math("MULTIPLY", no, .35)), [(.62, "#000000"), (.74, "#ffffff")]), m.ramp(nz.outputs[2], [(.42, "#000000"), (.60, "#ffffff")])))
        haze = m.node("Emission", {"Color": hx("#a9b4cc" if k == 0 else "#97a0ae"), "Strength": .80}); mx = m.node("MixShader", {0: .52 if k == 0 else .30}); m.set("Base Color", col); m.l.new(m.b.outputs[0], mx.inputs[1]); m.l.new(haze.outputs[0], mx.inputs[2]); m.l.new(mx.outputs[0], m.n["Material Output"].inputs[0]); o.data.materials.append(m.m); out.append(o)
    return out
def castle(mat, x=19, y=127, f=.52):
    # The ruined keep on the skyline, kept from today's screen.
    z = ground_z(x, y) - .8; X0 = Vector((x, y, z)); FV = lambda p: X0 + (Vector(p) - X0) * f; r = random.Random(6); L = []
    def tower(cx, cy, w, h, broken=0):
        for c in range(int(h / 1.1)):
            for s in range(4):
                a = s * math.pi / 2
                for i in range(3): 
                    if c > h / 1.1 - 3 and r.random() < broken: continue
                    L.append((FV((cx + math.cos(a) * w / 2 - math.sin(a) * (i - 1) * w / 3, cy + math.sin(a) * w / 2 + math.cos(a) * (i - 1) * w / 3, z + .55 + c * 1.1)), (1.0, w / 3 + .1, 1.08), a))
        for s in range(4):
            a = s * math.pi / 2
            for i in range(3):
                if r.random() > broken: L.append((FV((cx + math.cos(a) * (w / 2 + .15) - math.sin(a) * (i - 1) * w / 2.6, cy + math.sin(a) * (w / 2 + .15) + math.cos(a) * (i - 1) * w / 2.6, z + int(h / 1.1) * 1.1 + .7)), (1.1, w / 5.2, 1.2), a))
    tower(x, y, 7.5, 18, .1); tower(x - 11, y - 2, 5.2, 13, .5); tower(x + 11.5, y - 1, 5.6, 14.5, .2); tower(x + 21, y + 2, 4.6, 9.5, .7)
    for x0, x1, h in ((x - 9, x - 3, 8), (x + 3, x + 9, 9), (x + 13, x + 19, 6)):
        for c in range(int(h)):
            for i in range(int((x1 - x0) / 1.5)):
                if c > h - 3 and r.random() < .3: continue
                L.append((FV((x0 + .75 + i * 1.5, y - 1, z + .5 + c)), (1.48, 1.4, .98), 0))
    L = [(c, tuple(q * f for q in s), a) for c, s, a in L]; return stones(L, mat, 3, 2, .03, None, "castle")
def light(exp=.62, samples=40):
    reset(samples, "AgX", "AgX - Medium High Contrast", exp); world_gradient("#86a6d8", "#e2cdb0", "#6a5a48", 1.25); sun(SUN, 5.6, "#ffd09a", 1.2)
def cam(shift=0): return camera(EYE, EYE + Vector((0, math.cos(math.radians(PITCH)), -math.sin(math.radians(PITCH)))), fov=FY, up="Y")
def setcam():
    c = cam(); c.data.sensor_fit = "VERTICAL"; c.data.angle_y = math.radians(FY); return c
if __name__ == "__main__" and want("view"):
    k = .5; light(.62, 12); mountains(); castle(stone_mat("ruin", "#7d7a78", "#8f8b86", "#686562")); land(); cards(); sm_ = stone_mat(); wall(sm_); bridge(stone_mat("bridge", "#a89f8c", "#cfc6b0", "#827a68")); g = turret_gun(); place_gun(g); attack(); wreck(); setcam(); render("../assets/.build/v.webp", 390, 792)
TUR, ORG = set(), {}
TC = {"h": ("#c8432c",) * 2, "m": ("#2f8a5b",) * 2, "s": ("#f2b52c",) * 2} if HAND else {"h": (), "m": (), "s": ()}
def stage(only=None):
    """Everything, by name, so a look can draw it whole or bake it part by part."""
    G = {}; w = lambda n: only is None or n in only
    if w("mountains"): G["mountains"] = mountains()
    if w("castle"): G["castle"] = [castle(stone_mat("ruin", "#7d7a78", "#8f8b86", "#686562"))]
    if w("wall"): G["wall"] = wall(stone_mat("sand", "#8f8370", "#b2a58c", "#6f6556"))
    if w("bridge"): G["bridge"] = bridge(stone_mat("bridge", "#a89f8c", "#cfc6b0", "#827a68"))[0]
    if w("gun"): g = turret_gun(); place_gun(g); G["gun"] = kids(g)
    if any(w(k) for k in ("heavy", "medium", "scout1", "scout2")):
        for k, t in attack().items(): G[k] = kids(t[0])
    for n, f, c in (("t-heavy", heavy, TC["h"]), ("t-medium", medium, TC["m"]), ("t-scout", scout, TC["s"]), ("t-heavyx", heavy, TC["h"])):
        if only and n in only: r, Hh, T = f(*c); r.location = (0, 0, 0); n[-1] == "x" and throw_track((r, Hh, T), 1); G[n] = kids(r); TUR.update(o.name for o in kids(T)); ORG[n] = tuple(T.location)
    if w("wreck"): G["wreck"] = kids(wreck()[0])
    return G
if __name__ == "__main__" and "passes" in sys.argv:
    light(.62, 44); G = stage(); land(); cards(); setcam(); s = bpy.context.scene; ids = {}
    for i, (k, L) in enumerate(G.items()):
        ids[k] = i + 1
        for o in L: o.pass_index = i + 1
    vl = bpy.context.view_layer
    for p in ("use_pass_z", "use_pass_normal", "use_pass_object_index", "use_pass_diffuse_color", "use_pass_ambient_occlusion"): setattr(vl, p, True)
    s.render.resolution_x, s.render.resolution_y = 780, 1584; im = s.render.image_settings
    try: im.media_type = "MULTI_LAYER_IMAGE"
    except Exception as e: print(e)
    im.file_format = "OPEN_EXR_MULTILAYER"; im.color_depth = "16"; s.render.filepath = "../assets/.build/passes.exr"
    if "rack" in sys.argv: r = s.render; r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = .58, 1, 0, .36; r.filepath = r.filepath.replace("passes.exr", "rack.exr")
    bpy.ops.render.render(write_still=True); json.dump(ids, open("../assets/.build/ids.json", "w")); print("wrote passes", ids, flush=True)
SIZE = {"t-heavyx": 2048, "t-heavy": 2048, "t-medium": 2048, "t-scout": 2048, "heavy": 2048, "medium": 2048, "gun": 2048, "wall": 2048, "bridge": 2048, "scout1": 1024, "scout2": 1024, "wreck": 1024, "castle": 1024, "rocks": 1024, "mountains": 2048}
def bake(name, L):
    """One mesh, one map: colour with its wear, dust and corner shade; roughness and metal beside it."""
    n = SIZE[name]; s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); mats = []; ob = []
    for o in L:
        if o.type not in ("MESH", "CURVE"): continue
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(q)
        if not me.materials and o.data.materials: [me.materials.append(m) for m in o.data.materials]
        ob.append(q); at = me.attributes.new("tur", "FLOAT", "POINT"); at.data.foreach_set("value", np.full(len(me.vertices), float(o.name in TUR)))
    for o in L: o.hide_render = True; o.hide_set(True)
    bpy.ops.object.select_all(action="DESELECT"); [o.select_set(True) for o in ob]; bpy.context.view_layer.objects.active = ob[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name="uv"); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.0012, area_weight=.2, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT"); print(name, "tris", sum(len(p.vertices) - 2 for p in o.data.polygons), flush=True)
    s.cycles.samples = 24 if HAND else 6; s.cycles.use_denoising = False; s.render.bake.margin = 4; s.render.bake.use_clear = True; R = {}
    for kind in ("c", "r", "m"):
        im = bpy.data.images.new(name + kind, n, n, alpha=False, float_buffer=False); im.colorspace_settings.name = "sRGB" if kind == "c" else "Non-Color"
        for m in {sl.material for sl in o.material_slots if sl.material}:
            t = m.node_tree; b = t.nodes.get("Principled BSDF"); e = t.nodes.get("bakeE") or t.nodes.new("ShaderNodeEmission"); e.name = "bakeE"; e.inputs[1].default_value = 1; k = b.inputs[{"c": "Base Color", "r": "Roughness", "m": "Metallic"}[kind]]
            [t.links.remove(l) for l in list(e.inputs[0].links)]
            if k.is_linked: t.links.new(k.links[0].from_socket, e.inputs[0])
            else: v = k.default_value; e.inputs[0].default_value = tuple(v) if kind == "c" else (v, v, v, 1)
            t.links.new(e.outputs[0], t.nodes["Material Output"].inputs[0]); i = t.nodes.get("bakeI") or t.nodes.new("ShaderNodeTexImage"); i.name = "bakeI"; i.image = im; t.nodes.active = i
        if kind != "c": s.cycles.samples = 1
        bpy.ops.object.bake(type="EMIT"); R[kind] = np.array(im.pixels[:], np.float32).reshape(n, n, 4)
    f = lambda a, nm, q: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]).save(OUT / nm, "WEBP", quality=q, method=4)
    f(R["c"][..., :3], f"{name}-c.webp", 90); f(np.stack([np.ones((n, n)), R["r"][..., 0], R["m"][..., 0]], -1), f"{name}-m.webp", 86)
    keep = o.data; mt = bpy.data.materials.new(name)
    lights = {}   # lamps, lenses and glass keep their own light
    for i, sl in enumerate(o.material_slots):
        if sl.material and sl.material.name.split(".")[0] in ("lamp", "glens", "lens"): lights[i] = sl.material.name.split(".")[0]
    lm = {k: bpy.data.materials.new(k) for k in set(lights.values())}
    for i, sl in enumerate(o.material_slots): sl.material = lm[lights[i]] if i in lights else mt
    for a in list(o.data.attributes):
        if a.name in ("tone", "soot"): o.data.attributes.remove(a)
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
    if name in ORG:
        bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_mode(type="VERT"); bpy.ops.mesh.select_all(action="DESELECT"); bpy.ops.object.mode_set(mode="OBJECT"); tv = np.zeros(len(o.data.vertices)); o.data.attributes["tur"].data.foreach_get("value", tv); o.data.vertices.foreach_set("select", tv > .5); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.separate(type="SELECTED"); bpy.ops.object.mode_set(mode="OBJECT")
        L2 = list(bpy.context.selected_objects); o.name = "hull"; t = [x for x in L2 if x is not o][0]; t.name = "turret"; t.data.transform(Matrix.Translation(-Vector(ORG[name]))); t.location = ORG[name]; [x.select_set(True) for x in (o, t)]
    for x in bpy.context.selected_objects:
        if "tur" in x.data.attributes: x.data.attributes.remove(x.data.attributes["tur"])
    bpy.ops.export_scene.gltf(filepath=str(OUT / f"{name}.glb"), use_selection=True, export_format="GLB", export_yup=True, export_apply=False, export_materials="EXPORT", export_image_format="NONE", export_animations=False); print("wrote", name, flush=True)
if __name__ == "__main__" and "bake" in sys.argv:
    names = sys.argv[sys.argv.index("bake") + 1:]; light(.6, 6); G = stage(names); bpy.context.view_layer.update()
    if "rocks" in names: r = random.Random(8); G["rocks"] = [stones([((p[0], p[1], p[2] + .02), [(.22 + .75 * p[4] ** 3) * f for f in (1.3, 1.0, .75)], Euler_(r)) for p in Z["rock"] if not HAND or p[1] > 18], stone_mat("grey", "#7a756c", "#9c958a", "#56524c"), 6, 4, .05, None, "rocks")]
    for k in names: bake(k, G[k])
