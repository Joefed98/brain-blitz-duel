"""How each one stands, runs and wins. A design may have a stance of its own; else it has its character's."""
from designs import *
MY = {
 # palms turned down, as if the floor should kneel
 "static_crown": dict(stand=P_((0, 0, .985), (-8, -3, 0), (-10, -7, 0), (6, 6, 0), Hd(.16, .46, -.44, (-.5, .8, 0), "open", dir=(.55, .55, -.30), up=(.1, .1, .95)), Hd(.10, .46, -.46, (-.5, .8, 0), "open", dir=(.45, .65, -.30), up=(.1, .1, .95)), Ft(.10, .20, 0, (.94, .34, 0)), Ft(-.10, .20, 0, (.84, .54, 0)))),
 # weight on one leg, one hand on his hip, in no hurry
 "static_coat": dict(stand=P_((0, .02, .985), (6, 0, 4), (12, -4, -3), (-16, 4, 0), Hd(-.03, .24, -.64, (-.35, 1, 0), "fist", dir=(.45, -.75, -.45), up=(.3, .6, .6)), Hd(.12, .30, -.68, (-.5, 1, 0), "open", dir=(.35, .1, -.9), up=(.1, 1, .1)), Ft(.05, .17, 0, (.94, .34, 0)), Ft(-.08, .20, 0, (.80, .60, 0)))),
 "static_split": {},
 # the burner held up and ready
 "ember_walker": dict(stand=P_((0, .02, .97), (-10, 2, 2), (-16, 2, -2), (12, 0, 0), Hd(.02, .32, -.66, (-.5, 1, 0), "fist", up=(.1, 1, .1)), Hd(.44, .10, -.16, (-.1, .7, -.8), "fist", dir=(.75, .05, .60), up=(-.5, .1, .8)), Ft(.10, .20, 0, (.94, .34, 0)), Ft(-.12, .22, 0, (.82, .56, 0)))),
 # both fists up at the belt line, chest out
 "ember_furnace": dict(stand=P_((0, 0, .955), (0, 2, 0), (0, 5, 0), (0, -2, 0), Hd(.20, .40, -.62, (-.5, 1, 0), "fist", dir=(.55, -.1, -.80), up=(.2, 1, .1)), Hd(.12, .44, -.72, (-.5, 1, 0), "fist", up=(.2, 1, 0)), Ft(.04, .30, 0, (.90, .44, 0)), Ft(-.04, .30, 0, (.86, .52, 0)))),
 # flying, arms spread inside her rings
 "flux_orbit": dict(stand=P_((0, 0, 1.10), (0, 2, 0), (0, -4, 0), (0, 4, 0), Hd(.22, .54, -.42, (-.6, .8, 0), "fist", dir=(.6, .5, -.6), up=(-.2, .6, .8)), Hd(.22, .54, -.42, (-.6, .8, 0), "fist", dir=(.6, .5, -.6), up=(-.2, .6, .8)), Ft(-.10, .05, .14, (.40, .05, -.90), pole=(1, .1, .1)), Ft(.10, .05, .30, (.40, .05, -.92), pole=(1, .1, .3)))),
 # up straight, standing over you
 "coil_shade": dict(stand=P_((0, 0, .90), (10, 8, 0), (18, 10, 0), (-14, 2, 0), Hd(.40, .20, -.36, (-.4, .9, -.2), "open", dir=(.8, .1, -.2), up=(-.2, .2, .95)), Hd(-.04, .30, -.60, (-.5, .9, 0), "open", dir=(.3, .2, -.9), up=(.1, .95, .1)), Ft(.24, .14, 0, (.96, .26, 0), pole=(1, .2, .3)), Ft(-.26, .20, 0, (.84, .54, 0), pole=(1, .4, 0)))),
}
def pose_of(d, name):
    w = DES[d]["who"]; own = MY.get(d, {}).get(name)
    if own is not None: return {**own, "name": f"{w}-{name}"}
    return H1.pose_of(w, name)
SAME = ("captain", "ohm")
def build(d, name, fine):
    x = DES[d]; m = Suit(x["b"], pose_of(d, name), fine); x["fn"](m); out = {}
    for n, v in m.out.items():
        if v is None: continue
        P = np.asarray(v[0], float); mk = next((q for p, q in m.marks.items() if n == p), {}); out[n] = (np.asarray(v[0], np.float32), np.asarray(v[1], np.int32), None if getattr(v, "n", None) is None else np.asarray(v.n, np.float32), {a: np.asarray(f(P) if callable(f) else f, np.float32) for a, f in mk.items()})
        if getattr(v, "n", None) is not None and not n.startswith(("cloth", "glove", "boot", "sole", "seal", "glow", "dark", "visor", "flame", "lamp")): out[n][3]["e"] = rim(out[n][0], out[n][1], out[n][2])
    return out, m.J
def parts(d, name, fine):
    if d in SAME: r = H1.parts(d, name, fine); return {n: (*v, {}) for n, v in r[0].items()}, r[1]
    x = DES[d]; k = hashlib.md5(repr((SRC, d, inspect.getsource(x["fn"]), sorted((a, str(b)) for a, b in x["b"].items()), pose_of(d, name), flow_of(pose_of(d, name)["name"]), fine)).encode()).hexdigest(); f = os.path.join(K.CACHE, "cast2-" + k + ".pkl")
    if os.path.exists(f):
        try: return pickle.load(open(f, "rb"))
        except Exception: pass
    r = build(d, name, fine); os.makedirs(K.CACHE, exist_ok=True); t = f"{f}.{os.getpid()}"; pickle.dump(r, open(t, "wb")); os.replace(t, f); return r
def _one(a): parts(*a)
def warm(L): K.warm(_one, L)
