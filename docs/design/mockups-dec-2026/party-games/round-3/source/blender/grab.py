"""Power Grab. Action: inside a power station at night. Heavy steel, one turbine hall, and the cells are the brightest thing in the room, so the richest player is too."""
from props import *
W, H = 11.4, 6.9; T = "#3ff0d8"
def steel():
    m = D.materials.new("floor"); t, N, L = nodes(m); p = N["Principled BSDF"]; co = N.new("ShaderNodeTexCoord"); O = co.outputs["Object"]; br = N.new("ShaderNodeTexBrick"); br.offset = .5; br.inputs["Color1"].default_value = lin("#5b6888"); br.inputs["Color2"].default_value = lin("#677697"); br.inputs["Mortar"].default_value = lin("#252d42"); br.inputs["Scale"].default_value = 1; br.inputs["Mortar Size"].default_value = .025; br.inputs["Brick Width"].default_value = 3.8; br.inputs["Row Height"].default_value = 2.3; L.new(O, br.inputs["Vector"]); L.new(br.outputs[0], p.inputs["Base Color"]); p.inputs["Metallic"].default_value = .55
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.4; n.inputs["Detail"].default_value = 9; L.new(O, n.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = .22; r.inputs[4].default_value = .48; L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs["Roughness"]); b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .4; b.inputs["Distance"].default_value = .03; L.new(br.outputs["Fac"], b.inputs["Height"]); b.invert = True; L.new(b.outputs[0], p.inputs["Normal"]); return m
def cellm():
    """A stubby glass battery with steel caps."""
    k = ("cellmesh",)
    if k not in MESH: st = mat("#e4ebf5", .18, .85); MESH[k] = join([obj(cyl(.30, .30, .06, 32), glow(T, 2.6)), obj(cyl(.335, .11, .04, 32), st, (0, 0, .19)), obj(cyl(.335, .11, .04, 32), st, (0, 0, -.19)), obj(cyl(.13, .06, .02, 20), st, (0, 0, .26))], "cell")
    return MESH[k]
def loose(x, y, up=False, s=1, z=0): o = inst(cellm(), (x, y, z + (.27 if up else .33) * s), (0, 0, x) if up else (math.pi / 2, 0, x * 3 + y), s); RND.random() < .5 and light("POINT", (x, y, .5), e=16, c=T, size=.3); return o
def stack(m, n, s=1.3, lean=.012, r0=0, k=1.18):
    """n cells piled on a player's head, wobbling more the higher it goes."""
    b = top(m, .02 if CAST[m["id"]]["hat"] in ("racer", "beanie", "cap") else .20) ; z = 0; ax = 0
    for i in range(n): dx = math.sin(i * .55 + r0) * .035 * i ** .8 + lean * i * i * .3; o = inst(cellm(), V(b) + V((dx, 0, .22 + i * .475 * k * .92)), (0, math.sin(i * .8 + r0) * .09, i), k); 
    for i in range(0, n, 4): light("POINT", V(b) + V((0, -.7, i * .5)), e=26, c=T, size=.3)
    return V(b) + V((0, 0, n * .5))
def bank(x, y, face=0, open=True):
    """A round vault set in the wall. Only one is open, and it moves."""
    g = empty((x, y, 0), (0, 0, face)); st = mat("#8d9bba", .28, .85, coat=.2, bump=.2, bs=9); dk = mat("#2b3450", .4, .6); c = T if open else "#5a6684"; R = 1.95; cz = 2.0
    obj(box(5.2, 1.2, 4.6, .12), dk, (0, .75, 2.2), parent=g); obj(torus(R, .30, 80, 16), st, (0, .1, cz), (math.pi / 2, 0, 0), parent=g); [obj(cyl(.13, .2, .04, 8), mat("#d9e2f2", .2, .9), (R * math.cos(a), -.17, cz + R * math.sin(a)), (math.pi / 2, 0, 0), parent=g) for a in np.linspace(0, tau, 13)[:-1]]
    if open:
        obj(lathe([(0, 0), (R - .2, 0)], 64), glow(T, 1.4), (0, .22, cz), (math.pi / 2, 0, 0), parent=g); [obj(torus(R * k, .06, 72, 8), glow(T, 5), (0, .05, cz), (math.pi / 2, 0, 0), parent=g) for k in (.78, .5, .24)]; light("AREA", (x + math.sin(face) * 1.0, y - math.cos(face) * 1.0, 2.2), (x + math.sin(face) * 8, y - math.cos(face) * 8, 0), 520, T, 3)
        d = empty((R + .15, -.1, cz), (0, 0, -1.05), parent=g); obj(cyl(R - .1, .42, .08, 64), st, (R, -.1, 0), (math.pi / 2, 0, 0), parent=d); obj(torus(.75, .09, 40, 8), mat("#e2e9f6", .15, .9), (R, -.55, 0), (math.pi / 2, 0, 0), parent=d); [obj(tube([(R - .72 * math.cos(a), -.55, -.72 * math.sin(a)), (R + .72 * math.cos(a), -.55, .72 * math.sin(a))], .06, 8, 1), mat("#e2e9f6", .15, .9), parent=d) for a in (0, 1.05, 2.1)]
        obj(plate([(-1.9, -.4), (1.9, -.4), (2.5, -3.4), (-2.5, -3.4)], .0, .03), ghost(T, .7, .26), parent=g); [obj(plate([(-.7, 0), (0, .5), (.7, 0), (.7, -.35), (0, .15), (-.7, -.35)], 0, .05), glow(T, 3.5), (0, -1.0 - i * .95, .02), parent=g) for i in range(3)]
    else:
        obj(cyl(R - .1, .42, .08, 64), st, (0, .0, cz), (math.pi / 2, 0, 0), parent=g); obj(torus(.75, .09, 40, 8), mat("#6c7897", .3, .8), (0, -.4, cz), (math.pi / 2, 0, 0), parent=g); [obj(tube([(-.72 * math.cos(a), -.4, cz - .72 * math.sin(a)), (.72 * math.cos(a), -.4, cz + .72 * math.sin(a))], .06, 8, 1), mat("#6c7897", .3, .8), parent=g) for a in (0, 1.05, 2.1)]; obj(blob(), glow("#ff4a3a", 9), (0, .0, cz + R + .42), s=.13, parent=g)
def hazard(a, b, w=.42, z=.02):
    a, b = V(a), V(b); d = (b - a).normalized(); n = int((b - a).length / .5); s = V((-d.y, d.x, 0)); y, k = mat("#f0b429", .45, coat=.4), mat("#1e2230", .45, coat=.4); obj(make(None, [a - s * w / 2, b - s * w / 2, b + s * w / 2, a + s * w / 2], [(0, 1, 2, 3)], False), k, (0, 0, z))
    for i in range(n): p = a + d * .5 * i; obj(make(None, [p - s * w / 2, p + d * .25 - s * w / 2, p + d * .5 + s * w / 2, p + d * .25 + s * w / 2], [(0, 1, 2, 3)], False), y, (0, 0, z + .006))
def coil(x, y, h=5, c="#4fb6ff"):
    st = mat("#7a88a8", .3, .8); cu = mat("#d0783c", .25, 1); obj(cyl(1.0, .6, .1), st, (x, y, .3)); obj(cyl(.42, h, .05), mat("#e8e2d8", .3, coat=.8), (x, y, h / 2)); [obj(torus(.66, .10, 40, 10), cu, (x, y, .9 + i * .32)) for i in range(int((h - 1.6) / .32))]; obj(blob(), st, (x, y, h + .3), s=.85); obj(torus(.98, .16, 56, 12), st, (x, y, h + .1)); light("POINT", (x, y - 1.4, h + .4), e=180, c=c, size=.5)
def setting(openb=2):
    from storm import boltp
    world([(-1, "#141a30"), (0, "#28345c"), (.3, "#1c2546"), (1, "#10162e")], k=.85); obj(grid(1, 1, lambda u, v: ((u - .5) * 60, (v - .5) * 40, 0)), steel()); st = mat("#3d4a6c", .45, .6, bump=.25, bs=7); dk = mat("#222b45", .5, .5)
    obj(box(60, .8, 13, .1), dk, (0, H + 3.4, 6)); [obj(box(.7, 1.0, 13, .08), st, (-26 + i * 4.35, H + 2.8, 6)) for i in range(13)]; [obj(box(60, 1.1, .45, .08), st, (0, H + 2.8, z)) for z in (5.3, 9.6)]
    for i, x in enumerate((-8.4, 0, 8.4)): bank(x, H + 1.0, 0, i == openb)
    coil(-4.2, H + 1.2, 5.4); coil(4.2, H + 1.2, 5.4); boltp((-4.2, H + 1.0, 6.2), (4.2, H + 1.0, 6.2), 5, .07, halo="#6fc8ff", k=22, fork=5)
    for x, c in ((-13.6, "#ff9a4a"), (13.6, "#ff9a4a")):
        for i in range(4): g = (x, -H + 1 + i * 4.2, 0); obj(cyl(1.15, 3.4, .1, 40), mat("#b5552e", .4, .6, coat=.3, bump=.3, bs=6), V(g) + V((0, 0, 1.7))); [obj(torus(1.16, .08, 48, 8), st, V(g) + V((0, 0, z))) for z in (.5, 1.7, 2.9)]; obj(cyl(.35, .06, .02, 24), glow(c, 4), V(g) + V((-1.0 * math.copysign(1, x) * 1.1, -.3, 2.3)), (0, math.pi / 2, 0))
    for y in (H - .1, -H + .1): hazard((-W, y, 0), (W, y, 0))
    for x in (-W, W): hazard((x, -H, 0), (x, H, 0))
    for r in (2.4, 2.7): obj(torus(r, .035, 96, 6), glow("#4fb6ff", 2.4), (0, 0, .02), s=(1, 1, .4))
    bz = [(.12, .84), (-.48, -.10), (-.04, -.10), (-.24, -.84), (.48, .16), (.04, .16)]; obj(plate(bz, .0, .03, 0), glow("#4fb6ff", 1.6), s=1.7); [obj(tube([(-26, H + 2.1, 7.4 + i * .5), (26, H + 2.1, 7.4 + i * .5)], .17, 12, 1), mat(("#b5552e", "#6d7ea6")[i % 2], .35, .7)) for i in range(3)]
    light("AREA", (-7, -16, 13), (0, 0, 0), 3600, "#fff0de", 7); light("AREA", (11, -4, 11), (0, 0, 0), 1500, "#9fc4ff", 6); light("AREA", (0, 3, 13), (0, 1, 0), 1100, "#a9c8ff", 9); light("AREA", (-14, 2, 7), (0, 0, 0), 800, "#ff9a5a", 5)
def Q(L, s):
    out = []
    for q in L:
        m = mascot(q[0], (q[1], q[2], 0), q[3], q[4], q[5], s); out.append(m); q[6] and stack(m, q[6], s, r0=q[1])
    return out
def scatter(cx, cy, n, r, seed=3, air=0):
    q = random.Random(seed)
    for i in range(n): t = q.random() * tau; d = r * q.random() ** .6; a = i < air; inst(cellm(), (cx + d * math.cos(t), cy + d * math.sin(t) * .7, q.uniform(.9, 4.6) if a else .37), (q.random() * 6, q.random() * 6, q.random() * 6) if a else (math.pi / 2, 0, q.random() * 6), 1.15); (i % 4 == 0) and light("POINT", (cx + d * math.cos(t), cy + d * math.sin(t) * .7, .8), e=22, c=T, size=.3)
def burst(x, y, n=15, seed=4):
    """The tower going everywhere except across the loser's face."""
    q = random.Random(seed)
    for i in range(n): a = math.pi * (1.12 - 1.24 * i / (n - 1)); r = q.uniform(2.5, 3.9); p = (x + math.cos(a) * r, y - q.uniform(0, .8), 2.1 + math.sin(a) * r * .95); inst(cellm(), p, (q.random() * 6, q.random() * 6, q.random() * 6), 1.15); i % 3 == 0 and light("POINT", p, e=22, c=T, size=.3)
def tv4():
    setting(2); ms = Q([("jo", 3.3, 1.4, .75, "carry", "worry", 7), ("sam", -2.2, -1.9, 1.15, "shove", "fierce", 0), ("nkechi", -6.6, 1.2, .5, "run", "happy", 4), ("priya", 6.9, -1.6, -.7, "run2", "grin", 2)], 1.5); [loose(x, y, i % 3 == 0, 1.1) for i, (x, y) in enumerate(((-4.6, -2.8), (.9, -3.3), (4.7, -3.2), (-8.8, -1.6), (.3, 3.2), (9.4, 1.0), (-3.9, 3.6), (2.6, -.9)))]; camera((.5, -23.0, 9.9), (.8, 1.2, 3.3), 45); return ms
def tv16():
    setting(0); L = [("jo", -5.4, 3.3, -.6, "carry", "worry", 7), ("sam", -7.9, .3, 1.2, "shove", "fierce", 0), ("nkechi", -2.6, 1.5, -.5, "run", "happy", 4), ("priya", 2.0, 3.6, -.9, "run2", "grin", 5), ("kit", 5.6, 3.9, -.9, "run", "fierce", 2), ("ali", 9.2, 2.9, -.6, "run2", "shock", 3), ("rowan", .5, .3, -.5, "run", "grin", 1), ("hana", 3.8, .5, .6, "reach", "happy", 0), ("bilal", 7.2, -.4, -.9, "shove", "roar", 0), ("dev", -9.4, -3.4, .5, "run2", "worry", 2), ("tamsin", -5.0, -2.2, .4, "run", "fierce", 3), ("bart", -1.6, -3.0, .3, "slide", "shock", 0), ("lu", 1.6, -4.0, -.3, "run2", "happy", 2), ("oskar", 4.6, -3.5, -.5, "run", "worry", 1), ("freya", 8.7, -4.0, -.6, "run", "shout", 0), ("marcus", -9.3, 4.0, .6, "reach", "grin", 0)]
    ms = Q(L, 1.2); scatter(-1.6, -3.0, 9, 2.0, 5); [loose(x, y, i % 3 == 0, 1.0) for i, (x, y) in enumerate(((6.6, 1.7), (-7.2, -3.9), (9.6, .9), (.2, 5.0)))]; camera((0, -25.4, 14.4), (-.1, 1.1, 2.2), 45); return ms
def moment():
    setting(1); ms = [mascot("jo", (.9, 1.2, .5), .3, "flail", "scream", 1.7, tilt=(0, .35, 0), ring=False), mascot("sam", (-1.9, .2, 0), 1.1, "shove", "roar", 1.7), mascot("priya", (5.4, -.8, 0), -.7, "reach", "happy", 1.7), mascot("nkechi", (-6.0, -.4, 0), .7, "run", "happy", 1.7)]; burst(1.2, 1.2); scatter(1.7, -.2, 9, 4.4, 9); camera((0, -19.0, 7.4), (.2, 1.0, 3.2), 44); return ms
def phone():
    setting(1); ms = Q([("sam", 0, -3.0, .1, "carry", "happy", 6)], 1.55); [loose(x, y, i % 2 == 0, 1.1) for i, (x, y) in enumerate(((-2.4, 1), (2.6, -1.0), (2.0, 3.0), (-2.7, -3.2)))]; camera((0, -15.6, 5.6), (0, 0, 2.7), 28, 780, 1688, fstop=1.8, focus=12, shift=(0, -.36)); return ms
FRAMES = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
