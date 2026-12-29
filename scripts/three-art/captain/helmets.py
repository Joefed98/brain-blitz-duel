"""
The two helmets for version A's body (human.py). put(…, "a1") is the soldier's: a layered combat shell, one large visor
over the whole upper face, a separate jaw guard with vents. put(…, "a2") is the pilot's: a taller shell with a crest
ridge, a wraparound visor and a breathing mask. Both sit on a ribbed neck seal that bends as the head turns.
q is the head's own space: x ahead, y to the side (mirrored), z up, the eyes at z 0.008.
"""
import math

import numpy as np

import human as H
from captain import V, cone, ell, norm, smax, smin
from hero import local, mesh, planes

I = np.eye(3)


def spline(x, xs, ys):
    from scipy.interpolate import PchipInterpolator

    return PchipInterpolator(xs, ys)(np.clip(x, xs[0], xs[-1]))


def az_of(q):
    return np.degrees(np.arctan2(q[..., 1], q[..., 0]))


def patch(q, top, bot, end, lean=0.0, k=0.004):
    """The part of the head between two lines (height against the angle round from the front), as far round as `end`."""
    a = az_of(q)
    d = smax(q[..., 2] - spline(a, *top), spline(a, *bot) - q[..., 2], k)
    return smax(d, (a - end - lean * q[..., 2]) * math.pi / 180 * 0.105, k)


def slot(q, c, along, out, half, wide):
    """A short groove at c, `along` its length, seen from `out`."""
    a = norm(np.asarray(along, float))
    o = norm(np.asarray(out, float))
    p = q - V(*c)
    return np.hypot(np.maximum(np.abs(p @ a) - half, 0), p @ np.cross(a, o)) - wide


# ------------------------------------------------------------------------------------------------- the shells

def shell1(q, lift=0.0):
    d = ell(q, V(-0.016, 0, 0.032), I, (0.126, 0.106, 0.116))
    d = smin(d, ell(q, V(-0.014, 0, -0.030), I, (0.100, 0.088, 0.080)), 0.030)
    return smax(d, planes(q, [((0.20, 0.97, 0.10), 0.0960), ((-0.40, 0.90, 0.12), 0.0980), ((0, 0.70, 0.71), 0.1290), ((0.03, 0, 1), 0.1370), ((0.66, 0.16, 0.73), 0.1300), ((-0.66, 0.15, 0.73), 0.1330), ((-1, 0.30, 0), 0.1330)], 0.012), 0.010) - lift


def shell2(q, lift=0.0):
    d = ell(q, V(-0.016, 0, 0.036), I, (0.128, 0.107, 0.116))
    d = smin(d, ell(q, V(-0.012, 0, -0.036), I, (0.102, 0.090, 0.080)), 0.034)
    return smax(d, planes(q, [((0.16, 0.98, 0.06), 0.0965), ((-0.15, 0.98, 0.10), 0.0975), ((-0.80, 0.52, 0.2), 0.1310)], 0.018), 0.012) - lift


def put(out, P_, J, kind, fine, plain):
    hc, Rh, Rc = J["hed"], J["Rh"], J["Rc"]
    hq = lambda P: local(P, hc, Rh)
    lo, hi = hc - 0.19, hc + 0.19
    part = lambda name, f, step=0.0032: out.__setitem__(name, mesh(lambda P: f(hq(P)), lo, hi, step * fine))
    skull = lambda q: H.head(hc + q @ Rh.T, J)
    line = lambda name, on, f, w=0.0017: None if plain else part(f"seam_{on}_{name}", lambda q: smax(fields[on](q) - 0.0015, f(q) - w, 0.0007), 0.0020)
    fields = {}

    # ---------------------------------------------------------------------------------------- the neck seal
    a0 = J["nck"] + Rc @ V(0.004, 0, -0.006)
    a1 = hc + Rh @ V(-0.020, 0, -0.088)
    rings = 3 if plain else 5

    def along(P):
        u, v = (P - a0) @ Rc[:, 2], (a1 - P) @ Rh[:, 2]
        return u, v, u / np.maximum(u + v, 0.02)

    def seal(P):
        u, v, t = along(P)
        rib = 0.0044 * np.sqrt(np.abs(np.sin(np.clip(t, 0, 1) * math.pi * rings)) + 0.02)
        return smax(H.neck(P, J) - 0.0022 - rib, smax(-u, -v - 0.02, 0.003), 0.002)

    n0, n1 = np.minimum(a0, a1) - 0.13, np.maximum(a0, a1) + 0.13
    out["neckseal"] = mesh(seal, n0, n1, 0.0030 * fine)
    out["armourneck"] = mesh(lambda P: smax(H.neck(P, J) - 0.0100, np.abs(along(P)[0] + 0.004) - 0.0065, 0.005), n0, n1, 0.0034 * fine)

    if kind == "a1":
        # the shell, and the lid that sits over it as a brim
        rim = ([0, 24, 50, 78, 104, 140, 180], [0.066, 0.066, 0.060, 0.040, 0.022, -0.010, -0.018])
        fields["shellhelm"] = lambda q: smax(shell1(q), -(q[..., 2] + 0.088 + 0.30 * np.clip(q[..., 0], -0.12, 0.1)), 0.005)
        lid = lambda q: smax(shell1(q, 0.0075) - 0.0050 * np.exp(-(((q[..., 2] - spline(az_of(q), *rim)) / 0.012) ** 2)), (spline(az_of(q), *rim) - q[..., 2]) * 0.9, 0.0035)
        fields["armourlid"] = lid
        part("shellhelm", fields["shellhelm"], 0.0036)
        part("armourlid", lid, 0.0034)
        line("lid", "armourlid", lambda q: smax(np.abs(q[..., 1] - 0.034 - 0.10 * np.clip(-q[..., 0], -0.05, 0.1)), 0.076 - q[..., 2], 0.001))
        # the visor: one shield, brow to upper lip, ear to ear
        glass = lambda q: ell(q, V(-0.004, 0, 0.004), I, (0.1270, 0.1035, 0.165))
        top = ([0, 30, 60, 90], [0.064, 0.063, 0.054, 0.034])
        bot = ([0, 16, 34, 56, 76, 90], [-0.050, -0.049, -0.044, -0.034, -0.012, 0.004])
        # the jaw guard: its own plate, flat faces and a chin
        jaw = lambda q: planes(q, [((0.99, 0, 0.12), 0.1090), ((0.84, 0.53, 0.02), 0.1040), ((0.42, 0.90, -0.02), 0.0980), ((0.05, 0.99, -0.06), 0.0920), ((0.88, 0, -0.48), 0.1480), ((0.50, 0.42, -0.76), 0.1370), ((0.05, 0.55, -0.83), 0.1180), ((0, 0, -1), 0.1250), ((-1, 0, -0.55), 0.020), ((0, 0, 1), 0.02)], 0.0045)
        jtop = ([0, 16, 34, 56, 76, 90, 120], [-0.0580, -0.0570, -0.0520, -0.0420, -0.0200, -0.0100, -0.0100])
        guard = lambda q: smax(jaw(q), (q[..., 2] - spline(az_of(q), *jtop)) * 0.9, 0.003)
        fields["armourjaw"] = guard
        part("armourjaw", guard, 0.0032)
        line("chin", "armourjaw", lambda q: np.abs(q[..., 1] - 0.0240 - 0.22 * (q[..., 2] + 0.090)))
        for i in range(2 if plain else 3):
            c = (0.0760 - i * 0.0135, 0.066 + i * 0.0085, -0.0745 + i * 0.0040)
            part(f"vent{i}", lambda q, c=c: smax(guard(q) - 0.0012, slot(q, c, (-0.30, 0.10, -1), (0.62, 0.78, 0), 0.0100, 0.0030 if not plain else 0.0042), 0.0006), 0.0022)
        # where the visor turns: a boss at each temple
        boss = lambda q, r, o: smax(np.hypot(q[..., 0] + 0.012, q[..., 2] - 0.004) - r, np.abs(q[..., 1] - 0.080) - o, 0.004)
        part("armourboss", lambda q: boss(q, 0.0250, 0.0240), 0.0030)
        part("trimboss", lambda q: smax(boss(q, 0.0165, 0.0262), -boss(q, 0.0085, 0.05), 0.001), 0.0024)
        end, lean = 82, 0
        J["visor"] = {"face": True, "glow": 0.60, "glare": ((-66, -53, 0.85), (-49, -46, 0.60)), "hi": 60}
    else:
        dome = lambda q: smax(shell2(q), -(q[..., 2] + 0.094 + 0.30 * np.clip(q[..., 0], -0.12, 0.1)), 0.005)
        # open at the front for the mask: the cheek pieces come forward beside it
        cheek = lambda q: (spline(q[..., 2], [-0.12, -0.085, -0.050, -0.020], [58, 50, 45, 44]) - az_of(q)) * math.pi / 180 * 0.105
        fields["shellhelm"] = lambda q: smax(dome(q), smin(cheek(q), -(q[..., 2] + 0.020), 0.004), 0.005)
        part("shellhelm", fields["shellhelm"], 0.0034)
        line("side", "shellhelm", lambda q: smax(np.abs(q[..., 2] + 0.052 - 0.25 * (q[..., 0] + 0.02)), q[..., 0] - 0.030, 0.001))
        # the crest ridge, high over the crown, with a gold line along it
        ang = lambda q: np.where(np.arctan2(q[..., 2], q[..., 0]) < -1.6, np.arctan2(q[..., 2], q[..., 0]) + 2 * math.pi, np.arctan2(q[..., 2], q[..., 0])) * 180 / math.pi
        tall = lambda q: spline(ang(q), [28, 42, 70, 115, 160, 196], [0.003, 0.010, 0.0150, 0.0160, 0.011, 0.003])
        wide = lambda q: spline(ang(q), [28, 60, 115, 196], [0.0160, 0.0270, 0.0290, 0.0150])
        ridge = lambda q, l=0.0, w=0.0: smax(smax(shell2(q) - tall(q) - l, (q[..., 1] - wide(q) - w + 0.70 * np.maximum(shell2(q), 0)) * 0.85, 0.004), np.maximum(30 - ang(q), ang(q) - 195) * 0.0020, 0.003)
        part("armourridge", ridge, 0.0032)
        part("trimridge", lambda q: smax(ridge(q, 0.0022), q[..., 1] - 0.0066, 0.001), 0.0026)
        glass = lambda q: ell(q, V(-0.006, 0, 0.012), I, (0.1290, 0.1030, 0.155))
        top = ([0, 30, 60, 90, 112], [0.060, 0.061, 0.055, 0.042, 0.030])
        bot = ([0, 9, 20, 36, 60, 90, 112], [-0.018, -0.024, -0.036, -0.038, -0.030, -0.010, 0.008])
        brim = lambda q: smax(shell2(q, 0.0085), patch(q, (top[0], [t + 0.017 for t in top[1]]), (top[0], [t + 0.002 for t in top[1]]), 118), 0.004)
        part("armourbrim", brim, 0.0032)
        # his jaw in the under-suit's cloth, and the mask over the mouth and nose
        part("clothjaw", lambda q: smax(skull(q) - 0.0050, q[..., 2] + 0.02, 0.004), 0.0036)

        def mask(q):
            d = ell(q, V(0.078, 0, -0.070), I, (0.058, 0.052, 0.047))
            d = smin(d, cone(q, V(0.092, 0, -0.050), V(0.112, 0, -0.014), 0.026, 0.012), 0.016)
            d = smin(d, ell(q, V(0.060, 0.030, -0.076), I, (0.040, 0.034, 0.032)), 0.014)
            return smax(d, planes(q, [((0.98, 0.10, 0.18), 0.1130), ((0.80, 0.58, 0.05), 0.1010), ((0.78, 0.10, -0.62), 0.1370), ((0, 0.1, -1), 0.1180)], 0.008), 0.006)

        part("breather", mask, 0.0030)
        fields["armourvalve"] = lambda q: smax(mask(q) - 0.0060, smax(np.abs(q[..., 2] + 0.074) - 0.0230 + 0.30 * q[..., 1], q[..., 1] - 0.0270, 0.004), 0.003)
        part("armourvalve", fields["armourvalve"], 0.0026)
        for i in range(2 if plain else 3):
            part(f"vent{i}", lambda q, i=i: smax(fields["armourvalve"](q) - 0.0012, slot(q, (0.11, 0, -0.0655 - i * 0.0085), (0, 1, 0), (1, 0, 0), 0.0115 - i * 0.0018, 0.0021), 0.0006), 0.0022)
        d_ = norm(V(0.62, 0.74, -0.22))
        c_ = V(0.074, 0.047, -0.080)
        port = lambda q, r, o: smax(np.linalg.norm(np.cross(q - c_, d_), axis=-1) - r, np.abs((q - c_) @ d_) - o, 0.003)
        part("armourport", lambda q: port(q, 0.0150, 0.0160), 0.0026)
        part("trimport", lambda q: smax(port(q, 0.0112, 0.0180), -port(q, 0.0050, 0.05), 0.001), 0.0022)
        end, lean = 94, -90
        J["visor"] = {"face": False, "glow": 0.60, "glare": ((-40, -22, 0.90), (-17, -12, 0.65)), "hi": 15}

        # what the thief's mask is tied over, and its upper and lower edges (props.hood)
        J["skull"] = lambda P, lift=0.0: smin(smin(shell2(hq(P)), glass(hq(P)) - 0.0045, 0.010), H.head(P, J), 0.010) - lift
        J["hood"] = ([22, 27, 28, 22, 14], [-14, -17, -20, -17, -8, -8])
    ahead = lambda q: -q[..., 0] - 0.032
    part("rimvisor", lambda q: smax(smax(glass(q) - 0.0005, patch(q, top, bot, end, lean) - 0.0065, 0.002), ahead(q)), 0.0030)
    part("visor", lambda q: smax(smax(glass(q) - 0.0045, patch(q, top, bot, end, lean), 0.003), ahead(q)), 0.0026)
    J["face"] = lambda P: H.head(P, J)
