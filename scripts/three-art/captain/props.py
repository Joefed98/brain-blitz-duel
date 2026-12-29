"""What he carries and holds: the thief's mask, the loot bag in three sizes, a vine, a piece of wall."""
import math

import numpy as np

import captain as C
from captain import V, box, cone, ell, frame, mesh, norm, smax, smin


def hood(J, fine):
    """The soldier's: a black band tied round the combat helmet, his visor two slits in it."""
    Rh, hc = J["Rh"], J["hed"]
    out = {}

    def band(P):
        a, el = J["angles"](P)
        t, b = J.get("hood", ([23, 28, 28, 22, 14], [-27, -31, -33, -24, -8, -8]))
        top = np.interp(a, [0, 25, 60, 100, 180], t)
        bot = np.interp(a, [0, 10, 34, 62, 100, 180], b)
        ex, ey = a - 33, el - 0.5 - (a - 33) * 0.20
        eye = np.hypot(ex / 25.0, ey / np.where(ey > 0, 9.0, 13.0)) - 1
        d = np.maximum(np.maximum(el - top, bot - el), -eye * 11) * math.pi / 180 * 0.142
        return smax(smax(J["skull"](P, 0.019), -J["skull"](P, 0.002), 0.003), d, 0.004)

    out["mask"] = mesh(band, hc - 0.21, hc + 0.21, 0.0036 * fine)
    kn = hc + Rh @ V(-0.170, 0, 0.018)
    out["knot"] = mesh(lambda P: ell(P, kn, Rh, (0.022, 0.028, 0.026)), kn - 0.06, kn + 0.06, 0.0036 * fine)
    for i, (dy, dz) in enumerate(((0.03, 0.015), (-0.04, -0.06))):
        a, b, c = kn, kn + Rh @ V(-0.09, dy, dz + 0.02), kn + Rh @ V(-0.21, dy * 1.8, dz * 1.7 - 0.01)
        out[f"knottail{i}"] = mesh(
            lambda P: smax(smin(cone(P, a, b, 0.012, 0.024), cone(P, b, c, 0.024, 0.009), 0.02), np.abs((P - a) @ Rh[:, 1] - dy * ((P - a) @ -Rh[:, 0]) / 0.09) - 0.008, 0.005), kn - 0.32, kn + 0.2, 0.0042 * fine
        )
    return out


def mask(J, fine):
    if "skull" in J:
        return hood(J, fine)
    return mask1(J, fine)


def mask1(J, fine):
    """A burglar's band round the helmet; the visor shows as two eyes; the knot's tails fly behind."""
    Rh, hc = J["Rh"], J["hed"]
    out = {}

    def shell(P):
        d = ell(P, hc, Rh, (C.HR * 1.02, C.HR * 0.955, C.HR * 0.99))
        return smin(d, ell(P, hc + Rh @ V(0.052, 0, -0.085), Rh, (0.142, 0.138, 0.118)), 0.05)

    def band(P):
        q = (P - hc) @ Rh
        az = np.degrees(np.arctan2(q[..., 1], q[..., 0]))
        el = np.degrees(np.arctan2(q[..., 2] - 0.005, np.hypot(q[..., 0], q[..., 1])))
        a = np.abs(az)
        top = np.interp(a, [0, 30, 90, 180], [21, 28, 26, 14])
        bot = np.interp(a, [0, 8, 34, 62, 100, 180], [-22, -28, -33, -18, 2, -2])
        b = np.maximum(el - top, bot - el)
        # the eyes: slanted almonds
        ex, ey = a - 30, el - 1.5 - (a - 30) * 0.24
        eye = np.hypot(ex / 23.0, ey / np.where(ey > 0, 11.0, 13.5)) - 1
        b = np.maximum(b, -eye * 12)
        k = math.pi / 180 * C.HR
        return smax(smax(shell(P) - 0.024, -shell(P) - 0.004, 0.004), b * k, 0.006)

    out["mask"] = mesh(band, hc - 0.29, hc + 0.29, 0.0042 * fine)
    kn = hc + Rh @ V(-C.HR * 1.06, 0, 0.02)
    out["knot"] = mesh(lambda P: ell(P, kn, Rh, (0.030, 0.036, 0.034)), kn - 0.07, kn + 0.07, 0.004 * fine)
    for i, (dy, dz) in enumerate(((0.04, 0.02), (-0.05, -0.07))):
        a, b, c = kn, kn + Rh @ V(-0.10, dy, dz + 0.02), kn + Rh @ V(-0.23, dy * 1.8, dz * 1.6 - 0.01)
        out[f"knottail{i}"] = mesh(
            lambda P: smax(smin(cone(P, a, b, 0.016, 0.030), cone(P, b, c, 0.030, 0.012), 0.02), np.abs((P - a) @ Rh[:, 1] - dy * ((P - a) @ -Rh[:, 0]) / 0.10) - 0.009, 0.006), hc - 0.62, hc + 0.3, 0.005 * fine
        )
    return out


def sack(n, back=0.0):
    def f(J, fine):
        Rc = J["Rc"]
        big = "skull" in J
        r = ((0.175, 0.240, 0.315) if big else (0.155, 0.215, 0.285))[n - 1]
        hand = J["wrR"] + J["RhandR"][:, 0] * 0.06
        neck = J["chs"] + Rc @ V(-0.20 - 0.02 * n, -0.10, 0.085)
        if big:
            neck = J["chs"] + Rc @ V(-0.27 - 0.02 * n, -0.15, 0.200) + V(-0.75, 0, 0.35) * back
        c = neck + V(-0.10 - 0.55 * r, 0.05, -0.95 * r - 0.02)
        ax = norm(neck - c)
        R = frame(ax, V(-1, 0, 0))
        out = {}

        def body(P):
            q = (P - c) @ R
            ang = np.arctan2(q[..., 1], q[..., 2])
            d = ell(P, c - ax * r * 0.10, R, (r * 1.02, r * 0.92, r * 0.98))
            d = smin(d, cone(P, c + ax * r * 0.55, neck, r * 0.55, 0.042), 0.06)
            # gathers running up to the neck, and the bars pushing at the cloth
            up = np.clip(q[..., 0] / r, 0, 1.4)
            d = d + 0.010 * np.cos(ang * 9) * up**1.5 * np.clip(1.6 - up, 0, 1)
            return d * 0.85

        out["sack"] = mesh(body, c - r * 1.6 - 0.05, c + r * 1.6 + 0.12, 0.0068 * fine)
        out["ropeneck"] = mesh(lambda P: smax(np.abs(np.linalg.norm((P - neck) - ((P - neck) @ ax)[..., None] * ax, axis=-1) - 0.046) - 0.014, np.abs((P - neck) @ ax) - 0.018), neck - 0.09, neck + 0.09, 0.004 * fine)
        top = neck + ax * 0.05
        out["sackneck"] = mesh(lambda P: cone(P, neck, top + ax * 0.02, 0.040, 0.062) + 0.006 * np.cos(np.arctan2((P - neck) @ R[:, 1], (P - neck) @ R[:, 2]) * 7), neck - 0.15, neck + 0.18, 0.005 * fine)
        mid = J["chs"] + Rc @ V(-0.02, -0.175, 0.185)
        if big:
            mid = J["chs"] + Rc @ V(-0.03, -0.165, 0.275)
        out["ropeback"] = mesh(lambda P: np.minimum(cone(P, neck, mid, 0.017, 0.017), cone(P, mid, hand, 0.017, 0.017)), np.minimum(neck, hand) - 0.2, np.maximum(neck, hand) + 0.2, 0.005 * fine)
        for k, (dx, dy, dz, tw) in enumerate([(0.06, 0.0, 0.0, 10), (0.085, 0.03, 0.035, -22), (0.055, -0.045, 0.02, 34)][:n]):  # the bars, peeping out
            b = neck + R @ V(dx, dy, dz)
            Rb = R @ C.rot(tw, -6, 20 + 30 * k)
            out[f"bar{k}"] = mesh(lambda P, b=b, Rb=Rb: box(P, b, Rb, (0.095, 0.045, 0.030), 0.008), b - 0.15, b + 0.15, 0.0045 * fine)
        return out

    return f


def tube(pts, r, name, leaves=0, seed=3):
    def f(J, fine):
        pts_ = [V(*p) for p in pts]
        out = {}

        def d(P):
            e = 1e9
            for a, b in zip(pts_[:-1], pts_[1:]):
                e = smin(e, cone(P, a, b, r, r), 0.02) if not np.isscalar(e) else cone(P, a, b, r, r)
            return e

        A = np.stack(pts_)
        out[name] = mesh(d, A.min(0) - 0.05, A.max(0) + 0.05, 0.0055 * fine)
        rng = np.random.default_rng(seed)
        for i in range(leaves):
            t = (i + 0.5) / leaves * (len(pts_) - 1)
            k = int(t)
            c = pts_[k] + (pts_[k + 1] - pts_[k]) * (t - k)
            side = 1 if i % 2 else -1
            dv = norm(V(side * 0.8, -0.4, -0.35 + rng.uniform(-0.2, 0.2)))
            R = frame(dv, V(0, -1, 0.4))
            cc = c + dv * 0.065
            out[f"leaf{i}"] = mesh(lambda P: ell(P, cc, R, (0.066, 0.034, 0.010)), cc - 0.09, cc + 0.09, 0.0042 * fine)
        return out

    return f


def with_props(p):
    if p.get("ready"):
        return p
    p = dict(p, ready=True)
    ex = list(p.get("extra", []))
    if p.get("mask"):
        ex.append(mask)
    if p.get("sack"):
        ex.append(sack(p["sack"], p.get("sackback", 0.0)))
    if p.get("vine") and not p.get("novine"):
        ex.append(tube(p["vine"], 0.024, "vine", leaves=7))
    p["extra"] = ex
    return p
