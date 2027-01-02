"""Direction C, the machines: hydraulic brawlers in worn enamel. The enamel is the owner's colour; their card art is the lit panel in the chest, set in their own frame."""
from fig import *
from sculpt import *
from mascot import CAST, ALL, FOUR, FOCUS
ME = os.path.abspath(__file__)
BODY = dict(thigh=.355, shin=.345, ank=.150, hipw=.165, hipz=.03, low=.150, mid=.270, neck=(.02, 0, .235), nl=.045, hoff=(.03, 0, .125), shw=.385, shx=-.005, shz=.105, upper=.330, fore=.330)
# the eyes on the glass: kind, tilt (inner end down), size; the mouth: kind
EXPR = {"calm": ("bar", 0, .8, "line"), "grin": ("bar", .15, .95, "smile"), "smug": ("half", .25, .9, "smirk"), "happy": ("arc", 0, 1, "smile"), "fierce": ("slant", .5, 1, "teeth"), "roar": ("slant", .55, 1.1, "open"), "shout": ("bar", .2, 1.1, "open"), "shock": ("ring", 0, 1.1, "o"), "scream": ("ring", -.2, 1.25, "o"), "worry": ("bar", -.45, .9, "wave")}
g_ = lambda x, w=.0032: np.exp(-((x / w) ** 2))
def slab(q, h, r): return bx(q, (0, 0, 0), h, None, r)
def part(q, n):
    x, y, z = q[..., 0], q[..., 1], q[..., 2]; ay = np.abs(y); S = lambda *a: np.stack(a, -1)
    if n == "chest":
        t = 1 - .55 * np.clip(-z - .02, 0, .3); p = S(x / t, y / t, z); d = slab(p, (.205, .285, .215), .085) * .85; d = smin(d, ell(q, (.10, 0, .03), (.150, .235, .170)), .05); d = smax(d, ay * .55 + z * .83 - .275, .03); d = smax(d, .115 - np.sqrt(x * x + y * y + (z - .285) ** 2), .012)
        d = smax(d, -slab(q - A(.262, 0, .035), (.060, .150, .112), .030), .008); d = d + .0055 * (g_(ay - .205) * (np.abs(z) < .3) + g_(z + .120)) * (x > -.1); d = d + .006 * g_(z - .02) * (x < -.02) ; v = np.maximum(np.abs(ay - .243) - .016, np.abs(z + .035) - .060); return smax(d, -np.maximum(np.maximum(v, .06 - x), .018 * np.cos(z * 210) - .006), .004)
    if n == "pelvis": d = slab(q, (.125, .165, .085), .045); d = smin(d, cone(S(x, ay, z), A(0, .10, -.02), A(0, .175, -.03), .095, .085), .03); return d + .005 * (g_(ay - .085) + g_(z - .035))
    if n == "dome":  # shoulder: x is out from the body
        d = np.sqrt((x / .95) ** 2 + y * y + (z / 1.02) ** 2) - .168; d = smax(d, -(np.sqrt(x * x + y * y + z * z) - .138), .004); d = smax(d, -x + .25 * z - .062, .010); d = d + .0055 * g_(np.hypot(y, z) - .075); return d - .008 * np.clip((.016 - np.abs(y)) / .006, 0, 1) * (np.hypot(y, z) > .078)
    if n == "upper": d = cone(q, A(.07, 0, 0), A(.245, 0, 0), .088, .074); d = smax(d, np.abs(x - .155) - .085, .014); return d + .005 * g_(x - .185)
    if n == "fore":  # x runs from the elbow to the wrist; big and square like a gauntlet
        k = .080 + .040 * np.clip(x / .20, 0, 1) - .030 * np.clip((x - .22) / .08, 0, 1); p = np.stack([y, z], -1); r = ((np.abs(y) / k) ** 3.4 + (np.abs(z) / k) ** 3.4) ** (1 / 3.4); d = (r - 1) * k * .8; d = smax(d, np.abs(x - .165) - .140, .016); d = d + .0055 * (g_(x - .075) + g_(x - .255)); return smax(d, -np.maximum(np.maximum(np.abs(y) - .038, np.abs(x - .165) - .062), .100 - z), .006)
    if n == "thigh": k = 1 + .10 * np.sin(x * 9); d = (((np.abs(y) / (.098 * k)) ** 3 + (np.abs(z) / (.104 * k)) ** 3) ** (1 / 3) - 1) * .085; d = smax(d, np.abs(x - .165) - .105, .016); return d + .0055 * (g_(x - .225) + g_(np.abs(y) - .050) * (z > 0) * (x < .225))
    if n == "shin":  # x from the knee to the ankle, z the front
        k = .084 + .052 * np.clip(x / .30, 0, 1) ** 1.3; d = ((np.abs(y) / k) ** 3.2 + (np.abs(z + .012) / (k * 1.08)) ** 3.2) ** (1 / 3.2); d = (d - 1) * k * .8; d = smax(d, np.abs(x - .195) - .155, .016); d = d + .0055 * (g_(x - .085) + g_(np.abs(y) - .062) * (z > 0) * (x > .085)); return smax(d, -np.maximum(np.maximum(np.abs(z + .02) - .040, .016 * np.cos(x * 190) - .004), k * .88 - np.abs(y)) - 9 * (np.abs(x - .22) > .07), .004)
    if n == "knee": d = slab(q, (.050, .072, .080), .030); d = smax(d, x * .8 + np.abs(z) * .6 - .062, .008); return d + .005 * g_(np.abs(z) - .035)
    if n == "foot":
        o = S(x, y, z * 0); fl = smin(cone(o, A(-.05, 0, 0), A(.05, 0, 0), .105, .108), bx(o, (.155, 0, 0), (.095, .118, .05), None, .045), .03); top = z + .030 + .55 * np.clip(x - .02, 0, .3) - .06 * np.exp(-((x + .02) / .07) ** 2); d = smax(smax(fl, top, .025), -(z + .118), .006); return d + .006 * (g_(x - .145) + g_(x + .085))
    if n == "toe": o = S(x, y, z * 0); fl = bx(o, (.155, 0, 0), (.104, .127, .05), None, .045); return smax(smax(smax(fl, np.abs(z + .098) - .036, .010), .165 - x, .006), z + .045 + .5 * np.clip(x - .06, 0, .3) - .024, .010)
    if n == "sole": o = S(x, y, z * 0); fl = smin(cone(o, A(-.05, 0, 0), A(.05, 0, 0), .110, .113), bx(o, (.155, 0, 0), (.100, .124, .05), None, .045), .03); return smax(fl, np.abs(z + .130) - .020, .006) + .008 * (np.sin(x * 170) > .2) * (z < -.128)
    if n == "palm": d = slab(q - A(.070, 0, 0), (.070, .092, .062), .026); d = smin(d, slab(q - A(.075, 0, .040), (.056, .080, .034), .016), .006); return d + .004 * (g_(ay - .031) * (z > .04) + g_(x - .105) * (z > .04))
    if n == "seg": d = slab(q - A(.036, 0, 0), (.048, .029, .031), .013); return d + .0035 * g_(x - .058)
    # heads. x is forward
    if n.startswith("glass"): return smax(headbase(q, n[5:]) + .012, -glassbox(q, n[5:]) * 0 + window(q, n[5:]) - .004, .006)
    if n.startswith("head"): h = n[4:]; d = headbase(q, h); d = smax(d, -np.maximum(window(q, h), -(headbase(q, h) + .026)), .006); return d - .0075 * g_(window(q, h) - .012, .009) * (x > 0) + seams(q, h)
glassbox = lambda q, h: q[..., 0]
def window(q, h):
    """The outline of the glass, seen from the front: below nought is inside."""
    y, z = np.abs(q[..., 1]), q[..., 2]; b = lambda hy, hz, zc, r: (lambda u: np.sqrt((np.maximum(u, 0) ** 2).sum(-1)) + np.minimum(u.max(-1), 0) - r)(np.stack([y - (hy - r), np.abs(z - zc) - (hz - r)], -1)); f = np.where(q[..., 0] > .02, 0, 9)
    return f + {"dome": lambda: b(.145, .092, .010, .075), "cab": lambda: b(.158, .070, .038, .026), "wedge": lambda: b(.150, .046, .030 , .020) + 0 * y, "tank": lambda: b(.128, .082, .008, .035), "bell": lambda: np.sqrt((y / 1.05) ** 2 + (z - .005) ** 2) - .108, "horn": lambda: b(.150, .062, .012, .045)}[h]()
def headbase(q, h):
    x, y, z = q[..., 0], q[..., 1], q[..., 2]; ay = np.abs(y); a = np.stack([x, ay, z], -1)
    if h == "dome": d = ell(q, (-.005, 0, .010), (.168, .182, .160)); return smax(d, -(z + .118), .02)
    if h == "cab": d = bx(q, (0, 0, .020), (.150, .182, .130), None, .040); d = smax(d, x * .90 + z * .44 - .170, .02); return smin(d, bx(q, (.045, 0, -.085), (.135, .150, .046), None, .026), .012)
    if h == "wedge": d = bx(q, (0, 0, .010), (.165, .178, .125), None, .030); d = smax(d, x * .72 + z * .70 - .148, .012); d = smax(d, ay * .86 + z * .5 - .176, .02); return smin(d, bx(q, (.095, 0, -.080), (.090, .125, .042), None, .020), .010)
    if h == "tank": p = np.stack([x, y, z * 0], -1); d = np.hypot(x, y) - .165; d = smax(d, np.abs(z) - .135, .040); return smin(d, smax(np.hypot(x, y) - .176, np.abs(z + .100) - .024, .010), .006)
    if h == "bell": d = ell(q, (-.010, 0, .020), (.158, .160, .172)); d = smin(d, cone(q, A(-.01, 0, -.06), A(-.01, 0, -.115), .150, .172), .03); return smax(d, -(z + .125), .012)
    if h == "horn": d = ell(q, (-.010, 0, .010), (.170, .168, .132)); d = smax(d, x * .55 + z * .84 - .135, .02); return smin(d, cone(a, A(-.03, .12, .04), A(-.06, .20, .16), .055, .020), .03)
def seams(q, h): x, y, z = q[..., 0], q[..., 1], q[..., 2]; return .0050 * (g_(x + .045) + g_(z + .075) * (x < .1)) * (h != "bell") + .005 * (g_(np.abs(y) - .055) * (z > .10)) * (h in ("cab", "dome", "tank"))
BOX = {"chest": ((-.30, -.36, -.30), (.32, .36, .30)), "pelvis": ((-.2, -.32, -.2), (.2, .32, .2)), "dome": ((-.22, -.22, -.22), (.22, .22, .22)), "foot": ((-.2, -.2, -.2), (.34, .2, .14)), "toe": ((-.2, -.2, -.2), (.34, .2, .14)), "sole": ((-.2, -.2, -.2), (.34, .2, .0)), "palm": ((-.05, -.14, -.12), (.2, .14, .14)), "seg": ((-.04, -.06, -.06), (.12, .06, .06)), "knee": ((-.1, -.12, -.14), (.1, .12, .14))}
STEP = {"chest": .0085, "seg": .004, "palm": .006}
def piece(n):
    lo, hi = BOX.get(n, ((-.06, -.2, -.2), (.42, .2, .2)) if n in ("upper", "fore", "thigh", "shin") else ((-.26, -.27, -.20), (.26, .27, .25))); st = STEP.get(n, .0072) * FINE; return cached(("mp", n, st), ME, lambda: mesh(lambda q: part(q, n), lo, hi, st))
PIECES = ["chest", "pelvis", "dome", "upper", "fore", "thigh", "shin", "knee", "foot", "toe", "sole", "palm", "seg"]
def enamel(c, wear=1.0, rough=.26):
    """Glossy paint, chipped to bare steel on the edges, dirt in the joints."""
    k = ("enamel", c, wear)
    if k in MATS: return MATS[k]
    m = mat(c, rough, coat=.7, var=.14, vs=4, bump=.05, bs=30).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]; f = b.inputs["Base Color"].links[0].from_socket; ge = N.new("ShaderNodeNewGeometry"); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 26; no.inputs["Detail"].default_value = 8; co = N.new("ShaderNodeTexCoord"); L.new(co.outputs["Object"], no.inputs["Vector"])
    ad = N.new("ShaderNodeMath"); ad.operation = "MULTIPLY_ADD"; L.new(no.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .22 * wear; L.new(ge.outputs["Pointiness"], ad.inputs[2]); hi = N.new("ShaderNodeMapRange"); hi.inputs[1].default_value = .665; hi.inputs[2].default_value = .70; L.new(ad.outputs[0], hi.inputs[0]); lo = N.new("ShaderNodeMapRange"); lo.inputs[1].default_value = .485; lo.inputs[2].default_value = .40; L.new(ge.outputs["Pointiness"], lo.inputs[0])
    x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(lo.outputs[0], x.inputs[0]); L.new(f, x.inputs[6]); x.inputs[7].default_value = lin(mix(c, "#0b0a12", .78)); y = N.new("ShaderNodeMix"); y.data_type = "RGBA"; L.new(hi.outputs[0], y.inputs[0]); L.new(x.outputs[2], y.inputs[6]); y.inputs[7].default_value = lin("#c9ced8"); L.new(y.outputs[2], b.inputs["Base Color"]); L.new(hi.outputs[0], b.inputs["Metallic"]); MATS[k] = m; return m
def lit(name, c2, k=1.35):
    """The chest panel: card art behind glass, lit from inside."""
    kk = ("lit", name, c2)
    if kk in MATS: return MATS[kk]
    m = artmat(name, c2, rough=.08, coat=1, off=FOCUS.get(name, 0)).copy(); t, N, L = nodes(m); b = N["Principled BSDF"]
    if name: L.new(b.inputs["Base Color"].links[0].from_socket, b.inputs["Emission Color"])
    else: b.inputs["Emission Color"].default_value = lin(c2)
    b.inputs["Emission Strength"].default_value = k if name else .25; MATS[kk] = m; return m
STEEL = lambda: mat("#8f97a8", .28, 1, bump=.15, bs=40, rv=.12, vs=5); DARK = lambda: mat("#23252f", .55, .3, bump=.2, bs=50); RUB = lambda: mat("#15161c", .75)
def rod(F, a, b, r, m): a, b = A(*a), A(*b); F.add(cyl(1, 1, .0, 28), m, frame(b - a, A(.1, .3, 1)) @ np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0.]]), a, (r, r, np.linalg.norm(b - a)))
def piston(F, a, b, r=.026): a, b = A(*a), A(*b); m = a + (b - a) * .56; rod(F, a, m, r, DARK()); rod(F, a + (b - a) * .5, b, r * .55, mat("#e6eaf2", .08, 1)); rod(F, m - (b - a) * .05, m + (b - a) * .02, r * 1.25, STEEL())
def disc(F, c, ax, r, w, m, m2=None):
    c, ax = A(*c), nrm(ax); rod(F, c - ax * w, c + ax * w, r, m)
    if m2 is not None: [rod(F, c + ax * s * w * .9, c + ax * s * (w + .012), r * .62, m2) for s in (-1, 1)]
def hand(F, R, w, side, shape, pal, seg, k=1.05):
    sy = 1 if side == "R" else -1; P = lambda *v: w + R @ (A(*v) * k); F.add(solid(("mp", "palm"), piece("palm")), pal, R, w, k); st = STEEL(); a = {"fist": (75, 85), "open": (12, 16), "loose": (32, 40)}[shape]
    for i in range(3):
        y = (i - 1) * .062; p = A(.135, y, .012); q = 0; sp = (i - 1) * (14 if shape == "open" else 2); base = rot(sp, 0, 0)
        for j in range(2): q += a[j]; Rj = base @ rot(0, q, 0); F.add(blob(u=16, v=10), st, R, P(*p), .027 * k); F.add(solid(("mp", "seg"), piece("seg")), seg, R @ Rj, P(*p), (k * (1.0 if j == 0 else .92), k, k * (1 if j == 0 else .9))); p = p + Rj @ A(.076, 0, 0)
    p = A(.045, sy * .095, -.010); T = {"fist": ((-20 * -sy, 30), (-58 * -sy, 60)), "open": ((52 * sy, 5), (30 * sy, 12)), "loose": ((36 * sy, 24), (12 * sy, 44))}[shape]
    for j in range(2): Rj = rot(*T[j]); F.add(blob(u=16, v=10), st, R, P(*p), .028 * k); F.add(solid(("mp", "seg"), piece("seg")), seg, R @ Rj, P(*p), k); p = p + Rj @ A(.074, 0, 0)
def facelit(F, R, t, k, h, ex, glowm):
    """The face drawn in light on the glass."""
    e, tl, sz, mo = EXPR[ex]; hb = lambda y, z: headbase(np.stack([np.linspace(.0, .26, 300), np.full(300, y), np.full(300, z)], -1), h) + .0105; xs = np.linspace(.0, .26, 300); surf = lambda y, z: float(xs[np.argmin(np.abs(np.where(xs > .02, hb(y, z), 9)))])
    zc, ey, r = {"dome": (.030, .066, .036), "cab": (.038, .076, .036), "wedge": (.030, .072, .028), "tank": (.026, .058, .034), "bell": (.022, .046, .032), "horn": (.018, .072, .034)}[h]; r *= sz
    def ln(P2, w, closed=False): pts = [(surf(y, z) + .002, y, z) for y, z in P2]; F.add(tube(pts, w, 6, 4, closed), glowm, R, t, k)
    def fill(P2):
        c = np.mean(P2, 0); V_ = [(surf(*c) + .003, *c)]; n = len(P2); [V_.append((surf(*(c + (np.array(p) - c) * f)) + .003, *(c + (np.array(p) - c) * f))) for f in (.5, 1) for p in P2]; F_ = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + i, 1 + n + i, 1 + n + (i + 1) % n, 1 + (i + 1) % n) for i in range(n)]; F.add(make(None, V_, F_), glowm, R, t, k)
    for s in (-1, 1):
        c = np.array([s * ey, zc]); ca, sa = math.cos(tl * .7), math.sin(tl * .7); tr = lambda u, v: tuple(c + np.array([s * (u * ca - v * sa) , (u * sa + v * ca)])); T = np.linspace(0, tau, 20, endpoint=False)
        if e == "bar": fill([tr(r * .80 * sgn(math.cos(a), .6), r * 1.12 * sgn(math.sin(a), .6)) for a in T])
        elif e == "half": fill([tr(r * .95 * math.cos(a), min(r * .18, r * 1.0 * math.sin(a))) for a in T])
        elif e == "slant": fill([tr(-r * 1.05, -r * .55), tr(-r * .2, -r * .85), tr(r * .95, -r * .55), tr(r * 1.15, r * .60), tr(-r * .1, r * .28), tr(-r * 1.1, r * .02)])
        elif e == "arc": ln([tr(r * 1.05 * math.cos(a), r * 1.0 * math.sin(a) - r * .4) for a in np.linspace(.25, math.pi - .25, 7)], .0105)
        elif e == "ring": ln([tr(r * .95 * math.cos(a), r * 1.05 * math.sin(a)) for a in T[::2]], .0085, True); fill([tr(r * .30 * math.cos(a), r * .34 * math.sin(a)) for a in T])
    mz, w = {"dome": (-.044, .050), "tank": (-.040, .048), "bell": (-.052, .044), "horn": (-.030, .046)}.get(h, (None, 0))
    if mz is not None:
        if mo in ("smile", "line", "wave", "smirk"): f = {"smile": lambda u: .020 * u * u, "line": lambda u: 0, "wave": lambda u: .008 * math.sin(u * 7), "smirk": lambda u: .010 * u + .010 * u * u}[mo]; ln([(u * w, mz + f(u) - .008) for u in np.linspace(-1, 1, 9)], .0060)
        elif mo == "teeth": [fill([(x - .008, mz - .010), (x + .008, mz - .010), (x + .008, mz + .008), (x - .008, mz + .008)]) for x in np.linspace(-.036, .036, 4)]
        else: q = 1.5 if mo == "open" else .8; fill([(q * .024 * math.cos(a), mz - .004 + .020 * math.sin(a)) for a in np.linspace(0, tau, 16, endpoint=False)])
def head(F, J, p, ex, k, en, e2, fr):
    h, R, t = p["head"], J["Rh"], J["hed"]; fin = mat(p["c2"], .26, coat=.8); fin_ = lambda R: R @ np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0.]]); F.add(solid(("mp", "head" + h), piece("head" + h)), en, R, t, k); F.add(solid(("mp", "glass" + h), piece("glass" + h)), mat("#07080f", .05, coat=1), R, t, k); W = lambda *x: t + R @ (A(*x) * k); st, dk = STEEL(), DARK(); lamp = glow("#fff3cf", 5); red = glow("#ff5a3c", 5); facelit(F, R, t, k, h, ex, glow("#f3fbff", 5.0)); ax = R[:, 1]
    for s in (-1, 1): y = {"cab": .182, "wedge": .172, "tank": .166, "bell": .160, "dome": .180, "horn": .165}[h]; disc(F, W(-.010, s * y, .0), ax, .050 * k, .016 * k, dk, e2)
    if h == "cab": F.add(box(.05, .26, .034, .012), dk, R, W(-.02, 0, .166), k); [F.add(blob(.6, .6, 20, 12), lamp, R, W(.008, y, .168), (.012 * k, .022 * k, .014 * k)) for y in (-.09, -.03, .03, .09)]; [F.add(box(.014, .012, .060, .004), st, R, W(.180, y, -.086), k) for y in np.linspace(-.10, .10, 9)]
    if h == "dome": rod(F, W(-.05, -.11, .10), W(-.07, -.15, .29), .007 * k, st); F.add(blob(), red, None, W(-.07, -.15, .30), .020 * k); F.add(torus(.150, .014, 60, 10), e2, R, W(-.005, 0, .085), k)
    if h == "wedge": F.add(plate([(-.13, .02), (.10, .09), (-.02, .20), (-.17, .19)], -.014, .014, .006), fin, R @ rot(90, 0, 90) if False else fin_(R), W(0, 0, .045), k); [F.add(box(.014, .014, .050, .004), st, R, W(.186, y, -.080), k) for y in np.linspace(-.08, .08, 7)]
    if h == "tank": F.add(cyl(.075, .045, .012), dk, R, W(0, 0, .128), k); F.add(cyl(.050, .060, .02), red, R, W(0, 0, .150), k); [rod(F, W(-.05 * 0, s * .172, .04), W(-.09, s * .200, .24), .012 * k, st) for s in (-1, 1)]
    if h == "bell": F.add(torus(.116, .015, 60, 10), fr, R @ rot(0, 90, 0), W(.128, 0, .005), k); [F.add(cyl(.013, .018, .004, 8), st, R @ rot(0, 90, 0), W(.128, .134 * math.cos(a), .005 + .134 * math.sin(a)), k) for a in np.linspace(0, tau, 10, endpoint=False)]; F.add(torus(.045, .013, 32, 8), st, R @ rot(0, 0, 90), W(-.01, 0, .215), k)
    if h == "horn": F.add(plate([(-.15, .0), (.09, .0), (.02, .09), (-.17, .14)], -.013, .013, .006), fin, fin_(R), W(0, 0, .118), k)
def machine(id, at, yaw=0, pose="stand", expr="grin", s=1, up=None, tilt=(0, 0, 0), parent=None, wear=None, ring=True):
    p = {**CAST_C[id], **(wear or {})}; J = joints(BODY, POSES[pose]); F = Fig(at, yaw, s * 1.04, tilt, up, parent); c, c2 = p["c"], p["c2"]; en, e2, fr, st, dk, ru = enamel(c), enamel(c2), framemat(p["frame"]), STEEL(), DARK(), RUB(); ad = lambda n, m, R, t, k=1: F.add(solid(("mp", n), piece(n)), m, R, t, k); Rc, Rp, ch = J["Rc"], J["Rp"], J["chs"]; X = lambda x, y, z: ch + Rc @ A(x, y, z); Y = lambda x, y, z: J["pel"] + Rp @ A(x, y, z)
    ad("chest", en, Rc, X(0, 0, 0)); ad("pelvis", e2, Rp, Y(0, 0, 0)); F.add(box(.040, .120, .075, .014), fr, Rp, Y(.120, 0, .012)); F.add(box(.030, .080, .042, .010), en, Rp, Y(.134, 0, .012))
    # the framed panel in the chest, bolts, vents and stacks behind
    g = grid(12, 8, lambda u, v: (.224 - .030 * (2 * u - 1) ** 2, (u - .5) * .272, .035 + (v - .5) * .196)); F.add(g, lit(p["art"], c2, 1.7), Rc, X(0, 0, 0)); r = [(.246 - .026 * abs(y / .15) ** 2, y, .035 + z) for y, z in ((-.150, -.075), (-.150, .075), (-.110, .114), (0, .114), (.110, .114), (.150, .075), (.150, -.075), (.110, -.114), (0, -.114), (-.110, -.114))]; F.add(tube(r, .0165, 10, 5, True), fr, Rc, X(0, 0, 0))
    for y in (-1, 1):
        F.add(cyl(.018, .016, .004, 6), st, Rc @ rot(0, 90, 0), X(.196, y * .243, .115)); F.add(cyl(.018, .016, .004, 6), st, Rc @ rot(0, 90, 0), X(.190, y * .185, -.135)); a, b = X(-.215, y * .125, -.08), X(-.235, y * .150, .330); rod(F, a, b, .038, st); rod(F, X(-.229, y * .143, .20), X(-.231, y * .146, .25), .046, dk); rod(F, b, X(-.236, y * .152, .350), .044, st); rod(F, X(-.236, y * .152, .345), X(-.2365, y * .1525, .3515), .034, mat("#0a0a0e", 1))
    F.add(box(.16, .30, .24, .04), dk, Rc, X(-.185, 0, .03)); [F.add(box(.02, .24, .014, .004), st, Rc, X(-.268, 0, -.05 + i * .038)) for i in range(5)]
    # waist and neck: rubber bellows
    def bellows(a, b, r, n): a, b = A(*a), A(*b); P = [a + (b - a) * t for t in np.linspace(0, 1, n * 4 + 1)]; F.add(tube(P, [r * (1 + .10 * math.cos(i * math.pi / 2)) for i in range(len(P))], 36, 1), ru)
    bellows(Y(0, 0, .04), X(0, 0, -.15), .130, 5); bellows(J["nck"] - Rc[:, 2] * .08, J["hed"] - J["Rh"][:, 2] * .08, .085, 4); F.add(torus(.118, .020, 48, 10), st, Rc, J["nck"] - Rc[:, 2] * .035)
    for s, y in (("L", 1), ("R", -1)):
        h, e, w, hp, kn, an = (J[n + s] for n in ("sh", "el", "wr", "hp", "kn", "an")); b, kf = J["be" + s], J["kf" + s]; L = nrm(e - h); R1 = frame(L, b); out = nrm(L * .30 + Rc[:, 1] * y * .85 + Rc[:, 2] * .55); Rd = frame(out, Rc[:, 0]) @ rot(0, 0, 0); F.add(blob(), st, None, h, .092); rod(F, X(-.0, y * .22, .105), h, .062, dk); ad("dome", en, Rd, h + out * .014, 1.10); F.add(torus(.158 * 1.10, .0125, 64, 10), fr, Rd @ rot(0, 90 - 14, 0), h + out * (.014 - .058), (1.03, 1, 1))
        ad("upper", e2, R1, h); piston(F, h + L * .10 - b * .085, e + nrm(w - e) * .06 - b * .070); hx = nrm(np.cross(L, w - e) if np.linalg.norm(np.cross(L, nrm(w - e))) > .1 else R1[:, 1]); disc(F, e, hx, .074, .070, dk, e2); L2 = nrm(w - e); R2 = frame(L2, J["Rh" + s][:, 2]); ad("fore", en, R2, e); F.add(torus(.082, .016, 40, 10), fr, R2 @ rot(0, 90, 0), e + L2 * .306); rod(F, e + L2 * .28, w + L2 * .02, .058, st); F.add(box(.10, .052, .018, .006), e2, R2, e + L2 * .165 + R2[:, 2] * .102); hand(F, J["Rh" + s], w, s, J["shape" + s], dk, en)
        T = nrm(kn - hp); R3 = frame(T, kf); F.add(blob(), st, None, hp, .098); ad("thigh", en, R3, hp); hx = nrm(np.cross(T, kf)); disc(F, kn, hx, .082, .082, dk, e2); S_ = nrm(an - kn); f2 = nrm(kf - S_ * (kf @ S_)); R4 = frame(S_, f2); ad("shin", en, R4, kn); ad("knee", e2, frame(nrm(kf), -nrm(S_ + T)), kn + nrm(kf) * .078); piston(F, hp + T * .22 - kf * .10, kn + S_ * .13 - f2 * .098, .024); F.add(blob(), st, None, an, .080); piston(F, kn + S_ * .20 - f2 * .13, an + J["Rf" + s] @ A(-.085, 0, -.02), .022)
        ad("foot", en, J["Rf" + s], an); ad("toe", fr, J["Rf" + s], an); ad("sole", ru, J["Rf" + s], an); [F.add(cyl(.013, .012, .003, 6), st, J["Rf" + s], an + J["Rf" + s] @ A(.115, q, -.082)) for q in (-.07, .07)]
    head(F, J, p, expr, 1.16, en, e2, fr); F.J = J; return F
C_ = lambda id, h: dict(name=CAST[id]["name"], c=CAST[id]["c"], c2=CAST[id]["c2"], art=CAST[id]["art"], frame=CAST[id]["frame"], head=h)
CAST_C = {i: C_(i, h) for i, h in dict(sam="dome", priya="wedge", jo="cab", nkechi="tank", ali="bell", kit="horn", bart="cab", freya="dome", rowan="bell", hana="tank", bilal="wedge", oskar="horn", dev="dome", tamsin="wedge", lu="tank", marcus="cab").items()}
def warm_all(L): warm(piece, PIECES + [a + h for h in sorted({CAST_C[i]["head"] for i, p, e in L}) for a in ("head", "glass")])
