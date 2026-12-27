"""Top 500 studies. The selected black glass lozenge has an open track between its rails."""

from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stones import *
from PIL import Image

here = Path(__file__).resolve().parent
s.camera.data.ortho_scale = 2.24
s.render.resolution_x = s.render.resolution_y = 384
s.cycles.samples = 28
s.view_settings.look = "AgX - High Contrast"
ink = mat("Jet", (0.004, 0.003, 0.017), 0.91, 0.09)
opal = mat("Foil", (0.881, 0.873, 1), 0.75, 0.17, 0.74)
rose = mat("Vermilion", (1, 0.033, 0.123), 0.49, 0.196, 0.511)
blush = mat("Rose gold", (1, 0.539, 0.269), 0.91, 0.137, 0.31)


def enamel(c):
    v = tuple(x**2.2 for x in (int(c[i : i + 2], 16) / 255 for i in [0, 2, 4]))
    return mat("Spectrum", v, 0.48, 0.14, 1.62)


spectral = [
    enamel(c) for c in ["FF0EB2", "FF663B", "FFE554", "47FFC1", "06C9FF", "4B37FF", "AA18FB", "FF2074"]
]


def band(p, ratio, z, h, col):
    q = move(p, ratio)
    for i, v in enumerate(p):
        j = (i + 1) % len(p)
        poly([v, p[j], q[j], q[i]], z, h, col[i % len(col)], 0.009)


def numerals(m):
    # Custom bevels on the zeroes preserve open counters after reduction.
    for x in [0, 0.394]:
        p = [
            (-0.107, 0.256),
            (0.104, 0.256),
            (0.167, 0.181),
            (0.167, -0.189),
            (0.094, -0.256),
            (-0.104, -0.256),
            (-0.167, -0.191),
            (-0.167, 0.193),
        ]
        poly(move(p, 1, x), 0.349, 0.155, m, 0.017)
        poly([(x + a * 0.398, v * 0.57) for a, v in p], 0.353, 0.093, ink, 0.008)
    p = [
        (0.161, 0.256),
        (-0.157, 0.256),
        (-0.157, -0.037),
        (0.046, -0.037),
        (0.046, -0.149),
        (-0.158, -0.149),
        (-0.158, -0.256),
        (0.095, -0.256),
        (0.166, -0.19),
        (0.166, 0.007),
        (0.096, 0.071),
        (-0.051, 0.071),
        (-0.051, 0.145),
        (0.161, 0.145),
    ]
    poly(move(p, 1, -0.394), 0.349, 0.155, m, 0.015)


def prism():
    p = [
        (0, 1.049),
        (0.935, 0.438),
        (1.019, 0),
        (0.935, -0.438),
        (0, -1.049),
        (-0.935, -0.438),
        (-1.019, 0),
        (-0.935, 0.438),
    ]
    band(p, 0.945, 0.114, 0.19, [silver, orchid, cyan, ice, silver, orchid, sky, scarlet])
    # Light travels through the real air gap, leaving the inner glass and text untouched.
    poly(move(p, 0.847), 0.124, 0.147, ink, 0.042)
    facets(move(p, 0.853), 0.14, 0.839, 0.089, spectral)
    poly(move(p, 0.721), 0.239, 0.16, ink, 0.029)
    for i in range(8):
        j = (i + 1) % 8
        a = p[i]
        v = p[j]
        for k in range(4):

            def pos(t, r):
                return tuple((x * (1 - t) + y * t) * r for x, y in zip(a, v))

            ridge(
                [pos(k / 4, 0.934), pos((k + 1) / 4, 0.934), pos((k + 0.5) / 4, 0.877)],
                0.135,
                0.04,
                spectral[(i + (k >= 2)) % 8],
                pos((k + 0.5) / 4, 0.918),
            )
    plate = move(radial(8, 1, 0, 0.32), 0.202, 0, 0.494)
    ridge(plate, 0.245, 0.141, opal, (0, 0.494))
    for i in range(5):
        gem(
            0.12 * (i - 2),
            -0.507 + 0.025 * abs(i - 2),
            0.241,
            0.054,
            0.101 if i == 2 else 0.06,
            spectral[5 - i],
            silver,
        )
    numerals(opal)


def eclipse():
    for i in range(24):
        a = i * pi / 12
        poly(
            move([(-0.071, 0.729), (0.021, 1.066 if i % 3 == 0 else 0.94), (0.088, 0.718)], 1, 0, 0, a),
            0.039,
            0.118,
            gold if i % 3 else ray,
            0.015,
        )
    disc(0.814, 0.155, 0.176, brass)
    ring(0.777, 0.161, 0.036, gold)
    disc(0.719, 0.203, 0.132, ink)
    ring(0.664, 0.211, 0.018, ray)
    ball(0, 0.433, 0.252, 0.148, 0.144, 0.085, ray)
    ball(0.047, 0.462, 0.292, 0.127, 0.129, 0.074, ink)
    for i in range(5):
        coin_x = (i - 2) * 0.125
        stud(coin_x, -0.459 + 0.026 * abs(i - 2), 0.23, 0.044, ray)
    numerals(pale)


def royal():
    p = [
        (-0.953, 0.62),
        (-0.417, 0.407),
        (0, 1.038),
        (0.417, 0.407),
        (0.953, 0.62),
        (0.794, -0.405),
        (0, -0.976),
        (-0.794, -0.405),
    ]
    for k, z, m in [(1, 0.03, blush), (0.911, 0.111, rose), (0.77, 0.184, ink)]:
        poly(move(p, k), z, 0.21, m, 0.027)
    for k in [-1, 1]:
        for i in range(3):
            arc(
                0.747 + i * 0.091, 0.179, k * 1.57 - 0.355, k * 1.57 + 0.249, 0.029, blush if i != 1 else rose
            )
    gem(0, 0.584, 0.281, 0.197, 0.322, ruby, blush)
    gem(0, -0.539, 0.271, 0.225, 0.212, rose, blush)
    numerals(opal)


for key, fn in [("top-500", prism), ("eclipse", eclipse), ("regent", royal)]:
    clear()
    fn()
    target = here / ("badges" if key == "top-500" else "alternates") / (key + ".png")
    target.parent.mkdir(exist_ok=True)
    s.render.filepath = str(target)
    b.ops.render.render(write_still=True)
    Image.open(target).resize((128, 128), Image.Resampling.LANCZOS).save(target)
