"""Hundred Metres' runner: the one drawn Captain (scripts/three-art/captain) in the run's eight steps, the dip, the hurdle and the start.

  JOBS=3 python -I scripts/looks-art/sprint-captain/draw.py <out dir> [names]

Needs numpy, scipy, scikit-image, numba and pillow. Nothing of him is redrawn here: only the hurdle pose is this game's own."""
import multiprocessing as mp, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "../../three-art/captain")]
import drawn2d, poses  # noqa: E402

H, F = poses.H, poses.F
poses.HURDLE = dict(  # over the bar: the leading leg out, the other folded behind, the chest down to it
    pelvis=((0, 0, 0.96), (6, 22, 0)), chest=(-20, 46, 0), head=(4, 4, 0),
    handL=H(0.54, 0.14, 1.12, (0.0, 0.6, -0.8)), handR=H(-0.34, -0.36, 1.02, (-0.8, -0.3, 0.6), dir=(0.2, 0, -1)),
    footL=F(-0.42, 0.16, 0.74, (-0.35, 0, -0.93), pole=(1, 0.5, 0.1)), footR=F(0.74, -0.09, 0.80, (0.86, 0, 0.5), pole=(0.7, 0, 1)),
    cape=dict(pts=[(-0.46, 0.03, 1.32), (-0.84, 0.03, 1.38), (-1.20, 0.03, 1.28)], width=0.33, folds=3, amp=0.045, phase=1.4, twist=2.6, across=(0, 0.75, 0.66)),
)
drawn2d.FROM.update({f"cycle{i}": (f"CYCLE{i}", 32) for i in range(8)}, dip=("DIP", 32), hurdle=("HURDLE", 32), sprint=("SPRINT", 32))
NAMES = [f"cycle{i}" for i in range(8)] + ["run", "dip", "hurdle", "ready"]

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:] or NAMES
    os.makedirs(out, exist_ok=True)
    with mp.get_context("fork").Pool(int(os.environ.get("JOBS", 3)), maxtasksperchild=1) as pool:
        for r in pool.imap_unordered(drawn2d.one, [(out, n) for n in names]):
            print("DRAWN", r, flush=True)
