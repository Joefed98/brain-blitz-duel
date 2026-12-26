"""Remesh the Captain at his original proportions, including his cape in each game."""

from pathlib import Path
import sys, numpy as np

sys.path.insert(0, str(Path("../cast-codex-2").resolve()))
from pose import jobs, h, F, H

jobs["ski"] = dict(
    h.K.POSES["ready"],
    at=(0, 0.196, 0.78),
    hip=(0, 18, -11),
    chest=(5, 32, -17),
    head=(3, -5, -12),
    handL=H(0.11, 0.55, -0.69, (-0.8, 0.65, -0.1)),
    handR=H(0.18, 0.68, -0.48, (-0.7, 0.53, -0.37)),
    footL=F(-0.05, 0.128, 0, (1, 0, 0), pole=(1, 0.42, 0.1)),
    footR=F(0.11, 0.147, 0, (1, 0, 0), pole=(1, -0.38, 0.1)),
)
h.FLOW.update(
    ski=((-1, 0.11, -0.63), (-1, 0.21, -0.18)),
    swing=((-1, 0, -0.33), (-1, 0.09, 0.14)),
    climb=((-1, 0.2, -0.85), (-0.23, 0.07, -1)),
)


def build(tag):
    p = dict(jobs[tag], name="captain-stand" if tag == "captain" else tag)
    parts, j = h.captain(h.build_of(), p, p["name"], 1.22 if tag == "captain" else 1.65)
    data = {k: v for k, v in j.items() if isinstance(v, np.ndarray)}
    for k, (v, f) in parts.items():
        data["v_" + k] = v.astype("f")
        data["f_" + k] = f.astype("i")
    np.savez(Path(sys.argv[1]) / tag, **data)
    print(tag, flush=True)


if __name__ == "__main__":
    from multiprocessing import Pool

    with Pool(3) as pool:
        pool.map(build, sys.argv[2:] or ["captain", "swing", "climb", "ski"])
