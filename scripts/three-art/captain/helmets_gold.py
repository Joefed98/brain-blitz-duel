"""
Two helmets with one gold visor over the whole face, for Joe's pick, on the body of human.py. put(…, "g1") is the broad one:
a wide slab-sided shell, a stepped brow plate and a square jaw guard whose cheek blades frame the glass. put(…, "g2") is the
sleek one: a swept-back shell, a brow that runs up and back as two blades, a narrow keeled jaw. Both are cut in flat faces and
close on a gasket at the neck. q is the head's own space: x ahead, y to the side (mirrored), z up, the eyes at z 0.008.
"""
import math

import numpy as np

import human as H
from captain import V, poly2, smax
from helmets import az_of, slot
from hero import BOLT, local, mesh, planes

RAD = math.pi / 180 * 0.110
line = lambda q, a, z: np.interp(az_of(q), a, z)
up = lambda q, a, z, k=0.95: (line(q, a, z) - q[..., 2]) * k  # below nought above the line
down = lambda q, a, z, k=0.95: (q[..., 2] - line(q, a, z)) * k

SHELL = {
    "g1": [((0.02, 0, 1), 0.1400), ((0, 0.66, 0.75), 0.1520), ((0, 1, 0.10), 0.1130), ((0, 0.95, -0.30), 0.1160), ((-1, 0, 0.06), 0.1420), ((-0.72, 0.69, 0.05), 0.1500), ((-0.72, 0, 0.70), 0.1720), ((-0.5, 0.55, 0.67), 0.1660),
           ((0.64, 0, 0.77), 0.1480), ((0.52, 0.52, 0.68), 0.1500), ((1, 0, 0.10), 0.1230), ((0.70, 0.72, 0.04), 0.1300), ((-0.45, 0, -0.89), 0.1300)],
    "g2": [((-0.10, 0, 0.99), 0.1350), ((-0.05, 0.60, 0.80), 0.1360), ((0.04, 0.99, 0.12), 0.1010), ((-0.30, 0.95, -0.10), 0.1060), ((-0.90, 0, 0.42), 0.1740), ((-0.66, 0.74, 0.10), 0.1400), ((-0.70, 0, -0.71), 0.1200),
           ((0.58, 0, 0.81), 0.1400), ((0.46, 0.50, 0.73), 0.1380), ((1, 0, 0.20), 0.1210), ((0.66, 0.75, 0.05), 0.1130), ((0, 0, -1), 0.1100)],
}
GLASS = {
    "g1": [((1, 0, -0.04), 0.1330), ((0.84, 0.54, -0.02), 0.1290), ((0.42, 0.91, 0), 0.1200), ((0.80, 0, 0.60), 0.1300), ((0.86, 0, -0.50), 0.1440)],
    "g2": [((0.97, 0.22, -0.06), 0.1270), ((0.74, 0.67, 0), 0.1180), ((0.24, 0.97, 0), 0.1035), ((0.82, 0, 0.57), 0.1230), ((0.90, 0.1, -0.42), 0.1420)],
}
JAW = {
    "g1": [((1, 0, -0.06), 0.1420), ((0.76, 0.65, -0.04), 0.1310), ((0.10, 0.99, -0.02), 0.1190), ((0.84, 0, -0.54), 0.1640), ((0.42, 0.52, -0.74), 0.1560), ((0, 0.55, -0.84), 0.1440), ((0, 0, -1), 0.1330), ((-1, 0, 0), 0.030)],
    "g2": [((0.93, 0.36, -0.06), 0.1310), ((0.62, 0.78, -0.10), 0.1130), ((0.10, 0.99, -0.12), 0.1085), ((0.84, 0.10, -0.53), 0.1580), ((0.36, 0.56, -0.75), 0.1360), ((0, 0, -1), 0.1300), ((-1, 0, -0.25), 0.050)],
}
# the glass: its upper and lower edges by the angle round from the front, and how far round it goes
EDGE = {
    "g1": (([0, 36, 66], [0.0400, 0.0580, 0.0540]), ([0, 7, 25, 47, 66], [-0.0340, -0.0420, -0.0690, -0.0330, -0.0080]), 65),
    "g2": (([0, 22, 52, 84], [0.0300, 0.0470, 0.0640, 0.0560]), ([0, 13, 40, 84], [-0.0680, -0.0620, -0.0260, 0.0340]), 80),
}


def put(out, P_, J, kind, fine, plain):
    hc, Rh, Rc = J["hed"], J["Rh"], J["Rc"]
    hq = lambda P: local(P, hc, Rh)
    part = lambda name, f, step=0.0032: out.__setitem__(name, mesh(lambda P: f(hq(P)), hc - 0.21, hc + 0.21, step * fine))
    top, bot, end = EDGE[kind]
    g1 = kind == "g1"

    # ---------------------------------------------------------------------------------------- the gasket at the neck
    a0, a1 = J["nck"] + Rc @ V(0.004, 0, -0.006), hc + Rh @ V(-0.018, 0, -0.094)

    def along(P):
        u, v = (P - a0) @ Rc[:, 2], (a1 - P) @ Rh[:, 2]
        return u, v, u / np.maximum(u + v, 0.02)

    fat = 0.0130 if g1 else 0.0075

    def seal(P):
        u, v, t = along(P)
        rib = 0.0044 * np.sqrt(np.abs(np.sin(np.clip(t, 0, 1) * math.pi * (2 if plain else 3))) + 0.02)
        return smax(H.neck(P, J) - fat - rib, smax(-u, -v - 0.03, 0.003), 0.002)

    n0, n1 = np.minimum(a0, a1) - 0.15, np.maximum(a0, a1) + 0.15
    out["neckseal"] = mesh(seal, n0, n1, 0.0032 * fine)
    out["armourneck"] = mesh(lambda P: smax(H.neck(P, J) - fat - 0.0110, np.abs(along(P)[0] + 0.001) - 0.0105, 0.005), n0, n1, 0.0034 * fine)

    # ---------------------------------------------------------------------------------------- the shell, the glass, the brow, the jaw
    shell = lambda q, lift=0.0: planes(q, SHELL[kind], 0.0060) - lift
    glass = lambda q: planes(q, GLASS[kind], 0.0200 if g1 else 0.0240)
    window = lambda q, m=0.0: smax(smax(down(q, *top), up(q, *bot), 0.002) - m, (az_of(q) - end) * RAD - m, 0.002)
    ahead = lambda q: 0.012 - q[..., 0]
    # the shell is open at the front: the glass above, the jaw guard below
    face = ([0, 22, 52, 84], [t + 0.012 for t in np.interp([0, 22, 52, 84], *top)])
    part("shellhelm", lambda q: smax(shell(q), -smax(down(q, *face), (az_of(q) - (70 if g1 else 78)) * RAD, 0.003), 0.003))
    part("rimvisor", lambda q: smax(smax(glass(q) - 0.0010, window(q, 0.0060), 0.002), ahead(q)), 0.0030)
    part("visor", lambda q: smax(smax(glass(q) - 0.0040, window(q), 0.002), ahead(q)), 0.0026)

    if g1:
        lift = lambda q: np.interp(az_of(q), [0, 40, 70, 110], [0.0200, 0.0190, 0.0130, 0.0080])
        tall = ([0, 36, 66, 108], [t + d for t, d in zip((0.0400, 0.0580, 0.0540, 0.0360), (0.0480, 0.0400, 0.0360, 0.0320))])
        low = ([0, 36, 66, 108], [0.0430, 0.0610, 0.0570, 0.0360])
        brow = lambda q: smax(smax(shell(q) - lift(q), smax(down(q, *tall), up(q, *low), 0.004), 0.004), (az_of(q) - 106) * RAD, 0.004)
        block = lambda q, l=0.0: smax(shell(q) - 0.0260 - l, smax(q[..., 1] - 0.0300 - 0.30 * (q[..., 2] - 0.05), np.maximum(0.0370 - q[..., 2], q[..., 2] - 0.1140) * 0.9, 0.003), 0.004)
        part("heavyblock", lambda q: smax(block(q), 0.02 - q[..., 0], 0.004), 0.0030)
        # his bolt, in gold, on the forehead plate
        out["trimbrowbolt"] = mesh(lambda P: smax(smax(block(hq(P), 0.0024), poly2(-((P - hc) @ Rh)[..., 1], ((P - hc) @ Rh)[..., 2] - 0.0770, np.array(BOLT) * (0.24 if plain else 0.205)), 0.0008), 0.02 - hq(P)[..., 0], 0.001), hc - 0.21, hc + 0.21, 0.0019 * fine)
        # two rails over the crown
        crown = lambda q: smax(smax(shell(q) - 0.0120, np.abs(q[..., 1] - 0.0560) - 0.0150, 0.004), 0.062 - q[..., 2] + 0.45 * np.clip(q[..., 0], 0, 1), 0.004)
        jtop = ([0, 7, 25, 47, 64, 68, 92, 130], [-0.0390, -0.0470, -0.0740, -0.0380, -0.0130, 0.0460, 0.0360, 0.0100])
        temple = (-0.034, 0.0060, 0.0360)
    else:
        lift = lambda q: np.interp(az_of(q), [0, 30, 80, 150], [0.0160, 0.0150, 0.0150, 0.0130])
        tall = ([0, 22, 52, 84, 120, 152], [0.0560, 0.0700, 0.0840, 0.0860, 0.0900, 0.0920])
        low = ([0, 22, 52, 84, 120, 152], [0.0335, 0.0505, 0.0675, 0.0610, 0.0700, 0.0890])
        brow = lambda q: smax(smax(shell(q) - lift(q), smax(down(q, *tall), up(q, *low), 0.003), 0.003), (az_of(q) - 151) * RAD, 0.004)
        crown = lambda q: smax(smax(shell(q) - 0.0090 + 0.30 * q[..., 1], q[..., 1] - 0.0230 + 0.10 * q[..., 0], 0.004), 0.040 - q[..., 2] + np.clip(q[..., 0], 0, 1) * 0.55, 0.004)
        jtop = ([0, 13, 40, 84, 98, 128], [-0.0730, -0.0670, -0.0310, 0.0290, 0.0220, -0.0700])
        temple = (-0.044, -0.0120, 0.0300)
    part("heavybrow", brow, 0.0030)
    part("armourcrown", crown, 0.0034)
    jaw = lambda q: smax(planes(q, JAW[kind], 0.0045), down(q, *jtop, 0.85), 0.003)
    part("heavyjaw", jaw, 0.0030)
    if not plain:
        ln = lambda name, f: part(f"seam_heavyjaw_{name}", lambda q: smax(jaw(q) - 0.0015, f(q) - 0.0016, 0.0007), 0.0020)
        ln("chin", lambda q: np.abs(q[..., 1] - (0.0300 if g1 else 0.0230) - (-0.42 if g1 else 0.45) * (q[..., 2] + 0.090)))
        if g1:
            ln("cheek", lambda q: smax(np.abs(q[..., 2] + 0.030 + 0.25 * (q[..., 0] - 0.02)), q[..., 0] - 0.068, 0.001))
    for i in range(1 if g1 or plain else 3):  # the vents: one long slot under each cheek, or three short ones
        c = (0.0860, 0.0880, -0.0800) if g1 else (0.0740 - i * 0.0150, 0.0560 + i * 0.0110, -0.0720 + i * 0.0070)
        part(f"vent{i}", lambda q, c=c: smax(np.abs(jaw(q)) - 0.0016, slot(q, c, (-0.62, 0.58, 0.52) if g1 else (-0.55, 0.20, -0.80), (0.60, 0.80, 0), 0.0200 if g1 else 0.0085, 0.0034 if g1 else 0.0026), 0.0006), 0.0022)
    if not g1:  # a gold line along the keel of the crown
        part("trimkeel", lambda q: smax(crown(q) - 0.0020, q[..., 1] - 0.0050, 0.001), 0.0024)
        J["visor"] = {"face": False, "gold": True, "glow": 0.42, "glare": ((-44, -31, 0.34), (-27, -23, 0.26)), "hi": 90}
        J["face"] = lambda P: H.head(P, J)
        return

    # a plate at each temple with his bolt cut in gold
    cx, cz, r = temple
    side = lambda q: np.stack([np.abs(q[..., 0] - cx), np.abs(q[..., 2] - cz), q[..., 1]], -1)
    base = lambda q, l=0.0, g=0.0: smax(shell(q) - (0.0120 if g1 else 0.0080) - l, smax(planes(side(q), [((1, 0, 0), r), ((0, 1, 0), r * 0.92), ((0.71, 0.71, 0), r * 1.08)], 0.002) + g, 0.05 - q[..., 1], 0.003), 0.003)
    part("armourtemple", base, 0.0028)
    if not plain:
        s = r / 0.200
        part("trimtemple", lambda q: smax(base(q, 0.0022), poly2(-(q[..., 0] - cx) / s, (q[..., 2] - cz) / s, np.array(BOLT)) * s, 0.0008), 0.0018)

    J["visor"] = {"face": False, "gold": True, "glow": 0.42, "glare": ((-44, -31, 0.34), (-27, -23, 0.26)), "hi": 90}
    J["face"] = lambda P: H.head(P, J)
