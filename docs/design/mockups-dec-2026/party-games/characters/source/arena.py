"""The three directions in the two arenas Joe passed. The sets, cameras and lights are round 3's own; only the players change.
python arena.py people|beasts|machines balance/tv-4 ring/tv-16 ..."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fig import *
import importlib, props, sculpt
sculpt.CACHE = os.environ.get("SCULPT_CACHE", sculpt.CACHE)
WHO = {"people": ("people", "person", 1.04), "beasts": ("beasts", "beast", .93), "machines": ("machines", "machine", .93)}
# who does what: the poses asked for, seen in play
SWAP = {"ring/tv-4": {"jo": ("hit", "scream"), "priya": ("fan", "roar")}, "ring/tv-16": {"rowan": ("hit", "shock"), "ali": ("hit", "scream"), "dev": ("fan", "roar"), "marcus": ("fan", "roar"), "bilal": ("fan", "shout"), "freya": ("cheer", "happy"), "oskar": ("flail", "scream")},
        "balance/tv-4": {"nkechi": ("flail", "scream"), "jo": ("brace", "roar")}, "balance/tv-16": {"hana": ("run", "happy"), "freya": ("hit", "shock"), "bart": ("cheer", "happy")}}
YAW = {("ring/tv-4", "jo"): -.75, ("balance/tv-16", "marcus"): .9, ("ring/tv-4", "nkechi"): 1.05, ("ring/tv-16", "ali"): -.9, ("ring/tv-16", "rowan"): -.8}
sculpt.POSES["fan"] = sculpt.P_((-.06, 0, .93), (0, 10, 0), (0, 14, 0), (0, -6, 0), sculpt.H(.62, .30, .10, (-.3, .9, -.4)), sculpt.H(.62, .30, .10, (-.3, .9, -.4)), sculpt.F(.05, .26, 0, (.9, .4, 0)), sculpt.F(-.05, .26, 0, (.9, .4, 0)))
def player(kind, frame, many):
    M = importlib.import_module(WHO[kind][0]); fn = getattr(M, WHO[kind][1]); k = WHO[kind][2]
    def go(id, at, yaw=0, pose="stand", expr="grin", s=1, tilt=(0, 0, 0), normal=None, ring=True, parent=None, **_):
        pose, expr = SWAP.get(frame, {}).get(id, (pose, expr)); yaw = YAW.get((frame, id), yaw); kw = dict(hair=.30 if many else .8) if kind == "beasts" else {}; f = fn(id, at, yaw, pose, expr, s * k, up=normal, parent=parent, **kw); p = CASTS[kind][id]
        if ring: r = .62 * s; obj(torus(.60, .038, 80, 10), mat(p["c"], .3, coat=.6, emit=p["c"], ek=.9), (0, 0, .02), s=(r / .6, r / .6, .5), parent=f.g); obj(torus(.665, .022, 80, 8), framemat(p["frame"]), (0, 0, .018), s=(r / .6, r / .6, .6), parent=f.g)
        return dict(id=id, root=f.g)
    return go
CAMS = {"balance/tv-16": ((0, -22.6, 16.9), (0, .5, 3.85), 44.6)}  # a touch wider than round 3's: these players are taller, and one stands on a high weight
def plan(kind, g, f):
    """Runs the scene with stand-ins to learn who is in it, so the solids can be worked out side by side."""
    L = []
    def note(id, at, yaw=0, pose="stand", expr="grin", s=1, **_): pose, expr = SWAP.get(f"{g}/{f}", {}).get(id, (pose, expr)); L.append((id, pose, expr)); return dict(id=id, root=empty())
    return L, note
if __name__ == "__main__":
    kind = sys.argv[1]; M = importlib.import_module(WHO[kind][0]); CASTS = {kind: getattr(M, {"people": "CAST_A", "beasts": "CAST_B", "machines": "CAST_C"}[kind])}
    for a in sys.argv[2:]:
        g, f = a.split("/"); m = importlib.import_module(g); reset(); props.RND.seed(7); L, m.mascot = plan(kind, g, f); m.FRAMES[f](); M.warm_all(L)
        reset(); props.RND.seed(7); m.mascot = player(kind, a, f == "tv-16"); cam = m.camera; m.camera = (lambda *q, **w: cam(*CAMS.get(a, q), **w)) if a in CAMS else cam; ms = m.FRAMES[f](); m.camera = cam; C.view_layer.update(); o = getattr(m, "LOOK", {}); o = {**o.get("all", {}), **o.get(f, {})}
        bk.render(f"{kind}/{a}", marks={x["id"]: x["root"].matrix_world.translation.copy() for x in ms or []}, **{"spp": 20, **o})
