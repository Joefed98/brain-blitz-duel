"""python -I drawn2d.py <out dir> [names]: the drawn Captain's shapes. The 3D model gives the proportions; here its outlines are taken over by hand rules into flat drawing:
one base tone a material, one shape of shade, one of light, ink where one thing stands in front of another, a line between every two fingers. Each view becomes <name>.json: layers of (colour, closed outlines), 200 px a unit,
in the same axes as skeleton.py, so captain2d.js can fill them and the scenes can hold him by hand or boot. `small` views are for the phone: heavier ink, fewer lines, a wider edge of light."""
import json, math, multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

FROM = {
    "front": ("EASE", 90), "three-quarter": ("TILT", 50), "side": ("EASE", 0), "back": ("EASE", -90), "run": ("RUN", 32), "climb": ("CLIMB", 24), "swing": ("SWING", 32), "celebrate": ("CELEBRATE", 44),
    "ready": ("READY", 32), "coil": ("COIL", 20), "crouch": ("CROUCH", 32), "victor": ("VICTOR", 55), "wall": ("WALL", 20), "hang": ("HANG", 20), "hanglow": ("HANGLOW", 20),
    "soar": ("SOAR", 32), "dangle": ("DANGLE", 32), "danglelow": ("DANGLELOW", 32),
    "above-walk": ("TOPWALK", -90, 86), "above-sack-1": ("TOPLOOT", -90, 86), "above-sack-2": ("TOPLOOT2", -90, 86), "above-sack-3": ("TOPLOOT3", -90, 86, 1), "above-spent": ("TOPSPENT", -90, 86, 1),  # the last two face down the screen, so their light comes from below
}
KIND = [("cloth", "suit"), ("armour", "armour"), ("shellhelm", "helm"), ("heavy", "heavy"), ("vent", "dark"), ("neckseal", "seal"), ("collar", "cape"), ("rimvisor", "dark"), ("inset", "dark"), ("earlight", "cyan"), ("visor", "visor"), ("trim", "gold"), ("clasp", "gold"), ("buckle", "gold"),
        ("bolthelm", "cyan"), ("boltbrow", "cyan"), ("bolt", "bolt"), ("glove", "glove"), ("shoe", "boot"), ("sole", "dark"), ("capebolt", "emblem"), ("capein", "capein"), ("cape", "cape"), ("seam", "seam"), ("slot", "seam"), ("sack", "sack"), ("mouth", "sack"), ("cord", "sack"), ("bar", "gold")]
INK = "#06070C"
TONE = {  # base, shade, light, gleam
    "suit": ("#20242C", "#111419", "#3C434F", None), "armour": ("#2B313B", "#161A20", "#8592A3", "#4F5A68"), "helm": ("#272C35", "#14171D", "#8592A3", "#505B69"), "heavy": ("#39424F", "#1D232B", "#A9B5C4", None),
    "glove": ("#1B1F27", "#0D0F14", "#4A5361", None), "boot": ("#1F242D", "#0F1217", "#66717F", "#39424E"), "seal": ("#2A313B", "#15191F", "#59646F", None), "dark": ("#101319", "#08090D", "#2A2F38", None),
    "gold": ("#FFB92B", "#D27F10", "#FFE48A", None), "cape": ("#FFB225", "#DB8412", "#FFCE57", None), "capein": ("#EE9C1C", "#C06D0E", "#FFBE42", None), "emblem": ("#101116", "#07080B", "#2C2F37", None), "sack": ("#C08A4C", "#8A5A2A", "#E9BE80", None),
}
PALE = {"suit": "#7A8797", "glove": "#8B98A8", "boot": "#98A5B4", "armour": "#B4C1D0", "helm": "#B4C1D0"}
OVER = ["cape", "capein", "emblem", "sack", "suit", "seal", "glove", "boot", "armour", "helm", "heavy", "dark", "gold"]


def kind(n):
    return next((k for p, k in KIND if n.startswith(p)), "heavy")


def one(a):
    """Measures a view once, then draws it at full size and for the phone."""
    out, name = a
    seen = view(name)
    return " ".join([draw(out, name, *seen), draw(out, "small-" + name, *seen)])


def view(name):
    import pickle
    import numpy as np
    import cel, human, poses
    pose, yaw, *el = FROM[name]
    p = {k: v for k, v in getattr(poses, pose).items() if k != "mask"}
    p["novine"] = 1
    keep = os.environ.get("KEEP") and f"{os.environ['KEEP']}/{name}.pkl"  # the measured view, kept while the drawing rules are tuned
    if keep and os.path.exists(keep):
        return pickle.load(open(keep, "rb"))
    parts, J = human.build(p, 1.25)
    parts = {k: v for k, v in parts.items() if not k.startswith(("vine", "leaf", "wall"))}
    A, E = math.radians(yaw), math.radians(el[0] if el else 6)
    eye = np.array([math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E)]); r = np.array([math.cos(A), math.sin(A), 0]); u = np.cross(eye, r)
    PX = 800.0
    if name.startswith("above") and any(k.startswith("sack") for k in parts):  # his sack is top2d.js's own: only its place is kept
        v = np.concatenate([v for k, (v, _) in parts.items() if k.startswith("sack")]); c = (v.max(0) + v.min(0)) / 2
        J["sack"] = np.array([*c, (v.max(0) - v.min(0))[1] / 2])
        parts = {k: v for k, v in parts.items() if kind(k) != "sack" and not k.startswith(("bar", "ingot", "gold"))}
    V = np.concatenate([v[::5] for v, _ in parts.values()])
    box = (V @ r).min() - .06, (V @ r).max() + .06, (V @ u).min() - .06, (V @ u).max() + .06
    a0, a1, b0, b1 = box
    w, h = a1 - a0, b1 - b0
    L3 = np.array([-0.52, 0.72, 0.46] if len(el) < 2 else [0.52, -0.72, 0.46]); L3 /= np.linalg.norm(L3)
    names = cel.to_scene(parts)
    g = cel.gbuffer(eye, u, r * (a0 + a1) / 2 + u * (b0 + b1) / 2, w, h, PX, r * L3[0] + u * L3[1] + eye * L3[2])
    seen = names, {k: g[k] for k in ("id", "p", "n", "lit")}, box, {k: v for k, v in J.items() if isinstance(v, np.ndarray)}, p, (eye, r, u, PX, L3, len(el))
    if keep:
        pickle.dump(seen, open(keep, "wb"))
    return seen


def draw(out, name, names, g, box, J, p, axes):
    import numpy as np
    from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as G
    from skimage.measure import approximate_polygon, find_contours
    from skimage.morphology import remove_small_holes, remove_small_objects
    import human
    small = name.startswith("small-")
    eye, r, u, PX, L3, above = axes
    a0, a1, b0, b1 = box
    ids, P = g["id"], g["p"].astype(np.float64)
    H, W = ids.shape
    if small:  # the finest parts are left out: what lies round them closes over
        tiny = np.isin(ids, [i + 1 for i, n in enumerate(names) if n.startswith(("seam", "slot", "vent"))])
        ids = ids[tuple(edt(tiny, return_distances=False, return_indices=True))]
    solid = ids > 0
    kinds = np.array(["" ] + [kind(n) for n in names], object)
    if above and "capebolt" in names:  # from straight above the cloth is seen too steeply for the printed bolt: the cape is drawn whole and the bolt goes on by hand below
        was = ids == names.index("capebolt") + 1
        ids = np.where(was, names.index("cape") + 1, ids)
    kk = sorted(set(kinds[1:]))
    K = np.array([-1] + [kk.index(k) for k in kinds[1:]])[ids]
    is_ = lambda *q: np.isin(K, [kk.index(k) for k in q if k in kk])
    Z = np.where(solid, P @ eye, -9)
    N = np.stack([g["n"] @ r, g["n"] @ u, g["n"] @ eye], -1)
    N = np.where(solid[..., None], N * np.where(N[..., 2:] < 0, -1, 1), 0)

    # which limb of the suit each point belongs to
    seg = lambda a, b: np.linalg.norm(P - (a + np.clip(((P - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)[..., None] * (b - a)), axis=-1)
    limbs = [np.minimum(seg(J["pel"], J["chs"]) - 0.085, 9)] + [np.minimum(seg(J["sh" + s], J["el" + s]), seg(J["el" + s], J["wr" + s])) for s in "LR"] + [np.minimum(seg(J["hp" + s], J["kn" + s]), seg(J["kn" + s], J["an" + s])) for s in "LR"]
    limb = np.argmin(np.stack(limbs), 0)

    # ink: `strong` where one thing stands before another, `fine` where two parts meet, `finger` between fingers
    strong, fine, finger, fold = (np.zeros((H, W), bool) for _ in range(4))
    capes = is_("cape", "capein", "emblem")
    F = np.full((H, W), -1)
    for s in "LR":
        m = np.isin(ids, [i + 1 for i, n in enumerate(names) if n == "glove" + s])
        if m.any():
            F[m] = human.fingers(P[m], J["wr" + s], J["Rhand" + s], s, p["hand" + s].get("shape", "fist"))
    for dy, dx in ((0, 1), (1, 0)):
        A_, B_ = (slice(0, H - dy), slice(0, W - dx)), (slice(dy, H), slice(dx, W))
        both = solid[A_] & solid[B_]
        jump = np.abs(Z[A_] - Z[B_])
        part = ids[A_] != ids[B_]
        cc = capes[A_] & capes[B_]
        e = both & ~cc & ((part & (jump > 0.020)) | (~part & (jump > 0.022)))
        strong[A_] |= e
        fine[A_] |= both & ~cc & part & (jump <= 0.020) & ~(is_("seam")[A_] | is_("seam")[B_])
        fold[A_] |= both & cc & (jump > 0.016) & ~(is_("emblem")[A_] ^ is_("emblem")[B_])
        ff = both & (F[A_] >= 1) & (F[B_] >= 1) & (F[A_] != F[B_])
        finger[A_] |= ff
    if above and "capebolt" in names:
        fold &= ~((edt(was) < 9) & (edt(~was) < 9))
    strong, fine = remove_small_objects(strong, 26, connectivity=2), remove_small_objects(fine, 20, connectivity=2)
    line = lambda m, wd: (edt(~m) < wd / 2) if m.any() else np.zeros((H, W), bool)
    q = 1.75 if small else 1.0
    out_w, in_w, fin_w, fing_w = 11.0 * q, 9.0 * (1.35 if small else 1), 5.6 * (1.25 if small else 1), 5.2 * (1.2 if small else 1)

    layers = []

    def shapes(m, sigma, area=60, tol=0.45):
        m = np.pad(m, 12).astype(np.float32)
        f = G(m, sigma) if sigma else m
        O = []
        for c in find_contours(f, 0.5):
            x, y = c[:, 1], c[:, 0]
            if abs(np.dot(x[:-1], y[1:]) - np.dot(x[1:], y[:-1])) / 2 < area:
                continue
            c = approximate_polygon(c, tol)
            if len(c) > 3:
                O.append([[round(float((q_[1] - 12) / PX + a0) * 200, 2), round(float(-(b1 - (q_[0] - 12) / PX)) * 200, 2)] for q_ in c[:-1]])
        return O

    def lay(col, m, sigma=1.6, area=60, **k):
        s_ = shapes(m, sigma, area)
        if s_:
            layers.append(dict(c=col, p=s_, **k))

    whole = remove_small_holes(remove_small_objects(solid, 200), 60)
    lay(INK, edt(~whole) < out_w, 2.4)
    nn = lambda m, sig: G(np.where(m[..., None], N, 0), (sig, sig, 0)) / (G(m.astype(float), sig)[..., None] + 1e-6)
    lit = g["lit"]

    def crescent(m, wd, ang=(-0.55, -0.83)):
        """The strip of a shape along the side that faces the light."""
        k_ = -1 if L3[0] > 0 else 1
        t = np.roll(m, (-int(round(ang[1] * wd)) * k_, -int(round(ang[0] * wd)) * k_), (0, 1))  # there is empty paper all round, so nothing wraps
        return m & ~t

    for k in OVER:
        if k not in kk:
            continue
        m = is_(k)
        base, sh, li, gl = TONE[k]
        fat = (edt(~m) < 2.2) & whole
        lay(base, fat, 1.6)
        cape = k in ("cape", "capein", "emblem")
        s_ = nn(capes if cape else m, 9 if cape else 15 if k == "suit" else 6)
        s_ /= np.linalg.norm(s_, axis=-1, keepdims=True) + 1e-6
        d = s_ @ L3
        cast = G(np.where(solid, (lit < 0.02) & (d > 0.1), 0).astype(float), 7) > 0.55
        thr = {"emblem": 0.1, "suit": 0.10, "gold": 0.0, "sack": 0.35, "glove": 0.12}.get(k, 0.06)
        hill = d - G(np.where(capes, d, 0), 42) / (G(capes.astype(float), 42) + 1e-6) if cape else d
        dark = m & (((hill < -0.045) | (d < 0.05) if cape else d < thr) | (cast & (k not in ("gold", "dark", "seal"))))
        lay(sh, dark & fat, 4.5 if not cape else 4, 380 if k != "gold" else 80)
        if gl and not small:
            hv = L3 + [0, 0, 1]; hv /= np.linalg.norm(hv)
            lay(gl, m & (edt(m) > 6) & (s_ @ hv > 0.955) & ~dark, 3.5, 420)
        # the lit edge: one strip a thing, so an arm keeps its own edge before the chest
        if k == "suit":
            groups = [m & (limb == i) for i in range(5)]
        else:
            groups = [m & (ids == i) for i in np.unique(ids[m])]
        if k == "emblem":
            continue
        wd = {"cape": 5, "capein": 5, "gold": 4.5, "suit": 6, "dark": 0}.get(k, 7.5) * (1.9 if small and k in PALE else 1)
        rim = np.zeros((H, W), bool)
        for gm in groups:
            if gm.sum() > 260:
                rim |= crescent(gm, wd)
        if k == "suit":  # not across a limb's own root, only where it ends in ink
            rim &= edt(~(strong | ~whole)) < wd + 8
        if cape:
            rim |= m & (hill > 0.10)
        if wd:
            lay(PALE.get(k, li) if small else li, rim & (d > 0.12), 1.7, 70)
        if k == "cape" and above:
            yy, xx = np.nonzero(m)
            top, hem = np.nonzero(is_("helm"))[0].max(), yy.max()
            mid = np.median(xx[(yy > top) & (yy < hem)])
            size, cy = 0.84 * (hem - top) / 0.30, top + 0.45 * (hem - top)
            at = lambda x, y: [round(float((mid - x * size) / PX + a0) * 200, 2), round(float(-(b1 - (cy - y * size) / PX)) * 200, 2)]
            layers.append(dict(c=TONE["emblem"][0], p=[[at(x, y) for x, y in human.BOLT]]))
    if "visor" in kk:
        m = is_("visor")
        yy, xx = np.nonzero(m)
        if len(yy) > 400:
            x0, x1, y0, y1 = xx.min(), xx.max(), yy.min(), yy.max()
            Y, X = np.mgrid[0:H, 0:W]
            fat = edt(~m) < 2
            lay("#35E6FF", fat, 1.6, glow="#22D6FF", blur=30 if small else 26)
            lay("#19B6EA", m & ((Y - y0) < 0.24 * (y1 - y0)), 2)
            lay("#7BF2FF", m & ((Y - y0) > 0.66 * (y1 - y0)), 2)
            t = (X - x0 + 0.42 * (Y - y0)) / max(1, x1 - x0)
            if not above:
                lay("#D8FCFF", m & (edt(m) > 4) & (((t > 0.34) & (t < 0.46)) | ((t > 0.51) & (t < 0.555))), 1.2)
    # the lines
    if not small and "seam" in kk:
        lay(INK, is_("seam"), 1.0, 20)
    lay("#6E3C06", line(fold, in_w * 0.62) & capes, 1.5, 40)
    lay(INK, line(strong, in_w) & whole, 1.8, 40)
    lay(INK, line(fine, fin_w) & whole, 1.4, 40)
    lay(INK, line(finger, fing_w) & (F >= 0), 1.1, 16)
    if "gold" in kk:  # the trim keeps its colour over the ink beside it
        m = is_("gold"); fat = edt(~m) < 1.6
        lay("#FFB92B", fat, 1.3, 24); lay("#FFE48A", crescent(m, 4.5), 1.2, 30)
    if "bolt" in kk:
        m = is_("bolt")
        lay("#3A1C04", edt(~m) < 5 * q, 1.2)
        lay("#FFC22E", edt(~m) < (2.5 if small else 0.7), 0.9, glow="#FFB21E", blur=22)
        lay("#FFF3B8", edt(m) > 7, 1.0, 30)
    if "cyan" in kk:
        lay("#35E6FF", is_("cyan"), 0.9, 12, glow="#22D6FF", blur=9)
    layers.append(dict(chs=[round(float(J["chs"] @ r) * 200, 1), round(float(-(J["chs"] @ u)) * 200, 1)]))
    if "sack" in J:
        q_ = J["sack"]; layers.append(dict(sack=[round(float(q_[:3] @ r) * 200, 1), round(float(-(q_[:3] @ u)) * 200, 1), round(float(q_[3]) * 200, 1)]))
    json.dump(layers, open(f"{out}/{name}.json", "w"), separators=(",", ":"))
    return f"{name} {W}x{H} {len(layers)} layers {os.path.getsize(f'{out}/{name}.json') // 1024} KB"


if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(FROM)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as pool:
        for r in pool.imap_unordered(one, [(out, n) for n in names]):
            print("DRAWN", r, flush=True)
