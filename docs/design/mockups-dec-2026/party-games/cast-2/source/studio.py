"""The studio pictures. python studio.py one-<design>[-pose[-yaw]] head-<design> ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from figure import *
import figure; HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE); FN = float(os.environ.get("FINE", "2" if DRAFT else ".9"))
def room(w=9, key=900, look=(0, 0, 1), k=1.0, wall="#59637f"):
    """Round one's painted studio, with two long strip lights added, so lacquer and chrome have something to shine back."""
    world([(-1, "#10131d"), (.0, "#2c3347"), (.35, "#6d7896"), (1, "#b9c4dc")], k=.55); m = mat(wall, .62, coat=.10); s = w / 9
    obj(grid(4, 40, lambda u, v: ((u - .5) * 90, *((-14 + v * 19, 0) if v < .5 else (5 + 5 * math.sin((v - .5) * math.pi), 5 * (1 - math.cos((v - .5) * math.pi))))) ), m); obj(box(90, .2, 40, 0), m, (0, 10, 24.8))
    light("AREA", (-4.5 * s, -7, 6.5), look, key * .86 * s * k, "#fff0df", 3); light("AREA", (6 * s, -5, 2.5), look, 300 * s * k, "#bcd2ff", 4); light("AREA", (-5 * s, 3.6, 4.5), look, 900 * s * k, "#cfe0ff", 2.2); light("AREA", (5 * s, 3.6, 4.5), look, 1050 * s * k, "#ffe3c4", 2.2); light("AREA", (0, -9, .6), look, 160 * s * k, "#dfe8ff", 6)
    for x in (-3.4, 3.8): light("AREA", (x * s, -6.5, 1.6), look, 120 * s * k, "#ffffff", .5)
def put(L): PO.warm([(a["d"], a["pose"], FN) for a in L]); reset(); return [person(fine=FN, **a) for a in L]
P = lambda d, x, pose="stand", yaw=0, y=0, z=0, **k: dict(d=d, at=(x, y, z), pose=pose, yaw=yaw, **k)
def go(what):
    a = what.split("-"); 
    if a[0] == "one": put([P(a[1], 0, a[2] if len(a) > 2 else "stand", float(a[3].replace("m", "-")) if len(a) > 3 else -.45)]); room(6, 800); camera((.1, -9, 1.2), (0, 0, 1.06), 17.5, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "head": f = put([P(a[1], 0, "stand", float(a[2].replace("m", "-")) if len(a) > 2 else -.45)])[0]; room(6, 800, (0, 0, 1.7)); C.view_layer.update(); h = f.g2.matrix_world @ V(tuple(f.J["hed"])); camera((h.x + .1, -9, h.z + .1), (h.x, h.y, h.z - .06), 5.6, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "bust": f = put([P(a[1], 0, "stand", float(a[2].replace("m", "-")) if len(a) > 2 else -.45)])[0]; room(6, 760, (0, 0, 1.6)); C.view_layer.update(); h = f.g2.matrix_world @ V(tuple(f.J["hed"])); camera((h.x + .1, -9, h.z - .1), (h.x, 0, h.z - .40), 9, 900, 1000); bk.render(f"studio/{what}", 28)
    if a[0] == "options":  # one character's designs, side by side
        L = [k for k in ALL if DES[k]["who"] == a[1]]; gap = 2.0 if len(L) == 3 else 2.5; put([P(k, (i - (len(L) - 1) / 2) * gap, "stand", TURN[k]) for i, k in enumerate(L)]); room(10, 950, k=.92); camera((0, -15, 1.7), (0, 0, 1.27), 21.6, 1920, 1000); bk.render(f"studio/{what}", 28)
    if a[0] == "poses":  # run, hit, fall, win
        w = a[1]; k = DES[w]["who"] if w in DES else w; put([P(w, -3.25, "run", .95), P(w, -1.05, "hit", -.62, 0, .05), P(w, 1.05, "fly", -.75, 0, .35), P(w, 3.25, "win", -.1, 0, .10 if k in ("captain", "spark") else 0)]); room(12, 900, k=.85); camera((0, -15, 2.0), (0, 0, 1.24), 32.5, 1920, 700); bk.render(f"studio/{what}", 26)
    if a[0] == "lineup": put([P(w, x, "stand", y, d) for w, x, y, d in LINE]); room(15, 1100, k=.82); camera((0, -17, 1.75), (0, 0, 1.26), 37, 2400, 760); bk.render("studio/lineup", 28)
    if a[0] in ("shapes", "shapesall"):
        X = [(w, x * 1.0, y) for w, x, y, _ in LINE] if a[0] == "shapes" else [(k, (i - 5.5) * 1.95, TURN[k]) for i, k in enumerate(ALL)]; PO.warm([(w, "stand", FN) for w, *_ in X]); reset(); k = mat("#05060a", 1, spec=0); [person(w, (x, 0, 0), y, "stand", fine=FN, over=k) for w, x, y in X]; obj(box(120, .1, 60, 0), glow("#aab6d8", 1), (0, 6, 0)); camera((0, -30, 1.3), (0, 0, 1.3), 21.4 if a[0] == "shapes" else 42.5, 2400, 640 if a[0] == "shapes" else 340); bk.render(f"studio/{what}", 16)
    if a[0] == "close": w_, d_, lift = dict(static_crown=(9.4, .34, .06), flux_halo=(9.8, .34, .06), flux_orbit=(9.6, .40, .0), ember_furnace=(9.6, .36, .05), ember_rod=(8.8, .40, 0), coil_tower=(9.8, .28, .10), ohm=(9.6, .47, 0), spark_blades=(8.6, .34, .04)).get(a[1], (8.6, .42, 0)); f = put([P(a[1], 0, "stand", TURN.get(a[1], -.42))])[0]; room(6, 760, (0, 0, 1.6)); C.view_layer.update(); h = f.g2.matrix_world @ V(tuple(f.J["hed"])); b = f.g2.matrix_world @ V(tuple(f.J["chs"])); x = (h.x + b.x) / 2; camera((x + .1, -9, h.z - .1), (x, 0, h.z - d_ + lift), w_, 1000, 1200); bk.render(f"studio/{what}", 32, bounces=8)
    if a[0] == "back": put([P(k, (i - 2) * 2.35, "stand", math.pi + .5) for i, k in enumerate(PICKS)]); room(12, 950); camera((0, -15, 2.0), (0, 0, 1.30), 41, 1920, 720); bk.render("studio/back", 26)
    if a[0] == "wear":  # the picks, each in some player's colours and frame
        L = [P(k, x, "stand", TURN[k], own=OWN[o]) for k, x, o in zip(PICKS, (-4.1, -2.1, -.1, 2.0, 4.0), ("teal", "pink", "sun", "blue", "red"))]; F = put(L); [ring_(f, q["own"]) for f, q in zip(F, L)]; room(13, 950, k=.85); camera((0, -15, 2.0), (0, 0, 1.24), 36.5, 1920, 700); bk.render("studio/wear", 28)
ALL = [k for w in ("static", "spark", "flux", "ember", "coil") for k in sorted((q for q in DES if DES[q]["who"] == w), key=lambda q: DES[q]["n"])]
PICKS = ["static_crown", "spark_blades", "flux_halo", "ember_furnace", "coil_tower"]
TURN = dict(static_split=-.35, static_crown=-.30, static_coat=-.40, spark_aero=-1.0, spark_blades=-.95, flux_halo=.25, flux_orbit=-.15, ember_rod=-.40, ember_furnace=-.35, ember_walker=-.30, coil_tower=-.55, coil_shade=-.40, captain=-.42, ohm=.40)
LINE = [("static_crown", -4.85, -.30, .2), ("spark_blades", -3.20, -.62, -.1), ("ohm", -1.62, .30, .5), ("captain", 0, .10, -.35), ("flux_halo", 1.62, -.05, .5), ("ember_furnace", 3.28, -.10, 0), ("coil_tower", 4.85, -.50, -.1)]
OWN = dict(teal=dict(c="#00BF9F", c2="#F4F7FF", frame="diamond"), blue=dict(c="#0087C7", c2="#FF7A2E", frame="silver"), cream=dict(c="#F7DFB7", c2="#C4308F", frame="plain"), red=dict(c="#ED3920", c2="#FFE9DC", frame="bronze"), pink=dict(c="#E700E7", c2="#F6F6FA", frame="neon-circuit"), sun=dict(c="#DFD855", c2="#2F7A46", frame="obsidian"))
def ring_(F, o): obj(torus(.60, .036, 80, 10), mat(o["c"], .3, coat=.6, emit=o["c"], ek=1.3), (0, 0, .02), s=(1.05, 1.05, .5), parent=F.g); obj(torus(.665, .020, 80, 8), framemat(o["frame"]), (0, 0, .018), s=(1.05, 1.05, .6), parent=F.g)
if __name__ == "__main__":
    for w in sys.argv[1:]: go(w)
