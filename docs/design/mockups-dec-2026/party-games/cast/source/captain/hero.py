"""
Captain Joulz, the soldier (round 2, Dec 2026): an adult, about seven heads tall, in armour plates over a navy suit.

The frame, the poses' language and the fields are captain.py's (round 1). adult() carries a round 1 pose over to his
longer limbs; build() makes every part of him. x forward, y his left, z up, the ground at z = 0, about 2.0 tall.
"""
import math

import numpy as np

import captain as C
from captain import V, bounds, box, cone, ell, emblem_mesh, frame, hand, ik, norm, poly2, rot, smax, smin

THIGH, SHIN, UPPER, FORE = 0.462, 0.446, 0.325, 0.300
K, ARM, ANK = 1.34, 0.625 / 0.49, 0.108
HX, HY, HZ = 0.156, 0.124, 0.146  # the helmet's half depth, width, height
BOLT = [(0.036, 0.150), (-0.084, -0.018), (-0.016, -0.018), (-0.052, -0.158), (0.086, 0.036), (0.018, 0.036), (0.082, 0.150)]


class Part(tuple):
    """(vertices, faces), with the surface's true normals in .n and its field in .f, so the drawing can ask for the normal at any pixel."""


def mesh(field, lo, hi, step):
    m = C.mesh(field, lo, hi, step)
    if m is None:
        return None
    out = Part(m)
    out.f = field
    out.n = grad(field, m[0])
    return out


def grad(field, v, e=0.0014):
    n = np.stack([field(v + d) - field(v - d) for d in np.eye(3) * e], -1)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)


def up_(z):
    return ANK + (z - ANK) * K


def joints(p):
    J = {}
    J["Rp"], J["Rc"], J["Rh"] = rot(*p["pelvis"][1]), rot(*p["chest"]), rot(*p["head"])
    J["pel"] = V(*p["pelvis"][0])
    mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2])
    J["wst"] = J["pel"] + J["Rp"][:, 2] * 0.155
    J["chs"] = J["wst"] + (mid * 0.105 + J["Rc"][:, 2] * 0.125)
    J["nck"] = J["chs"] + J["Rc"] @ V(0.0, 0, 0.225)
    J["hed"] = J["nck"] + norm(J["Rc"][:, 2] * 0.5 + J["Rh"][:, 2] * 0.5) * 0.038 + J["Rh"] @ V(0.030, 0, 0.128)
    for s, sy in (("L", 1), ("R", -1)):
        g = p.get("shrug" + s, (0, 0))
        J["sh" + s] = J["chs"] + J["Rc"] @ V(-0.012 + g[0], sy * 0.238, 0.135 + g[1])
        J["hp" + s] = J["pel"] + J["Rp"] @ V(0, sy * 0.098, -0.040)
        h, f = p["hand" + s], p["foot" + s]
        J["el" + s], J["wr" + s] = ik(J["sh" + s], V(*h["at"]), UPPER, FORE, h["pole"])
        J["kn" + s], J["an" + s] = ik(J["hp" + s], V(*f["at"]), THIGH, SHIN, f.get("pole", (1, sy * 0.08, 0.1)))
        J["Rhand" + s] = frame(h.get("dir", norm(J["wr" + s] - J["el" + s])), h.get("up", (0, 0, 1)))
        J["Rfoot" + s] = frame(f.get("dir", (1, 0, 0)), f.get("up", (0, 0, 1)))
    return J


def adult(p):
    """A round 1 pose on his longer limbs: hips, feet and cape by the leg's scale, hands by the arm's, from the shoulder."""
    if p.get("adult"):
        return p
    q = dict(p, adult=True)
    (x, y, z), a = p["pelvis"]
    q["pelvis"] = ((x * K, y, up_(z)), a)
    for s in "LR":
        f = dict(p["foot" + s])
        f["at"] = (f["at"][0] * K, f["at"][1] * 1.25, up_(f["at"][2]))
        q["foot" + s] = f
    old, new = C.joints(p), joints(dict(q, handL=p["handL"], handR=p["handR"]))
    for s in "LR":
        h = dict(p["hand" + s])
        h["at"] = (h["at"][0] * K, h["at"][1], up_(h["at"][2])) if h.get("hold") else tuple(new["sh" + s] + (V(*h["at"]) - old["sh" + s]) * ARM)
        q["hand" + s] = h
    if p.get("cape"):
        c = dict(p["cape"])
        c["pts"] = [(a * K - 0.02, b, up_(d)) for a, b, d in c["pts"]]
        c["width"], c["amp"] = c.get("width", 0.36) * 1.22, c.get("amp", 0.045) * 1.15
        q["cape"] = c
    if p.get("vine"):
        vn = [(a * K, b, up_(c)) for a, b, c in p["vine"]]
        J = joints(q)  # the vine runs through his upper fist
        g = J["wrL"] + J["RhandL"][:, 0] * 0.066
        zs = sorted(vn, key=lambda v: v[2])
        dx = g[0] - np.interp(g[2], [v[2] for v in zs], [v[0] for v in zs])
        vn = [(a + dx, b + g[1], c) for a, b, c in vn]
        q["vine"] = [(2 * vn[0][0] - vn[1][0], vn[0][1], 2 * vn[0][2] - vn[1][2])] + vn if vn[0][2] < g[2] + 0.35 else vn
    for k, v in (p.get("grown") or {}).items():  # touches made for the adult figure, in his own units
        q[k] = {**q[k], **v} if isinstance(v, dict) and isinstance(q.get(k), dict) else v
    return q


# ---------------------------------------------------------------------------------------------- plate fields

def planes(q, pl, k=0.010):
    """A faceted solid: the space under every plane (normal, offset), its edges bevelled by k."""
    d = None
    for n, o in pl:
        n = np.asarray(n, float)
        e = (q @ (n / np.linalg.norm(n))) - o
        d = e if d is None else smax(d, e, k)
    return d


def local(P, c, R, mirror=True):
    q = (P - c) @ R
    if mirror:
        q = np.stack([q[..., 0], np.abs(q[..., 1]), q[..., 2]], -1)
    return q


def limb(P, a, b, face, r0, r1, t0, t1, arc=180, facets=(28, 85, 140), v0=0.0, v1=0.0, bulge=0.0, bt=0.35, lift=0.0, hollow=0.0, k=0.008, raw=False):
    """A faceted plate round a limb from a to b, facing `face`: t0–t1 along it, `arc` degrees each way, its ends cut to a point (v0, v1)."""
    L = np.linalg.norm(b - a)
    ax = (b - a) / L
    f = norm(face - ax * (face @ ax))
    s = np.cross(ax, f)
    p = P - a
    t, x, y = p @ ax / L, p @ f, np.abs(p @ s)
    r = r0 + (r1 - r0) * np.clip(t, -0.3, 1.3) + bulge * np.exp(-(((t - bt) / 0.22) ** 2)) + lift
    d = None
    for g in facets:
        g = math.radians(g)
        e = x * math.cos(g) + y * math.sin(g) - r
        d = e if d is None else smax(d, e, k)
    th = np.degrees(np.arctan2(y, x)) / 90
    lo, hi = (t0 + v0 * th - t) * L, (t - t1 - v1 * th) * L
    if raw:
        return d, lo, hi
    d = smax(smax(d, lo, 0.005), hi, 0.005)
    if arc < 180:
        g = math.radians(arc)
        d = smax(d, -(x * math.sin(g) - y * math.cos(g)) if arc <= 90 else np.minimum(9, -(x * math.sin(g) - y * math.cos(g))), 0.005)
    if hollow:
        d = smax(d, (r - hollow) - np.hypot(x, y), 0.003)
    return d


# -------------------------------------------------------------------------------------------------- the body

def torso(P, J):
    Rc, Rp = J["Rc"], J["Rp"]
    c = J["chs"]
    d = ell(P, c + Rc @ V(-0.005, 0, 0.045), Rc, (0.128, 0.196, 0.175))
    d = smin(d, ell(P, J["wst"] + Rp @ V(0.0, 0, 0.03), Rp, (0.098, 0.132, 0.165)), 0.06)
    d = smin(d, ell(P, J["pel"] + Rp @ V(-0.008, 0, 0.0), Rp, (0.112, 0.152, 0.110)), 0.05)
    for s in "LR":  # the slope from the neck to the shoulder
        d = smin(d, cone(P, J["nck"] - Rc[:, 2] * 0.045, J["sh" + s] + Rc[:, 2] * 0.005, 0.062, 0.066), 0.03)
    return d


def fwd_of(J, s):
    h, k, a = J["hp" + s], J["kn" + s], J["an" + s]
    bend = (k - h) / THIGH - (a - k) / SHIN
    f = norm(np.cross(J["Rp"][:, 1], norm(k - h)))
    f = f if f @ J["Rp"][:, 0] > 0 else -f
    return norm(bend) if np.linalg.norm(bend) > 0.25 else f


def leg(P, J, s):
    h, k, a = J["hp" + s], J["kn" + s], J["an" + s]
    f = fwd_of(J, s)
    d = cone(P, h, k, 0.106, 0.064)
    d = smin(d, cone(P, h + (k - h) * 0.22 + f * 0.022, h + (k - h) * 0.68 + f * 0.018, 0.090, 0.068), 0.03)
    d = smin(d, cone(P, k, a, 0.060, 0.043), 0.03)
    return smin(d, cone(P, k + (a - k) * 0.16 - f * 0.018, k + (a - k) * 0.52 - f * 0.012, 0.058, 0.048), 0.03)


def arm(P, J, s):
    h, k, a = J["sh" + s], J["el" + s], J["wr" + s]
    d = cone(P, h, k, 0.074, 0.050)
    d = smin(d, cone(P, h + (k - h) * 0.30, h + (k - h) * 0.62, 0.066, 0.060), 0.025)
    d = smin(d, cone(P, k, a, 0.050, 0.038), 0.02)
    return smin(d, cone(P, k + (a - k) * 0.12, k + (a - k) * 0.40, 0.056, 0.050), 0.02)


def suit(P, J):
    d = torso(P, J)
    d = smin(d, cone(P, J["nck"] - J["Rc"][:, 2] * 0.05, J["hed"], 0.070, 0.064), 0.03)
    for s in "LR":
        d = smin(d, leg(P, J, s), 0.030)
        d = smin(d, arm(P, J, s), 0.035)
    return d


CHEST = [((0.955, 0.20, 0.15), 0.176), ((0.74, 0.30, 0.60), 0.204), ((0.90, 0.26, -0.36), 0.176), ((0.42, 0.90, 0.02), 0.222), ((0.02, 1, -0.10), 0.222), ((0.05, 0.80, -0.62), 0.226),
         ((0, 0.42, 0.90), 0.222), ((0, 0.40, -0.92), 0.112), ((-1, 0.12, 0), 0.150), ((-0.75, 0.45, 0.45), 0.200)]


def chest(P, J, lift=0.0, low=0.0):
    q = local(P, J["chs"], J["Rc"])
    pl = [(n, o + lift - (low if i == 7 else 0)) for i, (n, o) in enumerate(CHEST)]
    d = planes(q, pl, 0.012)
    d = smax(d, 0.098 - np.hypot(q[..., 0] - 0.01, q[..., 1]) - 3 * np.clip(0.150 - q[..., 2], 0, 1), 0.006)  # the neck's opening
    return smax(d, 0.118 - np.sqrt((q[..., 0] + 0.012) ** 2 + (q[..., 1] - 0.262) ** 2 + (q[..., 2] - 0.120) ** 2), 0.006)  # and the arm's


# ------------------------------------------------------------------------------------------------ the helmet

def skull(P, J, lift=0.0):
    q = local(P, J["hed"], J["Rh"])
    d = ell(P, J["hed"] + J["Rh"] @ V(-0.008, 0, 0.012), J["Rh"], (HX - 0.006, HY, HZ - 0.012))
    jaw = planes(q, [((0.86, 0.50, 0.0), 0.128), ((0.25, 0.97, 0.05), 0.108), ((0.62, 0.32, -0.70), 0.142), ((0, 0.25, -0.97), 0.137), ((-0.8, 0.2, -0.55), 0.105), ((0, 0, 1), 0.03), ((-1, 0, 0), 0.07)], 0.016)
    return smin(d, jaw, 0.028) - lift


def angles(P, J):
    q = (P - J["hed"]) @ J["Rh"]
    return np.abs(np.degrees(np.arctan2(q[..., 1], q[..., 0]))), np.degrees(np.arctan2(q[..., 2] - 0.008, np.hypot(q[..., 0], q[..., 1])))


def visor(P, J, grow=0.0):
    az, el = angles(P, J)
    top = np.interp(az, [0, 20, 50, 78], [11, 14.5, 17.5, 18])
    bot = np.interp(az, [0, 9, 26, 52, 78], [-14, -20, -24, -15, 4])
    return (smax(smax(el - top, bot - el, 1.5), az - 76, 1.5) - grow) * math.pi / 180 * 0.142


def build(p, fine=1.0, cape=True):
    import props

    p = props.with_props(adult(p))
    J = joints(p)
    J["skull"] = lambda P, lift=0.0: skull(P, J, lift)
    J["angles"] = lambda P: angles(P, J)
    out = {}
    keys = [k for k in J if not k.startswith(("R", "skull", "angles"))]
    lo, hi = bounds(J, keys, 0.22)
    out["under"] = mesh(lambda P: suit(P, J), lo, hi, 0.0078 * fine)
    Rc, Rp, Rh, chs, hc = J["Rc"], J["Rp"], J["Rh"], J["chs"], J["hed"]
    at = lambda c, r: (c - r, c + r)

    def seam(on, field, line, c, r, w=0.0021):
        """`line`: the distance to the seam; drawn as a thin dark strip a hair proud of the plate `on`."""
        out["seam_" + on + "_" + str(len(out))] = mesh(lambda P: smax(field(P) - 0.0012, line(P) - w, 0.0008), *at(c, r), 0.0030 * fine)

    # The cuirass: a faceted breastplate with a gold lower edge, the bolt let into it; a gorget; ribbed plates below.
    out["platechest"] = mesh(lambda P: chest(P, J), *at(chs, 0.34), 0.0050 * fine)
    out["trimchest"] = mesh(lambda P: smax(chest(P, J, 0.005), -chest(P, J, 0.02, 0.024), 0.002), *at(chs, 0.34), 0.0044 * fine)

    cq = lambda P: local(P, chs, Rc)
    seam("platechest", lambda P: chest(P, J), lambda P: smax(np.abs(cq(P) @ V(0, -0.30, 0.954) + 0.052), 0.104 - cq(P)[..., 1], 0.001), chs, 0.30)
    seam("platechest", lambda P: chest(P, J), lambda P: smax(np.abs(cq(P) @ V(0, 0.92, 0.39) - 0.163), smax(-0.045 - cq(P)[..., 2], -cq(P)[..., 0]), 0.001), chs, 0.30)
    out["slot"] = mesh(lambda P: smax(smax(chest(P, J, 0.002), np.abs((cq(P) @ V(0, -0.30, 0.954) + 0.084) % 0.016 - 0.008) - 0.0036, 0.001), smax(np.abs(cq(P)[..., 1] - 0.150) - 0.020, np.abs(cq(P) @ V(0, -0.30, 0.954) + 0.092) - 0.016), 0.001), *at(chs, 0.30), 0.0028 * fine)

    def bolt(P, grow=0.0, lift=0.010):
        q = (P - chs) @ Rc
        return smax(smax(chest(P, J, lift), poly2(-q[..., 1], q[..., 2] - 0.048, np.array(BOLT) * 0.92) - grow, 0.003), -q[..., 0], 0.003)

    out["bolt"] = mesh(bolt, *at(chs, 0.30), 0.0036 * fine)
    out["inset"] = mesh(lambda P: bolt(P, 0.013, 0.0045), *at(chs, 0.30), 0.0040 * fine)

    def gorget(P):
        q = local(P, chs + Rc @ V(0.004, 0, 0.205), Rc)
        r = np.hypot(q[..., 0] / 1.05, q[..., 1])
        top = 0.034 + 0.18 * np.clip(-q[..., 0], 0, 0.2)
        return smax(smax(smax(r - 0.118 + 0.30 * q[..., 2], 0.082 - r, 0.004), q[..., 2] - top, 0.004), -0.045 - q[..., 2], 0.004)

    out["gorget"] = mesh(gorget, *at(chs + Rc[:, 2] * 0.20, 0.20), 0.0046 * fine)

    ab = J["wst"] + Rp @ V(0, 0, 0.0)
    mid_ = norm(Rp[:, 2] + Rc[:, 2])

    def ribs(P):
        q = local(P, ab, frame(np.cross(Rp[:, 1], mid_), mid_))
        z = q[..., 2]
        row = np.abs((z + 0.030) % 0.074 - 0.037) - 0.0315
        w = 0.112 - 0.10 * np.clip(0.05 - z, 0, 0.2)
        d = smax(torso(P, J) - 0.018, q[..., 1] - w, 0.005)
        d = smax(smax(d, row, 0.005), 0.0035 - q[..., 1], 0.004)
        return smax(smax(d, np.abs(z - 0.014) - 0.098, 0.004), -q[..., 0], 0.004)

    out["rib"] = mesh(ribs, *at(ab, 0.24), 0.0044 * fine)

    # The belt: a dark band, a gold buckle, pouches at the hips.
    bc = J["pel"] + Rp @ V(0, 0, 0.062)
    out["belt"] = mesh(lambda P: smax(torso(P, J) - 0.020, np.abs((P - bc) @ Rp[:, 2]) - 0.026, 0.005), *at(bc, 0.24), 0.0050 * fine)
    out["buckle"] = mesh(lambda P: planes(local(P, bc + Rp @ V(0.118, 0, 0), Rp), [((1, 0, 0.35), 0.022), ((1, 0, -0.35), 0.022), ((0, 0.9, 0.5), 0.044), ((0, 0.9, -0.5), 0.044), ((0, 0, 1), 0.034), ((0, 0, -1), 0.034), ((-1, 0, 0), 0.03)], 0.004), *at(bc, 0.24), 0.0042 * fine)
    def part1(i, az):
        a = math.radians(az)
        n = V(math.cos(a), math.sin(a), 0)
        c = bc + Rp @ (V(0.122 * n[0], 0.158 * n[1], -0.012))
        R = Rp @ frame(n, V(0, 0, 1))
        out[f"pouch{i}"] = mesh(lambda P: np.minimum(box(P, c, R, (0.026, 0.031, 0.040), 0.009), box(P, c + R @ V(0.006, 0, 0.026), R, (0.025, 0.034, 0.016), 0.006)), *at(c, 0.09), 0.0044 * fine)

    for i, az in enumerate((52, 80, 118, -52, -80, -118)):
        part1(i, az)

    def part2(s, sy):
        h, e, w = J["sh" + s], J["el" + s], J["wr" + s]
        side = Rc @ V(0, sy, 0)
        a = norm(e - h)
        # The shoulder plate: a faceted dome riding between the chest and the arm, gold along its edge, a second plate under it.
        u = norm(side * 0.95 + Rc[:, 2] * 0.62 - a * 0.42)
        Rs = frame(Rc[:, 0] - u * (Rc[:, 0] @ u), u)  # x forward, z the way the dome points
        down = norm(a - u * (a @ u)) if abs(a @ u) < 0.98 else Rs[:, 1]

        def dome(P, lift=0.0, cut=0.0):
            q = P - (h - u * 0.020)
            x, z, y = np.abs(q @ Rs[:, 0]), q @ u, q @ Rs[:, 1]
            Q = np.stack([x, y, z], -1)
            d = planes(Q, [((0.35, 0, 0.94), 0.128 + lift), ((0.86, 0, 0.51), 0.128 + lift), ((0.30, 0.72, 0.62), 0.130 + lift), ((0.30, -0.72, 0.62), 0.130 + lift), ((0.4, 0.92, 0.1), 0.128 + lift), ((0.4, -0.92, 0.1), 0.128 + lift), ((1, 0, 0), 0.120 + lift)], 0.014)
            d = smax(d, 0.088 - lift * 1.2 - np.sqrt((q**2).sum(-1)), 0.004)
            return smax(d, -(z - 0.028 - cut) - 0.10 * np.clip(q @ down, -0.05, 0.2) * 2, 0.005)

        out["plateshoulder" + s] = mesh(lambda P: dome(P), *at(h, 0.20), 0.0048 * fine)
        out["trimshoulder" + s] = mesh(lambda P: smax(dome(P, 0.005, -0.004), -dome(P, 0.02, 0.018), 0.002), *at(h, 0.20), 0.0042 * fine)
        seam("plateshoulder" + s, lambda P: dome(P), lambda P: np.abs(dome(P, 0.02, 0.034)) , h, 0.20)
        out["plateupper" + s] = mesh(lambda P: limb(P, h, e, side + Rc[:, 2] * 0.2, 0.086, 0.066, 0.30, 0.62, 118, (0, 48, 96), v1=-0.06, hollow=0.03), *at((h + e) / 2, 0.24), 0.0048 * fine)

        # The forearm: a faceted vambrace that comes to a point over the elbow, a gold band, a raised strip.
        Rw = J["Rhand" + s]
        back = Rw[:, 2] - norm(w - e) * (Rw[:, 2] @ norm(w - e))
        back = back if np.linalg.norm(back) > 0.2 else side
        bend = (e - h) / UPPER - (w - e) / FORE
        face = norm(norm(back) + (norm(bend) * 0.9 if np.linalg.norm(bend) > 0.3 else 0))
        lo_, hi_ = np.minimum(e, w) - 0.15, np.maximum(e, w) + 0.15
        va = dict(r0=0.070, r1=0.047, facets=(0, 52, 104, 156), bulge=0.010, bt=0.25)
        out["platefore" + s] = mesh(lambda P: limb(P, e, w, face, t0=0.0, t1=0.93, v0=0.12, **va), lo_, hi_, 0.0045 * fine)
        out["trimfore" + s] = mesh(lambda P: limb(P, e, w, face, t0=0.76, t1=0.86, lift=0.005, **va), lo_, hi_, 0.0042 * fine)
        out["ridgefore" + s] = mesh(lambda P: limb(P, e, w, face, t0=0.02, t1=0.66, v0=0.3, v1=-0.35, arc=34, lift=0.012, **va), lo_, hi_, 0.0042 * fine)

        # The glove, with a plate over the knuckles.
        shp = p["hand" + s].get("shape", "fist")
        G = 1.06
        out["glove" + s] = mesh(lambda P: G * hand(w + (P - w) / G, w, Rw, s, shp), *at(w, 0.25), 0.0040 * fine)
        kn = w + Rw @ (V(0.074, 0, 0.040) if shp == "fist" else V(0.052, 0, 0.022))
        out["knuckle" + s] = mesh(lambda P: planes(local(P, kn, Rw), [((0, 0.35, 1), 0.014), ((0.6, 0, 0.8), 0.036), ((-0.6, 0, 0.8), 0.036), ((0, 1, 0.1), 0.042), ((1, 0.3, 0), 0.044), ((-1, 0.2, 0), 0.044), ((0, 0, -1), 0.012)], 0.004), *at(kn, 0.09), 0.0038 * fine)

        # The leg: a thigh plate, a pointed knee, a ridged greave edged in gold, a plated boot.
        hp, k, an, Rf = J["hp" + s], J["kn" + s], J["an" + s], J["Rfoot" + s]
        f = fwd_of(J, s)
        out_ = Rp @ V(0, sy, 0)
        lo_, hi_ = np.minimum(hp, k) - 0.18, np.maximum(hp, k) + 0.18
        out["platethigh" + s] = mesh(lambda P: limb(P, hp, k, f + out_ * 0.55, 0.128, 0.088, 0.24, 0.76, 74, (0, 42, 84), v0=0.10, v1=-0.12, hollow=0.034), lo_, hi_, 0.0050 * fine)
        out["ribhip" + s] = mesh(lambda P: limb(P, hp + Rp[:, 2] * 0.06, k, out_ + Rp[:, 0] * 0.15, 0.142, 0.118, -0.02, 0.27, 50, (0, 40, 80), v1=-0.12, hollow=0.028), lo_, hi_, 0.0050 * fine)
        th_ = dict(r0=0.128, r1=0.088, arc=74, facets=(0, 42, 84), v0=0.10, v1=-0.12, hollow=0.034)
        mt = (hp + k) / 2
        seam("platethigh" + s, lambda P: limb(P, hp, k, f + out_ * 0.55, t0=0.24, t1=0.76, **th_), lambda P: np.abs(limb(P, hp, k, f + out_ * 0.55, 0.128, 0.088, 0.24, 0.76, v0=0.10, raw=True)[1] + 0.030), mt, 0.26)
        lo_, hi_ = np.minimum(k, an) - 0.24, np.maximum(k, an) + 0.24
        gr = dict(r0=0.080, r1=0.056, facets=(24, 74, 124), bulge=0.010, bt=0.30)
        fs = norm(f - norm(an - k) * (f @ norm(an - k)))
        out["plateshin" + s] = mesh(lambda P: limb(P, k, an, fs, t0=0.17, t1=0.86, arc=128, v0=0.10, v1=-0.05, **gr), lo_, hi_, 0.0050 * fine)
        out["trimshin" + s] = mesh(lambda P: smax(limb(P, k, an, fs, t0=0.17, t1=0.86, arc=128, v0=0.10, v1=-0.05, lift=0.005, **gr), -limb(P, k, an, fs, t0=0.22, t1=1.2, v0=0.10, lift=0.03, **gr), 0.002), lo_, hi_, 0.0044 * fine)
        ms = (k + an) / 2
        shin_ = lambda P: limb(P, k, an, fs, t0=0.17, t1=0.86, arc=128, v0=0.10, v1=-0.05, **gr)
        seam("plateshin" + s, shin_, lambda P: smax(np.abs(limb(P, k, an, fs, 0.080, 0.056, 0.17, 0.66, v1=0.16, raw=True)[2]), -9.0 + 0 * P[..., 0], 0.001), ms, 0.27)
        seam("plateshin" + s, shin_, lambda P: smax(np.abs(np.abs((P - k) @ np.cross(norm(an - k), fs)) - 0.030), smax(limb(P, k, an, fs, 0.080, 0.056, 0.30, 0.66, v1=0.16, raw=True)[1], limb(P, k, an, fs, 0.080, 0.056, 0.17, 0.66, v1=0.16, raw=True)[2]), 0.001), ms, 0.27)
        Rk = frame(f, norm(hp - an))
        kc = k + f * 0.034
        KN = [((0.90, 0.40, 0.10), 0.052), ((0.74, 0.30, 0.60), 0.066), ((0.80, 0.30, -0.52), 0.066), ((0.15, 0.98, 0.0), 0.072), ((0.15, 0.80, 0.58), 0.082), ((0.15, 0.80, -0.58), 0.082), ((0, 0.30, 0.95), 0.092), ((0, 0.30, -0.95), 0.092), ((-1, 0, 0), 0.058)]
        out["plateknee" + s] = mesh(lambda P: planes(local(P, kc, Rk), KN, 0.007), *at(kc, 0.14), 0.0042 * fine)
        seam("plateknee" + s, lambda P: planes(local(P, kc, Rk), KN, 0.007), lambda P: np.abs(local(P, kc, Rk) @ V(0, 0.45, 0.89) - 0.034), kc, 0.14)

        g = lambda *v: an + Rf @ V(*v)

        def foot(P):
            d = ell(P, g(-0.018, 0, -0.045), Rf, (0.070, 0.052, 0.058))
            d = smin(d, ell(P, g(0.085, 0, -0.070), Rf, (0.082, 0.050, 0.030)), 0.05)
            d = smin(d, cone(P, g(0.0, 0, 0.03), g(0.05, 0, -0.045), 0.050, 0.044), 0.03)
            d = smin(d, cone(P, an + (k - an) * 0.16, an, 0.050, 0.050), 0.02)
            return smax(d, -((P - g(0, 0, -0.086)) @ Rf[:, 2]), 0.004)

        lo_, hi_ = an - 0.26, an + 0.26
        out["shoe" + s] = mesh(foot, lo_, hi_, 0.0052 * fine)

        def toe(P):
            q = local(P, an, Rf)
            return planes(q, [((1, 0, 0.30), 0.186), ((0.62, 0.78, 0.10), 0.150), ((0, 1, 0.18), 0.052), ((0.36, 0.25, 0.90), 0.020), ((0, 0, -1), 0.084), ((-1, 0.22, 0), -0.082)], 0.008)

        def instep(P):
            q = local(P, an, Rf)
            return smax(smax(smax(foot(P) - 0.008, 0.032 - q[..., 0], 0.004), q[..., 0] - 0.088 - 0.25 * q[..., 1], 0.004), -0.064 - q[..., 2], 0.004)

        out["platetoe" + s] = mesh(toe, lo_, hi_, 0.0046 * fine)
        out["ribinstep" + s] = mesh(instep, lo_, hi_, 0.0046 * fine)

        def sole(P):
            q = (P - an) @ Rf
            e2 = np.minimum(np.sqrt(((q[..., 0] + 0.018) / 0.076) ** 2 + (q[..., 1] / 0.057) ** 2) - 1, np.sqrt(((q[..., 0] - 0.108) / 0.102) ** 2 + (q[..., 1] / 0.062) ** 2) - 1) * 0.06
            br = smax(np.abs(q[..., 0] - 0.05) - 0.07, np.abs(q[..., 1]) - 0.050)
            return smax(smin(e2, br, 0.02), np.abs(q[..., 2] + 0.094) - 0.014, 0.004)

        out["sole" + s] = mesh(sole, lo_, hi_, 0.0052 * fine)

    part2("L", 1)
    part2("R", -1)

    # The combat helmet: a visor across the face under a brow, cheek guards, a vented chin, a low gold crest, comms at the ears.
    hl, hh = at(hc, 0.23)
    hf = 0.0040 * fine
    ahead = lambda P: -((P - hc) @ Rh[:, 0]) - 0.0
    out["helmet"] = mesh(lambda P: skull(P, J), hl, hh, 0.0044 * fine)
    hq = lambda P: local(P, hc, Rh)
    seam("helmet", lambda P: skull(P, J), lambda P: smax(np.abs(hq(P)[..., 0] + 0.040 + 0.25 * hq(P)[..., 2]), 0.030 - hq(P)[..., 2]), hc, 0.23)
    seam("helmet", lambda P: skull(P, J), lambda P: smax(np.abs(hq(P)[..., 1] - 0.052), smax(hq(P)[..., 0] + 0.045 + 0.25 * hq(P)[..., 2], -0.06 - hq(P)[..., 2])), hc, 0.23)
    out["rimvisor"] = mesh(lambda P: smax(smax(skull(P, J, 0.0035), visor(P, J, 4.2), 0.003), ahead(P)), hl, hh, 0.0034 * fine)
    out["visor"] = mesh(lambda P: smax(smax(skull(P, J, 0.0070), visor(P, J), 0.003), ahead(P)), hl, hh, 0.0032 * fine)

    def brow(P, lift=0.013, a=17.5, b=33):
        az, el = angles(P, J)
        base = np.interp(az, [0, 20, 50, 78, 100], [13, 17, 20.5, 21, 21])
        d = smax(smax(base - el, el - base - np.interp(az, [0, 60, 100], [b - a, 11, 4]), 1.5), az - 98, 1.5) * math.pi / 180 * 0.142
        return smax(skull(P, J, lift), d, 0.004)

    out["platebrow"] = mesh(brow, hl, hh, hf)

    def cheek(P):
        az, el = angles(P, J)
        top = np.interp(az, [0, 9, 26, 52, 78, 104], [-18, -24, -28.5, -19.5, -1, 6])
        d = smax(smax(el - top, 24 - az, 1.5), smax(az - 100, -62 - el, 1.5), 1.5) * math.pi / 180 * 0.142
        return smax(skull(P, J, 0.010), d, 0.004)

    out["platecheek"] = mesh(cheek, hl, hh, hf)
    seam("platecheek", cheek, lambda P: np.abs(hq(P) @ V(0.80, 0, 0.60) - 0.010), hc, 0.23)

    def vent(P):
        q = local(P, hc, Rh)
        s_ = np.abs((q[..., 2] + 0.092) % 0.021 - 0.0105) - 0.0052
        return smax(smax(smax(skull(P, J, 0.0035), q[..., 1] - 0.030, 0.003), smax(-0.126 - q[..., 2], q[..., 2] + 0.066), 0.003), smax(s_, -q[..., 0]), 0.002)

    out["ventchin"] = mesh(vent, hl, hh, 0.0032 * fine)

    def crest(P):
        q = (P - hc) @ Rh
        a_ = np.degrees(np.arctan2(q[..., 2], q[..., 0]))
        a_ = np.where(a_ < -90, a_ + 360, a_)
        w_ = np.interp(a_, [26, 60, 110, 170, 200], [0.006, 0.011, 0.013, 0.010, 0.004])
        return smax(smax(skull(P, J, 0.011), np.abs(q[..., 1]) - w_, 0.003), smax(26 - a_, a_ - 200) * 0.0025, 0.003)

    out["trimcrest"] = mesh(crest, hl, hh, 0.0036 * fine)
    def part3(s, sy):
        c = hc + Rh @ V(-0.022, sy * (HY - 0.004), -0.006)

        def disc(P, r, h0, h1):
            q = (P - c) @ Rh
            hx = np.maximum(np.maximum(np.abs(q[..., 0]), np.abs(q[..., 0]) * 0.5 + np.abs(q[..., 2]) * 0.866), 0)
            return smax(hx - r, smax(q[..., 1] * sy - h1, h0 - q[..., 1] * sy, 0.002), 0.004)

        out["rimear" + s] = mesh(lambda P: disc(P, 0.036, -0.04, 0.020), *at(c, 0.08), 0.0034 * fine)
        out["earlight" + s] = mesh(lambda P: disc(P, 0.017, -0.02, 0.025), *at(c, 0.08), 0.0030 * fine)

    part3("L", 1)
    part3("R", -1)

    if cape and p.get("cape"):
        outer, inner, em = C.cape_mesh(J, dict(top=(-0.168, 0, 0.150), tuck=(0.060, 0, 0.045), shoulder=0.205, hem=0.055, points=3, **{k: v for k, v in p["cape"].items() if k != "points"}))
        out["cape"], out["capein"] = outer, inner
        e = emblem_mesh(*em, np.array(BOLT) * 1.75)
        if e:
            out["capebolt"] = e
        def part4(s, sy):
            c = chs + Rc @ V(0.070, sy * 0.135, 0.172)
            Rk = Rc @ rot(0, -35, 0)
            out["clasp" + s] = mesh(lambda P: planes(local(P, c, Rk), [((1, 0.3, 0), 0.020), ((0, 0.8, 0.6), 0.030), ((0, 0.8, -0.6), 0.030), ((0, 0, 1), 0.030), ((0, 0, -1), 0.030), ((-1, 0, 0), 0.03)], 0.004), *at(c, 0.07), 0.0040 * fine)

        part4("L", 1)
        part4("R", -1)

        def collar(P):  # the cape's roll over the back of the shoulders
            q = local(P, chs + Rc @ V(-0.030, 0, 0.176), Rc)
            r = np.sqrt((q[..., 0] / 0.140) ** 2 + (q[..., 1] / 0.186) ** 2)
            fold = 0.006 * np.cos(np.arctan2(q[..., 1], -q[..., 0]) * 9)
            return smax(np.hypot((r - 1) * 0.16, (q[..., 2] - 0.02 + 0.10 * q[..., 0]) * 0.75) - 0.030 - fold, q[..., 0] - 0.085, 0.01)

        out["collar"] = mesh(collar, *at(chs + Rc[:, 2] * 0.17, 0.27), 0.0050 * fine)

    for fn in p.get("extra", []):
        out.update(fn(J, fine))
    return {k: v for k, v in out.items() if v is not None}, J
