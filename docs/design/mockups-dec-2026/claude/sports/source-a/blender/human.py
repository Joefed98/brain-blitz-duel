import os, json, numpy as np, math

D_ = os.environ["MH_DATA"].rstrip("/") + "/"
TG = D_ + "targets/macrodetails/"


class Body:
    def __init__(s, targets):
        V = []
        F = []
        cur = None
        for l in open(D_ + "3dobjs/base.obj"):
            if l.startswith("v "):
                V.append([float(x) for x in l.split()[1:4]])
            elif l.startswith("g "):
                cur = l.split()[1]
            elif l.startswith("f ") and cur == "body":
                F.append([int(x.split("/")[0]) - 1 for x in l.split()[1:]])
        V = np.array(V)
        for f, w in targets:
            for l in open(TG + f + ".target"):
                p = l.split()
                if len(p) == 4 and p[0][0] != "#":
                    V[int(p[0])] += w * np.array([float(x) for x in p[1:]])
        r = json.load(open(D_ + "rigs/default.mhskel"))
        J = {k: V[np.array(i)].mean(0) for k, i in r["joints"].items()}
        s.bones = r["bones"]
        s.H = {n: J[b["head"]] for n, b in s.bones.items()}
        s.T = {n: J[b["tail"]] for n, b in s.bones.items()}
        W = json.load(open(D_ + "rigs/default_weights.mhw"))["weights"]
        s.names = list(s.bones)
        ix = {n: i for i, n in enumerate(s.names)}
        s.W = np.zeros((len(V), len(s.names)))
        for n, l in W.items():
            for v, w in l:
                s.W[v, ix[n]] += w
        t = s.W.sum(1, keepdims=True)
        t[t == 0] = 1
        s.W /= t
        s.V = V
        s.F = F
        s.ix = ix
        s.used = np.unique(np.concatenate([np.array(f) for f in F]))

    def pose(s, aim, twist={}):
        """aim: bone → world direction (MakeHuman axes: x its left, y up, z forward). Returns posed verts and bone transforms."""
        R = {}
        P = {}

        def rot(a, b):
            a = a / np.linalg.norm(a)
            b = b / np.linalg.norm(b)
            v = np.cross(a, b)
            c = a @ b
            if c < -0.9999:
                q = np.array([1, 0, 0.0]) if abs(a[0]) < 0.9 else np.array([0, 1.0, 0])
                q -= a * (a @ q)
                q /= np.linalg.norm(q)
                return 2 * np.outer(q, q) - np.eye(3)
            K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
            return np.eye(3) + K + K @ K / (1 + c)

        def ax(a, t):
            a = a / np.linalg.norm(a)
            K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
            return np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K

        def go(n):
            if n in R:
                return
            p = s.bones[n]["parent"]
            if p:
                go(p)
                Rp = R[p]
                head = P[p] + Rp @ (s.H[n] - s.H[p])
            else:
                Rp = np.eye(3)
                head = s.H[n].copy()
            d = s.T[n] - s.H[n]
            r = Rp
            if n in aim:
                r = rot(Rp @ d, np.array(aim[n], float)) @ Rp
            if n in twist:
                r = ax(r @ d, math.radians(twist[n])) @ r
            R[n] = r
            P[n] = head

        for n in s.names:
            go(n)
        O = np.zeros_like(s.V)
        for n in s.names:
            w = s.W[:, s.ix[n]]
            m = w > 0
            if m.any():
                O[m] += w[m, None] * ((s.V[m] - s.H[n]) @ R[n].T + P[n])
        s.R, s.P = R, P
        return O
