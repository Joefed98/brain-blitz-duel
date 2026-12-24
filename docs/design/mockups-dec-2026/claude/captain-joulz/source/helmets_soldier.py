"""
Three helmets for Joe's pick, all on one build: broad, heavy, a smooth dome, a plain square jaw. No crest, no peak, no wings, nothing cut into points.
They differ only in quiet things: the outline of the glass, the vents on the jaw, where the bolt sits, and the seal at the neck.
s1: a wide band with its corners cut off; three level slots on each cheek; the bolt on the ear discs; a seal of two broad rings.
s2: a deep shield down to the chin; three round vents on each cheek; a small bolt let into the forehead; a smooth sleeve with one ring.
s3: a square glass that runs back to each temple as a narrower strip; two slanting slots on each cheek; the bolt large on the side plate; a fine-ribbed seal.
q is the head's own space: x ahead, y to the side (mirrored), z up, the eyes at z 0.008.
"""
import math

import numpy as np

import human as H
from captain import V, poly2, smax, smin
from helmets import az_of, slot
from helmets_gold import RAD, down, up
from hero import BOLT, local, mesh, planes


def dome(q, c, r, n=2.6):
    """A rounded, slab-sided egg."""
    p, r = np.abs(q - V(*c)), np.asarray(r, float)
    k0 = np.maximum(((p / r) ** n).sum(-1), 1e-9) ** (1 / n)
    g = np.sqrt((((p / r) ** (n - 1) / r) ** 2).sum(-1)) * k0 ** (1 - n)
    return (k0 - 1) / np.maximum(g, 1e-6)


# the glass's upper and lower edges by the angle round from the front, and how far round it goes
EDGE = {
    "s1": (([0, 46, 60, 66], [0.0500, 0.0520, 0.0440, 0.0330]), ([0, 34, 50, 66], [-0.0360, -0.0360, -0.0240, 0.0040]), 65),
    "s2": (([0, 30, 56, 66], [0.0500, 0.0530, 0.0500, 0.0360]), ([0, 14, 28, 42, 56, 66], [-0.0640, -0.0625, -0.0560, -0.0400, -0.0130, 0.0160]), 65),
    "s3": (([0, 50, 80], [0.0480, 0.0510, 0.0480]), ([0, 40, 47, 80], [-0.0420, -0.0400, -0.0020, 0.0060]), 79),
}
SEAL = {"s1": (0.0135, 0.0050, 2), "s2": (0.0120, 0.0, 1), "s3": (0.0130, 0.0032, 5)}


def put(out, P_, J, kind, fine, plain):
    hc, Rh, Rc = J["hed"], J["Rh"], J["Rc"]
    hq = lambda P: local(P, hc, Rh)
    part = lambda name, f, step=0.0032: out.__setitem__(name, mesh(lambda P: f(hq(P)), hc - 0.21, hc + 0.21, step * fine))
    top, bot, end = EDGE[kind]

    # ---------------------------------------------------------------------------------------- the seal at the neck
    a0, a1 = J["nck"] + Rc @ V(0.004, 0, -0.006), hc + Rh @ V(-0.018, 0, -0.094)

    def along(P):
        u, v = (P - a0) @ Rc[:, 2], (a1 - P) @ Rh[:, 2]
        return u, v, u / np.maximum(u + v, 0.02)

    fat, deep, count = SEAL[kind]

    def seal(P):
        u, v, t = along(P)
        rib = deep * np.sqrt(np.abs(np.sin(np.clip(t, 0, 1) * math.pi * (min(count, 3) if plain else count))) + 0.02)
        return smax(H.neck(P, J) - fat - rib, smax(-u, -v - 0.03, 0.003), 0.002)

    n0, n1 = np.minimum(a0, a1) - 0.15, np.maximum(a0, a1) + 0.15
    out["neckseal"] = mesh(seal, n0, n1, (0.0024 if kind == "s3" else 0.0032) * fine)
    ring = {"s1": (0.0235, 0.0095), "s2": (0.0250, 0.0150), "s3": (0.0225, 0.0080)}[kind]
    out["armourneck"] = mesh(lambda P: smax(H.neck(P, J) - ring[0], np.abs(along(P)[0] + 0.001) - ring[1], 0.005), n0, n1, 0.0034 * fine)

    # ---------------------------------------------------------------------------------------- the dome, the glass, the jaw
    egg = lambda q: dome(q, (-0.006, 0, 0.022), (0.147, 0.1250, 0.1290), 2.75)
    skirt = lambda q: planes(q, [((0, 1, 0.06), 0.1180), ((-1, 0, 0.04), 0.1430), ((-0.72, 0.69, 0), 0.1480), ((-0.42, 0, -0.91), 0.1300), ((0.1, 0.5, -0.86), 0.1430), ((1, 0, 0), 0.110)], 0.0220)
    shell = lambda q: smax(smin(egg(q), smax(skirt(q), q[..., 2] - 0.030, 0.02), 0.030), q[..., 0] - 0.142, 0.01)
    glass = lambda q: smax(dome(q, (0.0, 0, 0.000), (0.1370, 0.1190, 0.1500), 2.6), -0.066 - q[..., 2], 0.004)
    window = lambda q, m=0.0: smax(smax(down(q, *top), up(q, *bot, 0.88), 0.003) - m, (az_of(q) - end) * RAD - m, 0.003)
    ahead = lambda q: 0.012 - q[..., 0]
    face = lambda q, m: smax(down(q, top[0], [t + m for t in top[1]]), (az_of(q) - end - m * 520) * RAD, 0.006)
    part("shellhelm", lambda q: smax(shell(q), -face(q, 0.012), 0.004))
    part("rimvisor", lambda q: smax(smax(glass(q) - 0.0030, window(q, 0.0062), 0.002), ahead(q)), 0.0028)
    part("visor", lambda q: smax(smax(glass(q) - 0.0060, window(q), 0.002), ahead(q)), 0.0024)

    # the seat of the glass: a thick, level band over the brow that runs straight back into the side plate
    r = 100
    zt, zb = ([0, 50, 80, 120], [0.0880, 0.0900, 0.0880, 0.0800]), ([*[a for a in top[0] if a <= 56], 70, 120], [t + 0.0060 for a, t in zip(*top) if a <= 56] + [0.0540, 0.0480])
    band = lambda q: smax(smax(shell(q) - np.interp(az_of(q), [0, 50, r], [0.0092, 0.0110, 0.0110]), smax(down(q, *zt), up(q, *zb), 0.004), 0.007), (az_of(q) - r) * RAD, 0.004)
    part("heavybrow", band, 0.0030)

    # the side plate: a flat slab over each ear, its corners cut
    flat = lambda q, l=0.0: smax(smax(shell(q) - 0.0130 - l, np.abs(q[..., 1] - 0.10) - 0.0360 - l, 0.004), 0.05 - q[..., 1], 0.003)
    SP = [(0.052, 0.050), (0.052, -0.046), (0.030, -0.082), (-0.036, -0.082), (-0.078, -0.044), (-0.078, 0.034), (-0.060, 0.050)]
    side = lambda q, l=0.0: smax(flat(q, l), poly2(q[..., 0], q[..., 2], np.array(SP)), 0.004)
    part("armourside", side, 0.0030)

    # the jaw: one square guard in broad flat faces; its upper edge follows the glass, and a plain chin plate stands on it
    jt = ([*bot[0], end + 5, end + 9, 104, 140], [b - 0.0060 for b in bot[1]] + [top[1][-1] - 0.004, 0.0360, 0.0240, -0.010])
    FACES = [((1, 0, -0.05), 0.1420), ((0.76, 0.65, -0.03), 0.1330), ((0.06, 1, 0), 0.1210), ((0.86, 0, -0.52), 0.1640), ((0.44, 0.52, -0.73), 0.1590), ((0, 0.55, -0.84), 0.1470), ((0, 0, -1), 0.1320), ((-1, 0, 0), 0.030)]
    jaw = lambda q: smax(planes(q, FACES, 0.0060), down(q, *jt, 0.86), 0.004)
    part("heavyjaw", jaw, 0.0028)
    wide = {"s1": 0.0400, "s2": 0.0440, "s3": 0.0460}[kind]
    part("armourchin", lambda q: smax(smax(planes(q, FACES, 0.0060) - 0.0070, smax(down(q, *jt, 0.86) + 0.0050, q[..., 1] - wide - 0.30 * (q[..., 2] + 0.09), 0.003), 0.004), 0.03 - q[..., 0], 0.003), 0.0028)

    # two panel lines over the dome and one round the back: flush, nothing stands on it
    if not plain:
        ln = lambda name, f: part(f"seam_shellhelm_{name}", lambda q: smax(shell(q) - 0.0015, f(q), 0.0007), 0.0021)
        ln("top", lambda q: smax(np.abs(q[..., 1] - 0.0540) - 0.0016, 0.060 - q[..., 2], 0.001))
        ln("back", lambda q: smax(np.abs(q[..., 2] - 0.0200) - 0.0016, q[..., 0] + 0.085, 0.001))

    # the vents, cut into each cheek
    cut = lambda name, f: part(name, lambda q: smax(np.abs(jaw(q)) - 0.0016, f(q), 0.0006), 0.0020)
    fat_ = 1.35 if plain else 1.0
    if kind == "s1":
        for i in range(2 if plain else 3):
            cut(f"vent{i}", lambda q, i=i: slot(q, (0.0900, 0.0720, -0.0560 - i * (0.0190 if plain else 0.0150)), (-0.55, 0.83, 0), (0.78, 0.62, 0), 0.0170 - 0.0024 * i, 0.0032 * fat_))
    elif kind == "s2":
        for i, c in enumerate([(0.1010, 0.0660, -0.0850), (0.0880, 0.0810, -0.0730), (0.0740, 0.0940, -0.0590)]):  # they follow the edge of the glass
            cut(f"vent{i}", lambda q, c=c: slot(q, c, (0, 0, 1), (0.72, 0.69, 0), 0.0, 0.0060 * fat_))
    else:
        for i in range(2):
            cut(f"vent{i}", lambda q, i=i: slot(q, (0.0800 - i * 0.0170, 0.0780 + i * 0.0130, -0.0720), (-0.36, 0.30, 0.88), (0.72, 0.69, 0), 0.0155, 0.0036 * fat_))

    # a plain disc on the side plate, where he hears
    cx, cz, R = (-0.0140, -0.0120, 0.0330) if kind == "s1" else (-0.0140, -0.0120, 0.0260)
    if kind != "s3":
        part("armourear", lambda q: smax(flat(q, 0.0060), np.hypot(q[..., 0] - cx, q[..., 2] - cz) - R, 0.004), 0.0028)

    # his bolt, lit
    B = np.array(BOLT)
    if kind == "s1":
        k = 0.205
        part("earlighttemple", lambda q: smax(flat(q, 0.0084), poly2(-(q[..., 0] - cx) / k, (q[..., 2] - cz) / k, B) * k, 0.0008), 0.0018)
    elif kind == "s2":
        k = 0.130 if not plain else 0.18
        out["earlightbolt"] = mesh(lambda P: smax(smax(shell(hq(P)) - 0.0060, poly2(-((P - hc) @ Rh)[..., 1], ((P - hc) @ Rh)[..., 2] - 0.1165, B * k), 0.0008), 0.02 - hq(P)[..., 0], 0.001), hc - 0.21, hc + 0.21, 0.0018 * fine)
    else:
        k = 0.26
        part("earlightbolt", lambda q: smax(smax(flat(q, 0.0022), poly2(-(q[..., 0] + 0.012) / k, (q[..., 2] + 0.0140) / k, B) * k, 0.0008), 0.04 - q[..., 1], 0.001), 0.0018)

    J["visor"] = {"face": False, "glow": 0.50, "glare": ((-44, -31, 0.42), (-27, -23, 0.32)), "hi": 90}
    J["face"] = lambda P: H.head(P, J)
