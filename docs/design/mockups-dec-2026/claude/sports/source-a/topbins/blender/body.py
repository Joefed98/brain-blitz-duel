"""
Athletes for the Sports mockups (part B). Pictures only: nothing here ships in the app.

The anatomy is MakeHuman's base mesh, its morph targets, rig and weights, all released CC0 (LICENSE.ASSETS.md in
github.com/makehumancommunity/makehuman). This module turns them into posed people in metres (y up, +z the way the
person faces, +x their left): morphs, a small IK pose solver and dual-quaternion skinning, in numpy.

Point MH_DATA at a checkout's makehuman/data folder.
"""

import json, os
import numpy as np

MH = os.environ.get("MH_DATA", "/home/user/mh/makehuman/makehuman/data")


def norm(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def rot(yaw=0.0, pitch=0.0, roll=0.0):
    """Degrees. yaw turns to the left (+x), pitch leans forward, roll tips to the right side."""
    y, p, r = np.radians([yaw, pitch, roll])
    cy, sy, cp, sp, cr, sr = np.cos(y), np.sin(y), np.cos(p), np.sin(p), np.cos(r), np.sin(r)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, sr, 0], [-sr, cr, 0], [0, 0, 1]])
    return Ry @ Rx @ Rz


def q_from_m(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        q = [s / 4, (m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s]
    else:
        i = int(np.argmax(np.diag(m)))
        j, k = (i + 1) % 3, (i + 2) % 3
        s = np.sqrt(max(1e-12, 1 + m[i, i] - m[j, j] - m[k, k])) * 2
        q = [0, 0, 0, 0]
        q[0] = (m[k, j] - m[j, k]) / s
        q[i + 1] = s / 4
        q[j + 1] = (m[j, i] + m[i, j]) / s
        q[k + 1] = (m[k, i] + m[i, k]) / s
    return norm(q)


def m_from_q(q):
    w, x, y, z = q
    return np.array(
        [
            [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
            [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
            [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
        ]
    )


def slerp_m(a, b, t):
    qa, qb = q_from_m(a), q_from_m(b)
    d = qa @ qb
    if d < 0:
        qb, d = -qb, -d
    if d > 0.9995:
        return m_from_q(norm(qa + (qb - qa) * t))
    th = np.arccos(d)
    return m_from_q((np.sin((1 - t) * th) * qa + np.sin(t * th) * qb) / np.sin(th))


def swing(a, b):
    """The shortest rotation taking direction a to b."""
    a, b = norm(a), norm(b)
    c = a @ b
    if c < -0.9999:
        ax = norm(np.cross(a, [1, 0, 0]) if abs(a[0]) < 0.9 else np.cross(a, [0, 1, 0]))
        return 2 * np.outer(ax, ax) - np.eye(3)
    v = np.cross(a, b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)


def twist_part(R, axis, t):
    """A fraction t of R's twist about axis."""
    q = q_from_m(R)
    if q[0] < 0:
        q = -q
    axis = norm(axis)
    ang = 2 * np.arctan2(q[1:] @ axis, q[0])
    h = ang * t / 2
    return m_from_q(np.concatenate([[np.cos(h)], np.sin(h) * axis]))


def frame(d, h):
    d = norm(d)
    h = norm(np.asarray(h, float) - d * (np.asarray(h, float) @ d))
    return np.stack([d, h, np.cross(d, h)], 1)


class Base:
    def __init__(self):
        V, VT, faces, ft, groups, cur = [], [], [], [], [], None
        for ln in open(f"{MH}/3dobjs/base.obj"):
            if ln.startswith("v "):
                V.append([float(x) for x in ln.split()[1:4]])
            elif ln.startswith("vt "):
                VT.append([float(x) for x in ln.split()[1:3]])
            elif ln.startswith("g "):
                cur = ln.split()[1]
            elif ln.startswith("f "):
                p = [q.split("/") for q in ln.split()[1:]]
                faces.append([int(q[0]) - 1 for q in p])
                ft.append([int(q[1]) - 1 for q in p])
                groups.append(cur)
        self.V, self.VT = np.array(V), np.array(VT)
        self.faces, self.ft, self.groups = faces, ft, np.array(groups)
        sk = json.load(open(f"{MH}/rigs/default.mhskel"))
        self.bones, self.jointv = sk["bones"], sk["joints"]
        self.order, seen = [], set()
        while len(self.order) < len(self.bones):
            for b, v in self.bones.items():
                if b not in seen and (v["parent"] is None or v["parent"] in seen):
                    self.order.append(b)
                    seen.add(b)
        self.bi = {b: i for i, b in enumerate(self.order)}
        W = np.zeros((len(V), len(self.order)))
        for b, lst in json.load(open(f"{MH}/rigs/default_weights.mhw"))["weights"].items():
            if b in self.bi and lst:
                a = np.array(lst)
                W[a[:, 0].astype(int), self.bi[b]] += a[:, 1]
        W[W.sum(1) == 0, 0] = 1
        self.W = W / W.sum(1, keepdims=True)

    def target(self, path):
        d = np.zeros_like(self.V)
        for ln in open(f"{MH}/targets/{path}.target"):
            if ln.startswith("#") or not ln.strip():
                continue
            i, x, y, z = ln.split()
            d[int(i)] = float(x), float(y), float(z)
        return d


BASE = None


def base():
    global BASE
    if BASE is None:
        BASE = Base()
    return BASE


class Person:
    """A rest-pose body: `targets` is {target path: weight}; height in metres to the crown."""

    def __init__(self, race="caucasian", muscle=0.75, height=1.82, extra=None):
        b = base()
        V = b.V + b.target(f"macrodetails/{race}-male-young")
        V = (
            V
            + muscle * b.target("macrodetails/universal-male-young-maxmuscle-averageweight")
            + (1 - muscle)
            * b.target("macrodetails/universal-male-young-averagemuscle-averageweight")
        )
        V = V + 0.9 * b.target(
            "macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions"
        )
        for k, w in (extra or {}).items():
            V = V + w * b.target(k)
        self.body_v = np.unique(
            np.concatenate([f for f, g in zip(b.faces, b.groups) if g == "body"])
        )
        lo, hi = V[self.body_v, 1].min(), V[self.body_v, 1].max()
        self.scale = height / (hi - lo)
        V = (V - [0, lo, 0]) * self.scale
        self.V, self.height = V, height
        self.J = {k: V[v].mean(0) for k, v in b.jointv.items()}
        self.head = {n: self.J[f"{n}____head"] for n in b.order}
        self.tail = {n: self.J[f"{n}____tail"] for n in b.order}
        self.rest = self._rest()

    def _rest(self):
        h = self.head
        r = {}
        for s, sx in (("L", 1), ("R", -1)):
            r[s] = dict(
                hip=h[f"upperleg01.{s}"],
                knee=h[f"lowerleg01.{s}"],
                ankle=h[f"foot.{s}"],
                sh=h[f"upperarm01.{s}"],
                el=h[f"lowerarm01.{s}"],
                wr=h[f"wrist.{s}"],
                cl=h[f"clavicle.{s}"],
            )
            f = norm(h[f"finger3-1.{s}"] - h[f"wrist.{s}"])
            across = norm(h[f"finger2-1.{s}"] - h[f"finger5-1.{s}"])  # little finger to index
            p = np.cross(f, across) * sx
            r[s]["f"], r[s]["p"] = f, norm(p if p[1] < 0 else -p)
        r["pelvis"] = h["root"]
        return r

    def rest_pose(self):
        r = self.rest
        P = dict(
            pelvis=(r["L"]["hip"] + r["R"]["hip"]) / 2,
            hips=(0, 0, 0),
            chest=(0, 0, 0),
            head=(0, 0, 0),
        )
        for s, sx in (("L", 1), ("R", -1)):
            P["foot" + s] = r[s]["ankle"].copy()
            P["footrot" + s] = (0, 0, 0)
            P["knee" + s] = np.array([0.0, 0, 1])
            P["hand" + s] = r[s]["wr"].copy()
            P["elbow" + s] = np.array([0, 0, -1.0])
            P["palm" + s] = None
            P["curl" + s] = 0.15
        return P

    def solve(self, pose):
        """Global rotation and head position for every bone."""
        b, r = base(), self.rest
        full = self.rest_pose()
        full.update(pose)
        P = full
        RP, RC, RH = rot(*P["hips"]), rot(*P["chest"]), rot(*P["head"])
        hipmid = (r["L"]["hip"] + r["R"]["hip"]) / 2
        G, pos = {}, {}
        G["root"] = RP
        pos["root"] = np.asarray(P["pelvis"], float) + RP @ (self.head["root"] - hipmid)
        fr = {"spine05": 0.12, "spine04": 0.35, "spine03": 0.62, "spine02": 0.88, "spine01": 1.0}
        nk = {"neck01": 0.3, "neck02": 0.55, "neck03": 0.8, "head": 1.0}

        def place(n):
            p = b.bones[n]["parent"]
            pos[n] = pos[p] + G[p] @ (self.head[n] - self.head[p])

        for n in ("spine05", "spine04", "spine03", "spine02", "spine01"):
            place(n)
            G[n] = slerp_m(RP, RC, fr[n])
        for n in ("neck01", "neck02", "neck03", "head"):
            place(n)
            G[n] = slerp_m(RC, RH, nk[n])
        for s, sx in (("L", 1), ("R", -1)):
            R0 = r[s]
            # legs
            n = f"pelvis.{s}"
            place(n)
            G[n] = RP
            place(f"upperleg01.{s}")
            hip = pos[f"upperleg01.{s}"]
            foot = np.asarray(P["foot" + s], float)
            l1, l2 = np.linalg.norm(R0["knee"] - R0["hip"]), np.linalg.norm(
                R0["ankle"] - R0["knee"]
            )
            knee, foot = two_bone(hip, foot, l1, l2, P["knee" + s])
            t, sh = norm(knee - hip), norm(foot - knee)
            hinge = np.cross(t, -np.asarray(P["knee" + s], float))
            Rt = frame(t, hinge) @ frame(R0["knee"] - R0["hip"], [1, 0, 0]).T
            Rs = frame(sh, hinge) @ frame(R0["ankle"] - R0["knee"], [1, 0, 0]).T
            sw = swing(RP @ (R0["knee"] - R0["hip"]), knee - hip) @ RP
            tw = Rt @ sw.T
            G[f"upperleg01.{s}"] = twist_part(tw, t, 0.45) @ sw
            G[f"upperleg02.{s}"] = Rt
            G[f"lowerleg01.{s}"] = Rs
            fr_ = P["footrot" + s]
            RF = rot(*fr_) if fr_ is not None else Rs
            G[f"lowerleg02.{s}"] = twist_part(RF @ Rs.T, sh, 0.4) @ Rs
            for m in (f"upperleg02.{s}", f"lowerleg01.{s}", f"lowerleg02.{s}", f"foot.{s}"):
                place(m)
            G[f"foot.{s}"] = RF
            # arms: the collar bone follows the arm a little
            place(f"clavicle.{s}")
            hand = np.asarray(P["hand" + s], float)
            a1, a2 = np.linalg.norm(R0["el"] - R0["sh"]), np.linalg.norm(R0["wr"] - R0["el"])
            Rc = RC
            for _ in range(2):
                sh0 = pos[f"clavicle.{s}"] + Rc @ (
                    self.head[f"shoulder01.{s}"] - self.head[f"clavicle.{s}"]
                )
                shp = sh0 + Rc @ (R0["sh"] - self.head[f"shoulder01.{s}"])
                el, hd = two_bone(shp, hand, a1, a2, P["elbow" + s])
                want = swing(RC @ (R0["el"] - R0["sh"]), el - shp)
                Rc = slerp_m(np.eye(3), want, 0.22) @ RC
            G[f"clavicle.{s}"] = Rc
            place(f"shoulder01.{s}")
            G[f"shoulder01.{s}"] = slerp_m(np.eye(3), want, 0.35) @ RC
            place(f"upperarm01.{s}")
            shp = pos[f"upperarm01.{s}"]
            el, hd = two_bone(shp, hand, a1, a2, P["elbow" + s])
            u, fo = norm(el - shp), norm(hd - el)
            hinge = np.cross(u, -np.asarray(P["elbow" + s], float))
            Ru = (
                frame(u, hinge)
                @ frame(R0["el"] - R0["sh"], np.cross(R0["el"] - R0["sh"], [0, 0, 1])).T
            )
            Rf = (
                frame(fo, hinge)
                @ frame(R0["wr"] - R0["el"], np.cross(R0["wr"] - R0["el"], [0, 0, 1])).T
            )
            sw = swing(RC @ (R0["el"] - R0["sh"]), el - shp) @ RC
            G[f"upperarm01.{s}"] = twist_part(Ru @ sw.T, u, 0.4) @ sw
            G[f"upperarm02.{s}"] = Ru
            pl = P["palm" + s]
            if pl is None:
                Rh = Rf
            else:  # (finger direction, palm normal)
                fd, pn = pl
                fd = fo if fd is None else fd
                Rh = frame(fd, pn) @ frame(R0["f"], R0["p"]).T
            tw = Rh @ Rf.T
            G[f"lowerarm01.{s}"] = twist_part(tw, fo, 0.2) @ Rf
            G[f"lowerarm02.{s}"] = twist_part(tw, fo, 0.65) @ Rf
            G[f"wrist.{s}"] = Rh
            for m in (f"upperarm02.{s}", f"lowerarm01.{s}", f"lowerarm02.{s}", f"wrist.{s}"):
                place(m)
            # fingers curl about the knuckle line, the thumb across the palm
            c = P["curl" + s]
            ax = Rh @ norm(np.cross(R0["f"], R0["p"]))
            for fi in range(1, 6):
                for k in range(1, 4):
                    n = f"finger{fi}-{k}.{s}"
                    if fi == 1:
                        ang = c * [30, 48, 55][k - 1]
                        axis = Rh @ norm(
                            np.cross(
                                self.head[f"finger1-3.{s}"] - self.head[f"finger1-2.{s}"],
                                R0["p"] * 0.6
                                + norm(self.head[f"finger5-1.{s}"] - self.head[f"finger2-1.{s}"]),
                            )
                        )
                    else:
                        ang = c * [82, 96, 66][k - 1]
                        axis = ax
                    par = b.bones[n]["parent"]
                    if par not in G:
                        place(par)
                        G[par] = Rh
                    place(n)
                    q = np.concatenate(
                        [[np.cos(np.radians(ang) / 2)], np.sin(np.radians(ang) / 2) * axis]
                    )
                    G[n] = m_from_q(q) @ G[par]
        for n in b.order:
            if n not in G:
                p = b.bones[n]["parent"]
                G[n] = G[p]
            if n not in pos:
                place(n)
        return G, pos

    def skin(self, pose, V=None, W=None):
        """Poses rest vertices V (default the whole base mesh) with weights W, by dual quaternions."""
        b = base()
        V = self.V if V is None else V
        W = b.W if W is None else W
        G, pos = self.solve(pose)
        q = np.array([q_from_m(G[n]) for n in b.order])
        t = np.array([pos[n] - G[n] @ self.head[n] for n in b.order])
        # sign-align to the root, then per vertex to its heaviest bone
        top = np.argmax(W, 1)
        S = np.sign(np.einsum("ij,kj->ik", q, q))
        S[S == 0] = 1
        Wm = W * S[top]
        w, x, y, z = q.T
        tx, ty, tz = t.T
        d = 0.5 * np.stack(
            [
                -tx * x - ty * y - tz * z,
                tx * w + ty * z - tz * y,
                -tx * z + ty * w + tz * x,
                tx * y - ty * x + tz * w,
            ],
            1,
        )
        Q, D = Wm @ q, Wm @ d
        n = np.linalg.norm(Q, axis=1, keepdims=True)
        Q, D = Q / n, D / n
        qv, qw = Q[:, 1:], Q[:, :1]
        dv, dw = D[:, 1:], D[:, :1]
        c = np.cross(qv, V) + qw * V
        out = V + 2 * np.cross(qv, c)
        return out + 2 * (qw * dv - dw * qv + np.cross(qv, dv))

    def bone_matrix(self, pose, bone):
        """(R, t) taking rest-space points fixed to a bone into the pose."""
        G, pos = self.solve(pose)
        return G[bone], pos[bone] - G[bone] @ self.head[bone]


def two_bone(a, c, l1, l2, pole):
    """The middle joint (and the reachable end) of a two-bone limb from a to c, bending toward `pole`."""
    a, c, pole = np.asarray(a, float), np.asarray(c, float), norm(pole)
    d = np.linalg.norm(c - a)
    u = (c - a) / (d + 1e-9)
    d2 = min(max(d, abs(l1 - l2) + 0.01), (l1 + l2) * 0.997)
    c = a + u * d2
    x = (l1 * l1 - l2 * l2 + d2 * d2) / (2 * d2)
    h = np.sqrt(max(0, l1 * l1 - x * x))
    n = pole - u * (pole @ u)
    n = norm(n) if np.linalg.norm(n) > 1e-6 else norm(np.cross(u, [1, 0, 0]))
    return a + u * x + n * h, c


def lerp_pose(p, a, b, t):
    """Between two poses (targets move in straight lines), for the cloth to settle along."""
    fa, fb = p.rest_pose(), p.rest_pose()
    fa.update(a)
    fb.update(b)
    out = {}
    for k in fa:
        x, y = fa[k], fb[k]
        if x is None or y is None:
            if k.startswith("palm"):
                s = k[-1]
                rf = (p.rest[s]["f"], p.rest[s]["p"])
                x, y = x or rf, y or rf
                out[k] = (
                    tuple(
                        np.asarray(rf[i] if x[i] is None else x[i], float) * (1 - t)
                        + np.asarray(rf[i] if y[i] is None else y[i], float) * t
                        for i in (0, 1)
                    )
                    if fb[k] is not None
                    else None
                )
            else:
                out[k] = y
        elif np.isscalar(x):
            out[k] = x * (1 - t) + y * t
        elif isinstance(x, tuple) and len(x) == 2:
            out[k] = tuple(
                np.asarray(q if q is not None else w, float) * (1 - t)
                + np.asarray(w if w is not None else q, float) * t
                for q, w in zip(x, y)
            )
        else:
            out[k] = np.asarray(x, float) * (1 - t) + np.asarray(y, float) * t
    return out
