"""How each of them stands, runs and wins. All on their own two feet: the Captain's skeleton, and nothing it could not do."""
from squad import *
# hands: H(ahead, out, up from the shoulder, elbow, shape); feet: F(ahead, out, up, toe)
HIP = lambda: Hd(-.03, .22, -.66, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6))
SIDE = lambda x=.04, y=.26, z=-.60, sh="fist": Hd(x + .03, y * .62, z * 1.02, (-.8, .6, 0), sh, dir=(.12, -.05, -1), up=(.15, 1, 0))
STAND = {
 "ohm": P_((0, 0, .985), (0, 0, 0), (0, 2, 0), (0, -2, 0), SIDE(.08, .48, -.66), SIDE(.08, .48, -.66), Ft(0, .30, 0, (.88, .48, 0)), Ft(0, .30, 0, (.88, .48, 0))),
 # side on, chin down, one hand at the hilt
 "static_duel": P_((0, 0, .985), (12, 0, 0), (16, 0, 0), (-20, 6, 0), Hd(.20, .22, -.60, (-.5, 1, 0), "fist", dir=(.55, -.4, -.7), up=(.2, .8, .4)), SIDE(-.02, .28, -.62), Ft(.12, .22, 0, (.95, .30, 0)), Ft(-.14, .22, 0, (.80, .60, 0))),
 "static_coat": P_((0, 0, .985), (-6, 0, 0), (-8, -4, 0), (8, 2, 0), SIDE(.02, .30, -.60), SIDE(.0, .30, -.60), Ft(.03, .22, 0, (.92, .40, 0)), Ft(-.05, .22, 0, (.86, .52, 0))),
 # one foot forward, ready to go
 "spark_racer": P_((0, .02, .985), (0, 0, 4), (4, -3, -4), (-8, 0, 2), Hd(.16, .22, -.50, (-.8, .7, 0), "fist", dir=(.75, -.1, -.6), up=(.2, .9, .3)), SIDE(.03, .25, -.58, "loose"), Ft(-.04, .15, 0, (.95, .30, 0)), Ft(.14, .20, 0, (.90, .44, 0))),
 "spark_runner": P_((.02, 0, .975), (-8, 4, 0), (-14, 6, 0), (12, -4, 0), Hd(.32, .06, -.20, (-.4, .9, -.6), "fist"), Hd(-.14, .30, -.42, (-.9, .5, .2), "fist", dir=(.7, .0, -.7)), Ft(.18, .18, 0, (.97, .22, 0)), Ft(-.24, .18, .05, (.90, .28, -.34))),
 # the shield arm across her
 "flux_nav": P_((0, -.02, .985), (-6, 0, -3), (-8, -3, 3), (10, 0, 0), Hd(.34, .10, -.34, (-.3, 1, -.3), "fist", dir=(.35, -.75, .35), up=(.75, .5, .4)), SIDE(.02, .25, -.60), Ft(.10, .18, 0, (.95, .30, 0)), Ft(-.06, .18, 0, (.86, .52, 0))),
 "flux_mag": P_((0, 0, .985), (0, 0, 3), (4, -3, -3), (-6, 0, 0), HIP(), Hd(.34, .16, -.28, (-.4, 1, -.4), "open", dir=(.75, -.1, .55), up=(-.5, .2, .8)), Ft(-.02, .16, 0, (.94, .34, 0)), Ft(.12, .22, 0, (.88, .48, 0))),
 "ember_breach": P_((0, 0, .985), (0, 0, 0), (0, -3, 0), (4, 0, 0), SIDE(.06, .34, -.60), SIDE(.06, .34, -.60), Ft(.02, .23, 0, (.92, .40, 0)), Ft(.04, .25, 0, (.88, .48, 0))),
 "ember_fire": P_((0, .02, .985), (6, 0, 4), (8, 0, -4), (-10, 0, 2), SIDE(.03, .27, -.62), Hd(.20, .24, -.52, (-.4, 1, 0), "fist", dir=(.75, -.2, -.5), up=(.2, .9, .3)), Ft(-.05, .17, 0, (.94, .34, 0)), Ft(.12, .24, 0, (.88, .48, 0))),
 # still, and square to you; one hand on the strap
 "coil_mark": P_((0, 0, .985), (8, 0, 0), (12, 2, 0), (-14, 2, 0), SIDE(.02, .25, -.61), SIDE(.02, .25, -.61), Ft(.08, .18, 0, (.95, .30, 0)), Ft(-.08, .20, 0, (.84, .54, 0))),
 "coil_charge": P_((0, 0, .985), (-4, 0, 0), (-6, 0, 0), (8, 0, 0), SIDE(.03, .27, -.62), Hd(.30, .20, -.42, (-.5, 1, -.2), "fist", dir=(.85, -.15, -.1), up=(.1, .5, .85)), Ft(.04, .22, 0, (.92, .40, 0)), Ft(-.02, .24, 0, (.86, .52, 0)))}
WIN = {
 "ohm": H1.WIN["ohm"], "static": P_((0, 0, .985), (-10, -2, 0), (-14, -8, 0), (14, -4, 0), HIP(), Hd(.44, .34, .52, (-.2, 1, -.5), "fist", dir=(.45, .1, .9), up=(-.6, .3, .7)), Ft(.10, .22, 0, (.95, .30, 0)), Ft(-.12, .22, 0, (.80, .60, 0))),
 "spark": P_((0, 0, 1.14), (0, 4, -4), (-10, -6, -6), (8, -14, 0), Hd(.20, .34, .88, (.3, 1, .1), "fist", dir=(.1, .1, 1), up=(-1, .1, .2)), Hd(-.10, .38, .84, (.1, 1, .2), "fist", dir=(-.1, .1, 1), up=(-1, .1, .2)), Ft(-.60, .06, .52, (0, 0, -1), pole=(1, .1, -.3)), Ft(.36, .08, .28, (.62, 0, -.78), pole=(1, .1, .5))),
 "flux": P_((0, 0, .985), (0, 0, 4), (6, -10, -4), (-6, -12, 0), Hd(.10, .34, .90, (.2, 1, .1), "fist", dir=(.05, .1, 1), up=(-1, .2, 0)), HIP(), Ft(-.03, .18, 0, (.94, .34, 0)), Ft(.12, .22, 0, (.88, .48, 0))),
 "ember": P_((0, 0, .985), (0, 0, 0), (0, -10, 0), (0, -12, 0), Hd(.14, .42, .84, (.1, 1, -.1), "fist", dir=(.05, 0, 1), up=(-1, .2, 0)), Hd(.14, .42, .84, (.1, 1, -.1), "fist", dir=(.05, 0, 1), up=(-1, .2, 0)), Ft(.04, .27, 0, (.90, .44, 0)), Ft(.02, .27, 0, (.88, .48, 0))),
 "coil": P_((0, 0, .985), (6, 0, 0), (10, -4, 0), (-10, -8, 0), SIDE(.02, .26, -.61), Hd(.12, .28, .90, (.2, 1, .1), "fist", dir=(.05, 0, 1), up=(-1, .2, 0)), Ft(.06, .19, 0, (.95, .30, 0)), Ft(-.06, .20, 0, (.84, .54, 0)))}
RUN = {"ohm": H1.RUN["ohm"], "static": H1.RUN["static"], "spark": P_((.05, 0, .95), (10, 22, 0), (-24, 34, 0), (8, 2, 0), Hd(.60, -.16, .02, (-.1, .5, -.9), "fist"), Hd(-.66, .24, -.30, (-.8, .3, .7), "fist", dir=(.45, 0, -.9)), Ft(-.92, .02, .40, (.36, 0, -.94), pole=(1, 0, -.1)), Ft(.60, 0, .38, (.92, 0, .34), pole=(1, .1, .7))), "ember": H1.RUN["ember"]}
FLOW.update({"static_duel-stand": ((-.40, .35, -1), (-.45, .5, -.8)), "static-win": ((-.6, .3, -.8), (-.9, .5, -.4)), "spark_runner-stand": ((-1, .55, -.10), (-1, .7, .15)), "flux-win": ((-.35, 0, -1), (-.5, .1, -.9)), "ember-win": ((-.25, 0, -1), (-.2, 0, -1)), "coil-win": ((-.3, 0, -1), (-.3, 0, -1))})
import inspect
def pose_of(d, name):
    w = DES[d]["who"] if d in DES else d; own = {"stand": STAND.get(d) or STAND.get(w), "win": WIN.get(w), "run": RUN.get(w) or K.POSES["run"]}.get(name)
    if own is None or d not in DES: return H1.pose_of(w, name)
    return {**own, "name": f"{d if (d + '-' + name) in FLOW else w}-{name}"}
SAME = ("captain",)
SRC3 = hashlib.md5((SRC + "".join(l for l in inspect.getsource(sys.modules["squad"]).split("# ====")[0])).encode()).hexdigest()[:10]  # the shared tools at the top of squad.py
def build(d, name, fine):
    x = DES[d]; m = Suit(x["b"], pose_of(d, name), fine); x["fn"](m); out = {}
    for n, v in m.out.items():
        if v is None: continue
        P = np.asarray(v[0], float); mk = next((q for p, q in m.marks.items() if n == p), {}); out[n] = (np.asarray(v[0], np.float32), np.asarray(v[1], np.int32), None if getattr(v, "n", None) is None else np.asarray(v.n, np.float32), {a: np.asarray(f(P) if callable(f) else f, np.float32) for a, f in mk.items()})
        if getattr(v, "n", None) is not None and n.startswith(("mine", "pale")): out[n][3]["e"] = rim(out[n][0], out[n][1], out[n][2])
    return out, m.J
def parts(d, name, fine):
    if d in SAME: r = H1.parts(d, name, fine); return {n: (*v, {}) for n, v in r[0].items()}, r[1]
    x = DES[d]; k = hashlib.md5(repr((SRC3, d, inspect.getsource(x["fn"]), sorted((a, str(b)) for a, b in x["b"].items()), pose_of(d, name), flow_of(pose_of(d, name)["name"]), fine)).encode()).hexdigest(); f = os.path.join(K.CACHE, "cast3-" + k + ".pkl")
    if os.path.exists(f):
        try: return pickle.load(open(f, "rb"))
        except Exception: pass
    r = build(d, name, fine); os.makedirs(K.CACHE, exist_ok=True); t = f"{f}.{os.getpid()}"; pickle.dump(r, open(t, "wb")); os.replace(t, f); return r
def _one(a): parts(*a)
def warm(L): K.warm(_one, L)
