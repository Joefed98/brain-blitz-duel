"""The view a drawing is taken from (scripts/three-art/captain/drawn2d.py asks for `cel`): which part each point of the page shows, where it
is, which way it faces and how much of the light it gets. A plain orthographic z-buffer, so no Blender is needed."""
import numpy as np
from numba import njit

_parts = {}


def to_scene(parts):
    _parts.clear()
    _parts.update(parts)
    return list(parts)


@njit(cache=True)
def _fill(sx, sy, sz, tris, tid, W, H):
    z = np.full((H, W), -1e9)
    hit = np.full((H, W), -1, np.int64)
    ba, bb = np.zeros((H, W)), np.zeros((H, W))
    for t in range(len(tris)):
        a, b, c = tris[t]
        x0, y0, x1, y1, x2, y2 = sx[a], sy[a], sx[b], sy[b], sx[c], sy[c]
        d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(d) < 1e-12:
            continue
        for y in range(max(0, int(np.ceil(min(y0, y1, y2)))), min(H - 1, int(np.floor(max(y0, y1, y2)))) + 1):
            for x in range(max(0, int(np.ceil(min(x0, x1, x2)))), min(W - 1, int(np.floor(max(x0, x1, x2)))) + 1):
                l0 = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d
                l1 = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d
                if l0 < -1e-9 or l1 < -1e-9 or l0 + l1 > 1 + 1e-9:
                    continue
                depth = l0 * sz[a] + l1 * sz[b] + (1 - l0 - l1) * sz[c]
                if depth > z[y, x]:
                    z[y, x], hit[y, x], ba[y, x], bb[y, x] = depth, t, l0, l1
    return z, hit, ba, bb


def _soup():
    V, F, T, n = [], [], [], 0
    for i, (v, f) in enumerate(_parts.values()):
        v = np.asarray(v, float)
        tri = []
        for q in f:
            q = list(q)
            tri += [(q[0], q[k], q[k + 1]) for k in range(1, len(q) - 1)] if len(q) > 3 else [tuple(q)]
        tri = np.asarray(tri, np.int64)
        V.append(v), F.append(tri + n), T.append(np.full(len(tri), i))
        n += len(v)
    return np.concatenate(V), np.concatenate(F), np.concatenate(T)


def gbuffer(eye, up, centre, w, h, PX, light):
    right = np.cross(up, eye)
    V, F, T = _soup()
    fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    vn = np.zeros_like(V)
    for k in range(3):
        np.add.at(vn, F[:, k], fn)
    vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12
    W, H = int(round(w * PX)), int(round(h * PX))
    at = V - centre
    z, hit, a, b = _fill((at @ right + w / 2) * PX, (h / 2 - at @ up) * PX, V @ eye, F, T, W, H)
    ok = hit >= 0
    tri = F[np.where(ok, hit, 0)]
    c = 1 - a - b
    mix = lambda q: a[..., None] * q[tri[..., 0]] + b[..., None] * q[tri[..., 1]] + c[..., None] * q[tri[..., 2]]
    p, n = mix(V), mix(vn)
    n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12
    n = np.where((n @ eye)[..., None] < 0, -n, n)
    # how much light: the same buffer seen from the light
    L = light / np.linalg.norm(light)
    lu = np.cross(L, right); lu /= np.linalg.norm(lu)
    lr = np.cross(lu, L)
    q = PX / 2
    x, y = V @ lr, V @ lu
    x0, y0 = x.min() - 0.02, y.min() - 0.02
    zz, *_ = _fill((x - x0) * q, (y - y0) * q, V @ L, F, T, int((x.max() - x0) * q) + 8, int((y.max() - y0) * q) + 8)
    px, py = np.rint((p @ lr - x0) * q).astype(int), np.rint((p @ lu - y0) * q).astype(int)
    px, py = np.clip(px, 0, zz.shape[1] - 1), np.clip(py, 0, zz.shape[0] - 1)
    shade = zz[py, px] > p @ L + 0.02
    lit = np.where(ok & ~shade, np.maximum(0, n @ L), 0)
    return dict(id=np.where(ok, T[np.where(ok, hit, 0)] + 1, 0), p=np.where(ok[..., None], p, 0), n=np.where(ok[..., None], n, 0), lit=lit)
