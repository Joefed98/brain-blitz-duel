"""The studio pictures. python studio3.py one-<design>[-pose[-yaw]] bust-<design> close-<design> poses-<design> lineup shapes ..."""
import sys, os; HERE3 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE3)
from crew import *
FN = float(os.environ.get("FINE", "2" if DRAFT else ".9")); HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE)
def room(w=9, key=900, look=(0, 0, 1), k=1.0, wall="#59637f"):
    """Round one's painted studio, with two long strip lights so lacquer and steel have something to shine back."""
    world([(-1, "#10131d"), (.0, "#2c3347"), (.35, "#6d7896"), (1, "#b9c4dc")], k=.55); m = mat(wall, .62, coat=.10); s = w / 9
    obj(grid(4, 40, lambda u, v: ((u - .5) * 90, *((-14 + v * 19, 0) if v < .5 else (5 + 5 * math.sin((v - .5) * math.pi), 5 * (1 - math.cos((v - .5) * math.pi))))) ), m); obj(box(90, .2, 40, 0), m, (0, 10, 24.8))
    light("AREA", (-4.5 * s, -7, 6.5), look, key * .86 * s * k, "#fff0df", 3); light("AREA", (6 * s, -5, 2.5), look, 300 * s * k, "#bcd2ff", 4); light("AREA", (-5 * s, 3.6, 4.5), look, 900 * s * k, "#cfe0ff", 2.2); light("AREA", (5 * s, 3.6, 4.5), look, 1050 * s * k, "#ffe3c4", 2.2); light("AREA", (0, -9, .6), look, 160 * s * k, "#dfe8ff", 6)
    for x in (-3.4, 3.8): light("AREA", (x * s, -6.5, 1.6), look, 120 * s * k, "#ffffff", .5)
def put(L): PO.warm([(a["d"], a["pose"], FN) for a in L]); reset(); return [person(fine=FN, **a) for a in L]
P = lambda d, x, pose="stand", yaw=0, y=0, z=0, **k: dict(d=d, at=(x, y, z), pose=pose, yaw=yaw, **k)
num = lambda a, i, d: float(a[i].replace("m", "-")) if len(a) > i else d
def head_at(f): C.view_layer.update(); return f.g2.matrix_world @ V(tuple(f.J["hed"]))
def go(what):
    a = what.split("-"); 
    if a[0] == "one": put([P(a[1], 0, a[2] if len(a) > 2 else "stand", num(a, 3, TURN.get(a[1], -.45)))]); room(6, 800); camera((.1, -9, 1.2), (0, 0, 1.06), 17.5, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "head": f = put([P(a[1], 0, "stand", num(a, 2, TURN.get(a[1], -.45)))])[0]; room(6, 800, (0, 0, 1.7)); h = head_at(f); camera((h.x + .1, -9, h.z + .1), (h.x, h.y, h.z - .06), 5.6, 900, 900); bk.render(f"studio/{what}", 28)
    if a[0] == "close": w_, d_ = CLOSE.get(a[1], (8.8, .42)); f = put([P(a[1], 0, "stand", TURN.get(a[1], -.42))])[0]; room(6, 760, (0, 0, 1.6)); h = head_at(f); b = f.g2.matrix_world @ V(tuple(f.J["chs"])); x = (h.x + b.x) / 2; camera((x + .1, -9, h.z - .1), (x, 0, h.z - d_), w_, 1000, 1200); bk.render(f"studio/{what}", 32, bounces=8)
    if a[0] == "poses": w = a[1]; k = DES[w]["who"] if w in DES else w; put([P(w, -3.25, "run", .95), P(w, -1.05, "hit", -.62, 0, .05), P(w, 1.05, "fly", -.75, 0, .35), P(w, 3.25, "win", -.1, 0, .08 if k in ("captain", "spark") else 0)]); room(12, 900, k=.85); camera((0, -15, 2.0), (0, 0, 1.24), 32.5, 1920, 700); bk.render(f"studio/{what}", 26)
    if a[0] == "lineup": put([P(w, x, "stand", TURN[w], d) for w, x, d in LINE]); room(17, 1100, k=.86); camera((0, -30, 1.95), (0, 0, 1.10), 30.6, 3200, 560); bk.render("studio/lineup", 28)
    if a[0] == "five": put([P(w, x, "stand", TURN[w], d) for w, x, d in FIVE]); room(13, 1000, k=.86); camera((0, -20, 1.8), (0, 0, 1.18), 29, 2400, 820); bk.render("studio/five", 28)
    if a[0] == "shapes": PO.warm([(w, "stand", FN) for w, *_ in LINE]); reset(); k = mat("#05060a", 1, spec=0); [person(w, (x, 0, 0), TURN[w], "stand", fine=FN, over=k) for w, x, _ in LINE]; obj(box(140, .1, 60, 0), glow("#aab6d8", 1), (0, 6, 0)); camera((0, -30, 1.12), (0, 0, 1.12), 30.6, 3200, 500); bk.render(f"studio/{what}", 16)
    if a[0] == "back": put([P(w, x, "stand", math.pi + .55) for w, x, d in LINE]); room(17, 1100, k=.86); camera((0, -30, 1.95), (0, 0, 1.16), 31.5, 3200, 720); bk.render("studio/back", 26)
    if a[0] == "pair":  # one character's two designs, full length
        L = [k for k in DES if DES[k]["who"] == a[1]]; put([P(k, (i - (len(L) - 1) / 2) * 1.75, "stand", TURN[k]) for i, k in enumerate(L)]); room(8, 900, k=.92); camera((0, -15, 1.5), (0, 0, 1.12), 14.6, 1200, 960); bk.render(f"studio/{what}", 28)
TURN = dict(captain=-.42, ohm_trooper=.36, static_duel=-.48, static_coat=.38, spark_racer=-.62, spark_runner=.62, flux_nav=.34, flux_mag=-.36, ember_breach=-.40, ember_fire=.42, coil_mark=-.44, coil_charge=.40)
CLOSE = {}
ORDER3 = ["static_duel", "static_coat", "spark_racer", "spark_runner", "ohm_trooper", "captain", "flux_nav", "flux_mag", "ember_breach", "ember_fire", "coil_mark", "coil_charge"]
LINE = [(w, (i - 5.5) * 1.30, .0) for i, w in enumerate([k for k in ORDER3 if k == "captain" or k in DES])]
PICKS = ["static_coat", "spark_runner", "flux_nav", "ember_breach", "coil_mark"]
FIVE = [("static_duel", -4.2, .1), ("spark_racer", -2.8, -.1), ("ohm_trooper", -1.45, .3), ("captain", 0, -.2), ("flux_nav", 1.45, .3), ("ember_breach", 2.85, -.1), ("coil_mark", 4.25, .1)]
if __name__ == "__main__":
    for w in sys.argv[1:]: go(w)
