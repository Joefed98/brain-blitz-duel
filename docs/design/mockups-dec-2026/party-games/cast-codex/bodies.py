"""Mesh the signed human and suit in seven poses before loading into Blender."""

import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "cast/source"))
import heroes as h


def build(i):
    p = h.pose_of(
        ["captain", "spark", "ohm", "flux", "ember", "static", "coil"][i], "stand"
    )
    if i == 1:
        p.update(chest=(-16, 15, 0), head=(6, -4, 0))
        p["handL"] = h.Hd(0.36, 0.24, -0.24, (-0.3, 0.9, -0.6), "fist")
    if i == 3:
        p.update(
            at=(0, 0, 1.02),
            footL=h.Ft(0.1, 0.12, 0.04, (0.95, 0.2, -0.24)),
            footR=h.Ft(-0.22, 0.2, 0.12, (0.8, 0.2, -0.56)),
        )
    if i == 5:
        p.update(
            chest=(10, 0, 0),
            head=(-7, 7, 1),
            handR=h.Hd(0.18, 0.31, -0.73, (-0.6, 0.8, 0), "fist"),
        )
    if i == 6:
        p.update(chest=(-12, 22, 0), head=(9, -4, 0))
    parts, j = h.captain(h.build_of(), p, p["name"], 1.38)
    data = {k: v for k, v in j.items() if isinstance(v, np.ndarray)}
    for k, (v, f) in parts.items():
        data["v_" + k] = v.astype("f")
        data["f_" + k] = f.astype("i")
    np.savez(Path(sys.argv[1]) / str(i), **data)
    print(i, list(parts) if not i else "ready", flush=True)


if __name__ == "__main__":
    for i in range(7):
        build(i)
