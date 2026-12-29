"""Hard kit for the athletes: helmets, caps, gloves, bat, bikes, skis, Captain Joulz's helmet and cape. Metres."""
import math
import numpy as np
import body as B
import dress as D
from dress import M, one_bone


def grid(fn, nu, nv, mat, close_u=False, bone="head"):
    """A sheet or closed ring surface fn(u, v) → point, u and v in 0…1."""
    v, f, uv = [], [], []
    cu = nu if close_u else nu + 1
    for j in range(nv + 1):
        for i in range(cu):
            v.append(fn(i / nu, j / nv))
    for j in range(nv):
        for i in range(nu):
            a, b = j * cu + i, j * cu + (i + 1) % cu
            f.append([a, b, b + cu, a + cu])
            uv.append([(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)])
    return M(np.array(v), f, uv, one_bone(len(v), bone), mat)


def flip(m):
    m.f = [f[::-1] for f in m.f]
    if m.uv:
        m.uv = [u[::-1] for u in m.uv]
    return m


def tube(pts, r, mat, seg=8, closed=False, bone="root", caps=True, ell=None):
    """A round (or elliptical: ell=(axis, ratio)) tube through points; r may be a list."""
    P = np.asarray(pts, float)
    n = len(P)
    rr = np.full(n, r) if np.isscalar(r) else np.asarray(r, float)
    v, f = [], []
    up = None
    for i in range(n):
        a = P[(i - 1) % n] if (closed or i) else P[i]
        c = P[(i + 1) % n] if (closed or i < n - 1) else P[i]
        t = B.norm(c - a)
        if up is None:
            up = np.array([0, 1.0, 0]) if abs(t[1]) < 0.9 else np.array([1.0, 0, 0])
        s = B.norm(np.cross(t, up))
        up = np.cross(s, t)
        for k in range(seg):
            q = 2 * np.pi * k / seg
            o = s * np.cos(q) + up * np.sin(q)
            if ell is not None:
                ax = np.asarray(ell[0], float)
                o = o + ax * (o @ ax) * (ell[1] - 1)
            v.append(P[i] + o * rr[i])
    m = n if closed else n - 1
    for i in range(m):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg
            c, d = ((i + 1) % n) * seg + (k + 1) % seg, ((i + 1) % n) * seg + k
            f.append([a, b, c, d])
    if caps and not closed:
        f.append(list(range(seg))[::-1])
        f.append([(n - 1) * seg + k for k in range(seg)])
    return M(np.array(v), f, None, one_bone(len(v), bone), mat)


def arc(c, r, a0, a1, n, ax=0):
    """Points of an arc in the plane across axis `ax` (0: the y–z plane)."""
    out = []
    for i in range(n + 1):
        a = np.radians(a0 + (a1 - a0) * i / n)
        p = [r * np.cos(a), r * np.sin(a)]
        q = {0: [0, p[1], p[0]], 1: [p[0], 0, p[1]], 2: [p[0], p[1], 0]}[ax]
        out.append(np.asarray(c, float) + q)
    return out


def lathe(prof, c, axis, mat, seg=32, bone="root"):
    """prof: (radius, along) pairs revolved about `axis` through c."""
    ax = B.norm(axis)
    s = B.norm(np.cross(ax, [0.3, 1, 0.2]))
    u = np.cross(ax, s)
    v, f = [], []
    for r, t in prof:
        for k in range(seg):
            q = 2 * np.pi * k / seg
            v.append(np.asarray(c, float) + ax * t + (s * np.cos(q) + u * np.sin(q)) * r)
    for i in range(len(prof) - 1):
        for k in range(seg):
            a, b = i * seg + k, i * seg + (k + 1) % seg
            f.append([a, b, b + seg, a + seg])
    return M(np.array(v), f, None, one_bone(len(v), bone), mat)


def join(ms, mat=None):
    v, f, o = [], [], 0
    for m in ms:
        v.append(m.v)
        f += [[i + o for i in q] for q in m.f]
        o += len(m.v)
    return M(np.concatenate(v), f, None, np.concatenate([m.w for m in ms]), mat or ms[0].mat)


def two_sided(m, t=0.004):
    """Gives a sheet a thickness (so it lights properly from both sides)."""
    n = D.normals(m.v, m.f)
    k = len(m.v)
    back = [[i + k for i in f[::-1]] for f in m.f]
    cnt = {}
    for f in m.f:
        for a in range(len(f)):
            e = (f[a], f[(a + 1) % len(f)])
            cnt[e] = 1
    rim = [[b, a, a + k, b + k] for (a, b) in cnt if (b, a) not in cnt]
    r = M(np.concatenate([m.v, m.v - n * t]), m.f + back + rim, None, np.concatenate([m.w, m.w]), m.mat)
    if m.uv:
        r.uv = m.uv + [u[::-1] for u in m.uv] + [[(0.02, 0.02)] * 4 for _ in rim]
    return r


# ------------------------------------------------------------------ heads
def skull(p):
    e = p.head["eye.L"]
    return np.array([0, e[1] + 0.022, p.head["head"][2] + 0.018])


def batting_helmet(p, cap=False):
    mat, brim = ("cap", "cap") if cap else ("helmet", "helmet")
    c = skull(p) + [0, 0.0, -0.004]
    rx, ry, rz = (0.090, 0.110, 0.109) if cap else (0.106, 0.124, 0.127)

    def shell(u, v):
        az = 2 * np.pi * u
        side = abs(np.cos(az))
        fr = np.sin(az)
        low = -8 if cap else (-10 - 38 * max(0, side - 0.45) ** 0.7 * (1 if fr < 0.55 else 0) - (12 if fr < -0.3 else 0))
        el = np.radians(90 + (low - 90) * v)
        return c + [rx * np.cos(el) * np.cos(az), ry * np.sin(el), rz * np.cos(el) * np.sin(az)]

    s = flip(grid(shell, 48, 18, mat, close_u=True))
    s = two_sided(s, 0.006)

    def peak(u, v):
        az = np.radians(90 + (u - 0.5) * 118)
        bx, bz = rx * np.cos(az) * 1.0, rz * np.sin(az)
        out = (0.085 if cap else 0.07) * np.sin(np.pi * np.clip(u, 0, 1)) ** 0.55 * v
        return c + [bx * (1 - 0.05 * v), -0.012 - 0.022 * v - 0.034 * (2 * (u - 0.5)) ** 2, bz + out]

    b = two_sided(flip(grid(peak, 20, 6, brim)), 0.005)
    btn = D.ball(c + [0, ry, 0], (0.009, 0.006, 0.009), brim, p, "head", 10, 6)
    return [s, b, btn]


def aero_helmet(p, mat="helmet", visor="visor"):
    """A track sprint helmet: a smooth shell drawn to a short tail, with a wrap visor."""
    c = skull(p) + [0, 0.0, -0.005]

    def shell(u, v):
        az, el = 2 * np.pi * u, np.radians(90 - 118 * v)
        x, y, z = np.cos(el) * np.cos(az), np.sin(el), np.cos(el) * np.sin(az)
        tail = max(0, -z)
        yy = 0.120 * y
        if z > 0.25 and y < 0.0:
            yy = max(yy, -0.004)
        return c + [0.099 * x * (1 - 0.45 * tail**2), yy + 0.012 * tail - 0.01 * tail * (y > 0), 0.122 * z - 0.085 * tail**2.2]

    s = two_sided(flip(grid(shell, 52, 22, mat, close_u=True)), 0.005)

    def vis(u, v):
        az = np.radians(90 + (u - 0.5) * 158)
        el = np.radians(10 - 36 * v * (0.62 + 0.38 * np.cos((u - 0.5) * 2.6)))
        return c + [0.104 * np.cos(el) * np.cos(az), 0.126 * np.sin(el), 0.130 * np.cos(el) * np.sin(az)]

    return [s, two_sided(flip(grid(vis, 32, 8, visor)), 0.002)]


def mitt(p, side, pose_frame):
    """A fielder's glove round the hand: pocket, webbing and fingers as swollen shells. pose_frame: (wrist, f, p)."""
    w, f, pn = [np.asarray(x, float) for x in pose_frame]
    f, pn = B.norm(f), B.norm(pn)
    a = np.cross(f, pn)
    sx = 1 if side == "L" else -1
    out = []
    # the palm: a shallow bowl opening along the palm normal
    c = w + f * 0.115 + pn * 0.03

    def bowl(u, v):
        q = 2 * np.pi * u
        r = np.sin(v * 1.45)
        lobes = 1 + 0.05 * np.cos(q * 5)
        return c + (a * np.cos(q) * 0.125 + f * np.sin(q) * 0.14) * r * lobes - pn * (0.055 * (np.cos(v * 1.45)))

    out.append(two_sided(grid(bowl, 36, 10, "mitt", close_u=True, bone="root"), 0.02))
    ring = [bowl(i / 40, 1.0) + pn * 0.004 for i in range(40)]
    out.append(tube(ring, 0.015, "mitt", 8, closed=True))
    out.append(tube([w - f * 0.05 - pn * 0.01, w + f * 0.03 - pn * 0.005], [0.05, 0.058], "mitt", 14))
    return out


def joulz_helmet(p, dia=0.40):
    """The round helmet of the Captain Joulz master sheet: navy shell, cyan visor in a gold rim, gold ear discs."""
    r = dia / 2
    c = skull(p) + [0, 0.012, -0.004]

    def on(az, el, k=1.0):
        el, az = np.radians(el), np.radians(az)
        return c + r * k * np.array([np.cos(el) * np.sin(az), 0.985 * np.sin(el), np.cos(el) * np.cos(az)])

    def shell(u, v):
        return on(360 * u, 90 - 180 * v)

    out = [grid(shell, 64, 40, "jz_shell", close_u=True)]
    # the visor's outline, from the sheet: a flat brow, tall sides, a low W along the chin
    top = lambda t: 21 - 5 * abs(t) ** 2.2
    def low(t):
        a = abs(t)
        return -25 - 7 * (1 - abs(a - 0.52) / 0.52) + (3.5 if a < 0.12 else 0) * (1 - a / 0.12) + 9 * max(0, a - 0.8) / 0.2

    def vis(u, v):
        t = 2 * u - 1
        az = 66 * t
        return on(az, top(t) + (low(t) - top(t)) * v, 1.018)

    out.append(two_sided(flip(grid(vis, 40, 14, "jz_visor")), 0.004))
    n = 40
    rim = [on(66 * (2 * i / n - 1), top(2 * i / n - 1) + 1, 1.02) for i in range(n + 1)] + [on(67.5, 16 + (low(1) - 16) * k, 1.02) for k in (0.33, 0.66)] + [on(66 * (1 - 2 * i / n), low(1 - 2 * i / n) - 1, 1.02) for i in range(n + 1)] + [on(-67.5, 16 + (low(1) - 16) * k, 1.02) for k in (0.66, 0.33)]
    out.append(tube(rim, 0.0105 * dia / 0.4, "jz_gold", 8, closed=True, bone="head"))
    for s in (1, -1):
        q = c + [s * r * 0.985, -0.006, 0]
        k = dia / 0.4
        out.append(lathe([(0.0, 0.026 * k), (0.028 * k, 0.026 * k), (0.030 * k, 0.018 * k)], q, [s, 0, 0], "jz_cyan", 28, "head"))
        out.append(lathe([(0.030 * k, 0.020 * k), (0.034 * k, 0.028 * k), (0.045 * k, 0.026 * k), (0.050 * k, 0.014 * k), (0.050 * k, -0.02 * k)], q, [s, 0, 0], "jz_gold", 28, "head"))
    for m in out:
        D.fix_out(m) if m.mat in ("jz_gold", "jz_cyan", "jz_shell") else None
    return out


def cape(shL, shR, back, down, length=0.95, flare=0.62, wave=0.05, phase=0.0, lift=0.0, curl=0.10):
    """Captain Joulz's cape from the two shoulder points, trailing along `down` and standing off along `back`.
    The hem has the sheet's swallow-tail points. uv: u across, v from the collar (0) to the hem (1)."""
    shL, shR, back, down = [np.asarray(x, float) for x in (shL, shR, back, down)]
    back, down = B.norm(back), B.norm(down)
    mid = (shL + shR) / 2
    side = B.norm(shL - shR)
    w0 = np.linalg.norm(shL - shR)

    def f(u, v):
        t = 2 * u - 1
        w = w0 + (flare - w0) * v**0.8
        # wide shallow pleats that deepen toward the hem, and a slow roll down the length
        pl = wave * v**0.8 * np.sin(t * 7.5 + phase) + 0.45 * wave * v * np.sin(t * 13 + 2 * phase)
        roll = lift * v * v + curl * np.sin(v * 4.2 + phase) * v
        hem = v * (1 - 0.0 * abs(t))
        L = length * hem
        if v > 0.86:
            z = (v - 0.86) / 0.14
            tip = 0.085 * np.abs(np.sin(t * 2.36)) ** 1.5 * (1 if abs(t) > 0.18 else 0.7) + 0.05 * np.cos(t * 9.4)
            L += z * tip
        off = 0.035 + 0.05 * (1 - np.exp(-v * 5)) - 0.03 * t * t * (1 - v)
        return mid + side * (w / 2) * t + down * L + back * (off + pl + roll)

    return two_sided(grid(f, 44, 40, "jz_cape", bone="root"), 0.006)


# ------------------------------------------------------------------ things in hands
def bat(knob, direction, length=0.86):
    k, d = np.asarray(knob, float), B.norm(direction)
    prof = [(0.0, 0.0), (0.024, 0.0), (0.026, 0.01), (0.016, 0.022), (0.0125, 0.04), (0.0125, 0.24), (0.015, 0.34), (0.024, 0.50), (0.032, 0.62), (0.0335, 0.80), (0.030, 0.845), (0.018, 0.86), (0.0, 0.862)]
    s = length / 0.862
    m = lathe([(r, t * s) for r, t in prof if t >= 0.24], k, d, "bat", 24)
    g = lathe([(r, t * s) for r, t in prof if t <= 0.24], k, d, "grip", 20)
    D.fix_out(m)
    D.fix_out(g)
    return [m, g]


def putter(head_at, grip_at, face=(1, 0, 0)):
    h, g = np.asarray(head_at, float), np.asarray(grip_at, float)
    d = B.norm(g - h)
    out = [tube([h + [0, 0.02, 0], g - d * 0.24], 0.0055, "steel", 10), tube([g - d * 0.26, g], [0.011, 0.014], "grip", 12)]
    fx = B.norm(face)
    sd = B.norm(np.cross([0, 1, 0], fx))
    v = []
    for a in (-1, 1):
        for b in (-1, 1):
            for c in (0, 1):
                v.append(h + sd * a * 0.055 + fx * b * 0.018 + np.array([0, 0.028, 0]) * c + sd * 0.03)
    f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    b = M(np.array(v), f, None, one_bone(8, "root"), "jz_gold")
    D.fix_out(b)
    return out + [b]


# ------------------------------------------------------------------ track bike
BIKE = dict(bb=(0, 0.285, 0.0), saddle=(0, 0.985, -0.165), head=(0, 0.80, 0.50), rear=(0, 0.335, -0.405), front=(0, 0.335, 0.605), crank=0.165, drop=(0.19, 0.735, 0.575))


def bike(phase=0.0, scheme="rival"):
    """A fixed-gear track sprinter: aero frame, rear disc, five-spoke front, drop bars. phase: crank angle, degrees
    (0: the left pedal forward)."""
    g = {k: np.array(v, float) if not np.isscalar(v) else v for k, v in BIKE.items()}
    out = []
    X = np.array([1.0, 0, 0])
    ht, hb = g["head"], np.array([0, 0.665, 0.535])
    st = np.array([0, 0.80, -0.115])
    ell = (X, 0.42)
    fr = [
        tube([g["bb"], st + [0, 0.02, 0]], [0.036, 0.03], "frame", 16, ell=ell),
        tube([hb + [0, 0.01, 0], g["bb"] * 0.6 + hb * 0.4, g["bb"]], [0.036, 0.042, 0.04], "frame", 16, ell=ell),
        tube([ht - [0, 0.03, 0], st], [0.028, 0.024], "frame", 16, ell=ell),
        tube([ht + [0, 0.02, -0.005], hb - [0, 0.02, 0]], 0.028, "frame", 16, ell=(X, 0.8)),
    ]
    for s in (1, -1):
        fr.append(tube([st - [0, 0.09, 0], np.array([0.035 * s, 0.6, -0.24]), g["rear"] + X * 0.055 * s], [0.013, 0.012, 0.011], "frame", 10))
        fr.append(tube([g["bb"] + X * 0.02 * s, g["bb"] * 0.4 + g["rear"] * 0.6 + X * 0.045 * s, g["rear"] + X * 0.055 * s], [0.017, 0.014, 0.012], "frame", 10))
        fr.append(tube([hb + X * 0.03 * s + [0, -0.01, 0], hb * 0.45 + g["front"] * 0.55 + X * 0.045 * s + [0, 0.02, 0.0], g["front"] + X * 0.045 * s], [0.019, 0.017, 0.011], "frame", 12, ell=(X, 0.6)))
    fr.append(tube([hb + X * 0.034, hb - X * 0.034], 0.02, "frame", 12))
    out += fr
    out.append(tube([st + [0, 0.0, 0], g["saddle"] - [0, 0.02, -0.005]], 0.016, "carbon", 14, ell=(X, 0.6)))
    # saddle
    sd = g["saddle"]
    out.append(two_sided(flip(grid(lambda u, v: sd + [(2 * u - 1) * (0.07 * (1 - v) ** 1.3 + 0.019), 0.012 - 0.03 * (2 * u - 1) ** 2, -0.10 + 0.27 * v], 10, 14, "carbon", bone="root")), 0.02))
    # bars and stem
    out.append(tube([ht + [0, 0.02, -0.005], ht + [0, 0.015, 0.075]], 0.017, "carbon", 12))
    for s in (1, -1):
        c = ht + [0, 0.015, 0.075]
        pts = [c, c + [0.09 * s, 0, 0.0], c + [0.16 * s, 0, 0.012], c + [0.185 * s, -0.012, 0.05], c + [0.19 * s, -0.055, 0.078], c + [0.19 * s, -0.105, 0.058], c + [0.19 * s, -0.125, 0.01], c + [0.19 * s, -0.128, -0.05]]
        out.append(tube(pts, 0.0125, "carbon", 10))
        out.append(tube(pts[-3:], 0.0155, "tape", 10))
    # wheels
    R = 0.335
    for key, disc in (("rear", True), ("front", False)):
        c = g[key]
        out.append(lathe([(R - 0.021, -0.010), (R - 0.004, -0.0095), (R, 0), (R - 0.004, 0.0095), (R - 0.021, 0.010)], c, X, "tyre", 72))
        if disc:
            out.append(lathe([(0.0, 0.034), (0.03, 0.033), (0.05, 0.026), (R - 0.05, 0.013), (R - 0.018, 0.010)], c, X, "disc", 72))
            out.append(lathe([(0.0, -0.034), (0.03, -0.033), (0.05, -0.026), (R - 0.05, -0.013), (R - 0.018, -0.010)], c, X, "disc", 72))
        else:
            out.append(lathe([(R - 0.068, 0.0), (R - 0.05, 0.011), (R - 0.018, 0.0105), (R - 0.018, -0.0105), (R - 0.05, -0.011), (R - 0.068, 0.0)], c, X, "disc", 72))
            for k in range(5):
                a = np.radians(72 * k + 18 + phase * 0.6)
                d = np.array([0, np.sin(a), np.cos(a)])
                t = np.array([0, np.cos(a), -np.sin(a)])
                out.append(tube([c + d * 0.02, c + d * 0.12, c + d * (R - 0.055)], [0.028, 0.019, 0.026], "disc", 12, ell=(X, 0.36)))
            out.append(lathe([(0.0, 0.045), (0.022, 0.045), (0.026, 0.02), (0.026, -0.02), (0.022, -0.045), (0.0, -0.045)], c, X, "carbon", 20))
    # drivetrain
    bbx = g["bb"] - X * 0.055
    out.append(lathe([(0.055, -0.003), (0.10, -0.003), (0.104, 0), (0.10, 0.003), (0.055, 0.003), (0.055, -0.003)], bbx, X, "chrome", 48))
    for k in range(5):
        a = np.radians(72 * k + phase)
        out.append(tube([bbx, bbx + np.array([0, np.sin(a), np.cos(a)]) * 0.075], 0.008, "carbon", 6))
    rc = g["rear"] - X * 0.055
    out.append(lathe([(0.0, -0.003), (0.035, -0.003), (0.035, 0.003), (0.0, 0.003)], rc, X, "chrome", 24))
    for sgn in (1, -1):
        out.append(tube([bbx + [0, 0.102 * sgn, 0], rc + [0, 0.036 * sgn, 0]], 0.0045, "chrome", 6))
    ped = {}
    for s, side, off in ((1, "L", 0), (-1, "R", 180)):
        a = np.radians(phase + off)
        d = np.array([0, np.sin(-a), np.cos(a)])
        e = g["bb"] + d * g["crank"] + X * 0.075 * s
        out.append(tube([g["bb"] + X * 0.062 * s, e], [0.016, 0.012], "carbon", 10, ell=(X, 0.5)))
        out.append(tube([e, e + X * 0.075 * s], 0.012, "carbon", 8))
        ped[side] = e + X * 0.045 * s
    for m in out:
        if m.mat in ("disc", "tyre", "chrome", "frame", "carbon", "tape"):
            D.fix_out(m)
    # one mesh per material
    by = {}
    for m in out:
        by.setdefault(m.mat, []).append(m)
    return [join(v) for v in by.values()], ped


# ------------------------------------------------------------------ skis
def ski(ankle, footrot, side, L=1.72):
    """A race ski under a boot whose ankle is at `ankle` with orientation footrot; binding and boot shell included."""
    R = B.rot(*footrot)
    a = np.asarray(ankle, float)
    sole = a + R @ np.array([0, -0.108, 0.045])

    def f(u, v):
        t = v
        z = (t - 0.44) * L
        w = 0.031 + 0.013 * (2 * t - 1) ** 2 + 0.004 * t
        if t > 0.93:
            w *= math.sqrt(max(0.02, 1 - ((t - 0.93) / 0.07) ** 2))
        if t < 0.02:
            w *= 0.8 + 10 * t
        y = 0.004 + (0.13 * ((t - 0.86) / 0.14) ** 2 if t > 0.86 else 0) + (0.02 * ((0.05 - t) / 0.05) ** 2 if t < 0.05 else 0)
        return sole + R @ np.array([(2 * u - 1) * w, y, z])

    s = two_sided(flip(grid(f, 6, 60, "ski", bone="root")), 0.012)
    out = [s]
    for z0, z1, h in ((-0.17, -0.09, 0.05), (0.13, 0.20, 0.035), (-0.09, 0.13, 0.016)):
        out.append(box(sole + R @ np.array([0, h / 2 + 0.006, (z0 + z1) / 2]), (0.034, h / 2, (z1 - z0) / 2), "binding", R))
    return out


def box(c, half, mat, R=None):
    R = np.eye(3) if R is None else R
    v = np.array([np.asarray(c, float) + R @ (np.array([x, y, z]) * half) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)])
    f = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    m = M(v, f, None, one_bone(8, "root"), mat)
    D.fix_out(m)
    return m


def ski_boot(p, side, pose, mat="jz_boot"):
    """A hard race boot round the shin and foot, posed with the foot (the cuff leans with the shin)."""
    b = B.base()
    r = p.rest[side]
    an = r["ankle"]
    out = []

    def shell(u, v):
        q = 2 * np.pi * u
        # v 0…0.5 foot, 0.5…1 cuff
        z = np.cos(q)
        x = np.sin(q)
        y = v * 0.30 - 0.10
        t = np.clip((y + 0.10) / 0.12, 0, 1)
        rz = 0.150 * (1 - t) + 0.072 * t
        rx = 0.056 * (1 - t) + 0.060 * t
        cz = 0.045 * (1 - t) + 0.012 * t
        rx += 0.006 * np.clip((y - 0.1) / 0.1, 0, 1)
        return an + [x * rx * (1 - 0.1 * max(0, z) * (1 - t)), y, cz + z * rz]

    m = grid(shell, 32, 22, mat, close_u=True)
    w = np.zeros((len(m.v), len(b.order)))
    k = np.clip((m.v[:, 1] - an[1]) / 0.10, 0, 1)
    w[:, b.bi[f"foot.{side}"]] = 1 - k
    w[:, b.bi[f"lowerleg02.{side}"]] = k
    m.w = w
    D.fix_out(m)
    out.append(m)
    for y, zc in ((0.02, 0.086), (0.075, 0.075), (0.135, 0.074), (0.175, 0.076)):
        pts = [an + [0.066 * np.sin(q), y, 0.012 + 0.078 * np.cos(q)] for q in np.linspace(-1.35, 1.35, 12)]
        t = tube(pts, 0.0065, "jz_gold", 6)
        kk = float(np.clip(y / 0.10, 0, 1))
        w = np.zeros((len(t.v), len(b.order)))
        w[:, b.bi[f"foot.{side}"]] = 1 - kk
        w[:, b.bi[f"lowerleg02.{side}"]] = kk
        t.w = w
        out.append(t)
    return out


def ski_pole(hand, tip):
    h, t = np.asarray(hand, float), np.asarray(tip, float)
    d = B.norm(t - h)
    top = h - d * 0.07
    return [tube([h + d * 0.06, t], [0.0085, 0.006], "pole", 10), tube([top, h + d * 0.08], [0.017, 0.014], "grip", 12), lathe([(0.0, 0), (0.042, 0.004), (0.046, 0.0), (0.012, -0.012)], t - d * 0.07, d, "carbon", 20)]
