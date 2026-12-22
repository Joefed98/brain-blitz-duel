"""python -I ptero.py <out dir> [name …]: the pterodactyl, modelled and inked with the Captain's own tools (captain-joulz/source), 170 px a unit; it is about 5 units from tip to tip."""
import fcntl, json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../captain-joulz/source"))
import captain as C, cel
from captain import ell, cone, smin, smax, mesh, frame, rot, norm

V = lambda *a: np.array(a, float)
HEX = cel.HEX
P4 = lambda *c: tuple(HEX(x) for x in c)
cel.MATS.update(hide="hide", web="web", webin="webin", bone="hide", horn="horn", tooth="tooth", mouth="mouth", tongue="tongue", eye="eye", pupil="ink", claw="claw", ridgeb="crest")
cel.PAL.update(
    hide=P4("#12391F", "#2F7A34", "#86CF52", "#04130A"), web=P4("#1A6038", "#2F8F46", "#6CC658", "#04130A"), webin=P4("#1F6E3E", "#3BA04C", "#86D662", "#04130A"),
    horn=P4("#6A4A1C", "#C6943C", "#FFE09A", "#1C0F04"), tooth=P4("#A79C82", "#F6F0DC", "#FFFFFF", "#1C0F04"), mouth=P4("#3C0610", "#8E1220", "#D23A34", "#180206"),
    tongue=P4("#8E1C2C", "#E2504C", "#FF9A84", "#2A0408"), eye=P4("#FFC400", "#FFE14A", "#FFF9C0", "#1C0F04"), claw=P4("#1A1712", "#3E382C", "#9A8E70", "#050402"), crest=P4("#5E2408", "#C8521A", "#FFA04A", "#1C0A02"))
I = np.eye(3)

def curve(p, n):
    p = np.asarray(p, float)
    q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    for t in np.linspace(0, len(p) - 1.0001, n):
        i = int(t); u = t - i; a, b, c, d = q[i : i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u**3))
    return np.array(out)

def wing(sy, lift, sweep):
    """The arm, the long finger, the struts and the skin between them."""
    sh, el = V(0.18, sy * 0.15, 0.10), V(0.02, sy * 0.78, 0.10 + 0.42 * lift)
    wr, tip = V(0.40 + sweep, sy * 1.34, 0.12 + 0.78 * lift), V(-0.75 + sweep, sy * 2.75, 0.10 + 0.80 * lift)
    lead = np.concatenate([curve([sh, el, wr], 40), curve([wr, wr + (tip - wr) * 0.5 + V(0.12, 0, 0.10), tip], 61)[1:]])
    ends = [V(-0.95, sy * 0.16, -0.02), V(-1.10, sy * 0.80, -0.06 + 0.30 * lift), V(-1.05, sy * 1.45, -0.02 + 0.52 * lift), V(-0.98 + sweep * 0.5, sy * 2.05, 0.04 + 0.66 * lift), tip]
    trail = []
    for a, b in zip(ends[:-1], ends[1:]):  # scalloped between the struts
        for t in np.linspace(0, 1, 25, endpoint=False):
            trail.append(a + (b - a) * t + V(0.30, 0, 0.05) * math.sin(math.pi * t) * (1 - 0.35 * (b is tip)))
    trail = np.array(trail + [tip])
    m = 25
    G = []
    for i in range(len(lead)):
        s = i / (len(lead) - 1)
        q = trail[min(len(trail) - 1, int(round(s * (len(trail) - 1))))]
        row = [lead[i] + (q - lead[i]) * (j / (m - 1)) + V(0, 0, 0.13) * math.sin(math.pi * j / (m - 1)) * (1 - s) for j in range(m)]
        G.append(row)
    G = np.array(G)
    nrm = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True) + 1e-9
    nrm *= np.sign(nrm[..., 2:3]) + (nrm[..., 2:3] == 0)
    n, _ = G.shape[:2]
    F = []
    for i in range(n - 1):
        for j in range(m - 1):
            a, b, c, d = i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j
            F += [(a, b, c), (a, c, d)]
    F = np.array(F)
    out = {"web": ((G + nrm * 0.008).reshape(-1, 3), F), "webin": ((G - nrm * 0.008).reshape(-1, 3), F)}
    def bones(P):
        d = smin(cone(P, sh, el, 0.105, 0.070), cone(P, el, wr, 0.072, 0.055), 0.04)
        pts = curve([wr, wr + (tip - wr) * 0.5 + V(0.12, 0, 0.10), tip], 9)
        for k in range(8):
            d = smin(d, cone(P, pts[k], pts[k + 1], 0.052 - 0.005 * k, 0.047 - 0.005 * k), 0.012)
        return d
    A = np.vstack([lead])
    out["bone"] = mesh(bones, A.min(0) - 0.16, A.max(0) + 0.16, 0.016)
    def struts(P):
        d = 9.0
        for e in ends[1:4]:
            mid = (wr + e) / 2 + V(0, 0, 0.09)
            d = np.minimum(d, np.minimum(cone(P, wr, mid, 0.030, 0.022), cone(P, mid, e, 0.022, 0.010)))
        return d
    A = np.vstack([wr[None], ends[1:4]])
    out["bonestrut"] = mesh(struts, A.min(0) - 0.12, A.max(0) + 0.16, 0.012)
    def claw(P):
        return np.minimum(np.minimum(*[cone(P, wr + V(0.03, 0, 0.02), wr + V(0.17, sy * o, -0.02), 0.030, 0.012) for o in (-0.05, 0.04)]), np.minimum(*[cone(P, wr + V(0.17, sy * o, -0.02), wr + V(0.21, sy * o, -0.12), 0.013, 0.002) for o in (-0.05, 0.04)]))
    out["claw"] = mesh(claw, wr - 0.2, wr + 0.28, 0.008)
    return out

def beast(lift=(0.9, 0.9), sweep=0.0, jaw=34, neck=(0.62, 0.30), talons=True):
    out, J = {}, {}
    for s, sy, l in (("L", 1, lift[0]), ("R", -1, lift[1])):
        out.update({k + s: v for k, v in wing(sy, l, sweep).items()})
    hd = V(0.30 + neck[0], 0, 0.12 + neck[1])
    Rh = rot(0, 6, 0)
    def body(P):
        d = ell(P, V(0, 0, 0), rot(0, -8, 0), (0.56, 0.23, 0.24))
        d = smin(d, ell(P, V(0.24, 0, 0.02), I, (0.28, 0.25, 0.25)), 0.08)
        d = smin(d, cone(P, V(-0.40, 0, 0), V(-0.98, 0, -0.02), 0.15, 0.035), 0.08)
        d = smin(d, cone(P, V(0.36, 0, 0.08), V(0.36, 0, 0.08) + (hd - V(0.36, 0, 0.08)) * 0.55 + V(0, 0, -0.05), 0.17, 0.115), 0.08)
        d = smin(d, cone(P, V(0.36, 0, 0.08) + (hd - V(0.36, 0, 0.08)) * 0.55 + V(0, 0, -0.05), hd, 0.115, 0.115), 0.05)
        d = smin(d, ell(P, hd, Rh, (0.20, 0.125, 0.135)), 0.06)
        for sy in (1, -1):  # a heavy brow over each eye
            d = smin(d, cone(P, hd + Rh @ V(-0.02, sy * 0.105, 0.105), hd + Rh @ V(0.20, sy * 0.065, 0.055), 0.036, 0.024), 0.02)
        return d
    out["hide"] = mesh(body, V(-1.1, -0.4, -0.4), V(1.35, 0.4, 0.8), 0.014)
    up_, dn = Rh, rot(0, jaw, 0)
    def beak(P):
        a = cone(P, hd + up_ @ V(0.10, 0, 0.02), hd + up_ @ V(0.92, 0, -0.02), 0.098, 0.012)
        hook = cone(P, hd + up_ @ V(0.84, 0, -0.01), hd + up_ @ V(0.94, 0, -0.10), 0.026, 0.004)
        a = smin(a, hook, 0.02)
        q = (P - hd) @ up_
        return smax(a, -(q[..., 2] + 0.030 - 0.02 * q[..., 0]), 0.012)
    out["horn"] = mesh(beak, hd - V(0.05, 0.2, 0.35), hd + V(1.05, 0.2, 0.3), 0.010)
    hj = hd + Rh @ V(0.02, 0, -0.055)
    def low(P):
        a = cone(P, hj, hj + dn @ V(0.86, 0, 0), 0.084, 0.012)
        q = (P - hj) @ dn
        return smax(a, q[..., 2] - 0.006, 0.012)
    out["hornlow"] = mesh(low, hj - V(0.12, 0.2, 0.75), hj + V(0.95, 0.2, 0.15), 0.010)
    def maw(P):
        return np.minimum(cone(P, hd + up_ @ V(0.02, 0, -0.03), hd + up_ @ V(0.66, 0, -0.045), 0.072, 0.012), cone(P, hj + dn @ V(0, 0, 0.0), hj + dn @ V(0.62, 0, 0.004), 0.070, 0.014))
    out["mouth"] = mesh(maw, hj - V(0.12, 0.2, 0.65), hj + V(0.8, 0.2, 0.25), 0.010)
    def throat(P):
        q = (P - hd - V(0.02, 0, -0.06)) 
        d = ell(P, hj + rot(0, jaw * 0.5, 0) @ V(0.06, 0, 0.0), rot(0, jaw * 0.5, 0), (0.17, 0.070, 0.10))
        return d
    out["mouthback"] = mesh(throat, hj - 0.3, hj + 0.35, 0.010)
    tg = lambda P: smin(cone(P, hj + dn @ V(0.08, 0, 0.05), hj + dn @ V(0.36, 0, 0.09), 0.036, 0.030), cone(P, hj + dn @ V(0.36, 0, 0.09), hj + dn @ V(0.56, 0, 0.16), 0.030, 0.008), 0.02)
    out["tongue"] = mesh(tg, hj - V(0.1, 0.1, 0.5), hj + V(0.7, 0.1, 0.3), 0.008)
    def teeth(P):
        d = 9.0
        for i in range(9):
            t = 0.20 + i * 0.075; w = 0.082 * (1 - t / 1.0) + 0.004; L = (0.085 if i % 2 else 0.055) * (1 - 0.35 * t)
            for sy in (1, -1):
                a = hd + up_ @ V(t, sy * w, -0.022); d = np.minimum(d, cone(P, a, a + up_ @ V(0.012, 0, -L), 0.017, 0.001))
                b = hj + dn @ V(t * 0.94, sy * w * 0.9, 0.0); d = np.minimum(d, cone(P, b, b + dn @ V(0.012, 0, L), 0.016, 0.001))
        return d
    out["tooth"] = mesh(teeth, hj - V(0.05, 0.2, 0.62), hj + V(0.95, 0.2, 0.25), 0.007)
    def crest(P):
        q = (P - hd) @ Rh
        a = cone(P, hd + Rh @ V(-0.02, 0, 0.09), hd + Rh @ V(-0.66, 0, 0.34), 0.085, 0.010)
        return smax(a, np.abs(q[..., 1]) - 0.030, 0.012)
    out["ridgeb"] = mesh(crest, hd - V(0.8, 0.12, 0.1), hd + V(0.15, 0.12, 0.6), 0.010)
    for s, sy in (("L", 1), ("R", -1)):
        c = hd + Rh @ V(0.095, sy * 0.092, 0.040)
        out["eye" + s] = mesh(lambda P: ell(P, c, I, (0.040, 0.030, 0.034)), c - 0.07, c + 0.07, 0.005)
        k = c + V(0.012, sy * 0.022, 0)
        out["pupil" + s] = mesh(lambda P: ell(P, k, I, (0.009, 0.014, 0.030)), k - 0.05, k + 0.05, 0.004)
        hp, kn, an = V(-0.30, sy * 0.14, -0.12), V(0.02, sy * 0.22, -0.40), V(-0.14, sy * 0.20, -0.70)
        if not talons:
            kn, an = V(-0.62, sy * 0.16, -0.16), V(-0.98, sy * 0.15, -0.10)
        out["hideleg" + s] = mesh(lambda P: smin(cone(P, hp, kn, 0.105, 0.055), cone(P, kn, an, 0.056, 0.034), 0.04), np.minimum(np.minimum(hp, kn), an) - 0.15, np.maximum(np.maximum(hp, kn), an) + 0.15, 0.012)
        toes = [V(0.20, o, -0.06) for o in (-0.09, 0, 0.09)] + [V(-0.11, 0, -0.05)]
        if not talons:
            toes = [V(-0.16, o, -0.03) for o in (-0.06, 0, 0.06)]
        out["hidetoe" + s] = mesh(lambda P: np.minimum.reduce([cone(P, an, an + t, 0.034, 0.022) for t in toes]), an - 0.3, an + 0.3, 0.010)
        out["clawfoot" + s] = mesh(lambda P: np.minimum.reduce([np.minimum(cone(P, an + t * 0.96, an + t * 1.35 + V(0, 0, -0.02), 0.022, 0.014), cone(P, an + t * 1.35 + V(0, 0, -0.02), an + t * 1.42 + V(0, 0, -0.11), 0.014, 0.001)) for t in toes]), an - 0.42, an + 0.42, 0.008)
    J.update(Rh=Rh, hed=hd, pel=V(0, 0, 0), beak=hd + up_ @ V(0.9, 0, 0))
    return {k: v for k, v in out.items() if v is not None}, J

LIST = {"ptero-hunt": (dict(lift=(0.62, 0.72), jaw=38), 58, -8, 0), "ptero-glide": (dict(lift=(0.42, 0.55), jaw=24, talons=False, neck=(0.70, 0.18)), 50, -20, 0), "ptero-dive": (dict(lift=(1.25, 1.1), jaw=40, sweep=-0.15), 52, -4, -10)}

def one(a):
    out, n, fine = a
    kw, yaw, elev, roll = LIST[n]
    parts, J = beast(**kw)
    im = cel.draw(parts, J, yaw=yaw, elev=elev, roll=roll, px=170, ss=3, look={"ink": 0.020, "inner": 0.0085, "rimw": 0.030, "rim": "#E9FFC0", "rimk": 0.85, "rim2": 0.35, "glow": 0, "far": 0.42, "light": 1.05})
    im.save(f"{out}/{n}.png", optimize=True)
    c, w, h = cel.draw.frame
    A, E = math.radians(yaw), math.radians(elev)
    eye = V(math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E)); r = V(math.cos(A), math.sin(A), 0); u = np.cross(eye, r)
    to = lambda q: [round(float((q - c) @ r + w / 2) * 170, 1), round(float(h / 2 - (q - c) @ u) * 170, 1)]
    return n, {"size": list(im.size), "eye": to(J["hed"]), "beak": to(J["beak"]), "body": to(J["pel"])}

if __name__ == "__main__":
    out = sys.argv[1]
    for n in sys.argv[2:] or list(LIST):
        n, at = one((out, n, 1))
        with open(f"{out}/anchors.json", "r+") as f:  # several may run at once
            fcntl.flock(f, fcntl.LOCK_EX)
            A = json.load(f); A[n] = at
            f.seek(0); f.truncate(); json.dump(A, f, indent=0)
        print("POSE", n, flush=True)
