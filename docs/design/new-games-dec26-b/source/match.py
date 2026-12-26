"""One Match: iron bombs with brass nozzles on a steel floor, and the one match you get. Seen from above and a little in front. One square is a metre."""
from base import *
DX, DY = [0, 1, 0, -1], [1, 0, -1, 0]  # north is away from us
def pos(bd, i): return ((i % bd["w"]) - (bd["w"] - 1) / 2, (bd["h"] - 1) / 2 - i // bd["w"])
def nozzle(g, k, hot=False, c="#ff9a3d"):
    """A brass throat on the side the blast comes out of, with a lit rim."""
    a = [math.pi / 2, 0, -math.pi / 2, math.pi][k]; q = empty((0, 0, .27), (0, 0, a), parent=g); m = BRASS()
    obj(lathe([(.17, .22), (.115, .29), (.11, .32), (.205, .47), (.180, .47), (.09, .32), (.0, .31)], 28), m, rot=(0, math.pi / 2, 0), parent=q); obj(torus(.192, .022, 32, 8), glow(c, 9 if hot else 5), (.472, 0, 0), (0, math.pi / 2, 0), parent=q); obj(cyl(.085, .01, 0, 20), glow(c, 6 if hot else 2.6), (.33, 0, 0), (0, math.pi / 2, 0), parent=q)
    o = obj(bk.plate([(.36, .13), (.47, 0), (.36, -.13), (.27, -.13), (.38, 0), (.27, .13)], .0, .012, 0), glow(c, 6), (0, 0, .215), parent=q)  # an arrow over the throat, for reading from above
def bomb(x, y, q, arms, seed=1, aim=False):
    g = empty((x, y, 0)); iron = mat("#3a4568", .28, .82, coat=.6, bump=.25, bs=60, rv=.12, vs=5)
    obj(cyl(.36, .06, .02, 48), GUN(), parent=g); obj(blob(1, 1, 48, 30), iron, (0, 0, .30), s=.315, parent=g); obj(torus(.317, .022, 56, 10), STEEL(), (0, 0, .30), parent=g)
    obj(cyl(.10, .06, .015, 24), BRASS(), (0, 0, .56), parent=g); f = bk.tube([(0, 0, .60), (.02, .02, .68), (.07, .03, .73), (.12, .0, .76)], .022, 8, 6); obj(f, mat("#cbb58a", .9), parent=g); obj(blob(1, 1, 12, 8), glow(GOLD, 9), (.125, 0, .765), s=.026, parent=g)
    for k in range(4):
        if arms & (1 << k): nozzle(g, k, aim)
    if q.get("loose"):  # the one you may turn: a gold turntable with grips
        obj(torus(.44, .026, 56, 10), glow(GOLD, 5), (0, 0, .05), parent=g); [obj(box(.09, .035, .06, .01), BRASS(), (math.cos(a) * .44, math.sin(a) * .44, .07), (0, 0, a), parent=g) for a in np.linspace(0, tau, 12, endpoint=False)]
    if q.get("slow"):  # a long coiled fuse: two beats late
        P = [(math.cos(t) * (.31 + .004 * t), math.sin(t) * (.31 + .004 * t), .34 + .017 * t) for t in np.linspace(0, tau * 2.3, 60)]; obj(bk.tube(P, .022, 8, 1), glow(VIOLET, 4.5), parent=g)
    if aim: obj(torus(.47, .03, 56, 10), glow(ORANGE, 10), (0, 0, .04), parent=g); disc((x, y, .9), .75, ORANGE, 1.6, .55)
def scorch(x, y, seed, ember=True):
    r = np.random.default_rng(seed); obj(cyl(.36, .03, .02, 40), GUN(), (x, y, 0)); n = 40; V_ = [(x, y, .036)] + [(x + math.cos(tau * i / n) * (.36 + r.uniform(-.06, .10)), y + math.sin(tau * i / n) * (.36 + r.uniform(-.06, .10)), .036) for i in range(n)]; obj(make(None, V_, [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)], False), mat("#050406", .95, bump=1, bs=20))
    if ember:
        for i in range(7): a, d = r.uniform(0, tau), r.uniform(.04, .32); obj(blob(1, 1, 8, 6), glow(ORANGE, 7), (x + math.cos(a) * d, y + math.sin(a) * d, .045), s=r.uniform(.008, .020))
        for i in range(4): a = r.uniform(0, tau); P = [(x + math.cos(a) * d + r.normal(0, .02), y + math.sin(a) * d + r.normal(0, .02), .045) for d in np.linspace(.03, .33, 6)]; obj(bk.tube(P, .006, 6, 1), glow("#ff5a14", 5))
def boom(x, y, seed=1, k=1.0):
    disc((x, y, .8), 1.05 * k, ORANGE, 2.2, .75); disc((x, y, .85), .62 * k, "#ffd27a", 5, .9); disc((x, y, .9), .32 * k, "#ffffff", 14, 1); r = np.random.default_rng(seed)
    for i in range(12): a = tau * i / 12 + r.uniform(-.2, .2); flame((x + math.cos(a) * .10, y + math.sin(a) * .10, .35), (math.cos(a), math.sin(a), r.uniform(.2, .9)), r.uniform(.35, .75) * k, r.uniform(.08, .15), seed=i + seed, k=.6)
    sparks((x, y, .5), 60, ORANGE, 12, .2, 1.1 * k, seed=seed, size=.013, spread=(1, 1, .8), stretch=4); light("POINT", (x, y, 1.1), (0, 0, 0), 60 * k, "#ffa04a", .2)
def jet(a, b, u=1.0, live=True, seed=1):
    """The blast crossing the floor from one bomb to the next."""
    a, b = np.array([*a, .42]), np.array([*b, .42]); d = b - a; L = np.linalg.norm(d); d /= L; l = max(.35, L * u); c = 1 if live else .55
    flame(a + d * .30, d, max(.25, l - .12), .27, "#fff2cf", ORANGE, .75 * c, seed=seed); flame(a + d * .30, d, max(.2, (l - .2) * .94), .15, "#ffffff", "#ffd27a", .9 * c, seed=seed + 3); sparks(a + d * l * .6, 26, "#ffd27a", 10, .05, .5, seed=seed, size=.010, spread=(1, 1, .6), dirn=tuple(d), cone=.8, stretch=4)
    light("POINT", a + d * l * .55 + (0, 0, .5), (0, 0, 0), 26 * c, "#ff9a3d", .15)
def burnt_path(a, b):
    a, b = np.array([*a, .06]), np.array([*b, .06]); d = (b - a) / np.linalg.norm(b - a); r = np.random.default_rng(int(abs(a[0] * 7 + b[1] * 13)) + 1); n = 14; P = [a + d * .30 + (b - a - d * .6) * i / n + np.array([r.normal(0, .016), r.normal(0, .016), 0]) for i in range(n + 1)]; ribbon(P, .13, .13, .5, .5, "#ff5a14", .8, (0, 0, 1)); obj(bk.tube([tuple(p) for p in P], .014, 6, 1), glow("#ff7a24", 6))
def floor(bd):
    w, h = bd["w"], bd["h"]; tile, line = mat("#1d2742", .34, .8, coat=.3, bump=.12, bs=70, rv=.10, vs=2), glow("#2c55c8", 1.5)
    deck = mat("#1c2030", .40, .85, bump=.15, bs=40, rv=.14, vs=1.2)
    for i in range(-4, 5):
        for j in range(-5, 6): obj(box(2.34, 2.34, .16, .05), deck, (i * 2.4, j * 2.4 + 1.2, -.44)); [obj(cyl(.045, .04, .01, 6), STEEL(), (i * 2.4 + a * 1.02, j * 2.4 + 1.2 + b * 1.02, -.37)) for a in (-1, 1) for b in (-1, 1)]
    obj(box(60, 60, .1, 0), glow("#0c2f8a", .5), (0, 0, -.58)); obj(box(w + .34, h + .34, .22, .06), GUN(), (0, 0, -.16)); obj(torus(1, .001, 8, 4), line, (0, 0, -9))
    for i in range(w * h): x, y = pos(bd, i); obj(box(.95, .95, .10, .03), tile, (x, y, -.055)); 
    for x in range(w + 1): obj(box(.018, h, .02, 0), line, (x - w / 2, 0, -.045))
    for y in range(h + 1): obj(box(w, .018, .02, 0), line, (0, y - h / 2, -.045))
    for s in (-1, 1):
        obj(box(.05, h + .30, .06, .01), glow(CYAN, 3), (s * (w / 2 + .13), 0, -.02)); obj(box(w + .30, .05, .06, .01), glow(CYAN, 3), (0, s * (h / 2 + .13), -.02))
        for t in (-1, 1): obj(cyl(.07, .08, .02, 6), BRASS(), (s * (w / 2 + .13), t * (h / 2 + .13), -.04))
def matchstick(p, d, left=1.0, r=.085, L_=3.3, lit=True):
    """Wood, char and flame. It burns down towards your fingers: what is left of it is the clock."""
    p, d = np.array(p, float), np.array(d, float); d /= np.linalg.norm(d); l = L_ * (.18 + .82 * left); up = V(d).to_track_quat("Z", "Y").to_euler(); wood = mat("#e0b87a", .75, bump=.5, bs=30, var=.4, vs=6, var2="#b98647", stretch=(8, 8, .7)); q = empty(p, up); ch = min(l * .5, .42)
    obj(box(r * 2, r * 2, l - ch, .015), wood, (0, 0, -(l + ch) / 2), parent=q); obj(box(r * 1.8, r * 1.8, ch, .02), mat("#0b0808", .95, bump=1.5, bs=24), (0, 0, -ch / 2), (0, 0, .06), parent=q); obj(torus(r * 1.02, .02, 20, 6), glow("#ff5a14", 6), (0, 0, -ch), parent=q)
    obj(blob(1, 1, 24, 16), mat("#1a0a08", .9, bump=2, bs=20, emit="#ff4a10", ek=1.2 if lit else 0), (0, 0, .02), s=(r * 1.5, r * 1.5, r * 2.0), parent=q)
    if lit: up_ = np.array([0, .75, 1.0]); flame(p + (0, 0, .02), up_, 1.05, .23, "#fff4d0", ORANGE, .9, seed=4); disc(tuple(p + (0, .2, .55)), 1.5, ORANGE, 1.3, .55); light("POINT", tuple(p + (0, .15, .9)), (0, 0, 0), 150, "#ffa850", .15)
def scene(fr, name, small=False, after=None, spp=56, aim=None, hold=None, burnt=None, empty_=False, left=None):
    """aim: the bomb the match is held over. burnt: show the match gone out."""
    reset(); s, bd = fr["s"], fr["x"]["bd"]; mask = fr["x"]["mask"] or {}; w, h = bd["w"], bd["h"]; b = s["burn"]; world([(-1, "#04060f"), (0, "#0a1230"), (1, "#101a3c")], .5)
    Wm = max(w + .62, (h + .5) * .78); Hm = Wm * H2 / W2; D_ = 16; el = math.radians(77); cy = -.42 * (Hm / 11); camera((0, cy - D_ * math.cos(el), D_ * math.sin(el)), (0, cy, 0), 2 * math.degrees(math.atan(Wm / 2 / D_)), W2, H2); floor(bd); when = {}; now = -1
    if b:
        now = b["t"] / 15
        for t, q in enumerate(b["run"]["beats"]):
            for i in q.get("now", []) if isinstance(q, dict) else []: when[i] = t
        for t, q in enumerate(b["run"]["beats"]):
            if not isinstance(q, dict): continue
            if t < now - .9:
                for i, k, j, _ in q["shots"]:
                    if j >= 0: burnt_path(pos(bd, i), pos(bd, j))
            if not (t <= now < t + 1.25): continue
            for i, k, j, _ in q["shots"]:
                a = pos(bd, i); e = pos(bd, j) if j >= 0 else (a[0] + DX[k] * 1.15, a[1] + DY[k] * 1.15)
                jet(a, e, min(1, .45 + (now - t)), True, i + k)
    for i, q in enumerate(bd["cells"]):
        if not q: continue
        x, y = pos(bd, i); arms = mask.get(str(i), q["arms"])
        if (i in when and now >= when[i]) or empty_: scorch(x, y, i); 
        else: bomb(x, y, q, arms, i, aim == i)
        if i in when and 0 <= now - when[i] < 1.0 and not empty_: boom(x, y, i, 1.0 - .35 * (now - when[i]))
    l = (s["left"] if not b else b["left"]) / (17 * 60) if left is None else left
    if not b or hold:
        if aim is not None: x, y = pos(bd, aim); matchstick((x + .12, y - .42, 1.05), (-.10, .82, .42), l)
        else: matchstick((0, -h / 2 - .95, .6), (.0, .96, .20), l, lit=not burnt)
    light("AREA", (-4, 3, 9), (0, 0, 0), 1100, "#dfe8ff", 4); light("AREA", (4, -6, 5), (0, -1, 0), 420, "#ffcf9a", 3); light("AREA", (0, 8, 5), (0, 0, 0), 560, "#8fb8ff", 3)
    if after: after(bd, w, h)
    return go(name, spp, small=small)
F_ = lambda k, a="a": ST[k]["frames"][a]
def won(bd, w, h):
    for (x, y, c, r_, sd) in ((-1.1, 1.6, GOLD, 1.7, 1), (1.2, .2, CYAN, 1.5, 2), (-.3, -1.6, GOLD, 1.5, 3)): sparks((x, y, 1.6), 150, c, 12, .2, r_, seed=sd, size=.022, spread=(1, 1, .4), stretch=4.5); disc((x, y, 1.4), r_ * 1.2, c, 1.1, .4)
    for i, q in enumerate(bd["cells"]):
        if q: x, y = pos(bd, i); obj(torus(.36, .022, 48, 8), glow(GOLD, 6), (x, y, .05))
def smoke(bd, w, h):
    r = np.random.default_rng(2)
    for i in range(14): disc((r.normal(0, .05) + .10 * math.sin(i * .7), -h / 2 - 1.05 + .26 * i, .9 + .05 * i), .16 + .035 * i, "#8a94b2", .7, .42 - .025 * i)
def noburn(k, a="a"): f = F_(k, a); return dict(f, s=dict(f["s"], burn=None))
SHOTS = {
 "easy": lambda: scene(F_("matchEasy"), "match-easy"), "expert": lambda: scene(F_("matchExpert"), "match-expert"),
 "win": lambda: scene(noburn("matchWin"), "match-win", after=won, empty_=True, left=.62, hold=True), "loss": lambda: scene(F_("matchLoss"), "match-loss", after=smoke, hold=True, burnt=True, left=.05),
 "s1": lambda: scene(F_("matchStory", "1"), "match-s1", small=True), "s2": lambda: scene(F_("matchStory", "2"), "match-s2", small=True, aim=F_("matchStory", "2")["x"]["bd"]["win"]["i"]),
 **{"s" + a: (lambda a=a: scene(F_("matchStory", a), "match-s" + a, small=True)) for a in "3456"},
}
if __name__ == "__main__":
    for w in sys.argv[1:] or SHOTS: SHOTS[w]()
