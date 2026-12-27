from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *

colors = ["FF5514", "4697FF", "FFAD06", "00F9AA", "9A32FF", "02CAFF", "FF145D"]
shield = [
    (0, 0.89),
    (0.67, 0.62),
    (0.62, -0.23),
    (0.44, -0.56),
    (0, -0.91),
    (-0.44, -0.56),
    (-0.62, -0.23),
    (-0.67, 0.62),
]


def crest(j):
    c = colors[j]
    m = mat(c)
    l = mat(c, "light")
    g = mat(c, "glass")
    t = gold if j >= 5 or j == 2 else silver if j in [1, 3, 4] else m
    P = shield
    for i in range(min(4, j)):
        x = 0.8 + 0.063 * j - i * 0.046
        y = 0.39 + 0.085 * j - i * 0.246
        for v, k, col in [
            (0, 0, t),
            (0.03, 0.037, dark),
            (0.05, 0.062, l if i == 0 else m),
        ]:
            pair(
                [
                    (0.41, y - 0.13 - k),
                    (x - k * 1.4, y - k),
                    (x - 0.145 - k, y - 0.238 + k * 0.6),
                    (0.36, y - 0.47 + k),
                ],
                col,
                v - i * 0.08,
                0.013,
            )
    if j > 2:
        pair([(0.21, 0.52), (0.54, 0.79), (0.49, 0.45)], m, 0.055)
    if j >= 4:
        pair([(0.04, 0.56), (0.38, 1.01), (0.35, 0.49)], t, 0.018)
    if j >= 5:
        ring(0.966, 0.017, -0.4, l)
        face(poly(4, 0.192), t, 0.04, 0.012, y=0.952)
    if j == 6:
        for x, y in poly(12, 1.085):
            face(poly(4, 0.061), hot, -0.31, 0.009, x=x, y=y)
        pair([(0.12, -0.88), (0.64, -0.48), (0.7, -0.19), (0.56, -0.25)], gold, 0.02)
    badge(P, m, c, k=0.89 + 0.023 * j)
    sig(2, k=0.77 + 0.019 * j, a=hot if j in (0, 2, 6) else white)
    if j > 1:
        for y in [-0.11, 0.04, 0.19]:
            pair(
                [(0.54, y), (0.56, y + 0.045), (0.58, y)],
                hot if j >= 5 else l,
                0.346,
                0.004,
            )
    if j >= 5:
        facet(poly(4, 0.141), 0.058, g, y=0.95)
    # Velocity's lower blades. High ranks carry emissive geometry in the image,
    # including on canvases and in the reduced-motion promotion.
    if j >= 3:
        pair(
            [(0.072, -0.967), (0.571, -0.616), (0.69, -0.301), (0.48, -0.534)], l, 0.012
        )
    if j >= 4:
        for side in (-1, 1):
            for i in range(j - 3):
                a = side * (1.34 + i * 0.32)
                for n in range(9):

                    def point(v):
                        u = a + side * v * 0.057
                        R = 1.018 + 0.048 * sin(v * 8.1 + j + i) + 0.053 * i
                        return (R * sin(u), R * cos(u))

                    x, y = point(n)
                    X, Y = point(n + 1)
                    face(
                        [
                            (x - 0.012, y),
                            (x + 0.012, y),
                            (X + 0.012, Y),
                            (X - 0.012, Y),
                        ],
                        white if i == 1 else l,
                        0.104,
                        0.002,
                        h=0.014,
                    )
    if j >= 5:
        for u in [-1, 1]:
            for n in range(3):
                face(
                    star(4, 0.082 - n * 0.013, 0.218),
                    white,
                    0.22,
                    0.002,
                    x=u * (0.54 + 0.167 * n),
                    y=0.89 - 0.039 * n * n,
                )
    if j == 6:
        for i in range(7):
            p = spin(
                [
                    (0, 0.976),
                    (0.028, 1.07),
                    (0, 1.267 - 0.053 * (i % 2)),
                    (-0.028, 1.07),
                ],
                (i - 3) * 0.235,
            )
            face(p, hot, -0.081, 0.005)
        face(star(4, 0.165, 0.29), hot, 0.41, 0.006, y=1.066)


for j, c in enumerate(colors):
    crest(j)
    shoot("r0" + str(j), 750, scale=3.02)
for j, c in enumerate(colors):
    a = mat(c, "glass")
    l = mat(c, "light")
    t = gold if j > 4 else l
    P = shield
    for i in range(min(3, j)):
        x = 0.81 + j * 0.057 - i * 0.062
        y = 0.42 + 0.073 * j - 0.259 * i
        pair(
            [(0.31, y - 0.08), (x, y + 0.12), (0.42, y - 0.532)],
            t if i % 2 == 0 else a,
            -0.055 * i,
        )
    if j >= 4:
        pair([(0.02, 0.55), (0.395, 1.047), (0.49, 0.41)], a, -0.25)
    if j >= 5:
        face(poly(4, 0.241), t, -0.2, 0.016, y=0.966)
    if j == 6:
        ring(1.149, 0.059, -0.37, gold)
    face(P, mat(c), 0.134, 0.041)
    face(P, dark, 0.201, 0.02, k=0.85)
    face(P, a, 0.244, 0.025, k=0.715)
    sig(2, k=0.769, a=white)
    shoot("x0" + str(j), 174, scale=2.8)
