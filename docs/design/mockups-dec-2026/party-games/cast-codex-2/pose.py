"""Use the studio skeleton for open-hand, sprint and suspension studies."""

import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "cast/source"))
import heroes as h

F, H = h.Ft, h.Hd
jobs = {
    "captain": h.pose_of("captain", "stand"),
    "switch": dict(h.pose_of("ember", "stand"), head=(-12, 6, 0), chest=(6, 2, -4)),
    "bank": dict(h.pose_of("ohm", "stand"), head=(6, 3, 0), chest=(0, 1, 0)),
    "luna": dict(h.K.POSES["stand"], head=(12, -6, -4)),
    "relay": dict(
        h.pose_of("static", "stand"),
        handR=H(0.23, 0.27, -0.82),
        handL=H(0.31, 0.22, -0.48, (-0.6, 0.85, -0.3)),
        head=(-8, 3, 0),
    ),
    "surge": dict(
        h.K.POSES["stand"],
        handL=H(0.19, 0.34, -0.87),
        handR=H(0.4, 0.14, -0.23, (-0.2, 0.8, -0.8)),
        head=(9, 4, 2),
        chest=(-13, 4, 0),
    ),
    "veil": dict(
        h.pose_of("static", "stand"),
        handL=H(0.2, 0.25, -0.87, shape="loose"),
        handR=H(0.03, 0.27, -0.84),
        head=(-16, 9, 0),
    ),
    "swing": dict(
        h.K.POSES["ride"],
        chest=(-9, -24, 0),
        hip=(0, -33, 0),
        head=(4, 6, -2),
        handL=H(0.32, 0.03, 0.942),
        handR=H(0.48, -0.31, 0.56),
        footL=F(0.68, 0.09, 0.63, (0.76, 0.12, -0.55)),
        footR=F(0.24, 0.18, 0.22, (0.72, 0.14, -0.6)),
    ),
    "climb": dict(
        h.K.POSES["ride"],
        chest=(3, 10, -4),
        head=(-5, -20, 0),
        handL=H(0.33, -0.3, 0.84),
        handR=H(0.46, -0.21, 0.16),
        footL=F(0.26, 0.09, 0.53, (0.94, 0.11, -0.2)),
        footR=F(0.2, 0.1, 0.04, (0.85, 0.1, -0.42)),
    ),
    "run": h.K.POSES["run"],
    "float": dict(
        h.K.POSES["flail"],
        chest=(4, -10, 8),
        head=(-6, 0, -7),
        footL=F(0.31, 0.23, 0.18, (0.56, 0.12, -0.84)),
        footR=F(-0.34, 0.1, 0.35, (0.49, 0.1, -0.9)),
        handL=H(0.23, 0.61, -0.38, shape="open"),
        handR=H(0.16, 0.64, 0.4, shape="open"),
    ),
}


def build(tag):
    p = dict(jobs[tag], name=tag + "-stand" if tag == "captain" else tag)
    parts, j = h.captain(h.build_of(), p, p["name"], 1.22 if tag == "captain" else 1.65)
    data = {k: v for k, v in j.items() if isinstance(v, np.ndarray)}
    for k, (v, f) in parts.items():
        if tag != "captain" and not k.startswith(
            ("cloth", "boot", "sole", "glove", "seal", "mine", "armour_armourchest")
        ):
            continue
        data["v_" + k] = v.astype("f")
        data["f_" + k] = f.astype("i")
    np.savez(Path(sys.argv[1]) / tag, **data)
    print(tag, flush=True)


if __name__ == "__main__":
    from multiprocessing import Pool

    with Pool(3) as workers:
        workers.map(build, jobs)
