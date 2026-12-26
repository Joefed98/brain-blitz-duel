"""The versus games' shared kit. The figures, shapes and lights are the party games' and five events' own (see the README for how to unpack them)."""
import os, sys
sys.path.insert(0, os.environ["FIVE"])
from props5 import *
FN = float(os.environ.get("FINE", "2.2" if DRAFT else "1.1")); SPP = int(os.environ.get("SPP", "48")); PH = (780, 1584); TV = (1920, 1080)
YOU, RIV = "#FFC04A", "#ff3f5f"
P_, H, F = S.P_, S.H, S.F
palm = lambda x, y, z, pole=(-.6, .8, .1), **k: H(x, y, z, pole, "open", **k)
S.POSES.update({
 # leant over the table, a hand flat either side of the cup
 "lean": P_((-.10, 0, .93), (0, 16, 0), (6, 30, 0), (-4, -30, 0), palm(.46, .10, -.46, dir=(1, -.25, -.15), up=(0, 0, 1)), palm(.40, .16, -.46, dir=(1, -.2, -.15), up=(0, 0, 1)), F(.06, .16, 0, (.95, .3, 0)), F(-.30, .16, .03, (.93, .3, -.2))),
 # one hand on the cup, chin down, looking up
 "guardcup": P_((-.10, 0, .93), (0, 16, 0), (-10, 32, 0), (8, -26, 0), palm(.52, -.16, -.24, dir=(.9, -.4, -.3), up=(.2, 0, 1)), palm(.40, .16, -.46, dir=(1, -.2, -.15), up=(0, 0, 1)), F(.06, .16, 0, (.95, .3, 0)), F(-.30, .16, .03, (.93, .3, -.2))),
 # a hand flung out: that's a lie
 "point": P_((-.04, 0, .95), (0, 12, 0), (-24, 22, 0), (20, -16, 0), palm(.34, .22, -.48, dir=(1, .2, -.15), up=(0, 0, 1)), palm(.60, -.10, .04, (-.3, .8, -.5), dir=(1, -.1, .25), up=(.1, .2, 1)), F(.10, .16, 0, (.95, .3, 0)), F(-.32, .16, .03, (.93, .3, -.2))),
 # caught: head down, both fists on the table
 "beaten": P_((-.16, 0, .90), (0, 22, 0), (0, 44, 0), (0, 40, 0), fist(.44, .14, -.40, dir=(1, -.1, -.3)), fist(.44, .14, -.40, dir=(1, -.1, -.3)), F(.02, .18, 0, (.95, .3, 0)), F(-.34, .18, .03, (.93, .3, -.2))),
 # won it: one fist up, one on the table
 "take": P_((-.02, 0, .97), (0, 4, 0), (14, 2, 0), (-8, -10, 0), fist(.30, .30, -.44, dir=(.9, .2, -.3)), fist(.10, .16, .62, (-.4, .9, 0), dir=(.1, 0, 1), up=(-1, 0, 0)), F(.10, .18, 0, (.95, .3, 0)), F(-.24, .18, .02, (.93, .3, -.1))),
 # flying: sat in, hands on the stick
 "pilot": P_((0, 0, .50), (0, -4, 0), (0, 4, 0), (0, -2, 0), fist(.40, -.10, -.34, dir=(1, 0, .1)), fist(.40, -.10, -.34, dir=(1, 0, .1)), F(.70, .12, .30, (.8, 0, .6), pole=(.3, .2, 1)), F(.70, .12, .30, (.8, 0, .6), pole=(.3, .2, 1))),
 # crouched to set a bomb down
 "drop": P_((-.04, 0, .62), (0, 20, 0), (0, 40, 0), (0, -26, 0), palm(.44, -.06, -.40, dir=(.8, -.2, -.6)), palm(.44, -.06, -.40, dir=(.8, -.2, -.6)), F(.24, .16, 0, (.95, .2, 0), pole=(1, .3, .4)), F(-.34, .16, .10, (.7, .2, -.7), pole=(1, .3, .2))),
})
body.FLOW.update({"lean": ((-.6, .05, -1), (-.45, .1, -.9)), "guardcup": ((-.6, .05, -1), (-.45, .1, -.9)), "point": ((-.6, .1, -1), (-.5, .2, -.9)), "beaten": ((-.7, .05, -.8), (-.4, .1, -.9)), "take": ((-.5, .1, -1), (-.6, .3, -.8)), "pilot": ((-.1, .0, -1), (-.05, .02, -1)), "drop": ((-.8, .05, -.5), (-.9, .1, -.3))})
def who(d, at, yaw, pose, own=None, **k):
    n = set(C.scene.collection.objects); f = person(d, at, yaw, pose, own, fine=k.pop("fine", FN), **k); HERO.extend(o for o in C.scene.collection.objects if o not in n and o.type == "MESH"); return f
def start(L, stops=None, k=.5):
    warm([(w, p, FN) for w, p in L]); reset(); HERO.clear(); world(stops or [(-1, "#05070f"), (0, "#0c1a40"), (.4, "#081231"), (1, "#02040c")], k)
def shot(name, spp=None, marks=None, **k):
    """Render, then the five events' finish: lamps bloom, corners fall away."""
    import grade
    f = bk.render(name, spp or SPP, view="Khronos PBR Neutral", exposure=k.pop("exposure", -.1), bounces=5, marks=marks, **k); grade.grade(f, f[:-4] + ".webp", 1.0, .24, 92); return f
def small(): C.scene.render.resolution_percentage = 100
def wants(names, G):
    for n in names: m = G[n](); shot(G["NAME"] + "/" + n, marks=m if isinstance(m, dict) else {})
