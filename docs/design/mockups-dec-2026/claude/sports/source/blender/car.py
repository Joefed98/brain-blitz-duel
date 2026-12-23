"""Apex's single-seater, built in Blender: lofted bodywork, wings, halo, suspension, wheels. +z forward, +x its left. Metres.

    python car.py <out dir>    → car.glb (the body), wheel.glb (one wheel, axle along x)
"""
import os
import sys
import numpy as np
import bpy  # noqa: F401  (loads mathutils for the shared modules)
import body as B
import dress as D
import gear as G
from dress import M

W = lambda m: m  # noqa: E731
norm = B.norm


def merge(ms):
    """Joins meshes of one material."""
    v, f, uv, n = [], [], [], 0
    for m in ms:
        v.append(m.v)
        f += [[i + n for i in q] for q in m.f]
        uv += m.uv if m.uv else [[(0.5, 0.5)] * len(q) for q in m.f]
        n += len(m.v)
    return M(np.concatenate(v), f, uv, None, ms[0].mat)


def mk(v, f, mat, uv=None):
    return M(np.asarray(v, float), [list(map(int, q)) for q in f], uv, None, mat)


def loft(S, mat, nu=56, nv=70, caps=(True, True), x0=0.0):
    """Sections (z, x centre, y centre, half width, half height, exponent, top squeeze) smoothed along z; u round, v along."""
    S = np.array(S, float)
    t = np.linspace(0, 1, len(S))
    from scipy.interpolate import PchipInterpolator
    F = PchipInterpolator(t, S)
    v, f, uv = [], [], []
    for j in range(nv + 1):
        z, cx, cy, hw, hh, e, sq = F(j / nv)
        for i in range(nu):
            a = 2 * np.pi * i / nu + np.pi / 2
            c, s = np.cos(a), np.sin(a)
            x = np.sign(c) * abs(c) ** (2 / e) * hw
            y = np.sign(s) * abs(s) ** (2 / e) * hh
            x *= 1 - sq * (y / max(hh, 1e-6) * 0.5 + 0.5)
            v.append((cx + x + x0, cy + y, z))
    for j in range(nv):
        for i in range(nu):
            a, b = j * nu + i, j * nu + (i + 1) % nu
            f.append([a, a + nu, b + nu, b])
            z0, z1 = v[a][2], v[a + nu][2]
            U = lambda z: (z + 2.9) / 5.8  # noqa: E731
            uv.append([(U(z0), i / nu), (U(z1), i / nu), (U(z1), (i + 1) / nu), (U(z0), (i + 1) / nu)])
    for k, end in enumerate(caps):
        if end:
            r = list(range(nu)) if k == 0 else [nv * nu + i for i in range(nu)][::-1]
            f.append(r)
            uv.append([(U(v[i][2]), 0.25) for i in r])
    return mk(v, f, mat, uv)


def foil(x0, x1, y, z, chord, camber, ang, mat, thick=0.09, tw=0.0, lift=0.0, sweep=0.0, n=24, sp=20):
    """A wing element across x: aerofoil section, angle in degrees (nose down), curved along the span."""
    v, f = [], []
    for j in range(sp + 1):
        u = j / sp
        x = x0 + (x1 - x0) * u
        c = abs(2 * u - 1)
        a = np.radians(ang + tw * c * c)
        for i in range(2 * n):
            t = i / n if i < n else 2 - i / n
            top = 1 if i < n else -1
            th = thick * chord * (1.48 * np.sqrt(max(t, 0)) - 0.63 * t - 1.76 * t * t + 1.42 * t ** 3 - 0.51 * t ** 4) * 1.6
            p = np.array([-(t - 0.0) * chord, camber * chord * (-4 * t * (1 - t)) + top * th])
            q = np.array([p[0] * np.cos(a) - p[1] * np.sin(a) * -1, -p[0] * np.sin(a) * -1 * -1 + p[1] * np.cos(a)])
            v.append((x, y + q[1] + lift * c * c, z + q[0] - sweep * c * c))
    m = 2 * n
    for j in range(sp):
        for i in range(m):
            a, b = j * m + i, j * m + (i + 1) % m
            f.append([a, b, b + m, a + m])
    f.append(list(range(m))[::-1])
    f.append([sp * m + i for i in range(m)])
    return mk(v, f, mat)


def slab(poly, x, t, mat, axis="x"):
    """A plate cut to an outline (z, y) with a small chamfer, thickness t centred on x."""
    P = np.array(poly, float)
    c = P.mean(0)
    n = len(P)
    v, f = [], []
    for s, k in ((-t / 2, 0.985), (-t / 2 * 0.6, 1), (t / 2 * 0.6, 1), (t / 2, 0.985)):
        for q in P:
            w = c + (q - c) * k
            v.append((x + s, w[1], w[0]) if axis == "x" else (w[0], x + s, w[1]))
    for j in range(3):
        for i in range(n):
            a, b = j * n + i, j * n + (i + 1) % n
            f.append([a, b, b + n, a + n])
    f.append(list(range(n))[::-1])
    f.append([3 * n + i for i in range(n)])
    return mk(v, f, mat)


def curve(pts, n=40):
    from scipy.interpolate import CubicSpline
    P = np.array(pts, float)
    return CubicSpline(np.linspace(0, 1, len(P)), P)(np.linspace(0, 1, n))


def tube(pts, r, mat, seg=12, ell=None):
    m = G.tube(pts, r, mat, seg, ell=ell)
    m.uv = None
    return m


def wishbone(a, b, r=0.016):
    """A suspension arm: a blade of carbon, wider along the airflow."""
    return tube([a, b], r, "carbon", 10, ell=((0, 0, 1), 2.4))


def ball(c, r, mat, nu=40, nv=24, sc=(1, 1, 1), f=None):
    def fn(u, v):
        a, b = 2 * np.pi * u, np.pi * v
        return np.array([c[0] + r * sc[0] * np.sin(b) * np.cos(a), c[1] + r * sc[1] * np.cos(b), c[2] + r * sc[2] * np.sin(b) * np.sin(a)])
    m = G.grid(fn, nu, nv, mat, True)
    m.uv = None
    return m


def body():
    P = []
    # nose and tub in one skin: a slim nose, a high cockpit side, narrowing behind the driver
    P.append(loft([(2.62, 0, 0.235, 0.085, 0.045, 2.6, 0.1), (2.52, 0, 0.25, 0.13, 0.066, 2.7, 0.12), (2.2, 0, 0.29, 0.155, 0.095, 2.8, 0.14), (1.7, 0, 0.36, 0.18, 0.135, 3.0, 0.16), (1.15, 0, 0.405, 0.225, 0.175, 3.2, 0.2), (0.62, 0, 0.41, 0.30, 0.205, 3.4, 0.24), (0.25, 0, 0.40, 0.335, 0.225, 3.6, 0.22), (-0.3, 0, 0.39, 0.33, 0.23, 3.4, 0.2), (-0.62, 0, 0.36, 0.30, 0.21, 3.0, 0.2)], "paint", 64, 110))
    # airbox and engine cover: the roll hoop flows back into a thin spine
    P.append(loft([(-0.42, 0, 0.72, 0.115, 0.20, 2.6, 0.15), (-0.55, 0, 0.71, 0.135, 0.225, 2.5, 0.2), (-0.85, 0, 0.64, 0.165, 0.27, 2.4, 0.35), (-1.25, 0, 0.54, 0.165, 0.27, 2.3, 0.5), (-1.7, 0, 0.45, 0.135, 0.21, 2.3, 0.55), (-2.15, 0, 0.385, 0.085, 0.125, 2.4, 0.4), (-2.42, 0, 0.37, 0.05, 0.07, 2.4, 0.2)], "paint", 60, 90))
    fin = [(-0.95, 0.80), (-1.35, 0.76), (-1.85, 0.70), (-2.12, 0.67), (-2.14, 0.45), (-1.6, 0.52), (-1.0, 0.62)]
    P.append(slab(fin, 0, 0.012, "paint"))
    # sidepods: a wide shoulder over a deep undercut, sweeping down to the floor behind
    for s in (1, -1):
        P.append(loft([(0.46, s * 0.53, 0.445, 0.20, 0.088, 4.6, -0.06), (0.36, s * 0.545, 0.44, 0.225, 0.108, 4.6, -0.08), (0.05, s * 0.54, 0.425, 0.245, 0.125, 4.4, -0.10), (-0.45, s * 0.49, 0.365, 0.235, 0.125, 4.0, -0.08), (-0.95, s * 0.40, 0.285, 0.205, 0.10, 3.4, 0.0), (-1.45, s * 0.29, 0.215, 0.155, 0.072, 3.0, 0.1), (-1.85, s * 0.19, 0.175, 0.085, 0.05, 2.6, 0.1)], "pod", 52, 80))
    out = [merge([m for m in P if m.mat == "paint"]), merge([m for m in P if m.mat == "pod"])]
    dark = []
    for s in (1, -1):  # intake mouths, set just proud of the pod's face
        dark.append(loft([(0.468, s * 0.53, 0.445, 0.178, 0.066, 4.6, -0.06), (0.462, s * 0.53, 0.445, 0.182, 0.07, 4.6, -0.06)], "hole", 40, 2))
    dark.append(loft([(-0.412, 0, 0.735, 0.082, 0.155, 2.4, 0.1), (-0.418, 0, 0.735, 0.086, 0.16, 2.4, 0.1)], "hole", 40, 2))
    # cockpit opening
    def rim(u, v):
        a = 2 * np.pi * u
        r = v
        x, z = np.cos(a) * 0.235 * r, 0.12 + np.sin(a) * (0.50 if np.sin(a) > 0 else 0.42) * r
        return np.array([x, 0.628 + (0.012 if r > 0.99 else 0.006) - 0.02 * max(0, z - 0.3), z])
    m = G.flip(G.grid(rim, 48, 4, "hole", True)); m.uv = None
    dark.append(m)
    out.append(merge(dark))
    C = []
    # padded cockpit edge, mirrors, T-camera, antenna
    ring = [(np.cos(a) * 0.245, 0.632 - 0.02 * max(0, np.sin(a) * 0.5 - 0.18), 0.12 + np.sin(a) * (0.51 if np.sin(a) > 0 else 0.43)) for a in np.linspace(0.62 * np.pi, 2.38 * np.pi, 60)]
    C.append(tube(ring, 0.024, "carbon", 12))
    # floor with a raised edge and a stepped diffuser
    fl = [(0.60, 0.30), (0.95, 0.42), (0.62, 0.95), (0.30, 1.05)]
    half = [(0.20, 1.02), (0.62, 0.86), (0.74, 0.42), (0.76, -0.55), (0.70, -1.05), (0.52, -1.32), (0.48, -1.95), (0.20, -2.2)]
    poly = [(x, z) for x, z in half] + [(-x, z) for x, z in half[::-1]]
    C.append(slab(poly, 0.085, 0.022, "carbon", "y"))
    del fl
    for s in (1, -1):
        C.append(slab([(0.40, 0.09), (0.36, 0.22), (-0.45, 0.155), (-0.55, 0.09)], s * 0.755, 0.012, "carbon"))
        for k, (x, y0) in enumerate([(0.44, 0.34), (0.52, 0.36), (0.60, 0.33)]):
            C.append(slab([(0.98 - 0.09 * k, 0.09), (0.86 - 0.09 * k, y0), (0.72 - 0.09 * k, y0 - 0.02), (0.70 - 0.09 * k, 0.09)], s * x, 0.010, "carbon"))
        for x in (0.10, 0.25, 0.40):
            C.append(slab([(-1.75, 0.10), (-2.30, 0.30), (-2.34, 0.16), (-1.95, 0.09)], s * x, 0.010, "carbon"))
        # mirrors on two stalks
        C.append(loft([(0.70, s * 0.56, 0.665, 0.088, 0.036, 3, 0), (0.67, s * 0.56, 0.665, 0.105, 0.045, 3, 0), (0.60, s * 0.555, 0.665, 0.100, 0.043, 3, 0)], "carbon", 28, 10))
        C.append(tube([(s * 0.29, 0.56, 0.62), (s * 0.48, 0.65, 0.64)], 0.009, "carbon", 8, ell=((0, 0, 1), 2.2)))
        C.append(tube([(s * 0.36, 0.50, 0.44), (s * 0.55, 0.63, 0.63)], 0.008, "carbon", 8, ell=((0, 0, 1), 2.2)))
    # diffuser roof
    v = [(-0.46, 0.09, -1.72), (0.46, 0.09, -1.72), (0.48, 0.31, -2.34), (-0.48, 0.31, -2.34)]
    C.append(mk(v, [[0, 1, 2, 3], [3, 2, 1, 0]], "carbon"))
    # suspension: upper and lower arms, push rod, track rod
    for s in (1, -1):
        for (z, inn, y0, y1) in ((1.62, 0.15, 0.24, 0.40), (-1.72, 0.12, 0.20, 0.42)):
            hub = 0.68
            for dz in (0.23, -0.30):
                C.append(wishbone((s * inn, y0 + 0.02, z + dz), (s * hub, 0.24, z)))
                C.append(wishbone((s * (inn + 0.02), y1, z + dz * 0.8), (s * hub, 0.46, z - 0.02)))
            C.append(wishbone((s * (inn + 0.03), y1 + 0.03 if z > 0 else 0.44, z - 0.02), (s * hub, 0.26, z + 0.02), 0.013))
            C.append(wishbone((s * inn, y1 - 0.05, z + 0.14), (s * hub, 0.36, z + 0.14), 0.011))
            C.append(loft([(z + 0.17, s * 0.665, 0.36, 0.05, 0.13, 3, 0), (z + 0.05, s * 0.665, 0.36, 0.07, 0.16, 3, 0), (z - 0.16, s * 0.665, 0.36, 0.055, 0.13, 3, 0)], "carbon", 24, 10))
    # rear wing: swan-neck pylons, endplates in paint
    for s in (1, -1):
        C.append(slab([(-2.02, 0.40), (-2.14, 0.40), (-2.30, 0.80), (-2.20, 0.905), (-2.12, 0.86), (-2.16, 0.78)], s * 0.11, 0.014, "carbon"))
    C.append(foil(-0.47, 0.47, 0.50, -2.16, 0.16, 0.10, 10, "carbon"))
    # front wing: four elements that sweep up to the endplates
    for k, (y, z, ch, an) in enumerate([(0.085, 2.86, 0.30, 5), (0.125, 2.62, 0.15, 14), (0.165, 2.50, 0.13, 22), (0.205, 2.40, 0.10, 30)]):
        m = foil(-0.93, 0.93, y, z, ch, 0.08, an, "wing" if k == 3 else "carbon", lift=0.045 + 0.01 * k, sweep=0.10, sp=44)
        (C if k != 3 else out).append(m)
    for s in (1, -1):
        C.append(slab([(2.68, 0.20), (2.62, 0.115), (2.44, 0.13), (2.40, 0.22)], s * 0.10, 0.018, "carbon"))
    for x in (0.0,):
        C.append(tube([(x, 0.95, -0.55), (x, 1.02, -0.56)], 0.012, "carbon", 8))
        C.append(loft([(-0.50, 0, 1.03, 0.055, 0.020, 3, 0), (-0.60, 0, 1.03, 0.07, 0.026, 3, 0), (-0.66, 0, 1.03, 0.05, 0.02, 3, 0)], "carbon", 24, 8))
    out.append(merge(C))
    E = []
    for s in (1, -1):
        E.append(slab([(2.78, 0.06), (2.74, 0.20), (2.42, 0.315), (2.22, 0.30), (2.26, 0.06)], s * 0.945, 0.014, "wing"))
        E.append(slab([(-1.98, 0.50), (-1.94, 0.86), (-1.99, 0.955), (-2.46, 0.965), (-2.50, 0.90), (-2.44, 0.70), (-2.30, 0.50)], s * 0.485, 0.016, "wing"))
    out.append(merge(E))
    out.append(merge([foil(-0.48, 0.48, 0.835, -2.02, 0.30, 0.16, 8, "paintw"), foil(-0.48, 0.48, 0.885, -2.27, 0.20, 0.12, 32, "paintw")]))
    # halo
    pts = curve([(0.0, 0.62, 0.72), (0.0, 0.76, 0.60), (0.0, 0.845, 0.47)], 14)
    H = [tube(pts, 0.019, "halo", 14, ell=((0, 0, 1), 1.7))]
    H.append(tube(curve([(0.235, 0.66, -0.30), (0.262, 0.80, -0.16), (0.25, 0.86, 0.10), (0.155, 0.872, 0.36), (0.0, 0.865, 0.465), (-0.155, 0.872, 0.36), (-0.25, 0.86, 0.10), (-0.262, 0.80, -0.16), (-0.235, 0.66, -0.30)], 70), 0.027, "halo", 16))
    out.append(merge(H))
    # the driver: Captain Joulz's helmet in the car
    c = (0, 0.735, -0.02)
    out.append(merge([ball(c, 0.142, "jz_shell", sc=(0.95, 1, 1.1)), loft([(0.10, 0, 0.60, 0.17, 0.06, 2.6, 0.2), (-0.2, 0, 0.60, 0.2, 0.07, 2.6, 0.2)], "jz_shell", 30, 6)]))

    def visor(k):
        def fn(u, v):
            a, b = np.radians(-68 + 136 * u), np.radians(66 + 44 * v)
            r = 0.142 * k
            return np.array([c[0] + 0.95 * r * np.sin(b) * np.sin(a), c[1] + r * np.cos(b), c[2] + 1.1 * r * np.sin(b) * np.cos(a)])
        return fn
    vz = G.grid(visor(1.02), 30, 12, "jz_visor"); vz.uv = None
    out.append(vz)
    fn = visor(1.03)
    edge = [fn(u, 0) for u in np.linspace(0, 1, 30)] + [fn(1, v) for v in np.linspace(0, 1, 8)[1:]] + [fn(u, 1) for u in np.linspace(1, 0, 30)[1:]] + [fn(0, v) for v in np.linspace(1, 0, 8)[1:-1]]
    e = G.tube(edge, 0.0075, "jz_gold", 8, closed=True); e.uv = None
    top = tube([np.array(c) + 1.0 * np.array([0, 0.1425 * np.cos(a), 1.105 * 0.1425 * np.sin(a)]) for a in np.linspace(-1.5, 0.95, 40)], 0.013, "jz_gold", 8, ell=((0, 1, 0), 0.6))
    out.append(merge([e, top]))
    # rain light, mirror glass, exhaust
    out.append(loft([(-2.44, 0, 0.385, 0.035, 0.055, 4, 0), (-2.47, 0, 0.385, 0.033, 0.052, 4, 0)], "lamp", 20, 2))
    gl = [mk([(s * 0.555 - 0.09, 0.632, 0.599), (s * 0.555 + 0.09, 0.632, 0.599), (s * 0.555 + 0.09, 0.698, 0.599), (s * 0.555 - 0.09, 0.698, 0.599)], [[3, 2, 1, 0]], "glass") for s in (1, -1)]
    out.append(merge(gl))
    ex = G.lathe([(0.0, 0.0), (0.045, 0.0), (0.052, 0.09), (0.058, 0.09), (0.056, -0.05)], (0, 0.50, -2.30), (0, 0, -1), "metal", 32); ex.uv = None
    out.append(ex)
    return out


def wheel():
    """One wheel, axle along x, outer face to +x: tyre with bulged walls, a coloured band, a ten-spoke rim and brake disc."""
    R, w = 0.36, 0.19
    prof = [(0.235, 0.85), (0.262, 0.98), (0.30, 1.02), (0.335, 0.97), (0.352, 0.86), (0.359, 0.6), (R, 0.2), (R, -0.2), (0.359, -0.6), (0.352, -0.86), (0.335, -0.97), (0.30, -1.02), (0.262, -0.98), (0.235, -0.85)]
    lat = lambda pr, mat, seg=72: _nouv(G.lathe([(r, t) for r, t in pr], (0, 0, 0), (1, 0, 0), mat, seg))  # noqa: E731
    out = [lat([(r, t * w) for r, t in prof], "rubber", 80)]
    out.append(lat([(0.288, 1.028 * w), (0.292, 1.034 * w), (0.304, 1.034 * w), (0.308, 1.026 * w)], "band", 80))
    out.append(lat([(0.232, 0.90 * w), (0.246, 0.95 * w), (0.246, 0.88 * w), (0.225, 0.80 * w), (0.216, 0.2 * w), (0.216, -0.8 * w), (0.24, -0.9 * w)], "rim", 72))
    sp = []
    for i in range(10):
        a = 2 * np.pi * i / 10
        for d in (-0.10, 0.10):
            p0 = np.array([0.62 * w, 0.055 * np.cos(a), 0.055 * np.sin(a)])
            p1 = np.array([0.80 * w, 0.226 * np.cos(a + d), 0.226 * np.sin(a + d)])
            sp.append(tube([p0, (p0 + p1) / 2 + np.array([0.012, 0, 0]), p1], [0.014, 0.011, 0.012], "rim", 8))
    out.append(merge(sp))
    out.append(lat([(0.0, 0.80 * w), (0.022, 0.80 * w), (0.03, 0.72 * w), (0.055, 0.68 * w), (0.07, 0.58 * w), (0.07, 0.4 * w)], "nut", 24))
    out.append(lat([(0.03, 0.05 * w), (0.16, 0.05 * w), (0.16, -0.12 * w), (0.03, -0.12 * w)], "disc", 48))
    out.append(lat([(0.0, -0.55 * w), (0.215, -0.6 * w), (0.215, -0.7 * w)], "carbon", 48))
    return out


def _nouv(m):
    m.uv = None
    return m


COL = dict(pod=(0.62, 0.02, 0.03), paint=(0.62, 0.02, 0.03), paintw=(0.62, 0.02, 0.03), carbon=(0.018, 0.02, 0.026), hole=(0.004, 0.004, 0.006), wing=(0.02, 0.05, 0.22), halo=(0.02, 0.022, 0.03), jz_shell=(0.01, 0.03, 0.18), jz_visor=(0.0, 0.5, 0.85), jz_gold=(0.8, 0.45, 0.08), lamp=(1, 0.03, 0.02), glass=(0.6, 0.7, 0.8), metal=(0.5, 0.5, 0.52), rubber=(0.012, 0.012, 0.014), band=(0.85, 0.6, 0.12), rim=(0.05, 0.052, 0.06), nut=(0.8, 0.5, 0.1), disc=(0.12, 0.11, 0.11))


def build(ms, path):
    D.reset()
    objs = []
    by = {}
    for m in ms:
        by.setdefault(m.mat, []).append(m)
    for k, g in by.items():
        m = merge(g)
        o = D.to_object(k, m)
        if k in ("carbon", "paintw", "wing"):  # closed shells: make every face look outward
            import bmesh
            bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        o.data.materials.append(D.material(k, COL[k], 0.4, 0.0))
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        import bpy as b
        b.context.view_layer.objects.active = o
        o.select_set(True)
        try:
            b.ops.object.shade_smooth_by_angle(angle=np.radians(38))
        except Exception:
            pass
        o.select_set(False)
        objs.append(o)
    D.bake_ao(objs, 48, 0.45)
    D.export(objs, path)
    print("BUILT", path, sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs))


if __name__ == "__main__":
    os.makedirs(sys.argv[1], exist_ok=True)
    build(body(), sys.argv[1] + "/car.glb")
    build(wheel(), sys.argv[1] + "/wheel.glb")
