"""The studio pictures of each direction. python studio.py people|beasts|machines hero|faces|lineup|poses|wear ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fig import *
import importlib, sculpt
from sculpt import A, rot, curve
sculpt.CACHE = os.environ.get("SCULPT_CACHE", sculpt.CACHE)
KIND = {"people": ("person", "CAST_A"), "beasts": ("beast", "CAST_B"), "machines": ("machine", "CAST_C")}
def room(w=9, key=900, look=(0, 0, 1), k=1.0):
    """A seamless painted wall and floor, a soft key, a cool fill and two rims so the outline cuts clear."""
    world([(-1, "#1a2140"), (.2, "#33406e"), (1, "#8391c4")], k=.7); m = mat("#5468b4", .62, coat=.10)
    obj(grid(4, 40, lambda u, v: ((u - .5) * 90, *( (-14 + v * 2 * 9.5, 0) if v < .5 else (5 + 5 * math.sin((v - .5) * math.pi), 0 + 5 * (1 - math.cos((v - .5) * math.pi))) ))), m); obj(box(90, .2, 40, 0), m, (0, 10, 24.8)); s = w / 9
    light("AREA", (-4.5 * s, -7, 6.5), look, key * s * k, "#fff0df", 3); light("AREA", (6 * s, -5, 2.5), look, 260 * s * k, "#bcd2ff", 4); light("AREA", (-5 * s, 3.6, 4.5), look, 620 * s * k, "#cfe0ff", 2.2); light("AREA", (5 * s, 3.6, 4.5), look, 760 * s * k, "#ffe3c4", 2.2)
def hat(kind, F, J, what, c, c2, fr):
    """Hats sit on a band round the brow, so one hat fits any head that has a brow."""
    r, z, x, t = {"people": (.132, .102, -.012, -7), "beasts": (.118, .150, .004, -4), "machines": (.150, .112, -.006, -3)}[kind]; k = {"people": 1.2, "beasts": 1.22, "machines": 1.16}[kind]; R = J["Rh"] @ rot(0, t, 0); at = J["hed"] + J["Rh"] @ (A(x, 0, z) * k); ad = lambda me, m, p=(0, 0, 0), s=1, Q=None: F.add(me, m, R if Q is None else R @ Q, at + R @ (A(*p) * k), (k * s) if np.isscalar(s) else tuple(k * q for q in s)); fl = mat(c2, .8, sheen=.6, bump=.4, bs=120); fc = mat(c, .8, sheen=.6, bump=.4, bs=120)
    if what == "topper": ad(lathe([(0, .0), (r * 1.55, -.004), (r * 1.62, .006), (r * 1.55, .014), (r * 1.02, .012), (r * .98, .06), (r * 1.0, .16), (r * 1.10, .205), (r * 1.06, .215), (0, .212)], 64), fl); ad(lathe([(r * 1.005, .014), (r * 1.03, .016), (r * 1.02, .055), (r * .99, .057)], 64), framemat(fr)); ad(box(.012, .045, .040, .006), mat(c, .25, coat=.8), (r * 1.03, 0, .036))
    if what == "cap":
        ad(lathe([(r * 1.04 * math.cos(a), .012 + r * .92 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], 64), fc); ad(lathe([(r * 1.05, -.012), (r * 1.06, .010), (r * 1.03, .016)], 64), fl); ad(blob(), fl, (0, 0, .012 + r * .93), .012); [ad(tube([(r * 1.045 * math.cos(a) * math.cos(b), r * 1.045 * math.sin(a) * math.cos(b), .012 + r * .925 * math.sin(b)) for b in np.linspace(.05, 1.5, 8)], .0028, 6, 2), fl) for a in np.linspace(0, tau, 7)[:-1]]
        ad(grid(24, 8, lambda u, v: ((r * .92 + v * .105 * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))) * math.cos((u - .5) * 1.9) * (1 + v * .10), (r * .98 + v * .04) * math.sin((u - .5) * 1.9), .008 - .030 * ((2 * u - 1) ** 2) * (.4 + v) + .006)), fl); ad(grid(24, 8, lambda u, v: ((r * .92 + v * .105 * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))) * math.cos((u - .5) * 1.9) * (1 + v * .10), (r * .98 + v * .04) * math.sin((u - .5) * 1.9), .008 - .030 * ((2 * u - 1) ** 2) * (.4 + v))), fl); bz = [(.06, .42), (-.24, -.05), (-.02, -.05), (-.12, -.42), (.24, .08), (.02, .08)]; ad(plate([(a * .11, b * .11) for a, b in bz], 0, .006, .001), framemat(fr), (r * .93, 0, .062), 1, np.array([[0, 0, 1], [1, 0, 0], [0, 1, 0.]]) if True else None)
    if what == "beanie": ad(lathe([(r * 1.04 * math.cos(a), .03 + r * 1.05 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], 64), mat(c2, .9, sheen=.7, bump=1, bs=50)); ad(lathe([(r * 1.03 + .012 * math.cos(a), .022 + .030 * math.sin(a)) for a in np.linspace(0, tau, 17)], 64), mat(c, .9, sheen=.7, bump=1, bs=50)); [ad(tube([(r * 1.055 * math.cos(a) * math.cos(b), r * 1.055 * math.sin(a) * math.cos(b), .03 + r * 1.06 * math.sin(b)) for b in np.linspace(.1, 1.45, 8)], .006, 6, 2), mat(c2, .9, sheen=.7, bump=1, bs=50)) for a in np.linspace(0, tau, 19)[:-1]]; ad(blob(), mat(c, .95, sheen=.8, bump=2, bs=24), (0, 0, .05 + r * 1.12), .048)
def trail(F, J, c, c2, l=1.9):
    """A trail: ribbons of light off the shoulders, hands and heels, with sparks."""
    r = np.random.default_rng(5); P = [(J["shL"], c, .055), (J["shR"], c, .055), (J["anL"], c2, .045), (J["anR"], c2, .045), (J["pel"], c, .070), (J["wrR"], c2, .035), (J["hed"], c2, .040)]
    for i, (p, col, w) in enumerate(P):
        q = [A(p[0] - .06 - t * l, p[1] + .10 * math.sin(t * 5 + i), p[2] + .10 * math.sin(t * 6 + i * 1.7) * t) for t in np.linspace(0, 1, 9)]; F.add(tube([tuple(a) for a in q], list(np.linspace(w, .003, 9)), 10, 6), ghost(mix(col, "#ffffff", .10), 2.6, .75))
    for i in range(46): F.add(blob(u=8, v=6), glow([c, c2, "#ffffff"][i % 3], 5), None, A(-.5 - r.random() * l, r.normal(0, .28), .25 + r.random() * 1.5), .010 + .020 * r.random())
def go(kind, what):
    M = importlib.import_module(kind); fn = getattr(M, KIND[kind][0]); K_ = {"people": 1.0, "beasts": 1.06, "machines": .97}[kind]
    def put(L):
        M.warm_all([(a["id"], a["pose"], a["expr"]) for a in L]); reset(); return [fn(a["id"], a["at"], a.get("yaw", 0), a["pose"], a["expr"], K_, wear=a.get("wear")) for a in L]
    P = lambda id, x, pose, expr, yaw=0, y=0, z=0, **k: dict(id=id, at=(x, y, z), pose=pose, expr=expr, yaw=yaw, **k)
    if what == "hero": put([P("sam", 0, "stand", "grin", -.42)]); room(6, 760); camera((.1, -8.6, .95), (.02, 0, {"people": 1.0, "beasts": 1.02, "machines": 1.06}[kind]), {"people": 12.6, "beasts": 13.6, "machines": 13.6}[kind], 1100, 1300); bk.render(f"{kind}/hero", 72, bounces=8)
    if what == "faces":
        T = [P("jo", -.98, "ready", "roar", .35), P("sam", 0, "ready", "happy", -.10, -.1), P("nkechi", .98, "brace" if kind == "people" else "ready", "shock", -.40)]; T[2]["pose"] = "ready"; fs = put(T); room(6, 760, (0, 0, 1.6)); h = np.mean([(f.g2.matrix_world @ V(tuple(f.J["hed"]))).z for f in fs]) if C.view_layer.update() is None else 0; camera((0, -9, h + .15), (0, 0, h - .13), 17.5, 1500, 760); bk.render(f"{kind}/faces", 64, bounces=8)
    if what == "lineup":
        ids = {"people": ["bilal", "hana", "jo", "lu", "freya", "bart"], "beasts": ["priya", "jo", "ali", "nkechi", "kit", "freya"], "machines": ["priya", "nkechi", "jo", "ali", "kit", "marcus"]}[kind]; ps = ["ready", "stand", "cheer", "ready", "stand", "win"]; es = ["fierce", "smug", "happy", "grin", "happy", "roar"]; ps[5] = "stomp"
        put([P(i, (k - 2.5) * (1.42 if kind == "people" else 1.62), ps[k], es[k], (.30, .15, 0, 0, -.15, -.30)[k], .25 * (k % 2)) for k, i in enumerate(ids)]); room(12, 900); camera((0, -15, 2.4), (0, 0, 1.13), 34 if kind == "people" else 38.5, 1920, 640 if kind == "people" else 600); bk.render(f"{kind}/lineup", 48)
    if what == "poses": put([P("sam", -2.75, "run", "fierce", .95), P("sam", -.80, "hit", "shock", -.40, 0, .05), P("sam", 1.05, "fly", "scream", -.75, 0, .35), P("sam", 2.75, "win", "happy", -.1, 0, .12)]); room(12, 900); camera((0, -15, 2.0), (0, 0, 1.27 if kind == "beasts" else 1.17), 30.5 if kind == "beasts" else 28.2, 1920, 720); bk.render(f"{kind}/poses", 48)
    if what == "wear":
        W = [dict(art=None, frame="plain", c2="#F4F7FF"), dict(art="lava" if kind != "beasts" else "static", frame="bronze", c2="#FF8A3D"), dict(art="galaxy", frame="diamond", c2="#4A3AA8"), dict(art="neon-pulse", frame="neon-circuit", c2="#FF5AA8")]; H_ = [None, "cap", "topper", "beanie"]
        L = [P("sam", -2.95, "stand", "calm", -.30, wear=W[0]), P("sam", -1.45, "ready", "grin", -.10, wear=W[1]), P("sam", .05, "stand", "smug", -.30, wear=W[2]), P("sam", 2.80, "run", "happy", .95, wear=W[3])]
        if kind == "people":
            for a, h in zip(L, H_):
                if h: a["wear"]["hair"] = "crop"
            sam = dict(M.CAST_A["sam"]); M.CAST_A["samh"] = {**sam, "hair": "crop"}; [a.update(id="samh") for a, h in zip(L, H_) if h]
        fs = put(L); room(12, 900)
        for f, w, h in zip(fs, W, H_):
            if h: hat(kind, f, f.J, h, "#00BF9F", w["c2"], w["frame"])
        trail(fs[3], fs[3].J, "#00BF9F", W[3]["c2"]); camera((0, -15, 2.0), (0, 0, 1.13), 29.0, 1920, 720); bk.render(f"{kind}/wear", 48)
if __name__ == "__main__":
    for w in sys.argv[2:]: go(sys.argv[1], w)
