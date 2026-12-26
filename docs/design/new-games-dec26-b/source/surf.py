"""Solar Surf: a wave of plasma thrown off a star, ridden left to right by the Captain. Seen from three-quarters on, so the barrel is a barrel.
The wave runs along x. Its section is an ellipse: th = -90 is the trough, 0 the wall at its steepest, 90 overhead, 200 the thrown lip landing.
Screen places come from the rules: x is the gap to the break, y the height up the face."""
from base import *
PHI = math.radians(40); D_ = 18; Wm = 6.3; Hm = Wm * H2 / W2; RY, RZ = 2.3, 2.75; XB = -1.75
def fbm(p, o=5): return NZ.fractal(V(p), 1.0, 2.1, o)
sx = lambda x: XB + x * 5.0
th = lambda y: math.radians(-74 + y * 104)  # height up the face, as an angle round the section
def size(x): return 1.0 - .035 * max(0, x - .5)
def at_(x, a, r=1.0, wob=0): k = size(x) * r; return (x, RY * k * math.cos(a), RZ * (k * math.sin(a)) + (1 - size(x)) * -RZ)
def fire(name, stops, scale, k, dist=1.0, detail=9, rough=.6, skew=0, bump=.4, lipk=0):
    """Living fire: noise pulled out into streaks and run through a ramp of heat, lit from inside."""
    if name in MATS: return MATS[name]
    m = D.materials.new(name); t, N, L = nodes(m); p = N["Principled BSDF"]; u = N.new("ShaderNodeUVMap"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (*scale, 1); mp.inputs["Rotation"].default_value = (0, 0, skew); n = N.new("ShaderNodeTexNoise"); n.inputs["Detail"].default_value = detail; n.inputs["Scale"].default_value = 1; n.inputs["Roughness"].default_value = rough; n.inputs["Distortion"].default_value = dist; r = N.new("ShaderNodeValToRGB"); E = r.color_ramp.elements
    for i, (q, c) in enumerate(stops): e = E[i] if i < 2 else E.new(q); e.position = q; e.color = lin(c)
    L.new(u.outputs[0], mp.inputs[0]); L.new(mp.outputs[0], n.inputs["Vector"]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = k; p.inputs["Base Color"].default_value = lin("#240604"); p.inputs["Roughness"].default_value = .22; p.inputs["Coat Weight"].default_value = .6
    if lipk:  # it burns brighter where the lip is thin
        sp = N.new("ShaderNodeSeparateXYZ"); L.new(u.outputs[0], sp.inputs[0]); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .30; mr.inputs[2].default_value = 1; mr.inputs[3].default_value = k; mr.inputs[4].default_value = k * lipk; L.new(sp.outputs[1], mr.inputs[0]); L.new(mr.outputs[0], p.inputs["Emission Strength"])
    b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = bump; b.inputs["Distance"].default_value = .08; L.new(n.outputs[0], b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"]); MATS[name] = m; return m
FACE = lambda: fire("face", [(.37, "#12020c"), (.48, "#560a12"), (.55, "#c2300a"), (.63, "#ff7a14"), (.74, "#ffd06a")], (60, 2.6), .62, .7, skew=.12, lipk=2.0)
SEA = lambda: fire("sea", [(.40, "#07010a"), (.53, "#2c0612"), (.64, "#8a1a08"), (.76, "#ff7a1c")], (9, 22), .42, 1.4)
FOAM = lambda: fire("foam", [(.30, "#7c1605"), (.42, "#f2560f"), (.54, "#ffab3d"), (.66, "#ffe6a0"), (.8, "#fffaf0")], (12, 12), 1.25, 2.4, detail=12, rough=.72)
def reach_of(x, lim, tube):
    """How far round the section the lip has been thrown, at a place along the wave."""
    base = 72 + 74 * max(0, min(1, (1.9 - x) / 3.6)) ** 1.5
    if tube is None: return base
    u = max(0, min(1, (tube + .55 - x) / .75)); u = u * u * (3 - 2 * u); return base + (212 - base) * u
def wave(tube=None, seed=2):
    """Trough, wall and thrown lip in one skin."""
    x0, x1, n, m = -6.5, 9.5, 260, 110; a0 = math.radians(-90)
    def f(u, v):
        x = x0 + (x1 - x0) * u; top = math.radians(reach_of(x, 0, tube) + 7 * fbm((x * 1.3, seed, 0)) + 3 * math.sin(x * 6)); a = a0 + (top - a0) * v; w = fbm((x * .8, a * 1.1, seed)) * .10 + .02 * math.sin(x * 9 + a * 2); y_, z_ = at_(x, a, 1 + w * min(1, 3 * v))[1:]
        if a > math.pi / 2: q = (a - math.pi / 2); y_ -= .35 * q; z_ -= .10 * q * q
        return (x + .25 * max(0, a), y_, z_)
    obj(grid(n, m, f), FACE()); edge = [f(i / n, 1) for i in range(n + 1)]; E_ = [p for p in edge if p[0] > XB - .4]; obj(bk.tube(E_[::3], .035, 8, 2), glow("#ffe6a8", 5)); r = np.random.default_rng(seed)
    for i in range(46):  # spray torn off the lip
        p = E_[r.integers(0, len(E_) - 1)]; sparks(p, 9, ["#ffd27a", ORANGE, "#fff2c8"][i % 3], 8, .03, r.uniform(.3, .9), seed=i, size=.017, spread=(.7, .6, .7), dirn=(-.8, -.2, .6 if tube is None or p[2] > 1 else -.2), cone=.8, stretch=3)
    # the flat ahead of the wave, running out under us
    obj(grid(90, 70, lambda u, v: (-9 + u * 22, .3 - (v ** 1.3) * 17, -RZ + .02 + fbm((u * 14, v * 11, 4)) * .16 * min(1, v * 6) - .03)), SEA())
def breaker(x, seed=0, back=8):
    """Where it comes down: a wall of white fire that chases him. Its front edge is at x."""
    def f(u, v):
        a = math.radians(-100 + 300 * v); e = x + fbm((a * 1.6, 2, seed)) * .30 - .25; q = u ** .7; rr = 1.0 - .72 * max(0, 1 - q * 3) ** 1.5 + fbm((q * 6, a * 2.2, seed)) * .22 * (.3 + q); p = at_(e - q * back, a, rr); return (p[0], p[1] - .3 * q, p[2] - .1)
    obj(grid(110, 150, f), FOAM()); r = np.random.default_rng(seed)
    for i in range(90):  # tongues of it reaching after him
        a = math.radians(r.uniform(-88, 150)); q = r.uniform(.15, 1.02); p = at_(x - .45 - .5 * (1 - q), a, q); w = r.uniform(.5, 1.0); d = (w * .77, w * .64, r.uniform(-.2, .95)); flame(p, d, r.uniform(.5, 1.5), r.uniform(.10, .24), "#fff0b8", "#ff6a14", .30, seed=i)
    sparks((x - .1, -.2, -.3), 420, "#ffd98a", 9, .3, 3.0, seed=seed, size=.017, spread=(.6, .9, 1.4), dirn=(.45, -.2, .15), cone=1.0, stretch=2.4)
    for a in (-60, 20, 110): p = at_(x + .1, math.radians(a), .55); light("POINT", p, (0, 0, 0), 190, "#ff9a3d", .5)
def glowing(x1):
    """The pocket: the bright part of the face, that pays."""
    n, m = 34, 12; V_, A = [], []; x0 = XB - .2
    for j in range(n + 1):
        a = th(-.06 + 1.10 * j / n)
        for i in range(m + 1): u = i / m; V_.append(at_(x0 + (x1 - x0) * u, a, .975)); A.append((.50 * (1 - u) ** .8 + .07) * min(1, 5 * j / n, 5 * (1 - j / n)))
    k = m + 1; fade(V_, [(j * k + i, j * k + i + 1, (j + 1) * k + i + 1, (j + 1) * k + i) for j in range(n) for i in range(m)], A, "#ffcf6a", 1.5, "pocket"); P = [at_(x1, th(j / 30), .972) for j in range(31)]; obj(bk.tube(P, .022, 8, 1), glow("#ffe9a8", 4))
def mouth(x):
    """The way out, ringed in cyan light."""
    P = [at_(x + .20 * max(0, a), a, .955) for a in np.linspace(math.radians(-86), math.radians(200), 80)]; P = [(p[0], p[1] - (.35 * (a - math.pi / 2) if a > math.pi / 2 else 0), p[2] - (.10 * (a - math.pi / 2) ** 2 if a > math.pi / 2 else 0)) for p, a in zip(P, np.linspace(math.radians(-86), math.radians(200), 80))]; obj(bk.tube(P, .036, 10, 1), glow(CYAN, 8)); light("POINT", (x + .3, -.8, .3), (0, 0, 0), 60, CYAN, .4)
def surfboard(at, ang, pose, tilt=0, k=1.0, rider=True, yaw=0):
    g = empty(at, (tilt, -ang, yaw)); L_, w = 1.30, .27; pts = []
    for t in np.linspace(0, tau, 60, endpoint=False): c, s = math.cos(t), math.sin(t); pts.append((L_ * c * k, w * np.sign(s) * abs(s) ** .8 * (1 - .28 * (c > 0) * c * c) * k))
    navy = mat("#0c2a4a", .14, .2, coat=1); obj(bk.plate(pts, -.035, .035, .02), navy, parent=g); obj(bk.tube([(a, b, .0) for a, b in pts], .034, 8, 1, True), glow(CYAN, 7), parent=g)
    obj(bk.plate([(a * .86, b * .74) for a, b in pts], .036, .042, 0), mat("#123c66", .20, coat=1, emit=CYAN, ek=.18), parent=g); obj(bk.plate([(p[0] * .62 + .1, p[1] * .30) for p in HE.BOLT] if hasattr(HE, "BOLT") else [(.1, .1), (-.1, 0), (0, 0), (-.1, -.1), (.1, 0), (0, 0)], .042, .050, 0), glow(GOLD, 3), parent=g)
    for y in (-.12, .12): obj(bk.plate([(-1.15, 0), (-.92, 0), (-1.16, -.24)], -.01, .01, 0), mat(CYAN, .1, coat=1, alpha=.6), (0, y, -.03), (math.pi / 2, 0, 0), parent=g)
    if rider: person("captain", (0, 0, .045), 0, pose, parent=g, fine=2.0 if not DRAFT else 1.6)
    return g
def wake(X, y, a, k=1.0):
    """The line he has cut in the face, and the fire he throws off it."""
    P = []
    for t in np.linspace(1, 0, 46): x = X - 3.1 * t * (.55 + .45 * math.cos(a * (1 - t))) - .75 * math.cos(a) * (1 - t); yy_ = y - (.42 * math.sin(a) * t * (1 - .8 * t)) - .11 * math.sin(a) * (1 - t); P.append(at_(x, th(yy_), .965))
    V0, A, Fc = [], [], []; n = len(P)
    for i, p in enumerate(P):
        t = i / (n - 1); w = .05 + .20 * t; q = th(0) * 0; ang = math.atan2(p[2] / RZ, p[1] / RY); s_ = (0, -RY * math.sin(ang), RZ * math.cos(ang)); l = math.hypot(*s_[1:])
        for d, al in ((-1, 0), (0, .95 * t), (1, 0)): V0.append((p[0], p[1] + s_[1] / l * w * d, p[2] + s_[2] / l * w * d)); A.append(al)
    for i in range(n - 1): Fc += [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4)]
    fade(V0, Fc, A, "#fff3cf", 4 * k, "wake"); e = P[-1]; sparks(e, 210, "#fff0c0", 10, .1, 1.8, seed=6, size=.018, spread=(.7, .6, .7), dirn=(-.7, -.7, .45 if a <= .2 else -.2), cone=.75, stretch=3)
def sky_():
    """The star the wave is thrown off, and black space above it."""
    world([(-1, "#200503"), (0, "#2a0806"), (.10, "#0a0308"), (1, "#010106")], 1); cam = C.scene.camera; C.view_layer.update(); M = cam.matrix_world; h = math.tan(cam.data.angle / 2); far = lambda u, v, d: M @ V(((u - .5) * 2 * h * d, (.5 - v) * 2 * h * d * H2 / W2, -d)); r_ = np.random.default_rng(3); q3 = (M.to_3x3() @ V((1, 0, 0)), M.to_3x3() @ V((0, 1, 0))); V_ = []
    for i in range(330): p = far(r_.uniform(0, 1), r_.uniform(0, .6), 95); z = r_.uniform(.02, .07) * (2 if r_.random() < .06 else 1); V_ += [tuple(p - q3[0] * z), tuple(p - q3[1] * z), tuple(p + q3[0] * z), tuple(p + q3[1] * z)]
    noshadow(obj(make(None, V_, [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(len(V_) // 4)], False), glow("#ffeedd", 2.0))); at = far(.30, .20, 80); R = 2 * h * 80 * .33; me = blob(1, 1, 96, 60)
    m = D.materials.new("sun"); t, N, L = nodes(m); N.clear(); co = N.new("ShaderNodeTexCoord"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 3.2; n.inputs["Detail"].default_value = 10; n.inputs["Distortion"].default_value = 1.2; r = N.new("ShaderNodeValToRGB"); E = r.color_ramp.elements; E[0].position, E[0].color = .34, lin("#d8430a"); E[1].position, E[1].color = .66, lin("#ffd98a"); e = N.new("ShaderNodeEmission"); e.inputs[1].default_value = 1.1; o = N.new("ShaderNodeOutputMaterial"); L.new(co.outputs["Object"], n.inputs[0]); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], e.inputs[0]); L.new(e.outputs[0], o.inputs[0]); noshadow(obj(me, m, at, s=R)); disc(far(.30, .20, 82), R * 2.5, "#ff6a1a", .8, .7)
    # arches of plasma standing off the star
    for i in range(4): a = 2.2 + i * .75; c = at + (q3[0] * math.cos(a) + q3[1] * math.sin(a)) * R; P = [tuple(c + (q3[0] * math.cos(a + (t - .5) * .5) + q3[1] * math.sin(a + (t - .5) * .5)) * R * .45 * math.sin(t * math.pi) + (q3[0] * -math.sin(a) + q3[1] * math.cos(a)) * R * .5 * (t - .5)) for t in np.linspace(0, 1, 24)]; noshadow(obj(bk.tube(P, R * .022, 8, 1), glow(ORANGE, 2.4)))
def scene(fr, name, pose=None, small=False, tube=None, after=None, spp=56, board=True, at=None, ang=None, wk=True, ring=True):
    """at: (gap, height) if the picture moves him on a moment from the stored one."""
    reset(); s, x = fr["s"], fr["x"]; tgt = (.42, 0, .62); camera((tgt[0] + D_ * math.sin(PHI), tgt[1] - D_ * math.cos(PHI), 2.9), tgt, 2 * math.degrees(math.atan(Wm / 2 / D_)), W2, H2); sky_()
    q = x["tube"]; r = tube if tube is not None else (q["reach"] if q else None); r = None if r in (None, 0) else sx(r); wave(r); breaker(XB + (q["back"] * 5 if q and tube is None else 0), 3); glowing(sx(x["pocket"]))
    if r is not None and ring: mouth(r + .30)
    gx, gy = at or (s["x"], s["y"]); a = s["a"] if ang is None else ang; X = sx(gx); t = th(gy); P = at_(X, t, .955); lean = .50 * (t + math.pi / 2)
    if board: surfboard(P, a, pose or ("tube" if s["inTube"] else "climb" if a > .2 else "crouch"), tilt=lean, yaw=.0)
    if board and wk: wake(X, gy, a)
    light("AREA", (X + 4.5, -7, 5), (X, P[1], P[2] + .8), 900, "#ffe9d0", 2.0); light("AREA", (X + 3.0, P[1] - 3, P[2] - .2), (X, P[1], P[2] + .9), 260, "#9fe8ff", 1.5); light("AREA", (X - 2.0, P[1] - .6, P[2] + 2.2), (X, P[1], P[2] + 1), 380, "#ffb45a", 1.0)
    if after: after(V(P))
    return go(name, spp, small=small)
F_ = lambda k, a="a": ST[k]["frames"][a]
def flying(P):
    for (x, y, z, c, r_, sd) in ((-1.2, -3, 3.4, GOLD, 1.6, 1), (2.6, -2, 3.7, CYAN, 1.4, 2)): sparks(P + V((x, y, z)), 150, c, 11, .3, r_, seed=sd, size=.024, spread=(1, .8, 1), stretch=4.5)
    sparks(P + V((-.7, -.2, .3)), 260, "#fff0c0", 11, .2, 3.0, seed=8, size=.022, spread=(.8, .8, .8), dirn=(-.9, -.5, .5), cone=.9, stretch=4)
def wipe(P):
    surfboard(P + V((1.35, -1.1, 1.9)), 1.05, None, tilt=.9, rider=False, yaw=.5); person("captain", P + V((.35, -1.0, .2)), .75, "wipe", tilt=(0, -.35, 0), fine=2.0 if not DRAFT else 1.6)
    sparks(P + V((0, -.9, .6)), 380, "#ffd27a", 11, .3, 3.0, seed=9, size=.024, spread=(1, .7, 1), dirn=(.6, -.3, .8), cone=1.1, stretch=3); r = np.random.default_rng(5)
    for i in range(26): a = r.uniform(-.3, 3.0); flame(P + V((-.4 + math.cos(a) * .5, -.6, .2 + math.sin(a) * .6)), (math.cos(a) * .77 + .2, math.cos(a) * .64 + .1, math.sin(a) + .3), r.uniform(.8, 1.9), r.uniform(.12, .28), "#fff6d8", ORANGE, .4, seed=i + 90)
SHOTS = {
 "easy": lambda: scene(F_("surfEasy"), "surf-easy"), "expert": lambda: scene(F_("surfExpert"), "surf-expert", pose="tube", at=(.33, .30), ang=-.22),
 "win": lambda: scene(F_("surfWin"), "surf-win", pose="soul", at=(.62, .26), ang=.08, after=flying), "loss": lambda: scene(F_("surfLoss"), "surf-loss", board=False, at=(.16, .40), tube=0, after=wipe),
 "s1": lambda: scene(F_("surfStory", "1"), "surf-s1", small=True), "s2": lambda: scene(F_("surfStory", "2"), "surf-s2", small=True), "s3": lambda: scene(F_("surfStory", "3"), "surf-s3", small=True, tube=.16, ring=False),
 "s4": lambda: scene(F_("surfStory", "4"), "surf-s4", small=True, pose="tube", at=(.30, .36), ang=-.15), "s5": lambda: scene(F_("surfStory", "5"), "surf-s5", small=True, at=(.56, .20), ang=.05, pose="crouch", after=flying), "s6": lambda: scene(F_("surfStory", "6"), "surf-s6", small=True, pose="climb", at=(.16, .74), ang=.5),
}
if __name__ == "__main__":
    warm([("captain", p, 1.6 if DRAFT else 2.0) for p in ("crouch", "climb", "tube", "soul", "wipe")])
    for w in sys.argv[1:] or SHOTS: SHOTS[w]()
