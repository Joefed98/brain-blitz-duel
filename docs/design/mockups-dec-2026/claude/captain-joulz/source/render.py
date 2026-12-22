"""python -I render.py <out dir> [names]: the sheet's pictures, each a transparent PNG at 380 px a unit (he stands about 770 px); small-* are his drawing for the phone, bolder and plainer, at four times 70 px."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

LIST = {
    "turn-front": ("STAND", 90), "turn-three-quarter": ("STAND", 50), "turn-side": ("STAND", 0), "turn-back-three-quarter": ("STAND", -45), "turn-back": ("STAND", -90),
    "run": ("RUN", 32), "sprint": ("SPRINT", 32), "dip": ("DIP", 32), "crouch": ("CROUCH", 32), "spring": ("SPRING", 36), "wall-landing": ("WALL", 20),
    "climb": ("CLIMB", 24), "vine-swing": ("SWING", 32), "flight": ("FLY", 32), "tumble": ("TUMBLE", 36), "sneak": ("SNEAK", 36),
    "loot-1": ("LOOT1", 32), "loot-2": ("LOOT2", 32), "loot-3": ("LOOT3", 32), "celebrate": ("CELEBRATE", 44),
    **{f"small-{n}": (p, y) for n, p, y in (("wall-landing", "WALL", 20), ("crouch", "CROUCH", 32), ("spring", "SPRING", 36), ("vine-swing", "SWING", 32), ("flight", "FLY", 32), ("tumble", "TUMBLE", 36),
                                           ("sneak", "SNEAK", 36), ("loot-2", "LOOT2", 32), ("loot-3", "LOOT3", 32), ("run", "RUN", 32), ("sprint", "SPRINT", 32), ("back", "STAND", -90))},
    **{f"run-cycle-{i + 1}": (f"CYCLE{i}", 32) for i in range(8)},
}

SMALL = {"ink": 0.020, "inner": 0.007, "rimw": 0.042, "light": 1.45, "rim2": 0.90, "glow": 1.25}

def one(a):
    import numpy as np
    import cel, hero, poses
    out, name = a
    pose, yaw = LIST[name]
    small = name.startswith("small")
    parts, J = hero.build(getattr(poses, pose), 1.5 if small else 0.9)
    o, ss = dict(px=380), 3
    if name.startswith("run-cycle"):  # one frame for them all, so its rise and fall is real
        o = dict(centre=np.array([-0.24, 0, 1.10]), w=2.75, h=2.35, px=230)
    if small:
        parts = {k: v for k, v in parts.items() if not k.startswith(("seam", "slot", "vent"))}
        o, ss = dict(px=140, look=SMALL), 6
    cel.draw(parts, J, yaw=yaw, elev=6, ss=ss, **o).save(f"{out}/{name}.png", optimize=True)
    return name

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(min(4, os.cpu_count() or 1)) as p:
        for r in p.imap(one, [(out, n) for n in names]):
            print(r, flush=True)
