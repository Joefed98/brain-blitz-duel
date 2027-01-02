"""Roll Over. Sports: a snow park on a clear winter morning. Sun, long blue shadows, pines, a lodge. The snow is the prize, so you can see who has eaten what."""
from props import *
from mathutils import noise as nz
def segd(X, Y, P):
    d = np.full_like(X, 99.)
    for (a, b), (c, e) in zip(P[:-1], P[1:]): vx, vy = c - a, e - b; t = np.clip(((X - a) * vx + (Y - b) * vy) / (vx * vx + vy * vy + 1e-9), 0, 1); d = np.minimum(d, np.hypot(X - a - t * vx, Y - b - t * vy))
    return d
def ground(trails, W=17.5, H=11.5, nx=240, ny=160):
    """Snow with grass showing wherever a ball has been."""
    xs = np.linspace(-W, W, nx + 1); ys = np.linspace(-H, H, ny + 1); X, Y = np.meshgrid(xs, ys); J = np.array([[nz.noise(V((x * 1.7, y * 1.7, 0))) * .16 + nz.noise(V((x * 5, y * 5, 3))) * .06 for x in xs] for y in ys]); B = np.zeros_like(X); L = np.zeros_like(X)
    for P, w in trails: d = segd(X, Y, P) + J; B = np.maximum(B, np.clip((w - d) / .16, 0, 1)); L += .16 * np.exp(-((d - w - .14) / .15) ** 2)
    N = np.array([[nz.noise(V((x * .45, y * .45, 9))) * .12 for x in xs] for y in ys]); Z = N * (1 - B) + L * (1 - B) - .13 * B + J * .15 * (1 - B); PV = np.stack([X, Y, Z], -1).reshape(-1, 3); n = nx + 1
    me = make(None, PV, [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(ny) for i in range(nx)]); at = me.attributes.new("bare", "FLOAT", "POINT"); at.data.foreach_set("value", B.reshape(-1).astype(np.float32))
    m = D.materials.new("snow"); t, NN, LK = nodes(m); p = NN["Principled BSDF"]; a = NN.new("ShaderNodeAttribute"); a.attribute_name = "bare"; co = NN.new("ShaderNodeTexCoord"); n1 = NN.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = 2.2; n1.inputs["Detail"].default_value = 8; LK.new(co.outputs["Object"], n1.inputs["Vector"])
    g = NN.new("ShaderNodeValToRGB"); g.color_ramp.elements[0].position = .3; g.color_ramp.elements[0].color = lin("#4c8f35"); g.color_ramp.elements[1].position = .7; g.color_ramp.elements[1].color = lin("#86bd48"); LK.new(n1.outputs[0], g.inputs[0]); x = NN.new("ShaderNodeMix"); x.data_type = "RGBA"; LK.new(a.outputs[2], x.inputs[0]); x.inputs[6].default_value = lin("#f3f7ff"); LK.new(g.outputs[0], x.inputs[7]); LK.new(x.outputs[2], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = .75; p.inputs["Subsurface Weight"].default_value = .12; p.inputs["Subsurface Radius"].default_value = (.3, .5, 1); p.inputs["Subsurface Scale"].default_value = .15
    b = NN.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .35; b.inputs["Distance"].default_value = .06; n2 = NN.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 14; n2.inputs["Detail"].default_value = 6; LK.new(co.outputs["Object"], n2.inputs["Vector"]); LK.new(n2.outputs[0], b.inputs["Height"]); LK.new(b.outputs[0], p.inputs["Normal"]); obj(me, m)
    # tufts on the bare ground
    q = random.Random(3); ok = np.argwhere(B > .9); tuft = [make(("tuft", i), [(.02 * k, 0, 0) for k in (-1, 1)] + [(.05 * i - .05, 0, .16)] + [(-.07, .02, 0), (-.04, .02, 0), (-.11, .02, .12)] + [(.05, -.02, 0), (.08, -.02, 0), (.12, -.02, .13)], [(0, 1, 2), (3, 4, 5), (6, 7, 8)], False) for i in range(3)]; gm = [mat("#5f9f3c", .8), mat("#8cc24d", .8)]
    for j, i in (ok[q.randrange(len(ok))] for _ in range(1500)) if len(ok) else (): o = obj(tuft[q.randrange(3)], gm[q.randrange(2)], (X[j, i], Y[j, i], -.13), (0, 0, q.random() * 6), q.uniform(.8, 1.7))
def snowmat(): return mat("#f6f9ff", .7, sss=.15, bump=.9, bs=3.2, key=("snowball",), detail=9)
def ballmesh(seed):
    k = ("snowball", seed)
    if k not in MESH: me = blob(u=80, v=50); P = [p.co * (1 + .045 * nz.fractal(p.co * 2.4 + V((seed * 5, 0, 0)), 1, 2, 4)) for p in me.vertices]; make(k, P, [tuple(q.vertices) for q in me.polygons])
    return MESH[k]
def sball(id, x, y, r, yaw=0, pose="run", expr="grin", s=1.15, stuck=(), z=0, rider=True, **k):
    """A player's ball, a band in their colour round it, the player running on top, and whoever is stuck to it."""
    c = (x, y, r * .97 - .08 + z); obj(ballmesh(int(abs(x * 7 + y * 3)) % 4), snowmat(), c, (x, y, 1), r); p = CAST[id]; out = []
    for tl in (.0,): obj(torus(1.012, .055, 120, 10), mat(p["c"], .45, coat=.3, emit=p["c"], ek=.35), c, (.30, .16, yaw), (r, r, r)); obj(torus(1.012, .018, 120, 8), mat(p["c2"], .4), c, (.30, .16, yaw), (r * 1.004, r * 1.004, r * 1.9))
    if rider: out.append(mascot(id, V(c) + V((0, 0, r * .985)), yaw, pose, expr, s, ring=False, **k))
    for sid, az, el, ex in stuck:
        d = V((math.cos(el) * math.sin(az), -math.cos(el) * math.cos(az), math.sin(el))); m = mascot(sid, (0, 0, 0), 0, "star", ex, s * .95, ring=False); R = m["root"]; R.location = V(c) + d * (r * 1.02 + .12) + V((0, 0, -.9 * s)); R.rotation_euler = (-el * .5, .25 * math.sin(az * 5), az); out.append(m)
    q = random.Random(int(r * 10)); [obj(rockblob(), snowmat(), (x + q.uniform(-1, 1) * r * 1.1, y - r * .5 + q.uniform(-.4, .3), z + .05), (q.random() * 6, 0, 0), q.uniform(.05, .13) * r ** .5) for _ in range(9)]
    return out
def rockblob(): return ballmesh(1)
def pine(at, h=4, seed=0):
    k = ("pine", seed % 3)
    if k not in MESH:
        q = random.Random(seed); gr, sn, tr = mat("#2f7a4d", .8, bump=.6, bs=9, var=.4, vs=4, var2="#1c5236"), snowmat(), mat("#7a5436", .8, bump=.5); o = [obj(cyl(.13, .7, .02, 12), tr)]
        for i in range(5):
            r, z = 1.0 - i * .19, .42 + i * .56; pts = 9; a0 = q.random(); 
            for m, dz, rr in ((gr, 0, 1), (sn, .075, .86)): o.append(obj(lathe([(r * rr, 0), (r * .82 * rr, .10), (r * .34 * rr, .55), (.02, .95 if i == 4 else .8)], 22), m, (0, 0, z + dz), (0, 0, a0)))
        for ob in o[1:]:
            me = ob.data.copy(); ob.data = me
            for v in me.vertices: a = math.atan2(v.co.y, v.co.x); l = math.hypot(v.co.x, v.co.y); f = 1 + .14 * math.cos(9 * a) * min(1, l * 1.4); v.co.x *= f; v.co.y *= f; v.co.z -= .07 * l * (math.cos(9 * a) + 1)
        MESH[k] = join(o, "pine")
    inst(MESH[k], at, (0, 0, seed * 1.3), h / 3.6)
def lodge(at, yaw=0, s=1):
    g = empty(at, (0, 0, yaw), s); lg = mat("#a5673a", .65, bump=.5, bs=7, var=.4, vs=2, var2="#74431f"); [obj(cyl(.17, 6, .05, 16), lg, (0, y, .2 + i * .31), (0, math.pi / 2, 0), parent=g) for i in range(8) for y in (-1.9, 1.9)]; [obj(cyl(.17, 4.2, .05, 16), lg, (x, 0, .35 + i * .31), (math.pi / 2, 0, 0), parent=g) for i in range(8) for x in (-2.7, 2.7)]
    obj(box(5.3, 3.7, 2.6, .05), mat("#8a532c", .7), (0, 0, 1.4), parent=g); obj(make(None, [(-2.7, -1.9, 2.7), (-2.7, 1.9, 2.7), (-2.7, 0, 4.4), (2.7, -1.9, 2.7), (2.7, 1.9, 2.7), (2.7, 0, 4.4)], [(0, 1, 2), (3, 5, 4)], False), lg, parent=g)
    for sd in (-1, 1): a = math.atan2(1.7, 1.9); obj(box(6.8, 2.95, .14, .04), mat("#6d4226", .7), (0, sd * 1.25, 3.45), (-sd * a, 0, 0), parent=g); obj(box(6.95, 3.0, .32, .15, 4), snowmat(), (0, sd * 1.24, 3.64), (-sd * a, 0, 0), parent=g)
    obj(box(1.1, .1, 1.9, .03), mat("#e8392f", .4, coat=.5), (0, -2.06, 1.05), parent=g); [obj(box(1.15, .1, .95, .03), mat("#fff0c0", .2, emit="#ffc766", ek=2.2), (x, -2.06, 1.55), parent=g) for x in (-1.6, 1.6)]; [obj(box(w, .06, h, .01), mat("#f8f4ea", .5), (x + dx, -2.13, 1.55), parent=g) for x in (-1.6, 1.6) for w, h, dx in ((1.2, .07, 0), (.07, 1.0, 0))]; obj(box(.6, .6, 1.5, .05), mat("#9a9aa6", .8, bump=.7, bs=8), (1.6, .7, 4.3), parent=g); obj(box(.72, .72, .2, .08), snowmat(), (1.6, .7, 5.1), parent=g)
def mount(x, y, h, w, seed):
    def f(u, v): a, b = (u - .5) * 2, (v - .5) * 2; r = max(0, 1 - math.hypot(a, b)); n = nz.ridged_multi_fractal(V((a * 1.8 + seed, b * 1.8, 0)), 1, 2, 5, 1, 2); return (x + a * w, y + b * w * .7, h * (r ** 1.1) * (.62 + .24 * n) - .5)
    m = D.materials.new("mt"); t, N, L = nodes(m); p = N["Principled BSDF"]; ge = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); L.new(ge.outputs["Normal"], s.inputs[0]); r = N.new("ShaderNodeValToRGB"); E = r.color_ramp.elements; E[0].position = .42; E[0].color = lin("#7387ad"); E[1].position = .60; E[1].color = lin("#eef4ff"); L.new(s.outputs[2], r.inputs[0]); L.new(r.outputs[0], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = .9; obj(grid(90, 70, f), m)
def setting(trails):
    world([(-1, "#dbe8f7"), (0, "#e4f2ff"), (.10, "#b9defb"), (.45, "#4b9fe6"), (1, "#2a74cc")], k=.8); light("SUN", (-9, -4, 9), e=4.4, angle=.02, c="#fff0d4"); light("AREA", (4, -18, 12), (0, 0, 1), 900, "#dfeaff", 10); ground(trails)
    W, H = 16.6, 10.4; bank = lambda a, b, r=.8: obj(tube([V(a).lerp(V(b), i / 14) + V((0, 0, .12 * math.sin(i * 1.7))) for i in range(15)], [r * (1 + .10 * math.sin(i * 2.3)) for i in range(15)], 18, 4), snowmat())
    bank((-W, H, .1), (W, H, .1), .9); bank((-W, -H, .1), (-W, H, .1)); bank((W, -H, .1), (W, H, .1))
    for i in range(23): x = -W + 1.5 * i; obj(cyl(.07, 1.5, .02, 10), mat("#e8392f" if i % 2 else "#2f86d8", .4, coat=.5), (x, H - .1, 1.45)); obj(plate([(0, 0), (.62, .16), (0, .36)], 0, .02), mat("#e8392f" if i % 2 else "#2f86d8", .6), (x + .05, H - .1, 1.8), (math.pi / 2, 0, 0))
    obj(grid(40, 14, lambda u, v: ((u - .5) * 110, H + .6 + v * 46, .25 + 3.4 * v ** 1.4 + .8 * nz.noise(V((u * 9, v * 5, 2))))), snowmat()); r = random.Random(8)
    for i in range(46): x = r.uniform(-34, 34); y = H + 6.5 + r.random() ** 1.3 * 26; v = (y - H - .6) / 46; (abs(x - 9) < 5.4 and y < H + 13) or pine((x, y, .1 + 3.4 * v ** 1.4), r.uniform(3.8, 6.6), i)
    for i in range(4): pine((-15.4 + i * 1.6 - (i % 2), H + 3.2 + (i % 2) * 1.5, .3), 4.4 + i % 3, i + 50)
    lodge((9, H + 6.2, .45), -.18, 1.15); F = lambda i, t: ((t - .5) * 17 - 3.4, H + 1.6 + i * .95, .75 + i * .38, 0); crowd([(0, 24), (1, 22)], F, s=.95)
    for x, y, h, w, sd in ((-30, 95, 34, 34, 1), (8, 110, 44, 42, 5), (44, 100, 34, 36, 9), (-66, 110, 36, 36, 3)): mount(x, y, h, w, sd)
    bunting((-16, H + .8, 4.6), (-5, H + .8, 4.6), .8, 16, size=.45); bunting((-5, H + .8, 4.6), (5, H + .8, 4.6), .8, 16, size=.45); [obj(cyl(.08, 4.6, .02, 12), mat("#fbf8f0", .4), (x, H + .8, 2.4)) for x in (-16, -5, 5)]
def tv4():
    setting([([(-16, -5), (-11, -7), (-6, -4.5), (-3.6, -.5)], 1.75), ([(13, 6.5), (10.5, 3), (7.6, 1.8)], .8), ([(3, -8), (6.4, -7.6), (7.3, -5.4)], .75), ([(-13, 7.6), (-9, 6.4), (-3, 7.2), (1.2, 5.8)], .85)])
    ms = sball("priya", -3.2, .1, 2.65, .45, "run", "grin", 1.5, [("jo", .55, .05, "scream")]) + sball("sam", 6.2, 1.2, 1.25, -.75, "run2", "shock", 1.5) + sball("nkechi", 7.0, -4.6, 1.05, .5, "run", "fierce", 1.5); camera((0, -26.2, 10.9), (.6, .8, 4.25), 44); return ms
def tv16():
    setting([([(-16, -7), (-11, -6), (-7, -2.6), (-4.4, .4)], 1.8), ([(16, 4), (11, 5.6), (6.8, 4.2)], 1.45), ([(-15, 6), (-11, 7.4), (-7.8, 6.8)], .8), ([(2, -9), (4, -6.5), (7, -5.0)], .8), ([(15, -9), (12.4, -5), (11.9, -2.4)], .7), ([(-10, -9.8), (-6, -8.6), (-3, -6.4)], .7), ([(-2, 9), (1.5, 8.2)], .7), ([(14, 9.5), (12.6, 8)], .7)])
    ms = sball("priya", -4.2, .9, 2.5, .3, "run", "grin", 1.32, [("jo", -.95, .05, "scream"), ("oskar", .12, -.12, "scream"), ("hana", 1.15, .05, "shock")]) + sball("kit", 5.6, 4.0, 1.95, -.5, "run2", "roar", 1.32, [("bart", .35, -.02, "worry")]) + sball("sam", 6.6, -4.2, 1.15, -.3, "run", "shock", 1.32) + sball("nkechi", -10.4, 6.6, 1.15, .6, "run", "fierce", 1.32) + sball("ali", 11.0, -1.4, 1.05, -.6, "run2", "shock", 1.32) + sball("rowan", -2.6, -6.0, 1.05, .4, "run", "grin", 1.32) + sball("freya", 1.0, 7.6, 1.1, .2, "run2", "happy", 1.32) + sball("bilal", 12.4, 7.2, 1.1, -.5, "run", "fierce", 1.32) + sball("tamsin", -10.8, -3.6, 1.05, .7, "run", "roar", 1.32) + sball("lu", 2.4, -3.0, 1.0, -.3, "run2", "shock", 1.32)
    ms += [mascot("dev", (-7.2, -6.2, -.05), .3, "cheer", "happy", 1.32), mascot("marcus", (1.4, 1.2, .5), -.2, "fly", "scream", 1.32, ring=False)]; camera((0, -28.2, 18.2), (.2, 1.2, 2.45), 47); return ms
def moment():
    setting([([(-16, 2), (-10, 2.6), (-4, 1.6), (1.5, .3)], 2.2)]); ms = sball("priya", 1.8, .2, 3.0, 0, rider=False, stuck=[("sam", -.62, .30, "scream"), ("jo", .22, -.02, "scream"), ("nkechi", .95, .32, "scream")], s=1.7); ms.append(mascot("priya", (-6.6, -.4, 1.2), .65, "cheer", "happy", 1.7, ring=False)); smoke((-1.4, -.4, 0), 1.5, "#ffffff", 14, 3, .2); smoke((4.6, -1.0, 0), 1.1, "#ffffff", 8, 4, .2); camera((0, -20.5, 6.8), (.0, .4, 2.9), 42); return ms
def phone():
    setting([([(-3, 9), (-1.5, 4), (-1.4, -1), (-1.4, -3)], 1.0)]); ms = sball("sam", -1.4, -3.4, 1.45, .12, "run", "happy", 1.7) + sball("priya", 3.6, 5.4, 2.6, -.3, "run", "grin", 1.6); camera((-1.6, -14.4, 5.6), (-1.4, 0, 2.95), 27, 780, 1688, fstop=1.6, focus=11, shift=(0, -.40)); return ms
FRAMES = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
