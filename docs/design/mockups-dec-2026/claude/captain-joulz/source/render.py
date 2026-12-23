"""python -I render.py <out dir> [names]: the sheet's pictures, each a transparent PNG at 380 px a unit (he stands about 770 px); small-* are his drawing for the phone, bolder and plainer, at four times 70 px."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

LIST = {
    "turn-front": ("EASE", 90), "turn-three-quarter": ("TILT", 50), "turn-side": ("EASE", 0), "turn-back-three-quarter": ("EASE", -45), "turn-back": ("EASE", -90),
    "run": ("RUN", 32), "sprint": ("SPRINT", 32), "dip": ("DIP", 32), "crouch": ("CROUCH", 32), "spring": ("SPRING", 36), "wall-landing": ("WALL", 20),
    "climb": ("CLIMB", 24), "vine-swing": ("SWING", 32), "flight": ("FLY", 32), "tumble": ("TUMBLE", 36), "sneak": ("SNEAK", 36),
    "loot-1": ("LOOT1", 32), "loot-2": ("LOOT2", 32), "loot-3": ("LOOT3", 32), "celebrate": ("CELEBRATE", 44),
    **{f"small-{n}": (p, y) for n, p, y in (("wall-landing", "WALL", 20), ("crouch", "CROUCH", 32), ("spring", "SPRING", 36), ("vine-swing", "SWING", 32), ("flight", "FLY", 32), ("tumble", "TUMBLE", 36),
                                           ("sneak", "SNEAK", 36), ("loot-2", "LOOT2", 32), ("loot-3", "LOOT3", 32), ("run", "RUN", 32), ("sprint", "SPRINT", 32), ("back", "EASE", -90), ("front", "EASE", 90), ("three-quarter", "TILT", 50), ("side", "EASE", 0), ("celebrate", "CELEBRATE", 44), ("climb", "CLIMB", 24), ("dip", "DIP", 32), ("loot-1", "LOOT1", 32))},
    "head-front": ("EASE", 90), "head-three-quarter": ("TILT", 50), "head-side": ("EASE", 0), "head-back": ("EASE", -60),
    **{f"run-cycle-{i + 1}": (f"CYCLE{i}", 32) for i in range(8)},
}

SMALL = {"ink": 0.020, "inner": 0.006, "rimw": 0.040, "light": 1.5, "rim2": 0.90, "glow": 1.25}

def one(a):
    import numpy as np
    import cel, human, poses
    out, name = a
    pose, yaw = LIST[name]
    small = name.startswith("small")
    parts, J = human.build({k: v for k, v in getattr(poses, pose).items() if k != "mask"}, 1.6 if small else 0.9, plain=small)
    o, ss = dict(px=380), 2
    if name.startswith("run-cycle"):  # one frame for them all, so its rise and fall is real
        o = dict(centre=np.array([-0.24, 0, 1.10]), w=2.75, h=2.35, px=230)
    if name.startswith("head-"):
        o = dict(px=1000, centre=J["hed"] - np.array([0, 0, 0.030]), w=0.70, h=0.60, look={"ink": 0.0075, "inner": 0.0032})
    if small:
        o, ss = dict(px=140, look=SMALL), 6
    cel.draw(parts, J, yaw=yaw, elev=6, ss=ss, **o).save(f"{out}/{name}.png", optimize=True)
    return name

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as p:
        for r in p.imap(one, [(out, n) for n in names]):
            print("DONE", r, flush=True)
