"""
The curler, in five poses (athlete*.glb and curl.json): python curler.py [name …]

A posed body in a zipped jacket and trousers of real cloth, curling shoes with a sole and grippers, gloves, and a helmet
that sits on a head with a neck under it. The body, the shoes and the cloth are Top Bins' own toolkit.
"""

import json, os, sys

sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../topbins/blender"))
from bk import *
from human import Body
import numpy as np, tx
from PIL import Image, ImageDraw
import body as BD, dress as DR, tailor as TL
from dress import M as Part

QUICK = "quick" in sys.argv
reset()
SC = 0.1  # MakeHuman decimetres → metres
MH = Body(
    [
        ("caucasian-male-young", 1.0),
        ("universal-male-young-maxmuscle-averageweight", 0.55),
        ("universal-male-young-averagemuscle-averageweight", 0.45),
    ]
)
ys = MH.V[MH.used][:, 1] * SC
H = float(ys.max() - ys.min())
K = H / 1.82
lean = {}
for m, w in (("maxmuscle", 0.35), ("averagemuscle", 0.65)):
    lean[f"macrodetails/universal-male-young-{m}-minweight"] = w * 0.45
    lean[f"macrodetails/universal-male-young-{m}-averageweight"] = -w * 0.45
P_ = BD.Person("caucasian", 0.35, H, lean)


# MakeHuman axes: x = its left, y = up, z = forward
def leg(s, up, lo, ft):
    return {
        f"upperleg01.{s}": up,
        f"upperleg02.{s}": up,
        f"lowerleg01.{s}": lo,
        f"lowerleg02.{s}": lo,
        f"foot.{s}": ft,
    }


def arm(s, cl, up, lo, ha=None):
    return {
        f"clavicle.{s}": cl,
        f"shoulder01.{s}": [(1 if s == "L" else -1), -0.25, 0.05] if cl is None else cl,
        f"upperarm01.{s}": up,
        f"upperarm02.{s}": up,
        f"lowerarm01.{s}": lo,
        f"lowerarm02.{s}": lo,
        f"wrist.{s}": ha or lo,
    }


def spine(a, n, h):
    return {
        **{k: a for k in ("spine05", "spine04")},
        **{k: n for k in ("spine03", "spine02", "spine01")},
        "neck01": h,
        "neck02": h,
        "neck03": h,
        "head": h,
    }


slide = {
    "root": [0, 0.36, 0.93],
    **spine([0, 0.40, 0.92], [-0.03, 0.30, 0.95], [0, 0.80, 0.60]),
    **leg("L", [0.40, 0.30, 0.87], [-0.16, -0.90, -0.40], [0.05, -0.22, 0.97]),
    **leg("R", [-0.14, -0.16, -0.98], [-0.04, -0.12, -0.99], [0, -0.55, -0.83]),
    **arm("R", [-0.85, 0.0, 0.52], [-0.12, -0.50, 0.86], [0.06, -0.56, 0.83], [0, -0.35, 0.93]),
    **arm("L", [0.90, 0.05, 0.42], [0.90, -0.36, 0.24], [0.66, -0.55, 0.52], [0.4, -0.5, 0.7]),
}


def curlf(s, t=1.0):  # fingers folded round a grip
    o = {}
    for f in range(2, 6):
        for j, (y, z) in enumerate([(-0.5, 0.75), (-0.95, 0.1), (-0.3, -0.9)]):
            o[f"finger{f}-{j+1}.{s}"] = [0, y, z]
    return o


slide.update(curlf("R"))
slide.update(curlf("L"))
cheer = {
    **spine([0, 0.99, -0.08], [0, 0.98, -0.14], [0, 0.97, 0.20]),
    **leg("L", [0.20, -0.97, 0.10], [0.10, -0.99, -0.04], [0.25, -0.30, 0.92]),
    **leg("R", [-0.20, -0.97, 0.06], [-0.10, -0.99, -0.06], [-0.25, -0.30, 0.92]),
    **arm("L", [0.80, 0.55, 0], [0.62, 0.74, 0.12], [0.10, 0.98, 0.16], [0, 1, 0.1]),
    **arm("R", [-0.80, 0.55, 0], [-0.66, 0.72, 0.10], [-0.06, 0.98, 0.18], [0, 1, 0.1]),
}
for s in "LR":
    for f in range(2, 6):
        for j, d in enumerate([(0, 0.75, 0.65), (0, -0.35, 0.93), (0, -0.85, -0.5)]):
            cheer[f"finger{f}-{j+1}.{s}"] = d
down = {
    **spine([0, 0.96, 0.24], [0, 0.88, 0.46], [0, 0.40, 0.92]),
    **leg("L", [0.12, -0.98, 0.10], [0.04, -0.99, -0.10], [0.2, -0.3, 0.93]),
    **leg("R", [-0.14, -0.98, 0.06], [-0.04, -0.99, -0.10], [-0.2, -0.3, 0.93]),
    **arm("L", [0.88, -0.1, 0.35], [0.20, -0.86, 0.46], [-0.32, -0.22, 0.92], [-0.3, -0.3, 0.9]),
    **arm("R", [-0.88, -0.1, 0.35], [-0.20, -0.86, 0.46], [0.30, -0.20, 0.93], [0.3, -0.3, 0.9]),
}
down.update(curlf("L"))
down.update(curlf("R"))
# the moment after letting go: the same slide, the arm run out after the stone, the hand open, eyes up the sheet
release = {
    **slide,
    **spine([0, 0.40, 0.92], [-0.02, 0.34, 0.94], [0, 0.88, 0.47]),
    **arm("R", [-0.80, 0.05, 0.60], [-0.06, -0.24, 0.97], [0.05, -0.12, 0.99], [0, 0.12, 0.99]),
}
for f in range(2, 6):
    for j, d in enumerate([(0, 0.10, 0.99), (0, 0.02, 1.0), (0, -0.10, 0.99)]):
        release[f"finger{f}-{j+1}.R"] = [(f - 3.5) * -0.07, d[1], d[2]]
# sweeping: leaning over the broom beside the running stone, both hands on the pole, the head flat on the ice
sweep = {
    **spine([0, 0.86, 0.51], [0, 0.66, 0.75], [0, 0.50, 0.86]),
    **leg("L", [0.22, -0.70, 0.68], [0.04, -0.97, -0.24], [0.2, -0.25, 0.95]),
    **leg("R", [-0.20, -0.86, -0.47], [-0.08, -0.74, -0.67], [-0.2, -0.45, 0.87]),
    **arm("R", [-0.80, -0.20, 0.50], [-0.42, -0.80, 0.42], [0.42, -0.12, 0.90], [0.3, -0.4, 0.85]),
    **arm("L", [0.70, -0.20, 0.62], [0.10, -0.80, 0.59], [-0.30, -0.62, 0.72], [-0.2, -0.7, 0.7]),
}
sweep.update(curlf("L"))
sweep.update(curlf("R"))


def V3(*a):
    return np.array(a, float)


# The broom's line while sweeping: head on the ice ahead and to the left, both hands along it.
B0, B1 = V3(0.62, 0.02, 0.86), V3(-0.22, 0.93, 0.16)
SET = dict(
    slide=dict(
        pelvis=V3(0, 0.30, 0),
        hips=(0, 74, 0),
        chest=(0, 60, 0),
        head=(0, 12, 0),
        handR=V3(-0.17, 0.205, 0.93),
        elbowR=V3(-0.8, 0.3, 0),
        handL=V3(0.55, 0.24, 0.52),
        elbowL=V3(0.5, 0.6, -0.5),
    ),
    sweep=dict(
        pelvis=V3(0, 0.86, 0),
        hips=(4, 38, 0),
        chest=(16, 56, 0),
        head=(16, 34, 0),
        handR=B1 + (B0 - B1) * 0.07,
        handL=B1 + (B0 - B1) * 0.34,
        elbowR=V3(-1, 0.3, -0.3),
        elbowL=V3(0.7, 0.2, -0.4),
    ),
)
SET["release"] = {**SET["slide"], "handR": V3(-0.20, 0.42, 0.93), "head": (0, 6, 0)}


def angles(R):
    """The yaw, pitch and roll (degrees) that body.rot turns back into R."""
    p = math.asin(max(-1, min(1, -R[1, 2])))
    return tuple(
        math.degrees(a) for a in (math.atan2(R[0, 2], R[2, 2]), p, math.atan2(-R[1, 0], R[1, 1]))
    )


def solve(name, aim, grip):
    """The aimed skeleton as targets for the athlete's own: same hands, same feet, same lean."""
    MH.pose(aim)
    q = lambda n: MH.P[n] * SC  # noqa: E731
    R = MH.R
    o = dict(
        pelvis=(q("upperleg01.L") + q("upperleg01.R")) / 2,
        hips=angles(R["root"] if "root" in aim else R["spine05"]),
        chest=angles(R["spine01"]),
        head=angles(R["head"]),
    )
    if "root" not in aim:
        o["hips"] = tuple(0.45 * a for a in o["hips"])
    for s in "LR":
        for k, a, m, e in (
            ("foot", "upperleg01", "lowerleg01", "foot"),
            ("hand", "upperarm01", "lowerarm01", "wrist"),
        ):
            A, J, E = (q(f"{n}.{s}") for n in (a, m, e))
            o[k + s] = E
            o[("knee" if k == "foot" else "elbow") + s] = BD.norm(J - (A + E) / 2)
        o["footrot" + s] = angles(R[f"foot.{s}"])
        w = R[f"wrist.{s}"]
        o["palm" + s] = (w @ P_.rest[s]["f"], w @ P_.rest[s]["p"])
        o["curl" + s] = grip[s]
    floor = min(o["footL"][1], o["footR"][1]) - 0.09
    if name in SET:
        # set by hand where the kit and the stone need it: up from the ice, from the hips forward
        base = np.array([0, floor, o["pelvis"][2]])
        for k, v in SET[name].items():
            o[k] = base + v if k in ("pelvis", "handL", "handR", "footL", "footR") else v
    print(
        name,
        {
            k: np.round(o[k], 2).tolist()
            for k in ("pelvis", "hips", "chest", "head", "handR", "handL", "footL", "footR")
        },
        round(floor, 3),
    )
    return o


# ---- the kit, cut once
NAVY, BLACK, GOLD = "#1a3488", "#14171f", "#f0ad2c"


T_ = np.linspace(0, 1, 40)
TX = [
    (
        0.128
        - 0.066 * math.sin(math.pi * min(1, t * 1.12) / 1.12 * 0.62) ** 1.3
        + 0.02 * max(0, t - 0.8),
        1.47 - 0.52 * t,
    )
    for t in T_
]


def sheet_jacket(path, hem):
    """Navy, a gold line down each sleeve and side, a dark band at the hem and the cuffs."""
    W_, H_ = 2048, 700
    im = Image.new("RGB", (W_, H_), NAVY)
    d = ImageDraw.Draw(im)
    for back in (False, True):

        def xy(x, y, back=back):
            u = (x + 0.62) / 1.24 * 0.5
            return (1 - u if back else u) * W_, (1 - (y - 0.78) / 0.84) * H_

        for s, sx in (("L", 1), ("R", -1)):
            R = P_.rest[s]
            sh, el, wr = R["sh"], R["el"], R["wr"]
            # the curved seam from the shoulder in to the waist
            d.line(
                [xy(sx * a, y * K) for a, y in TX],
                GOLD,
                15,
                "curve",
            )
            a = sh + (sh - el) * 0.9
            d.line(
                [xy(*a[:2]), xy(*sh[:2]), xy(*el[:2]), xy(*(wr + (wr - el) * 0.2)[:2])],
                NAVY,
                74,
                "curve",
            )
            d.line(
                [xy(*a[:2]), xy(*sh[:2]), xy(*el[:2]), xy(*(wr + (wr - el) * 0.2)[:2])],
                GOLD,
                22,
                "curve",
            )
            c = el + (wr - el) * 0.86
            n = BD.norm(np.array([-(wr - el)[1], (wr - el)[0], 0]))
            e = wr + (wr - el) * 0.3
            d.polygon(
                [xy(*(q + n * g)[:2]) for q, g in ((c, 0.08), (e, 0.08), (e, -0.08), (c, -0.08))],
                BLACK,
            )
        d.rectangle([*sorted_box(xy(-0.4, hem + 0.045), xy(0.4, 0.7))], BLACK)
        d.rectangle([*sorted_box(xy(-0.4, hem + 0.055), xy(0.4, hem + 0.045))], GOLD)
        if not back:
            d.line([xy(0, 1.6), xy(0, hem)], "#0d1a4c", 5)
    im.save(path)


def sorted_box(a, b):
    return min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])


def sheet_trousers(path, m):
    """Black, with a gold line down the outer seam."""
    W_, H_ = 2048, 1024
    im = Image.new("RGB", (W_, H_), BLACK)
    d = ImageDraw.Draw(im)
    d.line([(W_ / 2, 0), (W_ / 2, H_)], GOLD, 96)
    d.line([(W_ / 2 - 60, 0), (W_ / 2 - 60, H_)], "#2b303c", 8)
    d.line([(W_ / 2 + 60, 0), (W_ / 2 + 60, H_)], "#2b303c", 8)
    # rolled round each leg from the inner seam, so the line runs true down the outside
    uv = []
    for f in m.f:
        c = m.v[f].mean(0)
        s_ = "L" if c[0] > 0 else "R"
        sx, r = (1 if c[0] > 0 else -1), P_.rest[s_]
        t = np.clip((r["hip"][1] - m.v[f][:, 1]) / (r["hip"][1] - r["ankle"][1]), 0, 1)
        o = r["hip"][None] * (1 - t[:, None]) + r["ankle"][None] * t[:, None]
        a = np.arctan2(m.v[f][:, 2] - o[:, 2], sx * (m.v[f][:, 0] - o[:, 0]))
        a = a[0] + (a - a[0] + np.pi) % (2 * np.pi) - np.pi
        uv.append([(0.5 + q / (2 * np.pi), y / 1.12) for q, y in zip(a, m.v[f][:, 1])])
    m.uv = uv
    im.save(path)


HEM, SLEEVE = 0.955 * K, 1.93
JK = TL.shirt(
    P_, HEM, SLEEVE, neck=-0.004, ease=0.013, room=0.55, flare=0.03, cuff=0.10, mat="jacket"
)
TR = TL.trousers(P_, 0.085 * K, 1.03 * K, ease=0.009, room=0.12, mat="trousers")
sheet_jacket(tx.OUT + "c_jacket.png", HEM)
sheet_trousers(tx.OUT + "c_trousers.png", TR)
y_ = JK.v[:, 1]
PJ = np.maximum(
    0.8 * np.clip((y_ / K - 1.47) / 0.03, 0, 1) * (np.abs(JK.v[:, 0]) < 0.13),
    0.85 * TL.cuffs(P_, JK, SLEEVE),
)
# the ribbed hem grips the hips, so the jacket blouses over it
PJ = np.maximum(PJ, 0.9 * np.clip((HEM + 0.045 - y_) / 0.02, 0, 1) * (TL.share(JK, TL.ARM) < 0.3))
PT = np.maximum(
    np.clip((TR.v[:, 1] / K - 0.985) / 0.02, 0, 1),
    0.8 * np.clip((0.12 - TR.v[:, 1] / K) / 0.02, 0, 1),
)


def bare(r, c, s):
    """Skin only where it shows: the head and the neck."""
    return not (
        r in ("head", "neck") or (r in ("spine", "clavicle", "shoulder") and c[1] > 1.44 * K)
    )


def skin():
    fi, fc = DR.face_centres(P_)
    b, reg = BD.base(), DR.region_of(P_)
    k = []
    for i, c in zip(fi, fc):
        r = list(reg[b.faces[i]])
        if not bare(max(set(r), key=r.count), c, None):
            k.append(i)
    path = tx.OUT + "c_skin.jpg"
    if not os.path.exists(path):
        im, _ = DR.skin_tex(P_, "#D9A584", "#2A1A10", 0.35, 0.8)
        DR.save_tex(im, path)
    return DR.submesh(P_, k, "face")


def surf(fn, nu, nv, mat, ring=False, thick=0.004):
    """A shell fn(u, v) → point fixed to the head, with a true thickness."""
    n = nu if ring else nu + 1
    v = [fn(i / nu, j / nv) for j in range(nv + 1) for i in range(n)]
    f = []
    for j in range(nv):
        for i in range(nu):
            a, b_ = j * n + i, j * n + (i + 1) % n
            f.append([a, a + n, b_ + n, b_])
    m = Part(np.array(v), f, None, DR.one_bone(len(v), "head"), mat)
    N = DR.normals(m.v, m.f)
    k = len(m.v)
    e = {(q[i], q[(i + 1) % 4]) for q in f for i in range(4)}
    rim = [[y, x, x + k, y + k] for x, y in e if (y, x) not in e]
    return Part(
        np.concatenate([m.v, m.v - N * thick]),
        f + [[i + k for i in q[::-1]] for q in f] + rim,
        None,
        np.tile(m.w, (2, 1)),
        mat,
    )


def pipe(pts, r, mat, bone="head", seg=10):
    P = np.array(pts)
    n = len(P)
    v, f = [], []
    c = P.mean(0)
    for i in range(n):
        t = BD.norm(P[(i + 1) % n] - P[i - 1])
        a = BD.norm(np.cross(t, P[i] - c))
        b_ = np.cross(a, t)
        for k in range(seg):
            q = 2 * np.pi * k / seg
            v.append(P[i] + (a * np.cos(q) + b_ * np.sin(q)) * r)
    for i in range(n):
        for k in range(seg):
            j, l = (i + 1) % n, (k + 1) % seg
            f.append([i * seg + k, i * seg + l, j * seg + l, j * seg + k])
    m = Part(np.array(v), f, None, DR.one_bone(len(v), bone), mat)
    DR.fix_out(m)
    return m


def helmet():
    """A curling helmet: a shell over the crown that stops at the ears and the nape, a gold edge and a dark eye shield."""
    e = P_.head["eye.L"]
    c = np.array([0, e[1] + 0.024, P_.head["head"][2] + 0.016])

    def low(z):  # where the shell ends: above the brow, over the ears, down to the nape
        return -math.radians(4 + 22 * min(1, max(0, (0.55 - z) / 1.1)))

    def pt(az, el, g=1.0):
        x, y, z = math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az)
        return c + np.array([0.092 * x, 0.116 * y, 0.112 * z - 0.012 * max(0, -z) ** 2]) * g

    def shell(u, v):
        az = 2 * math.pi * u
        return pt(az, math.pi / 2 + (low(math.sin(az)) - math.pi / 2) * v)

    rim = [pt(a, low(math.sin(a)), 1.006) for a in np.linspace(0, 2 * math.pi, 72, endpoint=False)]

    def shield(u, v):
        az = math.radians(90 + (u - 0.5) * 164)
        return c + np.array(
            [
                0.100 * math.cos(az),
                -0.004 - 0.050 * v * (0.72 + 0.28 * math.cos((u - 0.5) * 2.6)),
                0.121 * math.sin(az) - 0.006 * v,
            ]
        )

    band = []  # a raised gold line over the crown
    for s in (-1, 1):
        band.append(
            [
                pt(math.pi / 2, a, 1.012) + [s * 0.009, 0, 0]
                for a in np.linspace(math.radians(4), math.radians(198), 40)
            ]
        )
    q = band[0] + band[1]
    n = len(band[0])
    f = [[i, n + i, n + i + 1, i + 1] for i in range(n - 1)]
    line = Part(np.array(q), f, None, DR.one_bone(2 * n, "head"), "trim")
    return [
        surf(shell, 64, 24, "helm", ring=True, thick=0.006),
        pipe(rim, 0.0034, "trim"),
        line,
        surf(shield, 36, 8, "vis", thick=0.002),
    ]


def shoes():
    """A laced shoe on a welted sole; under it, the two grippers, or on the sliding foot the pale slider."""
    o = []
    for s in "LR":
        up, so = DR.shoe(P_, s, "shoe", "sole", grow=0.011, top=0.115, sole_h=0.017)
        o += [up, so]
        lo = so.v[:, 1].min()
        q = so.v[so.v[:, 1] < lo + 1e-4]
        z0, z1 = q[:, 2].min(), q[:, 2].max()
        for a, b_ in ((0.06, 0.34), (0.46, 0.95)):
            z = lambda t: z0 + (z1 - z0) * t  # noqa: E731
            zone = q[(q[:, 2] > z(a) - 0.01) & (q[:, 2] < z(b_) + 0.01)]
            cx, cz = (zone[:, 0].min() + zone[:, 0].max()) / 2, (z(a) + z(b_)) / 2
            rx, rz = (zone[:, 0].max() - zone[:, 0].min()) / 2 * 0.80, (z(b_) - z(a)) / 2
            v, f, n = [], [], 40
            for y, g in ((lo + 0.001, 1.0), (lo - 0.0035, 1.0), (lo - 0.0045, 0.93)):
                for i in range(n):
                    t = 2 * math.pi * i / n
                    k = lambda w: math.copysign(abs(w) ** 0.8, w)  # noqa: E731
                    v.append([cx + rx * g * k(math.cos(t)), y, cz + rz * g * k(math.sin(t))])
            for j in range(2):
                for i in range(n):
                    f.append(
                        [j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i]
                    )
            f.append([2 * n + i for i in range(n)])
            m = Part(
                np.array(v),
                f,
                None,
                np.tile(so.w[0], (len(v), 1)),
                "slider" if s == "L" else "grip",
            )
            near = [int(np.argmin(((so.v - x) ** 2).sum(1))) for x in m.v]
            m.w = so.w[near]
            DR.fix_out(m)
            o.append(m)
    return o


FIXED = [
    skin(),
    DR.layer(
        P_,
        lambda r, c, s: r == "hand"
        or (r == "lowerarm" and DR.limb_t(P_, c, P_.rest[s]["el"], P_.rest[s]["wr"]) > 0.84),
        0.0062,
        "glove",
        2,
    ),
    *helmet(),
    *shoes(),
]
MT = dict(
    jacket=M("jacket", rough=0.62, coat=0.05, coatr=0.5, tex="c_jacket.png"),
    trousers=M("trousers", rough=0.7, tex="c_trousers.png"),
    band=M("band", "#12256a", 0.75),
    face=M("face", rough=0.55, tex="c_skin.jpg"),
    glove=M("glove", "#eaa52a", 0.62),
    shoe=M("shoe", "#f1efe8", 0.42, coat=0.35),
    sole=M("sole", "#1b2038", 0.6),
    grip=M("gripper", "#3a4152", 0.85),
    slider=M("slider", "#cfd8e4", 0.22, coat=0.6),
    helm=M("helm", "#14276b", 0.16, coat=1.0, coatr=0.03),
    vis=M("vis", "#0a0d16", 0.05, 0.4, coat=1.0),
    trim=M("trim", "#f5b32e", 0.22, 1.0),
)
gold, brsh = M("gold", "#f5b32e", 0.42, 0.25, coat=0.3), M("brush", "#f5b32e", 0.8)
pole = M("pole", "#1a1c24", 0.25, coat=0.8)


def broom(p, q, name="broom"):  # head at p, grip end at q
    p, q = Vector(p), Vector(q)
    d = (q - p).normalized()
    Rm = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    L = (q - p).length
    ob = [
        cyl("bp", 0.0135, L, (0, 0, L / 2), pole, 0.003, seg=20),
        cyl("bg", 0.0150, 0.32, (0, 0, L - 0.18), gold, 0.004, seg=20),
    ]
    for o in ob:
        o.matrix_world = Matrix.Translation(p) @ Rm @ o.matrix_basis
    fl = Vector((d.y, -d.x, 0))
    a = math.atan2(fl.y, fl.x) if fl.length > 0.05 else 0
    ob += [
        box("bh", (0.21, 0.075, 0.030), (p.x, p.y, p.z + 0.036), pole, 0.010, (0, 0, a)),
        box("bb", (0.20, 0.066, 0.026), (p.x, p.y, p.z + 0.013), brsh, 0.006, (0, 0, a)),
    ]
    return ob


def athlete(name, aim, grip, stick):
    """One pose → a joined object standing on z = 0 and facing +y, with its broom. Returns it and its joints."""
    pose = solve(name, aim, grip)
    parts = []
    if QUICK:
        parts = [(m, P_.skin(pose, m.v, m.w)) for m in (TR, JK)]
    else:
        flesh, hips = TL.figure(P_, 0.008)
        # the trousers meet the hips and legs only: in the slide the chest lies on the thigh, and between the two
        # the cloth would have nowhere to go
        legs = Part(
            flesh.v,
            [
                f
                for f in flesh.f
                if flesh.v[f][:, 1].mean() < 1.0 * K and TL.share(flesh, TL.ARM)[f].max() < 0.3
            ],
            None,
            flesh.w,
            "c",
        )
        # a leg folded right up holds its shape: the cloth has no room to fall between the calf and the thigh
        hold = np.where(TR.v[:, 0] > 0.02, 0.86, 0) if name in ("slide", "release") else 0
        t = DR.settle(
            P_, [(TR, np.maximum(PT, hold), 1.0)], pose, legs, frames=34, bend=0.12, slack=0.07
        )[0]
        j = DR.settle(P_, [(JK, PJ, 1.0)], pose, hips, frames=34, bend=0.06, gap=0.005, slack=0.11)[
            0
        ]
        bv = P_.skin(pose, flesh.v, flesh.w)
        t = TL.finish(TR, t, [(bv, flesh.f)], sew=4)
        j = TL.finish(JK, j, [(bv, flesh.f), (t, TR.f)], 0.005, sew=6)
        neck = TL.collar(P_, JK, j, bv, flesh.f, h=0.034)
        parts = [(TR, t), (JK, j), (neck, neck.v)]
    parts += [(m, P_.skin(pose, m.v, m.w)) for m in FIXED]
    low = min(v[:, 1].min() for _, v in parts)
    B_ = lambda v: np.c_[-v[:, 0], v[:, 2], v[:, 1] - low]  # noqa: E731
    G, pos = P_.solve(pose)

    def at(bone):
        return Vector(B_(pos[bone][None])[0])

    ob = []
    for i, (m, v) in enumerate(parts):
        o = DR.to_object(f"{m.mat}{i}", Part(B_(v), m.f, m.uv, m.w, m.mat), False)
        if o.data.uv_layers:
            o.data.uv_layers[0].name = "uv"
        coll(o)
        o["angle"] = 180 if m.mat in ("jacket", "trousers", "face", "glove", "band") else 50
        o.data.materials.append(MT[m.mat])
        o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
        n = sum(len(q.vertices) - 2 for q in o.data.polygons)
        if n > 16000:
            q = o.modifiers.new("thin", "DECIMATE")
            q.ratio = 16000 / n
        ob.append(o)
    ob += stick(at)
    apply_all(ob)
    if not QUICK:
        DR.bake_ao(ob, 48, 0.3)
    r = join(name, ob)
    return r, at


def slide_broom(pt):
    w = pt("wrist.L")
    a, h = Vector((w.x + 0.09, w.y + 0.24, 0.03)), w + Vector((-0.03, 0.05, -0.02))
    return broom(
        (a.x, a.y, 0.0), tuple(a + (h - a) * 2.5)
    )  # held out to the side, clear of the arm and the front leg


def cheer_broom(pt):
    f = pt("finger3-1.R")
    return broom((f.x + 0.62, f.y, f.z + 0.16), (f.x - 0.55, f.y, f.z - 0.12))


def down_broom(pt):
    w = pt("wrist.R")
    return broom((0.0, w.y + 0.10, 0.0), (0.0, w.y + 0.02, w.z + 0.06))


SPOT = json.load(open(OUT + "/curl.json")) if os.path.exists(OUT + "/curl.json") else {}


def sweep_broom(pt):
    hi, lo = pt("finger3-1.R"), pt("finger3-1.L")
    d = (lo - hi).normalized()
    d.z = min(d.z, -0.4)
    p = lo + d * ((0.03 - lo.z) / d.z)
    SPOT["sweep"] = [p.x, p.y]
    return broom((p.x, p.y, 0), tuple(hi - d * 0.22))


FULL, OPEN = dict(L=0.8, R=0.8), dict(L=0.8, R=0.08)
CAST = dict(
    slide=(slide, dict(L=0.8, R=0.72), slide_broom, "athlete"),
    cheer=(cheer, FULL, cheer_broom, "athlete2"),
    down=(down, FULL, down_broom, "athlete2"),
    sweep=(sweep, dict(L=0.8, R=0.8), sweep_broom, "athlete3"),
    release=(release, OPEN, slide_broom, "athlete4"),
)
want = [n for n in sys.argv[1:] if n in CAST] or list(CAST)
files = {}
for n in want:
    aim, grip, stick, file = CAST[n]
    o, at = athlete(n, aim, grip, stick)
    if n == "slide":
        SPOT["handle"] = [*at("finger3-1.R")]
    files.setdefault(file, []).append(o)
print("spots", SPOT)
for f_, obs in files.items():
    export(f_, obs, ao=not QUICK)
json.dump(SPOT, open(OUT + "/curl.json", "w"))
