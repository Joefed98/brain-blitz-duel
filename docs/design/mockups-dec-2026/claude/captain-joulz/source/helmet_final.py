"""
The Captain's helmet, final. It keeps the broad, heavy build of option 1 (helmets_gold.py, "g1") and changes the four shapes that give a helmet its face:
the visor drops a lightning fang down each cheek; the brow is two split wings that sweep up and back past the head; the crest is three plates stepping back
over the crown, the first a spearhead between the wings; the cheek guards are separate blades hung from the temples. Its lights are cyan.
q is the head's own space: x ahead, y to the side (mirrored), z up, the eyes at z 0.008.
"""
import math

import numpy as np

import human as H
from captain import V, poly2, smax
from helmets import az_of, slot
from helmets_gold import RAD, down, up
from hero import BOLT, local, mesh, planes

SHELL = [((0.02, 0, 1), 0.1360), ((0, 0.66, 0.75), 0.1480), ((0, 1, 0.10), 0.1120), ((0, 0.95, -0.30), 0.1150), ((-1, 0, 0.06), 0.1420), ((-0.72, 0.69, 0.05), 0.1480), ((-0.72, 0, 0.70), 0.1700), ((-0.5, 0.55, 0.67), 0.1620),
         ((0.64, 0, 0.77), 0.1440), ((0.52, 0.52, 0.68), 0.1460), ((1, 0, 0.10), 0.1230), ((0.70, 0.72, 0.04), 0.1300), ((-0.45, 0, -0.89), 0.1300)]
GLASS = [((0.985, 0.17, -0.04), 0.1310), ((0.80, 0.60, -0.02), 0.1270), ((0.40, 0.92, 0), 0.1140), ((0.80, 0, 0.60), 0.1300), ((0.84, 0.10, -0.52), 0.1520)]
JAW = [((1, 0, -0.06), 0.1400), ((0.76, 0.65, -0.04), 0.1290), ((0.10, 0.99, -0.02), 0.1150), ((0.84, 0, -0.54), 0.1620), ((0.42, 0.52, -0.74), 0.1540), ((0, 0.55, -0.84), 0.1430), ((0, 0, -1), 0.1330), ((-1, 0, 0), 0.030)]
TOP = ([0, 12, 40, 66], [0.0270, 0.0360, 0.0560, 0.0660])
BOT = ([0, 12, 27, 30, 46, 58, 68], [-0.0360, -0.0390, -0.0560, -0.0330, -0.0960, -0.0180, 0.0080])  # the fang: a step up, then a long point down
END = 66
CHEEK = [(-0.062, -0.012), (0.012, -0.012), (0.024, -0.044), (0.054, -0.094), (0.102, -0.090), (0.084, -0.126), (0.008, -0.114), (-0.044, -0.064)]


def put(out, P_, J, kind, fine, plain):
    hc, Rh, Rc = J["hed"], J["Rh"], J["Rc"]
    hq = lambda P: local(P, hc, Rh)
    part = lambda name, f, step=0.0032: out.__setitem__(name, mesh(lambda P: f(hq(P)), hc - 0.23, hc + 0.23, step * fine))

    # the gasket at the neck, as on option 1
    a0, a1 = J["nck"] + Rc @ V(0.004, 0, -0.006), hc + Rh @ V(-0.018, 0, -0.094)

    def along(P):
        u, v = (P - a0) @ Rc[:, 2], (a1 - P) @ Rh[:, 2]
        return u, v, u / np.maximum(u + v, 0.02)

    def seal(P):
        u, v, t = along(P)
        rib = 0.0044 * np.sqrt(np.abs(np.sin(np.clip(t, 0, 1) * math.pi * (2 if plain else 3))) + 0.02)
        return smax(H.neck(P, J) - 0.0130 - rib, smax(-u, -v - 0.03, 0.003), 0.002)

    n0, n1 = np.minimum(a0, a1) - 0.15, np.maximum(a0, a1) + 0.15
    out["neckseal"] = mesh(seal, n0, n1, 0.0032 * fine)
    out["armourneck"] = mesh(lambda P: smax(H.neck(P, J) - 0.0240, np.abs(along(P)[0] + 0.001) - 0.0105, 0.005), n0, n1, 0.0034 * fine)

    shell = lambda q: planes(q, SHELL, 0.0060)
    glass = lambda q: planes(q, GLASS, 0.0160)
    window = lambda q, m=0.0: smax(smax(down(q, *TOP), up(q, *BOT, 0.80), 0.002) - m, (az_of(q) - END) * RAD - m, 0.002)
    ahead = lambda q: 0.012 - q[..., 0]
    face = (TOP[0], [t + 0.012 for t in TOP[1]])
    part("shellhelm", lambda q: smax(shell(q), -smax(down(q, *face), (az_of(q) - 71) * RAD, 0.003), 0.003))
    part("rimvisor", lambda q: smax(smax(glass(q) - 0.0010, window(q, 0.0055), 0.002), ahead(q)), 0.0028)
    part("visor", lambda q: smax(smax(glass(q) - 0.0040, window(q), 0.002), ahead(q)), 0.0024)

    # the brow: two wings, split at the middle, rising from the nose to a point behind the temples
    wlow = ([0, 12, 40, 66, 100, 128], [0.0300, 0.0390, 0.0590, 0.0690, 0.0900, 0.1240])
    wtop = ([0, 12, 40, 66, 100, 128], [0.0640, 0.0740, 0.0960, 0.1100, 0.1270, 0.1280])
    lift = lambda q: np.interp(az_of(q), [0, 30, 66, 100, 128], [0.0190, 0.0210, 0.0230, 0.0260, 0.0300])
    wing = lambda q: smax(smax(shell(q) - lift(q), smax(down(q, *wtop), up(q, *wlow), 0.003), 0.003), smax(0.0190 - q[..., 1] + 0.32 * (q[..., 2] - 0.06), (az_of(q) - 127) * RAD, 0.003), 0.003)
    part("heavybrow", wing, 0.0028)

    # the crest: three plates, each lapping the one behind; the first comes down between the wings to a point
    def plate(q, x0, x1, half, rise):
        side = q[..., 1] - half - 0.10 * (q[..., 0] - x0)
        return smax(smax(shell(q) - rise, side, 0.003), smax(q[..., 0] - x1, x0 - q[..., 0], 0.003), 0.003)

    spear = lambda q, l=0.0: smax(smax(shell(q) - 0.0240 - l, q[..., 1] - np.interp(q[..., 2], [0.012, 0.050, 0.092, 0.140], [0.0, 0.0190, 0.0245, 0.0250]), 0.003), smax(0.046 - q[..., 0], 0.014 - q[..., 2], 0.003), 0.003)
    part("heavyspear", spear, 0.0028)
    part("armourcrest1", lambda q: smax(plate(q, -0.030, 0.060, 0.0250, 0.0170), 0.05 - q[..., 2], 0.003), 0.0032)
    part("armourcrest2", lambda q: smax(plate(q, -0.200, -0.026, 0.0310, 0.0110), 0.010 - q[..., 2], 0.003), 0.0032)
    s = 0.24 if plain else 0.165
    out["earlightbolt"] = mesh(lambda P: smax(smax(spear(hq(P), 0.0022), poly2(-((P - hc) @ Rh)[..., 1], ((P - hc) @ Rh)[..., 2] - 0.0800, np.array(BOLT) * s), 0.0008), 0.02 - hq(P)[..., 0], 0.001), hc - 0.21, hc + 0.21, 0.0019 * fine)

    # the jaw, a prow that closes under the glass
    jtop = ([0, 12, 27, 30, 46, 58, 66, 70, 94, 130], [-0.0410, -0.0440, -0.0610, -0.0390, -0.1010, -0.0240, 0.0020, 0.0400, 0.0300, 0.0100])
    jaw = lambda q: smax(planes(q, JAW, 0.0045), down(q, *jtop, 0.80), 0.003)
    part("heavyjaw", jaw, 0.0028)
    if not plain:
        part("seam_heavyjaw_chin", lambda q: smax(jaw(q) - 0.0015, np.abs(q[..., 1] - 0.0260 - 0.42 * (q[..., 2] + 0.095)) - 0.0016, 0.0007), 0.0020)
        for i in range(3):  # three short breathing slots, one under another, on the prow
            part(f"vent{i}", lambda q, i=i: smax(np.abs(jaw(q)) - 0.0016, smax(np.abs(q[..., 2] + 0.0720 + i * 0.0125) - 0.0024, q[..., 1] - 0.0130 + i * 0.0022, 0.0006), 0.0006), 0.0022)

    # the cheek guards: a blade hung from each temple, its point under the fang, with a line of light let into it
    cheek = lambda q, l=0.0, g=0.0: smax(smax(planes(q, JAW, 0.0045) - 0.0130 - l, poly2(q[..., 0], q[..., 2], np.array(CHEEK)) + g, 0.003), 0.030 - q[..., 1], 0.003)
    part("heavycheek", cheek, 0.0028)
    part("earlightcheek", lambda q: smax(cheek(q, 0.0018), slot(q, (0.0300, 0.09, -0.0890), (0.74, 0, -0.42), (0, 1, 0), 0.0240, 0.0050 if plain else 0.0044), 0.0008), 0.0020)
    cx, cz, r = -0.0340, 0.0060, 0.0330
    side = lambda q: np.stack([np.abs(q[..., 0] - cx), np.abs(q[..., 2] - cz), q[..., 1]], -1)
    hub = lambda q, l=0.0: smax(np.minimum(shell(q), planes(q, JAW, 0.0045)) - 0.0230 - l, smax(planes(side(q), [((1, 0, 0), r), ((0.5, 0.87, 0), r)], 0.002), 0.05 - q[..., 1], 0.003), 0.003)
    part("armourtemple", hub, 0.0028)
    if not plain:
        part("earlighttemple", lambda q: smax(hub(q, 0.0022), poly2(-(q[..., 0] - cx) / 0.165, (q[..., 2] - cz) / 0.165, np.array(BOLT)) * 0.165, 0.0008), 0.0018)

    J["visor"] = {"face": False, "glow": 0.50, "glare": ((-44, -31, 0.42), (-27, -23, 0.32)), "hi": 90}
    J["face"] = lambda P: H.head(P, J)
