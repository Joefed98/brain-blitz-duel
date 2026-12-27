from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from studio import *

s.cycles.samples = 9
metals = [gold, silver, mat("FF6418")]
met = ["FFAC07", "52B0FF", "FF5720"]


def jewel(q, j, isaward):
    c = ["FF245A", "AD36FF", "08FA9C", "1467FF"][j] if isaward else met[j]
    m = mat(c) if isaward else metals[j]
    l = mat(c, "light")
    g = mat(c, "glass")
    t = gold if isaward else m
    iv = white if isaward or j == 1 else hot
    r = 1 if isaward else 0.746
    y = 0 if isaward else -0.357
    if not isaward:
        # V-fold, twin tails, race tape or a looped ceremonial ribbon
        for i in [-1, 1]:

            def tape(a, b, h, z, w, A):
                face(
                    [
                        ((a - w) * i, 0.142),
                        ((a + w) * i, 0.142),
                        ((b + w) * i, h),
                        ((b - w) * i, h),
                    ],
                    A,
                    z,
                    0.012,
                )

            u, v = [(0.175, 0.526), (0.204, 0.226), (0.135, 0.665), (0.15, 0.391)][q]
            h = 1.013 if q != 2 else 1.119
            tape(u, v, h, -0.38, 0.22, ink)
            tape(u, v, h, -0.33, 0.182, g)
            for k in [-1, 1]:
                tape(u + k * 0.142, v + k * 0.142, h, -0.277, 0.018, l)
            if q == 2 or q == 0:
                for a in range(3):
                    x = v - 0.058 - a * 0.061
                    face(
                        [
                            (i * (x + xx), h + yy - a * 0.129)
                            for xx, yy in [
                                (-0.135, -0.11),
                                (0.059, -0.015),
                                (0.119, -0.043),
                                (-0.108, -0.157),
                            ]
                        ],
                        m,
                        -0.21,
                        0.006,
                    )
            else:
                tape(u, v, h, -0.245, 0.042, m)
        ring(0.182, 0.045, -0.074, m, y=0.464)
        face(
            [(-0.237, 0.38), (0.237, 0.38), (0.211, 0.537), (-0.211, 0.537)],
            m,
            -0.13,
            0.021,
        )
    if q == 0:
        P = poly(12, r, pi / 12)
        badge(P, t, c, y=y)
        ring(0.693 * r, 0.033 * r, 0.412, m, y=y)
        for i in range(24):
            v = i * pi / 12
            face(
                spin(
                    [(-0.013, 0.742), (0.013, 0.742), (0.013, 0.797), (-0.013, 0.797)],
                    v,
                ),
                iv if i % 3 == 0 else m,
                0.38,
                0.003,
                k=r,
                y=y,
            )
    elif q == 1:
        P = poly([6, 8, 5, 4][j] if isaward else [8, 6, 5][j], r * 1.07)
        badge(P, m, c, y=y)
        for xx, yy in P:
            face(poly(4, 0.074 * r), t, 0.402, 0.008, x=xx * 0.851, y=y + yy * 0.851)
            facet(
                poly(4, 0.046 * r),
                0.417,
                l,
                x=xx * 0.851,
                y=y + yy * 0.851,
                depth=0.024,
            )
    elif q == 2:
        P = [
            (0, 1),
            (0.867, 0.689),
            (0.76, -0.374),
            (0, -1.056),
            (-0.76, -0.374),
            (-0.867, 0.689),
        ]
        for i in range(3):
            pair(
                [
                    (0.35, 0.304 - i * 0.233),
                    (1.13 - i * 0.055, 0.699 - i * 0.245),
                    (0.926 - i * 0.054, 0.333 - i * 0.248),
                    (0.276, -0.14 - i * 0.23),
                ],
                t if i != 1 else l,
                0.03 - i * 0.074,
                k=r,
                y=y,
            )
        badge(P, m, c, k=r, y=y)
        face(poly(4, 0.088 * r), l, 0.399, 0.008, y=y - 0.778 * r)
    else:
        badge(poly(32, r * 0.898), t, c, y=y)
        ring(0.602 * r, 0.025, 0.389, l, y=y)
        for i in range(9):
            a = 0.45 + i * 0.279
            pair(
                spin(
                    [(0.852, 0.136), (1.045, 0.195), (1.063, -0.02), (0.86, -0.113)],
                    a - pi / 2,
                ),
                m,
                0.031,
                0.014,
                k=r,
                y=y,
            )
            pair(
                spin([(0.898, 0.115), (1.01, 0.138), (1, -0.009)], a - pi / 2),
                l,
                0.064,
                0.006,
                k=r,
                y=y,
            )
        for u in [1, -1]:
            face(star(4, 0.145 * r, 0.43), iv, 0.411, 0.012, y=y + u * 0.903 * r)
    if isaward:
        if j == 0:
            for i in range(3):
                face(
                    [
                        (-0.542, 0.049),
                        (-0.205, 0.049),
                        (-0.244, -0.033),
                        (-0.542, -0.033),
                    ],
                    iv,
                    0.457,
                    0.009,
                    y=0.178 - i * 0.154,
                    x=0.037 * i,
                )
        sig([2, 7, 3, 9][j], 0.501, 0.944 if q != 2 else 0.854, iv, y, cut=True)
        if j == 1:
            for a in [0, 1, 2, 3]:
                x0, y0 = poly(4, 0.574)[a]
                face(star(4, 0.084, 0.32), hot, 0.757, 0.004, x=x0, y=y0)
    else:
        sig([2, 7, 8, 6][q], 0.513, r * (0.88 if q == 2 else 0.954), iv, y + 0.026)
        for i in range(j + 1):
            face(
                poly(4, 0.041),
                l,
                0.625,
                0.004,
                x=(i - j * 0.5) * 0.098,
                y=y - r * 0.568,
            )


def disc(q, j):
    c = met[j]
    m = metals[j]
    l = mat(c, "light")
    P = [
        poly(48),
        poly(8, 1, pi / 8),
        [
            (0, 0.98),
            (0.865, 0.6),
            (0.83, -0.36),
            (0, -1),
            (-0.83, -0.36),
            (-0.865, 0.6),
        ],
        poly(12, 1, pi / 12),
    ][q]
    for i, (r, a) in enumerate(
        [
            (1, m),
            (0.911, dark),
            (0.824, l),
            (0.766, mat(c, "satin") if q % 2 == 0 else dark),
        ]
    ):
        face(P, a, i * 0.054, 0.022, k=r)
    if q == 3:
        for x, y in poly(12, 0.885):
            face(poly(4, 0.046), l, 0.26, 0.004, x=x, y=y)
    if q == 2:
        pair(
            [(0.634, 0.17), (1.085, 0.521), (0.983, 0.177), (0.706, -0.234)],
            m,
            0.254,
            0.015,
        )


def div(q, j):
    for i in range(3):
        x = (i - 1) * 0.761
        on = i <= j
        m = gold if on else silver
        P = [
            poly(4, 0.354),
            poly(6, 0.344),
            [(-0.174, 0.25), (0.35, 0.25), (0.151, -0.25), (-0.343, -0.25)],
            star(4, 0.366, 0.605),
        ][q]
        face(P, m, 0, 0.02, x=x)
        face(P, dark, 0.033, 0.015, x=x, k=0.78)
        if on:
            facet(P, 0.072, hot, 0.683, x=x, depth=0.136)


for g in sys.argv[sys.argv.index("--") + 1 :]:
    for q in range(4):
        for j in range(4 if g == "a" else 3):
            name = g + str(q) + str(j)
            if os.path.exists("raw/" + name + ".png"):
                continue
            if g in "am":
                jewel(q, j, g == "a")
            if g == "d":
                disc(q, j)
            if g == "v":
                div(q, j)
            shoot(name, *{"a": (420,), "m": (445,), "d": (242,), "v": (340, 140)}[g])
