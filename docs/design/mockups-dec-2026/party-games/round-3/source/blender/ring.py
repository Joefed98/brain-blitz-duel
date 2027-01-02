"""Ring Out. Action: a carved stone ring breaking up over a volcano at night. Everything warm comes from below; one cool light from above keeps the players' colours true."""
from props import *
RI, RO, N = 4.35, 6.9, 16
def stone(c="#59566b", dk="#2b2838", k=None): return mat(c, .62, bump=1.6, bs=5, var=.75, vs=1.3, var2=dk, rv=.18, spec=.5, key=("stone", c, k))
def lava(z=-9, size=130):
    m = D.materials.new("lava"); t, NN, L = nodes(m); NN.clear(); co = NN.new("ShaderNodeTexCoord"); n = NN.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = .18; n.inputs["Detail"].default_value = 5; L.new(co.outputs["Object"], n.inputs["Vector"]); ad = NN.new("ShaderNodeVectorMath"); ad.operation = "MULTIPLY_ADD"; ad.inputs[1].default_value = (5, 5, 0); L.new(n.outputs["Color"], ad.inputs[0]); L.new(co.outputs["Object"], ad.inputs[2])
    v = NN.new("ShaderNodeTexVoronoi"); v.feature = "DISTANCE_TO_EDGE"; v.inputs["Scale"].default_value = .19; L.new(ad.outputs[0], v.inputs["Vector"]); r = NN.new("ShaderNodeValToRGB"); E = r.color_ramp.elements; E[0].position = 0; E[0].color = lin("#ffd25a", 3.2); E[1].position = .05; E[1].color = lin("#ff7a18", 1.8); [(lambda e, c, k: setattr(e, "color", lin(c, k)))(E.new(p), c, k) for p, c, k in ((.13, "#d2300a", .9), (.24, "#5c1208", .35), (.42, "#1d0a10", .16))]; L.new(v.outputs["Distance"], r.inputs[0])
    e = NN.new("ShaderNodeEmission"); e.inputs[1].default_value = 1.15; L.new(r.outputs[0], e.inputs[0]); o = NN.new("ShaderNodeOutputMaterial"); L.new(e.outputs[0], o.inputs[0]); obj(grid(1, 1, lambda u, v: ((u - .5) * size, (v - .5) * size, z)), m)
def rock(seed, s=1, u=26, v=16):
    k = ("rock", seed)
    if k not in MESH:
        from mathutils import noise as nz
        P = [Vv.co.copy() for Vv in blob(u=u, v=v).vertices]; P = [p * (1 + .55 * nz.fractal(p * 1.3 + V((seed * 7, 0, 0)), 1, 2, 4) + .25 * abs(nz.noise(p * 2.7 + V((0, seed, 0))))) for p in P]; make(k, P, [tuple(q.vertices) for q in blob(u=u, v=v).polygons], False)
    return MESH[k]
def crater():
    from mathutils import noise as nz
    def f(u, v): a = u * tau; r = 27 + 10 * v + 5 * nz.fractal(V((math.cos(a) * 2.2, math.sin(a) * 2.2, v * 3)), 1, 2, 5); return (r * math.cos(a), r * math.sin(a), -10 + v * (17 + 6 * nz.noise(V((math.cos(a) * 1.7, math.sin(a) * 1.7, 4)))))
    obj(grid(150, 34, f), stone("#4a3f52", "#1c1622", "w"))
    q = random.Random(5)
    for i in range(16): a = q.uniform(0, tau); d = q.uniform(11, 23); obj(rock(i % 5), stone("#40384a", "#17131d", "r"), (d * math.cos(a), d * math.sin(a), -9 + q.uniform(-.4, 1.2)), (q.random() * 6, q.random() * 6, q.random() * 6), q.uniform(1, 2.8))
    for i in range(9): a = q.uniform(0, tau); d = q.uniform(9, 17); obj(rock(i % 5), stone("#57506a", "#2b2838", "f"), (d * math.cos(a), d * math.sin(a) + 3, q.uniform(-6, 0)), (q.random() * 6, q.random() * 6, 0), q.uniform(.25, .8))
def wedge(a0, a1, r0, r1, h=.75):
    k = ("wedge", round(a1 - a0, 4), r0, r1, h)
    if k not in MESH: n = 8; w = a1 - a0; pts = [(r0 * math.cos(-w / 2 + w * i / n), r0 * math.sin(-w / 2 + w * i / n)) for i in range(n + 1)] + [(r1 * math.cos(w / 2 - w * i / n), r1 * math.sin(w / 2 - w * i / n)) for i in range(n + 1)]; plate(pts, -h, 0, .07, k)
    return MESH[k]
def cracks(parent, seed, r0=RI + .1, r1=RO - .15, w=tau / N):
    q = random.Random(seed); hot = glow("#ff8a24", 5.5)
    for b in range(4):
        a = q.uniform(-.36, .36) * w; r = r0 if b < 2 else q.uniform(r0 + .7, r1 - .7); P = [(r * math.cos(a), r * math.sin(a), .012)]
        while r < r1 and len(P) < 9: r += q.uniform(.25, .5); a = max(-.44 * w, min(.44 * w, a + q.uniform(-.055, .055))); P.append((r * math.cos(a), r * math.sin(a), .012))
        if len(P) > 1: obj(tube(P, [.055 * (1 - .75 * i / len(P)) for i in range(len(P))], 6, 1), hot, parent=parent, s=(1, 1, .45))
def ring(gone=(), hot=(), falling=()):
    s1, s2 = stone("#7a778e", "#4b475c", "a"), stone("#6a6780", "#403c50", "b"); br = mat("#c98a3c", .28, 1, bump=.3, bs=12, var=.3, vs=4, var2="#7a4a1c")
    obj(cyl(RI - .06, .85, .08, 120), s1, (0, 0, -.85)); obj(lathe([(RI - .1, -.8), (3.4, -2.2), (1.6, -4.6), (.3, -6.6), (0, -6.8)], 40, smooth=False), stone("#4a4658", "#221f2c", "c"))
    for r, w in ((4.0, .10), (2.2, .07)): obj(torus(r, w, 128, 8), br, (0, 0, .0), s=(1, 1, .28))
    for i in range(12): a = i * tau / 12; obj(box(1.62, .075, .05, .015), br, (3.1 * math.cos(a), 3.1 * math.sin(a), .0), (0, 0, a)); obj(cyl(.13, .05, .02, 6), br, (4.0 * math.cos(a), 4.0 * math.sin(a), 0), (0, 0, a))
    bz = [(.12, .84), (-.48, -.10), (-.04, -.10), (-.24, -.84), (.48, .16), (.04, .16)]; obj(plate(bz, -.02, .03, .012), glow("#ffb347", 1.7), s=1.15)
    for i in range(N):
        a = (i + .5) * tau / N
        if i in gone: continue
        at, rot = V((0, 0, 0)), (0, 0, a)
        if i in falling: at, rot = V((math.cos(a) * .5, math.sin(a) * .5, -1.5)), (.12, .30, a)
        g = empty(at, rot); obj(wedge(0, tau / N * .965, RI + .02, RO), s2 if i % 2 else s1, parent=g); obj(box(1.4, .07, .05, .015), br, (RI + 1.35, 0, 0), parent=g); 
        if i in hot or i in falling: cracks(g, i * 3 + 1); light("POINT", V((math.cos(a) * 5.6, math.sin(a) * 5.6, .7)) + at, e=60, c="#ff7a22", size=.5)
        if i in falling:
            q = random.Random(i)
            for j in range(12): b = a + q.uniform(-.2, .2); d = q.uniform(4.5, 7.2); obj(rock(j % 5), s1, (d * math.cos(b), d * math.sin(b), q.uniform(-2.6, -.2)), (q.random() * 6, q.random() * 6, 0), q.uniform(.08, .22))
def embers(n=170, seed=4, zone=(16, 11, 9)):
    q = random.Random(seed); ms = [glow("#ffb24a", 14), glow("#ff6a1e", 10), glow("#ffe08a", 18)]; b = blob(u=8, v=5)
    for i in range(n): obj(b, ms[i % 3], (q.uniform(-1, 1) * zone[0], q.uniform(-.8, 1.1) * zone[1], q.uniform(-4, zone[2])), (q.random(), q.random(), 0), (.02 + .035 * q.random(), .02, .02 + .05 * q.random()))
def setting():
    world([(-1, "#5a1a10"), (-.05, "#3a1838"), (.12, "#2a1b52"), (.5, "#131338"), (1, "#0b0c26")], k=.75); lava(); crater(); embers()
    light("AREA", (-7, -17, 13), (0, 0, 1), 5200, "#fff3e6", 7); light("AREA", (6, -4, 16), (0, 0, 0), 1500, "#cfd8ff", 5); light("AREA", (9, 13, 9), (0, 0, 1), 900, "#8d7bff", 7); light("AREA", (0, 0, -8.4), (0, 0, 0), 4200, "#ff7a2a", 22); light("AREA", (-13, 9, 3), (0, 0, 1), 700, "#ff8a3a", 6); light("AREA", (13, -5, 2), (0, 0, 1), 420, "#ff8a3a", 6)
def fan(id, ang, r=8.9, z=.35, s=1.2, on=True, expr="roar", lift=0):
    """Out of the ring: you ride a big fan round the rim and blow people towards the edge."""
    x, y = r * math.cos(ang), r * math.sin(ang); yaw = math.atan2(-x, y) + math.pi if False else math.atan2(x, -y) + math.pi; g = empty((x, y, z + lift), (0, 0, yaw)); st = mat("#39405a", .32, .85, coat=.4, bump=.2, bs=20); c = mat(CAST[id]["c"], .28, coat=.8)
    f = empty((0, -.75, .62), parent=g); obj(torus(.92, .12, 56, 14), c, rot=(math.pi / 2, 0, 0), parent=f); obj(torus(.92, .05, 56, 10), st, (0, -.2, 0), (math.pi / 2, 0, 0), parent=f); obj(torus(.92, .05, 56, 10), st, (0, .2, 0), (math.pi / 2, 0, 0), parent=f)
    for i in range(5): a = i * tau / 5 + .3; obj(grid(8, 3, lambda u, v: ((.12 + u * .70), (v - .5) * (.18 + .30 * u), (v - .5) * .30)), mat("#dfe6f2", .25, .5, coat=.5), rot=(math.pi / 2, a, 0) if False else (0, 0, 0), parent=empty(rot=(math.pi / 2, 0, 0), parent=empty(rot=(0, a, 0), parent=f)))
    obj(blob(), c, (0, -.10, 0), s=(.2, .22, .2), parent=f); [obj(torus(k, .014, 48, 6), st, (0, -.27, 0), (math.pi / 2, 0, 0), parent=f) for k in (.3, .52, .74)]; [obj(tube([(0, -.27, 0), (.9 * math.cos(q), -.2, .9 * math.sin(q))], .014, 6, 1), st, parent=f) for q in np.linspace(0, tau, 9)[:-1]]
    obj(cyl(.62, .22, .08, 40), st, (0, .15, -.28), parent=g); obj(lathe([(.42, -.30), (.30, -.55), (0, -1.1)], 24), glow("#6fd8ff", 5), (0, .15, 0), parent=g); 
    m = mascot(id, (0, .15, -.06), 0, "ride", expr, s, ring=False, parent=g)
    if on: d = V((-x, -y, 0)).normalized(); speed(V((x, y, z + lift + .6)) + d * 2.0, -d, 0); [obj(tube([V((x, y, z + lift + .62)) + d * (1.2 + j) + d.cross(V((0, 0, 1))) * w + V((0, 0, h)), V((x, y, z + lift + .62)) + d * (2.9 + j) + d.cross(V((0, 0, 1))) * w * 1.3 + V((0, 0, h * 1.2))], [.022, .003], 6, 1), ghost("#ffffff", 1.6, .55)) for w, h, j in ((-.6, .3, 0), (-.2, -.3, .5), (.15, .45, .2), (.55, -.1, .7), (.35, .1, 1.3), (-.45, 0, 1.5))]
    return m
def clash(at, r=1, d=(1, 0, 0), c="#ffd98a"):
    q = random.Random(9); at = V(at); [obj(torus(r * k, .05 * r, 60, 8), glow(c, 5 * w), at, V(d).to_track_quat("Z", "Y").to_euler()) for k, w in ((.75, 1), (1.15, .5))]; light("POINT", at, e=260, c="#ffc06a", size=.3)
    for i in range(34): v = V((q.gauss(0, 1), q.gauss(0, 1), q.gauss(0, 1) + .3)).normalized(); a = at + v * r * q.uniform(.4, .8); obj(tube([a, a + v * r * q.uniform(.3, 1.2)], [.035 * r, .004], 6, 1), glow("#ffe6a8" if i % 2 else "#ffa23c", 11))
def W(L, s, **k): return [mascot(q[0], (q[1], q[2], q[7] if len(q) > 7 else .03), q[3], q[4], q[5], s, **{**k, **(q[6] if len(q) > 6 else {})}) for q in L]
CAM = dict(at=(0, -21.0, 12.2), look=(0, .9, .75), fov=42)
def tv4():
    ring(gone=(1, 6, 10), hot=(3, 12, 14), falling=(11,)); setting(); ms = W([("sam", -3.1, .9, 1.25, "windup", "fierce"), ("nkechi", 1.4, -1.7, .95, "shove", "roar"), ("jo", 3.55, -1.15, -1.0, "flail", "scream")], 1.5); clash((2.55, -1.55, 1.45), .75, (.9, .3, 0)); swirl((-3.1, .9, .06), "#00BF9F", 1.5); ms.append(fan("priya", 2.25, 9.2, -.2, 1.3)); camera(**CAM); return ms
def swirl(at, c, s=1): 
    for i in range(3): obj(lathe([(1.0 + i * .2, .06 + i * .32), (1.08 + i * .2, .08 + i * .32)], 40, arc=2.2), glow(mix(c, "#ffffff", .5), 4), at, (0, 0, i * 2.1), s * .72)
def tv16():
    ring(gone=(1, 7), hot=(3, 9, 12, 14), falling=(5,)); setting()
    ms = W([("oskar", -3.1, 4.6, .4, "brace", "worry"), ("jo", -.3, 5.1, .1, "run", "roar"), ("hana", 2.3, 4.2, -.4, "windup", "fierce"), ("kit", -5.2, 1.9, 1.3, "run2", "fierce"), ("tamsin", -2.1, 1.6, .9, "shove", "roar"), ("rowan", -.15, 2.1, -.4, "flail", "shock"), ("freya", 2.7, 1.9, .4, "run", "happy"), ("bart", 5.3, 1.0, -.3, "brace", "worry"),
            ("sam", -4.0, -1.3, 1.1, "windup", "fierce"), ("nkechi", .05, -1.2, 1.2, "shove", "roar"), ("ali", 2.2, -1.6, -.8, "flail", "scream"), ("lu", -1.7, -3.7, .4, "run", "grin"), ("priya", 1.6, -4.5, -.2, "brace", "worry")], 1.17)
    clash((1.3, -1.4, 1.2), .62, (1, 0, 0)); clash((-1.1, 1.8, 1.2), .55, (1, .2, 0)); swirl((-4.0, -1.3, .06), "#00BF9F", 1.2)
    ms += [fan("dev", 2.72, 9.3, .4, 1.08), fan("marcus", .36, 9.4, .4, 1.08), fan("bilal", -.34, 8.3, .1, 1.05)]; camera((0, -20.9, 15.9), (0, .6, .45), 45); return ms
def moment():
    ring(gone=(0, 1, 6, 10, 15), hot=(3, 12), falling=(14,)); setting(); ms = W([("sam", -.6, 1.0, .75, "cheer", "smug")], 1.6); ms += [mascot("jo", (4.3, -2.1, .5), .35, "fly", "scream", 1.55, tilt=(.1, .6, 0), ring=False), mascot("nkechi", (6.7, -1.7, .1), -.5, "fly", "scream", 1.55, tilt=(-.2, .85, .3), ring=False)]
    clash((5.6, -2.6, 1.7), .7, (1, -.1, 0)); speed((4.2, -2.0, 1.0), (1, -.1, -.1), 9, 3.0, .7, "#ffd9a0", 3, 3); ms.append(fan("priya", 1.62, 9.0, -.2, 1.3, on=False, expr="shock")); camera((2.2, -18.2, 8.6), (2.5, .3, 1.05), 43); return ms
def phone():
    ring(gone=(6,), hot=(3, 5, 12), falling=(11,)); setting(); ms = W([("sam", -.4, -2.4, .1, "windup", "fierce"), ("nkechi", 2.4, 3.2, -.2, "run", "roar")], 1.6); swirl((-.4, -2.4, .06), "#00BF9F", 1.6); camera((-.6, -10.6, 3.5), (-.4, 0, 1.35), 26, 780, 1688, fstop=1.6, focus=8.2, shift=(0, -.42)); return ms
FRAMES = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
