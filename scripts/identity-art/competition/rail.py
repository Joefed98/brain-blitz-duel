from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *

for i in range(4):
    c = ["31CCFF", "AB4FFF", "00EFAC", "FFBC36"][i]
    l = mat(c, "light")
    g = mat(c, "glass")
    for h, a, z in [(0.16, ink, 0), (0.138, mat(c), 0.042), (0.12, dark, 0.09)]:
        face(
            [
                (-2.37, h - 0.11),
                (-2.25, h),
                (2.37, h),
                (2.37, -h + 0.11),
                (2.25, -h),
                (-2.37, -h),
            ],
            a,
            z,
            0.016,
        )
    for j in range([1, 3, 5, 1][i]):
        dx = [2.27, 0.724, 0.42, 2.18][i]
        x = 2 * (dx + 0.032) * (j - ([1, 3, 5, 1][i] - 1) * 0.5)
        face(
            [(-dx, 0.015), (dx, 0.015), (dx - 0.086, -0.026), (-dx + 0.081, -0.026)],
            l,
            0.119,
            0.006,
            x=x,
            y=0.062,
        )
    for j in range([3, 9, 7, 5][i]):
        x = (j - ([3, 9, 7, 5][i] - 1) * 0.5) * [0.163, 0.3, 0.104, 0.24][i]
        face(poly(4, 0.038), gold if i in [0, 3] else l, 0.142, 0.005, x=x, y=-0.053)
    shoot("s%d0" % i, 900, 112, 5.14)
