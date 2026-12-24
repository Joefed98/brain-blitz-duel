"""
Captain Joulz, a man in armour (round 4, two versions for Joe's pick): a muscled body in a black fabric under-suit,
with a few large plates over it. build(pose, face=False) is A, the closed helmet; face=True is B, the visor over the
eyes only. The joints and the poses' language are hero.py's; the body, the plates and both helmets are made here.
"""
import math

import numpy as np

import captain as C
from captain import V, bounds, cone, ell, emblem_mesh, frame, norm, poly2, rot, smax, smin
from hero import BOLT, FORE, UPPER, THIGH, adult, fwd_of, joints, local, mesh, planes


def folds(P, c, ax, front, amp, step, reach):
    """Cloth gathered at a joint: soft rings round `ax` at c, deepest on the `front` side, slanting as cloth does."""
    q = P - c
    t = q @ ax
    s = np.cross(ax, front)
    a = np.arctan2(q @ s, q @ front)
    w = np.exp(-((t / reach) ** 2)) * (0.35 + 0.65 * np.clip(np.cos(a), 0, 1))
    r = np.sin((t + 0.016 * np.cos(a * 2 + 0.7) + 0.010 * np.sin(a * 3)) * 2 * math.pi / step)
    return amp * w * r


# ---------------------------------------------------------------------------------------------------- the body

def torso(P, J):
    Rc, Rp, c = J["Rc"], J["Rp"], J["chs"]
    g = lambda x, y, z: c + Rc @ V(x, y, z)
    d = ell(P, g(-0.008, 0, 0.030), Rc, (0.120, 0.182, 0.182))
    for sy in (1, -1):
        d = smin(d, ell(P, g(0.058, sy * 0.076, 0.066), Rc, (0.060, 0.092, 0.066)), 0.030)  # pec
        d = smin(d, cone(P, g(-0.030, sy * 0.158, 0.060), J["wst"] + Rp @ V(-0.012, sy * 0.076, 0.010), 0.064, 0.052), 0.045)  # lat
        d = smin(d, cone(P, J["nck"] - Rc[:, 2] * 0.030 - Rc[:, 0] * 0.018, J["sh" + ("L" if sy > 0 else "R")] + Rc[:, 2] * 0.014, 0.062, 0.064), 0.034)  # trap
        d = smin(d, ell(P, J["pel"] + Rp @ V(-0.050, sy * 0.062, -0.046), Rp, (0.060, 0.070, 0.076)), 0.030)  # glute
    d = smin(d, ell(P, J["wst"] + Rp @ V(0.0, 0, 0.015), Rp, (0.096, 0.133, 0.150)), 0.050)
    return smin(d, ell(P, J["pel"] + Rp @ V(-0.004, 0, 0.010), Rp, (0.102, 0.134, 0.095)), 0.045)


def abdomen(P, J):
    """What the cloth shows of the stomach: the line down the middle and the lower edge of the ribs."""
    mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2])
    R = frame(np.cross(J["Rp"][:, 1], mid), mid)
    q = (P - J["wst"]) @ R
    on = np.clip(q[..., 0] / 0.06, 0, 1) * np.exp(-((q[..., 2] - 0.01) / 0.11) ** 4)
    y = np.abs(q[..., 1])
    lines = 0.8 * np.exp(-((y / 0.011) ** 2)) + 0.9 * np.exp(-(((y - 0.066 - 0.12 * q[..., 2]) / 0.013) ** 2))
    for z in (0.052, -0.012):
        lines = lines + 0.8 * np.exp(-(((q[..., 2] - z - 0.10 * y) / 0.012) ** 2)) * np.clip((0.062 - y) / 0.012, 0, 1)
    return 0.0050 * on * lines


def bend_of(J, s):
    h, e, w = J["sh" + s], J["el" + s], J["wr" + s]
    b = (w - e) / FORE - (e - h) / UPPER
    a = norm(e - h)
    b = b - a * (b @ a)
    return norm(b) if np.linalg.norm(b) > 0.12 else norm(J["Rc"][:, 0] - a * (J["Rc"][:, 0] @ a))


def upper(P, J, s):
    h, e = J["sh" + s], J["el" + s]
    b, L = bend_of(J, s), e - h
    out = norm(np.cross(b, L)) * (1 if s == "L" else -1)
    out = out if out @ (h - J["chs"]) > 0 else -out
    d = cone(P, h, e, 0.072, 0.048)
    d = smin(d, cone(P, h + out * 0.014, h + L * 0.40 + out * 0.012, 0.082, 0.050), 0.020)  # deltoid
    d = smin(d, cone(P, h + L * 0.40 + b * 0.020, h + L * 0.74 + b * 0.014, 0.058, 0.048), 0.014)  # biceps
    return smin(d, cone(P, h + L * 0.24 - b * 0.020, h + L * 0.62 - b * 0.016, 0.058, 0.046), 0.014)  # triceps


def lower(P, J, s):
    e, w = J["el" + s], J["wr" + s]
    b, L = bend_of(J, s), w - e
    b = norm(b - norm(L) * (b @ norm(L)))
    o = norm(np.cross(b, L))
    d = cone(P, e, w, 0.047, 0.033)
    d = smin(d, cone(P, e + L * 0.04 + o * 0.016, e + L * 0.42 + o * 0.006, 0.048, 0.041), 0.016)
    return smin(d, cone(P, e + L * 0.08 - o * 0.014, e + L * 0.44 - o * 0.004, 0.047, 0.040), 0.016)


def thigh(P, J, s):
    h, k, f, sy = J["hp" + s], J["kn" + s], fwd_of(J, s), 1 if s == "L" else -1
    L = k - h
    o = norm(np.cross(L, f)) * sy
    o = o if o @ (J["Rp"][:, 1] * sy) > 0 else -o
    d = cone(P, h, k, 0.092, 0.056)
    d = smin(d, cone(P, h + L * 0.14 + f * 0.028 + o * 0.004, h + L * 0.66 + f * 0.020 + o * 0.008, 0.088, 0.064), 0.022)  # quad
    d = smin(d, cone(P, h + L * 0.70 + f * 0.016 - o * 0.020, h + L * 0.86 + f * 0.014 - o * 0.018, 0.044, 0.038), 0.018)  # the teardrop over the knee
    return smin(d, cone(P, h + L * 0.24 - f * 0.018, h + L * 0.72 - f * 0.018, 0.076, 0.050), 0.026)  # hamstring


def shin(P, J, s, soft=0.018):
    k, a, f, sy = J["kn" + s], J["an" + s], fwd_of(J, s), 1 if s == "L" else -1
    L = a - k
    f = norm(f - norm(L) * (f @ norm(L)))
    o = norm(np.cross(L, f)) * sy
    d = cone(P, k + f * 0.004, a, 0.050, 0.036)
    d = smin(d, ell(P, k + f * 0.016, frame(f, -L), (0.040, 0.042, 0.052)), 0.016)  # kneecap
    for g, r in ((1, 0.047), (-1, 0.044)):  # calf
        d = smin(d, cone(P, k + L * 0.14 - f * 0.026 + o * g * 0.016, k + L * 0.40 - f * 0.024 + o * g * 0.012, r, r - 0.008), soft)
    return d


def neck(P, J):
    Rc, t = J["Rc"], J.get("slim", 0)
    d = cone(P, J["nck"] - Rc[:, 2] * 0.05, J["hed"] - J["Rh"][:, 0] * 0.024, 0.068 - t, 0.061 - t)
    for sy in (1, -1):  # the cords of the neck
        d = smin(d, cone(P, J["nck"] + Rc @ V(0.040, sy * 0.016, -0.030), J["hed"] + J["Rh"] @ V(-0.024, sy * 0.050, -0.050), 0.017, 0.018), 0.012)
    return d


def cloth(P, J):
    d = smin(torso(P, J) + abdomen(P, J), neck(P, J), 0.026)
    mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2])
    d = d + folds(P, J["wst"] - mid * 0.035, mid, J["Rc"][:, 1], 0.0022, 0.034, 0.05) + folds(P, J["wst"] - mid * 0.035, mid, -J["Rc"][:, 1], 0.0022, 0.034, 0.05)
    for s in "LR":
        h, e, w, hp, k, a = (J[n + s] for n in ("sh", "el", "wr", "hp", "kn", "an"))
        b, f = bend_of(J, s), fwd_of(J, s)
        u = upper(P, J, s) + folds(P, e - norm(e - h) * 0.050, norm(e - h), b, 0.0034, 0.030, 0.045)
        l = lower(P, J, s) + folds(P, e + norm(w - e) * 0.040, norm(w - e), b, 0.0026, 0.027, 0.030)
        t = thigh(P, J, s) + folds(P, k - norm(k - hp) * 0.060, norm(k - hp), -f, 0.0040, 0.036, 0.060) + folds(P, hp + norm(k - hp) * 0.070, norm(k - hp), f, 0.0034, 0.042, 0.050)
        g = shin(P, J, s) + folds(P, k + norm(a - k) * 0.030, norm(a - k), -f, 0.0034, 0.030, 0.040)
        d = smin(d, smin(u, l, 0.012), 0.030)
        d = smin(d, smin(t, g, 0.014), 0.026)
    return d


# --------------------------------------------------------------------------------------------------- the plates

def chestplate(P, J, lift=0.0, low=0.0):
    """One breastplate and its back: the chest's own shape, drawn a little stronger."""
    Rc, c = J["Rc"], J["chs"]
    q = local(P, c, Rc)
    x, y, z = q[..., 0], q[..., 1], q[..., 2]
    g = lambda a, b_, e: c + Rc @ V(a, b_, e)
    d = ell(P, g(-0.004, 0, 0.026), Rc, (0.166, 0.232, 0.250))
    for sy in (1, -1):  # the back's sweep down to the waist
        d = smin(d, cone(P, g(-0.030, sy * 0.146, 0.050), g(-0.010, sy * 0.112, -0.10), 0.072, 0.060), 0.030)
    pec = 0.045 * np.clip(0.030 - y, 0, 1)  # a shallow valley down the breastbone
    d = smax(d, planes(q, [((0.965, 0.17, 0.10), 0.158), ((0.78, 0.24, 0.58), 0.198), ((0.90, 0.16, -0.42), 0.142), ((0.62, 0.78, 0.05), 0.190), ((0.12, 0.99, -0.06), 0.208), ((0.55, 0.72, -0.42), 0.184), ((0.10, 0.40, 0.91), 0.232), ((-1, 0.10, 0), 0.140), ((-0.7, 0.65, 0.2), 0.186)], 0.007) + pec, 0.010) - lift
    front = np.clip(x * 5 + 0.5, 0, 1)
    d = smax(d, (-(z + 0.138 + low) + 0.40 * y * front - 0.03 * (1 - front)) * 0.93, 0.005)  # the lower edge: low in the middle, up over the ribs
    d = smax(d, z - 0.222, 0.006)
    ring = np.sqrt((x - 0.020) ** 2 + (y * 0.94) ** 2 + ((z - 0.262) * 0.92) ** 2)  # the neckline, a curve under the collarbones
    d = smax(d, 0.122 - lift * 0.5 - ring, 0.006)
    return smax(d, 0.098 - np.sqrt((x + 0.004) ** 2 + (y - 0.262) ** 2 + (z - 0.105) ** 2 * 0.62), 0.006)  # arms


def shell(field, P, a, b, face, t0, t1, arc, v0=0.0, v1=0.0, k=0.005, taper=0.0):
    """The part of an offset limb between t0 and t1 of a–b and within `arc` degrees of `face`; v0, v1 point its ends."""
    L = np.linalg.norm(b - a)
    ax = (b - a) / L
    f = norm(face - ax * (face @ ax))
    p = P - a
    t, x, y = p @ ax / L, p @ f, np.abs(p @ np.cross(ax, f))
    th = np.degrees(np.arctan2(y, x)) / 90
    r = np.hypot(x, y)
    d = smax(field, (t0 + v0 * th**1.5 - t) * L, k)
    d = smax(d, (t - t1 - v1 * th**1.5) * L, k)
    return smax(d, np.radians(th * 90 - arc + taper * np.abs(t - 0.45)) * np.minimum(r, 0.08), k)


def hand(P, w, R, s, shape):
    """A gloved hand. `rest` is a hand at ease: the fingers fall into a loose curl, each a little more than the last."""
    if shape != "rest":
        return C.hand(P, w, R, s, shape)
    from captain import box

    sy = 1 if s == "R" else -1
    g = lambda *v: w + R @ V(*v)
    d = smin(box(P, g(0.052, 0, 0), R, (0.046, 0.040, 0.020), 0.019), cone(P, g(-0.01, 0, 0), g(0.03, 0, 0), 0.030, 0.026), 0.02)
    for i in range(4):
        y = (-1.5 + i) * 0.0215
        o = i if sy > 0 else 3 - i  # 0 the little finger … 3 the first
        L = (0.034, 0.041, 0.043, 0.039)[o]
        c, q = 0.0, g(0.086, y, 0.002)
        for seg, k in enumerate((0.36, 0.50, 0.40)):
            c += k * (1.25 - 0.13 * o)
            n = q + R @ V(math.cos(c), y * 0.6, -math.sin(c)) * L * (1, 0.72, 0.56)[seg]
            d = smin(d, cone(P, q, n, 0.0150 - seg * 0.0012, 0.0140 - seg * 0.0012), 0.004)
            q = n
    d = smin(d, cone(P, g(0.018, sy * 0.028, -0.008), g(0.056, sy * 0.050, -0.026), 0.021, 0.0155), 0.010)
    return smin(d, cone(P, g(0.056, sy * 0.050, -0.026), g(0.088, sy * 0.046, -0.036), 0.0155, 0.0130), 0.004)


def fingers(P, w, R, s, shape):
    """Which part of the hand each point of the glove is on: 0 the palm, 1 to 4 the fingers, 5 the thumb. The drawn Captain has a line between them (drawn2d.py)."""
    q = (P - w) / 0.98 @ R
    sy = 1 if s == "R" else -1
    y0 = 0.0215 if shape == "rest" else 0.0235 if shape == "fist" else 0.0245
    spread = {"open": 0.186, "rest": 0.0}.get(shape, 0.0 if shape == "fist" else 0.062)
    ahead = np.maximum(q[..., 0] - 0.090, 0)
    i = np.clip(np.floor((q[..., 1] - 0) / (y0 * (1 + ahead * spread / y0)) + 2), 0, 3).astype(int)
    knuckle = 0.080 if shape != "fist" else 0.070
    f = np.where((q[..., 0] > knuckle) | ((q[..., 2] < -0.018) & (shape in ("fist", "rest"))), i + 1, 0)
    a, b, c = {"fist": (V(0.040, sy * 0.050, -0.012), V(0.092, sy * 0.034, -0.038), V(0.092, sy * 0.034, -0.038)), "rest": (V(0.018, sy * 0.028, -0.008), V(0.056, sy * 0.050, -0.026), V(0.088, sy * 0.046, -0.036))}.get(
        shape, (V(0.022, sy * 0.036, -0.004), V(0.062, sy * 0.082, -0.012), V(0.094, sy * 0.092, -0.018)))
    d = np.minimum(cone(q, a, b, 0.020, 0.0165), cone(q, b, c, 0.0165, 0.015) if (b != c).any() else 9)
    return np.where((d < 0.0045) & ((f != 0) | (q[..., 0] > 0.045)), 5, f)


# ---------------------------------------------------------------------------------------------------- the head

def head(P, J):
    """A man's head: cranium, cheekbones, a square jaw, chin, nose."""
    R, c = J["Rh"], J["hed"]
    q = local(P, c, R)
    at = lambda x, y, z: V(x, y, z)
    I = np.eye(3)
    d = ell(q, at(-0.014, 0, 0.032), I, (0.104, 0.080, 0.096))
    d = smin(d, ell(q, at(0.032, 0, -0.026), I, (0.066, 0.060, 0.080)), 0.030)
    d = smin(d, cone(q, at(-0.004, 0.056, -0.052), at(0.058, 0.026, -0.098), 0.020, 0.020), 0.022)  # jaw
    d = smin(d, ell(q, at(0.072, 0, -0.100), I, (0.024, 0.028, 0.021)), 0.014)  # chin
    d = smin(d, ell(q, at(0.066, 0.040, -0.016), I, (0.026, 0.024, 0.018)), 0.020)  # cheekbone
    d = smin(d, ell(q, at(0.086, 0, -0.062), I, (0.018, 0.030, 0.024)), 0.014)  # the mouth's mound
    d = smin(d, cone(q, at(0.094, 0, 0.020), at(0.112, 0, -0.024), 0.009, 0.0125), 0.010)  # nose
    d = smin(d, ell(q, at(0.102, 0.012, -0.028), I, (0.011, 0.008, 0.008)), 0.005)
    return smax(d, 0.0045 - np.hypot(q[..., 0] - 0.0975, q[..., 2] + 0.089) , 0.006)  # the hollow under the lip


def cap(P, J, lift=0.0):
    """The helmet's shell, a head's shape and not a ball: long front to back, narrow at the temples, drawn in at the nape."""
    q = local(P, J["hed"], J["Rh"])
    I = np.eye(3)
    d = ell(q, V(-0.016, 0, 0.036), I, (0.124, 0.098, 0.110))
    d = smin(d, ell(q, V(-0.006, 0, -0.030), I, (0.100, 0.086, 0.082)), 0.030)
    return smax(d, planes(q, [((0.30, 0.95, 0.10), 0.0965), ((-0.15, 0.98, 0.15), 0.0975), ((0.92, 0.30, 0.25), 0.118)], 0.016), 0.012) - lift


def guard(P, J, lift=0.0):
    """A's face guard: a strong jaw in one plate, narrower than the helmet, coming to a chin."""
    q = local(P, J["hed"], J["Rh"])
    d = planes(q, [((0.90, 0.42, 0.10), 0.1115), ((0.66, 0.75, -0.02), 0.1060), ((0.16, 0.98, 0.02), 0.0905), ((0.62, 0.26, -0.74), 0.1280), ((0.10, 0.52, -0.85), 0.1200), ((0, 0.05, -1), 0.1240), ((-1, 0, -0.25), 0.030), ((0, 0, 1), 0.020)], 0.012)
    return d - lift


def angles(P, J):
    q = (P - J["hed"]) @ J["Rh"]
    return np.abs(np.degrees(np.arctan2(q[..., 1], q[..., 0]))), np.degrees(np.arctan2(q[..., 2] - 0.004, np.hypot(q[..., 0], q[..., 1])))


def curve(x, xs, ys):
    from scipy.interpolate import PchipInterpolator

    return PchipInterpolator([-xs[1]] + list(xs), [ys[1]] + list(ys))(np.clip(x, 0, xs[-1]))


def band(P, J, az_, top_, bot_, end, grow=0.0):
    az, el = angles(P, J)
    d = smax(smax(el - curve(az, az_, top_), curve(az, az_, bot_) - el, 1.2), az - end, 1.5)
    return (d - grow) * math.pi / 180 * 0.120


AZ = [0, 10, 28, 50, 74]
VIS = {False: ([12, 13, 16, 19, 20], [-6, -13, -17, -11, 4], 72), True: ([13, 14, 17, 20, 21], [-3, -8.5, -13, -9, 3], 74)}


def first_helmets(out, p, J, face, fine, seam):
    """Version A's first helmet, and B's with the open jaw."""
    hc, Rh = J["hed"], J["Rh"]
    at = lambda c, r: (c - r, c + r)
    hl, hh = at(hc, 0.19)
    hq = lambda P: local(P, hc, Rh)
    ahead = lambda P: -((P - hc) @ Rh[:, 0]) + 0.012
    top, bot, end = VIS[face]
    vis = lambda P, grow=0.0: band(P, J, AZ, top, bot, end, grow)

    if face:
        def open_(P):
            """Where his face shows: under the visor, in front of the cheek pieces."""
            az, el = angles(P, J)
            edge = np.interp(el, [-60, -42, -22, -6], [40, 50, 60, 64])
            return smax(el - curve(az, AZ, bot) - 1.5, az - edge, 1.5) * math.pi / 180 * 0.110

        def helm(P):
            q = hq(P)
            d = smin(cap(P, J), head(P, J) - 0.013, 0.020)
            d = smax(d, -open_(P), 0.005)
            return smax(d, -(q[..., 2] + 0.082 + 0.30 * np.clip(q[..., 0], -0.1, 0.1)), 0.006)

        out["shellhelm"] = mesh(helm, hl, hh, 0.0036 * fine)
        out["skin"] = mesh(lambda P: head(P, J), hl, hh, 0.0028 * fine)
        lip = lambda P, z, r, x: ell(hq(P), V(x, 0, z), np.eye(3), r)
        out["lipupper"] = mesh(lambda P: smax(lip(P, -0.0575, (0.0125, 0.0225, 0.0045), 0.0930), head(P, J) - 0.0013, 0.001), hl, hh, 0.0024 * fine)
        out["liplower"] = mesh(lambda P: smax(lip(P, -0.0690, (0.0125, 0.0190, 0.0055), 0.0920), head(P, J) - 0.0018, 0.001), hl, hh, 0.0024 * fine)
        out["slotmouth"] = mesh(lambda P: smax(head(P, J) - 0.0034, smax(np.abs(hq(P)[..., 2] + 0.0632 - (0.55 if p.get("smile") else 0.10) * np.clip(hq(P)[..., 1] - 0.012, 0, 1)) - 0.0012, smax(hq(P)[..., 1] - 0.0265, 0.05 - hq(P)[..., 0], 0.001), 0.0005), 0.0005), hl, hh, 0.0020 * fine)
        base = helm
    else:
        def helm(P):
            q = hq(P)
            return smax(cap(P, J), -(q[..., 2] + 0.090 + 0.35 * np.clip(q[..., 0], -0.1, 0.1)), 0.006)

        def jaw_top(P):
            az, el = angles(P, J)
            return (el - curve(az, AZ[:-1] + [72, 112], [b - 4.5 for b in bot[:-1]] + [-12, -7])) * math.pi / 180 * 0.110

        out["shellhelm"] = mesh(helm, hl, hh, 0.0036 * fine)
        out["armourguard"] = mesh(lambda P: smax(guard(P, J), jaw_top(P), 0.004), hl, hh, 0.0034 * fine)
        seam("armourguard", lambda P: guard(P, J), lambda P: smax(np.abs(hq(P) @ V(0.30, 0.90, 0.30) - 0.0560), hq(P)[..., 2] + 0.052, 0.001), hc, 0.17)
        seam("armourguard", lambda P: guard(P, J), lambda P: smax(np.abs(hq(P)[..., 2] + 0.092 - 0.35 * hq(P)[..., 1]), hq(P)[..., 1] - 0.030, 0.001), hc, 0.17)
        base = lambda P: np.minimum(cap(P, J), guard(P, J))

    face_ = lambda P: smin(cap(P, J), head(P, J) - 0.012, 0.016)
    out["rimvisor"] = mesh(lambda P: smax(smax(face_(P) - 0.0030, vis(P, 3.0), 0.003), ahead(P)), hl, hh, 0.0030 * fine)
    out["visor"] = mesh(lambda P: smax(smax(face_(P) - 0.0070, vis(P), 0.003), ahead(P)), hl, hh, 0.0028 * fine)

    def brow(P):
        az, el = angles(P, J)
        b_ = curve(az, AZ + [100], [t + 2.5 for t in top] + [24])
        d = smax(smax(b_ - el, el - b_ - np.interp(az, [0, 40, 74, 100], [13, 12, 8, 3]), 1.5), az - 98, 1.5) * math.pi / 180 * 0.120
        return smax(cap(P, J, 0.010), d, 0.005)

    out["armourbrow"] = mesh(brow, hl, hh, 0.0034 * fine)

    def crest(P):
        q = (P - hc) @ Rh
        a_ = np.degrees(np.arctan2(q[..., 2], q[..., 0]))
        a_ = np.where(a_ < -90, a_ + 360, a_)
        return smax(smax(cap(P, J, 0.0075), np.abs(q[..., 1]) - np.interp(a_, [28, 60, 120, 190], [0.003, 0.0075, 0.0085, 0.003]), 0.003), smax(28 - a_, a_ - 190) * 0.0022, 0.003)

    out["trimcrest"] = mesh(crest, hl, hh, 0.0032 * fine)


# His one cape: from his shoulders to mid-calf, 0.86 across at the hem, the same folds and the same three points in every pose.
CAPE = dict(top=(-0.166, 0, 0.140), tuck=(0.060, 0, 0.042), shoulder=0.196, length=1.22, width=0.43, folds=5, amp=0.055, hem=0.055, points=3, bolt=1.0, boltz=1.0, boltup=0.0, calm=0.8, rise=0.02)


def the_cape(p):
    """The cape in this pose: only its line, the way it is turned and where its folds fall belong to the pose."""
    c = dict(CAPE, **{k: v for k, v in p["cape"].items() if k in ("pts", "across", "phase", "twist", "cup", "wrap")})
    if p["cape"].get("behind"):  # seen from behind and above (Roofbound): his folds start lower and the bolt is drawn out along the cloth, so it still reads as a bolt
        c.update(folds=4, calm=2.4, boltz=1.45, boltup=-0.05, rise=0.0)
    return c


def build(p, fine=1.0, cape=True, face=False, plain=False, helmet="s2"):
    import props

    p = props.with_props(adult(p))
    J = joints(p)
    if helmet:
        J["slim"] = 0.0075  # the seal is the neck (helmets.py): the suit's own is drawn in under it
    J["skull"] = lambda P, lift=0.0: cap(P, J, lift)
    J["angles"] = lambda P: angles(P, J)
    out = {}
    keys = [k for k in J if not k.startswith(("R", "skull", "angles", "slim"))]
    lo, hi = bounds(J, keys, 0.20)
    Rc, Rp, Rh, chs, hc = J["Rc"], J["Rp"], J["Rh"], J["chs"], J["hed"]
    at = lambda c, r: (c - r, c + r)
    out["cloth"] = mesh(lambda P: cloth(P, J), lo, hi, 0.0062 * fine)

    def seam(on, field, line, c, r, w=0.0019):
        if not plain:
            out["seam_" + on + "_" + str(len(out))] = mesh(lambda P: smax(field(P) - 0.0016, line(P) - w, 0.0008), *at(c, r), 0.0030 * fine)

    # chest
    cq = lambda P: local(P, chs, Rc)
    out["armourchest"] = mesh(lambda P: chestplate(P, J), *at(chs, 0.32), 0.0044 * fine)
    out["trimchest"] = mesh(lambda P: smax(smax(chestplate(P, J, 0.004), -chestplate(P, J, 0.02, -0.012), 0.002), -chestplate(P, J, -0.007, 0.05), 0.002), *at(chs, 0.32), 0.0038 * fine)
    seam("armourchest", lambda P: chestplate(P, J), lambda P: smax(np.abs(cq(P)[..., 2] + 0.030 - 0.34 * cq(P)[..., 1]), smax(0.066 - cq(P)[..., 1], -cq(P)[..., 0], 0.001), 0.001), chs, 0.30)

    def bolt(P, grow=0.0, lift=0.009):
        q = (P - chs) @ Rc
        return smax(smax(chestplate(P, J, lift), poly2(-q[..., 1], q[..., 2] - 0.036, np.array(BOLT) * 0.86) - grow, 0.003), -q[..., 0], 0.003)

    out["bolt"] = mesh(bolt, *at(chs, 0.28), 0.0034 * fine)
    out["inset"] = mesh(lambda P: bolt(P, 0.011, 0.004), *at(chs, 0.28), 0.0038 * fine)

    # belt
    bc = J["pel"] + Rp @ V(0, 0, 0.066)
    out["armourbelt"] = mesh(lambda P: smax(torso(P, J) - 0.010, np.abs((P - bc) @ Rp[:, 2]) - 0.021, 0.005), *at(bc, 0.22), 0.0044 * fine)
    out["buckle"] = mesh(lambda P: planes(local(P, bc + Rp @ V(0.100, 0, 0), Rp), [((1, 0, 0.30), 0.020), ((1, 0, -0.30), 0.020), ((0, 0.94, 0.34), 0.036), ((0, 0.94, -0.34), 0.036), ((0, 0, 1), 0.027), ((0, 0, -1), 0.027), ((-1, 0, 0), 0.03)], 0.004), *at(bc, 0.20), 0.0038 * fine)

    def side(s, sy):
        h, e, w = J["sh" + s], J["el" + s], J["wr" + s]
        a = norm(e - h)
        out_ = Rc @ V(0, sy, 0)
        # the shoulder: one plate, the deltoid's own shape
        r_ = float(np.clip(a @ Rc[:, 2] + 0.15, 0, 1))  # an arm raised overhead takes its plate round with it
        u = norm(out_ * 0.98 + (Rc[:, 2] * 0.55 - a * 0.30) * (1 - r_) - a * (out_ @ a) * r_)
        Rs = frame(Rc[:, 0] - u * (Rc[:, 0] @ u), u)
        down = norm(a - u * (a @ u)) if abs(a @ u) < 0.98 else Rs[:, 1]
        across = np.cross(u, down)

        def dome(P, lift=0.0, cut=0.0):
            q = P - (h + u * 0.006)
            x, y, z = q @ across, q @ down, q @ u
            d = np.sqrt((x / 0.114) ** 2 + (np.where(y > 0, y / 0.165, y / 0.120)) ** 2 + (z / 0.116) ** 2)
            d = (d - 1) * 0.108 - lift
            d = smax(d, planes(np.stack([np.abs(x), y, z], -1), [((0.42, 0, 0.91), 0.092 + lift), ((0.80, 0, 0.60), 0.098 + lift), ((0.99, 0, 0.12), 0.100 + lift), ((0.30, 0.62, 0.73), 0.106 + lift), ((0.26, -0.72, 0.64), 0.108 + lift)], 0.006), 0.008)
            return smax(d, -(z - 0.010 - cut) - 0.42 * np.clip(y, 0, 0.2) + 0.5 * np.clip(np.abs(x) - 0.03, 0, 1), 0.005)

        out["armourshoulder" + s] = mesh(lambda P: dome(P), *at(h, 0.21), 0.0042 * fine)
        out["trimshoulder" + s] = mesh(lambda P: smax(smax(dome(P, 0.004, -0.003), -dome(P, 0.02, 0.011), 0.002), -dome(P, -0.008, -0.05), 0.002), *at(h, 0.21), 0.0036 * fine)

        # the forearm: a bracer on the outside, open along the inside of the arm
        Rw = J["Rhand" + s]
        ax = norm(w - e)
        back = Rw[:, 2] - ax * (Rw[:, 2] @ ax)
        back = norm(back) if np.linalg.norm(back) > 0.2 else out_
        elb = -bend_of(J, s)
        fc = norm(back + 0.55 * (elb - ax * (elb @ ax)))
        lo_, hi_ = np.minimum(e, w) - 0.13, np.maximum(e, w) + 0.13
        flare = lambda P: 0.010 * np.clip(0.30 - (P - e) @ ax / FORE, 0, 0.4) / 0.3
        brace = lambda P, l=0.0, t0=0.10, t1=0.90: shell(lower(P, J, s) - 0.013 - flare(P) - l, P, e, w, fc, t0, t1, 118, v0=0.16, v1=-0.10)
        out["armourfore" + s] = mesh(brace, lo_, hi_, 0.0040 * fine)
        out["trimfore" + s] = mesh(lambda P: brace(P, 0.004, 0.78, 0.86), lo_, hi_, 0.0034 * fine)

        # the glove
        shp = p["hand" + s].get("shape", "fist")
        G = 0.98
        out["glove" + s] = mesh(lambda P: G * hand(w + (P - w) / G, w, Rw, s, shp), *at(w, 0.24), 0.0036 * fine)
        out["glovecuff" + s] = mesh(lambda P: smax(cone(P, e, w + ax * 0.03, 0.040, 0.038), np.abs((P - w) @ ax + 0.004) - 0.013, 0.004), *at(w, 0.09), 0.0036 * fine)

        # the shin: one greave, its top rising over the knee
        k, an, Rf, f = J["kn" + s], J["an" + s], J["Rfoot" + s], fwd_of(J, s)
        sx = norm(an - k)
        fs = norm(f - sx * (f @ sx))
        lo_, hi_ = np.minimum(k, an) - 0.17, np.maximum(k, an) + 0.17
        keel = lambda P: 0.010 * np.exp(-((((P - k) @ np.cross(sx, fs)) / 0.020) ** 2)) * (((P - k) @ fs) > 0)
        greave = lambda P, l=0.0, t0=-0.135, t1=0.86: shell(shin(P, J, s, 0.03) - 0.014 - keel(P) - l, P, k, an, fs, t0, t1, 104, v0=0.24, v1=-0.07)
        out["armourshin" + s] = mesh(greave, lo_, hi_, 0.0044 * fine)
        out["trimshin" + s] = mesh(lambda P: smax(greave(P, 0.004), -greave(P, 0.03, -0.100, 1.3), 0.002), lo_, hi_, 0.0036 * fine)
        seam("armourshin" + s, greave, lambda P: np.abs(shell(np.full(P.shape[:-1], -9.0), P, k, an, fs, 0.11, 9, 999, v0=0.20)), (k + an) / 2, 0.26)

        # the boot
        g = lambda *v: an + Rf @ V(*v)

        def boot(P):
            d = ell(P, g(-0.020, 0, -0.048), Rf, (0.062, 0.046, 0.054))
            d = smin(d, ell(P, g(0.078, 0.004 * sy, -0.066), Rf, (0.092, 0.048, 0.034)), 0.045)
            d = smin(d, cone(P, g(0.0, 0, 0.02), g(0.052, 0, -0.040), 0.047, 0.038), 0.025)
            d = smin(d, cone(P, an + (k - an) * 0.34, an, 0.052, 0.044), 0.020)
            d = d + folds(P, g(0.022, 0, -0.010), norm(V(*(Rf @ V(0.6, 0, -0.8)))), Rf[:, 0], 0.0022, 0.024, 0.030)
            return smax(d, -((P - g(0, 0, -0.086)) @ Rf[:, 2]), 0.004)

        lo_, hi_ = an - 0.24, an + 0.24
        out["shoe" + s] = mesh(boot, lo_, hi_, 0.0046 * fine)

        def sole(P):
            q = (P - an) @ Rf
            e2 = np.minimum(np.sqrt(((q[..., 0] + 0.020) / 0.066) ** 2 + (q[..., 1] / 0.049) ** 2) - 1, np.sqrt(((q[..., 0] - 0.088) / 0.096) ** 2 + ((q[..., 1] - 0.004 * sy) / 0.053) ** 2) - 1) * 0.055
            br = smax(np.abs(q[..., 0] - 0.04) - 0.06, np.abs(q[..., 1]) - 0.040)
            return smax(smin(e2, br, 0.02), np.abs(q[..., 2] + 0.095) - 0.013, 0.004)

        out["sole" + s] = mesh(sole, lo_, hi_, 0.0046 * fine)

    side("L", 1)
    side("R", -1)

    if helmet:  # the soldier's or the pilot's (helmets.py)
        import helmet_final, helmets, helmets_gold, helmets_soldier

        (helmet_final if helmet == "final" else helmets_soldier if helmet[0] == "s" else helmets_gold if helmet[0] == "g" else helmets).put(out, p, J, helmet, fine, plain)
    else:
        first_helmets(out, p, J, face, fine, seam)

    # ---------------------------------------------------------------------------------------------- the cape
    if cape and p.get("cape"):
        outer, inner, em = C.cape_mesh(J, the_cape(p))
        J["capebolt"] = poly2(em[1], em[2], np.array(BOLT) * 1.75).ravel()  # how far each corner of the cape is from the bolt's outline
        out["cape"], out["capein"] = outer, inner
        e = emblem_mesh(*em, np.array(BOLT) * 1.75)
        if e:
            out["capebolt"] = e
        for s, sy in (("L", 1), ("R", -1)):
            c = chs + Rc @ V(0.072, sy * 0.128, 0.190)
            Rk = Rc @ rot(sy * 17, -36, 0)
            out["clasp" + s] = mesh(lambda P, c=c, Rk=Rk: ell(P, c, Rk, (0.017, 0.022, 0.022)), *at(c, 0.05), 0.0034 * fine)

        def collar(P):
            q = local(P, chs + Rc @ V(-0.026, 0, 0.158), Rc)
            r = np.sqrt((q[..., 0] / 0.128) ** 2 + (q[..., 1] / 0.166) ** 2)
            f = 0.005 * np.cos(np.arctan2(q[..., 1], -q[..., 0]) * 8)
            return smax(np.hypot((r - 1) * 0.145, (q[..., 2] - 0.018 + 0.10 * q[..., 0]) * 0.80) - 0.025 - f, q[..., 0] - 0.080, 0.01)

        out["collar"] = mesh(collar, *at(chs + Rc[:, 2] * 0.16, 0.25), 0.0044 * fine)

    for fn in p.get("extra", []):
        out.update(fn(J, fine))
    return {k: v for k, v in out.items() if v is not None}, J
