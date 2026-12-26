"""Blast Maze: the floor of a power station, from above. python maze.py play win loss tv s1 .. s6"""
from vs import *
NAME = "maze"; W, H = 9, 15; SM = (520, 1056); BLUE = "#3566e0"
at = lambda x, y: ((x - (W - 1) / 2), ((H - 1) / 2 - y), 0)   # y 0 is the far row
# . floor  # pillar  c crate  r reach  b bomb  k kick (glass crates)
FULL = ["..c.c.r..", ".#c#.#c#.", "c.cb.c.cc", "c#.#c#.#c", ".ck..cc..", "c#c#.#.#c", ".cc..c.c.", "c#.#.#.#c"]
def turned(L): return L + [r[::-1] for r in L[:7]][::-1]
def pillar(x, y):
    p = at(x, y); obj(box(.94, .94, .56, .09, 4), mat("#7482a8", .34, .75, coat=.3, bump=.12, bs=30), (p[0], p[1], .28)); obj(box(.70, .70, .06, .05, 3), mat("#2a3350", .4, .7), (p[0], p[1], .575)); obj(cyl(.15, .05, .01, 6), mat("#aab6cc", .22, .95), (p[0], p[1], .60))
    for a in range(4): t = a * math.pi / 2; obj(box(.46, .012, .035, 0), glow("#5fd8ff", 2.6), (p[0] + .474 * math.sin(t), p[1] + .474 * math.cos(t), .33), (0, 0, -t))
def crate(x, y, seed=0):
    p = at(x, y); r = np.random.default_rng(x * 31 + y * 7 + 5); t = float(r.uniform(-.05, .05)); e = empty((p[0], p[1], .36), (0, 0, t)); obj(box(.80, .80, .70, .05, 3), mat("#e0a24c", .55, coat=.15, bump=.35, bs=30, var=.35, vs=4), parent=e); fr = mat("#7c4a1c", .6, bump=.3, bs=40)
    for sx in (-1, 1): obj(box(.13, .86, .10, .02), fr, (sx * .36, 0, .33), parent=e); obj(box(.86, .13, .10, .02), fr, (0, sx * .36, .33), parent=e); obj(box(.86, .06, .74, .02), fr, (0, sx * .40, 0), s=(.16, 1, 1), parent=e) if 0 else None
    for sx in (-1, 1): obj(box(.10, .04, .70, .01), fr, (sx * .36, -.405, 0), parent=e)
    obj(box(.13, 1.02, .09, .02), fr, (0, 0, .33), (0, 0, .78), parent=e)
ICON = {"r": CYAN, "b": "#ffffff", "k": "#7dff8a"}
def power(kind, p, z=.40, s=1.0, k=7):
    c = ICON[kind]; g = glow(c, k)
    if kind == "r":  # reach: a cross of light
        for a in (0, math.pi / 2): obj(box(.46 * s, .10 * s, .08 * s, .03), g, (p[0], p[1], z), (0, 0, a))
        for a in range(4): t = a * math.pi / 2; obj(cyl(.13 * s, .08 * s, .001, 3), g, (p[0] + .25 * s * math.cos(t), p[1] + .25 * s * math.sin(t), z - .04), (0, 0, t))
    if kind == "b": obj(blob(1, 1, 28, 18), mat("#1a2036", .2, .3, coat=1), (p[0], p[1], z), s=.20 * s); obj(torus(.23 * s, .035 * s, 40, 8), g, (p[0], p[1], z)); obj(cyl(.05 * s, .10 * s, .01, 12), g, (p[0], p[1], z + .17 * s))
    if kind == "k":  # kick: two arrowheads
        for d in (-.10, .10): obj(plate([(-.12 * s + d * s, .20 * s), (.10 * s + d * s, 0), (-.12 * s + d * s, -.20 * s), (-.03 * s + d * s, -.20 * s), (.19 * s + d * s, 0), (-.03 * s + d * s, .20 * s)], 0, .07 * s), g, (p[0], p[1], z))
    l = light("POINT", (p[0], p[1], z + .3), (0, 0, 0), 5, c, .1); return l
def case(x, y, kind):
    p = at(x, y); obj(box(.82, .82, .74, .06, 3), mat("#cfe6ff", .03, coat=1, alpha=.16, emit=ICON[kind], ek=.18, key=("case", kind)), (p[0], p[1], .38)); st = mat("#aab6cc", .22, .95)
    for sx in (-1, 1):
        for sy in (-1, 1): obj(box(.07, .07, .78, .015), st, (p[0] + sx * .39, p[1] + sy * .39, .39))
        for z in (.03, .76): obj(box(.82, .06, .05, .01), st, (p[0], p[1] + sx * .39, z)); obj(box(.06, .82, .05, .01), st, (p[0] + sx * .39, p[1], z))
    power(kind, p, .40)
def bomb(x, y, c, left=.7, kicked=None):
    """A glass ball of charge. The ring round it is the fuse, running down."""
    p = at(x, y) if kicked is None else (*kicked, 0); q = (p[0], p[1], .32); obj(blob(1, 1, 40, 26), mat(mix(c, "#0a0e1c", .25), .06, 0, coat=1, emit=c, ek=1.1, key=("bomb", c)), q, s=.33); obj(blob(1, 1, 20, 14), glow(mix(c, "#ffffff", .7), 14), (q[0], q[1], .60), s=.11); obj(torus(.335, .034, 48, 10), mat("#1a2036", .25, .8), q)
    A = np.linspace(math.pi / 2, math.pi / 2 - tau * left, max(6, int(60 * left))); strip([(p[0] + .43 * math.cos(a), p[1] + .43 * math.sin(a)) for a in A], .085, glow(c, 9), .035); obj(torus(.43, .012, 60, 6), glow(c, 1.2), (p[0], p[1], .02)); light("POINT", (p[0], p[1], .9), (0, 0, 0), 10, c, .2)
def ring(p, c): obj(torus(.42, .040, 70, 10), glow(c, 5), (p[0], p[1], .04), s=(1, 1, .5)); obj(cyl(.40, .006, .001, 48), ghost(c, 1.2, .22), (p[0], p[1], .012))
def flame(cells, c="#ffb13a", seed=4):
    """The blast: a white core down the corridor, forks of charge round it, light on every wall it passes."""
    r = np.random.default_rng(seed); P = {(x, y) for x, y in cells}
    for x, y in cells:
        p = at(x, y); obj(blob(.5, .5, 28, 14), ghost("#fff0c0", 9, .80), (p[0], p[1], .24), s=(.40, .40, .20)).visible_shadow = False; obj(blob(.6, .6, 28, 14), ghost("#ff7a12", 1.7, .55), (p[0], p[1], .28), s=(.58, .58, .36)).visible_shadow = False
        for i in range(5):
            a = np.array([p[0], p[1], .3]) + r.normal(0, .22, 3) * (1, 1, .6); L = [tuple(a)]
            for k in range(4): a = a + r.normal(0, .20, 3) * (1, 1, .9) + (0, 0, .07); a[2] = max(a[2], .05); L.append(tuple(a))
            o = obj(tube(L, .022, 6, 1), glow("#fffbe8", 22)); o.visible_shadow = False
        light("POINT", (p[0], p[1], .8), (0, 0, 0), 60, c, .4)
def bits(p, n=26, seed=2, cols=("#e0a24c", "#7c4a1c"), up=1.0):
    r = np.random.default_rng(seed)
    for i in range(n): obj(box(1, .4, .25, .05), mat(cols[i % len(cols)], .6), (p[0] + r.normal(0, .42), p[1] + r.normal(0, .42), abs(r.normal(.35, .4)) * up + .05), tuple(r.uniform(0, 6, 3)), float(r.uniform(.05, .17)))
def floor(shut=0, warn=False):
    """Slate tiles let into a steel deck, over a dark hall with cables glowing under it."""
    a, b = mat(BLUE, .42, coat=.25, bump=.12, bs=60, var=.12, vs=2), mat(mix(BLUE, "#ffffff", .13), .42, coat=.25, bump=.12, bs=60, var=.12, vs=2); g = glow("#0d2f86", .8)
    obj(box(W + 1.1, H + 1.1, .5, .12), mat("#2a3350", .35, .8), (0, 0, -.32)); obj(box(W + .1, H + .1, .05, 0), g, (0, 0, -.045)); hz = mat("#ff3048", .5, emit="#ff2038", ek=1.5)
    for y in range(H):
        for x in range(W):
            p = at(x, y); q = min(x, y, W - 1 - x, H - 1 - y)
            if q < shut: obj(box(.98, .98, .95, .05, 3), mat("#1b2238", .45, .7, coat=.2), (p[0], p[1], .46)); obj(box(.72, .72, .02, .02), mat("#2c3654", .45, .7), (p[0], p[1], .945)); continue
            obj(box(.965, .965, .10, .025, 2), hz if warn and q == shut else a if (x + y) % 2 else b, (p[0], p[1], -.05))
    w = mat("#6d7ba3", .3, .85, coat=.3)
    for s in (-1, 1): obj(box(.30, H + 1.0, .62, .07), w, (s * (W / 2 + .22), 0, .20)); obj(box(W + .74, .30, .62, .07), w, (0, s * (H / 2 + .22), .20)); obj(box(.04, H + .5, .02, 0), glow(CYAN, 5), (s * (W / 2 + .22), 0, .52)); obj(box(W + .4, .04, .02, 0), glow(CYAN, 5), (0, s * (H / 2 + .22), .52))
def hall():
    r = np.random.default_rng(6); obj(box(80, 80, .2, 0), mat("#0a1230", .5, coat=.3, var=.4, vs=.4), (0, 0, -5)); d = mat("#141c36", .4, .7)
    for i in range(34): x, y = r.uniform(-16, 16), r.uniform(-18, 18); h = r.uniform(1, 3.6); obj(box(r.uniform(1, 3), r.uniform(1, 3), h, .08), d, (x, y, -5 + h / 2)); obj(box(.7, .06, .02, 0), glow(CYAN if i % 3 else YOU, 4), (x, y, -5 + h + .02))
    for i in range(12): x = r.uniform(-14, 14); obj(tube([(x, -20, -4.6), (x + r.uniform(-3, 3), -5, -4.4), (x + r.uniform(-4, 4), 6, -4.6), (x, 20, -4.5)], .10, 8, 10), glow("#1d6dff", 1.4))
def lights(k=1.0, c="#fff0dc"):
    light("AREA", (-7, 4, 12), (0, 0, 0), 2300 * k, c, 4); light("AREA", (8, -6, 11), (0, 0, 0), 900 * k, "#9fc0ff", 6); light("AREA", (0, 10, 7), (0, 0, 0), 800 * k, "#8fb4ff", 4)
def build(L, shut=0, warn=False):
    floor(shut, warn); hall()
    for y, r in enumerate(L):
        for x, c in enumerate(r):
            if min(x, y, W - 1 - x, H - 1 - y) < shut: continue
            if c == "#": pillar(x, y)
            elif c == "c": crate(x, y)
            elif c in "rbk": case(x, y, c)
SC = 1.12
for _n in ("sprint", "sprint2", "run", "run2", "shove"): body.FLOW[_n] = ((-.75, .05, -.62), (-.65, .12, -.75))
def coils(k=1.0):
    """The station's great insulators, standing round the floor."""
    st = mat("#33436e", .35, .5, coat=.5)
    for i, (x, y, h) in enumerate([(-9, 13, 9), (-4.4, 17, 13), (4.8, 16, 12), (9.6, 12, 8), (0, 24, 17), (-14, 20, 14), (15, 21, 15)]):
        for j in range(int(h / .8)): obj(torus(1.15 - .035 * j, .24, 40, 10), st, (x, y, -1 + j * .8))
        obj(cyl(.62, h, .05, 30), mat("#1b2747", .4, .5), (x, y, h / 2 - 1.2)); obj(blob(1, 1, 30, 20), glow("#6fd6ff" if i % 2 else "#ffc56a", 5 * k), (x, y, h - .6), s=.85); obj(torus(1.5, .10, 60, 8), glow(CYAN, 2.4 * k), (x, y, h * .45))
def stand(d, c, x, y, yaw, pose, dx=0, dy=0): p = at(x, y); q = (p[0] + dx, p[1] + dy, 0); ring(q, c); who(d, (*q[:2], .05), yaw, pose, s=SC); lit((*q[:2], 0)); return (*q[:2], SC * 2.0)
def eyes(size=PH): return camera((0, -6.3, 18.9), (0, .0, 0), 30.6, *size, shift=(0, -.068))
def lit(p, k=1.0): linked(light("AREA", (p[0] - 2, p[1] - 3, 4), (p[0], p[1], .8), 190 * k, "#fff0d8", 1)); linked(light("AREA", (p[0] + 2, p[1] + 2.6, 3), (p[0], p[1], .8), 460 * k, "#bfe0ff", .8))
R, Lf, U, Dn = math.pi / 2, -math.pi / 2, math.pi, 0
def scene(L, me, foe, fx=lambda: 0, size=SM, shut=0, warn=False, k=1.25):
    """me and foe: x, y, yaw, pose, dx, dy. yaw 0 looks down the screen."""
    start([("captain", me[3]), ("farad", foe[3])], [(-1, "#03050c"), (0, "#0a1536"), (1, "#0d1c4a")], .8); build(L, shut, warn); lights(k); a, b = stand("captain", YOU, *me), stand("farad", RIV, *foe); fx(); eyes(size); return dict(you=a, rival=b, **{f"c{x}_{y}": at(x, y) for x in range(W) for y in range(H)})
#        0..8
PLAY = ["..c...c..", ".#c#.#.#.", "....c....", ".#.#.#.#.", "....c.cr.", ".#.#.#.#c", ".b.......", "c#.#.#.#c", ".......b.", ".#c#.#.#.", ".cc......", "c#.#.#c#.", "....c..c.", ".#.#c#.#.", "...c....."]
def play(size=PH): return scene(PLAY, (3, 8, Lf + .5, "sprint"), (6, 6, R - .3, "sprint2", .2), lambda: (bomb(4, 8, YOU, .72, (.28, -1.0)), bomb(8, 6, YOU, .38), flame([(2, 4), (1, 4), (0, 4), (2, 3), (2, 2), (2, 5), (2, 6), (3, 4)], seed=5), bits(at(4, 4), 34, 3)), size)
def s1(): return scene(turned(FULL), (0, 14, U - .5, "ready", .05), (8, 0, -.4, "ready"))
OPEN = turned(FULL); OPEN[14] = ".." + "." + OPEN[14][3:]
def s2(): return scene(OPEN, (0, 13, R - .5, "brace"), (8, 1, -.6, "brace"), lambda: (flame([(1, 14), (0, 14), (2, 14)], seed=2), bits(at(2, 14), 30, 2), power("r", at(2, 14), .5, 1.2)))
M3 = ["....c....", ".#.#c#.#.", "..c.c....", ".#c#.#.#.", "c.cb.c...", "c#.#.#c#c", ".ck.....r", "c#.#.#.#c", "r.....kc.", "c#c#.#.#c", "...c.bc.c", ".#c#.#.#c", "c...c..c.", ".#.#.#c#.", "....c.c.."]
def s3(): return scene(M3, (2, 8, Lf + .3, "sprint", .1), (5, 6, R - .3, "run2", 0), lambda: (bomb(4, 8, YOU, .80), bomb(4, 4, RIV, .55)))
M4 = ["......c..", ".#.#.#.#.", "....c....", ".#.#.#.#.", "....c....", ".#.#.#c#c", ".........", "c#.#.#.#.", ".........", "c#c#.#.#.", "...c...c.", ".#.#.#c#.", "..c......", ".#.#.#.#.", "....c...."]
def s4(): return scene(M4, (4, 6, R - .35, "shove", -.1), (8, 7, U + .2, "run", 0), lambda: (bomb(6, 6, YOU, .50, (at(6, 6)[0] + .2, at(6, 6)[1])), bomb(8, 9, YOU, .30), speedy(at(5, 6), 1)))
def speedy(p, d):
    m = ghost("#dff2ff", 3, .5); r = np.random.default_rng(1)
    for i in range(9): y = p[1] + r.uniform(-.3, .3); z = r.uniform(.1, .6); obj(tube([(p[0] + 1.0, y, z), (p[0] - r.uniform(.2, .8), y, z)], [.03, .002], 6, 1), m)
M5 = [".........", ".#.#.#.#.", ".........", ".#.#.#.#.", ".........", ".#.#.#.#.", "..c......", ".#.#.#.#.", "......c..", ".#.#.#.#.", ".........", ".#c#.#.#.", ".....c...", ".#.#.#.#.", "........."]
def s5(): return scene(M5, (3, 8, Lf - .4, "sprint2"), (6, 5, R, "sprint2"), lambda: (bomb(4, 6, YOU, .6), bomb(5, 8, RIV, .7)), shut=1, warn=True)
def s6(): return scene(M5, (3, 8, R - .4, "brace"), (5, 6, .3, "hit"), lambda: (flame([(4, 6), (3, 6), (5, 6), (6, 6), (4, 5), (4, 7), (4, 4), (4, 8)], seed=8),), shut=2)
def near(win_):
    who_ = "captain"; start([("captain", "win" if win_ else "sat")], [(-1, "#03050c"), (0, "#0a1536"), (1, "#0d1c4a")], .7 if win_ else .4); build(M5, 0); coils(1 if win_ else .5); lights(1.0 if win_ else .6, "#ffe2b0" if win_ else "#8fb0ff")
    p = at(4, 9); q = (0, p[1] + .1, 0); ring(q, YOU if win_ else "#5d6b94"); f = who("captain", (*q[:2], .05), 0 if win_ else .25, "win" if win_ else "sat", s=1.35)
    linked(light("AREA", (-3, -8, 5), (0, q[1], 1.6), 2200 if win_ else 1500, "#fff0d8" if win_ else "#cfdcff", 2)); linked(light("AREA", (3.4, 2, 5), (0, q[1], 1.6), 2400 if win_ else 1500, "#ffc35a" if win_ else "#7fa4ff", 1.4)); linked(light("AREA", (-3.4, 2, 4), (0, q[1], 1.6), 1800 if win_ else 1100, CYAN, 1.2))
    if win_: flame([(4, 5), (3, 4), (5, 4), (4, 4), (2, 4), (6, 4), (4, 3), (4, 6)], seed=3); sparks((0, q[1] + .6, 2.4), 170, (3, 2, 3), size=.03); bits(at(4, 6), 40, 6)
    else:
        for i, (x, y) in enumerate([(-.8, .5), (.9, .4), (.3, .9)]): wisp((x, q[1] + y, 0), i)
        obj(cyl(1.25, .008, .001, 48), mat("#070a14", .9), (0, q[1], .012)); bits(at(4, 9), 26, 9, ("#2a3350", "#141a2c"), .3)
    camera((0, q[1] - 6.6, 2.7), (0, q[1], 1.42), 27, *PH, fstop=5, focus=6.6, shift=(0, -.12)); return dict(you=(0, q[1], 2.7), head=tuple(at_joint(f, "hed")))
def wisp(p, i):
    """A thread of smoke going up, and the last of the charge crawling on the tiles."""
    g = np.random.default_rng(i + 3); L = [(p[0] + .16 * math.sin(z * 2.1 + i) * z ** .6, p[1], .05 + z) for z in np.linspace(0, 3.6 + i * .4, 16)]
    o = obj(tube(L, [.03 + .17 * math.sin(math.pi * t) for t in np.linspace(0, 1, 16)], 14, 3), ghost("#8fa3cf", .5, .16)); o.visible_shadow = False
    for k in range(3):
        a = np.array([p[0], p[1], .05]); M = [tuple(a)]
        for n in range(5): a = a + g.normal(0, .17, 3) * (1, 1, .2); a[2] = .05; M.append(tuple(a))
        obj(tube(M, .016, 6, 1), glow(CYAN, 9))
def win(): return near(True)
def loss(): return near(False)
TVM = ["....c....", ".#c#.#.#.", "..c......", ".#.#.#c#.", "......c..", ".#c#.#.#.", ".c......b", ".#.#.#.#.", "..k......", "c#.#.#.#c", ".cc..r...", ".#.#.#c#.", ".....c...", ".#c#.#.#.", "....c...."]
def tv():
    start([("captain", "shove"), ("farad", "sprint")], [(-1, "#03050c"), (0, "#0a1536"), (1, "#0d1c4a")], .8); build(TVM); lights(1.25); a = stand("captain", YOU, 4, 9, U - .2, "shove", 0, -.1); b = stand("farad", RIV, 4, 5, Dn + 2.6, "sprint", 0, .1)
    bomb(4, 7, YOU, .55, (at(4, 7)[0], at(4, 7)[1] - .1)); bomb(6, 6, RIV, .7); flame([(2, 6), (2, 5), (2, 7), (2, 4), (3, 6), (1, 6), (2, 8)], seed=5); bits(at(1, 6), 34, 3)
    camera((10.6, 0, 13.6), (.40, 0, 0), 58, *TV, fstop=11, focus=16, shift=(0, -.036)); return dict(you=a, rival=b)
if __name__ == "__main__": wants(sys.argv[1:], globals())
