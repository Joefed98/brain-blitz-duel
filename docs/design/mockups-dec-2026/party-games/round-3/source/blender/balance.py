"""Off Balance. Sports: a bright open-air pool, real daylight, wet tiles, a full stand. Falling off is a splash."""
from props import *
R0 = 6.3; CALM = ["#f3f1ea", "#dfe9f5", "#9cc6ea", "#f3f1ea", "#5f9bd6", "#f7e3b4", "#cfe0f2", "#f2b8a6", "#3f74b8", "#ffffff"]
def deck():
    """Pale painted timber, laid in wedges like a dartboard with no colour, so the players are the only colour on it."""
    m = D.materials.new("deck"); t, N, L = nodes(m); p = N["Principled BSDF"]; co = N.new("ShaderNodeTexCoord"); O = co.outputs["Object"]; se = N.new("ShaderNodeSeparateXYZ"); L.new(O, se.inputs[0])
    M = lambda op, a, b=None: (lambda n: ([L.new(v, n.inputs[i]) if not isinstance(v, (int, float)) else setattr(n.inputs[i], "default_value", v) for i, v in enumerate((a, b)) if v is not None], n.outputs[0])[1])((lambda n: (setattr(n, "operation", op), n)[1])(N.new("ShaderNodeMath")))
    ang = M("ARCTAN2", se.outputs[1], se.outputs[0]); seg = M("DIVIDE", ang, tau / 16); f = M("FRACT", M("ADD", seg, 32)); u = M("SUBTRACT", f, .5); ca = M("MULTIPLY", u, tau / 16); rr = N.new("ShaderNodeVectorMath"); rr.operation = "LENGTH"; xy = N.new("ShaderNodeCombineXYZ"); L.new(se.outputs[0], xy.inputs[0]); L.new(se.outputs[1], xy.inputs[1]); L.new(xy.outputs[0], rr.inputs[0]); rad = rr.outputs["Value"]
    along = M("MULTIPLY", rad, M("COSINE", ca)); pl = M("FRACT", M("DIVIDE", along, .42)); gap = M("LESS_THAN", pl, .05); jo = M("GREATER_THAN", M("ABSOLUTE", M("MULTIPLY", rad, M("SINE", ca))), M("SUBTRACT", M("MULTIPLY", along, math.tan(tau / 32)), .035)); line = M("MAXIMUM", gap, jo)
    alt = M("GREATER_THAN", M("FRACT", M("DIVIDE", M("FLOOR", M("ADD", seg, 32)), 2)), .25); pid = M("FLOOR", M("DIVIDE", along, .42)); wn = N.new("ShaderNodeTexWhiteNoise"); cx = N.new("ShaderNodeCombineXYZ"); L.new(pid, cx.inputs[0]); L.new(M("FLOOR", M("ADD", seg, 32)), cx.inputs[1]); L.new(cx.outputs[0], wn.inputs[0])
    gr = N.new("ShaderNodeTexNoise"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 1, 1); L.new(O, mp.inputs[0]); L.new(mp.outputs[0], gr.inputs["Vector"]); gr.inputs["Scale"].default_value = 9; gr.inputs["Detail"].default_value = 8
    def mx(fac, a, b): x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(fac, x.inputs[0]); [L.new(v, x.inputs[i]) if not isinstance(v, str) else setattr(x.inputs[i], "default_value", lin(v)) for i, v in ((6, a), (7, b))]; return x.outputs[2]
    c = mx(alt, "#c7d3e4", "#f2ecdf"); c = mx(M("MULTIPLY", wn.outputs[0], .16), c, "#8f8f9c"); c = mx(M("MULTIPLY", M("POWER", gr.outputs[0], 3.0), .5), c, "#6b6472"); ring = M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", rad, 3.1)), .055); c = mx(ring, c, "#3b5fa8"); c = mx(line, c, "#5d6377"); L.new(c, p.inputs["Base Color"]); p.inputs["Roughness"].default_value = .38; p.inputs["Coat Weight"].default_value = .25
    b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .5; b.inputs["Distance"].default_value = .03; L.new(M("SUBTRACT", M("MULTIPLY", gr.outputs[0], .3), line), b.inputs["Height"]); L.new(b.outputs[0], p.inputs["Normal"]); return m
def plate_(tilt):
    """tilt: (direction it dips in, in radians from +x; how far)."""
    a, k = tilt; g = empty((0, 0, 2.6)); g.rotation_mode = "QUATERNION"; g.rotation_quaternion = Quaternion((-math.sin(a), math.cos(a), 0), k)
    obj(cyl(R0, .42, .05, 128), deck(), (0, 0, -.42), parent=g); obj(lathe([(R0 - .5, -.42), (R0 * .5, -.75), (.9, -1.05), (0, -1.05)], 96), mat("#2d5fae", .35, coat=.6), parent=g)
    for i in range(48): t = i * tau / 48; obj(box(.52, .815, .52, .08), mat("#e8392f" if i % 2 else "#fbf8f0", .28, coat=.8), ((R0 + .02) * math.cos(t), (R0 + .02) * math.sin(t), -.20), (0, 0, t), parent=g)
    for i in range(12): t = (i + .5) * tau / 12; obj(tube([(1.2 * math.cos(t), 1.2 * math.sin(t), -.95), (R0 * .93 * math.cos(t), R0 * .93 * math.sin(t), -.5)], .07, 8, 1), mat("#dfe6f0", .25, .9), parent=g)
    obj(cyl(.62, .05, .02, 64), mat("#3b5fa8", .3, coat=.6), parent=g); bz = [(.06, .42), (-.24, -.05), (-.02, -.05), (-.12, -.42), (.24, .08), (.02, .08)]; obj(plate(bz, .05, .062), mat("#ffffff", .3), parent=g)
    obj(blob(), mat("#c9d1dd", .15, 1), (0, 0, 1.55), s=.8); obj(cyl(.42, 3, .02), mat("#c9d1dd", .2, 1), (0, 0, -1.5)); obj(cyl(1.0, .5, .1), mat("#e8392f", .3, coat=.6), (0, 0, -.1)); C.view_layer.update(); return g
def on(g, x, y): return g.matrix_world @ V((x, y, 0))
def ball(g, x, y, r=.78, d=(1, 0)):
    n = (g.matrix_world.to_quaternion() @ V((0, 0, 1))); o = empty(on(g, x, y) + n * r, (.5, .7, .2)); obj(blob(u=72, v=44), mat("#c4cad6", .09, 1), s=r, parent=o); obj(torus(1.0, .035, 90, 10), mat("#e8392f", .2, coat=1), s=(r, r, r), parent=o); obj(torus(1.0, .03, 90, 10), mat("#e8392f", .2, coat=1), rot=(math.pi / 2, 0, 0), s=r, parent=o)
    if d: speed(on(g, x, y) + n * .2, V(d + (0,)), 8, 2.4, .55, "#ffffff", 1.2, a=.5); return o
def weight(at, rope=True, rot=(0, 0, 0)):
    """A cast-iron block with a ring on top, let down on a cable."""
    g = empty(at, rot); m = mat("#3a4256", .45, .7, coat=.3, bump=.35, bs=26, var=.4, vs=4, var2="#1d2230"); obj(lathe([(0, 0), (.62, 0), (.66, .05), (.52, .74), (.46, .80), (0, .80)], 4, smooth=False), m, rot=(0, 0, math.pi / 4), s=(1.12, 1.12, 1), parent=g)
    text("1 t", .42, .02, mat("#f4f1e6", .5), (0, -.665 * .73 * 1.12 / .98, .36), (math.pi / 2 - .19, 0, 0), g); return g
def setting():
    world(sky=None, stops=[(-1, "#6fb7d6"), (-.02, "#d8f0ff"), (.12, "#9fd8fb"), (.5, "#3f9be8"), (1, "#2673cf")], k=.85); light("SUN", (-7, -8, 13), e=4.2, angle=.03, c="#fff0d6"); light("AREA", (6, -16, 12), (0, 0, 2), 700, "#e4f1ff", 10)
    pool(90, 0); tile = mat("#e9e3d4", .35, coat=.4, bump=.25, bs=8, var=.25, vs=1.2, var2="#c9bfa8")
    # the poolside, its step and the stand behind it
    Y = 13.5; obj(box(90, 5, .9, .06), tile, (0, Y + 2.5, .15)); obj(box(90, .5, .16, .05), mat("#2f86d8", .25, coat=.8), (0, Y + .1, .66))
    for s in (-1, 1): obj(box(5, 60, .9, .06), tile, (s * 21, -12, .15)); obj(box(.5, 60, .16, .05), mat("#2f86d8", .25, coat=.8), (s * 18.6, -12, .66))
    for i in range(9): obj(box(74, 1.15, .75, .03), mat("#dfe5ee" if i % 2 else "#cdd6e4", .7), (0, Y + 5.6 + i * 1.15, .8 + i * .74))
    crowd([(i, 62) for i in range(9)], lambda i, t: ((t - .5) * 62 + 0, Y + 5.45 + i * 1.15, 1.18 + i * .74, 0), s=.98, cols=CALM)
    # ropes between the lanes
    for x in (-13.5, -9.6, 9.6, 13.5):
        for i in range(58): obj(blob(.9, .5, 14, 8), mat("#e8392f" if (i // 3) % 2 else "#fbf8f0", .3, coat=.6), (x, -16 + i * .5, .05), (math.pi / 2, 0, 0), (.13, .13, .21))
    for x, c in ((-15.5, "#e9524a"), (-10.4, "#2f86d8"), (10.9, "#f4c542"), (15.8, "#35b58a")): parasol((x, Y + 2.6, .6), c)
    for x in (-13, 13.2, -7.6, 8.1): lounger((x, Y + 1.9, .6), RND.uniform(-.2, .2))
    for x in (-4.4, 4.6): buoy((x, Y + 3.0, .6))
    board((-16.4, 6, 0)); 
    for i in range(7): x = -30 + i * 10; obj(cyl(.09, 9.5, .02, 12), mat("#f7f4ea", .4), (x, Y + 16.3, 5))
    for i in range(6): x = -30 + i * 10; bunting((x, Y + 16.3, 14.3), (x + 10, Y + 16.3, 14.3), 1.3, 16, size=.62)
    for x, z, s, k in ((-22, 21, 2.2, 1), (-7, 25, 1.7, 2), (12, 22, 2.5, 3), (28, 26, 2.0, 4)): cloud((x, 60, z), s, k, em=.5)
def parasol(at, c):
    g = empty(at, (0, .06, 0)); obj(cyl(.05, 3, .01, 12), mat("#f7f4ea", .4), parent=g); n = 12
    for i in range(n):
        a, b = i * tau / n, (i + 1) * tau / n; P = lambda t, r, z: (r * math.cos(t), r * math.sin(t), z); obj(make(None, [(0, 0, 3.15), P(a, 1.0, 2.9), P(b, 1.0, 2.9), P(a, 1.75, 2.35), P(b, 1.75, 2.35), P(a, 1.75, 2.15), P((a + b) / 2, 1.76, 2.05), P(b, 1.75, 2.15)], [(0, 1, 2), (1, 3, 4, 2), (3, 5, 6, 7, 4)], False), mat(c if i % 2 else "#fbf8f0", .7, sheen=.3), parent=g)
def lounger(at, r):
    g = empty(at, (0, 0, r)); obj(box(.8, 1.7, .1, .04), mat("#fbf8f0", .5), (0, -.3, .4), parent=g); obj(box(.8, .9, .1, .04), mat("#fbf8f0", .5), (0, .75, .66), (.7, 0, 0), parent=g); obj(box(.5, 1.6, .06, .03), mat("#2f86d8", .8, sheen=.4), (0, -.3, .47), parent=g)
def buoy(at):
    g = empty(at); obj(box(1.5, .12, 1.7, .04), mat("#fbf8f0", .5), (0, .1, .95), parent=g); [obj(lathe([(.45 + .15 * math.cos(t), .15 * math.sin(t)) for t in np.linspace(0, tau, 13)], 8, arc=tau / 8 * .98), mat("#e8392f" if i % 2 else "#fbf8f0", .3, coat=.6), (0, -.05, 1.0), (math.pi / 2, i * tau / 8, 0), parent=g) for i in range(8)]
def board(at):
    g = empty(at, (0, 0, .25)); [obj(cyl(.12, 4.4, .02), mat("#dfe6f0", .2, .9), (-1.2 + x, y, 0), parent=g) for x in (0, 1.2) for y in (-.45, .45)]; obj(box(5.6, 1.1, .14, .05), mat("#2f86d8", .4, coat=.4), (1.5, 0, 4.45), parent=g); obj(box(1.0, 1.12, .15, .05), mat("#fbf8f0", .5), (3.85, 0, 4.455), parent=g)
def who(g, L, **k):
    out = []
    for q in L:
        id, x, y, yaw, pose, ex = q[:6]; o = dict(q[6]) if len(q) > 6 else {}; out.append(mascot(id, on(g, x, y), yaw, pose, ex, normal=(g.matrix_world.to_quaternion() @ V((0, 0, 1))).lerp(V((0, 0, 1)), .35), **{**k, **o}))
    return out
CAM = dict(at=(0, -22.5, 11.6), look=(0, 1.2, 3.35), fov=41)
def tv4():
    g = plate_((-.35, .17)); setting(); ms = who(g, [("sam", -2.5, -1.5, .35, "run", "fierce"), ("jo", -.9, 2.2, .5, "run2", "roar"), ("nkechi", 3.9, -.9, -.9, "slide", "scream")], s=1.42)
    ball(g, 1.75, .1, .95, (.9, -.35)); q = on(g, 2.8, 2.9) + V((0, 0, .9)); w = weight(q, rot=(0, .05, .15)); ms.append(mascot("priya", q + V((0, 0, .86)), .1, "ride", "happy", 1.42, ring=False)); obj(tube([q + V((0, 0, .8)), q + V((0, .5, 9))], .03, 6, 1), mat("#2a2f40", .4, .8)); drop(g, 2.8, 2.9); camera(**CAM); return ms
def drop(g, x, y, r=1.05, c="#D45389"): n = g.matrix_world.to_quaternion().to_euler(); obj(torus(r, .06, 64, 8), glow(c, 1.6), on(g, x, y) + V((0, 0, .06)), n, (1, 1, .3)); obj(lathe([(0, 0), (r, 0)], 48), ghost(c, 1, .30), on(g, x, y) + V((0, 0, .05)), n)
def tv16():
    g = plate_((-2.6, .13)); setting(); L = [("priya", -3.0, 4.2, .4, "flail", "scream"), ("hana", -.2, 5.0, .2, "run2", "happy"), ("bilal", 2.6, 4.5, -.2, "stomp", "roar"), ("sam", -5.0, 1.9, 1.2, "run", "shock"), ("oskar", -1.7, 2.3, .6, "brace", "worry"), ("freya", 1.2, 2.2, .3, "run", "shout"), ("kit", 4.4, 2.2, -.4, "stomp", "fierce"),
        ("jo", -5.4, -1.1, 1.2, "slide", "scream"), ("rowan", -.4, -.5, .5, "run2", "grin"), ("ali", 2.3, -.5, .3, "run", "shock"), ("bart", 5.2, -.9, -.2, "squash", "smug"), ("nkechi", -1.9, -3.9, .5, "slide", "worry"), ("lu", 1.0, -3.6, -.1, "brace", "happy")]
    ms = who(g, L, s=1.16); ball(g, -2.9, -1.2, .85, (-.85, -.4)); 
    for id, x, y, h, ex in (("dev", 3.6, -3.6, .5, "grin"), ("tamsin", 5.6, 4.6, 1.2, "roar")): q = on(g, x, y) + V((0, 0, h)); weight(q, rot=(.03, .05, .1)); ms.append(mascot(id, q + V((0, 0, .86)), .1, "ride", ex, 1.16, ring=False)); obj(tube([q + V((0, 0, .8)), q + V((0, .5, 9))], .03, 6, 1), mat("#2a2f40", .4, .8)); drop(g, x, y, c=CAST[id]["c"])
    ms.append(mascot("marcus", (-8.5, -.6, 1.2), .6, "fly", "scream", 1.2, tilt=(.3, -.8, 0), ring=False)); splash((-8.6, -.9, 0), .95, 5, n=70, h=1.2); camera((0, -22.0, 16.6), (0, .5, 3.35), 43); return ms
def moment():
    """All three stomp, Nkechi goes, and nobody has looked round at the ball."""
    g = plate_((-.12, .30)); setting(); ms = who(g, [("sam", .6, -2.5, .9, "cheer", "happy"), ("jo", 2.2, -.35, .75, "cheer", "grin"), ("priya", 1.5, 2.2, .35, "fist", "happy")], s=1.42); ball(g, -.25, .75, 1.0, (.95, -.32)); ms.append(mascot("nkechi", (7.3, -1.6, 2.3), -.45, "fly", "scream", 1.5, tilt=(-.25, .75, 0), ring=False)); speed((7.1, -1.6, 2.9), (1, -.1, -.45), 7, 2.2, .7, "#ffffff", 1.3, 4); camera((2.0, -18.5, 8.6), (2.4, .3, 3.3), 41); return ms
def phone():
    g = plate_((-.35, .17)); setting(); camera((-1.8, -10.0, 5.4), (-1.6, .1, 3.3), 25, 780, 1688, fstop=1.4, focus=8.0, shift=(0, -.42)); return who(g, [("sam", -1.6, -2.3, .12, "run", "happy", dict(hair=0)), ("jo", 1.6, 3.4, .4, "run2", "roar")], s=1.5)
FRAMES = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
