"""The studio pictures. python studio4.py one-<who>[-pose[-yaw]] head-<who> close-<who> ..."""
import sys, os; HERE4 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE4)
from crew import *
PCT = int(os.environ["PCT"]) if os.environ.get("PCT") else None
FN = float(os.environ.get("FINE", "1.6" if DRAFT else ".9")); HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE)
def room(w=9, key=900, look=(0, 0, 1), k=1.0, wall="#474f63"):
    """A hangar at the end of the day: one big warm lamp, a cold rim each side, dust in the air."""
    world([(-1, "#15151a"), (.0, "#2d313d"), (.35, "#626b80"), (1, "#a9b4c8")], k=.42); s = w / 9; m = mat(wall, .8, var=.35, vs=.5)
    obj(grid(4, 40, lambda u, v: ((u - .5) * 90, *((-14 + v * 19, 0) if v < .5 else (5 + 5 * math.sin((v - .5) * math.pi), 5 * (1 - math.cos((v - .5) * math.pi))))) ), m); obj(box(90, .2, 40, 0), m, (0, 10, 24.8))
    light("AREA", (-4.5 * s, -7, 6.5), look, key * 1.55 * s * k, "#ffe2c0", 1.5); light("AREA", (6 * s, -5, 2.5), look, 150 * s * k, "#a9c4ff", 4); light("AREA", (-5 * s, 3.6, 4.5), look, 1500 * s * k, "#bcd6ff", 1.8); light("AREA", (5 * s, 3.6, 4.5), look, 1700 * s * k, "#ffd2a0", 1.8); light("AREA", (0, -9, .6), look, 60 * s * k, "#dfe8ff", 6)
def put(L): warm([(a["d"], a["pose"], FN) for a in L]); reset(); return [person(fine=FN, **a) for a in L]
P = lambda d, x, pose="stand", yaw=0, y=0, z=0, **k: dict(d=d, at=(x, y, z), pose=pose, yaw=yaw, **k)
num = lambda a, i, d: float(a[i].replace("m", "-")) if len(a) > i else d
def head_at(f): C.view_layer.update(); return f.g2.matrix_world @ V(tuple(f.J["hed"]))
TURN = dict(captain=-.42, ohm=.36, volta=-.40, amp=.60, farad=-.46, gauss=.32)
LINE = ["amp", "ohm", "volta", "captain", "farad", "gauss"]; XS = [-3.30, -1.98, -.62, .66, 2.02, 3.34]
def rope(f, up=1.3): C.view_layer.update(); v = parts(f.who, "swing", FN)[0]; q = next(v[k][0] for k in v if k.startswith("gloveL")); p = f.g2.matrix_world @ V(tuple(map(float, q.max(0) * .3 + q.mean(0) * .7))); cv = curve([np.array(p) + np.array(o) for o in ((-.10, 0, -.55), (-.05, 0, -.25), (0, 0, 0), (-.10, 0, up * .5), (-.32, 0, up))], 12); obj(bk.tube([tuple(map(float, p)) for p in cv], .020, 12, 1), mat("#8a7a5c", .9, bump=.4, bs=60))
def go(what):
    a = what.split("-")
    if a[0] == "one": put([P(a[1], 0, a[2] if len(a) > 2 else "stand", num(a, 3, TURN.get(a[1], -.45)))]); room(6, 800); camera((.1, -9, 1.2), (0, 0, 1.06), 14.6, 1000, 1200); bk.render(f"studio/{what}", 32, pct=PCT)
    if a[0] == "head": f = put([P(a[1], 0, "stand", num(a, 2, TURN.get(a[1], -.45)))])[0]; room(6, 800, (0, 0, 1.7)); h = head_at(f); camera((h.x + .1, -9, h.z + .1), (h.x, h.y, h.z - .06), 5.2, 900, 900); bk.render(f"studio/{what}", 32, pct=PCT)
    if a[0] == "lineup": put([P(w, x, "stand", TURN[w], .05 if w == "captain" else 0) for w, x in zip(LINE, XS)]); room(11, 980, k=.95); camera((0, -20, 1.75), (0, 0, 1.13), 23.4, 2800, 1000); bk.render("studio/lineup", 36, pct=PCT)
    if a[0] == "back": put([P(w, x, "stand", math.pi + (.45 if w != "farad" else -.40)) for w, x in zip(LINE, XS)]); room(11, 980, k=.95); camera((0, -20, 1.75), (0, 0, 1.13), 23.4, 2800, 1000); bk.render("studio/back", 36, pct=PCT)
    if a[0] == "shapes": warm([(w, "stand", FN) for w in LINE]); reset(); k = mat("#04050a", 1, spec=0); [person(w, (x, 0, 0), TURN[w], "stand", fine=FN, over=k) for w, x in zip(LINE, XS)]; obj(box(140, .1, 60, 0), glow("#aab6d8", 1), (0, 6, 0)); camera((0, -20, 1.13), (0, 0, 1.13), 23.4, 2800, 900); bk.render("studio/shapes", 16, pct=PCT)
    if a[0] == "close": f = put([P(a[1], 0, "stand", TURN[a[1]])])[0]; room(6, 760, (0, 0, 1.6)); h = head_at(f); b = f.g2.matrix_world @ V(tuple(f.J["chs"])); x = (h.x + b.x) / 2; camera((x + .1, -9, h.z - .08), (x, 0, h.z - .34), 8.2, 1000, 1200); bk.render(f"studio/{what}", 40, bounces=8, pct=PCT)
    if a[0] == "range":  # one body, every game: the vine, the wall, the roofs, the drift, the arena
        w = a[1]; X = (-4.45, -2.35, .05, 2.25, 4.45); F = put([P(w, X[0], "swing", 1.05, 0, .30), P(w, X[1] - .1, "wall", 1.30, 0, .45), P(w, X[2], "run", .95), P(w, X[3], "drift", -.35, 0, .28), P(w, X[4], "shove", -.95)]); rope(F[0], 1.5); C.view_layer.update(); v = parts(w, "wall", FN)[0]; q = next(v[k][0] for k in v if k.startswith("bootL")); far = max((F[1].g2.matrix_world @ V(tuple(map(float, u)))).x for u in q[::9]); m = mat("#4c5570", .9, var=.5, vs=5, bump=.5, bs=14)
        for r in range(9): obj(box(.26, .9, .30, .02), m, (far + .15 + .02 * (r % 2), 0, .16 + .315 * r))
        room(13, 980, k=.95); camera((0, -20, 1.95), (0, 0, 1.36), 32, 2600, 820); bk.render(f"studio/{what}", 32, pct=PCT)
    if a[0] == "card":  # for the shop: clear background, a low camera, his or her own light behind
        own = None if len(a) < 3 else dict(c="#" + a[2], frame=a[3] if len(a) > 3 else "plain"); warm([(a[1], "stand", FN)]); reset(); f = person(a[1], (0, 0, 0), TURN[a[1]], "stand", own, fine=FN); room(6, 860); [o.hide_set(True) or setattr(o, "hide_render", True) for o in list(C.scene.collection.objects) if o.type == "MESH" and o.dimensions.x > 30]; e = DES[a[1]]["e"] if a[1] in DES else "#17cff5"; light("AREA", (-2.4, 2.6, 1.6), (0, 0, 1.1), 420, e, 1.6); light("AREA", (2.4, 2.6, 1.6), (0, 0, 1.1), 420, e, 1.6); camera((.1, -9, .92), (0, 0, 1.06), 13.4, 1000, 1160); bk.render(f"studio/{what}", 40, clear=True, pct=PCT)
if __name__ == "__main__":
    for w in sys.argv[1:]: go(w)
