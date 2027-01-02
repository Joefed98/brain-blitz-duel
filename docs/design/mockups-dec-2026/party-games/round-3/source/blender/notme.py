"""Not Me. Sports: a bouncy castle at a summer fair, just after sunset. Everything is shiny blown-up vinyl, so the black bomb is the one hard, dull thing in the picture."""
from props import *
W, H = 11.2, 7.2
def vinyl(c, k=None): return mat(c, .16, coat=1, sss=.06, bump=.05, bs=5, key=("vinyl", c, k))
def pad(x, y, r=.45, z=.3):
    """One blown-up panel: domed, pinched along its seams."""
    k = ("pad", x, y, r, z)
    if k not in MESH: grid(22, 22, lambda u, v: ((u - .5) * x, (v - .5) * y, z * (1 - abs(2 * u - 1) ** 7) ** .55 * (1 - abs(2 * v - 1) ** 7) ** .55 * (.86 + .14 * math.cos((u - .5) * 3) * math.cos((v - .5) * 3))), k)
    return MESH[k]
def tubev(a, b, r, c, n=7):
    a, b = V(a), V(b); P, R = [], []
    for i in range(n * 8 + 1): t = i / (n * 8); P.append(a.lerp(b, t)); R.append(r * (.86 + .14 * abs(math.sin(t * n * math.pi)) ** .5))
    obj(tube(P, R, 22, 1), vinyl(c)); [obj(blob(), vinyl(c), q, s=r * .86) for q in (a, b)]
def turret(x, y, c, c2, h=4.6, r=1.05):
    pr = [(0, 0)]
    for i in range(5): z = i * h / 5; pr += [(r * .84, z), (r * 1.0, z + h * .06), (r * 1.02, z + h * .1), (r * 1.0, z + h * .14), (r * .84, z + h * .2)]
    obj(lathe(pr, 40), vinyl(c), (x, y, 0)); obj(lathe([(0, 2.0), (.12, 1.85), (.62, .95), (1.18, .28), (1.38, .06), (1.3, -.1), (.8, -.14)], 40), vinyl(c2), (x, y, h)); obj(blob(), vinyl("#FFD23D"), (x, y, h + 2.06), s=.24)
def castle():
    A, B = "#3d57c9", "#5673e2"; nx, ny = 8, 5; dx, dy = 2 * W / nx, 2 * H / ny
    for i in range(nx):
        for j in range(ny): obj(pad(dx, dy), vinyl(A if (i + j) % 2 else B), (-W + dx * (i + .5), -H + dy * (j + .5), -.3))
    obj(box(2 * W + 2, 2 * H + 2, 1.2, .3), vinyl("#2b3f9c"), (0, 0, -1.0)); red, yel = "#ff5a4e", "#ffd23d"
    for i in range(3): z = .55 + i * 1.0; c = (red, yel, red)[i]; tubev((-W - .5, H + .4, z), (W + .5, H + .4, z), .56, c, 14)
    for s in (-1, 1): [tubev((s * (W + .5), -H, z), (s * (W + .5), H, z), .54, c, 9) for z, c in ((.5, red), (1.45, yel))]
    for i in range(9): x = -W + 1.4 + i * (2 * W - 2.8) / 8; i % 1 or obj(blob(.6, .6), vinyl(red if i % 2 else "#ff8f3d"), (x, H + .4, 3.45), s=(.62, .5, .52))
    turret(-W - .5, H + .4, "#ff8f3d", "#8a5cf0", 5.0, 1.2); turret(W + .5, H + .4, "#ff8f3d", "#8a5cf0", 5.0, 1.2); turret(-W - .6, -H - .2, "#ff8f3d", "#8a5cf0", 1.9, .9); turret(W + .6, -H - .2, "#ff8f3d", "#8a5cf0", 1.9, .9); tubev((-W, -H - .5, .05), (W, -H - .5, .05), .42, yel, 14)
def bulbs(a, b, sag=1, n=20, cols=("#ffd98a", "#ffb0a0", "#a8e4ff")):
    a, b = V(a), V(b); P = [a.lerp(b, i / n) - V((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; obj(tube(P, .025, 6, 1), mat("#20222e", .6)); [obj(blob(u=12, v=8), glow(cols[i % len(cols)], 9), P[i] - V((0, 0, .16)), s=(.12, .12, .16)) for i in range(1, n)]
def wheel(at, r=10):
    g = empty(at, (0, 0, .28)); w = mat("#f4ecff", .4, coat=.5); [obj(torus(r * k, .12, 96, 8), w, (0, y, 0), (math.pi / 2, 0, 0), parent=g) for k in (1, .82) for y in (-.6, .6)]
    for i in range(16):
        a = i * tau / 16; d = V((math.cos(a), 0, math.sin(a))); obj(tube([(0, -.6, 0), d * r + V((0, -.6, 0))], .07, 6, 1), w, parent=g); c = ("#ff5a4e", "#ffd23d", "#41c7ff", "#8a5cf0")[i % 4]; obj(blob(.6, .7, 24, 14), mat(c, .3, coat=.8, emit=c, ek=.3), d * (r + .1) + V((0, 0, -1.0)), s=(.85, .8, .75), parent=g)
        for j in range(5): obj(blob(u=8, v=6), glow("#ffe2a0" if j % 2 else "#ff9fd0", 8), d * r * (.3 + j * .17) + V((0, -.75, 0)), s=.13, parent=g)
    for s in (-1, 1): obj(tube([(0, 0, 0), (s * r * .5, 0, -r * 1.35)], .3, 10, 1), w, parent=g)
def tent(at, c, s=1):
    g = empty(at, s=s); n = 16; P = lambda t, r, z: (r * math.cos(t), r * math.sin(t), z)
    for i in range(n): a, b = i * tau / n, (i + 1) * tau / n; m = mat(c if i % 2 else "#fff6ea", .7, sheen=.3); obj(make(None, [P(a, .1, 5), P(b, .1, 5), P(a, 1.4, 3.5), P(b, 1.4, 3.5), P(a, 3.4, 2.4), P(b, 3.4, 2.4), P(a, 3.2, 0), P(b, 3.2, 0)], [(0, 2, 3, 1), (2, 4, 5, 3), (4, 6, 7, 5)]), m, parent=g)
    obj(blob(), glow("#ffd98a", 6), (0, 0, 5.1), s=.18, parent=g)
def setting():
    world([(-1, "#5a4a7a"), (-.04, "#ff9d6a"), (.07, "#ff8f86"), (.22, "#b86fb8"), (.5, "#4f56b4"), (1, "#26317f")], k=.8); castle(); obj(grid(1, 1, lambda u, v: ((u - .5) * 200, (v - .4) * 200, -1.6)), mat("#5f7f63", .9, bump=.5, bs=2, var=.4, vs=.5, var2="#4a6a58", emit="#8a5a78", ek=.35)); [obj(blob(u=20, v=12), mat("#4d5f7a", .9, bump=1, bs=3, emit="#7a4f7c", ek=.22), (-60 + i * 5.4, 48 + (i % 3) * 2, -.5), s=(4.2, 3, 3.4 + (i * 7 % 5) * .7)) for i in range(23)]
    light("AREA", (-9, -15, 13), (0, 0, 0), 3300, "#ffe6cf", 7); light("AREA", (12, -6, 10), (0, 0, 0), 1300, "#ffc7e0", 6); light("AREA", (0, 18, 10), (0, 0, 1), 1700, "#ff9a78", 12); light("AREA", (0, 0, 13), (0, 0, 0), 700, "#cfd6ff", 8)
    wheel((-15, 32, 12), 11); tent((9, 26, -1.6), "#e94f64", 1.5); tent((19, 24, -1.6), "#3aa6d8", 1.3); tent((-4, 27, -1.6), "#f2a93b", 1.25); tent((-25, 24, -1.6), "#8a5cf0", 1.3)
    F = lambda i, t: ((t - .5) * 34, H + 3.2 + i * 1.0, 1.4 + i * .75, 0); obj(box(36, 4, 3, .1), mat("#7b4fb8", .7), (0, H + 5, -.2)); crowd([(i, 34) for i in range(3)], F, s=1.05)
    for a, b in (((-W - .5, H + .4, 7.0), (0, H + 1, 8.2)), ((0, H + 1, 8.2), (W + .5, H + .4, 7.0)), ((-24, 18, 9), (0, H + 1, 8.2)), ((24, 18, 9), (0, H + 1, 8.2))): bulbs(a, b, .9, 22)
    for i in range(7): q = i * 1.7; obj(blob(), mat(("#ff5a4e", "#ffd23d", "#41c7ff")[i % 3], .2, coat=1), (-22 + i * 7.5, 22 + math.sin(q) * 3, 10 + math.cos(q) * 2.5), s=(.8, .8, 1))
def bomb(at, n="4", r=.62, hot=1, face=None):
    """The number faces the camera, always."""
    g = empty(at, (0, 0, 0) if face is None else face); obj(blob(u=60, v=36), mat("#16161f", .30, .4, coat=.6), s=r, parent=g); obj(cyl(r * .30, r * .26, .03), mat("#3c3f52", .3, .9), (0, 0, r * .92), parent=g); f = [(0, 0, r * 1.15), (r * .12, 0, r * 1.45), (r * .42, 0, r * 1.62), (r * .66, 0, r * 1.5)]; obj(tube(f, r * .07, 10, 6), mat("#e8d5a8", .9, bump=1, bs=40), parent=g)
    e = V(f[-1]); obj(blob(u=16, v=10), glow("#ffe08a", 22), e, s=r * .14, parent=g); q = random.Random(4)
    for i in range(16): d = V((q.gauss(0, 1), q.gauss(0, 1), q.gauss(.3, 1))).normalized(); obj(tube([e + d * r * .15, e + d * r * q.uniform(.4, .85)], [r * .035, .003], 5, 1), glow("#ffb347" if i % 2 else "#fff0b0", 14), parent=g)
    text(n, r * 1.35, .02, glow("#ff4a35", 5), (0, -r * 1.01, 0), (math.pi / 2 - .25, 0, 0), g); light("POINT", V(at) + V((r * .6, -.3, r * 1.6)), e=90 * hot, c="#ffb25a", size=.2); return g
def post(id, x, y, s=1.2, expr="grin", pop=0):
    """Out: you're a sprung bumper. Your own head on a stripy vinyl post."""
    c, c2 = CAST[id]["c"], CAST[id]["c2"]; h = 1.0 + pop
    for i in range(4): z = i * h / 4; obj(torus(.60 - i * .045, .235, 48, 16), vinyl(c if i % 2 == 0 else c2), (x, y, z + .2), s=(s, s, s * .9))
    obj(torus(1.02, .05, 72, 8), glow(c, 1.4), (x, y, .06), s=(s, s, s * .4)); m = mascot(id, (x, y, h * s * .92 - .20), 0, "squash", expr, s, ring=False); return m
def hop(m, z): m["root"].location.z += z; return m
def P(L, s, **k):
    out = []
    for q in L: out.append(mascot(q[0], (q[1], q[2], 0), q[3], q[4], q[5], s, **{**k, **(q[6] if len(q) > 6 else {})})) if len(q) < 8 else (obj(lathe([(0, 0), (.62 * s, 0)], 40), ghost("#0c1338", .2, .45), (q[1], q[2], .03)), out.append(mascot(q[0], (q[1], q[2], q[7]), q[3], q[4], q[5], s, ring=False)))
    return out
def arc(a, b, h, c="#ff7a5a", n=11):
    a, b = V(a), V(b)
    for i in range(1, n): t = i / n; obj(blob(u=12, v=8), glow(c, 3), a.lerp(b, t) + V((0, 0, h * 4 * t * (1 - t))), s=.05 + .09 * t)
def tv4():
    setting(); ms = P([("jo", -4.1, -.9, 1.0, "throw", "roar"), ("sam", 2.4, -1.6, -.55, "star", "scream", {}, 1.35), ("nkechi", 5.8, 1.9, -.9, "run", "shock")], 1.5); ms.append(post("priya", -1.7, 4.2, 1.4, "happy")); bomb((.7, -1.6, 2.4), "3", .82); arc((-3.0, -1.4, 2.0), (.3, -1.6, 2.4), .5); obj(torus(1.25, .07, 72, 8), glow("#ff4a35", 3), (2.4, -1.6, .06), s=(1, 1, .4)); camera((0, -21.5, 7.6), (.1, 1.0, 3.3), 45); return ms
def tv16():
    setting(); ms = P([("jo", -4.6, -2.2, .9, "throw", "roar"), ("sam", -.6, -1.6, -.3, "star", "scream", {}, 1.15), ("nkechi", 2.4, .3, -.9, "run", "shock"), ("ali", -7.6, .6, -.9, "run2", "shock"), ("kit", 4.6, 2.9, .4, "carry", "scream"), ("rowan", 1.2, 4.3, -1.0, "run", "worry"), ("hana", 7.6, 4.2, 1.0, "run2", "scream"), ("bart", -5.6, 2.9, .5, "run", "smug"), ("lu", 3.0, -4.3, .5, "run2", "grin"), ("tamsin", -2.2, -4.9, -.4, "run", "worry"), ("oskar", -7.6, -3.6, .5, "run", "scream"), ("freya", 7.0, -1.2, .8, "run2", "shock")], 1.27)
    ms += [post("priya", -2.6, 5.4, 1.15, "happy"), post("dev", 6.6, -4.8, 1.15, "smug"), post("bilal", 9.3, 1.4, 1.15, "grin"), post("marcus", -9.0, 5.0, 1.15, "happy")]; bomb((-2.3, -2.0, 2.2), "3", .72); bomb((4.6, 2.75, 3.15), "7", .72, .6); camera((0, -24.6, 15.4), (-.1, .9, 1.75), 45); return ms
def moment():
    setting(); ms = [post("priya", -4.6, 1.2, 1.55, "happy", .2)] + P([("jo", 2.6, -1.0, -.5, "fly", "scream", {}, 1.0), ("nkechi", 5.4, 1.4, -.8, "run", "scream"), ("sam", -1.2, -1.9, -.2, "slide", "shock")], 1.65); bomb((1.2, -1.3, 2.9), "0", .95, 3); obj(torus(1.9, .10, 72, 8), glow("#ff4a35", 5), (1.6, -1.0, .06), s=(1, 1, .4)); arc((-3.3, .5, 2.5), (.8, -1.2, 2.9), 1.0); camera((0, -20.0, 6.9), (.4, .5, 2.75), 44); return ms
def phone():
    setting(); ms = P([("sam", 0, -3.2, .1, "carry", "scream"), ("priya", 3.6, 3.4, -.5, "run", "shock"), ("jo", -3.6, 4.2, .6, "run2", "shock")], 1.6); bomb((0, -3.5, 3.55), "5", .85); camera((0, -14.6, 5.0), (0, 0, 2.2), 27, 780, 1688, fstop=1.6, focus=11, shift=(0, -.42)); return ms
FRAMES = {"tv-4": tv4, "tv-16": tv16, "moment": moment, "phone": phone}
