"""python -I render_ab.py <out dir> [names]: the two versions for Joe's pick (human.py). a-* the closed helmet, b-* the open jaw; small-* the phone drawing, four times 70 px."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

VIEWS = {"front": ("EASE", 90), "three-quarter": ("EASE", 50), "back": ("EASE", -90), "cape-off": ("EASE", -90), "run": ("RUN", 32), "celebrate": ("CHEER", 44)}
LIST = {f"{k}{v}-{n}": (v == "b", k == "small-", *VIEWS[n]) for k in ("", "small-") for v in "ab" for n in VIEWS if not (k and n == "cape-off")}
SMALL = {"ink": 0.020, "inner": 0.006, "rimw": 0.040, "light": 1.5, "rim2": 0.90, "glow": 1.25}

def one(a):
    import cel, human, poses
    out, name = a
    face, small, pose, yaw = LIST[name]
    parts, J = human.build(getattr(poses, pose), 1.6 if small else 0.9, face=face, plain=small, cape=not name.endswith("cape-off"))
    o, ss = (dict(px=140, look=SMALL), 6) if small else (dict(px=460), 2)
    cel.draw(parts, J, yaw=yaw, elev=6, ss=ss, **o).save(f"{out}/{name}.png", optimize=True)
    return name

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(4, maxtasksperchild=1) as p:
        for r in p.imap(one, [(out, n) for n in names]):
            print("DONE", r, flush=True)
