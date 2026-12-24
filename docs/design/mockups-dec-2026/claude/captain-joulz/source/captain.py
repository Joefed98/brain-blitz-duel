"""
Captain Joulz, the one model (mockups, Dec 2026). Builds every part of him for a pose, in Blender.

Frame: x forward, y his left, z up, the ground at z = 0, about 1.75 tall. A pose names where the hips, chest, head,
hands and feet are (poses.py); two-bone IK finds the elbows and knees, so contacts are exact. Each part is a smooth
field turned into a mesh (one mesh a material), then handed to Blender for the 2D render (cel.py) or for export to
three.js (export_glb.py).
"""
import math

import numpy as np
from skimage.measure import marching_cubes

V = lambda *a: np.array(a, dtype=np.float64)
norm = lambda v: v / (np.linalg.norm(v) + 1e-12)


def rot(yaw=0, pitch=0, roll=0):
    """yaw about z, then pitch (forward lean), then roll (lean to his right), degrees."""
    a, b, c = (math.radians(t) for t in (yaw, pitch, roll))
    Rz = np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
    Ry = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]])
    Rx = np.array([[1, 0, 0], [0, math.cos(c), -math.sin(c)], [0, math.sin(c), math.cos(c)]])
    return Rz @ Ry @ Rx


def frame(x, up):
    """Columns: x, y, z with x kept and z as near `up` as possible."""
    x = norm(np.asarray(x, float))
    y = np.cross(np.asarray(up, float), x)
    if np.linalg.norm(y) < 1e-6:
        y = np.cross(V(0, 1, 0), x)
    y = norm(y)
    return np.stack([x, y, np.cross(x, y)], axis=1)


def ik(a, target, l1, l2, pole):
    d = target - a
    L = np.linalg.norm(d)
    Lc = min(L, (l1 + l2) * 0.998)
    u = norm(d)
    end = a + u * Lc
    x = (l1 * l1 - l2 * l2 + Lc * Lc) / (2 * Lc)
    h = math.sqrt(max(0, l1 * l1 - x * x))
    p = np.asarray(pole, float)
    p = norm(p - u * np.dot(p, u))
    return a + u * x + p * h, end


# --------------------------------------------------------------------------------------------- distance fields

def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


def cone(P, a, b, r1, r2):
    """A round cone from a (r1) to b (r2)."""
    ba = b - a
    l2 = float(ba @ ba)
    rr = r1 - r2
    a2 = l2 - rr * rr
    il2 = 1.0 / l2
    pa = P - a
    y = pa @ ba
    z = y - l2
    x2 = ((pa * l2 - y[..., None] * ba) ** 2).sum(-1)
    y2 = y * y * l2
    z2 = z * z * l2
    k = np.sign(rr) * rr * rr * x2
    out = (np.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1
    c1 = np.sign(z) * a2 * z2 > k
    c2 = np.sign(y) * a2 * y2 < k
    return np.where(c1, np.sqrt(x2 + z2) * il2 - r2, np.where(c2, np.sqrt(x2 + y2) * il2 - r1, out))


def ell(P, c, R, r):
    q = (P - c) @ R
    r = np.asarray(r, float)
    k0 = np.sqrt(((q / r) ** 2).sum(-1))
    k1 = np.sqrt(((q / (r * r)) ** 2).sum(-1)) + 1e-9
    return k0 * (k0 - 1) / k1


def box(P, c, R, half, rnd=0.01):
    q = np.abs((P - c) @ R) - (np.asarray(half, float) - rnd)
    return np.sqrt((np.maximum(q, 0) ** 2).sum(-1)) + np.minimum(q.max(-1), 0) - rnd


def poly2(x, y, pts):
    """Signed distance to a polygon."""
    pts = np.asarray(pts, float)
    d = np.full(x.shape, 1e9)
    s = np.ones(x.shape)
    n = len(pts)
    j = n - 1
    for i in range(n):
        ex, ey = pts[j] - pts[i]
        wx, wy = x - pts[i, 0], y - pts[i, 1]
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c1, c2, c3 = y >= pts[i, 1], y < pts[j, 1], ex * wy > ey * wx
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
        j = i
    return s * np.sqrt(d)


def smax(a, b, k=0.007):
    return -smin(-a, -b, k)


def mesh(field, lo, hi, step, B=8):
    """Marching cubes, evaluated only in the blocks the surface can pass through."""
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    nb = np.ceil((hi - lo) / (step * B)).astype(int)
    n = nb * B + 1
    c = np.stack(np.meshgrid(*[lo[i] + (np.arange(nb[i]) + 0.5) * B * step for i in range(3)], indexing="ij"), -1)
    dc = field(c.reshape(-1, 3)).reshape(nb)
    near = np.abs(dc) < B * step * 0.87 * 1.7
    d = np.repeat(np.repeat(np.repeat(np.where(dc > 0, 1.0, -1.0), B, 0), B, 1), B, 2)
    d = np.pad(d, ((0, 1),) * 3, mode="edge").astype(np.float32)
    ij = np.argwhere(near)
    if not len(ij):
        return None
    o = np.stack(np.meshgrid(*[np.arange(B + 1)] * 3, indexing="ij"), -1).reshape(-1, 3)
    for k in range(0, len(ij), 512):
        g = (ij[k : k + 512, None, :] * B + o[None]).reshape(-1, 3)
        d[g[:, 0], g[:, 1], g[:, 2]] = field(lo + g * step)
    if d.min() > 0 or d.max() < 0:
        return None
    v, f, _, _ = marching_cubes(d, 0.0, spacing=(step,) * 3)
    return v + lo, f


BOLT = [(0.030, 0.150), (-0.088, -0.022), (-0.014, -0.022), (-0.050, -0.150), (0.088, 0.034), (0.014, 0.034), (0.066, 0.150)]

# ------------------------------------------------------------------------------------------------ the figure

THIGH, SHIN, UPPER, FORE = 0.35, 0.34, 0.255, 0.235
HR = 0.212


def joints(p):
    J = {}
    J["Rp"], J["Rc"], J["Rh"] = rot(*p["pelvis"][1]), rot(*p["chest"]), rot(*p["head"])
    J["pel"] = V(*p["pelvis"][0])
    mid = norm(J["Rp"][:, 2] + J["Rc"][:, 2])
    J["wst"] = J["pel"] + J["Rp"][:, 2] * 0.12
    J["chs"] = J["wst"] + (mid * 0.09 + J["Rc"][:, 2] * 0.11)
    J["nck"] = J["chs"] + J["Rc"] @ V(-0.005, 0, 0.150)
    J["hed"] = J["nck"] + norm(J["Rc"][:, 2] * 0.5 + J["Rh"][:, 2] * 0.5) * 0.060 + J["Rh"] @ V(0.018, 0, 0.158)
    for s, sy in (("L", 1), ("R", -1)):
        J["sh" + s] = J["chs"] + J["Rc"] @ V(-0.005 + p.get("shrug" + s, (0, 0))[0], sy * 0.192, 0.080 + p.get("shrug" + s, (0, 0))[1])
        J["hp" + s] = J["pel"] + J["Rp"] @ V(0, sy * 0.088, -0.035)
        h = p["hand" + s]
        J["el" + s], J["wr" + s] = ik(J["sh" + s], V(*h["at"]), UPPER, FORE, h["pole"])
        f = p["foot" + s]
        J["kn" + s], J["an" + s] = ik(J["hp" + s], V(*f["at"]), THIGH, SHIN, f.get("pole", (1, sy * 0.08, 0.1)))
        fd = norm(J["wr" + s] - J["el" + s])
        J["Rhand" + s] = frame(h.get("dir", fd), h.get("up", (0, 0, 1)))
        J["Rfoot" + s] = frame(f.get("dir", (1, 0, 0)), f.get("up", (0, 0, 1)))
    return J


def torso(P, J):
    Rc, Rp = J["Rc"], J["Rp"]
    d = ell(P, J["chs"] + Rc @ V(0, 0, 0.02), Rc, (0.116, 0.180, 0.152))
    d = smin(d, ell(P, J["chs"] + Rc @ V(0.036, 0.066, 0.038), Rc, (0.088, 0.096, 0.080)), 0.03)
    d = smin(d, ell(P, J["chs"] + Rc @ V(0.036, -0.066, 0.038), Rc, (0.088, 0.096, 0.080)), 0.03)
    d = smin(d, ell(P, J["wst"] + J["Rp"] @ V(0.004, 0, 0.02), Rp, (0.086, 0.108, 0.120)), 0.07)
    d = smin(d, ell(P, J["pel"] + Rp @ V(-0.006, 0, 0.0), Rp, (0.105, 0.132, 0.100)), 0.05)
    return d


def leg(P, J, s):
    h, k, a = J["hp" + s], J["kn" + s], J["an" + s]
    d = cone(P, h, k, 0.092, 0.060)
    fwd = norm(np.cross(J["Rp"][:, 1], k - h))
    fwd = fwd if fwd @ J["Rp"][:, 0] > 0 else -fwd
    d = smin(d, cone(P, h + (k - h) * 0.25 + fwd * 0.018, h + (k - h) * 0.72 + fwd * 0.012, 0.080, 0.058), 0.03)
    return smin(d, cone(P, k, k + (a - k) * 0.80, 0.058, 0.046), 0.03)


def arm(P, J, s):
    h, k, a = J["sh" + s], J["el" + s], J["wr" + s]
    d = cone(P, h, k, 0.071, 0.050)
    d = smin(d, cone(P, h + (k - h) * 0.35, h + (k - h) * 0.65, 0.062, 0.056), 0.02)
    return smin(d, cone(P, k, a, 0.050, 0.040), 0.02)


def suit(P, J):
    d = torso(P, J)
    d = smin(d, cone(P, J["chs"] + J["Rc"] @ V(0, 0, 0.10), J["hed"], 0.075, 0.062), 0.04)
    for s in "LR":
        d = smin(d, leg(P, J, s), 0.035)
        d = smin(d, arm(P, J, s), 0.040)
    return d


def bounds(J, keys, pad):
    A = np.stack([J[k] for k in keys])
    return A.min(0) - pad, A.max(0) + pad


def hand(P, w, R, s, shape):
    """R: x along the fingers, z the back of the hand; thumb on the inner side."""
    sy = 1 if s == "R" else -1
    g = lambda *v: w + R @ V(*v)
    if shape == "fist":
        d = box(P, g(0.062, 0, 0), R, (0.052, 0.046, 0.040), 0.030)
        for i in range(4):
            y = (-1.5 + i) * 0.0235
            k = 0.108 - abs(i - 1.3) * 0.004
            d = smin(d, cone(P, g(k - 0.02, y, 0.026), g(k, y, 0.006), 0.0165, 0.0170), 0.004)
            d = smin(d, cone(P, g(k, y, 0.004), g(k - 0.022, y, -0.030), 0.0170, 0.0155), 0.004)
        d = smin(d, cone(P, g(0.040, sy * 0.050, -0.012), g(0.092, sy * 0.034, -0.038), 0.021, 0.0165), 0.006)
        return d
    d = box(P, g(0.055, 0, 0), R, (0.050, 0.044, 0.024), 0.022)
    spread = 0.30 if shape == "open" else 0.10
    curl = {"open": 0.10, "flat": 0.02, "claw": 0.55}[shape]
    for i in range(4):
        a = (-1.5 + i) * spread * 0.62
        y = (-1.5 + i) * 0.0245
        L = (0.040, 0.047, 0.046, 0.038)[i if sy > 0 else 3 - i]
        p0 = g(0.090, y, 0.002)
        c = 0.0
        q = p0
        for seg in range(2):
            c += curl
            dv = R @ (V(math.cos(a) * math.cos(c), math.sin(a), -math.sin(c)))
            n_ = q + norm(dv) * L * (1.0 if seg == 0 else 0.85)
            d = smin(d, cone(P, q, n_, 0.0180 - seg * 0.0012, 0.0168 - seg * 0.0012), 0.005)
            q = n_
    d = smin(d, cone(P, g(0.022, sy * 0.036, -0.004), g(0.062, sy * 0.082, -0.012), 0.023, 0.0185), 0.010)
    return smin(d, cone(P, g(0.062, sy * 0.082, -0.012), g(0.094, sy * 0.092, -0.018), 0.0185, 0.0160), 0.005)


def cape_mesh(J, c, nu=121, nv=101):
    """c: pts (3+ points of the centre line after the shoulders, his frame unless world), width, folds, phase, hem (the way across)."""
    Rc = J["Rc"]
    top = J["chs"] + Rc @ V(*c.get("top", (-0.128, 0, 0.105)))
    pts = [top + Rc @ V(*c.get("tuck", (0.045, 0, 0.035))), top] + [V(*q) for q in c["pts"]]
    if c.get("length"):  # one cape: the pose's line gives only the way it hangs or flies; its length is the cloth's own
        fall = lambda k: [pts[0], top] + [top + (q - top) * k for q in pts[2:]]
        def long(k):
            q = fall(k)
            q = [2 * q[0] - q[1]] + q + [2 * q[-1] - q[-2]]
            f = np.linspace(0, 1, 40)[:, None]
            run = [0.5 * (2 * q[i + 1] + (q[i + 2] - q[i]) * f + (2 * q[i] - 5 * q[i + 1] + 4 * q[i + 2] - q[i + 3]) * f**2 + (3 * q[i + 1] - q[i] - 3 * q[i + 2] + q[i + 3]) * f**3) for i in range(1, len(q) - 3)]
            return np.linalg.norm(np.diff(np.concatenate(run), axis=0), axis=1).sum()
        lo, hi = 0.3, 4.0
        for _ in range(30):
            k = (lo + hi) / 2
            lo, hi = (k, hi) if long(k) < c["length"] else (lo, k)
        pts = fall(k)
    pts = [2 * pts[0] - pts[1]] + pts + [2 * pts[-1] - pts[-2]]
    seg = len(pts) - 3
    vs = np.linspace(0, 1, nv)

    def cr(t):
        x = min(t * seg, seg - 1e-6)
        i = int(x)
        f = x - i
        a, b, d_, e = pts[i : i + 4]
        if i == 0:  # the short tuck under the collar: no overshoot into the long first fall
            m0, m1 = (d_ - a) / 2, (e - b) / 2 * min(1, np.linalg.norm(d_ - b) / np.linalg.norm(e - d_))
            return b * (2 * f**3 - 3 * f * f + 1) + m0 * (f**3 - 2 * f * f + f) + d_ * (3 * f * f - 2 * f**3) + m1 * (f**3 - f * f)
        return 0.5 * (2 * b + (d_ - a) * f + (2 * a - 5 * b + 4 * d_ - e) * f * f + (3 * b - a - 3 * d_ + e) * f**3)

    C = np.stack([cr(t) for t in vs])
    T = np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1, keepdims=True)
    w0, w1 = Rc[:, 1], norm(V(*c.get("across", tuple(Rc[:, 1]))))
    us = np.linspace(-1, 1, nu)
    P = np.zeros((nv, nu, 3))
    N = np.zeros((nv, nu, 3))
    w0_ = c.get("shoulder", 0.150)
    W1, folds, ph, amp = c.get("width", 0.36), c.get("folds", 3), c.get("phase", 0.0), c.get("amp", 0.045)
    for i, v in enumerate(vs):
        e = min(1, v * 1.6)
        W = norm(w0 * (1 - e) + w1 * e)
        W = norm(W - T[i] * (W @ T[i]))
        n = np.cross(W, T[i])  # away from his back
        w = w0_ + (W1 - w0_) * (v ** 0.85)
        wave = np.cos(math.pi * folds * us + ph + v * c.get("twist", 1.0))
        a = amp * (v ** c.get("calm", 0.8))
        wrap = c.get("wrap", 0.05) * (us**2) * (1 - v) ** 2 * 1.2 + c.get("cup", 0.03) * us**2 * v
        P[i] = C[i] + np.outer(us * w, W) + np.outer(a * wave - wrap, n)
        rise = c.get("rise", 0.02) * (1 - us**2) * (1 - v) ** 3
        P[i] += np.outer(rise, -T[i])
    # pointed hem: each column ends a little higher between the points
    pt = c.get("points", 4)
    tri = np.abs(((us + 1) / 2 * pt) % 1.0 - 0.5) * 2  # 1 at the points, 0 between
    end = 1 - c.get("hem", 0.13) * (1 - tri**1.3)
    Q = np.zeros_like(P)
    for j in range(nu):
        t = vs * end[j] * (nv - 1)
        i0 = np.minimum(t.astype(int), nv - 2)
        f = (t - i0)[:, None]
        Q[:, j] = P[i0, j] * (1 - f) + P[i0 + 1, j] * f
    dv, du = np.gradient(Q, axis=0), np.gradient(Q, axis=1)
    N = np.cross(du, dv)
    N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    idx = lambda i, j: i * nu + j
    F = []
    for i in range(nv - 1):
        for j in range(nu - 1):
            F.append((idx(i, j), idx(i, j + 1), idx(i + 1, j + 1), idx(i + 1, j)))
    F = np.array(F)
    UV = np.stack(np.meshgrid(us, vs), -1)
    UV[..., 1] *= end[None, :]
    outer = (Q + N * 0.005).reshape(-1, 3)
    inner = (Q - N * 0.005).reshape(-1, 3)
    # the bolt on the back: the quads of the outer sheet inside the shape, lifted a hair
    size = c.get("bolt", 1.0)
    Lc = np.linalg.norm(np.diff(C, axis=0), axis=1).sum()
    bw = w0_ + (W1 - w0_) * (np.clip(UV[..., 1], 0, 1) ** 0.85)
    bx, bz = UV[..., 0] * bw, (0.46 - UV[..., 1]) * Lc
    return (outer, F), (inner, F[:, ::-1]), (Q + N * 0.0085, bx / size, (bz + c.get("boltup", 0.0)) / size / c.get("boltz", 1.0))


def emblem_mesh(Q, bx, bz, pts, up=6):
    """A crisp shape cut from the cape's sheet: the sheet refined, then the triangles inside the outline kept (edges snapped)."""
    from scipy.ndimage import zoom

    Qz = np.stack([zoom(Q[..., k], up, order=1) for k in range(3)], -1)
    x, z = zoom(bx, up, order=1), zoom(bz, up, order=1)
    d = poly2(x, z, pts)
    m = d < 0
    n, w = m.shape
    ij = np.argwhere(m[:-1, :-1] & m[1:, :-1] & m[:-1, 1:] & m[1:, 1:])
    if not len(ij):
        return None
    i, j = ij[:, 0], ij[:, 1]
    F = np.stack([i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j], 1)
    used, inv = np.unique(F, return_inverse=True)
    return Qz.reshape(-1, 3)[used], inv.reshape(-1, 4)


def build(p, fine=1.0, cape=True):
    """Every part of a pose: {name: (vertices, faces)}. `fine` scales the mesh step (1 = the sheet's)."""
    J = joints(p)
    out = {}
    st = 0.0078 * fine
    keys = [k for k in J if not k.startswith("R")]
    lo, hi = bounds(J, keys, 0.20)
    out["suit"] = mesh(lambda P: suit(P, J), lo, hi, st)

    # chest: the bolt, hugging the suit
    Rc, chs = J["Rc"], J["chs"]

    def bolt(P, grow=0.0, lift=0.012):
        q = (P - chs) @ Rc
        b2 = poly2(-q[..., 1], q[..., 2] - 0.004, np.array(BOLT) * 1.0) - grow
        return smax(smax(torso(P, J) - lift, b2), -q[..., 0])

    out["bolt"] = mesh(lambda P: bolt(P), chs - 0.24, chs + 0.24, 0.0036 * fine)

    # belt and buckle, a collar, shoulder caps, knee guards
    Rp = J["Rp"]
    bc = J["pel"] + Rp @ V(0, 0, 0.075)

    def belt(P):
        z = (P - bc) @ Rp[:, 2]
        return smax(torso(P, J) - 0.013, np.abs(z) - 0.022)

    out["belt"] = mesh(belt, bc - 0.2, bc + 0.2, 0.0045 * fine)
    out["buckle"] = mesh(lambda P: box(P, bc + Rp @ V(0.100, 0, 0), Rp, (0.020, 0.040, 0.032), 0.010), bc - 0.2, bc + 0.2, 0.0045 * fine)

    def caps(P, s, lift, cut):
        h, k = J["sh" + s], J["el" + s]
        ax = norm(norm(k - h) + 0.0)
        side = Rc @ V(0, 1 if s == "L" else -1, 0)
        t = (P - h) @ ax
        return smax(smax(cone(P, h + side * 0.004, k, 0.076, 0.058) - lift, t - cut), -((P - h) @ norm(side + Rc[:, 2] * 0.35)) - 0.035)

    for s in "LR":
        h = J["sh" + s]
        out["cap" + s] = mesh(lambda P: caps(P, s, 0.014, 0.070), h - 0.17, h + 0.17, 0.0048 * fine)
        out["captrim" + s] = mesh(lambda P: smax(caps(P, s, 0.020, 0.084), -caps(P, s, 0.030, 0.064)), h - 0.17, h + 0.17, 0.0044 * fine)
        # gauntlets
        e, w = J["el" + s], J["wr" + s]
        ax = norm(w - e)
        L = np.linalg.norm(w - e)

        def gaunt(P, lift=0.0, a=0.24, b=1.06):
            t = (P - e) @ ax / L
            flare = 0.030 * np.clip(1 - (t - a) / 0.5, 0, 1) ** 1.6
            r = np.linalg.norm((P - e) - ((P - e) @ ax)[..., None] * ax, axis=-1)
            return smax(smax(r - (0.050 + flare + lift + 0.004 * np.clip(t, 0, 1)), (a - t) * L), (t - b) * L) * 0.9 - 0.004

        out["gaunt" + s] = mesh(lambda P: gaunt(P), np.minimum(e, w) - 0.12, np.maximum(e, w) + 0.12, 0.0045 * fine)
        out["cuff" + s] = mesh(lambda P: gaunt(P, 0.009, 0.24, 0.40), np.minimum(e, w) - 0.12, np.maximum(e, w) + 0.12, 0.0045 * fine)
        sh = p["hand" + s].get("shape", "fist")
        wR = J["Rhand" + s]
        out["hand" + s] = mesh(lambda P: 1.16 * hand(w + (P - w) / 1.16, w + wR[:, 0] * 0.004, wR, s, sh), w - 0.24, w + 0.24, 0.0042 * fine)

        # boots: the shin's flared top, the foot, the sole
        k, a, Rf = J["kn" + s], J["an" + s], J["Rfoot" + s]
        sx = norm(a - k)
        Ls = np.linalg.norm(a - k)

        def shaft(P, lift=0.0, t0=0.34, t1=1.04):
            t = (P - k) @ sx / Ls
            r = np.linalg.norm((P - k) - ((P - k) @ sx)[..., None] * sx, axis=-1)
            prof = 0.055 + 0.026 * np.clip((0.95 - t) / 0.6, 0, 1) ** 1.2
            return smax(smax(r - prof - lift, (t0 - t) * Ls), (t - t1) * Ls) * 0.9 - 0.004

        def foot(P):
            g = lambda *v: a + Rf @ V(*v)
            d = ell(P, g(-0.012, 0, -0.042), Rf, (0.074, 0.060, 0.062))
            d = smin(d, ell(P, g(0.105, 0, -0.056), Rf, (0.092, 0.064, 0.050)), 0.05)
            d = smin(d, ell(P, g(0.045, 0, -0.030), Rf, (0.070, 0.052, 0.050)), 0.03)
            return smax(d, -((P - g(0, 0, -0.086)) @ Rf[:, 2]))

        lo_, hi_ = np.minimum(k, a) - 0.24, np.maximum(k, a) + 0.24
        out["boot" + s] = mesh(lambda P: smin(shaft(P), foot(P), 0.02), lo_, hi_, 0.0058 * fine)
        out["bootcuff" + s] = mesh(lambda P: shaft(P, 0.010, 0.34, 0.46), lo_, hi_, 0.0055 * fine)

        def sole(P):
            q = (P - a) @ Rf
            e2 = np.minimum(np.sqrt(((q[..., 0] + 0.012) / 0.080) ** 2 + (q[..., 1] / 0.064) ** 2) - 1, np.sqrt(((q[..., 0] - 0.108) / 0.096) ** 2 + (q[..., 1] / 0.069) ** 2) - 1) * 0.066
            br = smax(np.abs(q[..., 0] - 0.05) - 0.07, np.abs(q[..., 1]) - 0.056)
            return smax(smin(e2, br, 0.02), np.abs(q[..., 2] + 0.094) - 0.014)

        out["sole" + s] = mesh(sole, a - 0.24, a + 0.24, 0.0055 * fine)
        # knee guard
        fw = norm((k - J["hp" + s]) / THIGH - (a - k) / SHIN) if np.linalg.norm((k - J["hp" + s]) / THIGH - (a - k) / SHIN) > 0.12 else J["Rp"][:, 0]
        Rk = frame(fw, norm(J["hp" + s] - a))
        out["knee" + s] = mesh(lambda P: smax(ell(P, k + fw * 0.012, Rk, (0.066, 0.056, 0.078)), -((P - k) @ fw) + 0.008), k - 0.12, k + 0.12, 0.0045 * fine)

    # helmet
    Rh, hc = J["Rh"], J["hed"]

    def shell(P):
        d = ell(P, hc, Rh, (HR * 1.02, HR * 0.955, HR * 0.99))
        return smin(d, ell(P, hc + Rh @ V(0.052, 0, -0.085), Rh, (0.142, 0.138, 0.118)), 0.05)

    def ang(P):
        q = (P - hc) @ Rh
        az = np.degrees(np.arctan2(q[..., 1], q[..., 0]))
        el = np.degrees(np.arctan2(q[..., 2] - 0.005, np.hypot(q[..., 0], q[..., 1])))
        return np.abs(az), el

    def visor2(P, grow=0.0):
        az, el = ang(P)
        t = np.clip(az / 84, 0, 1)
        top = 17 + 9.5 * t
        bot = np.interp(az, [0, 7, 34, 60, 84], [-13.5, -17.5, -25, -12, 15])
        d = smax(el - top, bot - el)
        d = smax(d, (az - 84) * 0.9)
        return (d - grow) * math.pi / 180 * HR

    hl, hh = hc - 0.29, hc + 0.29
    out["helmet"] = mesh(shell, hl, hh, 0.0052 * fine)
    front = lambda P: -((P - hc) @ Rh[:, 0]) - 0.02
    out["rim"] = mesh(lambda P: smax(smax(smax(shell(P) - 0.011, -shell(P) - 0.02), visor2(P, 4.6)), front(P)), hl, hh, 0.0040 * fine)
    out["visor"] = mesh(lambda P: smax(smax(smax(shell(P) - 0.0145, -shell(P) - 0.02), visor2(P, 0.0)), front(P)), hl, hh, 0.0036 * fine)

    def crest(P):
        q = (P - hc) @ Rh
        a_ = np.degrees(np.arctan2(q[..., 2], q[..., 0]))  # 0 front, 90 top, 180 back
        a_ = np.where(a_ < -90, a_ + 360, a_)
        w = np.interp(a_, [30, 60, 110, 170, 205], [0.006, 0.019, 0.025, 0.019, 0.004])
        return smax(smax(shell(P) - 0.013, np.abs(q[..., 1]) - w), smax((30 - a_), (a_ - 205)) * 0.0035)

    out["crest"] = mesh(crest, hl, hh, 0.0040 * fine)
    for s, sy in (("L", 1), ("R", -1)):
        c = hc + Rh @ V(-0.022, sy * (HR * 0.955), -0.012)

        def disc(P, r, h0, h1):
            q = (P - c) @ Rh
            return smax(np.hypot(q[..., 0], q[..., 2]) - r, smax(q[..., 1] * sy - h1, h0 - q[..., 1] * sy)) - 0.003

        out["ear" + s] = mesh(lambda P: disc(P, 0.054, -0.05, 0.016), c - 0.1, c + 0.1, 0.0036 * fine)
        out["earlight" + s] = mesh(lambda P: disc(P, 0.029, -0.02, 0.022), c - 0.1, c + 0.1, 0.0036 * fine)

    if cape and p.get("cape"):
        outer, inner, em = cape_mesh(J, p["cape"])
        out["cape"], out["capein"] = outer, inner
        e = emblem_mesh(*em, np.array(BOLT) * 1.35)
        if e:
            out["capebolt"] = e
        for s, sy in (("L", 1), ("R", -1)):
            c = J["chs"] + Rc @ V(0.050, sy * 0.118, 0.135)
            out["clasp" + s] = mesh(lambda P: ell(P, c, Rc, (0.030, 0.036, 0.030)), c - 0.06, c + 0.06, 0.004 * fine)
        nk = J["chs"] + Rc @ V(-0.01, 0, 0.142)

        def collar(P):
            q = (P - nk) @ Rc
            r = np.sqrt((q[..., 0] / 0.118) ** 2 + (q[..., 1] / 0.150) ** 2)
            return np.hypot((r - 1) * 0.13, q[..., 2] - 0.25 * -q[..., 0]) - 0.024

        out["collar"] = mesh(collar, nk - 0.24, nk + 0.24, 0.005 * fine)

    for f in p.get("extra", []):
        out.update(f(J, fine))
    return {k: v for k, v in out.items() if v is not None}, J
