"""What each event stands on: the board and the sand, the bar and the mat, the cage and the hammer, the pole, the arch, the video board. Steel, glass and light."""
from stadium import *
STEEL = lambda: mat("#aab6cc", .22, .95, coat=.4); GUN = lambda: mat("#2a3142", .34, .85); PALE = lambda: mat("#e9eef8", .45, coat=.4)
PANE = lambda c="#bcd8ff", a=.16: mat(c, .04, 0, coat=1, alpha=a, emit=c, ek=.10)
def rod(a, b, r, m, v=14): return obj(bk.tube([tuple(a), tuple(b)], r, v, 1), m)
def strip(p, w, m, z=.012, h=.012):
    """A flat ribbon of light along points on the ground."""
    P = np.array(p, float)[:, :2]; d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; n = np.stack([-d[:, 1], d[:, 0]], 1) * w / 2; A, B = P + n, P - n; k = len(P)
    return obj(make(None, [(*q, z) for q in A] + [(*q, z) for q in B], [(i, k + i, k + i + 1, i + 1) for i in range(k - 1)], False), m)
def ground_text(s, at, size=.6, c="#ffffff", k=1.6, rot=0, sx=1): return text(s, size, .002, glow(c, k), (*at, .02), (0, 0, rot), None, sx)
def mark_line(x0, x1, y, c, k=3, w=.05, z=.03): return obj(box(x1 - x0, w, .012, 0), glow(c, k), ((x0 + x1) / 2, y, z))
# ---- long jump
def runway(x, y0, y1, w=1.22, c="#0f46b4"):
    """Raised a hand's breadth off the turf, edged in light."""
    obj(box(w + .30, y1 - y0, .05, .01), mat("#10162a", .5, .3), (x, (y0 + y1) / 2, .02)); obj(box(w, y1 - y0, .02, 0), mat(c, .60, bump=.2, bs=90, var=.15, vs=1.4, spec=.3), (x, (y0 + y1) / 2, .045))
    for s in (-1, 1): obj(box(.035, y1 - y0, .02, 0), glow("#dfeaff", 1.6), (x + s * (w / 2 + .03), (y0 + y1) / 2, .055))
def pit(x, y0=1.0, l=9.6, w=3.0, marks=(5, 6, 7, 8, 9), best=None, last=None):
    """Raked sand in a steel tray, a line of light every metre. Distances are from the board at y 0."""
    s = mat("#e2b878", .95, bump=1.0, bs=34, var=.35, vs=6, var2="#b98647"); r = np.random.default_rng(2)
    obj(grid(40, 130, lambda u, v: (x + (u - .5) * w, y0 + v * l, .04 + .018 * math.sin(v * l * 34 + math.sin(u * 9) * .8) + .012 * math.sin(u * 23 + v * 31))), s)
    for a, b, c, d in ((x - w / 2 - .09, y0 + l / 2, .18, l + .36), (x + w / 2 + .09, y0 + l / 2, .18, l + .36), (x, y0 + l + .09, w + .1, .18), (x, y0 - .02, w + .1, .10)): obj(box(c, d, .12, .03), STEEL(), (a, b, .03))
    for m in marks:
        mark_line(x - w / 2, x + w / 2, m, "#ffffff", 1.0, .025, .068)
        if m not in (6, 8): continue
        obj(box(.74, .60, .10, .03), GUN(), (x + w / 2 + .66, m, .20), (math.radians(38), 0, 0)); text(str(m), .46, .01, glow("#ffffff", 2.2), (x + w / 2 + .66, m - .045, .255), (math.radians(38), 0, 0))
    if best: mark_line(x - w / 2, x + w / 2, best, GOLD, 6, .05, .075)
    if last: mark_line(x - w / 2, x + w / 2, last, CYAN, 5, .04, .072)
def board(x, foul=True):
    obj(box(1.22, .20, .03, .004), glow("#ffffff", 2.6), (x, -.10, .052))
    if foul: obj(box(1.22, .05, .035, .004), glow("#ff2f4e", 7), (x, .03, .054))
def arc(x, a, R, c=GOLD, k=8, n=22, r=.045, z0=1.05, ghosty=False):
    """The line he will fly: beads from the board to the sand."""
    h = R * math.tan(math.radians(a)) / 4 * 1.0
    for i in range(1, n + 1):
        t = i / n; y = R * t; z = z0 * (1 - t) + 4 * h * t * (1 - t) + .08; o = obj(blob(1, 1, 16, 10), ghost(c, k, .35) if ghosty else glow(c, k * (1 - .35 * t)), (x, y, z), s=r * (1.15 - .4 * t)); o.visible_shadow = False
# ---- the two bars
def upright(x, y, h, top=None, base=True):
    if base: obj(box(.50, .9, .10, .04), GUN(), (x, y, .05))
    obj(box(.10, .10, h, .02), STEEL(), (x, y, h / 2)); obj(box(.03, .02, h - .3, .005), glow(CYAN, 2.2), (x, y - .055, h / 2)); obj(box(.16, .14, .20, .02), GUN(), (x, y, top or h - .3))
def crossbar(x0, x1, y, z, c=CYAN, k=7, tilt=0, r=.032):
    """A glass bar with light in it."""
    g = empty(((x0 + x1) / 2, y, z), (0, tilt, 0)); l = x1 - x0; m = mat(mix(c, "#ffffff", .3), .05, coat=1, alpha=.45, emit=c, ek=1.2)
    for a in (obj(cyl(r, l, .004, 20), m, (-l / 2, 0, 0), (0, math.pi / 2, 0), parent=g), obj(cyl(r * .42, l, .002, 12), glow(mix(c, "#ffffff", .25), k), (-l / 2, 0, 0), (0, math.pi / 2, 0), parent=g)): pass
    for s in (-1, 1): obj(cyl(r * 1.25, .16, .01, 20), STEEL(), (s * (l / 2) - (.16 if s > 0 else 0), 0, 0), (0, math.pi / 2, 0), parent=g)
    return g
def mattress(x, y0, y1, w, h, c="#14235a", edge=GOLD):
    m = mat(c, .62, coat=.12, bump=.25, bs=26, sheen=.2); n = 2; l = (y1 - y0) / n
    for i in range(n): obj(box(w, l - .02, h, .12, 5), m, (x, y0 + l * (i + .5), h / 2 + .06))
    obj(box(w + .02, y1 - y0, .07, .03), mat(edge, .4, .3, coat=.4), (x, (y0 + y1) / 2, h * .55)); obj(box(w + .24, y1 - y0 + .24, .08, .02), GUN(), (x, (y0 + y1) / 2, .04))
    o = text("JOULZ", h * .46, .006, mat("#ffffff", .5, emit="#ffffff", ek=.5), (x, y0 - .006, h * .30), (math.pi / 2, 0, 0)); return o
# ---- the hammer
def orb(at, r=.20):
    """The hammer's head: a glass ball with a charge in it, in a steel yoke."""
    obj(blob(1, 1, 40, 24), mat("#cfeeff", .02, coat=1, alpha=.28, emit=CYAN, ek=.5), at, s=r); obj(blob(1, 1, 24, 16), glow("#eafcff", 26), at, s=r * .34); rr = np.random.default_rng(5)
    for i in range(9):
        d = rr.normal(size=3); d /= np.linalg.norm(d); p = [np.array(at) + d * r * f + rr.normal(0, .10 * r, 3) * (0 < f < 1) for f in (.2, .45, .7, .96)]; obj(bk.tube([tuple(q) for q in p], .008, 6, 1), glow("#a8f2ff", 16))
    obj(torus(r * 1.03, r * .07, 40, 10), STEEL(), at, (.5, .3, 0)); light("POINT", at, (0, 0, 0), 60, "#9fe8ff", .2)
def fadelight(verts, faces, alpha, c, k):
    """One sheet of light whose strength is painted on its points."""
    me = make(None, verts, faces, False); a = me.attributes.new("al", "FLOAT", "POINT"); a.data.foreach_set("value", np.asarray(alpha, np.float32)); q = ("fade", c, k)
    if q not in MATS:
        m = D.materials.new("f"); t, N, L = nodes(m); N.clear(); e = N.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(c); e.inputs[1].default_value = k; tr = N.new("ShaderNodeBsdfTransparent"); x = N.new("ShaderNodeMixShader"); o = N.new("ShaderNodeOutputMaterial"); at = N.new("ShaderNodeAttribute"); at.attribute_name = "al"; L.new(at.outputs["Fac"], x.inputs[0]); L.new(tr.outputs[0], x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0]); MATS[q] = m
    o = obj(me, MATS[q]); o.visible_shadow = False; return o
def swoosh(c, R, a0, a1, z, tilt, w=.16, col=CYAN, k=6, n=90, fade=1.6):
    """The hammer's trail: a ribbon round the thrower that fades behind it. Angles in radians; tilt lifts one side."""
    for ww, kk, aa, cc in ((w * 2.8, k * .5, .30, col), (w, k, .85, mix(col, "#ffffff", .35))):
        P, A = [], []
        for i in range(n + 1):
            f = i / n; t = a0 + (a1 - a0) * f
            for s in (-1, 1): P.append((c[0] + (R + s * ww / 2) * math.cos(t), c[1] + (R + s * ww / 2) * math.sin(t), z + tilt * math.sin(t - .6))); A.append(aa * f ** fade)
        fadelight(P, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], A, cc, kk)
def cage(c, r=3.7, h=6.2, gap=62):
    """Steel posts and glass, open to the field, and cut away on the camera's side."""
    A = np.radians(np.linspace(90 + gap / 2, 450 - gap / 2, 9)); P = [(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in A]; st, gl = STEEL(), PANE("#a9cbff", .07)
    P = [(x, y) for x, y in P]; near = lambda y: y < c[1] - .55 * r
    for x, y in P: near(y) or rod((x, y, 0), (x, y, h), .055, st)
    for (x0, y0), (x1, y1) in zip(P, P[1:]):
        if near(y0) or near(y1): continue
        obj(make(None, [(x0, y0, .1), (x1, y1, .1), (x1, y1, h - .1), (x0, y0, h - .1)], [(0, 1, 2, 3)], False), gl)
        for z in (.1, h * .5, h): rod((x0, y0, z), (x1, y1, z), .030, st)
def circle(c, r=1.07): obj(cyl(r + .10, .05, .01, 90), STEEL(), (*c, .0)); obj(cyl(r, .06, .004, 90), mat("#5d6880", .55, bump=.3, bs=40, var=.2), (*c, .0)); obj(torus(r + .02, .018, 90, 8), glow("#ffffff", 4), (*c, .062))
def sector(c, R=(50, 60, 70, 80), half=17.5, best=None, m0=1.8):
    for s in (-1, 1): a = math.radians(90 + s * half); strip([(c[0] + q * math.cos(a), c[1] + q * math.sin(a)) for q in np.linspace(m0, 90, 30)], .10, glow("#ffffff", 3.0), .02)
    for r in R:
        A = np.radians(np.linspace(90 - half, 90 + half, 40)); strip([(c[0] + r * math.cos(a), c[1] + r * math.sin(a)) for a in A], .22, glow("#ffffff", 1.8), .02)
    if best: A = np.radians(np.linspace(90 - half, 90 + half, 40)); strip([(c[0] + best * math.cos(a), c[1] + best * math.sin(a)) for a in A], .5, glow(GOLD, 6), .03)
# ---- the pole
def pole(a, h1, h2, top, bend=.0, c=GOLD, k=9, r=.030):
    """A glass pole with the charge in it, through both hands."""
    P = [a, h1, h2, top] if bend == 0 else [a, bend, h1, h2, top]
    obj(bk.tube([tuple(p) for p in P], r, 16, 16), mat("#ffe9c0", .05, coat=1, alpha=.38, emit=c, ek=.8)); obj(bk.tube([tuple(p) for p in P], r * .45, 10, 16), glow(mix(c, "#ffffff", .25), k)); obj(blob(1, 1, 16, 10), GUN(), tuple(top), s=r * 1.5)
# ---- the gate and the big screen
def arch(x0, x1, y, h=5.2, words="FINISH", c=CYAN, sc=.62):
    st, g = STEEL(), GUN()
    for x in (x0, x1): obj(box(.34, .34, h, .05), g, (x, y, h / 2)); obj(box(.06, .02, h - .3, .005), glow(c, 5), (x, y - .18, h / 2)); obj(box(.70, .9, .16, .04), st, (x, y, .08))
    l = x1 - x0; obj(box(l + .5, .40, 1.15, .06), g, ((x0 + x1) / 2, y, h)); obj(box(l + .3, .02, .95, .02), mat("#050a1c", .08, coat=1), ((x0 + x1) / 2, y - .205, h)); words and text(words, sc, .01, glow("#ffffff", 4), ((x0 + x1) / 2, y - .23, h), (math.pi / 2, 0, 0))
    for z in (-.55, .55): obj(box(l + .34, .02, .035, .005), glow(c, 5), ((x0 + x1) / 2, y - .215, h + z))
def screen(at, yaw, lines, w=15, h=8.4, legs=True, c=CYAN):
    """The video board: glass in a steel frame. lines: [(words, size, up, colour, strength)]."""
    e = empty(at, (0, 0, yaw)); obj(box(w + .9, .7, h + .9, .12), GUN(), (0, .4, 0), parent=e); obj(box(w + .3, .1, h + .3, .05), STEEL(), (0, .05, 0), parent=e); obj(box(w, .06, h, .02), mat("#04091c", .10, coat=1, emit="#0a1c5c", ek=.5), (0, -.02, 0), parent=e)
    for z in (-1, 1): obj(box(w - .2, .03, .10, .01), glow(c, 5), (0, -.06, z * (h / 2 - .16)), parent=e)
    for s, size, up, col, k in lines: text(s, size, .01, glow(col, k), (0, -.08, up), (math.pi / 2, 0, 0), e)
    if legs: [rod((at[0] + s * w * .36 * math.cos(yaw), at[1] + s * w * .36 * math.sin(yaw), 0), (at[0] + s * w * .36 * math.cos(yaw), at[1] + s * w * .36 * math.sin(yaw), at[2] - h / 2), .28, STEEL()) for s in (-1, 1)]
def sparks(c, n=160, spread=(2.5, 2.5, 4), seed=3, cols=(GOLD, "#ffffff", CYAN), size=.03, k=9):
    r = np.random.default_rng(seed)
    for i in range(n): p = np.array(c) + r.normal(size=3) * np.array(spread) * .5; o = obj(box(1, .28, .05, 0), glow(cols[r.integers(len(cols))], k), tuple(p), tuple(r.uniform(0, 6.28, 3)), float(size * r.uniform(.6, 1.6))); o.visible_shadow = False
def at_joint(f, j): C.view_layer.update(); return f.g2.matrix_world @ V(tuple(map(float, f.J[j])))
def hand(f, s): a, b = at_joint(f, "el" + s), at_joint(f, "wr" + s); return b + (b - a).normalized() * .10
def dust(at, n=70, seed=1, c="#e2b878", s=.03, spread=.5, up=.5):
    r = np.random.default_rng(seed); m = mat(c, .9)
    for i in range(n): obj(blob(1, 1, 8, 5), m, (at[0] + r.normal(0, spread), at[1] + r.normal(0, spread), at[2] + abs(r.normal(0, up))), s=float(s * r.uniform(.3, 1.2)))

def apron(x, y, r, words=None, wat=(0, -6), size=2.0):
    """A blue floor with its painted rings, seams and name."""
    obj(cyl(r, .02, .002, 140), mat("#0f46b4", .50, bump=.2, bs=90, var=.28, vs=.6, spec=.4), (x, y, .0)); w = mat("#e9f1ff", .5, emit="#ffffff", ek=.08); lt = mat("#2a68e0", .55, spec=.35)
    for q, t in ((r - .25, .07), (r - .55, .03)): obj(torus(q, t, 140, 6), w, (x, y, .018), s=(1, 1, .15))
    for a in range(0, 180, 30): obj(box(2 * r - 1.1, .018, .006, 0), mat("#0a3388", .6), (x, y, .021), (0, 0, math.radians(a + 8)))
    if words: text(words, size, .001, lt, (x + wat[0], y + wat[1], .024))
