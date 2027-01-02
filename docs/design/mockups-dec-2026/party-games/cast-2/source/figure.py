"""One of the cast in Blender: its solids, its marks and its materials, as sold or in a player's colours."""
from paint import *
import stances as PO, finishes
DES = PO.DES
def mats_of(d, own):
    if d in PO.SAME: M = surfaces(d, own); return lambda n: M[surface(n)]
    x = DES[d]; M = getattr(finishes, "look_" + d)(own, x["e"])
    if own: M["trim"] = framemat(own["frame"]) if own.get("frame") not in (None, "plain", "gold") else M.get("trim") or chrome()
    if own and own.get("lift"): M["mine"] = lifted(M["mine"], own["c"], own["lift"]) if not M["mine"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].links and not M["mine"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].links else M["mine"]
    M.setdefault("sole", mat("#0c0d10", .7)); M.setdefault("seam", mat("#07080a", .7)); M.setdefault("glovecuff", M["glove"]); M.setdefault("armourneck", M["seal"]); keys = sorted(M, key=len, reverse=True)
    def pick(n): return M[next((k for k in keys if n.startswith(k)), "dark")]
    return pick
def person(d, at=(0, 0, 0), yaw=0, pose="stand", own=None, s=1, up=None, tilt=(0, 0, 0), parent=None, fine=1.0, over=None):
    P, J = PO.parts(d, pose, fine); k = H1K(d); F = Fig(at, yaw, s * k, tilt, up, parent); M = None if over else mats_of(d, own); F.J, F.kk, F.who = J, k, d
    for n, (v, f, nn, mk) in P.items():
        m = over(n) if callable(over) else over or M(n)
        if m is None: continue
        if d == "captain" and own and not over and n in ("drape_cape", "lining_capein"):
            c = len(f) * 76 // 100; F.add(mesh_of((d, pose, fine, n, 0), v, f[:c], nn), m); F.add(mesh_of((d, pose, fine, n, 1), v, f[c:], nn), weave(own["c"], .78, 380, .22, .35, "#ffffff", .10)); continue
        me = mesh_of((d, pose, fine, n), v, f, nn)
        for a in "abe":
            if a not in mk: mk = {**mk, a: np.full(len(v), .05, np.float32)}
        for a, x in mk.items():
            if a not in me.attributes: q = me.attributes.new(a, "FLOAT", "POINT"); q.data.foreach_set("value", x)
        F.add(me, m)
    return F
def H1K(d): return HE.CAST[d]["k"] if d in PO.SAME else DES[d]["k"]
