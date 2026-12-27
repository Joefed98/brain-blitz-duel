"""python -I pose.py <out dir> [views]: the Captain in every view the game draws him in, as the armoury reads him.

He is built by his own signed source (../captain/human.py, the source of his 2D drawings and his 3D model), in the pose and
from the direction ../captain/drawn2d.py draws him, so the armour lands on the very man the game draws. <view>.npz holds his
parts (named as the armoury knows them), his joints and the view.
"""
import math, multiprocessing as mp, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../captain"))

# Part names as the armoury's setup() sorts them (the signed cast's own table).
KIND = [("neckseal", "seal"), ("armourneck", "armour"), ("armourshoulder", "mineshoulder"), ("armourfore", "minefore"), ("armourshin", "mineshin"), ("armour", "armour"), ("shellhelm", "helm"), ("heavy", "heavy"), ("vent", "dark"), ("rimvisor", "dark"),
        ("inset", "dark"), ("earlight", "light"), ("clasp", "trim"), ("buckle", "trim"), ("bolt", "bolt"), ("shoe", "boot"), ("capein", "lining"), ("capebolt", "print"), ("cape", "drape"), ("collar", "drape"), ("slot", "seam")]


def named(n):
    t = next((b for a, b in KIND if n.startswith(a)), None)
    return n if t is None else f"{t}_{n}"


def save(path, parts, J, **more):
    import numpy as np

    data = {k: v for k, v in J.items() if isinstance(v, np.ndarray)}
    for k, (v, f) in ((k, p[:2]) for k, p in parts.items()):
        data["v_" + named(k)], data["f_" + named(k)] = np.asarray(v, "f"), np.asarray(f, "i")
    np.savez(path, **data, **more)


def one(a):
    out, name = a
    import numpy as np
    import human, poses
    from drawn2d import FROM

    pose, yaw, *el = FROM[name]
    p = {k: v for k, v in getattr(poses, pose).items() if k != "mask"}
    p["novine"] = 1
    parts, J = human.build(p, 1.25)
    parts = {k: v for k, v in parts.items() if not k.startswith(("vine", "leaf", "wall", "sack", "mouth", "cord", "bar", "ingot", "gold"))}
    save(f"{out}/{name}", parts, J, view=np.array([yaw, el[0] if el else 6, 1.0 if len(el) > 1 else 0.0]))
    return name


if __name__ == "__main__":
    from drawn2d import FROM

    out, names = sys.argv[1], sys.argv[2:] or list(FROM)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as pool:
        for n in pool.imap_unordered(one, [(out, n) for n in names]):
            print("posed", n, flush=True)
