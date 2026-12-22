"""python -I render.py <out dir> [names]: the sheet's pictures, each a transparent PNG at 400 px a unit (he stands about 690 px)."""
import multiprocessing as mp, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

LIST = {
    "turn-front": ("STAND", 90), "turn-three-quarter": ("STAND", 50), "turn-side": ("STAND", 0), "turn-back-three-quarter": ("STAND", -45), "turn-back": ("STAND", -90),
    "run": ("RUN", 32), "sprint": ("SPRINT", 32), "dip": ("DIP", 32), "crouch": ("CROUCH", 32), "spring": ("SPRING", 36), "wall-landing": ("WALL", 20),
    "climb": ("CLIMB", 24), "vine-swing": ("SWING", 32), "flight": ("FLY", 32), "tumble": ("TUMBLE", 36), "sneak": ("SNEAK", 36),
    "loot-1": ("LOOT1", 32), "loot-2": ("LOOT2", 32), "loot-3": ("LOOT3", 32), "celebrate": ("CELEBRATE", 44),
    **{f"run-cycle-{i + 1}": (f"CYCLE{i}", 32) for i in range(8)},
}

def one(a):
    import numpy as np
    import captain, cel, poses, props
    out, name = a
    pose, yaw = LIST[name]
    parts, J = captain.build(props.with_props(getattr(poses, pose)), 0.9)
    # the cycle keeps one frame, so its rise and fall is real
    o = dict(centre=np.array([-0.16, 0, 0.86]), w=2.0, h=1.9, px=290) if name.startswith("run-cycle") else dict(px=400)
    cel.draw(parts, J, yaw=yaw, elev=6, ss=3, **o).save(f"{out}/{name}.png", optimize=True)
    return name

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or list(LIST)
    os.makedirs(out, exist_ok=True)
    with mp.get_context("spawn").Pool(min(4, os.cpu_count() or 1)) as p:
        for r in p.imap(one, [(out, n) for n in names]):
            print(r, flush=True)
