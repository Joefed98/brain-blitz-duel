"""The suggested five, with the Captain and Ohm, in Ring Out. The set, cameras and lights are round 3's own; only the players change.
python ring3.py ring/tv-4 ring/tv-16"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from crew import *
import importlib, props
import mascot as MA
HE.K.CACHE = os.environ.get("SCULPT_CACHE", HE.K.CACHE); FN = float(os.environ.get("FINE", "2" if DRAFT else "1.3"))
# who picked whom. Sixteen players, seven characters, and four Captains among them
PICK = dict(sam="captain", priya="static_coat", jo="ohm_trooper", nkechi="ember_breach", ali="flux_nav", kit="captain", rowan="ohm_trooper", hana="spark_runner", bilal="spark_runner", freya="flux_nav", bart="ember_breach", oskar="captain", lu="coil_mark", dev="static_coat", tamsin="captain", marcus="coil_mark")
# what they are doing, seen in play: a run, a hit, a fall and a win are all in there
SWAP = {"ring/tv-4": dict(jo="hit", priya="fan", nkechi="shove"), "ring/tv-16": dict(rowan="hit", ali="hit", dev="fan", marcus="fan", bilal="fan", freya="run", oskar="flail"),
        "balance/tv-4": dict(nkechi="flail", jo="brace", priya="win"), "balance/tv-16": dict(hana="run", freya="hit", bart="win", dev="win")}
YAW = {("ring/tv-4", "jo"): -.75, ("balance/tv-16", "marcus"): .9, ("ring/tv-16", "ali"): -.9, ("ring/tv-16", "rowan"): -.8}
S = HE.K; S.POSES["fan"] = S.P_((-.06, 0, .93), (0, 10, 0), (0, 14, 0), (0, -6, 0), S.H(.62, .30, .10, (-.3, .9, -.4)), S.H(.62, .30, .10, (-.3, .9, -.4)), S.F(.05, .26, 0, (.9, .4, 0)), S.F(-.05, .26, 0, (.9, .4, 0)))
CAMS = {"ring/tv-4": ((0, -21.0, 12.2), (0, .9, 1.35), 42.6),  # tipped up a touch, so the player on the fan clears the title panel
        "balance/tv-16": ((0, -22.6, 16.9), (0, .5, 3.85), 44.6)}  # as the last round: a touch wider, because one of them stands on a high weight
K_ = 1.06
def pose(a, id, p): p = SWAP.get(a, {}).get(id, p); return "run" if p == "run2" else p
ARMOUR = dict(nkechi="#C2500F")  # a peach player's armour is painted as deep copper, because peach plates read as bare skin from a sofa
def owner(id): c = MA.CAST[id]; return dict(c=c["c"], c2=c["c2"], frame=c["frame"])
def player(a):
    def go(id, at, yaw=0, p="stand", expr=None, s=1, tilt=(0, 0, 0), normal=None, ring=True, parent=None, **_):
        o = {**owner(id), "c": ARMOUR.get(id, owner(id)["c"]), "lift": .30 if a.startswith("ring") else .08}; f = person(PICK[id], at, YAW.get((a, id), yaw), pose(a, id, p), o, s * (1.16 if a.endswith("16") and id != "tamsin" else K_), normal, tilt, parent, FN)
        if ring:
            r = .66 * s; g = f.g
            if normal is not None: n = ((V(normal) - V((0, 0, .35))) / .65).normalized(); g = empty(at); g.rotation_mode = "QUATERNION"; g.rotation_quaternion = V((0, 0, 1)).rotation_difference(n)  # flat on the plate, however far it tips
            obj(torus(.60, .045, 80, 10), mat(owner(id)["c"], .3, coat=.6, emit=owner(id)["c"], ek=1.3), (0, 0, .035), s=(r / .6, r / .6, .5), parent=g); obj(torus(.675, .024, 80, 8), framemat(o["frame"]), (0, 0, .033), s=(r / .6, r / .6, .6), parent=g)
        return dict(id=id, root=f.g)
    return go
if __name__ == "__main__":
    for a in sys.argv[1:]:
        g, f = a.split("/"); m = importlib.import_module(g); reset(); props.RND.seed(7); L = []
        def note(id, at, yaw=0, p="stand", expr=None, s=1, **_): L.append((PICK[id], pose(a, id, p), FN)); return dict(id=id, root=empty())
        m.mascot = note; m.FRAMES[f](); PO.warm(sorted(set(L)))
        reset(); props.RND.seed(7); m.mascot = player(a); cam = m.camera; m.camera = (lambda *q, **w: cam(*CAMS[a])) if a in CAMS else cam; ms = m.FRAMES[f](); m.camera = cam; C.view_layer.update(); o = getattr(m, "LOOK", {}); o = {**o.get("all", {}), **o.get(f, {})}
        bk.render(a, marks={x["id"]: x["root"].matrix_world.translation.copy() for x in ms or []}, **{"spp": 20, **o})
