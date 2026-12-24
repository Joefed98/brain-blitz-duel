"""python -I game_sprites.py <out dir> [names]: the pictures the 2D game screens stand in their scenes, 200 px a unit (he stands 400 px),
and anchors.json: where his hands, boots, bolt and visor fall in each picture. Moon Climb and Grappler see him from the side, Night Shift from above."""
import json, math, multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

LOOK = {"ink": 0.0165, "inner": 0.006, "rimw": 0.030, "light": 1.30, "rim2": 0.72, "glow": 1.1}
UP = 52
LIST = {
    # Moon Climb
    "coil": ("COIL", 20, 6), "wall": ("WALL", 20, 6), "ride": ("RIDE", 32, 6), "hang": ("HANG", 20, 6), "ready": ("READY", 32, 6), "victor": ("VICTOR", 55, 6),
    "hanglow": ("HANGLOW", 20, 6), "spring": ("SPRING", 36, 6), "fly": ("FLY", 32, 6), "tumble": ("TUMBLE", 36, 6), "climb": ("CLIMB", 24, 6), "celebrate": ("CELEBRATE", 44, 6), "crouch": ("CROUCH", 32, 6),
    # Grappler
    "swing": ("SWING", 32, 6), "backswing": ("BACKSWING", 32, 6), "tunnel": ("TUNNEL", 32, 6), "soar": ("SOAR", 32, 6), "dangle": ("DANGLE", 32, 6), "danglelow": ("DANGLELOW", 32, 6), "run": ("RUN", 32, 6),
    # Night Shift, from above
    "up-sneak-e": ("SNEAK", 12, UP), "up-sneak-s": ("SNEAK", 78, UP), "up-sneak-n": ("SNEAK", -70, UP), "up-loot1-e": ("LOOT1", 12, UP), "up-loot2-e": ("LOOT2", 12, UP), "up-loot3-e": ("LOOT3", 12, UP),
    "up-loot1-s": ("LOOT1", 70, UP), "up-loot2-s": ("LOOT2", 70, UP), "up-loot3-s": ("LOOT3", 70, UP), "up-loot1-n": ("LOOT1", -60, UP), "up-caught": ("CAUGHT", 62, UP), "up-spent": ("SPENT3", 60, UP),
    "guard-e": ("GUARDWALK", 10, UP), "guard-s": ("GUARDWALK", 82, UP), "guard-n": ("GUARDWALK", -74, UP), "sentry-e": ("GUARDSTAND", 10, UP), "sentry-s": ("GUARDSTAND", 82, UP), "sentry-n": ("GUARDSTAND", -74, UP),
    "guard-alert": ("GUARDPOINT", 28, UP),
    # Night Shift as it is today, from straight above
    "top-loot1-n": ("TOPLOOT", -90, 84), "top-guard-e": ("TOPGUARD", 0, 84),
}

def guard(pose):
    """A bank guard on the Captain's own frame: blue shirt, dark trousers and tie, peaked cap, torch."""
    import numpy as np
    import captain as C, cel, hero
    V, HEX = C.V if hasattr(C, "V") else (lambda *a: np.array(a, float)), cel.HEX
    cel.MATS.update(face="skin", hat="hat", peak="dark", bandhat="gold", badge="gold", torch="steel2", lens="lens", tie="dark", leg="trousers", vest="vest")
    P4 = lambda *c: tuple(HEX(x) for x in c)
    cel.PAL.update(skin=P4("#B9764C", "#E7A877", "#FFD3A6", "#3A1C0E"), hat=P4("#101C42", "#1F3568", "#4A6BB4", "#060B1F"), trousers=P4("#0E1836", "#1C2C5A", "#35508F", "#060B1F"),
                   steel2=P4("#4A5160", "#9AA5B8", "#E6EDF8", "#0A0C12"), lens=P4("#FFE9A8", "#FFF6D6", "#FFFFFF", "#4A2306"), vest=P4("#1B2C60", "#34549F", "#6B8FDC", "#060B1F"))
    cel.PAL["under"] = P4("#22407C", "#3E6BBD", "#7DA4EA", "#081026")
    cel.PAL["glove"] = P4("#0B0C10", "#22252C", "#4A505C", "#030406")
    parts, J = hero.build(pose, 1.3, cape=False)
    keep = ("under", "glove", "shoe", "sole", "belt", "buckle", "pouch", "platethigh", "plateshin")
    parts = {k: v for k, v in parts.items() if k.startswith(keep) and not k.startswith(("platethigh", "plateshin"))}
    parts["tiebelt"] = parts.pop("belt")
    v, fc = parts["under"][0], parts["under"][1]  # dark trousers from the belt down
    low = (v[fc].mean(1) - J["pel"]) @ J["Rp"][:, 2] < 0.05
    parts["under"], parts["leg"] = (v, fc[~low]), (v, fc[low])
    Rh, hc, Rc = J["Rh"], J["hed"], J["Rc"]
    f = 0.005
    m = lambda fn, c, r, st=f: C.mesh(fn, np.asarray(c) - r, np.asarray(c) + r, st)
    out = {}
    out["face"] = m(lambda P: C.smin(C.ell(P, hc + Rh @ np.array([0.0, 0, -0.01]), Rh, (0.105, 0.088, 0.125)), C.ell(P, hc + Rh @ np.array([0.10, 0, -0.03]), Rh, (0.022, 0.018, 0.024)), 0.02), hc, 0.22)
    top = hc + Rh @ np.array([-0.01, 0, 0.085])
    out["hat"] = m(lambda P: C.smin(C.ell(P, top + Rh @ np.array([-0.005, 0, 0.045]), Rh, (0.160, 0.150, 0.045)), C.ell(P, top, Rh, (0.120, 0.108, 0.060)), 0.03), top, 0.24)
    pk = top + Rh @ np.array([0.130, 0, -0.010])
    out["peak"] = m(lambda P: C.ell(P, pk, Rh @ C.rot(0, 14, 0), (0.105, 0.100, 0.014)), pk, 0.16)
    out["bandhat"] = m(lambda P: np.maximum(C.ell(P, top + Rh @ np.array([0, 0, 0.004]), Rh, (0.126, 0.114, 0.070)), np.abs((P - top) @ Rh[:, 2] - 0.006) - 0.012), top, 0.2)
    bd = top + Rh @ np.array([0.118, 0, 0.030])
    out["badge"] = m(lambda P: C.ell(P, bd, Rh, (0.018, 0.026, 0.028)), bd, 0.06, 0.003)
    cb = J["chs"] + Rc @ np.array([0.125, 0.075, 0.06])
    out["badgechest"] = m(lambda P: C.ell(P, cb, Rc, (0.020, 0.028, 0.032)), cb, 0.06, 0.003)
    # the torch, in the right fist
    s = "R"
    R = J["Rhand" + s]
    d = np.array(pose.get("torch", (1, 0, -0.12)), float); d /= np.linalg.norm(d)
    g = J["wr" + s] + R[:, 0] * 0.066
    a, b, e = g - d * 0.10, g + d * 0.15, g + d * 0.235
    out["torch"] = C.mesh(lambda P: C.smin(C.cone(P, a, b, 0.024, 0.026), C.cone(P, b, e, 0.030, 0.050), 0.01), np.minimum(a, e) - 0.07, np.maximum(a, e) + 0.07, 0.004)
    l = e + d * 0.038
    out["lens"] = m(lambda P: C.ell(P, l, C.frame(d, (0, 0, 1)), (0.020, 0.044, 0.044)), l, 0.07, 0.0035)
    parts.update({k: v for k, v in out.items() if v is not None})
    J["torch"] = l
    return parts, J

def one(a):
    import numpy as np
    import cel, human, poses
    out, name = a
    pose, yaw, elev = LIST[name]
    p = dict(getattr(poses, pose)); is_guard = "GUARD" in pose
    p["novine"] = 1
    parts, J = guard(p) if is_guard else human.build(p, 1.2)
    parts = {k: v for k, v in parts.items() if not k.startswith(("seam", "slot"))}
    look = dict(LOOK, ink=0.020, inner=0.0065) if elev > 30 else LOOK
    if is_guard:
        look["light"] = 1.08
    PX = 200
    im = cel.draw(parts, J, yaw=yaw, elev=elev, px=PX, ss=4, look=look)
    im.save(f"{out}/{name}.png", optimize=True)
    c, w, h = cel.draw.frame
    A, E = math.radians(yaw), math.radians(elev)
    eye = np.array([math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E)])
    r = np.array([math.cos(A), math.sin(A), 0]); u = np.cross(eye, r)
    to = lambda q: [round(float((q - c) @ r + w / 2) * PX, 1), round(float(h / 2 - (q - c) @ u) * PX, 1)]
    grip = lambda s: J["wr" + s] + J["Rhand" + s][:, 0] * 0.066
    at = {"size": list(im.size), "handL": to(grip("L")), "handR": to(grip("R")), "bootL": to(J["anL"] - np.array([0, 0, 0.10])), "bootR": to(J["anR"] - np.array([0, 0, 0.10])), "chest": to(J["chs"]), "head": to(J["hed"]), "hip": to(J["pel"]),
          "ground": to(np.array([J["pel"][0], J["pel"][1], 0.0]))}
    if "torch" in J:
        at["torch"] = to(J["torch"])
    return name, at

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    f = f"{out}/anchors.json"
    all_ = json.load(open(f)) if os.path.exists(f) else {}
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as p:
        for n, at in p.imap(one, [(out, n) for n in names]):
            all_[n] = at
            print(n, flush=True)
            json.dump(all_, open(f, "w"), indent=0)
