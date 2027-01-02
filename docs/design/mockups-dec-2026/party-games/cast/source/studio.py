"""The studio pictures. python studio.py lineup|shapes|close-<who>|poses-<who>|wear|same|one-<who>[-pose] ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from looks import *
HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE); WHO = ["captain", "spark", "ohm", "flux", "ember", "static", "coil"]
FN = float(os.environ.get("FINE", "2" if DRAFT else ".9"))
def room(w=9, key=900, look=(0, 0, 1), k=1.0, wall="#7d87a3"):
    """The seamless painted studio of the last round: a soft key, a cool fill and two rims, so black armour cuts clear."""
    world([(-1, "#232838"), (.2, "#4a5268"), (1, "#a3acc4")], k=.75); m = mat(wall, .62, coat=.10); s = w / 9
    obj(grid(4, 40, lambda u, v: ((u - .5) * 90, *((-14 + v * 19, 0) if v < .5 else (5 + 5 * math.sin((v - .5) * math.pi), 5 * (1 - math.cos((v - .5) * math.pi))))) ), m); obj(box(90, .2, 40, 0), m, (0, 10, 24.8))
    light("AREA", (-4.5 * s, -7, 6.5), look, key * s * k, "#fff0df", 3); light("AREA", (6 * s, -5, 2.5), look, 300 * s * k, "#bcd2ff", 4); light("AREA", (-5 * s, 3.6, 4.5), look, 900 * s * k, "#cfe0ff", 2.2); light("AREA", (5 * s, 3.6, 4.5), look, 1050 * s * k, "#ffe3c4", 2.2); light("AREA", (0, -9, .6), look, 160 * s * k, "#dfe8ff", 6)
def put(L): HE.warm([(a["who"], a["pose"], FN) for a in L]); reset(); return [person(fine=FN, **a) for a in L]
P = lambda who, x, pose="stand", yaw=0, y=0, z=0, **k: dict(who=who, at=(x, y, z), pose=pose, yaw=yaw, **k)
OWN = dict(teal=dict(c="#00BF9F", c2="#F4F7FF", frame="diamond"), blue=dict(c="#0087C7", c2="#FF7A2E", frame="silver"), cream=dict(c="#F7DFB7", c2="#C4308F", frame="plain"), red=dict(c="#ED3920", c2="#FFE9DC", frame="bronze"), pink=dict(c="#E700E7", c2="#F6F6FA", frame="neon-circuit"), sun=dict(c="#DFD855", c2="#2F7A46", frame="obsidian"))
def hat(F, what, c, c2, fr):
    """A hat sits on a band round the crown, so one hat fits every helmet."""
    J = F.J; r, z, x, t = dict(captain=(.150, .100, -.010, -7), ember=(.140, .098, -.012, -7), spark=(.142, .092, -.016, -9), ohm=(.168, .118, -.02, -4), flux=(.128, .110, -.014, -5), static=(.146, .098, -.016, -6), coil=(.166, .112, -.03, -9))[F.who]
    R = J["hedR"] @ rot(0, t, 0) if "hedR" in J else J["Rh"] @ rot(0, t, 0); at = J["hed"] + J["Rh"] @ A(x, 0, z); ad = lambda me, m, p=(0, 0, 0), s=1, Q=None: F.add(me, m, R if Q is None else R @ Q, at + R @ A(*p), s); fl = mat(c2, .8, sheen=.6, bump=.4, bs=120); fc = mat(c, .8, sheen=.6, bump=.4, bs=120)
    HATS[what](ad, r, fl, fc, c, c2, fr)
def _topper(ad, r, fl, fc, c, c2, fr): ad(lathe([(0, .0), (r * 1.50, -.004), (r * 1.57, .006), (r * 1.50, .014), (r * 1.02, .012), (r * .98, .06), (r * 1.0, .17), (r * 1.10, .215), (r * 1.06, .225), (0, .222)], 64), fl); ad(lathe([(r * 1.005, .014), (r * 1.03, .016), (r * 1.02, .058), (r * .99, .060)], 64), framemat(fr)); ad(box(.012, .048, .042, .006), mat(c, .25, coat=.8), (r * 1.03, 0, .037))
def _cap(ad, r, fl, fc, c, c2, fr):
    ad(lathe([(r * 1.04 * math.cos(a), .012 + r * .80 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], 64), fc); ad(lathe([(r * 1.05, -.014), (r * 1.06, .010), (r * 1.03, .016)], 64), fl); ad(blob(), fl, (0, 0, .012 + r * .81), .012); [ad(tube([(r * 1.045 * math.cos(a) * math.cos(b), r * 1.045 * math.sin(a) * math.cos(b), .012 + r * .805 * math.sin(b)) for b in np.linspace(.05, 1.5, 8)], .0028, 6, 2), fl) for a in np.linspace(0, tau, 7)[:-1]]
    pk = lambda o: grid(24, 8, lambda u, v: ((r * .92 + v * .105 * math.sqrt(max(0, 1 - (2 * u - 1) ** 4))) * math.cos((u - .5) * 1.9) * (1 + v * .10), (r * .98 + v * .04) * math.sin((u - .5) * 1.9), .008 - .030 * ((2 * u - 1) ** 2) * (.4 + v) + o)); ad(pk(.006), fl); ad(pk(0), fl)
def _beanie(ad, r, fl, fc, c, c2, fr): k, q = mat(c2, .9, sheen=.7, bump=1, bs=50), mat(c, .9, sheen=.7, bump=1, bs=50); ad(lathe([(r * 1.04 * math.cos(a), .02 + r * .92 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 14)], 64), k); ad(lathe([(r * 1.03 + .012 * math.cos(a), .014 + .030 * math.sin(a)) for a in np.linspace(0, tau, 17)], 64), q); [ad(tube([(r * 1.055 * math.cos(a) * math.cos(b), r * 1.055 * math.sin(a) * math.cos(b), .02 + r * .93 * math.sin(b)) for b in np.linspace(.1, 1.45, 8)], .006, 6, 2), k) for a in np.linspace(0, tau, 19)[:-1]]; ad(blob(), q, (0, 0, .04 + r * .98), .048)
HATS = dict(topper=_topper, cap=_cap, beanie=_beanie)
def trail(F, c, c2, l=1.7):
    """Ribbons of light off the shoulders, hands and heels, with sparks."""
    J = F.J; r = np.random.default_rng(5)
    for i, (p, col, w) in enumerate([(J["shL"], c, .055), (J["shR"], c, .055), (J["anL"], c2, .045), (J["anR"], c2, .045), (J["pel"], c, .070), (J["wrR"], c2, .035), (J["hed"], c2, .040)]):
        F.add(tube([(p[0] - .08 - t * l, p[1] + .10 * math.sin(t * 5 + i), p[2] + .10 * math.sin(t * 6 + i * 1.7) * t) for t in np.linspace(0, 1, 9)], list(np.linspace(w, .003, 9)), 10, 6), ghost(mix(col, "#ffffff", .10), 2.2, .7))
    for i in range(46): F.add(blob(u=8, v=6), glow([c, c2, "#ffffff"][i % 3], 5), None, A(-.5 - r.random() * l, r.normal(0, .28), .25 + r.random() * 1.5), .010 + .020 * r.random())
def ring_(F, o): obj(torus(.60, .036, 80, 10), mat(o["c"], .3, coat=.6, emit=o["c"], ek=1.3), (0, 0, .02), s=(1.05, 1.05, .5), parent=F.g); obj(torus(.665, .020, 80, 8), framemat(o["frame"]), (0, 0, .018), s=(1.05, 1.05, .6), parent=F.g)
def go(what):
    a = what.replace("--", "-~").split("-"); a = [q.replace("~", "-") for q in a]
    if a[0] == "one": put([P(a[1], 0, a[2] if len(a) > 2 else "stand", float(a[3]) if len(a) > 3 else -.45)]); room(6, 800); camera((.1, -9, 1.2), (0, 0, 1.02), 15.5, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "head": f = put([P(a[1], 0, "stand", float(a[2]) if len(a) > 2 else -.45)])[0]; room(6, 800, (0, 0, 1.7)); C.view_layer.update(); h = f.g2.matrix_world @ V(tuple(f.J["hed"])); camera((h.x + .1, -9, h.z + .1), (h.x, h.y, h.z - .06), 5.6, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "poses":  # run, hit, fall, win, in one picture
        w = a[1]; put([P(w, -3.05, "run", .95), P(w, -.95, "hit", -.40, 0, .05), P(w, 1.0, "fly", -.75, 0, .35), P(w, 3.05, "win", -.1, 0, .10 if w in ("captain", "spark") else 0)]); room(12, 950); camera((0, -15, 2.0), (0, 0, 1.22), 32, 1920, 720); bk.render(f"studio/poses-{w}", 28)
    if a[0] in ("lineup", "shapes"):
        X = [("static", -4.55, -.30, .2), ("spark", -3.05, .10, 0), ("ohm", -1.55, .30, .7), ("captain", 0, .10, -.35), ("flux", 1.45, -.10, .5), ("ember", 2.95, .05, 0), ("coil", 4.40, -.55, -.1)]
        if a[0] == "lineup": put([P(w, x, "stand", y, d) for w, x, y, d in X]); room(14, 1100); camera((0, -17, 1.75), (0, 0, 1.20), 34.5, 2400, 860); bk.render("studio/lineup", 28)
        else: HE.warm([(w, "stand", FN) for w, *_ in X]); reset(); k = mat("#05060a", 1, spec=0); [person(w, (x, 0, 0), y, "stand", fine=FN, over=k) for w, x, y, d in X]; obj(box(90, .1, 60, 0), glow("#aab6d8", 1), (0, 6, 0)); camera((0, -17, 1.17), (0, 0, 1.20), 34.5, 2400, 700); bk.render("studio/shapes", 16)
    if a[0] == "close": f = put([P(a[1], 0, "stand", dict(captain=-.42, spark=-.62, ohm=.40, flux=.42, ember=-.42, static=.02, coil=-.38)[a[1]])])[0]; room(6, 760, (0, 0, 1.6)); C.view_layer.update(); h = f.g2.matrix_world @ V(tuple(f.J["hed"])); w, d = dict(ohm=(9.6, .47), flux=(8.6, .38), static=(8.2, .40), spark=(7.8, .40), ember=(7.8, .40), coil=(8.2, .42)).get(a[1], (7.8, .42)); b = f.g2.matrix_world @ V(tuple(f.J["chs"])); x = (h.x + b.x) / 2; camera((x + .1, -9, h.z - .1), (x, 0, h.z - d), w, 1000, 1200); bk.render(f"studio/{what}", 36, bounces=8)
    if a[0] == "wear":  # as sold, then four owners' versions: colours, frame, hat, trail
        L = [P("ember", -4.45, "stand", -.15), P("ember", -2.65, "stand", -.15, own=OWN["blue"]), P("static", -.80, "stand", .15, own=OWN["sun"]), P("captain", 1.0, "stand", -.2, own=OWN["red"]), P("spark", 4.0, "run", .95, own=OWN["pink"])]
        F = put(L); [ring_(f, q["own"]) for f, q in zip(F, L) if q.get("own")]; hat(F[1], "cap", "#0087C7", "#FF7A2E", "silver"); hat(F[3], "topper", "#ED3920", "#7c1510", "bronze"); hat(F[4], "beanie", "#E700E7", "#F6F6FA", "neon-circuit"); trail(F[4], "#E700E7", "#39F3FF", 1.45); room(13, 1000); camera((0, -15, 2.0), (0, 0, 1.16), 37.5, 1920, 720); bk.render("studio/wear", 28)
    if a[0] == "same":  # one character, four owners
        L = [P("captain", x, "stand", y, own=OWN[o]) for x, y, o in ((-2.7, .45, "teal"), (-.9, .45, "blue"), (.9, 3.5, "cream"), (2.7, .45, "red"))]; F = put(L); [ring_(f, q["own"]) for f, q in zip(F, L)]; room(11, 950); camera((0, -15, 2.6), (0, 0, 1.05), 27, 1920, 860); bk.render("studio/same", 28)
if __name__ == "__main__":
    for w in sys.argv[1:]: go(w)
