"""Round four's people in Blender: their solids, their poses and their paint."""
import sys, os; HERE4 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE4)
from squad import *
import squad as SQ, finish, poses4 as PO4, inspect, hashlib, pickle
from coats import *
def _src(d):
    t = "".join(open(os.path.join(HERE4, f)).read() for f in ("forge.py", "unit.py")); return hashlib.md5((SRC + t + inspect.getsource(DES[d]["fn"]) + repr(sorted((a, str(b)) for a, b in DES[d]["b"].items()))).encode()).hexdigest()
def build(d, name, fine): x = DES[d]; m = Rig(x["b"], PO4.pose_of(d, name), fine); x["fn"](m); return m.solids(), m.J
def parts(d, name, fine):
    if d == "captain": r = H1.parts(d, PO4.captain(name), fine); return {n: (v[0], v[1], v[2] if len(v) > 2 else None, {}) for n, v in r[0].items()}, r[1]
    p = PO4.pose_of(d, name); k = hashlib.md5(repr((_src(d), p, flow_of(p["name"]), fine)).encode()).hexdigest(); f = os.path.join(K.CACHE, "cast4-" + k + ".pkl")
    if os.path.exists(f):
        try: return pickle.load(open(f, "rb"))
        except Exception: pass
    r = build(d, name, fine); os.makedirs(K.CACHE, exist_ok=True); t = f"{f}.{os.getpid()}"; pickle.dump(r, open(t, "wb")); os.replace(t, f); return r
def _one(a): parts(*a)
def warm(L): K.warm(_one, sorted(set(L)))
def mesh4(key, v, f, n, mk):
    if key in MESH: return MESH[key]
    me = D.meshes.new("s"); f = np.asarray(f, np.int32); me.vertices.add(len(v)); me.vertices.foreach_set("co", np.asarray(v, np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", [True] * len(f))
    if n is not None: me.normals_split_custom_set_from_vertices(n)
    else: me.set_sharp_from_angle(angle=.62)
    for a in "abec": x = mk.get(a); q = me.attributes.new(a, "FLOAT", "POINT"); q.data.foreach_set("value", np.asarray(x if x is not None else np.full(len(v), .05 if a != "c" else 0), np.float32))
    MESH[key] = me; return me
def mats_of(d, own):
    if d == "captain": M = surfaces(d, own); return lambda n: M[surface(n)]
    M = getattr(finish, "look_" + d)(own, DES[d]["e"]); keys = sorted(M, key=len, reverse=True)
    if own and own.get("lift"): M["mine"] = lifted(M["mine"], own["c"], own["lift"])
    return lambda n: M[next((k for k in keys if n.startswith(k)), "steel")]
def person(d, at=(0, 0, 0), yaw=0, pose="stand", own=None, s=1, up=None, tilt=(0, 0, 0), parent=None, fine=1.0, over=None):
    P, J = parts(d, pose, fine); k = HE.CAST[d]["k"] if d == "captain" else DES[d]["k"]; F = Fig(at, yaw, s * k, tilt, up, parent); M = None if over else mats_of(d, own); F.J, F.kk, F.who = J, k, d
    for n, (v, f, nn, mk) in P.items():
        m = over(n) if callable(over) else over or M(n)
        if m is None: continue
        if d == "captain" and own and not over and n in ("drape_cape", "lining_capein"): c = len(f) * 76 // 100; F.add(mesh_of((d, pose, fine, n, 0), v, f[:c], nn), m); F.add(mesh_of((d, pose, fine, n, 1), v, f[c:], nn), weave(own["c"], .78, 380, .22, .35, "#ffffff", .10)); continue
        F.add(mesh4((d, pose, fine, n), v, f, nn, mk) if d != "captain" else mesh_of((d, pose, fine, n), v, f, nn), m)
    return F
