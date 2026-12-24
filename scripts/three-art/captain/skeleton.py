"""python -I skeleton.py <out.json>: where his joints and the lines of his cape fall in each view, for the drawn Captain (captain2d.js). Only places and directions: nothing is rendered here."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import human, poses, props
from scipy.ndimage import zoom
from captain import cape_mesh
from hero import BOLT
VIEWS = {
    "front": ("EASE", 90), "three-quarter": ("TILT", 50), "side": ("EASE", 0), "back": ("EASE", -90), "run": ("RUN", 32), "climb": ("CLIMB", 24), "swing": ("SWING", 32), "celebrate": ("CELEBRATE", 44),
    "ready": ("READY", 32), "coil": ("COIL", 20), "crouch": ("CROUCH", 32), "victor": ("VICTOR", 55), "wall": ("WALL", 20), "hang": ("HANG", 20), "hanglow": ("HANGLOW", 20),
    "soar": ("SOAR", 32), "dangle": ("DANGLE", 32), "danglelow": ("DANGLELOW", 32),
}
out = {}
for n, (pose, yaw) in VIEWS.items():
    p = props.with_props(human.adult(dict(getattr(poses, pose)))) if not getattr(poses, pose).get("adult") else props.with_props(dict(getattr(poses, pose)))
    J = human.joints(p)
    a, e = math.radians(yaw), math.radians(6)
    if n == "three-quarter": p["cape"] = dict(p["cape"], points=4, folds=4, phase=1.2)
    J = human.joints(p)
    eye = np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); r = np.array([math.cos(a), math.sin(a), 0]); u = np.cross(eye, r)
    pt = lambda q: [round(float(q @ r) * 200, 1), round(float(-(q @ u)) * 200, 1), round(float(q @ eye) * 200, 1)]
    o = {k: pt(v) for k, v in J.items() if isinstance(v, np.ndarray) and v.shape == (3,)}
    for k, v in J.items():
        if isinstance(v, np.ndarray) and v.shape == (3, 3):
            o[k] = [pt(v[:, i]) for i in range(3)]
    o["shape"] = {s: p["hand" + s]["shape"] for s in "LR"}
    c = p["cape"]
    (_, _), _, (q, bx, bz) = cape_mesh(J, c, nu=49, nv=11)
    o["cape"] = [[pt(v) for v in row] for row in q]  # rows from his shoulders to the hem
    o["fold"] = [c.get("folds", 3), c.get("phase", 0.0), c.get("twist", 1.0)]
    nn = np.cross(np.gradient(q, axis=1), np.gradient(q, axis=0)); nn /= np.linalg.norm(nn, axis=2, keepdims=True) + 1e-9
    o["outside"] = round(float((nn @ eye)[2:].mean()), 2)  # above nought: we see the back of the cape
    f = lambda a: np.stack([zoom(a[..., k], 8, order=1) for k in range(a.shape[-1])], -1)
    Q, B, K = f(q), f(np.stack([bx, bz], -1)), zoom(nn @ eye, 8, order=1)
    poly = []
    for (x0, z0), (x1, z1) in zip(BOLT, BOLT[1:] + BOLT[:1]):  # the bolt on the back, laid along the folds
        for t in np.linspace(0, 1, 7)[:-1]:
            k = np.unravel_index(np.argmin(((B - [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t]) ** 2).sum(-1)), K.shape)
            poly.append(pt(Q[k])[:2] + [round(float(K[k]), 2)])
    o["capebolt"] = poly
    out[n] = o
json.dump(out, open(sys.argv[1], "w"), separators=(",", ":"))
