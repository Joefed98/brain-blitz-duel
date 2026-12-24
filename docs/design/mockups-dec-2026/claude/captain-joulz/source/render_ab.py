"""python -I render_ab.py <out dir> [names]: the two versions for Joe's pick (human.py). a-* the closed helmet, b-* the open jaw; a1-* and a2-* A with the soldier's and the pilot's helmet (helmets.py); g1-* and g2-* the same body with the gold visor (helmets_gold.py); s1-* to s3-* with the smooth-domed soldier's helmets (helmets_soldier.py); small-* the phone drawing, four times 70 px."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

VIEWS = {"front": ("EASE", 90), "three-quarter": ("EASE", 50), "back": ("EASE", -90), "cape-off": ("EASE", -90), "run": ("RUN", 32), "celebrate": ("CHEER", 44), "head-front": ("EASE", 90), "head-three-quarter": ("EASE", 50), "head-side": ("EASE", 0)}
LIST = {f"{k}{v}-{n}": (v, k == "small-", *VIEWS[n]) for k in ("", "small-") for v in ("a", "b", "a1", "a2", "g1", "g2", "s1", "s2", "s3") for n in VIEWS if not (n == "head-side" and v[0] not in "gs") and not (n == "cape-off" and (k or len(v) == 2)) and not (n.startswith("head") and (k or len(v) == 1))}
SMALL = {"ink": 0.020, "inner": 0.006, "rimw": 0.040, "light": 1.5, "rim2": 0.90, "glow": 1.25}

def one(a):
    import numpy as np
    import cel, human, poses
    out, name = a
    v, small, pose, yaw = LIST[name]
    new = v if len(v) == 2 else None
    if new and yaw == 50:
        pose = "TILT"
    parts, J = human.build(getattr(poses, pose), float(os.environ.get("FINE", 0)) or (1.6 if small else 0.9), face=v == "b", plain=small, helmet=new, cape=not name.endswith("cape-off"))
    o, ss = (dict(px=140, look=SMALL), 6) if small else (dict(px=460), 2)
    if "-head-" in name:
        o = dict(px=880, centre=J["hed"] - np.array([0, 0, 0.030]), w=0.58, h=0.48)
        if v[0] in "gs":  # close enough to see every line, and wide enough that no cut edge catches the light
            o.update(w=0.70, h=0.60, px=int(os.environ.get("PX", 1000)), look={"ink": 0.0075, "inner": 0.0032})
    cel.draw(parts, J, yaw=yaw, elev=6, ss=ss, **o).save(f"{out}/{name}.png", optimize=True)
    return name

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 4)), maxtasksperchild=1) as p:
        for r in p.imap(one, [(out, n) for n in names]):
            print("DONE", r, flush=True)
